package com.snakeladder.admin.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AdminCommissionRequest {
    @NotNull(message = "Commission rate is required")
    @DecimalMin(value = "0.00", message = "Commission rate cannot be negative")
    @DecimalMax(value = "0.50", message = "Commission rate cannot exceed 50%")
    private BigDecimal commissionRate;

    private boolean recalculateRooms = true;
}
