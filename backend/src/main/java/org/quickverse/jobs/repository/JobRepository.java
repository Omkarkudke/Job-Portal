package org.quickverse.jobs.repository;

import jakarta.persistence.LockModeType;
import org.quickverse.jobs.entity.Job;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface JobRepository extends JpaRepository<Job, UUID> {

    /** Every change to a job or its bookings takes this lock first, so two changes can never cross. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select j from Job j where j.id = :id")
    Optional<Job> lock(UUID id);

    /**
     * For a new booking only. Many people can hold this at once, so they don't wait for each other, but lock() waits for
     * them and they wait for lock(). The time itself is locked with InterviewSlotRepository.lock.
     */
    @Lock(LockModeType.PESSIMISTIC_READ)
    @Query("select j from Job j where j.id = :id")
    Optional<Job> lockForBooking(UUID id);

    Optional<Job> findByEmployerIdAndClientRef(UUID employerId, String clientRef);

    /** Without the emptied jobs of someone who deleted their profile and came back. */
    @Query("select j from Job j where j.employerId = :employerId and j.lat <> 0 order by j.postedAt desc")
    Page<Job> findOwn(UUID employerId, Pageable pageable);

    Page<Job> findAllByOrderByPostedAtDesc(Pageable pageable);

    int countByEmployerIdAndPostedAtAfter(UUID employerId, Instant after);

    int countByEmployerIdAndStatusIn(UUID employerId, Collection<Job.Status> statuses);

    @Query("select j.id from Job j where j.employerId = :employerId and j.status in :statuses order by j.id")
    List<UUID> findIds(UUID employerId, Collection<Job.Status> statuses);
}
