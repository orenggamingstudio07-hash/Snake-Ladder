package com.snakeladder;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.snakeladder.game.dto.CreateMatchRequest;
import com.snakeladder.game.dto.MatchmakingResponseDto;
import com.snakeladder.game.entity.BoardDefinition;
import com.snakeladder.game.entity.GameMatch;
import com.snakeladder.game.entity.MatchPlayer;
import com.snakeladder.game.enums.TokenColor;
import com.snakeladder.game.repository.BoardDefinitionRepository;
import com.snakeladder.game.repository.GameMatchRepository;
import com.snakeladder.game.repository.MatchPlayerRepository;
import com.snakeladder.game.service.GameServiceImpl;
import com.snakeladder.history.repository.GameEventRepository;
import com.snakeladder.matchmaking.enums.MatchmakingStatus;
import com.snakeladder.operator.dto.OperatorTransferRequest;
import com.snakeladder.operator.dto.OperatorWalletResponse;
import com.snakeladder.operator.service.GamotechWalletService;
import com.snakeladder.room.entity.GameRoom;
import com.snakeladder.room.repository.GameRoomRepository;
import com.snakeladder.settlement.repository.SettlementRepository;
import com.snakeladder.user.entity.Player;
import com.snakeladder.user.repository.PlayerRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GameMatchmakingServiceTest {

    @Mock
    private GameMatchRepository matchRepository;
    @Mock
    private MatchPlayerRepository matchPlayerRepository;
    @Mock
    private BoardDefinitionRepository boardDefinitionRepository;
    @Mock
    private GameEventRepository gameEventRepository;
    @Mock
    private GameRoomRepository roomRepository;
    @Mock
    private PlayerRepository playerRepository;
    @Mock
    private SettlementRepository settlementRepository;
    @Mock
    private SimpMessagingTemplate messagingTemplate;
    @Mock
    private GamotechWalletService gamotechWalletService;

    private GameServiceImpl gameService;
    private GameRoom classicRoom;
    private Player human1;
    private Player human2;

    @BeforeEach
    void setUp() {
        lenient().when(gamotechWalletService.isConfigured()).thenReturn(false);
        gameService = new GameServiceImpl(
                matchRepository,
                matchPlayerRepository,
                boardDefinitionRepository,
                gameEventRepository,
                roomRepository,
                playerRepository,
                settlementRepository,
                new ObjectMapper(),
                messagingTemplate,
                gamotechWalletService
        );
        ReflectionTestUtils.setField(gameService, "commissionRate", new BigDecimal("0.05"));

        classicRoom = GameRoom.builder()
                .id(UUID.randomUUID())
                .name("Classic")
                .roomCode("CLASSIC")
                .entryFee(new BigDecimal("50.00"))
                .maxPlayers(3)
                .winUpTo(new BigDecimal("142.50"))
                .enabled(true)
                .build();

        human1 = Player.builder()
                .id(UUID.randomUUID())
                .username("roshan")
                .email("roshan@test.local")
                .displayName("Roshan")
                .isBot(false)
                .build();

        human2 = Player.builder()
                .id(UUID.randomUUID())
                .username("sneha")
                .email("sneha@test.local")
                .displayName("Sneha")
                .isBot(false)
                .build();

        lenient().when(roomRepository.findByEnabledTrue()).thenReturn(List.of(classicRoom));
        lenient().when(playerRepository.findById(human1.getId())).thenReturn(Optional.of(human1));
        lenient().when(playerRepository.findById(human2.getId())).thenReturn(Optional.of(human2));
        lenient().when(playerRepository.save(any(Player.class))).thenAnswer(inv -> inv.getArgument(0));
        lenient().when(playerRepository.saveAll(any())).thenAnswer(inv -> inv.getArgument(0));
        lenient().when(matchRepository.save(any(GameMatch.class))).thenAnswer(inv -> inv.getArgument(0));
        lenient().when(matchPlayerRepository.saveAll(any())).thenAnswer(inv -> inv.getArgument(0));
        lenient().when(boardDefinitionRepository.findByVersion(1)).thenReturn(Optional.empty());
        lenient().when(settlementRepository.findByMatchId(any())).thenReturn(Optional.empty());
    }

    @Test
    @DisplayName("Matches two online real players first with zero bots and distinct colors")
    void joinMatchmaking_pairsTwoOnlineHumansWithExactPool() {
        CreateMatchRequest req1 = CreateMatchRequest.builder()
                .preferredColor(TokenColor.RED)
                .entryFee(new BigDecimal("50.00"))
                .maxPlayers(2)
                .waitSeconds(5)
                .build();

        CreateMatchRequest req2 = CreateMatchRequest.builder()
                .preferredColor(TokenColor.RED)
                .entryFee(new BigDecimal("50.00"))
                .maxPlayers(2)
                .waitSeconds(5)
                .build();

        MatchmakingResponseDto p1Queued = gameService.joinMatchmaking(human1.getId(), req1);
        assertEquals(MatchmakingStatus.QUEUED, p1Queued.getStatus());
        assertEquals(1, p1Queued.getQueuedPlayersCount());

        MatchmakingResponseDto p2Matched = gameService.joinMatchmaking(human2.getId(), req2);
        assertEquals(MatchmakingStatus.MATCHED, p2Matched.getStatus());
        assertEquals(2, p2Matched.getRealPlayersCount());
        assertEquals(0, p2Matched.getBotsCount());
        assertNotNull(p2Matched.getMatch());

        MatchmakingResponseDto p1Poll = gameService.getMatchmakingStatus(p1Queued.getTicketId());
        assertEquals(MatchmakingStatus.MATCHED, p1Poll.getStatus());
        assertEquals(p2Matched.getMatch().getId(), p1Poll.getMatch().getId());

        assertEquals(0, new BigDecimal("50.00").compareTo(p2Matched.getMatch().getEntryFee()));
        assertEquals(0, new BigDecimal("100.00").compareTo(p2Matched.getMatch().getTotalPool()));
        assertEquals(0, new BigDecimal("95.00").compareTo(p2Matched.getMatch().getWinUpTo()));
        assertEquals(2, p2Matched.getMatch().getPlayers().size());
        assertTrue(p2Matched.getMatch().getPlayers().stream().noneMatch(p -> p.isBot()));
        assertNotEquals(
                p2Matched.getMatch().getPlayers().get(0).getTokenColor(),
                p2Matched.getMatch().getPlayers().get(1).getTokenColor()
        );
    }

    @Test
    @DisplayName("Falls back cleanly to bots when no other real player is online")
    void startMatchmakingWithBots_backfillsRemainingSeatsWithAccurateWinnings() {
        CreateMatchRequest req = CreateMatchRequest.builder()
                .preferredColor(TokenColor.BLUE)
                .entryFee(new BigDecimal("100.00"))
                .maxPlayers(4)
                .waitSeconds(4)
                .build();

        MatchmakingResponseDto queued = gameService.joinMatchmaking(human1.getId(), req);
        assertEquals(MatchmakingStatus.QUEUED, queued.getStatus());

        MatchmakingResponseDto started = gameService.startMatchmakingWithBots(queued.getTicketId());
        assertEquals(MatchmakingStatus.MATCHED, started.getStatus());
        assertEquals(1, started.getRealPlayersCount());
        assertEquals(3, started.getBotsCount());
        assertNotNull(started.getMatch());
        assertEquals(4, started.getMatch().getPlayers().size());
        assertEquals(1, started.getMatch().getPlayers().stream().filter(p -> !p.isBot()).count());
        assertEquals(3, started.getMatch().getPlayers().stream().filter(p -> p.isBot()).count());
        assertEquals(0, new BigDecimal("100.00").compareTo(started.getMatch().getEntryFee()));
        assertEquals(0, new BigDecimal("400.00").compareTo(started.getMatch().getTotalPool()));
        assertEquals(0, new BigDecimal("380.00").compareTo(started.getMatch().getWinUpTo()));
    }

    @Test
    @DisplayName("Authorizes Gamotech 2052 entry debit and aborts cleanly on operator refusal")
    void createBotMatch_enforcesGamotech2052DebitAndUpdatesBalance() {
        when(gamotechWalletService.isConfigured()).thenReturn(true);
        when(gamotechWalletService.creditTransfer(any(OperatorTransferRequest.class))).thenReturn(
                OperatorWalletResponse.builder()
                        .status(true)
                        .configured(true)
                        .balance(new BigDecimal("450.00"))
                        .build()
        );

        CreateMatchRequest req = CreateMatchRequest.builder()
                .preferredColor(TokenColor.RED)
                .entryFee(new BigDecimal("50.00"))
                .maxPlayers(2)
                .operatorToken("tok-abc")
                .partnerCode("ALPHA-TEST")
                .gid("1001")
                .operatorUserId("u-1")
                .build();

        var match = gameService.createBotMatch(human1.getId(), req);
        assertEquals(0, new BigDecimal("450.00").compareTo(match.getOperatorBalance()));

        when(gamotechWalletService.creditTransfer(any(OperatorTransferRequest.class))).thenReturn(
                OperatorWalletResponse.builder()
                        .status(false)
                        .configured(true)
                        .errorCode("ERR-0011")
                        .sessionExpired(true)
                        .message("ERR-0011: Invalid session token.")
                        .build()
        );

        IllegalStateException refused = assertThrows(
                IllegalStateException.class,
                () -> gameService.createBotMatch(human1.getId(), req)
        );
        assertTrue(refused.getMessage().contains("ERR-0011"));
    }
}
