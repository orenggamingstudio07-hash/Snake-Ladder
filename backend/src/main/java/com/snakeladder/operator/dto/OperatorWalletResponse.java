package com.snakeladder.operator.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OperatorWalletResponse {
    private boolean status;
    private boolean configured;
    private BigDecimal balance;
    private String errorCode;
    private String message;
    private boolean sessionExpired;
}
