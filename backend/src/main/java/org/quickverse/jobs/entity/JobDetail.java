package org.quickverse.jobs.entity;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** One line on the job page, such as "Weekly off: Sunday", "Work on ladders: yes" or "Licence, must have". */
public record JobDetail(
        @NotNull Type type,
        @NotBlank @Size(max = 80) String text,
        @Size(max = 120) String value,
        Boolean yes,
        boolean must) {

    public enum Type { EXTRA, TASK, REQUIREMENT, DOCUMENT, DRESS }
}
