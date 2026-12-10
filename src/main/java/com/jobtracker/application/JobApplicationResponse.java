package com.jobtracker.application;

import java.time.Instant;
import java.time.LocalDate;

public record JobApplicationResponse(
        Long id, String company, String role, String location, String source, Status status,
        LocalDate appliedOn, LocalDate followUpOn, String link, String contact, String notes,
        Instant createdAt, Instant updatedAt) {

    public static JobApplicationResponse from(JobApplication a) {
        return new JobApplicationResponse(a.getId(), a.getCompany(), a.getRole(), a.getLocation(),
                a.getSource(), a.getStatus(), a.getAppliedOn(), a.getFollowUpOn(), a.getLink(),
                a.getContact(), a.getNotes(), a.getCreatedAt(), a.getUpdatedAt());
    }
}
