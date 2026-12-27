package org.quickverse.jobs.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.quickverse.jobs.dto.OtherDTO;
import org.quickverse.jobs.interceptor.Caller;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Pushes are saved in the same transaction as the change they describe, then sent by dispatch(), which Cloud
 * Scheduler calls every minute. If the server stops in between, nothing is lost.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class OutboxService {

    private static final int BATCH = 50;
    /** Google ends a call after 60 seconds. What is left goes in the next minute. */
    private static final Duration WORK_FOR = Duration.ofSeconds(25);
    private static final int PHONES_PER_PERSON = 5;
    private static final int MAX_ATTEMPTS = 5;
    private static final Duration CLAIM = Duration.ofMinutes(5);
    private static final Duration KEEP_TRYING = Duration.ofHours(12);

    private final JdbcClient jdbc;
    private final PushSender sender;
    private final ObjectMapper mapper;
    private final Clock clock;

    private record Due(UUID id, UUID userId, String type, UUID jobId, UUID bookingId, int attempts, String language) {
    }

    @Transactional
    public void add(UUID userId, PushType type, UUID jobId, UUID bookingId) {
        Instant now = clock.instant();
        if (bookingId != null) {
            // Changing the time ten times in a minute sends one push, not ten
            jdbc.sql("DELETE FROM notification_outbox WHERE booking_id = ? AND type = ? AND status = 'PENDING'")
                    .params(bookingId, type.name()).update();
        }
        insert(userId, type, jobId, bookingId, now, now.plus(KEEP_TRYING));
    }

    /** 2 hours before. A late reminder is dropped once the booked time has passed. */
    @Transactional
    public void addReminder(UUID userId, UUID jobId, UUID bookingId, Instant startsAt) {
        insert(userId, PushType.JOB_REMINDER, jobId, bookingId, startsAt.minus(Duration.ofHours(2)), startsAt);
    }

    /** Drops pushes about a booking that are now out of date, such as its reminder. */
    @Transactional
    public void dropFor(UUID bookingId) {
        jdbc.sql("DELETE FROM notification_outbox WHERE booking_id = ? AND type = 'JOB_REMINDER' AND status = 'PENDING'")
                .param(bookingId).update();
    }

    private void insert(UUID userId, PushType type, UUID jobId, UUID bookingId, Instant sendAfter, Instant expires) {
        jdbc.sql("INSERT INTO notification_outbox (id, user_id, type, job_id, booking_id, send_after, expires_at) "
                        + "VALUES (:id, :user, :type, :job, :booking, :after, :expires)")
                .param("id", UUID.randomUUID()).param("user", userId).param("type", type.name())
                .param("job", jobId, java.sql.Types.OTHER).param("booking", bookingId, java.sql.Types.OTHER)
                .param("after", utc(sendAfter)).param("expires", utc(expires)).update();
    }

    /** Not one transaction: rows are claimed first, so no database lock is held while talking to Firebase. */
    public int dispatch() {
        long stop = System.nanoTime() + WORK_FOR.toNanos();
        int handled = 0;
        int batch;
        do {
            batch = dispatchBatch();
            handled += batch;
        } while (batch == BATCH && System.nanoTime() < stop);
        return handled;
    }

    private int dispatchBatch() {
        OffsetDateTime now = utc(clock.instant());
        jdbc.sql("UPDATE notification_outbox SET status = CASE WHEN expires_at <= :now THEN 'SKIPPED' ELSE 'FAILED' END "
                        + "WHERE status IN ('PENDING', 'SENDING') AND (expires_at <= :now "
                        + "OR (status = 'SENDING' AND attempts >= :max AND claimed_at < :stale))")
                .param("now", now).param("max", MAX_ATTEMPTS).param("stale", now.minus(CLAIM)).update();

        List<Due> due = jdbc.sql("""
                        UPDATE notification_outbox o SET status = 'SENDING', claimed_at = :now, attempts = attempts + 1
                        FROM job_user u
                        WHERE u.id = o.user_id AND o.id IN (
                            SELECT id FROM notification_outbox
                            WHERE (status = 'PENDING' AND send_after <= :now)
                               OR (status = 'SENDING' AND claimed_at < :stale)
                            ORDER BY send_after LIMIT :batch FOR UPDATE SKIP LOCKED)
                        RETURNING o.id, o.user_id, o.type, o.job_id, o.booking_id, o.attempts, u.language""")
                .param("now", now).param("stale", now.minus(CLAIM)).param("batch", BATCH)
                .query(Due.class).list();
        due.forEach(this::sendOne);
        return due.size();
    }

    private void sendOne(Due due) {
        List<String> tokens = jdbc.sql("SELECT token FROM push_target WHERE user_id = ?")
                .param(due.userId).query(String.class).list();
        PushType.Text text = PushType.valueOf(due.type).text(due.language);
        Map<String, String> data = data(due);
        boolean sent = false;
        boolean tryAgain = false;
        for (String token : tokens) {
            PushSender.Result result;
            try {
                result = sender.send(token, text.title(), text.body(), data);
            } catch (RuntimeException e) {
                log.warn("Push failed: {}", e.getClass().getSimpleName());
                result = PushSender.Result.TRY_AGAIN;
            }
            switch (result) {
                case SENT -> sent = true;
                case TRY_AGAIN -> tryAgain = true;
                case TOKEN_GONE -> jdbc.sql("DELETE FROM push_target WHERE token = ?").param(token).update();
            }
        }
        // If one phone got it, do not repeat it there just because another phone failed
        String status = sent ? "SENT" : !tryAgain ? "SKIPPED" : due.attempts >= MAX_ATTEMPTS ? "FAILED" : "PENDING";
        jdbc.sql("UPDATE notification_outbox SET status = ?, send_after = ? WHERE id = ?")
                .params(status, utc(clock.instant().plus(Duration.ofMinutes(due.attempts))), due.id).update();
    }

    /** Same shape as the live server: one "data" key that holds a JSON string. */
    private Map<String, String> data(Due due) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("type", due.type);
        data.put("jobId", due.jobId);
        data.put("bookingId", due.bookingId);
        data.put("dedupeKey", due.id);
        try {
            return Map.of("data", mapper.writeValueAsString(data));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }

    /** A phone belongs to whoever logged in on it last. */
    @Transactional
    public void register(Caller caller, OtherDTO.Device device) {
        jdbc.sql("DELETE FROM push_target WHERE token = ? OR (user_id = ? AND app_id = ? AND device_id = ?)")
                .params(device.token(), caller.id(), device.appId(), device.deviceId()).update();
        jdbc.sql("DELETE FROM push_target WHERE id IN (SELECT id FROM push_target WHERE user_id = ? "
                        + "ORDER BY last_seen DESC OFFSET ?)").params(caller.id(), PHONES_PER_PERSON - 1).update();
        jdbc.sql("INSERT INTO push_target (id, user_id, app_id, device_id, token, last_seen) VALUES (?, ?, ?, ?, ?, ?) "
                        + "ON CONFLICT DO NOTHING")
                .params(UUID.randomUUID(), caller.id(), device.appId(), device.deviceId(), device.token(),
                        utc(clock.instant())).update();
    }

    @Transactional
    public void unregister(Caller caller, String deviceId) {
        jdbc.sql("DELETE FROM push_target WHERE user_id = ? AND device_id = ?").params(caller.id(), deviceId).update();
    }

    static OffsetDateTime utc(Instant at) {
        return at.atOffset(ZoneOffset.UTC);
    }
}
