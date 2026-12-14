package com.snakeladder.admin.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminBoardConfigDto {
    private Integer version;

    @NotNull(message = "Snakes mapping is required")
    private Map<Integer, Integer> snakes;

    @NotNull(message = "Ladders mapping is required")
    private Map<Integer, Integer> ladders;

    private BigDecimal commissionRate;
    private boolean gamotechConfigured;
    private String gamotechOperationsUrl;
}
