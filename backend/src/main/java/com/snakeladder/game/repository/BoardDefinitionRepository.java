package com.snakeladder.game.repository;

import com.snakeladder.game.entity.BoardDefinition;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface BoardDefinitionRepository extends MongoRepository<BoardDefinition, UUID> {
    Optional<BoardDefinition> findByVersion(Integer version);
}
