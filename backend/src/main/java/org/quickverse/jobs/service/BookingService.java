package org.quickverse.jobs.service;

import lombok.RequiredArgsConstructor;
import org.quickverse.jobs.dto.BookingDTO;
import org.quickverse.jobs.entity.Booking;
import org.quickverse.jobs.entity.InterviewSlot;
import org.quickverse.jobs.entity.Job;
import org.quickverse.jobs.entity.JobUser;
import org.quickverse.jobs.exception.JobsErrorEnum;
import org.quickverse.jobs.interceptor.Caller;
import org.quickverse.jobs.repository.BookingRepository;
import org.quickverse.jobs.repository.InterviewSlotRepository;
import org.quickverse.jobs.repository.JobRepository;
import org.quickverse.jobs.repository.JobUserRepository;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BookingService {

    private static final int MAX_ACTIVE = 2;
    /** Booking shows a phone number, so without this one person could book and cancel to collect all numbers. */
    private static final int BOOKINGS_PER_DAY = 10;

    private final BookingRepository bookings;
    private final JobRepository jobs;
    private final InterviewSlotRepository slots;
    private final JobUserRepository userRepository;
    private final UserService users;
    private final JobService jobService;
    private final JobChangeService changes;
    private final OutboxService outbox;
    private final JdbcClient jdbc;
    private final Clock clock;

    // ---------- Worker ----------

    @Transactional
    public BookingDTO.View book(Caller caller, UUID jobId, UUID slotId) {
        // The person is locked first and the job second, everywhere
        users.lockStarted(caller.id(), JobUser.Mode.SEEKING);
        if (users.pausedUntil(caller.id()) != null) {
            throw JobsErrorEnum.BOOKING_PAUSED.toException();
        }
        Job job = jobs.lockForBooking(jobId).filter(j -> j.getStatus() == Job.Status.LIVE)
                .orElseThrow(JobsErrorEnum.JOB_NOT_FOUND::toException);
        if (job.getEmployerId().equals(caller.id())) {
            throw JobsErrorEnum.OWN_JOB.toException();
        }
        if (bookings.existsByJobIdAndWorkerIdAndStatusIn(jobId, caller.id(), List.of(Booking.Status.BOOKED,
                Booking.Status.ATTENDED, Booking.Status.HIRED, Booking.Status.NOT_HIRED))) {
            throw JobsErrorEnum.ALREADY_BOOKED.toException();
        }
        InterviewSlot slot = freeSlot(job, slotId);
        List<Booking> active = active(caller.id());
        if (active.size() >= MAX_ACTIVE) {
            throw JobsErrorEnum.TOO_MANY_BOOKINGS.toException();
        }
        checkSameTime(active, slot);
        if (bookings.countByWorkerIdAndCreatedAtAfter(caller.id(), clock.instant().minus(Duration.ofDays(1))) >= BOOKINGS_PER_DAY) {
            throw JobsErrorEnum.TOO_MANY_BOOKINGS_TODAY.toException();
        }

        slot.setBookedCount(slot.getBookedCount() + 1);
        Booking booking = new Booking();
        booking.setId(UUID.randomUUID());
        booking.setReference("QV-" + bookings.nextReference());
        booking.setJobId(jobId);
        booking.setWorkerId(caller.id());
        booking.setSlotId(slotId);
        booking.setStartsAt(slot.getStartsAt());
        booking.setStatus(Booking.Status.BOOKED);
        booking.setCreatedAt(clock.instant());
        bookings.saveAndFlush(booking);
        outbox.add(job.getEmployerId(), PushType.JOB_BOOKED, jobId, booking.getId());
        outbox.addReminder(caller.id(), jobId, booking.getId(), booking.getStartsAt());
        return view(caller, job, booking);
    }

    @Transactional
    public BookingDTO.View changeSlot(Caller caller, UUID bookingId, UUID slotId) {
        users.lockStarted(caller.id(), JobUser.Mode.SEEKING);
        Job job = lockJobOf(bookingId);
        Booking booking = ownBooking(caller, bookingId);
        requireComing(booking);
        if (job.getStatus() != Job.Status.LIVE) {
            throw JobsErrorEnum.WRONG_JOB_STATE.toException();
        }
        if (booking.getSlotId().equals(slotId)) {
            return view(caller, job, booking);
        }
        InterviewSlot slot = freeSlot(job, slotId);
        checkSameTime(active(caller.id()).stream().filter(b -> !b.getId().equals(bookingId)).toList(), slot);
        changes.release(booking);
        slot.setBookedCount(slot.getBookedCount() + 1);
        booking.setSlotId(slotId);
        booking.setStartsAt(slot.getStartsAt());
        bookings.flush();
        outbox.dropFor(bookingId);
        outbox.add(job.getEmployerId(), PushType.JOB_BOOKING_CHANGED, job.getId(), bookingId);
        outbox.addReminder(caller.id(), job.getId(), bookingId, booking.getStartsAt());
        return view(caller, job, booking);
    }

    @Transactional
    public BookingDTO.View cancel(Caller caller, UUID bookingId, Booking.CancelReason reason) {
        Job job = lockJobOf(bookingId);
        Booking booking = ownBooking(caller, bookingId);
        requireComing(booking);
        changes.cancelByWorker(job, booking, reason);
        bookings.flush();
        return view(caller, job, booking);
    }

    /** "Did you get the job?" */
    @Transactional
    public BookingDTO.View outcome(Caller caller, UUID bookingId, boolean gotJob) {
        Job job = lockJobOf(bookingId);
        Booking booking = ownBooking(caller, bookingId);
        requireStarted(booking);
        if (booking.getStatus() == Booking.Status.BOOKED || booking.getStatus() == Booking.Status.ATTENDED) {
            booking.setStatus(gotJob ? Booking.Status.HIRED : Booking.Status.NOT_HIRED);
        } else if (booking.getStatus() != (gotJob ? Booking.Status.HIRED : Booking.Status.NOT_HIRED)) {
            throw JobsErrorEnum.WRONG_BOOKING_STATE.toException();
        }
        return view(caller, job, booking);
    }

    /** "I did go." The miss then stops counting against the worker. */
    @Transactional
    public BookingDTO.View dispute(Caller caller, UUID bookingId) {
        Job job = lockJobOf(bookingId);
        Booking booking = ownBooking(caller, bookingId);
        if (booking.getStatus() != Booking.Status.NO_SHOW) {
            throw JobsErrorEnum.WRONG_BOOKING_STATE.toException();
        }
        booking.setDisputed(true);
        return view(caller, job, booking);
    }

    @Transactional
    public BookingDTO.View get(Caller caller, UUID bookingId) {
        Booking booking = ownBooking(caller, bookingId);
        return view(caller, jobs.findById(booking.getJobId()).orElseThrow(), booking);
    }

    @Transactional
    public List<BookingDTO.View> mine(Caller caller) {
        List<Booking> all = bookings.findByWorkerIdOrderByStartsAtDesc(caller.id());
        Map<UUID, Job> found = jobs.findAllById(all.stream().map(Booking::getJobId).distinct().toList()).stream()
                .collect(Collectors.toMap(Job::getId, Function.identity()));
        Map<UUID, JobUser> owners = byId(found.values().stream().map(Job::getEmployerId).distinct().toList());
        List<BookingDTO.View> views = all.stream().map(b -> {
            Job job = found.get(b.getJobId());
            return view(job, owners.get(job.getEmployerId()), b);
        }).toList();
        logReveals(caller, views.stream().filter(v -> v.contact() != null).map(BookingDTO.View::id).toList());
        return views;
    }

    // ---------- Employer ----------

    @Transactional
    public List<BookingDTO.Person> people(Caller caller, UUID jobId) {
        Job job = jobs.findById(jobId).filter(j -> j.getEmployerId().equals(caller.id()))
                .orElseThrow(JobsErrorEnum.JOB_NOT_FOUND::toException);
        List<Booking> all = bookings.findByJobIdOrderByStartsAt(jobId);
        Map<UUID, JobUser> found = byId(all.stream().map(Booking::getWorkerId).distinct().toList());
        List<BookingDTO.Person> people = all.stream().map(b -> person(job, found.get(b.getWorkerId()), b)).toList();
        logReveals(caller, people.stream().filter(p -> p.phone() != null).map(BookingDTO.Person::id).toList());
        return people;
    }

    @Transactional
    public BookingDTO.Person attendance(Caller caller, UUID bookingId, boolean came) {
        Job job = ownJobOf(caller, bookingId);
        Booking booking = bookings.findById(bookingId).orElseThrow();
        requireStarted(booking);
        switch (booking.getStatus()) {
            case BOOKED, ATTENDED, NO_SHOW -> {
                if (!came && booking.getStatus() != Booking.Status.NO_SHOW) {
                    // From the booked time, so an old booking marked late is not a new miss
                    booking.setNoShowAt(booking.getStartsAt());
                }
                booking.setStatus(came ? Booking.Status.ATTENDED : Booking.Status.NO_SHOW);
                if (came) {
                    booking.setNoShowAt(null);
                }
            }
            default -> throw JobsErrorEnum.WRONG_BOOKING_STATE.toException();
        }
        return person(caller, job, booking);
    }

    @Transactional
    public BookingDTO.Person cancelByEmployer(Caller caller, UUID bookingId) {
        Job job = ownJobOf(caller, bookingId);
        Booking booking = bookings.findById(bookingId).orElseThrow();
        requireComing(booking);
        changes.release(booking);
        booking.setStatus(Booking.Status.CANCELLED_BY_EMPLOYER);
        outbox.dropFor(bookingId);
        outbox.add(booking.getWorkerId(), PushType.JOB_BOOKING_CANCELLED, job.getId(), bookingId);
        return person(caller, job, booking);
    }

    // ---------- Shared ----------

    private Job lockJobOf(UUID bookingId) {
        return bookings.findJobId(bookingId).flatMap(jobs::lock)
                .orElseThrow(JobsErrorEnum.BOOKING_NOT_FOUND::toException);
    }

    private Job ownJobOf(Caller caller, UUID bookingId) {
        Job job = lockJobOf(bookingId);
        if (!job.getEmployerId().equals(caller.id())) {
            throw JobsErrorEnum.BOOKING_NOT_FOUND.toException();
        }
        return job;
    }

    private Booking ownBooking(Caller caller, UUID bookingId) {
        return bookings.findById(bookingId).filter(b -> b.getWorkerId().equals(caller.id()))
                .orElseThrow(JobsErrorEnum.BOOKING_NOT_FOUND::toException);
    }

    private InterviewSlot freeSlot(Job job, UUID slotId) {
        InterviewSlot slot = slots.lock(slotId).filter(s -> s.getJobId().equals(job.getId()))
                .orElseThrow(JobsErrorEnum.TOO_LATE::toException);
        if (!jobService.bookable(job, slot.getStartsAt())) {
            throw JobsErrorEnum.TOO_LATE.toException();
        }
        if (slot.isFull()) {
            throw JobsErrorEnum.SLOT_FULL.toException();
        }
        return slot;
    }

    private List<Booking> active(UUID workerId) {
        return bookings.findByWorkerIdAndStatusAndStartsAtAfter(workerId, Booking.Status.BOOKED, clock.instant());
    }

    private static void checkSameTime(List<Booking> active, InterviewSlot slot) {
        if (active.stream().anyMatch(b -> b.getStartsAt().equals(slot.getStartsAt()))) {
            throw JobsErrorEnum.SAME_TIME.toException();
        }
    }

    private void requireComing(Booking booking) {
        if (booking.getStatus() != Booking.Status.BOOKED || !booking.getStartsAt().isAfter(clock.instant())) {
            throw JobsErrorEnum.WRONG_BOOKING_STATE.toException();
        }
    }

    private void requireStarted(Booking booking) {
        if (booking.getStartsAt().isAfter(clock.instant())) {
            throw JobsErrorEnum.TOO_EARLY.toException();
        }
    }

    private Map<UUID, JobUser> byId(List<UUID> ids) {
        return userRepository.findAllById(ids).stream().collect(Collectors.toMap(JobUser::getId, Function.identity()));
    }

    private BookingDTO.View view(Caller caller, Job job, Booking b) {
        BookingDTO.View view = view(job, userRepository.findById(job.getEmployerId()).orElseThrow(), b);
        logReveals(caller, view.contact() == null ? List.of() : List.of(b.getId()));
        return view;
    }

    private BookingDTO.View view(Job job, JobUser owner, Booking b) {
        BookingDTO.Contact contact = null;
        if (b.getStatus().showsContact() && job.getStatus() != Job.Status.REMOVED) {
            contact = new BookingDTO.Contact(job.getBusinessName(), owner.showsContactFor(b.getCreatedAt()) ? owner.getPhone() : null,
                    job.getSecondPhone(), job.getAddress(), job.getLat(), job.getLng());
        }
        return new BookingDTO.View(b.getId(), b.getReference(), b.getStatus(), b.getStartsAt(), b.isLateCancel(),
                b.isDisputed(), jobService.card(job, null, null), contact);
    }

    private BookingDTO.Person person(Caller caller, Job job, Booking b) {
        BookingDTO.Person person = person(job, userRepository.findById(b.getWorkerId()).orElseThrow(), b);
        logReveals(caller, person.phone() == null ? List.of() : List.of(b.getId()));
        return person;
    }

    private BookingDTO.Person person(Job job, JobUser worker, Booking b) {
        boolean known = worker.showsContactFor(b.getCreatedAt());
        boolean show = known && b.getStatus().showsContact() && job.getStatus() != Job.Status.REMOVED;
        return new BookingDTO.Person(b.getId(), b.getReference(), b.getStatus(), b.getStartsAt(), known ? worker.getName() : null,
                show ? worker.getPhone() : null, b.isLateCancel(), b.isDisputed());
    }

    /** One line per person per booking per day is enough to answer "who saw this number?" */
    private void logReveals(Caller viewer, List<UUID> shown) {
        if (shown.isEmpty()) {
            return;
        }
        Instant now = clock.instant();
        jdbc.sql("INSERT INTO contact_reveal (booking_id, viewer_id, seen_at) SELECT b, :viewer, :now "
                        + "FROM unnest(CAST(:bookings AS uuid[])) b WHERE NOT EXISTS "
                        + "(SELECT 1 FROM contact_reveal WHERE booking_id = b AND viewer_id = :viewer AND seen_at > :since)")
                .param("bookings", shown.toArray(UUID[]::new)).param("viewer", viewer.id())
                .param("now", OutboxService.utc(now)).param("since", OutboxService.utc(now.minusSeconds(86_400))).update();
    }
}
