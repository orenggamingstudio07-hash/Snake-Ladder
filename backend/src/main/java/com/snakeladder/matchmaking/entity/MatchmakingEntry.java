package com.snakeladder.matchmaking.entity;

import com.snakeladder.matchmaking.enums.MatchmakingStatus;
import com.snakeladder.room.entity.GameRoom;
import com.snakeladder.user.entity.Player;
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

@Document(collection = "matchmaking_entries")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@ToString(exclude = {"player", "room"})
public class MatchmakingEntry {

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
    @DocumentReference
    @Field("room")
    private GameRoom room;

    @Indexed
    @Field("room_id")
    private UUID roomId;

    @NotNull
    @Builder.Default
    @Field("status")
    private MatchmakingStatus status = MatchmakingStatus.QUEUED;

    @CreatedDate
    @Builder.Default
    @Field("created_at")
    private Instant createdAt = Instant.now();

    @NotNull
    @Field("expires_at")
    private Instant expiresAt;

    public void setPlayer(Player player) {
        this.player = player;
        if (player != null) {
            this.playerId = player.getId();
        }
    }

    public void setRoom(GameRoom room) {
        this.room = room;
        if (room != null) {
            this.roomId = room.getId();
        }
    }
}
