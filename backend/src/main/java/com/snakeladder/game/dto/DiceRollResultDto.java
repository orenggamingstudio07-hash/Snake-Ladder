package com.snakeladder.game.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.snakeladder.game.enums.TokenColor;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DiceRollResultDto {
    private UUID matchId;
    private UUID playerId;
    private String playerName;
    private TokenColor tokenColor;
    private Integer roll;
    private Integer fromPosition;
    private Integer toPosition;
    private String eventType; // "NORMAL", "SNAKE", "LADDER", "WIN"
    private String message;
    private UUID nextTurnPlayerId;
    private String nextTurnPlayerName;
    @JsonProperty("isGameOver")
    private boolean isGameOver;
    private UUID winnerId;
    private String winnerName;
    private SettlementDto settlement;
    private List<MatchPlayerDto> updatedPlayers;
}

