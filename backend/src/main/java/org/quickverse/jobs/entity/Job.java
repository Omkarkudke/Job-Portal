package org.quickverse.jobs.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "job")
@Getter
@Setter
public class Job {

    public enum Kind { REGULAR, ONE_TIME, SKILLED }

    public enum Urgency { URGENT, THIS_WEEK, NO_HURRY }

    public enum PayUnit { MONTH, WEEK, DAY, PIECE, JOB }

    public enum Shift { DAY, NIGHT, CHANGES }

    /** HELD means several people reported it. Only an admin can bring it back. */
    public enum Status { LIVE, HIDDEN, HELD, CLOSED, REMOVED }

    @Id
    private UUID id;
    private UUID employerId;
    private String clientRef;
    @Enumerated(EnumType.STRING)
    private Kind kind;
    private String category;
    private String title;
    private String photoKey;
    private boolean indoor;
    @Enumerated(EnumType.STRING)
    private Urgency urgency;
    private Instant urgentUntil;
    private LocalDate joinBy;
    private int peopleNeeded;
    private int payMin;
    private int payMax;
    @Enumerated(EnumType.STRING)
    private PayUnit payUnit;
    private String payday;
    @Enumerated(EnumType.STRING)
    private Shift shift;
    // Clock times in India, not moments, so they must not be shifted to UTC
    @JdbcTypeCode(SqlTypes.LOCAL_TIME)
    private LocalTime workFrom;
    @JdbcTypeCode(SqlTypes.LOCAL_TIME)
    private LocalTime workTo;
    private String weeklyOff;
    private Instant startsAt;
    @JdbcTypeCode(SqlTypes.JSON)
    private List<JobDetail> details;
    private String note;
    private String businessName;
    private String secondPhone;
    private String address;
    private String area;
    private double lat;
    private double lng;
    @Enumerated(EnumType.STRING)
    private Status status;
    private Instant postedAt;
    private Instant nextCheckAt;
    private Instant checkExpiresAt;
    private Instant closedAt;
}
