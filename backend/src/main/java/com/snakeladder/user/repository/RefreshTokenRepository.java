package com.snakeladder.user.repository;

import com.snakeladder.user.entity.RefreshToken;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface RefreshTokenRepository extends MongoRepository<RefreshToken, UUID> {
    Optional<RefreshToken> findByToken(String token);
    List<RefreshToken> findByPlayerId(UUID playerId);

    default void revokeAllByPlayerId(UUID playerId) {
        List<RefreshToken> tokens = findByPlayerId(playerId);
        for (RefreshToken token : tokens) {
            token.setRevoked(true);
        }
        saveAll(tokens);
    }
}
