# Job Tracker

A web app to track job applications, follow-up dates and referral contacts. Each user logs in and sees only their own data.

[Open the app](https://job-application-tracker-bxex.onrender.com/)

## Features

- Register, log in, or try a demo account with sample data
- Add, edit, delete and search applications
- Track status from Wishlist to Offer
- See follow-ups that are due and counts per status
- Export to CSV

## Tech stack

- **Frontend:** React, Vite
- **Backend:** Java 21, Spring Boot, Spring Security, Spring Data JPA
- **Database:** MySQL-compatible or PostgreSQL (H2 for development and tests)
- **Tools:** Maven, JUnit 5, Mockito, Docker, GitHub Actions

## Architecture

```mermaid
flowchart LR
    U[User] --> R[React UI]
    R -->|JSON + Bearer token| F[JwtAuthFilter]
    F --> C[Controllers]
    C --> S[Services]
    S --> J[JPA Repositories]
    J --> DB[(Database)]
```

Spring Boot serves both the React build and the REST API from one Docker container.

| Package | Responsibility |
|---|---|
| `auth` | Register, login and demo accounts |
| `security` | JWT creation, validation and request filter |
| `application` | Job application entity, repository, service and controller |
| `user` | User entity and repository |
| `exception` | Custom exceptions and one global handler |
| `config` | Security and OpenAPI setup |

## Database design

```mermaid
erDiagram
    users ||--o{ job_applications : owns
    users {
        bigint id PK
        string email UK
        string name
        string password_hash
    }
    job_applications {
        bigint id PK
        bigint user_id FK
        string company
        string job_role
        string status
        date applied_on
        date follow_up_on
    }
```

## API

All `/api/applications` routes need `Authorization: Bearer <token>`.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in |
| POST | `/api/auth/demo` | Start a demo account |
| GET | `/api/applications` | List, search and filter (`status`, `q`, `page`, `size`) |
| POST | `/api/applications` | Add an application |
| GET, PUT, DELETE | `/api/applications/{id}` | View, edit or delete one |
| GET | `/api/applications/due` | Follow-ups due |
| GET | `/api/applications/stats` | Count per status |
| GET | `/api/applications/export` | Download CSV |

## Design decisions

- Records are fetched by both `id` and owner, so another user's record returns 404.
- Passwords are hashed with BCrypt, and the API is stateless with JWT.
- Page size is capped at 100.
- CSV export blocks spreadsheet formula injection.

## Run locally

Needs JDK 21, Maven 3.9+ and Node 22.

```bash
# backend
mvn spring-boot:run "-Dspring-boot.run.profiles=dev"

# frontend, in a second terminal
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. API docs are at http://localhost:8080/swagger-ui.html.

Run tests with `mvn clean verify`.

## Limitations

- No email reminders, refresh tokens or login rate limiting yet
- Demo accounts are not deleted automatically