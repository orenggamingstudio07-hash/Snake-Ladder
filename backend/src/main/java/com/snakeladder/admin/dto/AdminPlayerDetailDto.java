package com.snakeladder.admin.dto;

import com.snakeladder.game.dto.MatchHistoryItemDto;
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
public class AdminPlayerDetailDto {
    private AdminPlayerDto player;
    private List<MatchHistoryItemDto> recentMatches;
    private List<WalletTransactionDto> transactions;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class WalletTransactionDto {
        private UUID id;
        private UUID matchId;
        private String transactionType;
        private BigDecimal amount;
        private String referenceId;
        private Instant createdAt;
    }
}
