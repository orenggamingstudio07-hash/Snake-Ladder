package com.snakeladder;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.snakeladder.room.entity.GameRoom;
import com.snakeladder.room.repository.GameRoomRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RoomControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private GameRoomRepository gameRoomRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @DisplayName("GET /api/v1/rooms should return all active predefined rooms with 5% commission calculation")
    void getAllRooms_shouldReturnActiveRooms() throws Exception {
        mockMvc.perform(get("/api/v1/rooms")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(3))))
                .andExpect(jsonPath("$[0].name", is("Beginner")))
                .andExpect(jsonPath("$[0].maxPlayers", is(2)))
                .andExpect(jsonPath("$[0].entryFee", is(20.00)))
                .andExpect(jsonPath("$[0].totalPool", is(40.00)))
                .andExpect(jsonPath("$[0].commissionAmount", is(2.00)))
                .andExpect(jsonPath("$[0].winUpTo", is(38.00)))
                .andExpect(jsonPath("$[1].name", is("Classic")))
                .andExpect(jsonPath("$[1].maxPlayers", is(3)))
                .andExpect(jsonPath("$[1].entryFee", is(50.00)))
                .andExpect(jsonPath("$[1].totalPool", is(150.00)))
                .andExpect(jsonPath("$[1].commissionAmount", is(7.50)))
                .andExpect(jsonPath("$[1].winUpTo", is(142.50)))
                .andExpect(jsonPath("$[2].name", is("Pro")))
                .andExpect(jsonPath("$[2].maxPlayers", is(4)))
                .andExpect(jsonPath("$[2].entryFee", is(100.00)))
                .andExpect(jsonPath("$[2].totalPool", is(400.00)))
                .andExpect(jsonPath("$[2].commissionAmount", is(20.00)))
                .andExpect(jsonPath("$[2].winUpTo", is(380.00)));
    }

    @Test
    @DisplayName("GET /api/v1/rooms/{id} should return details of specific room")
    void getRoomById_shouldReturnRoom() throws Exception {
        GameRoom room = gameRoomRepository.findByName("Classic")
                .orElseGet(() -> gameRoomRepository.save(GameRoom.builder()
                        .name("Classic")
                        .roomCode("CLASSIC")
                        .entryFee(new BigDecimal("50.00"))
                        .maxPlayers(3)
                        .winUpTo(new BigDecimal("142.50"))
                        .enabled(true)
                        .build()));

        mockMvc.perform(get("/api/v1/rooms/" + room.getId())
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(room.getId().toString())))
                .andExpect(jsonPath("$.name", is("Classic")))
                .andExpect(jsonPath("$.maxPlayers", is(3)))
                .andExpect(jsonPath("$.entryFee", is(50.00)))
                .andExpect(jsonPath("$.winUpTo", is(142.50)));
    }

    @Test
    @DisplayName("GET /api/v1/rooms/{id} should return 404 if room does not exist")
    void getRoomById_notFound_shouldReturn404() throws Exception {
        UUID nonExistentId = UUID.randomUUID();

        mockMvc.perform(get("/api/v1/rooms/" + nonExistentId)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status", is(404)))
                .andExpect(jsonPath("$.error", is("Not Found")));
    }
}

