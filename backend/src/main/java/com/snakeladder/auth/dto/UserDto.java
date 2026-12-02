package com.snakeladder.auth.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserDto {
    private UUID id;
    private String username;
    private String email;
    private String displayName;
    private String avatarUrl;
    @JsonProperty("isGuest")
    private boolean isGuest;
    @JsonProperty("isBot")
    private boolean isBot;
    private BigDecimal availableBalance;
    private BigDecimal reservedBalance;
    private Instant createdAt;
}

