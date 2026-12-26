package com.jobtracker.application;

import com.jobtracker.exception.NotFoundException;
import com.jobtracker.user.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Every method takes the logged-in user's id and filters by it, so one user can never
 * read or change another user's data (a foreign id simply looks like "not found").
 */
@Service
@Transactional(readOnly = true)
public class JobApplicationService {

    private static final List<Status> CLOSED = List.of(Status.OFFER, Status.REJECTED, Status.GHOSTED);

    private final JobApplicationRepository repo;
    private final UserRepository users;

    public JobApplicationService(JobApplicationRepository repo, UserRepository users) {
        this.repo = repo;
        this.users = users;
    }

    @Transactional
    public JobApplicationResponse create(Long userId, JobApplicationRequest req) {
        JobApplication a = new JobApplication();
        a.setOwner(users.getReferenceById(userId));
        apply(a, req);
        return JobApplicationResponse.from(repo.save(a));
    }

    public JobApplicationResponse get(Long userId, Long id) {
        return JobApplicationResponse.from(find(userId, id));
    }

    @Transactional
    public JobApplicationResponse update(Long userId, Long id, JobApplicationRequest req) {
        JobApplication a = find(userId, id);
        apply(a, req);
        return JobApplicationResponse.from(a);
    }

    @Transactional
    public void delete(Long userId, Long id) {
        repo.delete(find(userId, id));
    }

    public PageResponse<JobApplicationResponse> search(Long userId, Status status, String q, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.DESC, "id"));
        Page<JobApplicationResponse> result = repo.findAll(spec(userId, status, q), pageable)
                .map(JobApplicationResponse::from);
        return PageResponse.from(result);
    }

    public List<JobApplicationResponse> dueFollowUps(Long userId) {
        return repo.findByOwnerIdAndFollowUpOnLessThanEqualAndStatusNotIn(userId, LocalDate.now(ZoneId.of("Asia/Kolkata")), CLOSED)
                .stream().map(JobApplicationResponse::from).toList();
    }

    public Map<String, Long> stats(Long userId) {
        Map<String, Long> result = new LinkedHashMap<>();
        for (Status s : Status.values()) {
            result.put(s.name(), 0L);
        }
        for (Object[] row : repo.countByStatus(userId)) {
            result.put(((Status) row[0]).name(), ((Number) row[1]).longValue());
        }
        return result;
    }

    public String exportCsv(Long userId) {
        StringBuilder sb = new StringBuilder("id,company,role,location,source,status,appliedOn,followUpOn,link,contact,notes\n");
        for (JobApplication a : repo.findAll(spec(userId, null, null), Sort.by(Sort.Direction.DESC, "id"))) {
            sb.append(a.getId());
            for (Object v : new Object[]{a.getCompany(), a.getRole(), a.getLocation(), a.getSource(), a.getStatus(),
                    a.getAppliedOn(), a.getFollowUpOn(), a.getLink(), a.getContact(), a.getNotes()}) {
                sb.append(',').append(csvCell(v));
            }
            sb.append('\n');
        }
        return sb.toString();
    }

    // ---- helpers ----

    private JobApplication find(Long userId, Long id) {
        return repo.findByIdAndOwnerId(id, userId)
                .orElseThrow(() -> new NotFoundException("Application not found"));
    }

    private void apply(JobApplication a, JobApplicationRequest r) {
        a.setCompany(r.company().trim());
        a.setRole(clean(r.role()));
        a.setLocation(clean(r.location()));
        a.setSource(clean(r.source()));
        a.setStatus(r.status());
        a.setAppliedOn(r.appliedOn());
        a.setFollowUpOn(r.followUpOn());
        a.setLink(clean(r.link()));
        a.setContact(clean(r.contact()));
        a.setNotes(clean(r.notes()));
    }

    private static String clean(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static Specification<JobApplication> spec(Long userId, Status status, String q) {
        Specification<JobApplication> spec = (root, cq, cb) -> cb.equal(root.get("owner").get("id"), userId);
        if (status != null) {
            spec = spec.and((root, cq, cb) -> cb.equal(root.get("status"), status));
        }
        if (q != null && !q.isBlank()) {
            String like = "%" + q.trim().toLowerCase() + "%";
            spec = spec.and((root, cq, cb) -> cb.or(
                    cb.like(cb.lower(root.get("company")), like),
                    cb.like(cb.lower(root.get("role")), like),
                    cb.like(cb.lower(root.get("location")), like),
                    cb.like(cb.lower(root.get("contact")), like)));
        }
        return spec;
    }

    /** Quotes a CSV cell and neutralises spreadsheet formulas (CSV injection). */
    private static String csvCell(Object v) {
        String s = v == null ? "" : v.toString();
        if (!s.isEmpty() && "=+-@".indexOf(s.charAt(0)) >= 0) {
            s = "'" + s;
        }
        return "\"" + s.replace("\"", "\"\"") + "\"";
    }
}
