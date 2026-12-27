package org.quickverse.jobs.repository;

import org.quickverse.jobs.entity.Report;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.UUID;

public interface ReportRepository extends JpaRepository<Report, UUID> {

    Page<Report> findByStatusOrderByCreatedAt(Report.Status status, Pageable pageable);

    boolean existsByReporterIdAndAboutAndJobIdAndReportedUserId(
            UUID reporterId, Report.About about, UUID jobId, UUID reportedUserId);

    /** Closing a reported job and posting it again must not get around the hold. An admin's decision ends it. */
    @Query(value = "select exists (select 1 from report r join job j on j.id = r.job_id where j.employer_id = :employerId and j.status <> 'REMOVED' "
            + "and r.about = 'JOB' and r.status = 'OPEN' group by j.id having count(*) >= :limit)", nativeQuery = true)
    boolean employerOnHold(UUID employerId, int limit);

    int countByJobIdAndAboutAndStatus(UUID jobId, Report.About about, Report.Status status);
}
