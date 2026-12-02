package com.snakeladder;

import com.snakeladder.game.entity.BoardDefinition;
import com.snakeladder.game.entity.GameMatch;
import com.snakeladder.game.entity.MatchPlayer;
import com.snakeladder.game.enums.MatchStatus;
import com.snakeladder.game.enums.TokenColor;
import com.snakeladder.game.repository.BoardDefinitionRepository;
import com.snakeladder.game.repository.GameMatchRepository;
import com.snakeladder.game.repository.MatchPlayerRepository;
import com.snakeladder.history.entity.GameEvent;
import com.snakeladder.history.enums.GameEventType;
import com.snakeladder.history.repository.GameEventRepository;
import com.snakeladder.room.entity.GameRoom;
import com.snakeladder.room.repository.GameRoomRepository;
import com.snakeladder.settlement.entity.Settlement;
import com.snakeladder.settlement.enums.SettlementStatus;
import com.snakeladder.settlement.repository.SettlementRepository;
import com.snakeladder.user.entity.Player;
import com.snakeladder.user.repository.PlayerRepository;
import com.snakeladder.wallet.entity.Wallet;
import com.snakeladder.wallet.entity.WalletReservation;
import com.snakeladder.wallet.entity.WalletTransaction;
import com.snakeladder.wallet.enums.ReservationStatus;
import com.snakeladder.wallet.enums.TransactionType;
import com.snakeladder.wallet.repository.WalletRepository;
import com.snakeladder.wallet.repository.WalletReservationRepository;
import com.snakeladder.wallet.repository.WalletTransactionRepository;
import jakarta.validation.ConstraintViolationException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

@SpringBootTest
@ActiveProfiles("test")
class DatabaseInitializationTest {

    @Autowired
    private GameRoomRepository roomRepository;

    @Autowired
    private BoardDefinitionRepository boardRepository;

    @Autowired
    private PlayerRepository playerRepository;

    @Autowired
    private WalletRepository walletRepository;

    @Autowired
    private WalletTransactionRepository transactionRepository;

    @Autowired
    private WalletReservationRepository reservationRepository;

    @Autowired
    private GameMatchRepository matchRepository;

    @Autowired
    private MatchPlayerRepository matchPlayerRepository;

    @Autowired
    private SettlementRepository settlementRepository;

    @Autowired
    private GameEventRepository eventRepository;

    @Autowired
    private org.springframework.data.mongodb.core.MongoTemplate mongoTemplate;

    @BeforeEach
    void setUp() {
        settlementRepository.deleteAll();
        eventRepository.deleteAll();
        matchPlayerRepository.deleteAll();
        reservationRepository.deleteAll();
        matchRepository.deleteAll();
        transactionRepository.deleteAll();
        walletRepository.deleteAll();
        playerRepository.deleteAll();

        if (roomRepository.count() == 0) {
            roomRepository.saveAll(List.of(
                GameRoom.builder()
                    .id(UUID.fromString("11111111-1111-1111-1111-111111111111"))
                    .name("Beginner")
                    .roomCode("BEGINNER")
                    .maxPlayers(2)
                    .entryFee(new BigDecimal("20.00"))
                    .winUpTo(new BigDecimal("38.00"))
                    .enabled(true)
                    .build(),
                GameRoom.builder()
                    .id(UUID.fromString("22222222-2222-2222-2222-222222222222"))
                    .name("Classic")
                    .roomCode("CLASSIC")
                    .maxPlayers(3)
                    .entryFee(new BigDecimal("50.00"))
                    .winUpTo(new BigDecimal("142.50"))
                    .enabled(true)
                    .build(),
                GameRoom.builder()
                    .id(UUID.fromString("33333333-3333-3333-3333-333333333333"))
                    .name("Pro")
                    .roomCode("PRO")
                    .maxPlayers(4)
                    .entryFee(new BigDecimal("100.00"))
                    .winUpTo(new BigDecimal("380.00"))
                    .enabled(true)
                    .build()
            ));
        }

        if (boardRepository.count() == 0) {
            boardRepository.save(BoardDefinition.builder()
                .id(UUID.fromString("00000000-0000-0000-0000-000000000001"))
                .version(1)
                .snakesJson("{\"16\": 6, \"47\": 26, \"49\": 11, \"56\": 53, \"62\": 19, \"64\": 60, \"87\": 24, \"93\": 73, \"95\": 75, \"98\": 78}")
                .laddersJson("{\"1\": 38, \"4\": 14, \"9\": 31, \"21\": 42, \"28\": 84, \"36\": 44, \"51\": 67, \"71\": 91, \"80\": 100}")
                .build()
            );
        }
    }

