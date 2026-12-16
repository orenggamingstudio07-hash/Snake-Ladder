package com.snakeladder.admin.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminRoomRequest {
    @NotBlank(message = "Room name is required")
    private String name;

    @NotBlank(message = "Room code is required")
    private String roomCode;

    @NotNull(message = "Entry fee is required")
    @DecimalMin(value = "0.00", message = "Entry fee cannot be negative")
    private BigDecimal entryFee;

    @NotNull(message = "Max players is required")
    @Min(value = 2, message = "Minimum 2 players required")
    @Max(value = 4, message = "Maximum 4 players allowed")
    private Integer maxPlayers;

    @DecimalMin(value = "0.00", message = "Win up to cannot be negative")
    private BigDecimal winUpTo;

    @Min(value = 0, message = "Second prize share cannot be negative")
    @Max(value = 50, message = "Second prize share cannot exceed 50%")
    private Integer secondPrizePercent;

    @Builder.Default
    private boolean enabled = true;
}
