package com.snakeladder.admin.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.snakeladder.admin.dto.*;
import com.snakeladder.auth.exception.InvalidCredentialsException;
import com.snakeladder.auth.service.JwtService;
import com.snakeladder.game.dto.MatchPlayerDto;
import com.snakeladder.game.entity.BoardDefinition;
import com.snakeladder.game.entity.GameMatch;
import com.snakeladder.game.entity.MatchPlayer;
import com.snakeladder.game.enums.MatchStatus;
import com.snakeladder.game.repository.BoardDefinitionRepository;
import com.snakeladder.game.repository.GameMatchRepository;
import com.snakeladder.game.repository.MatchPlayerRepository;
import com.snakeladder.game.service.GameService;
import com.snakeladder.history.entity.GameEvent;
import com.snakeladder.history.repository.GameEventRepository;
import com.snakeladder.operator.service.GamotechWalletService;
import com.snakeladder.room.dto.RoomDTO;
import com.snakeladder.room.entity.GameRoom;
import com.snakeladder.room.exception.RoomNotFoundException;
import com.snakeladder.room.repository.GameRoomRepository;
import com.snakeladder.settlement.entity.Settlement;
import com.snakeladder.settlement.enums.SettlementStatus;
import com.snakeladder.settlement.repository.SettlementRepository;
import com.snakeladder.user.entity.Player;
import com.snakeladder.user.repository.PlayerRepository;
import com.snakeladder.wallet.entity.Wallet;
import com.snakeladder.wallet.entity.WalletTransaction;
import com.snakeladder.wallet.enums.TransactionType;
import com.snakeladder.wallet.exception.InsufficientBalanceException;
import com.snakeladder.wallet.repository.WalletRepository;
import com.snakeladder.wallet.repository.WalletTransactionRepository;
import lombok.RequiredArgsConstructor;
import org.bson.Document;
import org.bson.types.Decimal128;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.*;

@Service
@RequiredArgsConstructor
public class AdminServiceImpl implements AdminService {

    private final JwtService jwtService;
    private final PlayerRepository playerRepository;
    private final GameRoomRepository roomRepository;
    private final GameMatchRepository matchRepository;
    private final MatchPlayerRepository matchPlayerRepository;
    private final SettlementRepository settlementRepository;
    private final WalletRepository walletRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final BoardDefinitionRepository boardDefinitionRepository;
    private final GameEventRepository gameEventRepository;
    private final GamotechWalletService gamotechWalletService;
    private final GameService gameService;
    private final ObjectMapper objectMapper;

    @Autowired(required = false)
    private MongoTemplate mongoTemplate;

    @Autowired(required = false)
    private PlatformSettingsService platformSettingsService;

    @Value("${app.admin.username:admin}")
    private String adminUsername;

    @Value("${app.admin.password:Admin@123}")
    private String adminPassword;

    @Value("${app.game.commission-rate:0.05}")
    private BigDecimal commissionRate;

    @Value("${app.gamotech.operations-base-url:https://operations.oreng.in}")
    private String gamotechOperationsUrl;

    @Override
    public AdminLoginResponse login(AdminLoginRequest request) {
        String u = request.getUsername() != null ? request.getUsername().trim() : "";
        String p = request.getPassword() != null ? request.getPassword() : "";

        boolean userMatch = MessageDigest.isEqual(
                u.getBytes(StandardCharsets.UTF_8),
                adminUsername.getBytes(StandardCharsets.UTF_8)
        );
        boolean passMatch = MessageDigest.isEqual(
                p.getBytes(StandardCharsets.UTF_8),
                adminPassword.getBytes(StandardCharsets.UTF_8)
        );

        if (!userMatch || !passMatch) {
            throw new InvalidCredentialsException("Invalid admin username or password");
        }

        String token = jwtService.generateAdminToken(adminUsername);
        return AdminLoginResponse.builder()
                .accessToken(token)
                .username(adminUsername)
                .role("ADMIN")
                .expiresInSeconds(86400L)
                .build();
    }

    @Override
    public AdminOverviewDto getOverview() {
        if (mongoTemplate != null) {
            return getOverviewFast();
        }
        List<Player> players = playerRepository.findAll();
        long botPlayers = players.stream().filter(Player::isBot).count();
        long guestPlayers = players.stream().filter(p -> !p.isBot() && p.isGuest()).count();
        long humanPlayers = players.stream().filter(p -> !p.isBot() && !p.isGuest()).count();

        List<GameRoom> rooms = roomRepository.findAll();
        long activeRooms = rooms.stream().filter(GameRoom::isEnabled).count();

        List<GameMatch> matches = matchRepository.findAll();
        long completedMatches = matches.stream().filter(m -> m.getStatus() == MatchStatus.COMPLETED).count();
        long activeMatches = matches.stream().filter(m -> m.getStatus() == MatchStatus.IN_PROGRESS || m.getStatus() == MatchStatus.WAITING).count();
        long cancelledMatches = matches.stream().filter(m -> m.getStatus() == MatchStatus.CANCELLED).count();

        BigDecimal totalPoolVolume = BigDecimal.ZERO;
        for (GameMatch m : matches) {
            if (m.getStatus() == MatchStatus.COMPLETED && m.getEntryFee() != null) {
                int maxP = m.getMaxPlayers() != null ? m.getMaxPlayers() : 2;
                totalPoolVolume = totalPoolVolume.add(m.getEntryFee().multiply(BigDecimal.valueOf(maxP)));
            }
        }

        List<Settlement> settlements = settlementRepository.findAll();
        BigDecimal totalCommission = settlements.stream()
                .map(Settlement::getCommissionAmount)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalPrizes = settlements.stream()
                .map(Settlement::getPrizeAmount)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalWalletBalance = walletRepository.findAll().stream()
                .map(Wallet::getAvailableBalance)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return AdminOverviewDto.builder()
                .totalPlayers(players.size())
                .humanPlayers(humanPlayers)
                .guestPlayers(guestPlayers)
                .botPlayers(botPlayers)
                .totalRooms(rooms.size())
                .activeRooms(activeRooms)
                .totalMatches(matches.size())
                .completedMatches(completedMatches)
                .activeMatches(activeMatches)
                .cancelledMatches(cancelledMatches)
                .totalPoolVolume(totalPoolVolume.setScale(2, RoundingMode.HALF_UP))
                .totalCommissionEarned(totalCommission.setScale(2, RoundingMode.HALF_UP))
                .totalPrizesPaid(totalPrizes.setScale(2, RoundingMode.HALF_UP))
                .totalWalletBalance(totalWalletBalance.setScale(2, RoundingMode.HALF_UP))
                .commissionRate(effectiveCommissionRate())
                .gamotechConfigured(gamotechWalletService.isConfigured())
                .gamotechOperationsUrl(gamotechOperationsUrl)
                .recentMatches(getMatches(null, 8))
                .recentSettlements(getSettlements(8))
                .generatedAt(Instant.now())
                .build();
    }

