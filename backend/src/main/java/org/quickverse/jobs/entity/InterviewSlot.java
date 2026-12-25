package org.quickverse.jobs.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

/** A time people can book. A one-time job has exactly one: the start of the work. */
@Entity
@Table(name = "interview_slot")
@Getter
@Setter
@NoArgsConstructor
public class InterviewSlot {

    @Id
    private UUID id;
    private UUID jobId;
    private Instant startsAt;
    private int capacity;
    private int bookedCount;

    public InterviewSlot(UUID jobId, Instant startsAt, int capacity) {
        this.id = UUID.randomUUID();
        this.jobId = jobId;
        this.startsAt = startsAt;
        this.capacity = capacity;
    }

    public boolean isFull() {
        return bookedCount >= capacity;
    }
}
