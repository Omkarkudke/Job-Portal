package org.quickverse.jobs.service;

import lombok.RequiredArgsConstructor;
import org.quickverse.jobs.configuration.JobsProperties;
import org.quickverse.jobs.dto.ProfileDTO;
import org.quickverse.jobs.entity.Booking;
import org.quickverse.jobs.entity.Job;
import org.quickverse.jobs.entity.JobUser;
import org.quickverse.jobs.exception.JobsErrorEnum;
import org.quickverse.jobs.interceptor.Caller;
import org.quickverse.jobs.repository.BookingRepository;
import org.quickverse.jobs.repository.JobRepository;
import org.quickverse.jobs.repository.JobUserRepository;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserService {

    static final Duration MISS_WINDOW = Duration.ofDays(30);
    static final Duration PAUSE = Duration.ofDays(7);

    private final JobUserRepository users;
    private final JobRepository jobs;
    private final BookingRepository bookings;
    private final JobChangeService changes;
    private final JdbcClient jdbc;
    private final JobsProperties properties;
    private final Clock clock;

    /** The Jobs profile is made automatically the first time a logged-in QuickVerse customer opens Jobs. */
    @Transactional
    public Caller findOrCreate(LiveIdentity identity) {
        JobUser user = users.findByPhone(identity.phone()).orElseGet(() -> {
            comeBack(identity.phone());
            jdbc.sql("INSERT INTO job_user (id, phone, name, created_at) VALUES (?, ?, ?, ?) ON CONFLICT (phone) DO NOTHING")
                    .params(UUID.randomUUID(), identity.phone(), identity.name(), clock.instant().atOffset(ZoneOffset.UTC))
                    .update();
            return users.findByPhone(identity.phone()).orElseThrow();
        });
        if (user.isBlocked()) {
            throw JobsErrorEnum.BLOCKED.toException();
        }
        if (identity.name() != null && !identity.name().equals(user.getName())) {
            user.setName(identity.name());
        }
        return new Caller(user.getId(), user.getPhone(), properties.isAdmin(user.getPhone()));
    }

    /** Deleted a few days ago? Then it is the same person: the limits, reports and a block still count. */
    private void comeBack(String phone) {
        jdbc.sql("UPDATE job_user SET phone = :phone WHERE phone LIKE 'deleted-%' AND id IN (SELECT user_id FROM deleted_profile "
                        + "WHERE phone_hash = sha256(convert_to(CAST(user_id AS text) || CAST(:phone AS text), 'UTF8')) ORDER BY deleted_at DESC LIMIT 1)")
                .param("phone", phone).update();
    }

    @Transactional(readOnly = true)
    public ProfileDTO.View view(Caller caller) {
        JobUser user = users.findById(caller.id()).orElseThrow();
        return new ProfileDTO.View(user.getName(), user.getPhone(), user.getMode(), user.getLanguage(), isStarted(user),
                caller.admin(), pausedUntil(user.getId()));
    }

    @Transactional
    public void start(Caller caller, ProfileDTO.Start request) {
        JobUser user = users.lock(caller.id()).orElseThrow();
        Instant now = clock.instant();
        boolean newConsent = !properties.noticeVersion().equals(user.getNoticeVersion());
        user.setMode(request.mode());
        user.setLanguage(request.language());
        if (user.getAdultConfirmedAt() == null) {
            user.setAdultConfirmedAt(now);
        }
        user.setNoticeVersion(properties.noticeVersion());
        if (newConsent) {
            jdbc.sql("INSERT INTO consent_record (user_id, notice_version, language, given_at) VALUES (?, ?, ?, ?)")
                    .params(user.getId(), properties.noticeVersion(), request.language(), now.atOffset(ZoneOffset.UTC))
                    .update();
        }
    }

    @Transactional
    public void update(Caller caller, ProfileDTO.Update request) {
        JobUser user = users.lock(caller.id()).orElseThrow();
        if (!isStarted(user)) {
            throw JobsErrorEnum.PROFILE_NOT_STARTED.toException();
        }
        if (request.mode() != null) {
            user.setMode(request.mode());
        }
        if (request.language() != null) {
            user.setLanguage(request.language());
        }
    }

    /** Locks the person, then checks they finished the first screen and are on the right side of Jobs. */
    JobUser lockStarted(UUID userId, JobUser.Mode needed) {
        JobUser user = users.lock(userId).orElseThrow();
        if (user.isBlocked()) {
            throw JobsErrorEnum.BLOCKED.toException();
        }
        if (!isStarted(user)) {
            throw JobsErrorEnum.PROFILE_NOT_STARTED.toException();
        }
        if (user.getMode() != needed) {
            throw JobsErrorEnum.WRONG_MODE.toException();
        }
        return user;
    }

    /** 2 undisputed misses in 30 days stop new bookings for 7 days after the latest one. Null if not paused. */
    Instant pausedUntil(UUID userId) {
        Instant now = clock.instant();
        List<Instant> misses = bookings.findMisses(userId, now.minus(MISS_WINDOW));
        if (misses.size() < 2) {
            return null;
        }
        Instant until = misses.getFirst().plus(PAUSE);
        return until.isAfter(now) ? until : null;
    }

    /** Removes the Jobs profile only. The QuickVerse account is not touched. */
    @Transactional
    public void delete(Caller caller) {
        JobUser user = users.lock(caller.id()).orElseThrow();
        if (user.isBlocked()) {
            throw JobsErrorEnum.BLOCKED.toException();
        }
        endEverything(user.getId(), Job.Status.CLOSED);
        jdbc.sql("INSERT INTO deleted_profile (user_id, phone_hash, deleted_at) "
                        + "VALUES (:id, sha256(convert_to(CAST(:id AS text) || CAST(:phone AS text), 'UTF8')), :now) "
                        + "ON CONFLICT (user_id) DO UPDATE SET deleted_at = EXCLUDED.deleted_at")
                .param("id", user.getId()).param("phone", user.getPhone())
                .param("now", clock.instant().atOffset(ZoneOffset.UTC)).update();
        jdbc.sql("DELETE FROM push_target WHERE user_id = ?").param(user.getId()).update();
        jdbc.sql("DELETE FROM notification_outbox WHERE user_id = ?").param(user.getId()).update();
        jdbc.sql("UPDATE consent_record SET withdrawn_at = ? WHERE user_id = ? AND withdrawn_at IS NULL")
                .params(clock.instant().atOffset(ZoneOffset.UTC), user.getId()).update();
        jdbc.sql("UPDATE job SET business_name = '-', second_phone = NULL, address = '-', note = NULL, photo_key = NULL, "
                + "lat = 0, lng = 0 WHERE employer_id = ?").param(user.getId()).update();
        user.setPhone("deleted-" + user.getId());
        user.setName(null);
        user.setMode(null);
        user.setAdultConfirmedAt(null);
        user.setNoticeVersion(null);
    }

    /** Ends this person's jobs and their own bookings. The caller must hold the lock on the person. */
    void endEverything(UUID userId, Job.Status jobStatus) {
        Set<UUID> own = Set.copyOf(jobs.findIds(userId, List.of(Job.Status.LIVE, Job.Status.HIDDEN, Job.Status.HELD)));
        // One fixed order for all jobs, so two people leaving at the same moment can't wait for each other forever
        Set<UUID> all = new TreeSet<>(own);
        bookings.findByWorkerIdAndStatusAndStartsAtAfter(userId, Booking.Status.BOOKED, clock.instant())
                .forEach(b -> all.add(b.getJobId()));
        for (UUID jobId : all) {
            Job job = jobs.lock(jobId).orElseThrow();
            if (own.contains(jobId)) {
                changes.end(job, jobStatus);
            } else {
                bookings.findByJobIdAndStatus(jobId, Booking.Status.BOOKED).stream()
                        .filter(b -> b.getWorkerId().equals(userId))
                        .forEach(b -> changes.cancelByWorker(job, b, Booking.CancelReason.OTHER));
            }
        }
        jobs.flush();
    }

    private static boolean isStarted(JobUser user) {
        return user.getMode() != null && user.getAdultConfirmedAt() != null;
    }
}
