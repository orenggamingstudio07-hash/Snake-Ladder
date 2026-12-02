package com.snakeladder.history.repository;

import com.snakeladder.history.entity.GameEvent;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface GameEventRepository extends MongoRepository<GameEvent, UUID> {
    List<GameEvent> findByMatchIdOrderBySequenceNumberAsc(UUID matchId);
    long countByMatchId(UUID matchId);
}
