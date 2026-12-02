package com.snakeladder.game.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.snakeladder.game.enums.TokenColor;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MatchPlayerDto {
    private UUID id;
    private UUID playerId;
    private String username;
    private String displayName;
    private String avatarUrl;
    @JsonProperty("isBot")
    private boolean isBot;
    private TokenColor tokenColor;
    private Integer position;
    private Integer turnOrder;
}

