package com.snakeladder.wallet.entity;

import com.snakeladder.game.entity.GameMatch;
import com.snakeladder.user.entity.Player;
import com.snakeladder.wallet.enums.ReservationStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.DocumentReference;
import org.springframework.data.mongodb.core.mapping.Field;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Document(collection = "wallet_reservations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@ToString(exclude = {"player", "match"})
public class WalletReservation {

    @Id
    @EqualsAndHashCode.Include
    @Builder.Default
    private UUID id = UUID.randomUUID();

    @NotNull
    @DocumentReference
    @Field("player")
    private Player player;

    @Indexed
    @Field("player_id")
    private UUID playerId;

    @DocumentReference
    @Field("match")
    private GameMatch match;

    @Indexed
    @Field("match_id")
    private UUID matchId;

    @NotNull
    @DecimalMin(value = "0.01", message = "Reservation amount must be positive")
    @Field("amount")
    private BigDecimal amount;

    @NotNull
    @Builder.Default
    @Field("status")
    private ReservationStatus status = ReservationStatus.PENDING;

    @CreatedDate
    @Builder.Default
    @Field("created_at")
    private Instant createdAt = Instant.now();

    @LastModifiedDate
    @Builder.Default
    @Field("updated_at")
    private Instant updatedAt = Instant.now();

    public void setPlayer(Player player) {
        this.player = player;
        if (player != null) {
            this.playerId = player.getId();
        }
    }

    public void setMatch(GameMatch match) {
        this.match = match;
        if (match != null) {
            this.matchId = match.getId();
        }
    }

    public static class WalletReservationBuilder {
        public WalletReservationBuilder player(Player player) {
            this.player = player;
            if (player != null) {
                this.playerId = player.getId();
            }
            return this;
        }

        public WalletReservationBuilder match(GameMatch match) {
            this.match = match;
            if (match != null) {
                this.matchId = match.getId();
            }
            return this;
        }
    }
}