    @Override
    public List<RoomDTO> getAllRooms() {
        return roomRepository.findAll().stream()
                .sorted(Comparator.comparing(GameRoom::getEntryFee, Comparator.nullsLast(Comparator.naturalOrder())))
                .map(this::toRoomDto)
                .toList();
    }

    @Override
    public RoomDTO createRoom(AdminRoomRequest request) {
        String code = request.getRoomCode().trim().toUpperCase(Locale.ROOT);
        if (roomRepository.findByRoomCode(code).isPresent()) {
            throw new IllegalArgumentException("Room code already exists: " + code);
        }
        BigDecimal entryFee = request.getEntryFee().setScale(2, RoundingMode.HALF_UP);
        int maxPlayers = Math.max(2, Math.min(4, request.getMaxPlayers()));
        BigDecimal winUpTo = request.getWinUpTo() != null
                ? request.getWinUpTo().setScale(2, RoundingMode.HALF_UP)
                : computeDefaultWinUpTo(entryFee, maxPlayers);

        int secondPrizePercent = (maxPlayers >= 3 && request.getSecondPrizePercent() != null)
                ? Math.max(0, Math.min(50, request.getSecondPrizePercent()))
                : 0;

        GameRoom saved = roomRepository.save(GameRoom.builder()
                .name(request.getName().trim())
                .roomCode(code)
                .entryFee(entryFee)
                .maxPlayers(maxPlayers)
                .winUpTo(winUpTo)
                .secondPrizePercent(secondPrizePercent)
                .enabled(request.isEnabled())
                .build());
        return toRoomDto(saved);
    }

    @Override
    public RoomDTO updateRoom(UUID roomId, AdminRoomRequest request) {
        GameRoom room = roomRepository.findById(roomId)
                .orElseThrow(() -> new RoomNotFoundException("Room not found: " + roomId));

        String newCode = request.getRoomCode().trim().toUpperCase(Locale.ROOT);
        if (!newCode.equalsIgnoreCase(room.getRoomCode()) && roomRepository.findByRoomCode(newCode).isPresent()) {
            throw new IllegalArgumentException("Room code already exists: " + newCode);
        }

        BigDecimal entryFee = request.getEntryFee().setScale(2, RoundingMode.HALF_UP);
        int maxPlayers = Math.max(2, Math.min(4, request.getMaxPlayers()));
        BigDecimal winUpTo = request.getWinUpTo() != null
                ? request.getWinUpTo().setScale(2, RoundingMode.HALF_UP)
                : computeDefaultWinUpTo(entryFee, maxPlayers);

        int secondPrizePercent = (maxPlayers >= 3 && request.getSecondPrizePercent() != null)
                ? Math.max(0, Math.min(50, request.getSecondPrizePercent()))
                : 0;

        room.setName(request.getName().trim());
        room.setRoomCode(newCode);
        room.setEntryFee(entryFee);
        room.setMaxPlayers(maxPlayers);
        room.setWinUpTo(winUpTo);
        room.setSecondPrizePercent(secondPrizePercent);
        room.setEnabled(request.isEnabled());
        room.setUpdatedAt(Instant.now());

        return toRoomDto(roomRepository.save(room));
    }

    @Override
    public RoomDTO toggleRoom(UUID roomId) {
        GameRoom room = roomRepository.findById(roomId)
                .orElseThrow(() -> new RoomNotFoundException("Room not found: " + roomId));
        room.setEnabled(!room.isEnabled());
        room.setUpdatedAt(Instant.now());
        return toRoomDto(roomRepository.save(room));
    }

    @Override
    public void deleteRoom(UUID roomId) {
        GameRoom room = roomRepository.findById(roomId)
                .orElseThrow(() -> new RoomNotFoundException("Room not found: " + roomId));
        roomRepository.delete(room);
    }

    @Override
    public List<AdminMatchSummaryDto> getMatches(MatchStatus status, int limit) {
        if (mongoTemplate != null) {
            return getMatchesFast(status, limit);
        }
        List<GameMatch> all = status != null
                ? matchRepository.findByStatus(status)
                : matchRepository.findAll();

        all.sort((a, b) -> {
            Instant ta = a.getCreatedAt();
            Instant tb = b.getCreatedAt();
            if (ta == null && tb == null) return 0;
            if (ta == null) return 1;
            if (tb == null) return -1;
            return tb.compareTo(ta);
        });

        int safeLimit = Math.max(1, Math.min(200, limit));
        List<GameMatch> sliced = all.stream().limit(safeLimit).toList();
        if (sliced.isEmpty()) {
            return List.of();
        }

        List<UUID> matchIds = sliced.stream().map(GameMatch::getId).toList();
        Map<UUID, List<MatchPlayer>> playersByMatch = new HashMap<>();
        Set<UUID> playerIds = new HashSet<>();
        for (MatchPlayer mp : matchPlayerRepository.findByMatchIdIn(matchIds)) {
            playersByMatch.computeIfAbsent(mp.getMatchId(), k -> new ArrayList<>()).add(mp);
            if (mp.getPlayerId() != null) playerIds.add(mp.getPlayerId());
        }
        for (GameMatch m : sliced) {
            if (m.getWinnerId() != null) playerIds.add(m.getWinnerId());
        }

        Map<UUID, Player> playerMap = new HashMap<>();
        for (Player p : playerRepository.findAllById(playerIds)) {
            playerMap.put(p.getId(), p);
        }

        Map<UUID, GameRoom> roomMap = new HashMap<>();
        for (GameRoom r : roomRepository.findAll()) {
            roomMap.put(r.getId(), r);
        }

        return sliced.stream().map(m -> toMatchSummary(m, playersByMatch, playerMap, roomMap)).toList();
    }

