package com.jobtracker.auth;

public record AuthResponse(String token, String name, String email) {
}
