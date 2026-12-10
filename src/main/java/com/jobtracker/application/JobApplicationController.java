package com.jobtracker.application;

import com.jobtracker.security.UserPrincipal;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/applications")
@SecurityRequirement(name = "bearerAuth")
public class JobApplicationController {

    private final JobApplicationService service;

    public JobApplicationController(JobApplicationService service) {
        this.service = service;
    }

    @GetMapping
    public PageResponse<JobApplicationResponse> list(@AuthenticationPrincipal UserPrincipal me,
                                                     @RequestParam(required = false) Status status,
                                                     @RequestParam(required = false) String q,
                                                     @RequestParam(defaultValue = "0") int page,
                                                     @RequestParam(defaultValue = "20") int size) {
        return service.search(me.getId(), status, q, page, size);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public JobApplicationResponse create(@AuthenticationPrincipal UserPrincipal me,
                                         @Valid @RequestBody JobApplicationRequest request) {
        return service.create(me.getId(), request);
    }

    @GetMapping("/{id}")
    public JobApplicationResponse get(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long id) {
        return service.get(me.getId(), id);
    }

    @PutMapping("/{id}")
    public JobApplicationResponse update(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long id,
                                         @Valid @RequestBody JobApplicationRequest request) {
        return service.update(me.getId(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long id) {
        service.delete(me.getId(), id);
    }

    @GetMapping("/due")
    public List<JobApplicationResponse> due(@AuthenticationPrincipal UserPrincipal me) {
        return service.dueFollowUps(me.getId());
    }

    @GetMapping("/stats")
    public Map<String, Long> stats(@AuthenticationPrincipal UserPrincipal me) {
        return service.stats(me.getId());
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> export(@AuthenticationPrincipal UserPrincipal me) {
        byte[] csv = service.exportCsv(me.getId()).getBytes(StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"job-applications.csv\"")
                .contentType(MediaType.parseMediaType("text/csv; charset=utf-8"))
                .body(csv);
    }
}
