package com.snakeladder.admin.dto;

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
public class AdminPlayerDto {
    private UUID id;
    private String username;
    private String displayName;
    private String email;
    private boolean guest;
    private boolean bot;
    private BigDecimal availableBalance;
    private BigDecimal reservedBalance;
    private long matchesPlayed;
    private long matchesWon;
    private Instant createdAt;
}
