package org.quickverse.jobs.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "booking")
@Getter
@Setter
public class Booking {

    public enum Status {
        BOOKED, CANCELLED, CANCELLED_BY_EMPLOYER, ATTENDED, NO_SHOW, HIRED, NOT_HIRED;

        /** Phone numbers and the address are shown only in these states. */
        public boolean showsContact() {
            return this == BOOKED || this == ATTENDED || this == HIRED;
        }
    }

    public enum CancelReason { GOT_ANOTHER_JOB, TOO_FAR, NOT_WELL, OTHER }

    @Id
    private UUID id;
    private String reference;
    private UUID jobId;
    private UUID workerId;
    private UUID slotId;
    private Instant startsAt;
    @Enumerated(EnumType.STRING)
    private Status status;
    @Enumerated(EnumType.STRING)
    private CancelReason cancelReason;
    private boolean lateCancel;
    private Instant noShowAt;
    private boolean disputed;
    private Instant createdAt;
}
