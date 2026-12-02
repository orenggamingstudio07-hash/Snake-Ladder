package com.snakeladder.wallet.entity;

import com.snakeladder.game.entity.GameMatch;
import com.snakeladder.wallet.enums.TransactionType;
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

@Document(collection = "wallet_transactions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@ToString(exclude = {"wallet", "match"})
public class WalletTransaction {

    @Id
    @EqualsAndHashCode.Include
    @Builder.Default
    private UUID id = UUID.randomUUID();

    @NotNull
    @DocumentReference
    @Field("wallet")
    private Wallet wallet;

    @Indexed
    @Field("wallet_id")
    private UUID walletId;

    @DocumentReference
    @Field("match")
    private GameMatch match;

    @Indexed
    @Field("match_id")
    private UUID matchId;

    @NotNull
    @Field("transaction_type")
    private TransactionType transactionType;

    @NotNull
    @Field("amount")
    private BigDecimal amount;

    @Field("reference_id")
    private String referenceId;

    @CreatedDate
    @Builder.Default
    @Field("created_at")
    private Instant createdAt = Instant.now();

    public void setWallet(Wallet wallet) {
        this.wallet = wallet;
        if (wallet != null) {
            this.walletId = wallet.getId();
        }
    }

    public void setMatch(GameMatch match) {
        this.match = match;
        if (match != null) {
            this.matchId = match.getId();
        }
    }

    public static class WalletTransactionBuilder {
        public WalletTransactionBuilder wallet(Wallet wallet) {
            this.wallet = wallet;
            if (wallet != null) {
                this.walletId = wallet.getId();
            }
            return this;
        }

        public WalletTransactionBuilder match(GameMatch match) {
            this.match = match;
            if (match != null) {
                this.matchId = match.getId();
            }
            return this;
        }
    }
}
