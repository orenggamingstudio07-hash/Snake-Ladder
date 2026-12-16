package com.snakeladder.settlement.entity;

import com.snakeladder.game.entity.GameMatch;
import com.snakeladder.settlement.enums.SettlementStatus;
import com.snakeladder.user.entity.Player;
import jakarta.validation.constraints.DecimalMin;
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
import java.util.UUID;

@Document(collection = "settlements")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@ToString(exclude = {"match", "winner"})
public class Settlement {

    @Id
    @EqualsAndHashCode.Include
    @Builder.Default
    private UUID id = UUID.randomUUID();

    @NotNull
    @DocumentReference
    @Field("match")
    private GameMatch match;

    @NotNull
    @Indexed(unique = true)
    @Field("match_id")
    private UUID matchId;

    @NotNull
    @DocumentReference
    @Field("winner")
    private Player winner;

    @NotNull
    @Indexed
    @Field("winner_id")
    private UUID winnerId;

    @NotNull
    @DecimalMin(value = "0.00", message = "Prize amount cannot be negative")
    @Field("prize_amount")
    private BigDecimal prizeAmount;

    @NotNull
    @DecimalMin(value = "0.00", message = "Commission amount cannot be negative")
    @Builder.Default
    @Field("commission_amount")
    private BigDecimal commissionAmount = BigDecimal.ZERO;

    @Field("runner_up_id")
    private UUID runnerUpId;

    @Field("runner_up_name")
    private String runnerUpName;

    @Field("runner_up_prize_amount")
    private BigDecimal runnerUpPrizeAmount;

    @NotNull
    @Field("status")
    private SettlementStatus status;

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

    public void setWinner(Player player) {
        this.winner = player;
        if (player != null) {
            this.winnerId = player.getId();
        }
    }

    public static class SettlementBuilder {
        public SettlementBuilder match(GameMatch match) {
            this.match = match;
            if (match != null) {
                this.matchId = match.getId();
            }
            return this;
        }

        public SettlementBuilder winner(Player winner) {
            this.winner = winner;
            if (winner != null) {
                this.winnerId = winner.getId();
            }
            return this;
        }
    }
}
