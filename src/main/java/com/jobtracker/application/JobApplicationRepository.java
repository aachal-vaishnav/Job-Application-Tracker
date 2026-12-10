package com.jobtracker.application;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface JobApplicationRepository
        extends JpaRepository<JobApplication, Long>, JpaSpecificationExecutor<JobApplication> {

    Optional<JobApplication> findByIdAndOwnerId(Long id, Long ownerId);

    List<JobApplication> findByOwnerIdAndFollowUpOnLessThanEqualAndStatusNotIn(
            Long ownerId, LocalDate date, Collection<Status> closedStatuses);

    @Query("select a.status, count(a) from JobApplication a where a.owner.id = :ownerId group by a.status")
    List<Object[]> countByStatus(@Param("ownerId") Long ownerId);
}