    @Override
    public AdminMatchDetailDto getMatchDetail(UUID matchId) {
        GameMatch match = matchRepository.findById(matchId)
                .orElseThrow(() -> new IllegalArgumentException("Match not found: " + matchId));

        List<MatchPlayer> matchPlayers = matchPlayerRepository.findByMatchId(matchId);
        Set<UUID> pIds = new HashSet<>();
        for (MatchPlayer mp : matchPlayers) {
            if (mp.getPlayerId() != null) pIds.add(mp.getPlayerId());
        }
        if (match.getWinnerId() != null) pIds.add(match.getWinnerId());

        Map<UUID, Player> playerMap = new HashMap<>();
        for (Player p : playerRepository.findAllById(pIds)) {
            playerMap.put(p.getId(), p);
        }

        List<MatchPlayerDto> playerDtos = matchPlayers.stream()
                .sorted(Comparator.comparing(MatchPlayer::getTurnOrder))
                .map(mp -> {
                    Player p = playerMap.get(mp.getPlayerId());
                    return MatchPlayerDto.builder()
                            .id(mp.getId())
                            .playerId(mp.getPlayerId())
                            .username(p != null ? p.getUsername() : "unknown")
                            .displayName(p != null ? p.getDisplayName() : "Player")
                            .avatarUrl(p != null ? p.getAvatarUrl() : null)
                            .isBot(p != null && p.isBot())
                            .tokenColor(mp.getTokenColor())
                            .position(mp.getPosition())
                            .turnOrder(mp.getTurnOrder())
                            .build();
                })
                .toList();

        Settlement settlement = settlementRepository.findByMatchId(matchId).orElse(null);
        AdminSettlementDto settlementDto = settlement != null ? toSettlementDto(settlement, playerMap) : null;

        List<AdminMatchDetailDto.GameEventDto> events = gameEventRepository
                .findByMatchIdOrderBySequenceNumberAsc(matchId)
                .stream()
                .map(e -> AdminMatchDetailDto.GameEventDto.builder()
                        .id(e.getId())
                        .sequenceNumber(e.getSequenceNumber())
                        .eventType(e.getEventType() != null ? e.getEventType().name() : "EVENT")
                        .payloadJson(e.getEventPayload())
                        .createdAt(e.getCreatedAt())
                        .build())
                .toList();

        GameRoom room = match.getRoomId() != null ? roomRepository.findById(match.getRoomId()).orElse(null) : null;
        BigDecimal entryFee = match.getEntryFee() != null ? match.getEntryFee() : BigDecimal.ZERO;
        int maxPlayers = match.getMaxPlayers() != null ? match.getMaxPlayers() : Math.max(2, playerDtos.size());
        Player winner = match.getWinnerId() != null ? playerMap.get(match.getWinnerId()) : null;

        return AdminMatchDetailDto.builder()
                .id(match.getId())
                .roundId(formatRoundId(match.getId()))
                .roomName(room != null ? room.getName() : "Classic")
                .status(match.getStatus())
                .entryFee(entryFee.setScale(2, RoundingMode.HALF_UP))
                .maxPlayers(maxPlayers)
                .totalPool(entryFee.multiply(BigDecimal.valueOf(maxPlayers)).setScale(2, RoundingMode.HALF_UP))
                .winnerId(match.getWinnerId())
                .winnerName(winner != null ? winner.getDisplayName() : null)
                .createdAt(match.getCreatedAt())
                .startedAt(match.getStartedAt())
                .completedAt(match.getCompletedAt())
                .players(playerDtos)
                .settlement(settlementDto)
                .events(events)
                .build();
    }

    @Override
    public AdminMatchSummaryDto cancelMatch(UUID matchId) {
        GameMatch match = matchRepository.findById(matchId)
                .orElseThrow(() -> new IllegalArgumentException("Match not found: " + matchId));

        if (match.getStatus() == MatchStatus.COMPLETED) {
            throw new IllegalStateException("Cannot cancel an already completed match");
        }
        match.setStatus(MatchStatus.CANCELLED);
        if (match.getCompletedAt() == null) {
            match.setCompletedAt(Instant.now());
        }
        GameMatch saved = matchRepository.save(match);
        gameService.refundCancelledMatch(matchId);

        List<MatchPlayer> matchPlayers = matchPlayerRepository.findByMatchId(matchId);
        Map<UUID, List<MatchPlayer>> playersByMatch = Map.of(matchId, matchPlayers);
        Set<UUID> pIds = new HashSet<>();
        for (MatchPlayer mp : matchPlayers) {
            if (mp.getPlayerId() != null) pIds.add(mp.getPlayerId());
        }
        Map<UUID, Player> playerMap = new HashMap<>();
        for (Player p : playerRepository.findAllById(pIds)) {
            playerMap.put(p.getId(), p);
        }
        Map<UUID, GameRoom> roomMap = new HashMap<>();
        if (saved.getRoomId() != null) {
            roomRepository.findById(saved.getRoomId()).ifPresent(r -> roomMap.put(r.getId(), r));
        }
        return toMatchSummary(saved, playersByMatch, playerMap, roomMap);
    }

