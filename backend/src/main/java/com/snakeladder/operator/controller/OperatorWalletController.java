package com.snakeladder.operator.controller;

import com.snakeladder.operator.dto.OperatorBalanceRequest;
import com.snakeladder.operator.dto.OperatorTransferRequest;
import com.snakeladder.operator.dto.OperatorWalletResponse;
import com.snakeladder.operator.service.GamotechWalletService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/operator")
@RequiredArgsConstructor
public class OperatorWalletController {

    private final GamotechWalletService gamotechWalletService;

    @PostMapping("/balance")
    public ResponseEntity<OperatorWalletResponse> getInitialBalance(
            @Valid @RequestBody OperatorBalanceRequest request
    ) {
        OperatorWalletResponse response = gamotechWalletService.fetchBalance(
                request.getToken(),
                request.getPartnerCode()
        );
        if (!response.isConfigured()) {
            return ResponseEntity.ok(response);
        }
        if (!response.isStatus()) {
            return ResponseEntity.badRequest().body(response);
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/refund")
    public ResponseEntity<OperatorWalletResponse> refundRound(
            @RequestBody OperatorTransferRequest request
    ) {
        request.setTtype(2);
        if (request.getGameType() == null || request.getGameType().isBlank()) {
            request.setGameType("refund");
        }
        OperatorWalletResponse response = gamotechWalletService.creditTransfer(request);
        if (!response.isConfigured()) {
            return ResponseEntity.ok(response);
        }
        if (!response.isStatus()) {
            return ResponseEntity.badRequest().body(response);
        }
        return ResponseEntity.ok(response);
    }
}
