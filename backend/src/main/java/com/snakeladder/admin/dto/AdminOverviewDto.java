package com.snakeladder.admin.dto;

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
public class AdminOverviewDto {
    private long totalPlayers;
    private long humanPlayers;
    private long guestPlayers;
    private long botPlayers;
    private long totalRooms;
    private long activeRooms;
    private long totalMatches;
    private long completedMatches;
    private long activeMatches;
    private long cancelledMatches;
    private long onlineMatches;
    private long botMatches;
    private BigDecimal totalPoolVolume;
    private BigDecimal totalCommissionEarned;
    private BigDecimal totalPrizesPaid;
    private BigDecimal totalWalletBalance;
    private BigDecimal commissionRate;
    private boolean gamotechConfigured;
    private String gamotechOperationsUrl;
    private List<RoomPerformanceDto> roomBreakdown;
    private List<AdminMatchSummaryDto> recentMatches;
    private List<AdminSettlementDto> recentSettlements;
    private Instant generatedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RoomPerformanceDto {
        private String roomName;
        private long matchesCount;
        private BigDecimal poolVolume;
        private BigDecimal commissionEarned;
    }
}
