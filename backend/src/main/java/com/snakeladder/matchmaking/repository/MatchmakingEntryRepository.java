package com.snakeladder.matchmaking.repository;

import com.snakeladder.matchmaking.entity.MatchmakingEntry;
import com.snakeladder.matchmaking.enums.MatchmakingStatus;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface MatchmakingEntryRepository extends MongoRepository<MatchmakingEntry, UUID> {
    List<MatchmakingEntry> findByRoomIdAndStatus(UUID roomId, MatchmakingStatus status);
    Optional<MatchmakingEntry> findByPlayerIdAndStatus(UUID playerId, MatchmakingStatus status);
}
