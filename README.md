
# Job Tracker – Smart Job Application Management System

A secure, full-stack Job Application Tracker built with Java and Spring Boot to help job seekers organize applications, track interview progress, manage follow-ups, and monitor their job search journey in one place.

<p align="center">
  <strong>Java 21 | Spring Boot | Spring Security | JWT | MySQL | REST API</strong>
</p>

---

## Overview

Managing multiple job applications across different companies and platforms can become difficult.

Job Tracker provides a centralized platform where users can manage their job search activities, maintain application records, track application statuses, and stay organized with follow-up reminders.

The application supports secure user authentication and keeps each user's job application data private.

## Screenshots

### Dashboard
![Job Tracker Dashboard](docs/screenshots/01-dashboard.png)

### User Authentication
![Job Tracker Login](docs/screenshots/02-login.png)

### Create Account
![Job Tracker Registration](docs/screenshots/03-registration.png)

### Add Job Application
![Add Job Application](docs/screenshots/04-add-application.png)

### Application Management
![Application Management](docs/screenshots/05-application-management.png)

### API Documentation
![Swagger API Documentation](docs/screenshots/06-swagger.png)

---

## Features

### Authentication & Security
- User registration and login.
- JWT-based authentication.
- Password hashing using BCrypt.
- Spring Security integration.
- User-specific application data.

### Job Application Management
- Add new job applications.
- Update existing application details.
- Delete application records.
- Track company, role, location and application source.
- Store job links, notes and referral/contact information.

### Application Tracking
Track applications through the following statuses:

- Wishlist
- Applied
- Test
- Interview
- Offer
- Rejected
- Ghosted

### Dashboard & Productivity
- Application status statistics.
- Visual application progress overview.
- Search applications by company, role, location or contact.
- Filter applications by status.
- Pagination for application records.
- Follow-up tracking and due reminders.
- Export application records to CSV.

### API Documentation & Monitoring
- RESTful API architecture.
- Interactive Swagger UI documentation.
- Spring Boot Actuator health endpoint.
- Request validation and error handling.

---

## Technology Stack

| Category | Technology |
|---|---|
| Language | Java 21 |
| Backend | Spring Boot 3.3.5 |
| Security | Spring Security 6 |
| Authentication | JWT (JJWT 0.12.6) |
| Persistence | Spring Data JPA |
| ORM | Hibernate |
| Database | MySQL 8.4 |
| Frontend | HTML, CSS, JavaScript |
| API | REST APIs |
| API Documentation | Swagger / OpenAPI |
| Build Tool | Maven |
| Containerization | Docker, Docker Compose |
| Testing | JUnit 5, Mockito, MockMvc |

---

## Architecture

```text
                 USER
                   |
                   v
          HTML / CSS / JavaScript
                   |
                   v
             REST API Layer
                   |
                   v
          Spring Security + JWT
                   |
                   v
             Service Layer
                   |
                   v
           Spring Data JPA
                   |
                   v
              MySQL DB
```

---

## Getting Started

Follow these instructions to run the project locally.

### Prerequisites

Make sure you have installed:

- Java 21
- Maven 3.9+
- MySQL 8.x
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/aachal-vaishnav/Job-Application-Tracker
```

```bash
cd job-tracker
```

### 2. Create MySQL Database

Open MySQL Workbench and execute:

```sql
CREATE DATABASE jobtracker;
```

### 3. Configure Environment Variables

Configure your database credentials and JWT secret.

Example PowerShell configuration:

```powershell
$env:DB_URL="jdbc:mysql://localhost:3306/jobtracker"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password"
$env:JWT_SECRET="your_long_random_secret_key_at_least_32_characters"
```

### 4. Run the Application

```bash
mvn clean install
```

```bash
mvn spring-boot:run
```

### 5. Access the Application

| Service | URL |
|---|---|
| Job Tracker | http://localhost:8080 |
| Swagger UI | http://localhost:8080/swagger-ui/index.html |
| Health Check | http://localhost:8080/actuator/health |

---

## Docker Support

The project includes Docker configuration for containerized execution.

Docker Compose provides:

- Spring Boot application container.
- MySQL 8.4 database container.
- Persistent MySQL storage using Docker volumes.
- Database health checks.
- Application startup after database health verification.

Run using:

```bash
docker compose up --build -d
```

Stop containers:

```bash
docker compose down
```

---

## Testing

Run the automated tests using:

```bash
mvn test
```

The project includes testing support with:

- JUnit 5
- Mockito
- Spring Security Test

---

## Security Considerations

- Passwords are hashed using BCrypt.
- JWT is used for authenticated API access.
- User-specific records are protected.
- Database credentials and JWT secrets should be configured through environment variables.
- Never commit production secrets or credentials to GitHub.

---

## Future Enhancements

- Email notifications for upcoming follow-ups.
- Advanced analytics and application insights.
- Resume management.
- Interview scheduling and preparation.
- Cloud deployment.
- Automated job application insights.

---

## Author

**Aachal Vaishnav**

Aspiring Software Engineer | Java Backend Developer

Interested in building secure, scalable backend applications using Java and Spring Boot.

- GitHub: https://github.com/aachal-vaishnav/
- LinkedIn: https://www.linkedin.com/in/aachal1/

---

<p align="center">
  <strong>Built with Java, Spring Boot and a passion for software engineering.</strong>
</p>
