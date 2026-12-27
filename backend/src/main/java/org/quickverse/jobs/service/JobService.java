package org.quickverse.jobs.service;

import lombok.RequiredArgsConstructor;
import org.quickverse.jobs.configuration.JobsProperties;
import org.quickverse.jobs.dto.JobDTO;
import org.quickverse.jobs.entity.*;
import org.quickverse.jobs.exception.JobsErrorEnum;
import org.quickverse.jobs.interceptor.Caller;
import org.quickverse.jobs.repository.BookingRepository;
import org.quickverse.jobs.repository.InterviewSlotRepository;
import org.quickverse.jobs.repository.JobRepository;
import org.quickverse.jobs.repository.ReportRepository;
import org.quickverse.jobs.util.Distance;
import org.quickverse.jobs.util.IndiaTime;
import org.quickverse.jobs.util.TextRules;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class JobService {

    static final Duration BOOKING_CLOSES = Duration.ofHours(3);
    static final int BOOK_DAYS_AHEAD = 3;
    static final Duration STILL_OPEN_EVERY = Duration.ofDays(3);
    private static final Duration URGENT = Duration.ofHours(24);
    private static final int SLOT_DAYS_AHEAD = 14;
    private static final int ONE_TIME_DAYS_AHEAD = 30;
    private static final LocalTime INTERVIEWS_FROM = LocalTime.of(10, 0);
    private static final LocalTime INTERVIEWS_TO = LocalTime.of(17, 0);
    private static final int POSTS_PER_DAY = 5;
    private static final int OPEN_JOBS = 10;
    private static final int MAX_SLOTS = 300;

    private final JobRepository jobs;
    private final InterviewSlotRepository slots;
    private final BookingRepository bookings;
    private final ReportRepository reports;
    private final UserService users;
    private final JobChangeService changes;
    private final PhotoStorage photos;
    private final OutboxService outbox;
    private final JdbcClient jdbc;
    private final JobsProperties properties;
    private final Clock clock;

    // ---------- Finding work ----------

    private static final String VISIBLE = """
            FROM job j WHERE j.status = 'LIVE'
              AND EXISTS (SELECT 1 FROM interview_slot s WHERE s.job_id = j.id AND s.starts_at > :now)
              AND NOT EXISTS (SELECT 1 FROM report r WHERE r.job_id = j.id AND r.reporter_id = :me AND r.about = 'JOB')
            """;
    /**
     * The shop's exact place is secret until someone books. The distance is measured from a rounded place (about 500 m),
     * otherwise a few searches from different points would give the exact one away.
     */
    private static final int GRID = 200;
    private static final String KM = """
            2 * 6371 * asin(least(1, sqrt(power(sin(radians(round(j.lat * 200) / 200 - :lat) / 2), 2)
              + cos(radians(:lat)) * cos(radians(round(j.lat * 200) / 200))
              * power(sin(radians(round(j.lng * 200) / 200 - :lng) / 2), 2))))""";

    /** No transaction here: a new photo link can take a while, and it must not hold a database connection. */
    public Page<JobDTO.Card> browse(Caller caller, Job.Kind kind, Boolean indoor, Double lat, Double lng,
                                    int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.clamp(size, 1, 50));
        boolean near = lat != null && lng != null;
        Map<String, Object> params = new HashMap<>();
        params.put("now", OutboxService.utc(clock.instant()));
        params.put("me", caller.id());
        params.put("kind", kind.name());
        String where = VISIBLE + " AND j.kind = :kind";
        if (indoor != null) {
            where += " AND j.indoor = :indoor";
            params.put("indoor", indoor);
        }
        long total = jdbc.sql("SELECT count(*) " + where).params(params).query(Long.class).single();
        if (near) {
            params.put("lat", lat);
            params.put("lng", lng);
        }
        List<UUID> ids = jdbc.sql("SELECT j.id " + where + " ORDER BY " + (near ? KM + ", " : "")
                        + "j.posted_at DESC, j.id LIMIT " + pageable.getPageSize() + " OFFSET " + pageable.getOffset())
                .params(params).query(UUID.class).list();
        Map<UUID, Job> found = jobs.findAllById(ids).stream().collect(Collectors.toMap(Job::getId, Function.identity()));
        return new PageImpl<>(ids.stream().map(found::get).map(j -> card(j, lat, lng)).toList(), pageable, total);
    }

    @Transactional(readOnly = true)
    public JobDTO.Counts counts(Caller caller) {
        Map<String, Long> n = new HashMap<>();
        jdbc.sql("SELECT j.kind, count(*) AS n " + VISIBLE + " GROUP BY j.kind")
                .param("now", OutboxService.utc(clock.instant())).param("me", caller.id())
                .query(rs -> {
                    n.put(rs.getString("kind"), rs.getLong("n"));
                });
        return new JobDTO.Counts(n.getOrDefault("REGULAR", 0L), n.getOrDefault("ONE_TIME", 0L), n.getOrDefault("SKILLED", 0L));
    }

    public JobDTO.Page view(Caller caller, UUID jobId, Double lat, Double lng) {
        Job job = jobs.findById(jobId).orElseThrow(JobsErrorEnum.JOB_NOT_FOUND::toException);
        UUID mine = bookings.findActive(jobId, caller.id()).orElse(null);
        if (job.getStatus() != Job.Status.LIVE && mine == null && !job.getEmployerId().equals(caller.id())) {
            throw JobsErrorEnum.JOB_NOT_FOUND.toException();
        }
        int booked = bookings.countByJobIdAndStatus(jobId, Booking.Status.BOOKED);
        return new JobDTO.Page(card(job, lat, lng), job.getPayday(), job.getShift(), job.getWeeklyOff(), job.getDetails(),
                job.getNote(), booked, slotViews(job), mine);
    }

    // ---------- Employer ----------

    /** Goes live at once. Nobody has to approve it. */
    @Transactional
    public JobDTO.Mine post(Caller caller, JobDTO.Save request) {
        users.lockStarted(caller.id(), JobUser.Mode.HIRING);
        if (request.clientRef() != null) {
            var same = jobs.findByEmployerIdAndClientRef(caller.id(), request.clientRef());
            if (same.isPresent()) {
                return mine(same.get());
            }
        }
        Instant now = clock.instant();
        if (jobs.countByEmployerIdAndPostedAtAfter(caller.id(), now.minus(Duration.ofDays(1))) >= POSTS_PER_DAY
                || jobs.countByEmployerIdAndStatusIn(caller.id(),
                List.of(Job.Status.LIVE, Job.Status.HIDDEN, Job.Status.HELD)) >= OPEN_JOBS) {
            throw JobsErrorEnum.TOO_MANY_JOBS.toException();
        }
        requireNoHold(caller);
        Job job = new Job();
        job.setId(UUID.randomUUID());
        job.setEmployerId(caller.id());
        job.setClientRef(request.clientRef());
        job.setKind(request.kind());
        job.setStatus(Job.Status.LIVE);
        job.setPostedAt(now);
        job.setNextCheckAt(now.plus(STILL_OPEN_EVERY));
        copy(caller, request, job);
        if (job.getKind() == Job.Kind.ONE_TIME) {
            checkOneTime(request, now);
        } else if (request.slots() == null || request.slots().isEmpty()) {
            throw JobsErrorEnum.BAD_TIMES.toException();
        }
        jobs.saveAndFlush(job);
        if (job.getKind() == Job.Kind.ONE_TIME) {
            slots.saveAndFlush(new InterviewSlot(job.getId(), job.getStartsAt(), job.getPeopleNeeded()));
        } else {
            saveSlots(job, request.slots());
        }
        return mine(job);
    }

    @Transactional
    public JobDTO.Mine edit(Caller caller, UUID jobId, JobDTO.Save request) {
        Job job = lockOwn(caller, jobId);
        requireStatus(job, Job.Status.LIVE, Job.Status.HIDDEN);
        requireNoHold(caller);
        if (job.getKind() != request.kind()) {
            throw JobsErrorEnum.WRONG_JOB_STATE.toException();
        }
        // People already agreed to these, so they can't change under them
        boolean promiseChanged = job.getPayMin() != request.payMin() || job.getPayMax() != request.payMax()
                || job.getPayUnit() != request.payUnit()
                || !job.getBusinessName().equals(request.businessName().strip())
                || !job.getAddress().equals(request.address().strip())
                || job.getLat() != request.lat() || job.getLng() != request.lng()
                || !Objects.equals(job.getWorkFrom(), request.workFrom()) || !Objects.equals(job.getWorkTo(), request.workTo())
                || (job.getKind() == Job.Kind.ONE_TIME && !job.getStartsAt().equals(request.startsAt()));
        if (promiseChanged && hasComingBookings(job)) {
            throw JobsErrorEnum.JOB_HAS_BOOKINGS.toException();
        }
        boolean newStart = job.getKind() == Job.Kind.ONE_TIME && !job.getStartsAt().equals(request.startsAt());
        if (newStart) {
            checkOneTime(request, clock.instant());
        }
        copy(caller, request, job);
        if (job.getKind() == Job.Kind.ONE_TIME) {
            InterviewSlot slot = slots.findByJobIdOrderByStartsAt(jobId).getFirst();
            if (request.peopleNeeded() < slot.getBookedCount()) {
                throw JobsErrorEnum.JOB_HAS_BOOKINGS.toException();
            }
            slot.setStartsAt(job.getStartsAt());
            slot.setCapacity(job.getPeopleNeeded());
        }
        jobs.flush();
        return mine(job);
    }

    @Transactional
    public JobDTO.Mine addSlots(Caller caller, UUID jobId, List<JobDTO.Slot> more) {
        Job job = lockOwn(caller, jobId);
        requireStatus(job, Job.Status.LIVE, Job.Status.HIDDEN);
        if (job.getKind() == Job.Kind.ONE_TIME) {
            throw JobsErrorEnum.WRONG_JOB_STATE.toException();
        }
        saveSlots(job, more);
        return mine(job);
    }

    @Transactional
    public JobDTO.Mine stillOpen(Caller caller, UUID jobId) {
        Job job = lockOwn(caller, jobId);
        requireStatus(job, Job.Status.LIVE);
        restartCheck(job);
        return mine(job);
    }

    @Transactional
    public JobDTO.Mine show(Caller caller, UUID jobId) {
        Job job = lockOwn(caller, jobId);
        requireStatus(job, Job.Status.HIDDEN);
        requireNoHold(caller);
        if (slots.findByJobIdOrderByStartsAt(jobId).stream().noneMatch(s -> s.getStartsAt().isAfter(clock.instant()))) {
            throw JobsErrorEnum.NEEDS_NEW_TIMES.toException();
        }
        job.setStatus(Job.Status.LIVE);
        restartCheck(job);
        return mine(job);
    }

    /** Stops new bookings. People who already booked still come. */
    @Transactional
    public JobDTO.Mine hide(Caller caller, UUID jobId) {
        Job job = lockOwn(caller, jobId);
        requireStatus(job, Job.Status.LIVE);
        job.setStatus(Job.Status.HIDDEN);
        job.setCheckExpiresAt(null);
        return mine(job);
    }

    @Transactional
    public JobDTO.Mine close(Caller caller, UUID jobId, List<UUID> hired) {
        Job job = lockOwn(caller, jobId);
        requireStatus(job, Job.Status.LIVE, Job.Status.HIDDEN, Job.Status.HELD);
        for (UUID id : hired == null ? List.<UUID>of() : hired) {
            Booking booking = bookings.findById(id).filter(b -> b.getJobId().equals(jobId))
                    .orElseThrow(JobsErrorEnum.BOOKING_NOT_FOUND::toException);
            if (booking.getStatus() != Booking.Status.BOOKED && booking.getStatus() != Booking.Status.ATTENDED
                    && booking.getStatus() != Booking.Status.HIRED) {
                throw JobsErrorEnum.WRONG_BOOKING_STATE.toException();
            }
            booking.setStatus(Booking.Status.HIRED);
            outbox.dropFor(booking.getId());
        }
        bookings.flush();
        changes.end(job, Job.Status.CLOSED);
        return mine(job);
    }

    public Page<JobDTO.Mine> myJobs(Caller caller, int page, int size) {
        return jobs.findOwn(caller.id(),
                PageRequest.of(Math.max(0, page), Math.clamp(size, 1, 50))).map(this::mine);
    }

    public JobDTO.Mine myJob(Caller caller, UUID jobId) {
        return mine(jobs.findById(jobId).filter(j -> j.getEmployerId().equals(caller.id()))
                .orElseThrow(JobsErrorEnum.JOB_NOT_FOUND::toException));
    }

    // ---------- Shared ----------

    /** Posting, editing or showing another job must not get around the hold. */
    private void requireNoHold(Caller caller) {
        if (reports.employerOnHold(caller.id(), ReportService.HOLD_AFTER)) {
            throw JobsErrorEnum.ON_HOLD.toException();
        }
    }

    Job lockOwn(Caller caller, UUID jobId) {
        return jobs.lock(jobId).filter(j -> j.getEmployerId().equals(caller.id()))
                .orElseThrow(JobsErrorEnum.JOB_NOT_FOUND::toException);
    }

    JobDTO.Card card(Job j, Double lat, Double lng) {
        boolean urgentOver = j.getUrgency() == Job.Urgency.URGENT && !j.getUrgentUntil().isAfter(clock.instant());
        Double km = lat == null || lng == null ? null
                : Math.round(Distance.km(lat, lng, rounded(j.getLat()), rounded(j.getLng())) * 10) / 10.0;
        return new JobDTO.Card(j.getId(), j.getKind(), j.getCategory(), j.getTitle(), photos.url(j.getPhotoKey()),
                j.isIndoor(), urgentOver ? Job.Urgency.THIS_WEEK : j.getUrgency(), urgentOver ? null : j.getUrgentUntil(),
                j.getJoinBy(), j.getPeopleNeeded(), j.getPayMin(), j.getPayMax(), j.getPayUnit(), j.getWorkFrom(),
                j.getWorkTo(), j.getStartsAt(), j.getArea(), km, j.getPostedAt());
    }

    private static double rounded(double place) {
        return Math.rint(place * GRID) / GRID;
    }

    /** Can someone book this time now? Interviews open 3 days ahead; every booking closes 3 hours before. */
    boolean bookable(Job job, Instant startsAt) {
        Instant now = clock.instant();
        return !startsAt.isBefore(now.plus(BOOKING_CLOSES)) && (job.getKind() == Job.Kind.ONE_TIME
                || !IndiaTime.date(startsAt).isAfter(IndiaTime.date(now).plusDays(BOOK_DAYS_AHEAD)));
    }

    private JobDTO.Mine mine(Job j) {
        return new JobDTO.Mine(card(j, null, null), j.getStatus(), j.getPayday(), j.getShift(), j.getWeeklyOff(),
                j.getDetails(), j.getNote(), j.getPhotoKey(), j.getBusinessName(), j.getSecondPhone(), j.getAddress(),
                j.getLat(), j.getLng(), bookings.countByJobIdAndStatus(j.getId(), Booking.Status.BOOKED),
                j.getStatus() == Job.Status.LIVE && j.getCheckExpiresAt() != null, slotViews(j), wageWarning(j));
    }

    private List<JobDTO.SlotView> slotViews(Job job) {
        return slots.findByJobIdOrderByStartsAt(job.getId()).stream()
                .filter(s -> s.getStartsAt().isAfter(clock.instant()))
                .map(s -> new JobDTO.SlotView(s.getId(), s.getStartsAt(), s.getCapacity() - s.getBookedCount(),
                        job.getStatus() == Job.Status.LIVE && !s.isFull() && bookable(job, s.getStartsAt())))
                .toList();
    }

    private void copy(Caller caller, JobDTO.Save r, Job job) {
        var area = properties.area();
        if (Distance.km(area.lat(), area.lng(), r.lat(), r.lng()) > area.radiusKm()) {
            throw JobsErrorEnum.OUTSIDE_AREA.toException();
        }
        if (r.payMax() < r.payMin()) {
            throw JobsErrorEnum.BAD_REQUEST.toException();
        }
        if (r.photoKey() != null && !r.photoKey().equals(job.getPhotoKey())) {
            if (!r.photoKey().matches(caller.id() + "/[0-9a-f-]{36}\\.jpg")) {
                throw JobsErrorEnum.BAD_PHOTO.toException();
            }
            // Locks the row, so the hourly clean-up can't take the photo now. Adds it if an older version saved the photo.
            jdbc.sql("INSERT INTO photo (photo_key, user_id, created_at) VALUES (?, ?, ?) "
                    + "ON CONFLICT (photo_key) DO UPDATE SET created_at = photo.created_at")
                    .params(r.photoKey(), caller.id(), OutboxService.utc(clock.instant())).update();
        }
        List<JobDetail> details = r.details() == null ? List.of() : r.details();
        TextRules.checkJobName(r.title());
        for (String text : Arrays.asList(r.title(), r.category(), r.note(), r.area(), r.payday(), r.weeklyOff())) {
            TextRules.checkPublic(text);
        }
        details.forEach(d -> {
            TextRules.checkPublic(d.text());
            TextRules.checkPublic(d.value());
        });
        TextRules.checkPrivate(r.businessName());
        TextRules.checkPrivate(r.address());

        job.setCategory(r.category().strip());
        job.setTitle(r.title().strip());
        job.setPhotoKey(r.photoKey());
        job.setIndoor(r.indoor());
        job.setUrgency(r.urgency());
        job.setJoinBy(r.joinBy());
        job.setPeopleNeeded(r.peopleNeeded());
        job.setPayMin(r.payMin());
        job.setPayMax(r.payMax());
        job.setPayUnit(r.payUnit());
        job.setPayday(r.payday());
        job.setShift(r.shift());
        job.setWorkFrom(r.workFrom());
        job.setWorkTo(r.workTo());
        job.setWeeklyOff(r.weeklyOff());
        job.setStartsAt(job.getKind() == Job.Kind.ONE_TIME ? r.startsAt() : null);
        job.setDetails(details);
        job.setNote(r.note());
        job.setBusinessName(r.businessName().strip());
        job.setSecondPhone(r.secondPhone());
        job.setAddress(r.address().strip());
        job.setArea(r.area().strip());
        job.setLat(r.lat());
        job.setLng(r.lng());
        // Counted from the first post, so editing can't keep a job "Urgent" forever
        job.setUrgentUntil(r.urgency() != Job.Urgency.URGENT ? null
                : job.getStartsAt() != null ? job.getStartsAt() : job.getPostedAt().plus(URGENT));
    }

    private static void checkOneTime(JobDTO.Save request, Instant now) {
        if (request.startsAt() == null || request.startsAt().isBefore(now.plus(BOOKING_CLOSES))
                || request.startsAt().isAfter(now.plus(Duration.ofDays(ONE_TIME_DAYS_AHEAD)))) {
            throw JobsErrorEnum.BAD_TIMES.toException();
        }
    }

    private void saveSlots(Job job, List<JobDTO.Slot> requested) {
        Instant now = clock.instant();
        Set<Instant> taken = slots.findByJobIdOrderByStartsAt(job.getId()).stream()
                .map(InterviewSlot::getStartsAt).collect(Collectors.toCollection(HashSet::new));
        List<String> times = new ArrayList<>();
        for (JobDTO.Slot slot : requested) {
            Instant at = slot.startsAt().truncatedTo(ChronoUnit.MINUTES);
            LocalTime time = IndiaTime.time(at);
            if (at.isBefore(now.plus(BOOKING_CLOSES))
                    || IndiaTime.date(at).isAfter(IndiaTime.date(now).plusDays(SLOT_DAYS_AHEAD))
                    || time.isBefore(INTERVIEWS_FROM) || time.isAfter(INTERVIEWS_TO)
                    || !taken.add(at) || taken.size() > MAX_SLOTS) {
                throw JobsErrorEnum.BAD_TIMES.toException();
            }
            times.add(at.toString());
        }
        // All in one go. One by one, 80 times took 160 trips to the database.
        jdbc.sql("INSERT INTO interview_slot (id, job_id, starts_at, capacity) SELECT gen_random_uuid(), :job, t.at, t.capacity "
                        + "FROM unnest(CAST(:times AS timestamptz[]), CAST(:capacity AS int[])) AS t(at, capacity)")
                .param("job", job.getId()).param("times", times.toArray(String[]::new))
                .param("capacity", requested.stream().map(JobDTO.Slot::capacity).toArray(Integer[]::new)).update();
    }

    private boolean hasComingBookings(Job job) {
        return bookings.findByJobIdAndStatus(job.getId(), Booking.Status.BOOKED).stream()
                .anyMatch(b -> b.getStartsAt().isAfter(clock.instant()));
    }

    private void restartCheck(Job job) {
        job.setNextCheckAt(clock.instant().plus(STILL_OPEN_EVERY));
        job.setCheckExpiresAt(null);
    }

    private static void requireStatus(Job job, Job.Status... allowed) {
        if (!List.of(allowed).contains(job.getStatus())) {
            throw JobsErrorEnum.WRONG_JOB_STATE.toException();
        }
    }

    /** A warning only. Null when the pay is fine or no confirmed rate is loaded. */
    private String wageWarning(Job job) {
        if (job.getPayUnit() != Job.PayUnit.DAY && job.getPayUnit() != Job.PayUnit.MONTH) {
            return null;
        }
        String column = job.getPayUnit() == Job.PayUnit.DAY ? "daily" : "monthly";
        return jdbc.sql("SELECT " + column + " FROM minimum_wage_rate WHERE ? BETWEEN valid_from AND valid_to "
                        + "ORDER BY valid_from DESC LIMIT 1")
                .param(IndiaTime.date(clock.instant())).query(Integer.class).optional()
                .filter(rate -> job.getPayMin() < rate)
                .map(rate -> "This is below the minimum wage of ₹" + rate + (column.equals("daily") ? " a day" : " a month"))
                .orElse(null);
    }
}
