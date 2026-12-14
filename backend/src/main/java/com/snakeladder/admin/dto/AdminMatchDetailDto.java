package com.snakeladder.admin.dto;

import com.snakeladder.game.dto.MatchPlayerDto;
import com.snakeladder.game.enums.MatchStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminMatchDetailDto {
    private UUID id;
    private String roundId;
    private String roomName;
    private MatchStatus status;
    private BigDecimal entryFee;
    private Integer maxPlayers;
    private BigDecimal totalPool;
    private UUID winnerId;
    private String winnerName;
    private Instant createdAt;
    private Instant startedAt;
    private Instant completedAt;
    private List<MatchPlayerDto> players;
    private AdminSettlementDto settlement;
    private List<GameEventDto> events;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GameEventDto {
        private UUID id;
        private Long sequenceNumber;
        private String eventType;
        private String payloadJson;
        private Instant createdAt;
    }
}
