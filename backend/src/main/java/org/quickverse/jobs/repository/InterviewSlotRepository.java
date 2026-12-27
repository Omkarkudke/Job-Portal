package org.quickverse.jobs.repository;

import jakarta.persistence.LockModeType;
import org.quickverse.jobs.entity.InterviewSlot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface InterviewSlotRepository extends JpaRepository<InterviewSlot, UUID> {

    /** Two people can never take the last place at the same moment. Lock the job first. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from InterviewSlot s where s.id = :id")
    Optional<InterviewSlot> lock(UUID id);

    List<InterviewSlot> findByJobIdOrderByStartsAt(UUID jobId);
}
