package com.snakeladder;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.snakeladder.auth.dto.LoginRequest;
import com.snakeladder.auth.dto.RegisterRequest;
import com.snakeladder.auth.service.AuthService;
import com.snakeladder.user.repository.PlayerRepository;
import com.snakeladder.user.repository.RefreshTokenRepository;
import com.snakeladder.wallet.repository.WalletRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private com.snakeladder.settlement.repository.SettlementRepository settlementRepository;

    @Autowired
    private com.snakeladder.history.repository.GameEventRepository gameEventRepository;

    @Autowired
    private com.snakeladder.game.repository.MatchPlayerRepository matchPlayerRepository;

    @Autowired
    private com.snakeladder.wallet.repository.WalletReservationRepository walletReservationRepository;

    @Autowired
    private com.snakeladder.game.repository.GameMatchRepository matchRepository;

    @Autowired
    private com.snakeladder.wallet.repository.WalletTransactionRepository walletTransactionRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private WalletRepository walletRepository;

    @Autowired
    private PlayerRepository playerRepository;

    @Autowired
    private org.springframework.data.mongodb.core.MongoTemplate mongoTemplate;

    @BeforeEach
    void cleanUp() {
        try {
            mongoTemplate.getCollection("refresh_tokens").dropIndex("player.username");
        } catch (Exception ignored) {}
        try {
            mongoTemplate.getCollection("refresh_tokens").dropIndex("player.email");
        } catch (Exception ignored) {}
        try {
            mongoTemplate.getCollection("wallets").dropIndex("player.username");
        } catch (Exception ignored) {}
        try {
            mongoTemplate.getCollection("wallets").dropIndex("player.email");
        } catch (Exception ignored) {}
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
    @DisplayName("POST /api/v1/auth/register should create player, wallet, access token, and HTTP-only refresh cookie")
    void shouldRegisterSuccessfully() throws Exception {
        RegisterRequest request = RegisterRequest.builder()
                .username("test_player")
                .email("player@example.com")
                .password("Secret123!")
                .confirmPassword("Secret123!")
                .build();

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Set-Cookie"))
                .andExpect(jsonPath("$.accessToken", notNullValue()))
                .andExpect(jsonPath("$.tokenType", is("Bearer")))
                .andExpect(jsonPath("$.user.username", is("test_player")))
                .andExpect(jsonPath("$.user.email", is("player@example.com")))
                .andExpect(jsonPath("$.user.availableBalance", is(500.0)))
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist());
    }

    @Test
    @DisplayName("POST /api/v1/auth/register with mismatched passwords returns 400 Bad Request")
    void shouldRejectPasswordMismatch() throws Exception {
        RegisterRequest request = RegisterRequest.builder()
                .username("mismatch_user")
                .email("mismatch@example.com")
                .password("Password123")
                .confirmPassword("DifferentPassword123")
                .build();

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error", is("Bad Request")));
    }

    @Test
    @DisplayName("POST /api/v1/auth/register with duplicate username returns 409 Conflict")
    void shouldRejectDuplicateUsername() throws Exception {
        RegisterRequest request = RegisterRequest.builder()
                .username("duplicate_user")
                .email("user1@example.com")
                .password("Password123")
                .confirmPassword("Password123")
                .build();

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated());

        RegisterRequest duplicate = RegisterRequest.builder()
                .username("duplicate_user")
                .email("user2@example.com")
                .password("Password123")
                .confirmPassword("Password123")
                .build();

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(duplicate)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error", is("Conflict")));
    }

    @Test
    @DisplayName("POST /api/v1/auth/login with valid credentials returns tokens")
    void shouldLoginSuccessfully() throws Exception {
        RegisterRequest register = RegisterRequest.builder()
                .username("login_tester")
                .email("login@example.com")
                .password("SecurePass1")
                .confirmPassword("SecurePass1")
                .build();

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(register)))
                .andExpect(status().isCreated());

        LoginRequest login = LoginRequest.builder()
                .email("login@example.com")
                .password("SecurePass1")
                .build();

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(login)))
                .andExpect(status().isOk())
                .andExpect(header().exists("Set-Cookie"))
                .andExpect(jsonPath("$.accessToken", notNullValue()))
                .andExpect(jsonPath("$.user.username", is("login_tester")));
    }

    @Test
    @DisplayName("POST /api/v1/auth/login with invalid password returns 401 Unauthorized")
    void shouldRejectInvalidCredentials() throws Exception {
        RegisterRequest register = RegisterRequest.builder()
                .username("auth_tester")
                .email("auth@example.com")
                .password("CorrectPass")
                .confirmPassword("CorrectPass")
                .build();

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(register)))
                .andExpect(status().isCreated());

        LoginRequest wrongLogin = LoginRequest.builder()
                .email("auth@example.com")
                .password("WrongPassword")
                .build();

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(wrongLogin)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message", is("Invalid email or password")));
    }

    @Test
    @DisplayName("POST /api/v1/auth/refresh rotates the refresh token and returns new access token")
    void shouldRotateRefreshTokenSuccessfully() throws Exception {
        RegisterRequest register = RegisterRequest.builder()
                .username("refresh_user")
                .email("refresh@example.com")
                .password("Pass1234")
                .confirmPassword("Pass1234")
                .build();

        MvcResult registerResult = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(register)))
                .andExpect(status().isCreated())
                .andReturn();

        Cookie refreshCookie = registerResult.getResponse().getCookie(AuthService.REFRESH_TOKEN_COOKIE_NAME);
        assertThat(refreshCookie).isNotNull();

        // Perform Refresh
        MvcResult refreshResult = mockMvc.perform(post("/api/v1/auth/refresh")
                        .cookie(refreshCookie))
                .andExpect(status().isOk())
                .andExpect(header().exists("Set-Cookie"))
                .andExpect(jsonPath("$.accessToken", notNullValue()))
                .andReturn();

        Cookie newRefreshCookie = refreshResult.getResponse().getCookie(AuthService.REFRESH_TOKEN_COOKIE_NAME);
        assertThat(newRefreshCookie).isNotNull();
        assertThat(newRefreshCookie.getValue()).isNotEqualTo(refreshCookie.getValue());
    }

    @Test
    @DisplayName("POST /api/v1/auth/logout clears refresh cookie and revokes token")
    void shouldLogoutSuccessfully() throws Exception {
        RegisterRequest register = RegisterRequest.builder()
                .username("logout_user")
                .email("logout@example.com")
                .password("Pass1234")
                .confirmPassword("Pass1234")
                .build();

        MvcResult registerResult = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(register)))
                .andExpect(status().isCreated())
                .andReturn();

        Cookie refreshCookie = registerResult.getResponse().getCookie(AuthService.REFRESH_TOKEN_COOKIE_NAME);

        mockMvc.perform(post("/api/v1/auth/logout")
                        .cookie(refreshCookie))
                .andExpect(status().isOk())
                .andExpect(header().exists("Set-Cookie"))
                .andExpect(jsonPath("$.success", is(true)));
    }
}
