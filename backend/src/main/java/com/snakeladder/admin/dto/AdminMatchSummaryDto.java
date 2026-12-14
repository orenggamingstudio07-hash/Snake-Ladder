package com.snakeladder.admin.dto;

import com.snakeladder.game.enums.MatchStatus;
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
public class AdminMatchSummaryDto {
    private UUID id;
    private String roundId;
    private String roomName;
    private MatchStatus status;
    private BigDecimal entryFee;
    private Integer maxPlayers;
    private int currentPlayersCount;
    private int humanPlayersCount;
    private int botPlayersCount;
    private BigDecimal totalPool;
    private UUID winnerId;
    private String winnerName;
    private Instant createdAt;
    private Instant completedAt;
}