    @Test
    @DisplayName("Verify three demo-credit game rooms exist with proper constraints")
    void shouldVerifySeededRooms() {
        List<GameRoom> rooms = roomRepository.findByEnabledTrue();
        assertThat(rooms).hasSizeGreaterThanOrEqualTo(3);

        Optional<GameRoom> beginner = roomRepository.findByName("Beginner");
        assertThat(beginner).isPresent();
        assertThat(beginner.get().getMaxPlayers()).isEqualTo(2);
        assertThat(beginner.get().getEntryFee()).isEqualByComparingTo(new BigDecimal("20.00"));
        assertThat(beginner.get().getWinUpTo()).isEqualByComparingTo(new BigDecimal("38.00"));

        Optional<GameRoom> classic = roomRepository.findByName("Classic");
        assertThat(classic).isPresent();
        assertThat(classic.get().getMaxPlayers()).isEqualTo(3);
        assertThat(classic.get().getEntryFee()).isEqualByComparingTo(new BigDecimal("50.00"));
        assertThat(classic.get().getWinUpTo()).isEqualByComparingTo(new BigDecimal("142.50"));

        Optional<GameRoom> pro = roomRepository.findByName("Pro");
        assertThat(pro).isPresent();
        assertThat(pro.get().getMaxPlayers()).isEqualTo(4);
        assertThat(pro.get().getEntryFee()).isEqualByComparingTo(new BigDecimal("100.00"));
        assertThat(pro.get().getWinUpTo()).isEqualByComparingTo(new BigDecimal("380.00"));
    }

    @Test
    @DisplayName("Verify BoardDefinition version 1 contains valid snakes and ladders")
    void shouldVerifySeededBoardDefinition() {
        Optional<BoardDefinition> boardDef = boardRepository.findByVersion(1);
        assertThat(boardDef).isPresent();
        assertThat(boardDef.get().getSnakesJson()).contains("16");
        assertThat(boardDef.get().getLaddersJson()).contains("100");
    }

    @Test
    @Transactional
    @DisplayName("Verify Player and Wallet lifecycle with optimistic locking and transactions")
    void shouldCreatePlayerWithWalletAndTransaction() {
        Player player = Player.builder()
                .username("gamer_roshan")
                .email("roshan@example.com")
                .displayName("Roshan")
                .build();
        player = playerRepository.save(player);

        Wallet wallet = Wallet.builder()
                .player(player)
                .availableBalance(new BigDecimal("500.00"))
                .reservedBalance(BigDecimal.ZERO)
                .build();
        wallet = walletRepository.save(wallet);

        assertThat(wallet.getId()).isNotNull();
        assertThat(wallet.getVersion()).isEqualTo(0L);

        WalletTransaction tx = WalletTransaction.builder()
                .wallet(wallet)
                .transactionType(TransactionType.CREDIT)
                .amount(new BigDecimal("500.00"))
                .referenceId("BONUS_SIGNUP")
                .build();
        tx = transactionRepository.save(tx);
        assertThat(tx.getId()).isNotNull();

        Optional<Wallet> fetched = walletRepository.findByPlayerId(player.getId());
        assertThat(fetched).isPresent();
        assertThat(fetched.get().getAvailableBalance()).isEqualByComparingTo(new BigDecimal("500.00"));
    }

    @Test
    @Transactional
    @DisplayName("Verify Match, MatchPlayers, Token Colors, Reservations, Events and Settlement lifecycle")
    void shouldCreateMatchWithPlayersAndSettlement() {
        GameRoom room = roomRepository.findByName("Beginner").orElseThrow();

        Player p1 = playerRepository.save(Player.builder().username("player_one").email("p1@example.com").build());
        Player p2 = playerRepository.save(Player.builder().username("player_two").email("p2@example.com").build());

        GameMatch match = GameMatch.builder()
                .room(room)
                .status(MatchStatus.IN_PROGRESS)
                .currentTurnPlayer(p1)
                .boardVersion(1)
                .startedAt(Instant.now())
                .build();
        match = matchRepository.save(match);

        MatchPlayer mp1 = MatchPlayer.builder()
                .match(match)
                .player(p1)
                .tokenColor(TokenColor.RED)
                .turnOrder(1)
                .position(0)
                .build();
        matchPlayerRepository.save(mp1);

        MatchPlayer mp2 = MatchPlayer.builder()
                .match(match)
                .player(p2)
                .tokenColor(TokenColor.BLUE)
                .turnOrder(2)
                .position(0)
                .build();
        matchPlayerRepository.save(mp2);

        // Record a Game Event
        GameEvent event = GameEvent.builder()
                .match(match)
                .sequenceNumber(1L)
                .player(p1)
                .eventType(GameEventType.DICE_ROLL)
                .eventPayload("{\"roll\": 6}")
                .build();
        eventRepository.save(event);

        // Record a Wallet Reservation
        WalletReservation reservation = WalletReservation.builder()
                .player(p1)
                .match(match)
                .amount(room.getEntryFee())
                .status(ReservationStatus.COMMITTED)
                .build();
        reservationRepository.save(reservation);

        // Complete match and settle
        match.setStatus(MatchStatus.COMPLETED);
        match.setWinner(p1);
        match.setCompletedAt(Instant.now());
        match = matchRepository.save(match);

        Settlement settlement = Settlement.builder()
                .match(match)
                .winner(p1)
                .prizeAmount(room.getWinUpTo())
                .commissionAmount(new BigDecimal("2.00"))
                .status(SettlementStatus.COMPLETED)
                .build();
        settlement = settlementRepository.save(settlement);

        assertThat(settlement.getId()).isNotNull();
        assertThat(settlementRepository.findByMatchId(match.getId())).isPresent();
    }

