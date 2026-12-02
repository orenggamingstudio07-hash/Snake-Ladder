package com.snakeladder.controller;

import com.snakeladder.dto.HealthResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

@RestController
@RequestMapping("/api/v1/health")
@RequiredArgsConstructor
public class HealthController {

    @Value("${app.version:1.0.0}")
    private String appVersion;

    @GetMapping
    public ResponseEntity<HealthResponse> checkHealth() {
        HealthResponse response = HealthResponse.builder()
                .status("UP")
                .message("Snake & Ladder Backend is running smoothly")
                .timestamp(Instant.now())
                .version(appVersion)
                .environment("development")
                .build();
        return ResponseEntity.ok(response);
    }
}

