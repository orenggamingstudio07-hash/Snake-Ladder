package com.snakeladder.game.repository;

import com.snakeladder.game.entity.GameMatch;
import com.snakeladder.game.enums.MatchStatus;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface GameMatchRepository extends MongoRepository<GameMatch, UUID> {
    List<GameMatch> findByStatus(MatchStatus status);
    List<GameMatch> findByRoomId(UUID roomId);
}
