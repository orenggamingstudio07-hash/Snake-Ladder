package com.snakeladder.history.entity;

import com.snakeladder.game.entity.GameMatch;
import com.snakeladder.history.enums.GameEventType;
import com.snakeladder.user.entity.Player;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.DocumentReference;
import org.springframework.data.mongodb.core.mapping.Field;

import java.time.Instant;
import java.util.UUID;

@Document(collection = "game_events")
@CompoundIndex(name = "uq_match_sequence", def = "{'match_id': 1, 'sequence_number': 1}", unique = true)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@ToString(exclude = {"match", "player"})
public class GameEvent {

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
    @Field("sequence_number")
    private Long sequenceNumber;

    @DocumentReference
    @Field("player")
    private Player player;

    @Indexed
    @Field("player_id")
    private UUID playerId;

    @NotNull
    @Field("event_type")
    private GameEventType eventType;

    @NotNull
    @Field("event_payload")
    private String eventPayload;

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
}
