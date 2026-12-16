package com.snakeladder.room.entity;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Document(collection = "game_rooms")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@ToString
public class GameRoom {

    @Id
    @EqualsAndHashCode.Include
    @Builder.Default
    private UUID id = UUID.randomUUID();

    @NotBlank
    @Field("name")
    private String name;

    @Indexed(unique = true, sparse = true)
    @Field("room_code")
    private String roomCode;

    @NotNull
    @DecimalMin(value = "0.00", message = "Entry fee cannot be negative")
    @Builder.Default
    @Field("entry_fee")
    private BigDecimal entryFee = BigDecimal.ZERO;

    @NotNull
    @Min(value = 2, message = "Minimum 2 players required")
    @Max(value = 4, message = "Maximum 4 players allowed")
    @Builder.Default
    @Field("max_players")
    private Integer maxPlayers = 4;

    @NotNull
    @DecimalMin(value = "0.00", message = "Win up to amount cannot be negative")
    @Builder.Default
    @Field("win_up_to")
    private BigDecimal winUpTo = BigDecimal.ZERO;

    @Min(value = 0, message = "Second prize share cannot be negative")
    @Max(value = 50, message = "Second prize share cannot exceed 50%")
    @Builder.Default
    @Field("second_prize_percent")
    private Integer secondPrizePercent = 0;

    @Builder.Default
    @Field("enabled")
    private boolean enabled = true;

    @CreatedDate
    @Builder.Default
    @Field("created_at")
    private Instant createdAt = Instant.now();

    @LastModifiedDate
    @Builder.Default
    @Field("updated_at")
    private Instant updatedAt = Instant.now();
}
