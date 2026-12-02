package com.snakeladder.game.dto;

import com.snakeladder.matchmaking.enums.MatchmakingStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MatchmakingResponseDto {
    private UUID ticketId;
    private UUID playerId;
    private MatchmakingStatus status;
    private BigDecimal entryFee;
    private Integer maxPlayers;
    private Integer queuedPlayersCount;
    private Integer realPlayersCount;
    private Integer botsCount;
    private Long remainingWaitMs;
    private BigDecimal operatorBalance;
    private GameMatchDto match;
}
