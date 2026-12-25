package org.quickverse.jobs.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "job_user")
@Getter
@Setter
public class JobUser {

    public enum Mode { HIRING, SEEKING }

    @Id
    private UUID id;
    private String phone;
    private String name;
    @Enumerated(EnumType.STRING)
    private Mode mode;
    private String language;
    private Instant adultConfirmedAt;
    private String noticeVersion;
    private boolean blocked;
    private Instant createdAt;
}
