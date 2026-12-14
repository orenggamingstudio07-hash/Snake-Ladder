package com.snakeladder;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.snakeladder.admin.dto.AdminBoardConfigDto;
import com.snakeladder.admin.dto.AdminLoginRequest;
import com.snakeladder.admin.dto.AdminLoginResponse;
import com.snakeladder.admin.dto.AdminRoomRequest;
import com.snakeladder.admin.dto.AdminWalletAdjustRequest;
import com.snakeladder.admin.service.AdminServiceImpl;
import com.snakeladder.auth.exception.InvalidCredentialsException;
import com.snakeladder.auth.service.JwtService;
import com.snakeladder.game.entity.BoardDefinition;
import com.snakeladder.game.repository.BoardDefinitionRepository;
import com.snakeladder.game.repository.GameMatchRepository;
import com.snakeladder.game.repository.MatchPlayerRepository;
import com.snakeladder.game.service.GameService;
import com.snakeladder.history.repository.GameEventRepository;
import com.snakeladder.operator.service.GamotechWalletService;
import com.snakeladder.room.dto.RoomDTO;
import com.snakeladder.room.entity.GameRoom;
import com.snakeladder.room.repository.GameRoomRepository;
import com.snakeladder.settlement.repository.SettlementRepository;
import com.snakeladder.user.entity.Player;
import com.snakeladder.user.repository.PlayerRepository;
import com.snakeladder.wallet.entity.Wallet;
import com.snakeladder.wallet.entity.WalletTransaction;
import com.snakeladder.wallet.exception.InsufficientBalanceException;
import com.snakeladder.wallet.repository.WalletRepository;
import com.snakeladder.wallet.repository.WalletTransactionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminServiceTest {

    private JwtService jwtService;
    @Mock private PlayerRepository playerRepository;
    @Mock private GameRoomRepository roomRepository;
    @Mock private GameMatchRepository matchRepository;
    @Mock private MatchPlayerRepository matchPlayerRepository;
    @Mock private SettlementRepository settlementRepository;
    @Mock private WalletRepository walletRepository;
    @Mock private WalletTransactionRepository walletTransactionRepository;
    @Mock private BoardDefinitionRepository boardDefinitionRepository;
    @Mock private GameEventRepository gameEventRepository;
    @Mock private GamotechWalletService gamotechWalletService;
    @Mock private GameService gameService;

    private AdminServiceImpl adminService;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService();
        ReflectionTestUtils.setField(jwtService, "jwtSecret", "test-secret-key-with-at-least-32-characters-12345");
        ReflectionTestUtils.setField(jwtService, "accessTokenExpirationMs", 900000L);
        ReflectionTestUtils.setField(jwtService, "refreshTokenExpirationMs", 604800000L);
        jwtService.init();

        adminService = new AdminServiceImpl(
                jwtService,
                playerRepository,
                roomRepository,
                matchRepository,
                matchPlayerRepository,
                settlementRepository,
                walletRepository,
                walletTransactionRepository,
                boardDefinitionRepository,
                gameEventRepository,
                gamotechWalletService,
                gameService,
                new ObjectMapper()
        );
        ReflectionTestUtils.setField(adminService, "adminUsername", "admin");
        ReflectionTestUtils.setField(adminService, "adminPassword", "Admin@123");
        ReflectionTestUtils.setField(adminService, "commissionRate", new BigDecimal("0.05"));
        ReflectionTestUtils.setField(adminService, "gamotechOperationsUrl", "https://operations.dpbossking.com");
    }

    @Test
    @DisplayName("Admin login issues valid ROLE_ADMIN token and rejects wrong password")
    void login_issuesAdminJwtAndRejectsInvalidCredentials() {
        AdminLoginResponse res = adminService.login(new AdminLoginRequest("admin", "Admin@123"));
        assertEquals("ADMIN", res.getRole());
        assertTrue(jwtService.isAdminTokenValid(res.getAccessToken()));

        assertThrows(
                InvalidCredentialsException.class,
                () -> adminService.login(new AdminLoginRequest("admin", "wrong-pass"))
        );
    }

    @Test
    @DisplayName("Creates room with computed pool/commission and toggles enabled state")
    void createAndToggleRoom_persistsRoomWithFinancials() {
        when(roomRepository.findByRoomCode("VIP_GOLD")).thenReturn(Optional.empty());
        when(roomRepository.save(any(GameRoom.class))).thenAnswer(inv -> inv.getArgument(0));

        RoomDTO created = adminService.createRoom(AdminRoomRequest.builder()
                .name("VIP Gold")
                .roomCode("vip_gold")
                .entryFee(new BigDecimal("200.00"))
                .maxPlayers(4)
                .enabled(true)
                .build());

        assertEquals("VIP_GOLD", created.getRoomCode());
        assertEquals(0, new BigDecimal("800.00").compareTo(created.getTotalPool()));
        assertEquals(0, new BigDecimal("760.00").compareTo(created.getWinUpTo()));
        assertTrue(created.isEnabled());

        GameRoom entity = GameRoom.builder()
                .id(created.getId())
                .name("VIP Gold")
                .roomCode("VIP_GOLD")
                .entryFee(new BigDecimal("200.00"))
                .maxPlayers(4)
                .winUpTo(new BigDecimal("760.00"))
                .enabled(true)
                .build();
        when(roomRepository.findById(created.getId())).thenReturn(Optional.of(entity));

        RoomDTO toggled = adminService.toggleRoom(created.getId());
        assertFalse(toggled.isEnabled());
    }

    @Test
    @DisplayName("Adjusts player wallet balance and guards against negative debit")
    void adjustPlayerWallet_creditsDebitsAndGuardsInsufficientBalance() {
        UUID playerId = UUID.randomUUID();
        Player player = Player.builder().id(playerId).username("roshan").displayName("Roshan").email("r@test.com").build();
        Wallet wallet = Wallet.builder().player(player).availableBalance(new BigDecimal("100.00")).reservedBalance(BigDecimal.ZERO).build();

        when(playerRepository.findById(playerId)).thenReturn(Optional.of(player));
        when(walletRepository.findByPlayerId(playerId)).thenReturn(Optional.of(wallet));
        when(walletRepository.save(any(Wallet.class))).thenAnswer(inv -> inv.getArgument(0));
        when(walletTransactionRepository.save(any(WalletTransaction.class))).thenAnswer(inv -> inv.getArgument(0));
        when(matchPlayerRepository.findByPlayerIdOrderByCreatedAtDesc(playerId)).thenReturn(List.of());
        when(matchRepository.findByStatus(any())).thenReturn(List.of());

        var credited = adminService.adjustPlayerWallet(playerId, new AdminWalletAdjustRequest("CREDIT", new BigDecimal("50.00"), "Bonus"));
        assertEquals(0, new BigDecimal("150.00").compareTo(credited.getAvailableBalance()));

        assertThrows(
                InsufficientBalanceException.class,
                () -> adminService.adjustPlayerWallet(playerId, new AdminWalletAdjustRequest("DEBIT", new BigDecimal("500.00"), "Over-debit"))
        );
    }

    @Test
    @DisplayName("Validates board snakes/ladders and clears board cache on save")
    void updateBoardConfig_validatesAndSavesBoardDefinition() {
        assertThrows(
                IllegalArgumentException.class,
                () -> adminService.updateBoardConfig(AdminBoardConfigDto.builder()
                        .snakes(Map.of(50, 50))
                        .ladders(Map.of(7, 14))
                        .build())
        );

        BoardDefinition existing = BoardDefinition.builder()
                .version(1)
                .snakesJson("{\"98\":58}")
                .laddersJson("{\"7\":14}")
                .build();
        when(boardDefinitionRepository.findByVersion(1)).thenReturn(Optional.of(existing));
        when(boardDefinitionRepository.save(any(BoardDefinition.class))).thenAnswer(inv -> inv.getArgument(0));

        AdminBoardConfigDto updated = adminService.updateBoardConfig(AdminBoardConfigDto.builder()
                .snakes(Map.of(98, 58, 40, 17))
                .ladders(Map.of(7, 14, 21, 80))
                .build());

        assertEquals(2, updated.getSnakes().size());
        assertEquals(2, updated.getLadders().size());
        verify(gameService).clearBoardCache();
    }
}