    @Test
    @DisplayName("Validation constraint prevents negative available balance")
    void shouldRejectNegativeBalance() {
        Player player = playerRepository.save(Player.builder().username("negative_test_user").email("neg@example.com").build());

        Wallet wallet = Wallet.builder()
                .player(player)
                .availableBalance(new BigDecimal("-10.00"))
                .reservedBalance(BigDecimal.ZERO)
                .build();

        assertThrows(ConstraintViolationException.class, () -> {
            walletRepository.save(wallet);
        });
    }

    @Test
    @DisplayName("Unique constraint prevents player from joining the same match twice")
    void shouldPreventDuplicatePlayerInMatch() {
        GameRoom room = roomRepository.findByName("Beginner").orElseThrow();
        Player player = playerRepository.save(Player.builder().username("dup_player_user").email("dup@example.com").build());

        GameMatch match = matchRepository.save(GameMatch.builder()
                .room(room)
                .status(MatchStatus.WAITING)
                .build());

        MatchPlayer mp1 = MatchPlayer.builder()
                .match(match)
                .player(player)
                .tokenColor(TokenColor.RED)
                .turnOrder(1)
                .build();
        matchPlayerRepository.save(mp1);

        MatchPlayer mpDuplicate = MatchPlayer.builder()
                .match(match)
                .player(player)
                .tokenColor(TokenColor.BLUE)
                .turnOrder(2)
                .build();

        assertThrows(DataIntegrityViolationException.class, () -> {
            matchPlayerRepository.save(mpDuplicate);
        });
    }

    @Test
    @DisplayName("Unique constraint prevents duplicate token color within the same match")
    void shouldPreventDuplicateTokenColorInMatch() {
        GameRoom room = roomRepository.findByName("Beginner").orElseThrow();
        Player p1 = playerRepository.save(Player.builder().username("token_p1").email("tp1@example.com").build());
        Player p2 = playerRepository.save(Player.builder().username("token_p2").email("tp2@example.com").build());

        GameMatch match = matchRepository.save(GameMatch.builder()
                .room(room)
                .status(MatchStatus.WAITING)
                .build());

        MatchPlayer mp1 = MatchPlayer.builder()
                .match(match)
                .player(p1)
                .tokenColor(TokenColor.YELLOW)
                .turnOrder(1)
                .build();
        matchPlayerRepository.save(mp1);

        MatchPlayer mp2SameColor = MatchPlayer.builder()
                .match(match)
                .player(p2)
                .tokenColor(TokenColor.YELLOW)
                .turnOrder(2)
                .build();

        assertThrows(DataIntegrityViolationException.class, () -> {
            matchPlayerRepository.save(mp2SameColor);
        });
    }

    @Test
    @DisplayName("Unique constraint ensures each match has at most one settlement")
    void shouldPreventDuplicateSettlementForMatch() {
        GameRoom room = roomRepository.findByName("Beginner").orElseThrow();
        Player winner = playerRepository.save(Player.builder().username("settlement_winner").email("sw@example.com").build());

        GameMatch match = matchRepository.save(GameMatch.builder()
                .room(room)
                .status(MatchStatus.COMPLETED)
                .winner(winner)
                .build());

        Settlement settlement1 = Settlement.builder()
                .match(match)
                .winner(winner)
                .prizeAmount(new BigDecimal("38.00"))
                .status(SettlementStatus.COMPLETED)
                .build();
        settlementRepository.save(settlement1);

        Settlement settlement2 = Settlement.builder()
                .match(match)
                .winner(winner)
                .prizeAmount(new BigDecimal("38.00"))
                .status(SettlementStatus.COMPLETED)
                .build();

        assertThrows(DataIntegrityViolationException.class, () -> {
            settlementRepository.save(settlement2);
        });
    }
}
