package com.snakeladder.game.dto;

import com.snakeladder.game.enums.TokenColor;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateMatchRequest {
    private UUID roomId;

    @NotNull(message = "Token color is required")
    private TokenColor preferredColor;

    @DecimalMin(value = "1.00", message = "Entry fee must be at least 1.00")
    private BigDecimal entryFee;

    @Min(value = 2, message = "Minimum 2 players required")
    @Max(value = 4, message = "Maximum 4 players allowed")
    private Integer maxPlayers;

    private UUID playerId;

    private String playerName;

    @Min(value = 1, message = "Wait seconds must be at least 1")
    @Max(value = 15, message = "Wait seconds cannot exceed 15")
    private Integer waitSeconds;

    // Optional Gamotech Operations Launch Session Context (forwarded to server-to-server wallet calls)
    private String operatorToken;
    private String partnerCode;
    private String gid;
    private String gameCode;
    private String operatorUserId;
    private String extsess;
}

