package org.quickverse.jobs.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.quickverse.jobs.entity.Report;

import java.util.UUID;

public final class OtherDTO {

    private OtherDTO() {
    }

    /** jobId to report a job. bookingId (from an owner) to report the person who booked. */
    public record ReportRequest(UUID jobId, UUID bookingId, @NotNull Report.Reason reason, @Size(max = 500) String text) {
    }

    public record Device(@NotBlank @Size(max = 80) String appId, @NotBlank @Size(max = 120) String deviceId,
                         @NotBlank @Size(max = 512) String token) {
    }

    public record AdminReason(@NotBlank @Size(max = 300) String reason) {
    }
}
