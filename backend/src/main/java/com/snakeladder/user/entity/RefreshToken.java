package com.snakeladder.user.entity;

import jakarta.validation.constraints.NotNull;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.DocumentReference;
import org.springframework.data.mongodb.core.mapping.Field;

import java.time.Instant;
import java.util.UUID;

@Document(collection = "refresh_tokens")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@ToString(exclude = "player")
public class RefreshToken {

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

    @NotNull
    @Indexed(unique = true)
    @Field("token")
    private String token;

    @Builder.Default
    @Field("revoked")
    private boolean revoked = false;

    @NotNull
    @Field("expires_at")
    private Instant expiresAt;

    @CreatedDate
    @Builder.Default
    @Field("created_at")
    private Instant createdAt = Instant.now();

    @Field("replaced_by")
    private String replacedBy;

    public void setPlayer(Player player) {
        this.player = player;
        if (player != null) {
            this.playerId = player.getId();
        }
    }

    public static class RefreshTokenBuilder {
        public RefreshTokenBuilder player(Player player) {
            this.player = player;
            if (player != null) {
                this.playerId = player.getId();
            }
            return this;
        }
    }

    public boolean isExpired() {
        return Instant.now().isAfter(expiresAt);
    }
}
