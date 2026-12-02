package com.snakeladder.operator.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OperatorBalanceRequest {
    @NotBlank(message = "Session token is required")
    private String token;

    @NotBlank(message = "Partner code is required")
    private String partnerCode;
}
