package org.quickverse.jobs.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.DynamicUpdate;

import java.time.Instant;
import java.util.UUID;

@Entity
@DynamicUpdate // A new name must never write back an old "blocked"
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

    /** The row stays for other people's bookings, without the phone and name. */
    public boolean isDeleted() {
        return phone.startsWith("deleted-");
    }

    /** False for bookings from before this person deleted their profile, even if they came back since. */
    public boolean showsContactFor(Instant bookedAt) {
        return !isDeleted() && adultConfirmedAt != null && !bookedAt.isBefore(adultConfirmedAt);
    }
}
