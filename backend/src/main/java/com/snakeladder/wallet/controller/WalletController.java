package com.snakeladder.wallet.controller;

import com.snakeladder.auth.security.UserPrincipal;
import com.snakeladder.wallet.entity.Wallet;
import com.snakeladder.wallet.entity.WalletTransaction;
import com.snakeladder.wallet.service.WalletService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/wallet")
@RequiredArgsConstructor
public class WalletController {

    private final WalletService walletService;

    @GetMapping
    public ResponseEntity<Wallet> getWallet(@AuthenticationPrincipal UserPrincipal principal) {
        Wallet wallet = walletService.getWalletByPlayerId(principal.getId());
        return ResponseEntity.ok(wallet);
    }

    @GetMapping("/transactions")
    public ResponseEntity<List<WalletTransaction>> getTransactions(@AuthenticationPrincipal UserPrincipal principal) {
        List<WalletTransaction> transactions = walletService.getTransactionsByPlayerId(principal.getId());
        return ResponseEntity.ok(transactions);
    }

    @PostMapping("/add-demo-funds")
    public ResponseEntity<Wallet> addDemoFunds(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody(required = false) Map<String, BigDecimal> body) {
        BigDecimal amount = (body != null && body.containsKey("amount")) ? body.get("amount") : new BigDecimal("500.00");
        walletService.addDemoFunds(principal.getId(), amount);
        Wallet wallet = walletService.getWalletByPlayerId(principal.getId());
        return ResponseEntity.ok(wallet);
    }
}

