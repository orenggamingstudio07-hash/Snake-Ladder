package com.snakeladder.wallet.repository;

import com.snakeladder.wallet.entity.Wallet;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface WalletRepository extends MongoRepository<Wallet, UUID> {
    Optional<Wallet> findByPlayerId(UUID playerId);
}
