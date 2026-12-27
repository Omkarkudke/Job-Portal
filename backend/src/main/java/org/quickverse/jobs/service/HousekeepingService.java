package org.quickverse.jobs.service;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

/** Runs every hour. */
@Service
@RequiredArgsConstructor
public class HousekeepingService {

    private static final Duration ANSWER_IN = Duration.ofHours(24);

    private final JdbcClient jdbc;
    private final OutboxService outbox;
    private final Clock clock;

    private record Owned(UUID id, UUID employerId) {
    }

    @Transactional
    public void run() {
        OffsetDateTime now = OutboxService.utc(clock.instant());

        // Work that has started takes no more people
        jdbc.sql("UPDATE job SET status = 'CLOSED', closed_at = :now, check_expires_at = NULL "
                + "WHERE kind = 'ONE_TIME' AND status IN ('LIVE', 'HIDDEN', 'HELD') AND starts_at <= :now")
                .param("now", now).update();

        // No answer to "still open?" in 24 hours
        jdbc.sql("UPDATE job SET status = 'HIDDEN', check_expires_at = NULL WHERE status = 'LIVE' AND check_expires_at <= :now")
                .param("now", now).update();

        // All interview times are over
        push(PushType.JOB_NEEDS_TIMES, jdbc.sql("UPDATE job j SET status = 'HIDDEN', check_expires_at = NULL "
                        + "WHERE status = 'LIVE' AND kind <> 'ONE_TIME' AND NOT EXISTS "
                        + "(SELECT 1 FROM interview_slot s WHERE s.job_id = j.id AND s.starts_at > :now) RETURNING j.id, j.employer_id")
                .param("now", now).query(Owned.class).list());

        // Ask "still open?" 3 days after posting, then every 3 days
        push(PushType.JOB_STILL_OPEN, jdbc.sql("UPDATE job SET check_expires_at = :expires "
                        + "WHERE status = 'LIVE' AND check_expires_at IS NULL AND next_check_at <= :now RETURNING id, employer_id")
                .param("now", now).param("expires", now.plus(ANSWER_IN)).query(Owned.class).list());

        // Do not keep old data
        jdbc.sql("DELETE FROM job WHERE closed_at < ?").param(now.minusDays(180)).update();
        jdbc.sql("DELETE FROM deleted_profile d USING job_user u WHERE u.id = d.user_id AND NOT u.blocked AND d.deleted_at < ?")
                .param(now.minusDays(7)).update();
        jdbc.sql("DELETE FROM notification_outbox WHERE expires_at < ?").param(now.minusDays(30)).update();
        jdbc.sql("DELETE FROM contact_reveal WHERE seen_at < ?").param(now.minusYears(1)).update();
    }

    private void push(PushType type, List<Owned> list) {
        list.forEach(job -> outbox.add(job.employerId, type, job.id, null));
    }
}