    @Override
    public List<AdminPlayerDto> getPlayers(String search, String type) {
        if (mongoTemplate != null) {
            return getPlayersFast(search, type);
        }
        String normalizedType = type != null ? type.trim().toUpperCase(Locale.ROOT) : "ALL";
        String query = search != null ? search.trim().toLowerCase(Locale.ROOT) : "";

        List<Player> players = playerRepository.findAll();
        Map<UUID, Wallet> walletMap = new HashMap<>();
        for (Wallet w : walletRepository.findAll()) {
            if (w.getPlayerId() != null) {
                walletMap.put(w.getPlayerId(), w);
            }
        }

        Map<UUID, Long> matchesPlayedMap = new HashMap<>();
        for (MatchPlayer mp : matchPlayerRepository.findAll()) {
            if (mp.getPlayerId() != null) {
                matchesPlayedMap.merge(mp.getPlayerId(), 1L, Long::sum);
            }
        }

        Map<UUID, Long> winsMap = new HashMap<>();
        for (GameMatch m : matchRepository.findByStatus(MatchStatus.COMPLETED)) {
            if (m.getWinnerId() != null) {
                winsMap.merge(m.getWinnerId(), 1L, Long::sum);
            }
        }

        return players.stream()
                .filter(p -> switch (normalizedType) {
                    case "HUMAN" -> !p.isBot() && !p.isGuest();
                    case "GUEST" -> !p.isBot() && p.isGuest();
                    case "BOT" -> p.isBot();
                    default -> true;
                })
                .filter(p -> {
                    if (query.isEmpty()) return true;
                    return (p.getUsername() != null && p.getUsername().toLowerCase(Locale.ROOT).contains(query))
                            || (p.getDisplayName() != null && p.getDisplayName().toLowerCase(Locale.ROOT).contains(query))
                            || (p.getEmail() != null && p.getEmail().toLowerCase(Locale.ROOT).contains(query));
                })
                .sorted(Comparator.comparing(Player::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(200)
                .map(p -> toPlayerDto(p, walletMap.get(p.getId()), matchesPlayedMap, winsMap))
                .toList();
    }

    @Override
    public AdminPlayerDetailDto getPlayerDetail(UUID playerId) {
        Player player = playerRepository.findById(playerId)
                .orElseThrow(() -> new IllegalArgumentException("Player not found: " + playerId));
        Wallet wallet = walletRepository.findByPlayerId(playerId).orElse(null);

        var recentMatches = gameService.getPlayerMatchHistory(playerId, null, null, null);
        long wins = recentMatches.stream().filter(m -> "won".equalsIgnoreCase(m.getResult())).count();

        List<AdminPlayerDetailDto.WalletTransactionDto> txDtos = wallet != null
                ? walletTransactionRepository.findByWalletIdOrderByCreatedAtDesc(wallet.getId()).stream()
                        .limit(50)
                        .map(tx -> AdminPlayerDetailDto.WalletTransactionDto.builder()
                                .id(tx.getId())
                                .matchId(tx.getMatchId())
                                .transactionType(tx.getTransactionType() != null ? tx.getTransactionType().name() : "TX")
                                .amount(tx.getAmount() != null ? tx.getAmount() : BigDecimal.ZERO)
                                .referenceId(tx.getReferenceId())
                                .createdAt(tx.getCreatedAt())
                                .build())
                        .toList()
                : List.of();

        AdminPlayerDto playerDto = AdminPlayerDto.builder()
                .id(player.getId())
                .username(player.getUsername())
                .displayName(player.getDisplayName())
                .email(player.getEmail())
                .guest(player.isGuest())
                .bot(player.isBot())
                .availableBalance(wallet != null && wallet.getAvailableBalance() != null ? wallet.getAvailableBalance() : BigDecimal.ZERO)
                .reservedBalance(wallet != null && wallet.getReservedBalance() != null ? wallet.getReservedBalance() : BigDecimal.ZERO)
                .matchesPlayed(recentMatches.size())
                .matchesWon(wins)
                .createdAt(player.getCreatedAt())
                .build();

        return AdminPlayerDetailDto.builder()
                .player(playerDto)
                .recentMatches(recentMatches)
                .transactions(txDtos)
                .build();
    }

    @Override
    public AdminPlayerDto adjustPlayerWallet(UUID playerId, AdminWalletAdjustRequest request) {
        Player player = playerRepository.findById(playerId)
                .orElseThrow(() -> new IllegalArgumentException("Player not found: " + playerId));

        String txTypeRaw = request.getType().trim().toUpperCase(Locale.ROOT);
        if (!"CREDIT".equals(txTypeRaw) && !"DEBIT".equals(txTypeRaw)) {
            throw new IllegalArgumentException("Invalid adjustment type. Must be CREDIT or DEBIT");
        }
        BigDecimal amount = request.getAmount().setScale(2, RoundingMode.HALF_UP);

        Wallet wallet = walletRepository.findByPlayerId(playerId)
                .orElseGet(() -> walletRepository.save(Wallet.builder()
                        .player(player)
                        .availableBalance(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP))
                        .reservedBalance(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP))
                        .build()));

        if ("CREDIT".equals(txTypeRaw)) {
            wallet.setAvailableBalance(wallet.getAvailableBalance().add(amount).setScale(2, RoundingMode.HALF_UP));
        } else {
            if (wallet.getAvailableBalance().compareTo(amount) < 0) {
                throw new InsufficientBalanceException("Cannot debit more than available balance (" + wallet.getAvailableBalance() + ")");
            }
            wallet.setAvailableBalance(wallet.getAvailableBalance().subtract(amount).setScale(2, RoundingMode.HALF_UP));
        }
        wallet.setUpdatedAt(Instant.now());
        Wallet savedWallet = walletRepository.save(wallet);

        String note = request.getNote() != null && !request.getNote().isBlank()
                ? request.getNote().trim()
                : "Manual admin adjustment";
        walletTransactionRepository.save(WalletTransaction.builder()
                .wallet(savedWallet)
                .transactionType("CREDIT".equals(txTypeRaw) ? TransactionType.CREDIT : TransactionType.DEBIT)
                .amount(amount)
                .referenceId("ADMIN:" + note)
                .build());

        long played = matchPlayerRepository.findByPlayerIdOrderByCreatedAtDesc(playerId).size();
        long wins = matchRepository.findByStatus(MatchStatus.COMPLETED).stream()
                .filter(m -> playerId.equals(m.getWinnerId()))
                .count();

        return AdminPlayerDto.builder()
                .id(player.getId())
                .username(player.getUsername())
                .displayName(player.getDisplayName())
                .email(player.getEmail())
                .guest(player.isGuest())
                .bot(player.isBot())
                .availableBalance(savedWallet.getAvailableBalance())
                .reservedBalance(savedWallet.getReservedBalance())
                .matchesPlayed(played)
                .matchesWon(wins)
                .createdAt(player.getCreatedAt())
                .build();
    }

    @Override
    public List<AdminSettlementDto> getSettlements(int limit) {
        if (mongoTemplate != null) {
            return getSettlementsFast(limit);
        }
        List<Settlement> all = settlementRepository.findAll();
        all.sort((a, b) -> {
            Instant ta = a.getCreatedAt();
            Instant tb = b.getCreatedAt();
            if (ta == null && tb == null) return 0;
            if (ta == null) return 1;
            if (tb == null) return -1;
            return tb.compareTo(ta);
        });

        int safeLimit = Math.max(1, Math.min(200, limit));
        List<Settlement> sliced = all.stream().limit(safeLimit).toList();
        Set<UUID> winnerIds = new HashSet<>();
        for (Settlement s : sliced) {
            if (s.getWinnerId() != null) winnerIds.add(s.getWinnerId());
        }
        Map<UUID, Player> playerMap = new HashMap<>();
        for (Player p : playerRepository.findAllById(winnerIds)) {
            playerMap.put(p.getId(), p);
        }
        return sliced.stream().map(s -> toSettlementDto(s, playerMap)).toList();
    }

    @Override
    public AdminBoardConfigDto getBoardConfig() {
        BoardDefinition board = boardDefinitionRepository.findByVersion(1).orElse(null);
        Map<Integer, Integer> snakes = defaultSnakes();
        Map<Integer, Integer> ladders = defaultLadders();

        if (board != null) {
            try {
                snakes = objectMapper.readValue(board.getSnakesJson(), new TypeReference<>() {});
                ladders = objectMapper.readValue(board.getLaddersJson(), new TypeReference<>() {});
            } catch (Exception ignored) {
                // Keep defaults if stored JSON is malformed
            }
        }

        return AdminBoardConfigDto.builder()
                .version(board != null ? board.getVersion() : 1)
                .snakes(new TreeMap<>(snakes))
                .ladders(new TreeMap<>(ladders))
                .commissionRate(effectiveCommissionRate())
                .gamotechConfigured(gamotechWalletService.isConfigured())
                .gamotechOperationsUrl(gamotechOperationsUrl)
                .build();
    }

