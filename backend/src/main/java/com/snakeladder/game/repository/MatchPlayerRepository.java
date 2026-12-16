package com.snakeladder.game.repository;

import com.snakeladder.game.entity.MatchPlayer;
import com.snakeladder.game.enums.TokenColor;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface MatchPlayerRepository extends MongoRepository<MatchPlayer, UUID> {
    List<MatchPlayer> findByMatchId(UUID matchId);
    List<MatchPlayer> findByMatchIdIn(Collection<UUID> matchIds);
    List<MatchPlayer> findByPlayerIdOrderByCreatedAtDesc(UUID playerId);
    List<MatchPlayer> findTop50ByPlayerIdOrderByCreatedAtDesc(UUID playerId);
    Optional<MatchPlayer> findByMatchIdAndPlayerId(UUID matchId, UUID playerId);
    Optional<MatchPlayer> findByMatchIdAndTokenColor(UUID matchId, TokenColor tokenColor);
    boolean existsByMatchIdAndPlayerId(UUID matchId, UUID playerId);
}
