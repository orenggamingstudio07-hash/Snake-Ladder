package com.snakeladder.wallet.entity;

import com.snakeladder.user.entity.Player;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.annotation.Version;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.DocumentReference;
import org.springframework.data.mongodb.core.mapping.Field;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Document(collection = "wallets")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@ToString(exclude = {"player"})
public class Wallet {

    @Id
    @EqualsAndHashCode.Include
    @Builder.Default
    private UUID id = UUID.randomUUID();

    @NotNull
    @DocumentReference
    @Field("player")
    private Player player;

    @Indexed(unique = true)
    @Field("player_id")
    private UUID playerId;

    @NotNull
    @DecimalMin(value = "0.00", message = "Available balance cannot be negative")
    @Builder.Default
    @Field("available_balance")
    private BigDecimal availableBalance = BigDecimal.ZERO;

    @NotNull
    @DecimalMin(value = "0.00", message = "Reserved balance cannot be negative")
    @Builder.Default
    @Field("reserved_balance")
    private BigDecimal reservedBalance = BigDecimal.ZERO;

    @Version
    @Field("version")
    private Long version;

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

    public static class WalletBuilder {
        public WalletBuilder player(Player player) {
            this.player = player;
            if (player != null) {
                this.playerId = player.getId();
            }
            return this;
        }
    }
}
