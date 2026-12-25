package org.quickverse.jobs.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import org.quickverse.jobs.entity.JobUser;

import java.time.Instant;

public final class ProfileDTO {

    private ProfileDTO() {
    }

    /** First screen: "I need a job" or "I'm hiring", plus the 18+ and privacy ticks. No approval by anyone. */
    public record Start(
            @NotNull JobUser.Mode mode,
            @NotNull @Pattern(regexp = "en|mr|hi") String language,
            @AssertTrue(message = "You must be 18 or over") boolean adult,
            @AssertTrue(message = "Please accept the Jobs privacy notice") boolean noticeAccepted) {
    }

    /** Send only what changes. */
    public record Update(JobUser.Mode mode, @Pattern(regexp = "en|mr|hi") String language) {
    }

    public record View(String name, String phone, JobUser.Mode mode, String language, boolean started,
                       boolean admin, Instant bookingPausedUntil) {
    }

    public record Config(boolean enabled, String noticeVersion, String area) {
    }
}