    @Override
    public AdminBoardConfigDto updateBoardConfig(AdminBoardConfigDto request) {
        Map<Integer, Integer> snakes = request.getSnakes() != null ? request.getSnakes() : Map.of();
        Map<Integer, Integer> ladders = request.getLadders() != null ? request.getLadders() : Map.of();

        Set<Integer> usedStarts = new HashSet<>();
        for (Map.Entry<Integer, Integer> entry : snakes.entrySet()) {
            int head = entry.getKey() != null ? entry.getKey() : -1;
            int tail = entry.getValue() != null ? entry.getValue() : -1;
            if (head < 2 || head > 99 || tail < 1 || tail > 98 || head <= tail) {
                throw new IllegalArgumentException("Invalid snake (" + head + " -> " + tail + "): head must be > tail within 2..99");
            }
            if (!usedStarts.add(head)) {
                throw new IllegalArgumentException("Duplicate jump start cell: " + head);
            }
        }
        for (Map.Entry<Integer, Integer> entry : ladders.entrySet()) {
            int bottom = entry.getKey() != null ? entry.getKey() : -1;
            int top = entry.getValue() != null ? entry.getValue() : -1;
            if (bottom < 2 || bottom > 98 || top < 3 || top > 99 || bottom >= top) {
                throw new IllegalArgumentException("Invalid ladder (" + bottom + " -> " + top + "): bottom must be < top within 2..99");
            }
            if (!usedStarts.add(bottom)) {
                throw new IllegalArgumentException("Square " + bottom + " cannot have both a snake and a ladder");
            }
        }

        try {
            String snakesJson = objectMapper.writeValueAsString(new TreeMap<>(snakes));
            String laddersJson = objectMapper.writeValueAsString(new TreeMap<>(ladders));

            BoardDefinition board = boardDefinitionRepository.findByVersion(1)
                    .orElseGet(() -> BoardDefinition.builder()
                            .id(UUID.fromString("00000000-0000-0000-0000-000000000001"))
                            .version(1)
                            .build());
            board.setSnakesJson(snakesJson);
            board.setLaddersJson(laddersJson);
            boardDefinitionRepository.save(board);
            gameService.clearBoardCache();
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalStateException("Failed to serialize board definition", e);
        }

        return getBoardConfig();
    }

    @Override
    public List<RoomDTO> updateCommissionRate(AdminCommissionRequest request) {
        BigDecimal updatedRate = platformSettingsService != null
                ? platformSettingsService.updateCommissionRate(request.getCommissionRate())
                : request.getCommissionRate().setScale(4, RoundingMode.HALF_UP);
        this.commissionRate = updatedRate;
        if (request.isRecalculateRooms()) {
            return syncAllRoomPayouts();
        }
        return getAllRooms();
    }

    @Override
    public List<RoomDTO> syncAllRoomPayouts() {
        List<GameRoom> rooms = roomRepository.findAll();
        Instant now = Instant.now();
        for (GameRoom room : rooms) {
            BigDecimal fee = room.getEntryFee() != null ? room.getEntryFee() : BigDecimal.ZERO;
            int maxP = room.getMaxPlayers() != null ? room.getMaxPlayers() : 2;
            room.setWinUpTo(computeDefaultWinUpTo(fee, maxP));
            room.setUpdatedAt(now);
            roomRepository.save(room);
        }
        return getAllRooms();
    }

    private BigDecimal effectiveCommissionRate() {
        if (platformSettingsService != null) {
            return platformSettingsService.getCommissionRate();
        }
        return commissionRate != null ? commissionRate : new BigDecimal("0.05");
    }

    private BigDecimal computeDefaultWinUpTo(BigDecimal entryFee, int maxPlayers) {
        BigDecimal totalPool = entryFee.multiply(BigDecimal.valueOf(maxPlayers));
        BigDecimal commission = totalPool.multiply(effectiveCommissionRate());
        return totalPool.subtract(commission).setScale(2, RoundingMode.HALF_UP);
    }

    private RoomDTO toRoomDto(GameRoom room) {
        BigDecimal entryFee = room.getEntryFee() != null ? room.getEntryFee() : BigDecimal.ZERO;
        int maxPlayers = room.getMaxPlayers() != null ? room.getMaxPlayers() : 2;
        BigDecimal totalPool = entryFee.multiply(BigDecimal.valueOf(maxPlayers)).setScale(2, RoundingMode.HALF_UP);
        BigDecimal rate = effectiveCommissionRate();
        BigDecimal commissionAmount = totalPool.multiply(rate).setScale(2, RoundingMode.HALF_UP);
        BigDecimal winUpTo = room.getWinUpTo() != null && room.getWinUpTo().compareTo(BigDecimal.ZERO) > 0
                ? room.getWinUpTo().setScale(2, RoundingMode.HALF_UP)
                : totalPool.subtract(commissionAmount).setScale(2, RoundingMode.HALF_UP);

        return RoomDTO.builder()
                .id(room.getId())
                .name(room.getName())
                .roomCode(room.getRoomCode())
                .maxPlayers(maxPlayers)
                .entryFee(entryFee.setScale(2, RoundingMode.HALF_UP))
                .totalPool(totalPool)
                .commissionRate(rate)
                .commissionAmount(commissionAmount)
                .winUpTo(winUpTo)
                .secondPrizePercent(room.getSecondPrizePercent() != null ? room.getSecondPrizePercent() : 0)
                .enabled(room.isEnabled())
                .createdAt(room.getCreatedAt())
                .build();
    }

    private AdminMatchSummaryDto toMatchSummary(
            GameMatch match,
            Map<UUID, List<MatchPlayer>> playersByMatch,
            Map<UUID, Player> playerMap,
            Map<UUID, GameRoom> roomMap
    ) {
        List<MatchPlayer> mps = playersByMatch.getOrDefault(match.getId(), List.of());
        int humans = 0;
        int bots = 0;
        for (MatchPlayer mp : mps) {
            Player p = playerMap.get(mp.getPlayerId());
            if (p != null && p.isBot()) bots++;
            else humans++;
        }
        GameRoom room = match.getRoomId() != null ? roomMap.get(match.getRoomId()) : null;
        Player winner = match.getWinnerId() != null ? playerMap.get(match.getWinnerId()) : null;
        BigDecimal entryFee = match.getEntryFee() != null ? match.getEntryFee() : BigDecimal.ZERO;
        int maxPlayers = match.getMaxPlayers() != null ? match.getMaxPlayers() : Math.max(2, mps.size());

        return AdminMatchSummaryDto.builder()
                .id(match.getId())
                .roundId(formatRoundId(match.getId()))
                .roomName(room != null ? room.getName() : "Classic")
                .status(match.getStatus())
                .entryFee(entryFee.setScale(2, RoundingMode.HALF_UP))
                .maxPlayers(maxPlayers)
                .currentPlayersCount(mps.size())
                .humanPlayersCount(humans)
                .botPlayersCount(bots)
                .totalPool(entryFee.multiply(BigDecimal.valueOf(maxPlayers)).setScale(2, RoundingMode.HALF_UP))
                .winnerId(match.getWinnerId())
                .winnerName(winner != null ? winner.getDisplayName() : null)
                .createdAt(match.getCreatedAt())
                .completedAt(match.getCompletedAt())
                .build();
    }

