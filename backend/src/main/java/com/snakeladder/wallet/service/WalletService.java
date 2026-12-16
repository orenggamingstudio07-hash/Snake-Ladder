package com.snakeladder.wallet.service;

import com.snakeladder.wallet.entity.Wallet;
import com.snakeladder.wallet.entity.WalletTransaction;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public interface WalletService {
    Wallet getWalletByPlayerId(UUID playerId);
    Wallet reserveEntryFee(UUID playerId, UUID matchId, BigDecimal amount);
    void creditWinnings(UUID playerId, UUID matchId, BigDecimal amount);
    void refundEntryFee(UUID playerId, UUID matchId, BigDecimal amount);
    void releaseReservation(UUID playerId, UUID matchId);
    void addDemoFunds(UUID playerId, BigDecimal amount);
    List<WalletTransaction> getTransactionsByPlayerId(UUID playerId);
}

