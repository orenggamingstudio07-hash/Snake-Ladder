package com.snakeladder.game.dto;

import com.snakeladder.settlement.enums.SettlementStatus;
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
public class SettlementDto {
    private UUID id;
    private UUID matchId;
    private UUID winnerId;
    private String winnerName;
    private boolean winnerIsBot;
    private BigDecimal entryFee;
    private BigDecimal totalPool;
    private BigDecimal commissionAmount;
    private BigDecimal prizeAmount;
    private UUID runnerUpId;
    private String runnerUpName;
    private BigDecimal runnerUpPrizeAmount;
    private BigDecimal operatorBalance;
    private SettlementStatus status;
}