    private AdminPlayerDto toPlayerDto(
            Player p,
            Wallet w,
            Map<UUID, Long> playedMap,
            Map<UUID, Long> winsMap
    ) {
        return AdminPlayerDto.builder()
                .id(p.getId())
                .username(p.getUsername())
                .displayName(p.getDisplayName())
                .email(p.getEmail())
                .guest(p.isGuest())
                .bot(p.isBot())
                .availableBalance(w != null && w.getAvailableBalance() != null ? w.getAvailableBalance() : BigDecimal.ZERO)
                .reservedBalance(w != null && w.getReservedBalance() != null ? w.getReservedBalance() : BigDecimal.ZERO)
                .matchesPlayed(playedMap.getOrDefault(p.getId(), 0L))
                .matchesWon(winsMap.getOrDefault(p.getId(), 0L))
                .createdAt(p.getCreatedAt())
                .build();
    }

    private AdminSettlementDto toSettlementDto(Settlement s, Map<UUID, Player> playerMap) {
        Player winner = s.getWinnerId() != null ? playerMap.get(s.getWinnerId()) : null;
        return AdminSettlementDto.builder()
                .id(s.getId())
                .matchId(s.getMatchId())
                .roundId(s.getMatchId() != null ? formatRoundId(s.getMatchId()) : "-")
                .winnerId(s.getWinnerId())
                .winnerName(winner != null ? winner.getDisplayName() : "Unknown")
                .prizeAmount(s.getPrizeAmount() != null ? s.getPrizeAmount() : BigDecimal.ZERO)
                .commissionAmount(s.getCommissionAmount() != null ? s.getCommissionAmount() : BigDecimal.ZERO)
                .status(s.getStatus())
                .createdAt(s.getCreatedAt())
                .build();
    }

    private String formatRoundId(UUID matchId) {
        String raw = matchId.toString().replace("-", "").toUpperCase(Locale.ROOT);
        return "SL-" + raw.substring(0, Math.min(6, raw.length()));
    }

    private AdminOverviewDto getOverviewFast() {
        long totalPlayers = mongoTemplate.count(new Query(), "players");
        long botPlayers = mongoTemplate.count(Query.query(Criteria.where("is_bot").is(true)), "players");
        long guestPlayers = mongoTemplate.count(Query.query(Criteria.where("is_bot").ne(true).and("is_guest").is(true)), "players");
        long humanPlayers = Math.max(0, totalPlayers - botPlayers - guestPlayers);

        long totalRooms = mongoTemplate.count(new Query(), "game_rooms");
        long activeRooms = mongoTemplate.count(Query.query(Criteria.where("enabled").is(true)), "game_rooms");

        Query completedMatchesQuery = Query.query(Criteria.where("status").is(MatchStatus.COMPLETED.name()));
        completedMatchesQuery.fields().include("_id").include("room_id").include("entry_fee").include("max_players");
        List<Document> completedMatchDocs = mongoTemplate.find(completedMatchesQuery, Document.class, "game_matches");

        long totalMatches = mongoTemplate.count(new Query(), "game_matches");
        long completedMatches = completedMatchDocs.size();
        long activeMatches = mongoTemplate.count(
                Query.query(Criteria.where("status").in(MatchStatus.IN_PROGRESS.name(), MatchStatus.WAITING.name())),
                "game_matches"
        );
        long cancelledMatches = mongoTemplate.count(
                Query.query(Criteria.where("status").is(MatchStatus.CANCELLED.name())),
                "game_matches"
        );

        Query rQuery = new Query();
        rQuery.fields().include("_id").include("name");
        Map<UUID, String> roomNames = new HashMap<>();
        for (Document r : mongoTemplate.find(rQuery, Document.class, "game_rooms")) {
            UUID rid = toUuid(r.get("_id"));
            if (rid != null) roomNames.put(rid, r.getString("name"));
        }

        BigDecimal totalPoolVolume = BigDecimal.ZERO;
        Map<String, long[]> roomCounts = new HashMap<>();
        Map<String, BigDecimal> roomPools = new HashMap<>();
        for (Document doc : completedMatchDocs) {
            BigDecimal fee = toBigDecimal(doc.get("entry_fee"));
            int maxP = doc.getInteger("max_players", 2);
            BigDecimal pool = fee.multiply(BigDecimal.valueOf(maxP));
            totalPoolVolume = totalPoolVolume.add(pool);

            UUID rid = toUuid(doc.get("room_id"));
            String rName = rid != null ? roomNames.getOrDefault(rid, "Classic") : "Classic";
            roomCounts.computeIfAbsent(rName, k -> new long[1])[0]++;
            roomPools.merge(rName, pool, BigDecimal::add);
        }

        List<AdminMatchSummaryDto> recentMatches = getMatchesFast(null, 8);
        long onlineMatches = recentMatches.stream().filter(m -> m.getHumanPlayersCount() > 1).count();
        long botMatches = Math.max(0, recentMatches.size() - onlineMatches);

        BigDecimal rate = effectiveCommissionRate();
        List<AdminOverviewDto.RoomPerformanceDto> roomBreakdown = roomPools.entrySet().stream()
                .sorted((a, b) -> b.getValue().compareTo(a.getValue()))
                .map(e -> {
                    BigDecimal pool = e.getValue().setScale(2, RoundingMode.HALF_UP);
                    BigDecimal comm = pool.multiply(rate).setScale(2, RoundingMode.HALF_UP);
                    return AdminOverviewDto.RoomPerformanceDto.builder()
                            .roomName(e.getKey())
                            .matchesCount(roomCounts.getOrDefault(e.getKey(), new long[]{0})[0])
                            .poolVolume(pool)
                            .commissionEarned(comm)
                            .build();
                })
                .toList();

        Query settlementsQuery = new Query();
        settlementsQuery.fields().include("prize_amount").include("commission_amount");
        List<Document> settlementDocs = mongoTemplate.find(settlementsQuery, Document.class, "settlements");
        BigDecimal totalCommission = BigDecimal.ZERO;
        BigDecimal totalPrizes = BigDecimal.ZERO;
        for (Document s : settlementDocs) {
            totalCommission = totalCommission.add(toBigDecimal(s.get("commission_amount")));
            totalPrizes = totalPrizes.add(toBigDecimal(s.get("prize_amount")));
        }

        Query walletsQuery = new Query();
        walletsQuery.fields().include("available_balance");
        BigDecimal totalWalletBalance = BigDecimal.ZERO;
        for (Document w : mongoTemplate.find(walletsQuery, Document.class, "wallets")) {
            totalWalletBalance = totalWalletBalance.add(toBigDecimal(w.get("available_balance")));
        }

        return AdminOverviewDto.builder()
                .totalPlayers(totalPlayers)
                .humanPlayers(humanPlayers)
                .guestPlayers(guestPlayers)
                .botPlayers(botPlayers)
                .totalRooms(totalRooms)
                .activeRooms(activeRooms)
                .totalMatches(totalMatches)
                .completedMatches(completedMatches)
                .activeMatches(activeMatches)
                .cancelledMatches(cancelledMatches)
                .onlineMatches(onlineMatches)
                .botMatches(botMatches)
                .totalPoolVolume(totalPoolVolume.setScale(2, RoundingMode.HALF_UP))
                .totalCommissionEarned(totalCommission.setScale(2, RoundingMode.HALF_UP))
                .totalPrizesPaid(totalPrizes.setScale(2, RoundingMode.HALF_UP))
                .totalWalletBalance(totalWalletBalance.setScale(2, RoundingMode.HALF_UP))
                .commissionRate(rate)
                .gamotechConfigured(gamotechWalletService.isConfigured())
                .gamotechOperationsUrl(gamotechOperationsUrl)
                .roomBreakdown(roomBreakdown)
                .recentMatches(recentMatches)
                .recentSettlements(getSettlementsFast(8))
                .generatedAt(Instant.now())
                .build();
    }

