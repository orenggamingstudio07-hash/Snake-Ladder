package com.snakeladder.room.service;

import com.snakeladder.admin.service.PlatformSettingsService;
import com.snakeladder.room.dto.RoomDTO;
import com.snakeladder.room.entity.GameRoom;
import com.snakeladder.room.exception.RoomNotFoundException;
import com.snakeladder.room.repository.GameRoomRepository;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class RoomServiceImpl implements RoomService {

    private final GameRoomRepository gameRoomRepository;

    @Value("${app.game.commission-rate:0.05}")
    private BigDecimal commissionRate;

    @Autowired(required = false)
    private PlatformSettingsService platformSettingsService;

    @PostConstruct
    public void init() {
        seedDefaultRoomsIfEmpty();
    }

    @Override
    @Transactional(readOnly = true)
    public List<RoomDTO> getAllActiveRooms() {
        return gameRoomRepository.findByEnabledTrue()
                .stream()
                .map(this::calculateRoomPrizes)
                .sorted(Comparator.comparing(RoomDTO::getEntryFee))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public RoomDTO getRoomById(UUID id) {
        GameRoom room = gameRoomRepository.findById(id)
                .orElseThrow(() -> new RoomNotFoundException("Game room not found with id: " + id));
        return calculateRoomPrizes(room);
    }

    @Override
    public RoomDTO calculateRoomPrizes(GameRoom room) {
        BigDecimal entryFee = room.getEntryFee() != null ? room.getEntryFee() : BigDecimal.ZERO;
        int maxPlayers = room.getMaxPlayers() != null ? room.getMaxPlayers() : 2;

        BigDecimal totalPool = entryFee.multiply(BigDecimal.valueOf(maxPlayers)).setScale(2, RoundingMode.HALF_UP);
        BigDecimal effectiveCommissionRate = platformSettingsService != null
                ? platformSettingsService.getCommissionRate()
                : (commissionRate != null ? commissionRate : new BigDecimal("0.05"));
        BigDecimal commissionAmount = totalPool.multiply(effectiveCommissionRate).setScale(2, RoundingMode.HALF_UP);
        BigDecimal winUpTo = room.getWinUpTo() != null && room.getWinUpTo().compareTo(BigDecimal.ZERO) > 0
                ? room.getWinUpTo().setScale(2, RoundingMode.HALF_UP)
                : totalPool.subtract(commissionAmount).setScale(2, RoundingMode.HALF_UP);

        return RoomDTO.builder()
                .id(room.getId())
                .name(room.getName())
                .roomCode(room.getRoomCode())
                .maxPlayers(maxPlayers)
                .entryFee(entryFee)
                .totalPool(totalPool)
                .commissionRate(effectiveCommissionRate)
                .commissionAmount(commissionAmount)
                .winUpTo(winUpTo)
                .secondPrizePercent(room.getSecondPrizePercent() != null ? room.getSecondPrizePercent() : 0)
                .enabled(room.isEnabled())
                .createdAt(room.getCreatedAt())
                .build();
    }

    @Override
    @Transactional
    public void seedDefaultRoomsIfEmpty() {
        if (gameRoomRepository.count() == 0) {
            log.info("No game rooms found in database. Seeding default demo-credit rooms...");

            GameRoom beginner = GameRoom.builder()
                    .name("Beginner")
                    .roomCode("BEGINNER")
                    .entryFee(new BigDecimal("20.00"))
                    .maxPlayers(2)
                    .winUpTo(new BigDecimal("38.00"))
                    .enabled(true)
                    .build();

            GameRoom classic = GameRoom.builder()
                    .name("Classic")
                    .roomCode("CLASSIC")
                    .entryFee(new BigDecimal("50.00"))
                    .maxPlayers(3)
                    .winUpTo(new BigDecimal("142.50"))
                    .enabled(true)
                    .build();

            GameRoom pro = GameRoom.builder()
                    .name("Pro")
                    .roomCode("PRO")
                    .entryFee(new BigDecimal("100.00"))
                    .maxPlayers(4)
                    .winUpTo(new BigDecimal("380.00"))
                    .enabled(true)
                    .build();

            gameRoomRepository.saveAll(List.of(beginner, classic, pro));
            log.info("Successfully seeded 3 default demo-credit rooms: Beginner (2P), Classic (3P), Pro (4P)");
        }
    }
}

