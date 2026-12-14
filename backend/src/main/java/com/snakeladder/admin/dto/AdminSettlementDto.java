package com.snakeladder.admin.dto;

import com.snakeladder.settlement.enums.SettlementStatus;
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
public class AdminSettlementDto {
    private UUID id;
    private UUID matchId;
    private String roundId;
    private UUID winnerId;
    private String winnerName;
    private BigDecimal prizeAmount;
    private BigDecimal commissionAmount;
    private SettlementStatus status;
    private Instant createdAt;
}
