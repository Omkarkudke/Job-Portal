package org.quickverse.jobs.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "report")
@Getter
@Setter
public class Report {

    public enum About { JOB, PERSON }

    public enum Reason { ASKED_FOR_MONEY, NOT_REAL, DIFFERENT_PAY_OR_WORK, BAD_BEHAVIOUR, OTHER }

    public enum Status { OPEN, RESOLVED }

    @Id
    private UUID id;
    private UUID reporterId;
    private UUID jobId;
    private UUID reportedUserId;
    @Enumerated(EnumType.STRING)
    private About about;
    @Enumerated(EnumType.STRING)
    private Reason reason;
    private String text;
    @Enumerated(EnumType.STRING)
    private Status status;
    private Instant createdAt;
    private Instant resolveDue;
    private Instant resolvedAt;
}
