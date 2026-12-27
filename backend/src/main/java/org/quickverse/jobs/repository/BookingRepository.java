package org.quickverse.jobs.repository;

import org.quickverse.jobs.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BookingRepository extends JpaRepository<Booking, UUID> {

    @Query("select b.jobId from Booking b where b.id = :id")
    Optional<UUID> findJobId(UUID id);

    List<Booking> findByWorkerIdOrderByStartsAtDesc(UUID workerId);

    List<Booking> findByWorkerIdAndStatusAndStartsAtAfter(UUID workerId, Booking.Status status, Instant after);

    List<Booking> findByJobIdOrderByStartsAt(UUID jobId);

    List<Booking> findByJobIdAndStatus(UUID jobId, Booking.Status status);

    boolean existsByJobIdAndWorkerIdAndStatusIn(UUID jobId, UUID workerId, Collection<Booking.Status> statuses);

    int countByWorkerIdAndCreatedAtAfter(UUID workerId, Instant after);

    @Query("select b.id from Booking b where b.jobId = :jobId and b.workerId = :workerId and b.status = 'BOOKED'")
    Optional<UUID> findActive(UUID jobId, UUID workerId);

    int countByJobIdAndStatus(UUID jobId, Booking.Status status);

    @Query("select b.noShowAt from Booking b where b.workerId = :workerId and b.status = 'NO_SHOW' "
            + "and b.disputed = false and b.noShowAt > :after order by b.noShowAt desc")
    List<Instant> findMisses(UUID workerId, Instant after);

    @Query(value = "select nextval('booking_reference')", nativeQuery = true)
    long nextReference();
}