    private List<AdminMatchSummaryDto> getMatchesFast(MatchStatus status, int limit) {
        int safeLimit = Math.max(1, Math.min(200, limit));
        Query query = status != null ? Query.query(Criteria.where("status").is(status.name())) : new Query();
        query.with(Sort.by(Sort.Direction.DESC, "created_at")).limit(safeLimit);
        query.fields()
                .include("_id").include("room_id").include("status")
                .include("entry_fee").include("max_players").include("winner_id")
                .include("created_at").include("completed_at");

        List<Document> matchDocs = mongoTemplate.find(query, Document.class, "game_matches");
        if (matchDocs.isEmpty()) {
            return List.of();
        }

        List<UUID> matchIds = new ArrayList<>(matchDocs.size());
        Set<UUID> winnerIds = new HashSet<>();
        for (Document m : matchDocs) {
            UUID mid = toUuid(m.get("_id"));
            if (mid != null) matchIds.add(mid);
            UUID wid = toUuid(m.get("winner_id"));
            if (wid != null) winnerIds.add(wid);
        }

        Query mpQuery = Query.query(Criteria.where("match_id").in(matchIds));
        mpQuery.fields().include("match_id").include("player_id");
        List<Document> mpDocs = mongoTemplate.find(mpQuery, Document.class, "match_players");

        Map<UUID, List<UUID>> playerIdsByMatch = new HashMap<>();
        Set<UUID> allPlayerIds = new HashSet<>(winnerIds);
        for (Document mp : mpDocs) {
            UUID mid = toUuid(mp.get("match_id"));
            UUID pid = toUuid(mp.get("player_id"));
            if (mid != null && pid != null) {
                playerIdsByMatch.computeIfAbsent(mid, k -> new ArrayList<>()).add(pid);
                allPlayerIds.add(pid);
            }
        }

        Query pQuery = Query.query(Criteria.where("_id").in(allPlayerIds));
        pQuery.fields().include("_id").include("display_name").include("is_bot");
        Map<UUID, Document> playerDocs = new HashMap<>();
        for (Document p : mongoTemplate.find(pQuery, Document.class, "players")) {
            UUID pid = toUuid(p.get("_id"));
            if (pid != null) playerDocs.put(pid, p);
        }

        Query rQuery = new Query();
        rQuery.fields().include("_id").include("name");
        Map<UUID, String> roomNames = new HashMap<>();
        for (Document r : mongoTemplate.find(rQuery, Document.class, "game_rooms")) {
            UUID rid = toUuid(r.get("_id"));
            if (rid != null) roomNames.put(rid, r.getString("name"));
        }

        List<AdminMatchSummaryDto> result = new ArrayList<>(matchDocs.size());
        for (Document m : matchDocs) {
            UUID mid = toUuid(m.get("_id"));
            List<UUID> pIds = playerIdsByMatch.getOrDefault(mid, List.of());
            int humans = 0;
            int bots = 0;
            for (UUID pid : pIds) {
                Document pDoc = playerDocs.get(pid);
                if (pDoc != null && Boolean.TRUE.equals(pDoc.getBoolean("is_bot"))) bots++;
                else humans++;
            }
            UUID rid = toUuid(m.get("room_id"));
            UUID wid = toUuid(m.get("winner_id"));
            Document wDoc = wid != null ? playerDocs.get(wid) : null;
            BigDecimal fee = toBigDecimal(m.get("entry_fee")).setScale(2, RoundingMode.HALF_UP);
            int maxP = m.getInteger("max_players", Math.max(2, pIds.size()));
            String statusStr = m.getString("status");

            result.add(AdminMatchSummaryDto.builder()
                    .id(mid)
                    .roundId(mid != null ? formatRoundId(mid) : "-")
                    .roomName(rid != null ? roomNames.getOrDefault(rid, "Classic") : "Classic")
                    .status(statusStr != null ? MatchStatus.valueOf(statusStr) : MatchStatus.WAITING)
                    .entryFee(fee)
                    .maxPlayers(maxP)
                    .currentPlayersCount(pIds.size())
                    .humanPlayersCount(humans)
                    .botPlayersCount(bots)
                    .totalPool(fee.multiply(BigDecimal.valueOf(maxP)).setScale(2, RoundingMode.HALF_UP))
                    .winnerId(wid)
                    .winnerName(wDoc != null ? wDoc.getString("display_name") : null)
                    .createdAt(toInstant(m.get("created_at")))
                    .completedAt(toInstant(m.get("completed_at")))
                    .build());
        }
        return result;
    }

