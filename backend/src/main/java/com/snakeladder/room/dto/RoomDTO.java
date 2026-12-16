package com.snakeladder.room.dto;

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
public class RoomDTO {
    private UUID id;
    private String name;
    private String roomCode;
    private Integer maxPlayers;
    private BigDecimal entryFee;
    private BigDecimal totalPool;
    private BigDecimal commissionRate;
    private BigDecimal commissionAmount;
    private BigDecimal winUpTo;
    private Integer secondPrizePercent;
    private boolean enabled;
    private Instant createdAt;
}

