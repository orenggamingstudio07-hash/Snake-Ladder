package com.snakeladder.room.repository;

import com.snakeladder.room.entity.GameRoom;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface GameRoomRepository extends MongoRepository<GameRoom, UUID> {
    List<GameRoom> findByEnabledTrue();
    Optional<GameRoom> findByName(String name);
    Optional<GameRoom> findByRoomCode(String roomCode);
}
