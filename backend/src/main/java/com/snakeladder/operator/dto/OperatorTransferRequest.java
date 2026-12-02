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
public class OperatorTransferRequest {
    private String token;
    private String partnerCode;
    private String gid;
    private String userId;
    private String extsess;
    private BigDecimal bet;
    private BigDecimal win;
    private String gameType;
    private String tranid;
    private int ttype;
    private String roundid;
}
