package com.snakeladder.game.entity;

import com.snakeladder.game.enums.TokenColor;
import com.snakeladder.user.entity.Player;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.DocumentReference;
import org.springframework.data.mongodb.core.mapping.Field;

import java.time.Instant;
import java.util.UUID;

@Document(collection = "match_players")
@CompoundIndexes({
    @CompoundIndex(name = "uq_match_player", def = "{'match_id': 1, 'player_id': 1}", unique = true),
    @CompoundIndex(name = "uq_match_token_color", def = "{'match_id': 1, 'token_color': 1}", unique = true),
    @CompoundIndex(name = "idx_player_created_desc", def = "{'player_id': 1, 'created_at': -1}")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@ToString(exclude = {"match", "player"})
public class MatchPlayer {

    @Id
    @EqualsAndHashCode.Include
    @Builder.Default
    private UUID id = UUID.randomUUID();

    @NotNull
    @DocumentReference
    @Field("match")
    private GameMatch match;

    @Indexed
    @Field("match_id")
    private UUID matchId;

    @NotNull
    @DocumentReference
    @Field("player")
    private Player player;

    @Indexed
    @Field("player_id")
    private UUID playerId;

    @NotNull
    @Field("token_color")
    private TokenColor tokenColor;

    @Min(0)
    @Max(100)
    @Builder.Default
    @Field("position")
    private Integer position = 0;

    @NotNull
    @Field("turn_order")
    private Integer turnOrder;

    @CreatedDate
    @Builder.Default
    @Field("created_at")
    private Instant createdAt = Instant.now();

    public void setMatch(GameMatch match) {
        this.match = match;
        if (match != null) {
            this.matchId = match.getId();
        }
    }

    public void setPlayer(Player player) {
        this.player = player;
        if (player != null) {
            this.playerId = player.getId();
        }
    }

    public static class MatchPlayerBuilder {
        public MatchPlayerBuilder match(GameMatch match) {
            this.match = match;
            if (match != null) {
                this.matchId = match.getId();
            }
            return this;
        }

        public MatchPlayerBuilder player(Player player) {
            this.player = player;
            if (player != null) {
                this.playerId = player.getId();
            }
            return this;
        }
    }
}
