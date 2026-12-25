package org.quickverse.jobs.repository;

import org.quickverse.jobs.entity.Report;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ReportRepository extends JpaRepository<Report, UUID> {

    Page<Report> findByStatusOrderByCreatedAt(Report.Status status, Pageable pageable);

    boolean existsByReporterIdAndAboutAndJobIdAndReportedUserId(
            UUID reporterId, Report.About about, UUID jobId, UUID reportedUserId);

    int countByJobIdAndAboutAndStatus(UUID jobId, Report.About about, Report.Status status);
}
