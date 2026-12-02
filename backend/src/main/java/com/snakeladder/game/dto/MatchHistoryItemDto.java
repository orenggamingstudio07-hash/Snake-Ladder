package com.snakeladder.game.dto;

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
public class MatchHistoryItemDto {
    private UUID matchId;
    private String roundId;
    private String roomName;
    private Integer playersCount;
    private String mode;
    private Instant completedAt;
    private String result;
    private BigDecimal bet;
    private BigDecimal win;
    private BigDecimal profitLoss;
}
