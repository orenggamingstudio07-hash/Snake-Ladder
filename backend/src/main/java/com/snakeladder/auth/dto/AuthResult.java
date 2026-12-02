package com.snakeladder.auth.dto;

import org.springframework.http.ResponseCookie;

public record AuthResult(AuthResponse response, ResponseCookie cookie) {
}

