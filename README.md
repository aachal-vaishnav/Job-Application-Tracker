# Job Tracker

A multi-user job application tracker. Register, log in, and keep every application, follow-up date and referral contact in one private place. Built with Spring Boot, Spring Security (JWT), JPA and MySQL/PostgreSQL, and packaged with Docker.

**Live demo:** https://job-application-tracker-bxex.onrender.com/

## Features

- One-click demo: a temporary account with sample applications (no sign-up)
- Register and log in; passwords hashed with BCrypt, stateless JWT authentication
- Each user sees only their own data (ownership enforced in the service layer)
- Create, read, update and delete applications with validation
- Status pipeline: Wishlist, Applied, Test, Interview, Offer, Rejected, Ghosted
- Search, status filter and pagination
- "Follow-ups due" reminders and per-status statistics
- CSV export (with CSV-injection protection)
- Swagger UI for the API, health endpoint, global exception handling
- Unit tests (Mockito) and integration tests (MockMvc)

## Tech stack

React, Java 21, Spring Boot 3.3, Spring Security 6, Spring Data JPA (Hibernate), JJWT, springdoc-openapi, H2 (dev/test), MySQL or PostgreSQL (prod), Maven, JUnit 5, Mockito, Docker.

## Architecture

```
Browser (React)           --JSON + Bearer token-->  JwtAuthFilter
                                                        |
                                   Controller -> Service -> Repository -> Database
```

| Package       | Responsibility                                           |
|---------------|----------------------------------------------------------|
| `auth`        | register / login, DTOs                                   |
| `security`    | JWT creation and validation, request filter, principal   |
| `application` | job application entity, repository, service, controller  |
| `user`        | user entity and repository                               |
| `exception`   | custom exceptions and one global `@RestControllerAdvice` |
| `config`      | `SecurityConfig`, OpenAPI setup                          |

Design notes:
- Services always query by `id AND ownerId`, so another user's record looks like "404 not found" (no information leak).
- Filtering uses JPA `Specification`, so optional filters are built safely and work on every database.
- Pagination is capped (max 100 per page) and sorted by a fixed field.

## Run locally

Requirements: JDK 21, Maven 3.9+.

```bash
# dev profile: in-memory H2 database, dev-only secret
mvn spring-boot:run "-Dspring-boot.run.profiles=dev"
```

Open http://localhost:8080 (app) or http://localhost:8080/swagger-ui.html (API docs).

Run the tests:

```bash
mvn clean verify
```

## Run with Docker (app + MySQL)

```bash
cp .env.example .env        # then edit the three values
docker compose up --build
```

Open http://localhost:8080.

## Configuration (environment variables)

| Variable              | Purpose                                              | Required in prod |
|-----------------------|------------------------------------------------------|------------------|
| `JWT_SECRET`          | HMAC signing key, 32+ random characters              | Yes              |
| `DB_URL`              | JDBC URL, e.g. `jdbc:mysql://host:3306/jobtracker` or `jdbc:postgresql://host:5432/jobtracker` | Yes |
| `DB_USERNAME`         | database user                                        | Yes              |
| `DB_PASSWORD`         | database password                                    | Yes              |
| `PORT`                | HTTP port (most hosts set this for you)              | No               |
| `JWT_EXPIRY_MINUTES`  | token lifetime, default 120                          | No               |
| `DDL_AUTO`            | Hibernate schema mode, default `update`              | No               |

The app refuses to start if `JWT_SECRET` is missing or shorter than 32 characters.

## Deploying to a cloud host

Any host that can run a Dockerfile works (Render, Railway, Fly.io, a VPS). Steps are the same:

1. Push this repo to GitHub.
2. Create a managed MySQL or PostgreSQL database on the host.
3. Create a web service from the repo using the `Dockerfile`.
4. Set the environment variables from the table above. `DB_URL` must be a **JDBC** URL; if your host shows a `postgres://user:pass@host/db` URL, convert it to `jdbc:postgresql://host:5432/db` and pass the user and password separately.
5. Deploy, then open the service URL. Check `/actuator/health` returns `{"status":"UP"}`.
6. Put the live link at the top of this README.

Free plans change often and some free databases expire or sleep, so check the host's current terms before relying on one.

## API overview

| Method | Path                         | Auth | Description                          |
|--------|------------------------------|------|--------------------------------------|
| POST   | `/api/auth/register`         | no   | create account, returns JWT          |
| POST   | `/api/auth/login`            | no   | log in, returns JWT                  |
| GET    | `/api/applications`          | yes  | list; params `status`, `q`, `page`, `size` |
| POST   | `/api/applications`          | yes  | create                               |
| GET    | `/api/applications/{id}`     | yes  | get one                              |
| PUT    | `/api/applications/{id}`     | yes  | update                               |
| DELETE | `/api/applications/{id}`     | yes  | delete                               |
| GET    | `/api/applications/due`      | yes  | follow-ups due today or earlier      |
| GET    | `/api/applications/stats`    | yes  | count per status                     |
| GET    | `/api/applications/export`   | yes  | CSV download                         |

Send the token as `Authorization: Bearer <token>`.

## Security notes

- BCrypt (strength 12) password hashing; generic "invalid email or password" message on login failure.
- JWT signed with an environment-provided secret; no secrets in the repo.
- CSRF protection is off because the API is stateless and uses a bearer header, not cookies.
- Input validation on every request; job links must start with http:// or https://; the UI escapes all values before rendering.
- The browser UI keeps the token in `localStorage`. That is fine for a personal project; a hardened version would use short-lived access tokens with HttpOnly refresh cookies.

## Possible next steps

Flyway migrations, refresh tokens, login rate limiting, email reminders for due follow-ups, Testcontainers tests against real MySQL, CI with GitHub Actions.