    private List<AdminPlayerDto> getPlayersFast(String search, String type) {
        String normalizedType = type != null ? type.trim().toUpperCase(Locale.ROOT) : "ALL";
        String queryText = search != null ? search.trim().toLowerCase(Locale.ROOT) : "";

        Query pQuery = new Query();
        if ("HUMAN".equals(normalizedType)) {
            pQuery.addCriteria(Criteria.where("is_bot").ne(true).and("is_guest").ne(true));
        } else if ("GUEST".equals(normalizedType)) {
            pQuery.addCriteria(Criteria.where("is_bot").ne(true).and("is_guest").is(true));
        } else if ("BOT".equals(normalizedType)) {
            pQuery.addCriteria(Criteria.where("is_bot").is(true));
        }
        pQuery.with(Sort.by(Sort.Direction.DESC, "created_at")).limit(200);
        pQuery.fields().include("_id").include("username").include("display_name").include("email")
                .include("is_guest").include("is_bot").include("created_at");

        List<Document> playerDocs = mongoTemplate.find(pQuery, Document.class, "players");
        List<Document> filtered = playerDocs.stream()
                .filter(p -> {
                    if (queryText.isEmpty()) return true;
                    String u = p.getString("username");
                    String d = p.getString("display_name");
                    String e = p.getString("email");
                    return (u != null && u.toLowerCase(Locale.ROOT).contains(queryText))
                            || (d != null && d.toLowerCase(Locale.ROOT).contains(queryText))
                            || (e != null && e.toLowerCase(Locale.ROOT).contains(queryText));
                })
                .toList();

        if (filtered.isEmpty()) {
            return List.of();
        }

        List<UUID> playerIds = filtered.stream().map(p -> toUuid(p.get("_id"))).filter(Objects::nonNull).toList();

        Query wQuery = Query.query(Criteria.where("player_id").in(playerIds));
        wQuery.fields().include("player_id").include("available_balance").include("reserved_balance");
        Map<UUID, Document> walletDocs = new HashMap<>();
        for (Document w : mongoTemplate.find(wQuery, Document.class, "wallets")) {
            UUID pid = toUuid(w.get("player_id"));
            if (pid != null) walletDocs.put(pid, w);
        }

        Query mpQuery = Query.query(Criteria.where("player_id").in(playerIds));
        mpQuery.fields().include("player_id");
        Map<UUID, Long> playedMap = new HashMap<>();
        for (Document mp : mongoTemplate.find(mpQuery, Document.class, "match_players")) {
            UUID pid = toUuid(mp.get("player_id"));
            if (pid != null) playedMap.merge(pid, 1L, Long::sum);
        }

        Query winQuery = Query.query(Criteria.where("status").is(MatchStatus.COMPLETED.name()).and("winner_id").in(playerIds));
        winQuery.fields().include("winner_id");
        Map<UUID, Long> winsMap = new HashMap<>();
        for (Document m : mongoTemplate.find(winQuery, Document.class, "game_matches")) {
            UUID wid = toUuid(m.get("winner_id"));
            if (wid != null) winsMap.merge(wid, 1L, Long::sum);
        }

        List<AdminPlayerDto> result = new ArrayList<>(filtered.size());
        for (Document p : filtered) {
            UUID pid = toUuid(p.get("_id"));
            Document wDoc = walletDocs.get(pid);
            result.add(AdminPlayerDto.builder()
                    .id(pid)
                    .username(p.getString("username"))
                    .displayName(p.getString("display_name"))
                    .email(p.getString("email"))
                    .guest(Boolean.TRUE.equals(p.getBoolean("is_guest")))
                    .bot(Boolean.TRUE.equals(p.getBoolean("is_bot")))
                    .availableBalance(wDoc != null ? toBigDecimal(wDoc.get("available_balance")) : BigDecimal.ZERO)
                    .reservedBalance(wDoc != null ? toBigDecimal(wDoc.get("reserved_balance")) : BigDecimal.ZERO)
                    .matchesPlayed(playedMap.getOrDefault(pid, 0L))
                    .matchesWon(winsMap.getOrDefault(pid, 0L))
                    .createdAt(toInstant(p.get("created_at")))
                    .build());
        }
        return result;
    }

    private List<AdminSettlementDto> getSettlementsFast(int limit) {
        int safeLimit = Math.max(1, Math.min(200, limit));
        Query sQuery = new Query().with(Sort.by(Sort.Direction.DESC, "created_at")).limit(safeLimit);
        sQuery.fields().include("_id").include("match_id").include("winner_id")
                .include("prize_amount").include("commission_amount").include("status").include("created_at");
        List<Document> docs = mongoTemplate.find(sQuery, Document.class, "settlements");
        if (docs.isEmpty()) {
            return List.of();
        }

        Set<UUID> winnerIds = new HashSet<>();
        for (Document d : docs) {
            UUID wid = toUuid(d.get("winner_id"));
            if (wid != null) winnerIds.add(wid);
        }

        Query pQuery = Query.query(Criteria.where("_id").in(winnerIds));
        pQuery.fields().include("_id").include("display_name");
        Map<UUID, String> winnerNames = new HashMap<>();
        for (Document p : mongoTemplate.find(pQuery, Document.class, "players")) {
            UUID pid = toUuid(p.get("_id"));
            if (pid != null) winnerNames.put(pid, p.getString("display_name"));
        }

        List<AdminSettlementDto> result = new ArrayList<>(docs.size());
        for (Document d : docs) {
            UUID mid = toUuid(d.get("match_id"));
            UUID wid = toUuid(d.get("winner_id"));
            String st = d.getString("status");
            result.add(AdminSettlementDto.builder()
                    .id(toUuid(d.get("_id")))
                    .matchId(mid)
                    .roundId(mid != null ? formatRoundId(mid) : "-")
                    .winnerId(wid)
                    .winnerName(wid != null ? winnerNames.getOrDefault(wid, "Unknown") : "Unknown")
                    .prizeAmount(toBigDecimal(d.get("prize_amount")))
                    .commissionAmount(toBigDecimal(d.get("commission_amount")))
                    .status(st != null ? SettlementStatus.valueOf(st) : SettlementStatus.COMPLETED)
                    .createdAt(toInstant(d.get("created_at")))
                    .build());
        }
        return result;
    }

    private UUID toUuid(Object value) {
        if (value instanceof UUID u) return u;
        if (value instanceof String s && !s.isBlank()) {
            try { return UUID.fromString(s); } catch (IllegalArgumentException ignored) {}
        }
        return null;
    }

    private BigDecimal toBigDecimal(Object value) {
        if (value instanceof BigDecimal bd) return bd;
        if (value instanceof Decimal128 d128) return d128.bigDecimalValue();
        if (value instanceof Number n) return BigDecimal.valueOf(n.doubleValue());
        if (value instanceof String s && !s.isBlank()) {
            try { return new BigDecimal(s); } catch (NumberFormatException ignored) {}
        }
        return BigDecimal.ZERO;
    }

    private Instant toInstant(Object value) {
        if (value instanceof Instant inst) return inst;
        if (value instanceof Date d) return d.toInstant();
        return null;
    }

    private Map<Integer, Integer> defaultSnakes() {
        Map<Integer, Integer> s = new TreeMap<>();
        s.put(40, 17);
        s.put(56, 25);
        s.put(76, 53);
        s.put(91, 11);
        s.put(98, 58);
        return s;
    }

    private Map<Integer, Integer> defaultLadders() {
        Map<Integer, Integer> l = new TreeMap<>();
        l.put(7, 14);
        l.put(21, 80);
        l.put(24, 36);
        l.put(33, 55);
        l.put(58, 77);
        l.put(73, 87);
        return l;
    }
}
