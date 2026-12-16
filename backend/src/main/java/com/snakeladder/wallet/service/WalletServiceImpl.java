package com.snakeladder.wallet.service;

import com.snakeladder.user.entity.Player;
import com.snakeladder.user.repository.PlayerRepository;
import com.snakeladder.wallet.entity.Wallet;
import com.snakeladder.wallet.entity.WalletReservation;
import com.snakeladder.wallet.entity.WalletTransaction;
import com.snakeladder.wallet.enums.ReservationStatus;
import com.snakeladder.wallet.enums.TransactionType;
import com.snakeladder.wallet.exception.InsufficientBalanceException;
import com.snakeladder.wallet.repository.WalletRepository;
import com.snakeladder.wallet.repository.WalletReservationRepository;
import com.snakeladder.wallet.repository.WalletTransactionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class WalletServiceImpl implements WalletService {

    private final WalletRepository walletRepository;
    private final WalletReservationRepository reservationRepository;
    private final WalletTransactionRepository transactionRepository;
    private final PlayerRepository playerRepository;

    @Override
    @Transactional(readOnly = true)
    public Wallet getWalletByPlayerId(UUID playerId) {
        return walletRepository.findByPlayerId(playerId)
                .orElseGet(() -> {
                    Player player = playerRepository.findById(playerId).orElse(null);
                    if (player == null) return null;
                    Wallet newWallet = Wallet.builder()
                            .player(player)
                            .playerId(playerId)
                            .availableBalance(new BigDecimal("500.00"))
                            .reservedBalance(BigDecimal.ZERO)
                            .build();
                    return walletRepository.save(newWallet);
                });
    }

    @Override
    @Transactional
    public Wallet reserveEntryFee(UUID playerId, UUID matchId, BigDecimal amount) {
        Wallet wallet = getWalletByPlayerId(playerId);
        if (wallet == null) {
            throw new InsufficientBalanceException("Wallet not found for player");
        }

        if (wallet.getAvailableBalance().compareTo(amount) < 0) {
            throw new InsufficientBalanceException(
                    String.format("Insufficient balance: available ₹%s, required ₹%s",
                            wallet.getAvailableBalance().toPlainString(), amount.toPlainString())
            );
        }

        wallet.setAvailableBalance(wallet.getAvailableBalance().subtract(amount));
        wallet.setReservedBalance(wallet.getReservedBalance().add(amount));
        wallet = walletRepository.save(wallet);

        // Record reservation
        Player player = playerRepository.findById(playerId).orElseThrow();
        WalletReservation reservation = WalletReservation.builder()
                .player(player)
                .playerId(playerId)
                .matchId(matchId)
                .amount(amount)
                .status(ReservationStatus.COMMITTED)
                .build();
        reservationRepository.save(reservation);

        // Record transaction
        WalletTransaction tx = WalletTransaction.builder()
                .wallet(wallet)
                .walletId(wallet.getId())
                .matchId(matchId)
                .transactionType(TransactionType.ENTRY_FEE)
                .amount(amount.negate())
                .referenceId("MATCH_ENTRY_" + matchId.toString().substring(0, 8))
                .build();
        transactionRepository.save(tx);

        log.info("Reserved entry fee ₹{} for player {} in match {}", amount, playerId, matchId);
        return wallet;
    }

    @Override
    @Transactional
    public void creditWinnings(UUID playerId, UUID matchId, BigDecimal amount) {
        Wallet wallet = getWalletByPlayerId(playerId);
        if (wallet == null) return;

        wallet.setAvailableBalance(wallet.getAvailableBalance().add(amount));
        wallet = walletRepository.save(wallet);

        WalletTransaction tx = WalletTransaction.builder()
                .wallet(wallet)
                .walletId(wallet.getId())
                .matchId(matchId)
                .transactionType(TransactionType.WINNING_PRIZE)
                .amount(amount)
                .referenceId("MATCH_WIN_" + matchId.toString().substring(0, 8))
                .build();
        transactionRepository.save(tx);

        log.info("Credited winnings ₹{} for player {} in match {}", amount, playerId, matchId);
    }

    @Override
    @Transactional
    public void refundEntryFee(UUID playerId, UUID matchId, BigDecimal amount) {
        releaseReservation(playerId, matchId);
        Wallet wallet = getWalletByPlayerId(playerId);
        if (wallet == null || amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) return;

        wallet.setAvailableBalance(wallet.getAvailableBalance().add(amount));
        wallet = walletRepository.save(wallet);

        WalletTransaction tx = WalletTransaction.builder()
                .wallet(wallet)
                .walletId(wallet.getId())
                .matchId(matchId)
                .transactionType(TransactionType.REFUND)
                .amount(amount)
                .referenceId("MATCH_REFUND_" + matchId.toString().substring(0, 8))
                .build();
        transactionRepository.save(tx);

        log.info("Refunded entry fee ₹{} for player {} in match {}", amount, playerId, matchId);
    }

    @Override
    @Transactional
    public void releaseReservation(UUID playerId, UUID matchId) {
        Wallet wallet = getWalletByPlayerId(playerId);
        if (wallet == null) return;

        reservationRepository.findByPlayerIdAndMatchId(playerId, matchId)
                .ifPresent(res -> {
                    if (res.getStatus() == ReservationStatus.COMMITTED) {
                        res.setStatus(ReservationStatus.RELEASED);
                        reservationRepository.save(res);

                        if (wallet.getReservedBalance().compareTo(res.getAmount()) >= 0) {
                            wallet.setReservedBalance(wallet.getReservedBalance().subtract(res.getAmount()));
                            walletRepository.save(wallet);
                        }
                    }
                });
    }

    @Override
    @Transactional
    public void addDemoFunds(UUID playerId, BigDecimal amount) {
        Wallet wallet = getWalletByPlayerId(playerId);
        if (wallet != null) {
            wallet.setAvailableBalance(wallet.getAvailableBalance().add(amount));
            walletRepository.save(wallet);

            WalletTransaction tx = WalletTransaction.builder()
                    .wallet(wallet)
                    .walletId(wallet.getId())
                    .transactionType(TransactionType.CREDIT)
                    .amount(amount)
                    .referenceId("DEMO_RELOAD_" + Instant.now().getEpochSecond())
                    .build();
            transactionRepository.save(tx);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<WalletTransaction> getTransactionsByPlayerId(UUID playerId) {
        Wallet wallet = walletRepository.findByPlayerId(playerId).orElse(null);
        if (wallet == null) return Collections.emptyList();
        return transactionRepository.findByWalletIdOrderByCreatedAtDesc(wallet.getId());
    }
}
