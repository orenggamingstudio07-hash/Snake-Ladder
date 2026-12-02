package com.snakeladder.wallet.repository;

import com.snakeladder.wallet.entity.WalletReservation;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface WalletReservationRepository extends MongoRepository<WalletReservation, UUID> {
    Optional<WalletReservation> findByPlayerIdAndMatchId(UUID playerId, UUID matchId);
    List<WalletReservation> findByMatchId(UUID matchId);
}
