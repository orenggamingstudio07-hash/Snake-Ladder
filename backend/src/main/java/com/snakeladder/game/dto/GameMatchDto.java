package com.snakeladder.game.dto;

import com.snakeladder.game.enums.MatchStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GameMatchDto {
    private UUID id;
    private UUID roomId;
    private String roomName;
    private BigDecimal entryFee;
    private BigDecimal totalPool;
    private BigDecimal winUpTo;
    private Integer maxPlayers;
    private MatchStatus status;
    private UUID currentTurnPlayerId;
    private String currentTurnPlayerName;
    private UUID winnerId;
    private String winnerName;
    private Integer boardVersion;
    private Map<Integer, Integer> snakes;
    private Map<Integer, Integer> ladders;
    private List<MatchPlayerDto> players;
    private Instant startedAt;
    private Instant completedAt;
    private SettlementDto settlement;
    private DiceRollResultDto lastRollResult;
    private Long diceRollCount;
    private Map<UUID, Integer> autoRollsUsed;
    private BigDecimal operatorBalance;
}

