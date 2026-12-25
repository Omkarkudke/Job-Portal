package org.quickverse.jobs.dto;

import jakarta.validation.constraints.NotNull;
import org.quickverse.jobs.entity.Booking;

import java.time.Instant;
import java.util.UUID;

public final class BookingDTO {

    private BookingDTO() {
    }

    public record Create(@NotNull UUID slotId) {
    }

    public record Cancel(@NotNull Booking.CancelReason reason) {
    }

    public record Attendance(@NotNull Boolean came) {
    }

    public record Outcome(@NotNull Boolean gotJob) {
    }

    public record Contact(String businessName, String phone, String secondPhone, String address, double lat, double lng) {
    }

    /** contact is null once the booking is cancelled or missed. */
    public record View(UUID id, String reference, Booking.Status status, Instant startsAt, boolean lateCancel,
                       boolean disputed, JobDTO.Card job, Contact contact) {
    }

    /** What the owner sees. phone is null once the booking is cancelled or missed. */
    public record Person(UUID id, String reference, Booking.Status status, Instant startsAt, String name, String phone,
                         boolean lateCancel, boolean disputed) {
    }
}
