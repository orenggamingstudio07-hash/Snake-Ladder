package com.snakeladder;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.snakeladder.auth.dto.AuthResponse;
import com.snakeladder.auth.dto.RegisterRequest;
import com.snakeladder.game.repository.GameMatchRepository;
import com.snakeladder.game.repository.MatchPlayerRepository;
import com.snakeladder.history.repository.GameEventRepository;
import com.snakeladder.settlement.repository.SettlementRepository;
import com.snakeladder.user.repository.PlayerRepository;
import com.snakeladder.user.repository.RefreshTokenRepository;
import com.snakeladder.wallet.repository.WalletRepository;
import com.snakeladder.wallet.repository.WalletReservationRepository;
import com.snakeladder.wallet.repository.WalletTransactionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.UUID;

import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class UserControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private SettlementRepository settlementRepository;

    @Autowired
    private GameEventRepository gameEventRepository;

    @Autowired
    private MatchPlayerRepository matchPlayerRepository;

    @Autowired
    private WalletReservationRepository walletReservationRepository;

    @Autowired
    private GameMatchRepository matchRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private WalletTransactionRepository walletTransactionRepository;

    @Autowired
    private WalletRepository walletRepository;

    @Autowired
    private PlayerRepository playerRepository;

    @BeforeEach
    void cleanUp() {
        settlementRepository.deleteAll();
        gameEventRepository.deleteAll();
        matchPlayerRepository.deleteAll();
        walletReservationRepository.deleteAll();
        matchRepository.deleteAll();
        refreshTokenRepository.deleteAll();
        walletTransactionRepository.deleteAll();
        walletRepository.deleteAll();
        playerRepository.deleteAll();
    }

    @Test
    @DisplayName("GET /api/v1/users/me without Bearer token returns 401 Unauthorized")
    void shouldRejectUnauthenticatedRequest() throws Exception {
        mockMvc.perform(get("/api/v1/users/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error", is("Unauthorized")));
    }

    @Test
    @DisplayName("GET /api/v1/users/me with valid Bearer token returns UserDto and wallet balance")
    void shouldReturnCurrentUserProfile() throws Exception {
        String randomSuffix = UUID.randomUUID().toString().substring(0, 8);
        RegisterRequest register = RegisterRequest.builder()
                .username("user_" + randomSuffix)
                .email("user_" + randomSuffix + "@example.com")
                .password("Password123")
                .confirmPassword("Password123")
                .build();

        MvcResult registerResult = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(register)))
                .andExpect(status().isCreated())
                .andReturn();

        AuthResponse authResponse = objectMapper.readValue(
                registerResult.getResponse().getContentAsString(),
                AuthResponse.class
        );

        mockMvc.perform(get("/api/v1/users/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + authResponse.getAccessToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username", is("user_" + randomSuffix)))
                .andExpect(jsonPath("$.email", is("user_" + randomSuffix + "@example.com")))
                .andExpect(jsonPath("$.availableBalance", is(500.0)))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
    }
}
