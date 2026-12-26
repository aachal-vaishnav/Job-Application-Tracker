package com.jobtracker.auth;

import com.jobtracker.application.JobApplicationRequest;
import com.jobtracker.application.JobApplicationService;
import com.jobtracker.application.Status;
import com.jobtracker.exception.ConflictException;
import com.jobtracker.exception.InvalidCredentialsException;
import com.jobtracker.security.JwtService;
import com.jobtracker.user.User;
import com.jobtracker.user.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwtService;

    private final JobApplicationService applications;

    public AuthService(UserRepository users, PasswordEncoder encoder, JwtService jwtService,
                       JobApplicationService applications) {
        this.applications = applications;
        this.users = users;
        this.encoder = encoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (users.existsByEmail(email)) {
            throw new ConflictException("Email already registered");
        }
        try {
            User user = users.saveAndFlush(new User(req.name().trim(), email, encoder.encode(req.password())));
            return toResponse(user);
        } catch (DataIntegrityViolationException ex) {
            // Two sign-ups at the same moment: the unique column rejects the second one.
            throw new ConflictException("Email already registered");
        }
    }

    /** A fresh temporary account with sample data, so visitors never share or spoil each other's demo. */
    @Transactional
    public AuthResponse demo() {
        String email = "demo-" + UUID.randomUUID() + "@example.com";
        User user = users.save(new User("Demo User", email, encoder.encode(UUID.randomUUID().toString())));
        sample(user, "Infosys", "Java Developer", Status.APPLIED, 2);
        sample(user, "TCS", "Software Engineer", Status.TEST, 0);
        sample(user, "Zoho", "Backend Developer", Status.INTERVIEW, 1);
        sample(user, "Freshworks", "Full Stack Intern", Status.OFFER, null);
        sample(user, "Wipro", "Project Engineer", Status.REJECTED, null);
        sample(user, "Razorpay", "SDE 1", Status.WISHLIST, null);
        return toResponse(user);
    }

    private void sample(User user, String company, String role, Status status, Integer followUpInDays) {
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        applications.create(user.getId(), new JobApplicationRequest(company, role, "India", "Demo", status,
                status == Status.WISHLIST ? null : today.minusDays(5),
                followUpInDays == null ? null : today.plusDays(followUpInDays),
                null, null, "Sample data"));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        User user = users.findByEmail(req.email().trim().toLowerCase())
                .orElseThrow(InvalidCredentialsException::new);
        if (!encoder.matches(req.password(), user.getPasswordHash())) {
            throw new InvalidCredentialsException();
        }
        return toResponse(user);
    }

    private AuthResponse toResponse(User user) {
        return new AuthResponse(jwtService.generate(user.getEmail()), user.getName(), user.getEmail());
    }
}
