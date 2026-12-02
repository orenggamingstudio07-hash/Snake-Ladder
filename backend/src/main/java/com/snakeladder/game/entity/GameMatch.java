package com.snakeladder.game.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.snakeladder.game.enums.MatchStatus;
import com.snakeladder.room.entity.GameRoom;
import com.snakeladder.settlement.entity.Settlement;
import com.snakeladder.user.entity.Player;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.DocumentReference;
import org.springframework.data.mongodb.core.mapping.Field;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Document(collection = "game_matches")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@ToString(exclude = {"room", "currentTurnPlayer", "winner", "players", "settlement"})
public class GameMatch {

    @Id
    @EqualsAndHashCode.Include
    @Builder.Default
    private UUID id = UUID.randomUUID();

    @NotNull
    @DocumentReference
    @Field("room")
    private GameRoom room;

    @Indexed
    @Field("room_id")
    private UUID roomId;

    @Field("entry_fee")
    private BigDecimal entryFee;

    @Field("max_players")
    private Integer maxPlayers;

    @NotNull
    @Builder.Default
    @Field("status")
    private MatchStatus status = MatchStatus.WAITING;

    @DocumentReference
    @Field("current_turn_player")
    private Player currentTurnPlayer;

    @Field("current_turn_player_id")
    private UUID currentTurnPlayerId;

    @DocumentReference
    @Field("winner")
    private Player winner;

    @Field("winner_id")
    private UUID winnerId;

    @Builder.Default
    @Field("board_version")
    private Integer boardVersion = 1;

    @CreatedDate
    @Builder.Default
    @Field("created_at")
    private Instant createdAt = Instant.now();

    @Field("started_at")
    private Instant startedAt;

    @Field("completed_at")
    private Instant completedAt;

    @org.springframework.data.annotation.Transient
    @Builder.Default
    @JsonIgnore
    private List<MatchPlayer> players = new ArrayList<>();

    @org.springframework.data.annotation.Transient
    @JsonIgnore
    private Settlement settlement;

    public void setRoom(GameRoom room) {
        this.room = room;
        if (room != null) {
            this.roomId = room.getId();
        }
    }

    public void setCurrentTurnPlayer(Player player) {
        this.currentTurnPlayer = player;
        if (player != null) {
            this.currentTurnPlayerId = player.getId();
        }
    }

    public void setWinner(Player player) {
        this.winner = player;
        if (player != null) {
            this.winnerId = player.getId();
        }
    }
}
