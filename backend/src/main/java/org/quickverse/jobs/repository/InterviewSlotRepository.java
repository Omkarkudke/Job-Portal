package org.quickverse.jobs.repository;

import org.quickverse.jobs.entity.InterviewSlot;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface InterviewSlotRepository extends JpaRepository<InterviewSlot, UUID> {

    List<InterviewSlot> findByJobIdOrderByStartsAt(UUID jobId);
}
