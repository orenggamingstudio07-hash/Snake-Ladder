package com.snakeladder.settlement.repository;

import com.snakeladder.settlement.entity.Settlement;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface SettlementRepository extends MongoRepository<Settlement, UUID> {
    Optional<Settlement> findByMatchId(UUID matchId);
}
