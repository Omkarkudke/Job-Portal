package org.quickverse.jobs.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.quickverse.jobs.dto.OtherDTO;
import org.quickverse.jobs.entity.*;
import org.quickverse.jobs.exception.JobsErrorEnum;
import org.quickverse.jobs.interceptor.Caller;
import org.quickverse.jobs.repository.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/** Jobs go live without approval, so this is the safety net: reports, automatic hold, block and remove. */
@Slf4j
@Service
@RequiredArgsConstructor
public class ReportService {

    /** This many different people reporting a job takes it off the list until an admin looks at it. */
    static final int HOLD_AFTER = 3;
    private static final Duration RESOLVE_IN = Duration.ofDays(7);

    private final ReportRepository reports;
    private final JobRepository jobs;
    private final BookingRepository bookings;
    private final JobUserRepository userRepository;
    private final UserService users;
    private final JobChangeService changes;
    private final JdbcClient jdbc;
    private final Clock clock;

    @Transactional
    public void report(Caller caller, OtherDTO.ReportRequest request) {
        if ((request.jobId() == null) == (request.bookingId() == null)) {
            throw JobsErrorEnum.BAD_REQUEST.toException();
        }
        boolean aboutJob = request.jobId() != null;
        UUID jobId = aboutJob ? request.jobId() : bookings.findJobId(request.bookingId())
                .orElseThrow(JobsErrorEnum.BOOKING_NOT_FOUND::toException);
        Job job = jobs.lock(jobId).orElseThrow(JobsErrorEnum.JOB_NOT_FOUND::toException);
        UUID reported;
        if (aboutJob) {
            if (job.getEmployerId().equals(caller.id())) {
                throw JobsErrorEnum.NOT_ALLOWED.toException();
            }
            reported = job.getEmployerId();
        } else {
            if (!job.getEmployerId().equals(caller.id())) {
                throw JobsErrorEnum.BOOKING_NOT_FOUND.toException();
            }
            reported = bookings.findById(request.bookingId()).orElseThrow().getWorkerId();
        }
        Report.About about = aboutJob ? Report.About.JOB : Report.About.PERSON;
        if (reports.existsByReporterIdAndAboutAndJobIdAndReportedUserId(caller.id(), about, jobId, reported)) {
            return; // already reported; the answer is the same "thank you"
        }
        Instant now = clock.instant();
        Report report = new Report();
        report.setId(UUID.randomUUID());
        report.setReporterId(caller.id());
        report.setJobId(jobId);
        report.setReportedUserId(reported);
        report.setAbout(about);
        report.setReason(request.reason());
        report.setText(request.text());
        report.setStatus(Report.Status.OPEN);
        report.setCreatedAt(now);
        report.setResolveDue(now.plus(RESOLVE_IN));
        reports.saveAndFlush(report);
        log.warn("New report {} about {}: {}", report.getId(), about, request.reason());

        if (aboutJob && (job.getStatus() == Job.Status.LIVE || job.getStatus() == Job.Status.HIDDEN)
                && reports.countByJobIdAndAboutAndStatus(jobId, about, Report.Status.OPEN) >= HOLD_AFTER) {
            job.setStatus(Job.Status.HELD);
            job.setCheckExpiresAt(null);
            log.warn("Job {} is on hold after {} reports", jobId, HOLD_AFTER);
        }
    }

    // ---------- Admin ----------

    @Transactional(readOnly = true)
    public Page<Report> list(Report.Status status, int page) {
        return reports.findByStatusOrderByCreatedAt(status, PageRequest.of(Math.max(0, page), 20));
    }

    @Transactional(readOnly = true)
    public Page<Map<String, Object>> latestJobs(int page) {
        return jobs.findAllByOrderByPostedAtDesc(PageRequest.of(Math.max(0, page), 20)).map(j -> Map.of(
                "id", j.getId(), "employerId", j.getEmployerId(), "title", j.getTitle(), "kind", j.getKind(),
                "businessName", j.getBusinessName(), "area", j.getArea(), "status", j.getStatus(),
                "postedAt", j.getPostedAt(), "payMin", j.getPayMin(), "payMax", j.getPayMax()));
    }

    @Transactional
    public void resolve(Caller admin, UUID reportId, String reason) {
        Report report = reports.findById(reportId).orElseThrow(JobsErrorEnum.REPORT_NOT_FOUND::toException);
        report.setStatus(Report.Status.RESOLVED);
        report.setResolvedAt(clock.instant());
        log(admin, "RESOLVE_REPORT", reportId, reason);
    }

    @Transactional
    public void remove(Caller admin, UUID jobId, String reason) {
        Job job = jobs.lock(jobId).orElseThrow(JobsErrorEnum.JOB_NOT_FOUND::toException);
        changes.end(job, Job.Status.REMOVED);
        jobs.flush();
        resolveAll(jobId);
        log(admin, "REMOVE_JOB", jobId, reason);
    }

    /** The reports were wrong: closes them and gives the job back to its owner as hidden. */
    @Transactional
    public void restore(Caller admin, UUID jobId, String reason) {
        Job job = jobs.lock(jobId).orElseThrow(JobsErrorEnum.JOB_NOT_FOUND::toException);
        if (job.getStatus() != Job.Status.HELD) {
            throw JobsErrorEnum.WRONG_JOB_STATE.toException();
        }
        job.setStatus(Job.Status.HIDDEN);
        jobs.flush();
        resolveAll(jobId);
        log(admin, "RESTORE_JOB", jobId, reason);
    }

    @Transactional
    public void block(Caller admin, UUID userId, String reason) {
        JobUser user = userRepository.lock(userId).orElseThrow(JobsErrorEnum.USER_NOT_FOUND::toException);
        if (userId.equals(admin.id())) {
            throw JobsErrorEnum.NOT_ALLOWED.toException();
        }
        user.setBlocked(true);
        users.endEverything(userId, Job.Status.REMOVED);
        log(admin, "BLOCK_USER", userId, reason);
    }

    @Transactional
    public void unblock(Caller admin, UUID userId, String reason) {
        userRepository.lock(userId).orElseThrow(JobsErrorEnum.USER_NOT_FOUND::toException).setBlocked(false);
        log(admin, "UNBLOCK_USER", userId, reason);
    }

    private void resolveAll(UUID jobId) {
        jdbc.sql("UPDATE report SET status = 'RESOLVED', resolved_at = ? WHERE job_id = ? AND about = 'JOB' AND status = 'OPEN'")
                .params(OutboxService.utc(clock.instant()), jobId).update();
    }

    private void log(Caller admin, String action, UUID target, String reason) {
        jdbc.sql("INSERT INTO moderation_action (admin_id, action, target_id, reason, created_at) VALUES (?, ?, ?, ?, ?)")
                .params(admin.id(), action, target, reason, OutboxService.utc(clock.instant())).update();
    }
}
