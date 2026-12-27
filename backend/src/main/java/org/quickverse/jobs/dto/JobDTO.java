package org.quickverse.jobs.dto;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.quickverse.jobs.entity.Job;
import org.quickverse.jobs.entity.JobDetail;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

public final class JobDTO {

    private JobDTO() {
    }

    public record Slot(@NotNull Instant startsAt, @Min(1) @Max(20) int capacity) {
    }

    public record Slots(@NotEmpty @Size(max = 120) List<@NotNull @Valid Slot> slots) {
    }

    /** clientRef: a random ID made once by the app for each form, so a double tap posts only one job. */
    public record Save(
            @Size(max = 64) String clientRef,
            @NotNull Job.Kind kind,
            @NotBlank @Size(max = 60) String category,
            @NotBlank @Size(max = 80) String title,
            @Size(max = 120) String photoKey,
            @NotNull Boolean indoor,
            @NotNull Job.Urgency urgency,
            LocalDate joinBy,
            @Min(1) @Max(50) int peopleNeeded,
            @Min(1) @Max(10_000_000) int payMin,
            @Min(1) @Max(10_000_000) int payMax,
            @NotNull Job.PayUnit payUnit,
            @Size(max = 40) String payday,
            Job.Shift shift,
            LocalTime workFrom,
            LocalTime workTo,
            @Size(max = 40) String weeklyOff,
            Instant startsAt,
            @Size(max = 40) List<@NotNull @Valid JobDetail> details,
            @Size(max = 500) String note,
            @NotBlank @Size(max = 120) String businessName,
            @Pattern(regexp = "91[6-9]\\d{9}") String secondPhone,
            @NotBlank @Size(max = 300) String address,
            @NotBlank @Size(max = 60) String area,
            @NotNull @DecimalMin("-90") @DecimalMax("90") Double lat,
            @NotNull @DecimalMin("-180") @DecimalMax("180") Double lng,
            @Size(max = 120) List<@NotNull @Valid Slot> slots) {
    }

    /** Safe for everyone. Never add the shop name, phone, address or map point here. */
    public record Card(
            UUID id, Job.Kind kind, String category, String title, String photoUrl, boolean indoor,
            Job.Urgency urgency, Instant urgentUntil, LocalDate joinBy, int peopleNeeded,
            int payMin, int payMax, Job.PayUnit payUnit, LocalTime workFrom, LocalTime workTo, Instant startsAt,
            String area, Double distanceKm, Instant postedAt) {
    }

    public record SlotView(UUID id, Instant startsAt, int free, boolean bookable) {
    }

    public record Page(
            @JsonUnwrapped Card card, String payday, Job.Shift shift, String weeklyOff, List<JobDetail> details,
            String note, int booked, List<SlotView> slots, UUID myBookingId) {
    }

    public record Counts(long regular, long oneTime, long skilled) {
    }

    /** The owner's own view, with everything they typed. */
    public record Mine(
            @JsonUnwrapped Card card, Job.Status status, String payday, Job.Shift shift, String weeklyOff,
            List<JobDetail> details, String note, String photoKey, String businessName, String secondPhone,
            String address, double lat, double lng, int booked, boolean askStillOpen, List<SlotView> slots,
            String wageWarning) {
    }

    /** hired: bookings of the people who got the job. Empty means someone else or no one. */
    public record Close(@Size(max = 50) List<@NotNull UUID> hired) {
    }

    public record Photo(String photoKey, String photoUrl) {
    }
}
