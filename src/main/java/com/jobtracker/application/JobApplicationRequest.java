package com.jobtracker.application;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record JobApplicationRequest(
        @NotBlank @Size(max = 150) String company,
        @Size(max = 150) String role,
        @Size(max = 150) String location,
        @Size(max = 50) String source,
        @NotNull Status status,
        LocalDate appliedOn,
        LocalDate followUpOn,
        @Size(max = 500) @Pattern(regexp = "^(https?://.*)?$", message = "must start with http:// or https://") String link,
        @Size(max = 150) String contact,
        @Size(max = 2000) String notes) {
}
