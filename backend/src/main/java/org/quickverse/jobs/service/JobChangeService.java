package org.quickverse.jobs.service;

import lombok.RequiredArgsConstructor;
import org.quickverse.jobs.entity.Booking;
import org.quickverse.jobs.entity.InterviewSlot;
import org.quickverse.jobs.entity.Job;
import org.quickverse.jobs.repository.BookingRepository;
import org.quickverse.jobs.repository.InterviewSlotRepository;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

/** Changes used from several places. The caller must already hold the lock on the job. */
@Component
@RequiredArgsConstructor
class JobChangeService {

    static final Duration FREE_CANCEL = Duration.ofHours(2);

    private final BookingRepository bookings;
    private final InterviewSlotRepository slots;
    private final OutboxService outbox;
    private final Clock clock;

    /** Closes or removes a job and tells everyone who still has a booking. */
    void end(Job job, Job.Status status) {
        job.setStatus(status);
        job.setClosedAt(clock.instant());
        job.setCheckExpiresAt(null);
        bookings.findByJobIdAndStatus(job.getId(), Booking.Status.BOOKED).stream()
                .filter(b -> b.getStartsAt().isAfter(clock.instant()))
                .forEach(b -> {
                    release(b);
                    b.setStatus(Booking.Status.CANCELLED_BY_EMPLOYER);
                    outbox.dropFor(b.getId());
                    outbox.add(b.getWorkerId(), PushType.JOB_CLOSED, job.getId(), b.getId());
                });
    }

    void cancelByWorker(Job job, Booking booking, Booking.CancelReason reason) {
        Instant now = clock.instant();
        release(booking);
        booking.setStatus(Booking.Status.CANCELLED);
        booking.setCancelReason(reason);
        booking.setLateCancel(booking.getStartsAt().isBefore(now.plus(FREE_CANCEL)));
        outbox.dropFor(booking.getId());
        outbox.add(job.getEmployerId(), PushType.JOB_BOOKING_CANCELLED, job.getId(), booking.getId());
    }

    void release(Booking booking) {
        InterviewSlot slot = slots.findById(booking.getSlotId()).orElseThrow();
        slot.setBookedCount(slot.getBookedCount() - 1);
    }
}
