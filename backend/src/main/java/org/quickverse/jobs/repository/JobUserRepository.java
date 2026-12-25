package org.quickverse.jobs.repository;

import jakarta.persistence.LockModeType;
import org.quickverse.jobs.entity.JobUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;
import java.util.UUID;

public interface JobUserRepository extends JpaRepository<JobUser, UUID> {

    Optional<JobUser> findByPhone(String phone);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from JobUser u where u.id = :id")
    Optional<JobUser> lock(UUID id);
}
