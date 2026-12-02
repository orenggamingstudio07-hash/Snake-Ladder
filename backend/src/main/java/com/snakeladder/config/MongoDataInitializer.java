package com.snakeladder.config;

import com.snakeladder.game.entity.BoardDefinition;
import com.snakeladder.game.repository.BoardDefinitionRepository;
import com.snakeladder.room.service.RoomService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Slf4j
@Component
@RequiredArgsConstructor
public class MongoDataInitializer {

    private final BoardDefinitionRepository boardDefinitionRepository;
    private final RoomService roomService;

    @EventListener(ApplicationReadyEvent.class)
    public void initializeDefaultData() {
        // 1. Seed or restore canonical classic board definition (version 1) into MongoDB
        BoardDefinition board = boardDefinitionRepository.findByVersion(1).orElse(null);
        if (board == null) {
            log.info("Seeding classic board definition (version 1) into MongoDB...");
            board = BoardDefinition.builder()
                    .id(UUID.fromString("00000000-0000-0000-0000-000000000001"))
                    .version(1)
                    .snakesJson("{\"40\": 17, \"56\": 25, \"76\": 53, \"91\": 11, \"98\": 58}")
                    .laddersJson("{\"7\": 14, \"21\": 80, \"24\": 36, \"33\": 55, \"58\": 77, \"73\": 87}")
                    .build();
            boardDefinitionRepository.save(board);
            log.info("Classic board definition initialized.");
        } else {
            board.setSnakesJson("{\"40\": 17, \"56\": 25, \"76\": 53, \"91\": 11, \"98\": 58}");
            board.setLaddersJson("{\"7\": 14, \"21\": 80, \"24\": 36, \"33\": 55, \"58\": 77, \"73\": 87}");
            boardDefinitionRepository.save(board);
            log.info("Classic board definition restored to canonical mappings.");
        }

        // 2. Seed predefined demo-credit rooms
        roomService.seedDefaultRoomsIfEmpty();
    }
}
