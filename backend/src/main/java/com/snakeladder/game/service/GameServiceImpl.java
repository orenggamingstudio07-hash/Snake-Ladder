package com.snakeladder.game.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.snakeladder.admin.service.PlatformSettingsService;
import com.snakeladder.game.dto.CreateMatchRequest;
import com.snakeladder.game.dto.DiceRollResultDto;
import com.snakeladder.game.dto.GameMatchDto;
import com.snakeladder.game.dto.MatchHistoryItemDto;
import com.snakeladder.game.dto.MatchPlayerDto;
import com.snakeladder.game.dto.MatchmakingResponseDto;
import com.snakeladder.game.dto.SettlementDto;
import com.snakeladder.matchmaking.enums.MatchmakingStatus;
import com.snakeladder.operator.dto.OperatorTransferRequest;
import com.snakeladder.operator.dto.OperatorWalletResponse;
import com.snakeladder.operator.service.GamotechWalletService;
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
import com.snakeladder.room.exception.RoomNotFoundException;
import com.snakeladder.room.repository.GameRoomRepository;
import com.snakeladder.settlement.entity.Settlement;
import com.snakeladder.settlement.enums.SettlementStatus;
import com.snakeladder.settlement.repository.SettlementRepository;
import com.snakeladder.user.entity.Player;
import com.snakeladder.user.repository.PlayerRepository;
import com.snakeladder.wallet.service.WalletService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class GameServiceImpl implements GameService {

    private final GameMatchRepository matchRepository;
    private final MatchPlayerRepository matchPlayerRepository;
    private final BoardDefinitionRepository boardDefinitionRepository;
    private final GameEventRepository gameEventRepository;
    private final GameRoomRepository roomRepository;
    private final PlayerRepository playerRepository;
    private final SettlementRepository settlementRepository;
    private final ObjectMapper objectMapper;
    private final SimpMessagingTemplate messagingTemplate;
    private final GamotechWalletService gamotechWalletService;

    @Value("${app.game.commission-rate:0.05}")
    private BigDecimal commissionRate;

    private static final long DEFAULT_WAIT_MS = 4_000L;
    private static final long STALE_TICKET_MS = 12_000L;
    private static final int MAX_AUTO_ROLLS_PER_PLAYER = 3;

    private final ConcurrentHashMap<UUID, Object> matchLocks = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<UUID, ActiveMatchState> activeMatches = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<UUID, Map<UUID, OperatorContext>> matchOperatorContexts = new ConcurrentHashMap<>();
    private final Object matchmakingLock = new Object();
    private final Map<UUID, MatchmakingTicket> matchmakingTickets = new ConcurrentHashMap<>();
    private final Map<String, List<MatchmakingTicket>> queuedBuckets = new HashMap<>();
    private final ExecutorService persistenceExecutor = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "match-persistence");
        t.setDaemon(true);
        return t;
    });
    private volatile Map<Integer, Integer> cachedSnakes;
    private volatile Map<Integer, Integer> cachedLadders;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private static final class ActiveMatchState {
        final GameMatch match;
        final List<MatchPlayer> players;
        long eventSeq;
        volatile Instant turnStartedAt = Instant.now();
        final Map<UUID, Integer> consecutiveTimeouts = new ConcurrentHashMap<>();
        volatile DiceRollResultDto lastRollResult;
        volatile SettlementDto cachedSettlement;

        ActiveMatchState(GameMatch match, List<MatchPlayer> players, long eventSeq) {
            this.match = match;
            this.players = players;
            this.eventSeq = eventSeq;
        }
    }

    private static final class MatchmakingTicket {
        final UUID ticketId;
        final String bucketKey;
        final GameRoom room;
        final BigDecimal entryFee;
        final int maxPlayers;
        final Player player;
        final TokenColor preferredColor;
        final OperatorContext operatorContext;
        final Instant joinedAt;
        final Instant expiresAt;
        Instant lastPolledAt;
        MatchmakingStatus status;
        GameMatchDto match;
        BigDecimal operatorBalance;
        int realPlayersCount;
        int botsCount;

        MatchmakingTicket(
                UUID ticketId,
                String bucketKey,
                GameRoom room,
                BigDecimal entryFee,
                int maxPlayers,
                Player player,
                TokenColor preferredColor,
                OperatorContext operatorContext,
                Instant joinedAt,
                Instant expiresAt
        ) {
            this.ticketId = ticketId;
            this.bucketKey = bucketKey;
            this.room = room;
            this.entryFee = entryFee;
            this.maxPlayers = maxPlayers;
            this.player = player;
            this.preferredColor = preferredColor;
            this.operatorContext = operatorContext;
            this.joinedAt = joinedAt;
            this.lastPolledAt = joinedAt;
            this.expiresAt = expiresAt;
            this.status = MatchmakingStatus.QUEUED;
        }
    }

    private record OperatorContext(
            String token,
            String partnerCode,
            String gid,
            String gameCode,
            String userId,
            String extsess
    ) {
        boolean isActive() {
            return token != null && !token.isBlank() && partnerCode != null && !partnerCode.isBlank();
        }
    }

    private record HumanParticipant(
            Player player,
            TokenColor preferredColor,
            OperatorContext operatorContext
    ) {}

    private record MatchFinancials(
            BigDecimal entryFee,
            int maxPlayers,
            BigDecimal totalPool,
            BigDecimal commissionAmount,
            BigDecimal prizeAmount
    ) {}

    private static final List<String> BOT_NAMES = List.of(
            "Amit", "Vikram", "Rahul", "Rohan", "Arjun",
            "Karan", "Siddharth", "Aditya", "Nikhil", "Pranav",
            "Varun", "Kabir", "Rishabh", "Dev", "Sagar",
            "Harsh", "Manish", "Omkar", "Sahil", "Yash",
            "Akash", "Ankit", "Deepak", "Gaurav", "Kunal",
            "Mayank", "Nitin", "Pankaj", "Rajesh", "Sumit"
    );

    private static String formatTableId(UUID matchId) {
        String rawId = matchId.toString().replace("-", "").toUpperCase(Locale.ROOT);
        return "SL-" + rawId.substring(0, Math.min(6, rawId.length()));
    }

    private Object getMatchLock(UUID matchId) {
        return matchLocks.computeIfAbsent(matchId, id -> new Object());
    }

    @Autowired(required = false)
    private PlatformSettingsService platformSettingsService;

    @Autowired(required = false)
    private WalletService walletService;

    private BigDecimal effectiveCommissionRate() {
        if (platformSettingsService != null) {
            return platformSettingsService.getCommissionRate();
        }
        return commissionRate != null ? commissionRate : new BigDecimal("0.05");
    }

    private MatchFinancials calculateFinancials(GameMatch match, GameRoom room, int fallbackPlayers) {
        BigDecimal entryFee = match.getEntryFee() != null
                ? match.getEntryFee()
                : (room != null && room.getEntryFee() != null ? room.getEntryFee() : new BigDecimal("50.00"));
        entryFee = entryFee.setScale(2, RoundingMode.HALF_UP);
        int maxPlayers = match.getMaxPlayers() != null
                ? match.getMaxPlayers()
                : (room != null && room.getMaxPlayers() != null ? room.getMaxPlayers() : Math.max(2, fallbackPlayers));
        BigDecimal totalPool = entryFee.multiply(BigDecimal.valueOf(maxPlayers)).setScale(2, RoundingMode.HALF_UP);
        BigDecimal commissionAmount = totalPool.multiply(effectiveCommissionRate()).setScale(2, RoundingMode.HALF_UP);
        BigDecimal prizeAmount = totalPool.subtract(commissionAmount).setScale(2, RoundingMode.HALF_UP);

        if (room != null
                && room.getWinUpTo() != null
                && room.getWinUpTo().compareTo(BigDecimal.ZERO) > 0
                && room.getEntryFee() != null
                && entryFee.compareTo(room.getEntryFee().setScale(2, RoundingMode.HALF_UP)) == 0
                && Integer.valueOf(maxPlayers).equals(room.getMaxPlayers())) {
            prizeAmount = room.getWinUpTo().setScale(2, RoundingMode.HALF_UP);
            commissionAmount = totalPool.subtract(prizeAmount).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
        }
        return new MatchFinancials(entryFee, maxPlayers, totalPool, commissionAmount, prizeAmount);
    }

    private GameRoom resolveRoom(UUID roomId) {
        if (roomId != null) {
            return roomRepository.findById(roomId)
                    .orElseThrow(() -> new RoomNotFoundException("Room not found: " + roomId));
        }
        return roomRepository.findByEnabledTrue().stream()
                .filter(r -> "CLASSIC".equalsIgnoreCase(r.getRoomCode()))
                .findFirst()
                .orElseGet(() -> roomRepository.findByEnabledTrue().stream()
                        .findFirst()
                        .orElseThrow(() -> new RoomNotFoundException("No active game rooms available")));
    }

    private BigDecimal resolveEntryFee(CreateMatchRequest request, GameRoom room) {
        if (request.getRoomId() != null && room.getEntryFee() != null && room.getEntryFee().compareTo(BigDecimal.ZERO) > 0) {
            return room.getEntryFee().setScale(2, RoundingMode.HALF_UP);
        }
        BigDecimal raw = request.getEntryFee() != null ? request.getEntryFee() : room.getEntryFee();
        return raw.setScale(2, RoundingMode.HALF_UP);
    }

    private int resolveMaxPlayers(CreateMatchRequest request, GameRoom room) {
        int count = request.getMaxPlayers() != null
                ? request.getMaxPlayers()
                : (room.getMaxPlayers() != null ? room.getMaxPlayers() : 2);
        return Math.max(2, Math.min(4, count));
    }

    private UUID resolveOperatorPlayerUuid(String partnerCode, String operatorUserId) {
        String normalizedPartner = partnerCode != null && !partnerCode.isBlank()
                ? partnerCode.trim().toUpperCase(Locale.ROOT)
                : "DEFAULT";
        String normalizedUser = operatorUserId.trim();
        return UUID.nameUUIDFromBytes(
                ("gamotech-operator:" + normalizedPartner + ":" + normalizedUser).getBytes(StandardCharsets.UTF_8)
        );
    }

    private Player resolveHumanPlayer(
            UUID principalId,
            UUID requestedPlayerId,
            String playerName,
            OperatorContext operatorCtx
    ) {
        if (principalId != null) {
            return playerRepository.findById(principalId)
                    .orElseThrow(() -> new IllegalArgumentException("Player not found: " + principalId));
        }
        if (operatorCtx != null && operatorCtx.userId() != null && !operatorCtx.userId().isBlank()) {
            UUID operatorUuid = resolveOperatorPlayerUuid(operatorCtx.partnerCode(), operatorCtx.userId());
            Optional<Player> existingOperator = playerRepository.findById(operatorUuid)
                    .filter(p -> !p.isBot());
            if (existingOperator.isPresent()) {
                return existingOperator.get();
            }
            return createGuestPlayer(operatorUuid, playerName);
        }
        if (requestedPlayerId != null) {
            Optional<Player> existing = playerRepository.findById(requestedPlayerId)
                    .filter(p -> !p.isBot());
            if (existing.isPresent()) {
                return existing.get();
            }
            return createGuestPlayer(requestedPlayerId, playerName);
        }
        return createGuestPlayer(null, playerName);
    }

    private OperatorContext extractOperatorContext(CreateMatchRequest request) {
        if (request == null || request.getOperatorToken() == null || request.getOperatorToken().isBlank()
                || request.getPartnerCode() == null || request.getPartnerCode().isBlank()) {
            return null;
        }
        return new OperatorContext(
                request.getOperatorToken().trim(),
                request.getPartnerCode().trim().toUpperCase(),
                request.getGid(),
                request.getGameCode(),
                request.getOperatorUserId(),
                request.getExtsess()
        );
    }

    @Override
    public GameMatchDto createBotMatch(UUID humanPlayerId, CreateMatchRequest request) {
        GameRoom room = resolveRoom(request.getRoomId());
        BigDecimal entryFee = resolveEntryFee(request, room);
        int maxPlayers = resolveMaxPlayers(request, room);
        OperatorContext operatorCtx = extractOperatorContext(request);
        Player humanPlayer = resolveHumanPlayer(humanPlayerId, request.getPlayerId(), request.getPlayerName(), operatorCtx);
        TokenColor humanColor = request.getPreferredColor() != null ? request.getPreferredColor() : TokenColor.RED;

        return buildAndStartMatch(
                room,
                entryFee,
                maxPlayers,
                List.of(new HumanParticipant(humanPlayer, humanColor, operatorCtx)),
                null
        );
    }

    @Override
    public MatchmakingResponseDto joinMatchmaking(UUID humanPlayerId, CreateMatchRequest request) {
        GameRoom room = resolveRoom(request.getRoomId());
        BigDecimal entryFee = resolveEntryFee(request, room);
        int maxPlayers = resolveMaxPlayers(request, room);
        OperatorContext operatorCtx = extractOperatorContext(request);
        Player humanPlayer = resolveHumanPlayer(humanPlayerId, request.getPlayerId(), request.getPlayerName(), operatorCtx);
        TokenColor preferredColor = request.getPreferredColor() != null ? request.getPreferredColor() : TokenColor.RED;

        long waitMillis = request.getWaitSeconds() != null
                ? Math.max(1000L, Math.min(15_000L, request.getWaitSeconds() * 1000L))
                : DEFAULT_WAIT_MS;
        String bucketKey = entryFee.toPlainString() + ":" + maxPlayers;
        Instant now = Instant.now();

        synchronized (matchmakingLock) {
            // Cancel any previous open ticket owned by this player so one player never matches against themselves
            removePlayerExistingTickets(humanPlayer.getId());
            pruneStaleTickets(bucketKey, now, null);

            MatchmakingTicket ticket = new MatchmakingTicket(
                    UUID.randomUUID(),
                    bucketKey,
                    room,
                    entryFee,
                    maxPlayers,
                    humanPlayer,
                    preferredColor,
                    operatorCtx,
                    now,
                    now.plusMillis(waitMillis)
            );
            matchmakingTickets.put(ticket.ticketId, ticket);

            List<MatchmakingTicket> bucket = queuedBuckets.computeIfAbsent(bucketKey, k -> new ArrayList<>());
            bucket.add(ticket);

            if (bucket.size() >= maxPlayers) {
                List<MatchmakingTicket> matchedTickets = new ArrayList<>(bucket.subList(0, maxPlayers));
                bucket.subList(0, maxPlayers).clear();
                launchMatchedGroup(matchedTickets, room, entryFee, maxPlayers);
            } else if (!now.isBefore(bucket.get(0).expiresAt) && bucket.size() >= 2) {
                // An earlier queued real player already waited long enough — start immediately with current real players + bots
                List<MatchmakingTicket> matchedTickets = new ArrayList<>(bucket);
                bucket.clear();
                launchMatchedGroup(matchedTickets, room, entryFee, maxPlayers);
            }

            return toMatchmakingResponse(ticket, now);
        }
    }

    @Override
    public MatchmakingResponseDto getMatchmakingStatus(UUID ticketId) {
        MatchmakingTicket ticket = matchmakingTickets.get(ticketId);
        if (ticket == null) {
            throw new IllegalArgumentException("Matchmaking ticket not found: " + ticketId);
        }

        synchronized (matchmakingLock) {
            Instant now = Instant.now();
            if (ticket.status != MatchmakingStatus.QUEUED) {
                return toMatchmakingResponse(ticket, now);
            }

            ticket.lastPolledAt = now;
            pruneStaleTickets(ticket.bucketKey, now, ticket.ticketId);

            List<MatchmakingTicket> bucket = queuedBuckets.getOrDefault(ticket.bucketKey, List.of());
            if (bucket.size() >= ticket.maxPlayers) {
                List<MatchmakingTicket> matchedTickets = popMatchingBatch(bucket, ticket, ticket.maxPlayers);
                launchMatchedGroup(matchedTickets, ticket.room, ticket.entryFee, ticket.maxPlayers);
            } else if (!now.isBefore(ticket.expiresAt)) {
                List<MatchmakingTicket> matchedTickets = popMatchingBatch(bucket, ticket, ticket.maxPlayers);
                launchMatchedGroup(matchedTickets, ticket.room, ticket.entryFee, ticket.maxPlayers);
            }

            return toMatchmakingResponse(ticket, now);
        }
    }

    @Override
    public MatchmakingResponseDto startMatchmakingWithBots(UUID ticketId) {
        MatchmakingTicket ticket = matchmakingTickets.get(ticketId);
        if (ticket == null) {
            throw new IllegalArgumentException("Matchmaking ticket not found: " + ticketId);
        }

        synchronized (matchmakingLock) {
            Instant now = Instant.now();
            if (ticket.status != MatchmakingStatus.QUEUED) {
                return toMatchmakingResponse(ticket, now);
            }

            pruneStaleTickets(ticket.bucketKey, now, ticket.ticketId);
            List<MatchmakingTicket> bucket = queuedBuckets.getOrDefault(ticket.bucketKey, List.of());
            List<MatchmakingTicket> matchedTickets = popMatchingBatch(bucket, ticket, ticket.maxPlayers);
            launchMatchedGroup(matchedTickets, ticket.room, ticket.entryFee, ticket.maxPlayers);
            return toMatchmakingResponse(ticket, now);
        }
    }

    @Override
    public void cancelMatchmaking(UUID ticketId) {
        MatchmakingTicket ticket = matchmakingTickets.get(ticketId);
        if (ticket == null) {
            return;
        }
        synchronized (matchmakingLock) {
            if (ticket.status == MatchmakingStatus.QUEUED) {
                ticket.status = MatchmakingStatus.CANCELLED;
                List<MatchmakingTicket> bucket = queuedBuckets.get(ticket.bucketKey);
                if (bucket != null) {
                    bucket.remove(ticket);
                }
            }
        }
    }

    private void removePlayerExistingTickets(UUID playerId) {
        for (List<MatchmakingTicket> bucket : queuedBuckets.values()) {
            Iterator<MatchmakingTicket> it = bucket.iterator();
            while (it.hasNext()) {
                MatchmakingTicket existing = it.next();
                if (existing.player.getId().equals(playerId)) {
                    existing.status = MatchmakingStatus.CANCELLED;
                    it.remove();
                }
            }
        }
    }

    private void pruneStaleTickets(String bucketKey, Instant now, UUID protectedTicketId) {
        List<MatchmakingTicket> bucket = queuedBuckets.get(bucketKey);
        if (bucket != null) {
            Iterator<MatchmakingTicket> it = bucket.iterator();
            while (it.hasNext()) {
                MatchmakingTicket candidate = it.next();
                if (candidate.status != MatchmakingStatus.QUEUED) {
                    it.remove();
                } else if (!candidate.ticketId.equals(protectedTicketId)
                        && candidate.lastPolledAt.plusMillis(STALE_TICKET_MS).isBefore(now)) {
                    candidate.status = MatchmakingStatus.EXPIRED;
                    it.remove();
                }
            }
        }
        // Keep map bounded by pruning old completed/cancelled tickets older than 10 minutes
        if (matchmakingTickets.size() > 500) {
            Instant cutoff = now.minusSeconds(600);
            matchmakingTickets.entrySet().removeIf(entry ->
                    entry.getValue().status != MatchmakingStatus.QUEUED
                            && entry.getValue().joinedAt.isBefore(cutoff));
        }
    }

    private List<MatchmakingTicket> popMatchingBatch(
            List<MatchmakingTicket> bucket,
            MatchmakingTicket anchorTicket,
            int maxPlayers
    ) {
        List<MatchmakingTicket> batch = new ArrayList<>();
        if (bucket.remove(anchorTicket)) {
            batch.add(anchorTicket);
        } else if (anchorTicket.status == MatchmakingStatus.QUEUED) {
            batch.add(anchorTicket);
        }
        Iterator<MatchmakingTicket> it = bucket.iterator();
        while (it.hasNext() && batch.size() < maxPlayers) {
            MatchmakingTicket candidate = it.next();
            if (candidate.status == MatchmakingStatus.QUEUED
                    && !candidate.player.getId().equals(anchorTicket.player.getId())) {
                batch.add(candidate);
                it.remove();
            }
        }
        return batch;
    }

    private void launchMatchedGroup(
            List<MatchmakingTicket> tickets,
            GameRoom room,
            BigDecimal entryFee,
            int maxPlayers
    ) {
        if (tickets.isEmpty()) {
            return;
        }
        List<HumanParticipant> humans = tickets.stream()
                .map(t -> new HumanParticipant(t.player, t.preferredColor, t.operatorContext))
                .toList();

        Map<UUID, BigDecimal> operatorBalances = new HashMap<>();
        GameMatchDto matchDto;
        try {
            matchDto = buildAndStartMatch(room, entryFee, maxPlayers, humans, operatorBalances);
        } catch (RuntimeException ex) {
            for (MatchmakingTicket t : tickets) {
                t.status = MatchmakingStatus.CANCELLED;
            }
            throw ex;
        }

        int realCount = humans.size();
        int botCount = Math.max(0, maxPlayers - realCount);
        Instant now = Instant.now();

        for (MatchmakingTicket t : tickets) {
            t.status = MatchmakingStatus.MATCHED;
            t.match = matchDto;
            t.operatorBalance = operatorBalances.get(t.player.getId());
            t.realPlayersCount = realCount;
            t.botsCount = botCount;

            MatchmakingResponseDto responseDto = toMatchmakingResponse(t, now);
            try {
                messagingTemplate.convertAndSend("/topic/matchmaking/" + t.ticketId, responseDto);
            } catch (Exception e) {
                log.warn("Failed to broadcast matchmaking update for ticket {}: {}", t.ticketId, e.getMessage());
            }
        }
    }

    private MatchmakingResponseDto toMatchmakingResponse(MatchmakingTicket ticket, Instant now) {
        int queuedCount = ticket.status == MatchmakingStatus.QUEUED
                ? queuedBuckets.getOrDefault(ticket.bucketKey, List.of()).size()
                : ticket.realPlayersCount;
        long remainingMs = ticket.status == MatchmakingStatus.QUEUED
                ? Math.max(0L, ticket.expiresAt.toEpochMilli() - now.toEpochMilli())
                : 0L;

        return MatchmakingResponseDto.builder()
                .ticketId(ticket.ticketId)
                .playerId(ticket.player.getId())
                .status(ticket.status)
                .entryFee(ticket.entryFee)
                .maxPlayers(ticket.maxPlayers)
                .queuedPlayersCount(queuedCount)
                .realPlayersCount(ticket.realPlayersCount)
                .botsCount(ticket.botsCount)
                .remainingWaitMs(remainingMs)
                .operatorBalance(ticket.operatorBalance)
                .match(ticket.match)
                .build();
    }

    private GameMatchDto buildAndStartMatch(
            GameRoom room,
            BigDecimal entryFee,
            int maxPlayers,
            List<HumanParticipant> humans,
            Map<UUID, BigDecimal> outOperatorBalances
    ) {
        if (humans == null || humans.isEmpty()) {
            throw new IllegalArgumentException("At least one human player is required to start a match");
        }

        Player starter = humans.get(0).player();
        UUID matchId = UUID.randomUUID();
        String matchShort = matchId.toString().replace("-", "").substring(0, 8);
        String roundIdStr = formatTableId(matchId);

        // Authorize bet debits via Gamotech Server-to-Server 2052 BEFORE mutating round state
        List<HumanParticipant> debitedHumans = new ArrayList<>();
        Map<UUID, BigDecimal> recordedBalances = outOperatorBalances != null ? outOperatorBalances : new HashMap<>();
        Map<UUID, OperatorContext> sessionMap = new ConcurrentHashMap<>();

        if (gamotechWalletService != null && gamotechWalletService.isConfigured()) {
            for (HumanParticipant human : humans) {
                OperatorContext ctx = human.operatorContext();
                if (ctx != null && ctx.isActive()) {
                    String pShort = human.player().getId().toString().replace("-", "").substring(0, 6);
                    String gidTag = (ctx.gid() != null && !ctx.gid().isBlank()) ? ctx.gid().trim() : "snl";
                    String betTranId = gidTag + "-" + matchShort + "-bet-" + pShort;

                    OperatorWalletResponse debitRes = gamotechWalletService.creditTransfer(
                            OperatorTransferRequest.builder()
                                    .token(ctx.token())
                                    .partnerCode(ctx.partnerCode())
                                    .gid(ctx.gid())
                                    .userId(ctx.userId())
                                    .extsess(ctx.extsess())
                                    .bet(entryFee)
                                    .win(BigDecimal.ZERO)
                                    .gameType("bet")
                                    .ttype(1)
                                    .roundid(roundIdStr)
                                    .tranid(betTranId)
                                    .build()
                    );

                    if (!debitRes.isStatus()) {
                        // Reverse any earlier players already debited in this same match batch
                        for (HumanParticipant prior : debitedHumans) {
                            OperatorContext priorCtx = prior.operatorContext();
                            String priorShort = prior.player().getId().toString().replace("-", "").substring(0, 6);
                            String priorGid = (priorCtx.gid() != null && !priorCtx.gid().isBlank()) ? priorCtx.gid().trim() : "snl";
                            gamotechWalletService.refundBet(
                                    priorCtx.token(),
                                    priorCtx.partnerCode(),
                                    priorCtx.gid(),
                                    priorCtx.userId(),
                                    priorCtx.extsess(),
                                    entryFee,
                                    roundIdStr,
                                    priorGid + "-" + matchShort + "-refund-" + priorShort
                            );
                        }
                        throw new IllegalStateException(
                                debitRes.getMessage() != null && !debitRes.getMessage().isBlank()
                                        ? debitRes.getMessage()
                                        : "Operator wallet declined match entry fee"
                        );
                    }

                    debitedHumans.add(human);
                    sessionMap.put(human.player().getId(), ctx);
                    if (debitRes.getBalance() != null) {
                        recordedBalances.put(human.player().getId(), debitRes.getBalance());
                    }
                }
            }
        }

        if (!sessionMap.isEmpty()) {
            matchOperatorContexts.put(matchId, sessionMap);
        }

        // Reserve entry fee in local MongoDB Wallet for registered non-Gamotech players
        List<UUID> localReservedPlayers = new ArrayList<>();
        if (walletService != null && entryFee.compareTo(BigDecimal.ZERO) > 0) {
            try {
                for (HumanParticipant human : humans) {
                    Player hp = human.player();
                    boolean handledByOperator = sessionMap.containsKey(hp.getId());
                    if (!handledByOperator && !hp.isBot() && !hp.isGuest()) {
                        walletService.reserveEntryFee(hp.getId(), matchId, entryFee);
                        localReservedPlayers.add(hp.getId());
                    }
                }
            } catch (RuntimeException ex) {
                for (UUID pid : localReservedPlayers) {
                    walletService.refundEntryFee(pid, matchId, entryFee);
                }
                for (HumanParticipant prior : debitedHumans) {
                    OperatorContext priorCtx = prior.operatorContext();
                    String priorShort = prior.player().getId().toString().replace("-", "").substring(0, 6);
                    String priorGid = (priorCtx.gid() != null && !priorCtx.gid().isBlank()) ? priorCtx.gid().trim() : "snl";
                    gamotechWalletService.refundBet(
                            priorCtx.token(),
                            priorCtx.partnerCode(),
                            priorCtx.gid(),
                            priorCtx.userId(),
                            priorCtx.extsess(),
                            entryFee,
                            roundIdStr,
                            priorGid + "-" + matchShort + "-refund-" + priorShort
                    );
                }
                matchOperatorContexts.remove(matchId);
                throw ex;
            }
        }

        // Entry fee and winning amount are tracked on the match and settlement;
        // the external host platform manages user wallet debits and credits.
        GameMatch match = GameMatch.builder()
                .id(matchId)
                .room(room)
                .roomId(room.getId())
                .entryFee(entryFee)
                .maxPlayers(maxPlayers)
                .status(MatchStatus.IN_PROGRESS)
                .boardVersion(1)
                .currentTurnPlayer(starter)
                .currentTurnPlayerId(starter.getId())
                .startedAt(Instant.now())
                .build();
        match = matchRepository.save(match);

        List<TokenColor> availableColors = new ArrayList<>(Arrays.asList(TokenColor.values()));
        List<MatchPlayer> allMatchPlayers = new ArrayList<>();
        int turnOrder = 1;

        for (HumanParticipant human : humans) {
            TokenColor requested = human.preferredColor() != null ? human.preferredColor() : TokenColor.RED;
            TokenColor assignedColor = availableColors.remove(requested)
                    ? requested
                    : availableColors.remove(0);

            allMatchPlayers.add(MatchPlayer.builder()
                    .match(match)
                    .matchId(match.getId())
                    .player(human.player())
                    .playerId(human.player().getId())
                    .tokenColor(assignedColor)
                    .position(0)
                    .turnOrder(turnOrder++)
                    .build());
        }

        int botsNeeded = Math.max(0, maxPlayers - humans.size());
        if (botsNeeded > 0) {
            List<String> shuffledBots = new ArrayList<>(BOT_NAMES);
            Collections.shuffle(shuffledBots, SECURE_RANDOM);
            List<Player> botPlayersToSave = new ArrayList<>();
            List<TokenColor> botColors = new ArrayList<>();
            for (int i = 0; i < botsNeeded; i++) {
                String botBaseName = shuffledBots.get(i % shuffledBots.size());
                String botUsername = "player_" + botBaseName.toLowerCase() + "_" + UUID.randomUUID().toString().substring(0, 4);
                String maleAvatarUrl = "https://api.dicebear.com/7.x/avataaars/svg?seed=" + botBaseName
                        + "&top=shortFlat,shortRound,shortWaved,theCaesar,theCaesarAndSidePart,shortCurly&clothing=hoodie,shirtCrewNeck,collarAndSweater&facialHairProbability=60";
                Player botPlayer = Player.builder()
                        .username(botUsername)
                        .email(botUsername + "@player.snakeladder.com")
                        .displayName(botBaseName)
                        .avatarUrl(maleAvatarUrl)
                        .isBot(true)
                        .build();
                botPlayersToSave.add(botPlayer);
                botColors.add(availableColors.remove(0));
            }

            List<Player> savedBots = playerRepository.saveAll(botPlayersToSave);
            for (int i = 0; i < savedBots.size(); i++) {
                allMatchPlayers.add(MatchPlayer.builder()
                        .match(match)
                        .matchId(match.getId())
                        .player(savedBots.get(i))
                        .playerId(savedBots.get(i).getId())
                        .tokenColor(botColors.get(i))
                        .position(0)
                        .turnOrder(turnOrder++)
                        .build());
            }
        }

        allMatchPlayers = matchPlayerRepository.saveAll(allMatchPlayers);

        GameEvent startEvent = GameEvent.builder()
                .match(match)
                .matchId(match.getId())
                .sequenceNumber(1L)
                .player(starter)
                .playerId(starter.getId())
                .eventType(GameEventType.MATCH_START)
                .eventPayload("{\"players\": " + allMatchPlayers.size()
                        + ", \"humans\": " + humans.size()
                        + ", \"bots\": " + botsNeeded
                        + ", \"room\": \"" + room.getName() + "\"}")
                .build();
        gameEventRepository.save(startEvent);

        activeMatches.put(match.getId(), new ActiveMatchState(match, new ArrayList<>(allMatchPlayers), 1L));
        log.info("Started match {} with {} players ({} humans, {} bots, fee={}, pool={})",
                match.getId(), allMatchPlayers.size(), humans.size(), botsNeeded, entryFee,
                entryFee.multiply(BigDecimal.valueOf(maxPlayers)));
        GameMatchDto dto = mapToGameMatchDto(match, allMatchPlayers);
        if (recordedBalances.size() == 1 && humans.size() == 1) {
            dto.setOperatorBalance(recordedBalances.get(starter.getId()));
        }
        return dto;
    }

    private Player createGuestPlayer(UUID preferredId, String requestedName) {
        UUID guestUuid = preferredId != null ? preferredId : UUID.randomUUID();
        String shortId = guestUuid.toString().replace("-", "").substring(0, 8);
        String sanitizedName = (requestedName != null && !requestedName.isBlank())
                ? requestedName.trim().substring(0, Math.min(requestedName.trim().length(), 24))
                : "Player " + shortId.substring(0, 4).toUpperCase();

        return playerRepository.save(Player.builder()
                .id(guestUuid)
                .username("guest_" + shortId)
                .email("guest_" + shortId + "@guest.snakeladder.local")
                .displayName(sanitizedName)
                .isGuest(true)
                .build());
    }

    private ActiveMatchState getOrLoadActiveMatch(UUID matchId) {
        ActiveMatchState state = activeMatches.get(matchId);
        if (state != null) {
            return state;
        }
        GameMatch match = matchRepository.findById(matchId)
                .orElseThrow(() -> new IllegalArgumentException("Match not found: " + matchId));
        List<MatchPlayer> players = matchPlayerRepository.findByMatchId(matchId);
        long seq = gameEventRepository.countByMatchId(matchId);
        ActiveMatchState loaded = new ActiveMatchState(match, new ArrayList<>(players), seq);
        if (match.getStatus() == MatchStatus.IN_PROGRESS) {
            activeMatches.putIfAbsent(matchId, loaded);
        }
        return loaded;
    }

    @Override
    public GameMatchDto getMatch(UUID matchId) {
        ActiveMatchState state = activeMatches.get(matchId);
        if (state != null) {
            synchronized (getMatchLock(matchId)) {
                return mapToGameMatchDto(state.match, state.players);
            }
        }
        GameMatch match = matchRepository.findById(matchId)
                .orElseThrow(() -> new IllegalArgumentException("Match not found: " + matchId));
        List<MatchPlayer> players = matchPlayerRepository.findByMatchId(matchId);
        return mapToGameMatchDto(match, players);
    }

    @Override
    public DiceRollResultDto rollDice(UUID matchId, UUID requestingPlayerId) {
        return rollDice(matchId, requestingPlayerId, false);
    }

    @Override
    public DiceRollResultDto rollDice(UUID matchId, UUID requestingPlayerId, boolean isAutoRoll) {
        synchronized (getMatchLock(matchId)) {
            ActiveMatchState state = getOrLoadActiveMatch(matchId);
            GameMatch match = state.match;

            if (match.getStatus() != MatchStatus.IN_PROGRESS) {
                throw new IllegalStateException("Match is already completed or inactive");
            }

            if (!match.getCurrentTurnPlayerId().equals(requestingPlayerId)) {
                throw new IllegalStateException("It is not your turn!");
            }

            Player currentTurn = match.getCurrentTurnPlayer();
            if (currentTurn != null && currentTurn.isBot()) {
                throw new IllegalStateException("It is not your turn!");
            }

            if (isAutoRoll) {
                int used = state.consecutiveTimeouts.merge(requestingPlayerId, 1, Integer::sum);
                if (used > MAX_AUTO_ROLLS_PER_PLAYER) {
                    log.info("Player {} exceeded {} auto-roll chances in match {}, forfeiting",
                            requestingPlayerId, MAX_AUTO_ROLLS_PER_PLAYER, matchId);
                    return forfeitTimedOutPlayer(state, requestingPlayerId);
                }
            }
            return executeTurn(state, requestingPlayerId);
        }
    }

    @Scheduled(fixedDelay = 2_000L)
    public void processTurnTimeouts() {
        if (activeMatches.isEmpty()) {
            return;
        }
        Instant now = Instant.now();
        for (ActiveMatchState state : new ArrayList<>(activeMatches.values())) {
            GameMatch match = state.match;
            if (match.getStatus() != MatchStatus.IN_PROGRESS) {
                continue;
            }
            Player currentTurn = match.getCurrentTurnPlayer();
            if (currentTurn == null || currentTurn.isBot()) {
                continue;
            }
            int missedCount = state.consecutiveTimeouts.getOrDefault(currentTurn.getId(), 0);
            long timeoutMs = missedCount >= MAX_AUTO_ROLLS_PER_PLAYER ? 4_000L : 17_000L;
            if (Duration.between(state.turnStartedAt, now).toMillis() < timeoutMs) {
                continue;
            }

            synchronized (getMatchLock(match.getId())) {
                if (match.getStatus() != MatchStatus.IN_PROGRESS) {
                    continue;
                }
                Player lockedTurn = match.getCurrentTurnPlayer();
                if (lockedTurn == null || lockedTurn.isBot() || !lockedTurn.getId().equals(currentTurn.getId())) {
                    continue;
                }
                if (Duration.between(state.turnStartedAt, Instant.now()).toMillis() < timeoutMs) {
                    continue;
                }
                int updatedMissed = state.consecutiveTimeouts.merge(lockedTurn.getId(), 1, Integer::sum);
                if (updatedMissed > MAX_AUTO_ROLLS_PER_PLAYER) {
                    log.info("Player {} exceeded {} auto-roll chances on server timeout in match {}, forfeiting",
                            lockedTurn.getId(), MAX_AUTO_ROLLS_PER_PLAYER, match.getId());
                    forfeitTimedOutPlayer(state, lockedTurn.getId());
                } else {
                    log.info("Auto-rolling timed-out turn for player {} in match {} (autoChance={}/{})",
                            lockedTurn.getId(), match.getId(), updatedMissed, MAX_AUTO_ROLLS_PER_PLAYER);
                    executeTurn(state, lockedTurn.getId());
                }
            }
        }
    }

    private DiceRollResultDto forfeitTimedOutPlayer(ActiveMatchState state, UUID timedOutPlayerId) {
        GameMatch match = state.match;
        List<MatchPlayer> players = state.players;
        MatchPlayer timedOutMp = players.stream()
                .filter(p -> p.getPlayerId().equals(timedOutPlayerId))
                .findFirst()
                .orElse(players.get(0));

        MatchPlayer winnerMp = players.stream()
                .filter(p -> !p.getPlayerId().equals(timedOutPlayerId))
                .max(Comparator.comparingInt(MatchPlayer::getPosition)
                        .thenComparing(Comparator.comparingInt(MatchPlayer::getTurnOrder).reversed()))
                .orElse(timedOutMp);

        match.setStatus(MatchStatus.COMPLETED);
        match.setWinner(winnerMp.getPlayer());
        match.setWinnerId(winnerMp.getPlayerId());
        match.setCompletedAt(Instant.now());

        matchRepository.save(match);
        SettlementDto settlementDto = performSettlement(match, winnerMp.getPlayer());
        state.cachedSettlement = settlementDto;
        activeMatches.remove(match.getId());
        matchLocks.remove(match.getId());

        String timedOutName = timedOutMp.getPlayer() != null ? timedOutMp.getPlayer().getDisplayName() : "Player";
        String winnerName = winnerMp.getPlayer() != null ? winnerMp.getPlayer().getDisplayName() : "Winner";
        String message = String.format("%s used all %d auto chances and forfeited. %s wins!",
                timedOutName, MAX_AUTO_ROLLS_PER_PLAYER, winnerName);

        long sequenceNum = ++state.eventSeq;
        GameEvent event = GameEvent.builder()
                .match(match)
                .matchId(match.getId())
                .sequenceNumber(sequenceNum)
                .player(winnerMp.getPlayer())
                .playerId(winnerMp.getPlayerId())
                .eventType(GameEventType.PLAYER_TIMEOUT)
                .eventPayload("{\"forfeitPlayerId\":\"" + timedOutPlayerId + "\",\"winnerId\":\"" + winnerMp.getPlayerId() + "\"}")
                .build();
        gameEventRepository.save(event);

        List<MatchPlayerDto> updatedPlayerDtos = players.stream()
                .sorted(Comparator.comparingInt(MatchPlayer::getTurnOrder))
                .map(this::mapToMatchPlayerDto)
                .collect(Collectors.toList());

        DiceRollResultDto result = DiceRollResultDto.builder()
                .matchId(match.getId())
                .playerId(timedOutMp.getPlayerId())
                .playerName(timedOutName)
                .tokenColor(timedOutMp.getTokenColor())
                .roll(1)
                .fromPosition(timedOutMp.getPosition())
                .toPosition(timedOutMp.getPosition())
                .eventType("WIN")
                .message(message)
                .nextTurnPlayerId(null)
                .nextTurnPlayerName(null)
                .isGameOver(true)
                .winnerId(winnerMp.getPlayerId())
                .winnerName(winnerName)
                .settlement(settlementDto)
                .updatedPlayers(updatedPlayerDtos)
                .build();

        state.lastRollResult = result;
        try {
            messagingTemplate.convertAndSend("/topic/match/" + match.getId(), result);
        } catch (Exception e) {
            log.warn("Failed to broadcast WebSocket forfeit event: {}", e.getMessage());
        }
        return result;
    }

    @Override
    public DiceRollResultDto rollForBot(UUID matchId) {
        synchronized (getMatchLock(matchId)) {
            ActiveMatchState state = getOrLoadActiveMatch(matchId);
            GameMatch match = state.match;

            if (match.getStatus() != MatchStatus.IN_PROGRESS) {
                throw new IllegalStateException("Match is already completed or inactive");
            }

            Player currentTurn = match.getCurrentTurnPlayer();
            if (currentTurn == null || !currentTurn.isBot()) {
                throw new IllegalStateException("Current turn is not a bot turn");
            }

            return executeTurn(state, currentTurn.getId());
        }
    }

    private DiceRollResultDto executeTurn(ActiveMatchState state, UUID currentPlayerId) {
        GameMatch match = state.match;
        List<MatchPlayer> players = state.players;
        MatchPlayer currentMp = players.stream()
                .filter(p -> p.getPlayerId().equals(currentPlayerId))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("Current player not in match"));

        // 1. Fair cryptographically uniform dice roll: 1 to 6
        int roll = SECURE_RANDOM.nextInt(6) + 1;
        int fromPos = currentMp.getPosition();
        int toPos = fromPos;
        String eventType = "NORMAL";
        String message;

        // 2. Fetch Board Definition (snakes and ladders)
        Map<Integer, Integer> snakes = getSnakes();
        Map<Integer, Integer> ladders = getLadders();

        if (fromPos + roll <= 100) {
            int landing = fromPos + roll;
            if (snakes.containsKey(landing)) {
                toPos = snakes.get(landing);
                eventType = "SNAKE";
                message = String.format("%s was bitten by a Snake at %d! Slid down to %d",
                        currentMp.getPlayer().getDisplayName(), landing, toPos);
            } else if (ladders.containsKey(landing)) {
                toPos = ladders.get(landing);
                eventType = "LADDER";
                message = String.format("%s climbed a Ladder at %d! Rose to %d",
                        currentMp.getPlayer().getDisplayName(), landing, toPos);
            } else {
                toPos = landing;
                eventType = "NORMAL";
                message = String.format("%s rolled a %d and moved to %d",
                        currentMp.getPlayer().getDisplayName(), roll, toPos);
            }
        } else {
            // Overshot 100: must wait for exact roll
            toPos = fromPos;
            eventType = "NORMAL";
            message = String.format("%s needed %d to reach 100 but rolled %d. Stayed at %d",
                    currentMp.getPlayer().getDisplayName(), 100 - fromPos, roll, fromPos);
        }

        currentMp.setPosition(toPos);

        boolean isGameOver = (toPos == 100);
        UUID winnerId = null;
        String winnerName = null;
        SettlementDto settlementDto = null;
        UUID nextTurnPlayerId = null;
        String nextTurnPlayerName = null;

        if (isGameOver) {
            match.setStatus(MatchStatus.COMPLETED);
            match.setWinner(currentMp.getPlayer());
            match.setWinnerId(currentMp.getPlayerId());
            match.setCompletedAt(Instant.now());

            winnerId = currentMp.getPlayerId();
            winnerName = currentMp.getPlayer().getDisplayName();
            eventType = "WIN";
            message = String.format("🎉 %s won the game by reaching 100!", winnerName);

            // Persist final state & settlement synchronously when match completes
            matchPlayerRepository.save(currentMp);
            matchRepository.save(match);
            settlementDto = performSettlement(match, currentMp.getPlayer());
            state.cachedSettlement = settlementDto;
            activeMatches.remove(match.getId());
            matchLocks.remove(match.getId());
        } else {
            // Determine next turn player by turnOrder
            int currentOrder = currentMp.getTurnOrder();
            int totalPlayers = players.size();
            int nextOrder = (currentOrder % totalPlayers) + 1;

            MatchPlayer nextMp = players.stream()
                    .filter(p -> p.getTurnOrder() == nextOrder)
                    .findFirst()
                    .orElse(players.get(0));

            match.setCurrentTurnPlayer(nextMp.getPlayer());
            match.setCurrentTurnPlayerId(nextMp.getPlayerId());
            state.turnStartedAt = Instant.now();

            nextTurnPlayerId = nextMp.getPlayerId();
            nextTurnPlayerName = nextMp.getPlayer().getDisplayName();
        }

        // Record GameEvent & persist turn asynchronously for non-final turns so turn response is instant (<5ms)
        long sequenceNum = ++state.eventSeq;
        GameEvent event = GameEvent.builder()
                .match(match)
                .matchId(match.getId())
                .sequenceNumber(sequenceNum)
                .player(currentMp.getPlayer())
                .playerId(currentMp.getPlayerId())
                .eventType(GameEventType.DICE_ROLL)
                .eventPayload(String.format("{\"roll\":%d,\"from\":%d,\"to\":%d,\"event\":\"%s\"}",
                        roll, fromPos, toPos, eventType))
                .build();

        if (isGameOver) {
            gameEventRepository.save(event);
        } else {
            final MatchPlayer playerSnapshot = currentMp;
            final GameMatch matchSnapshot = match;
            CompletableFuture.runAsync(() -> {
                try {
                    matchPlayerRepository.save(playerSnapshot);
                    matchRepository.save(matchSnapshot);
                    gameEventRepository.save(event);
                } catch (Exception e) {
                    log.warn("Async turn persistence warning for match {}: {}", matchSnapshot.getId(), e.getMessage());
                }
            }, persistenceExecutor);
        }

        List<MatchPlayerDto> updatedPlayerDtos = players.stream()
                .sorted(Comparator.comparingInt(MatchPlayer::getTurnOrder))
                .map(this::mapToMatchPlayerDto)
                .collect(Collectors.toList());

        DiceRollResultDto result = DiceRollResultDto.builder()
                .matchId(match.getId())
                .playerId(currentMp.getPlayerId())
                .playerName(currentMp.getPlayer().getDisplayName())
                .tokenColor(currentMp.getTokenColor())
                .roll(roll)
                .fromPosition(fromPos)
                .toPosition(toPos)
                .eventType(eventType)
                .message(message)
                .nextTurnPlayerId(nextTurnPlayerId)
                .nextTurnPlayerName(nextTurnPlayerName)
                .isGameOver(isGameOver)
                .winnerId(winnerId)
                .winnerName(winnerName)
                .settlement(settlementDto)
                .updatedPlayers(updatedPlayerDtos)
                .build();

        state.lastRollResult = result;

        // Broadcast to WebSocket topic
        try {
            messagingTemplate.convertAndSend("/topic/match/" + match.getId(), result);
        } catch (Exception e) {
            log.warn("Failed to broadcast WebSocket turn event: {}", e.getMessage());
        }

        return result;
    }

    private SettlementDto performSettlement(GameMatch match, Player winner) {
        GameRoom room = match.getRoom();
        if (room == null && match.getRoomId() != null) {
            room = roomRepository.findById(match.getRoomId()).orElse(null);
        }

        MatchFinancials financials = calculateFinancials(match, room, 2);
        List<MatchPlayer> matchPlayers = matchPlayerRepository.findByMatchId(match.getId());

        BigDecimal firstPrize = financials.prizeAmount();
        Player runnerUp = null;
        BigDecimal runnerUpPrize = null;

        int secondPct = (room != null && room.getSecondPrizePercent() != null) ? room.getSecondPrizePercent() : 0;
        if (financials.maxPlayers() >= 3 && secondPct > 0 && secondPct <= 50) {
            MatchPlayer runnerUpMp = matchPlayers.stream()
                    .filter(mp -> mp.getPlayerId() != null && !mp.getPlayerId().equals(winner.getId()))
                    .max(Comparator.comparingInt(MatchPlayer::getPosition)
                            .thenComparing(Comparator.comparingInt(MatchPlayer::getTurnOrder).reversed()))
                    .orElse(null);
            if (runnerUpMp != null && runnerUpMp.getPlayer() != null) {
                runnerUp = runnerUpMp.getPlayer();
                runnerUpPrize = financials.prizeAmount()
                        .multiply(BigDecimal.valueOf(secondPct))
                        .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
                firstPrize = financials.prizeAmount().subtract(runnerUpPrize).setScale(2, RoundingMode.HALF_UP);
            }
        }

        Settlement settlement = Settlement.builder()
                .match(match)
                .matchId(match.getId())
                .winner(winner)
                .winnerId(winner.getId())
                .prizeAmount(firstPrize)
                .commissionAmount(financials.commissionAmount())
                .runnerUpId(runnerUp != null ? runnerUp.getId() : null)
                .runnerUpName(runnerUp != null ? runnerUp.getDisplayName() : null)
                .runnerUpPrizeAmount(runnerUpPrize)
                .status(SettlementStatus.COMPLETED)
                .build();
        settlement = settlementRepository.save(settlement);

        BigDecimal operatorWinnerBalance = null;
        boolean settledViaOperator = false;
        boolean runnerUpSettledViaOperator = false;
        Map<UUID, OperatorContext> sessions = matchOperatorContexts.remove(match.getId());
        String matchShort = match.getId().toString().replace("-", "").substring(0, 8);

        if (!winner.isBot() && gamotechWalletService != null && gamotechWalletService.isConfigured()) {
            OperatorContext winnerCtx = sessions != null ? sessions.get(winner.getId()) : null;
            if (winnerCtx != null && winnerCtx.isActive()) {
                settledViaOperator = true;
                String winnerShort = winner.getId().toString().replace("-", "").substring(0, 6);
                String gidTag = (winnerCtx.gid() != null && !winnerCtx.gid().isBlank()) ? winnerCtx.gid().trim() : "snl";
                OperatorWalletResponse winRes = gamotechWalletService.creditTransfer(
                        OperatorTransferRequest.builder()
                                .token(winnerCtx.token())
                                .partnerCode(winnerCtx.partnerCode())
                                .gid(winnerCtx.gid())
                                .userId(winnerCtx.userId())
                                .extsess(winnerCtx.extsess())
                                .bet(BigDecimal.ZERO)
                                .win(firstPrize)
                                .gameType("win")
                                .ttype(1)
                                .roundid(formatTableId(match.getId()))
                                .tranid(gidTag + "-" + matchShort + "-win-" + winnerShort)
                                .build()
                );
                if (winRes.isStatus() && winRes.getBalance() != null) {
                    operatorWinnerBalance = winRes.getBalance();
                } else if (!winRes.isStatus()) {
                    log.error("Gamotech 2052 win settlement failed for match {} winner {}: {}",
                            match.getId(), winner.getId(), winRes.getMessage());
                }
            }
        }

        if (runnerUp != null && runnerUpPrize != null && runnerUpPrize.compareTo(BigDecimal.ZERO) > 0
                && !runnerUp.isBot() && gamotechWalletService != null && gamotechWalletService.isConfigured()) {
            OperatorContext runnerCtx = sessions != null ? sessions.get(runnerUp.getId()) : null;
            if (runnerCtx != null && runnerCtx.isActive()) {
                runnerUpSettledViaOperator = true;
                String runnerShort = runnerUp.getId().toString().replace("-", "").substring(0, 6);
                String gidTag = (runnerCtx.gid() != null && !runnerCtx.gid().isBlank()) ? runnerCtx.gid().trim() : "snl";
                OperatorWalletResponse runnerRes = gamotechWalletService.creditTransfer(
                        OperatorTransferRequest.builder()
                                .token(runnerCtx.token())
                                .partnerCode(runnerCtx.partnerCode())
                                .gid(runnerCtx.gid())
                                .userId(runnerCtx.userId())
                                .extsess(runnerCtx.extsess())
                                .bet(BigDecimal.ZERO)
                                .win(runnerUpPrize)
                                .gameType("win")
                                .ttype(1)
                                .roundid(formatTableId(match.getId()))
                                .tranid(gidTag + "-" + matchShort + "-win2-" + runnerShort)
                                .build()
                );
                if (!runnerRes.isStatus()) {
                    log.error("Gamotech 2052 runner-up settlement failed for match {} runnerUp {}: {}",
                            match.getId(), runnerUp.getId(), runnerRes.getMessage());
                }
            }
        }

        if (walletService != null) {
            for (MatchPlayer mp : matchPlayers) {
                if (mp.getPlayerId() != null) {
                    walletService.releaseReservation(mp.getPlayerId(), match.getId());
                }
            }
            if (!settledViaOperator && !winner.isBot() && !winner.isGuest()) {
                walletService.creditWinnings(winner.getId(), match.getId(), firstPrize);
            }
            if (runnerUp != null && runnerUpPrize != null && runnerUpPrize.compareTo(BigDecimal.ZERO) > 0
                    && !runnerUpSettledViaOperator && !runnerUp.isBot() && !runnerUp.isGuest()) {
                walletService.creditWinnings(runnerUp.getId(), match.getId(), runnerUpPrize);
            }
        }

        return SettlementDto.builder()
                .id(settlement.getId())
                .matchId(match.getId())
                .winnerId(winner.getId())
                .winnerName(winner.getDisplayName())
                .winnerIsBot(winner.isBot())
                .entryFee(financials.entryFee())
                .totalPool(financials.totalPool())
                .commissionAmount(financials.commissionAmount())
                .prizeAmount(firstPrize)
                .runnerUpId(runnerUp != null ? runnerUp.getId() : null)
                .runnerUpName(runnerUp != null ? runnerUp.getDisplayName() : null)
                .runnerUpPrizeAmount(runnerUpPrize)
                .operatorBalance(operatorWinnerBalance)
                .status(settlement.getStatus())
                .build();
    }

    private GameMatchDto mapToGameMatchDto(GameMatch match, List<MatchPlayer> players) {
        GameRoom room = match.getRoom();
        if (room == null && match.getRoomId() != null) {
            room = roomRepository.findById(match.getRoomId()).orElse(null);
        }

        MatchFinancials financials = calculateFinancials(match, room, players.size());
        ActiveMatchState activeState = activeMatches.get(match.getId());

        SettlementDto settlementDto = null;
        if (activeState != null && activeState.cachedSettlement != null) {
            settlementDto = activeState.cachedSettlement;
        } else if (match.getStatus() == MatchStatus.COMPLETED) {
            settlementDto = settlementRepository.findByMatchId(match.getId())
                    .map(s -> {
                        boolean winnerIsBot = s.getWinner() != null
                                ? s.getWinner().isBot()
                                : players.stream()
                                        .filter(p -> p.getPlayerId().equals(s.getWinnerId()))
                                        .findFirst()
                                        .map(p -> p.getPlayer() != null && p.getPlayer().isBot())
                                        .orElse(false);
                        return SettlementDto.builder()
                                .id(s.getId())
                                .matchId(match.getId())
                                .winnerId(s.getWinnerId())
                                .winnerName(s.getWinner() != null ? s.getWinner().getDisplayName() : "Winner")
                                .winnerIsBot(winnerIsBot)
                                .entryFee(financials.entryFee())
                                .totalPool(financials.totalPool())
                                .commissionAmount(s.getCommissionAmount())
                                .prizeAmount(s.getPrizeAmount())
                                .runnerUpId(s.getRunnerUpId())
                                .runnerUpName(s.getRunnerUpName())
                                .runnerUpPrizeAmount(s.getRunnerUpPrizeAmount())
                                .status(s.getStatus())
                                .build();
                    })
                    .orElse(null);
        }

        List<MatchPlayerDto> playerDtos = players.stream()
                .sorted(Comparator.comparingInt(MatchPlayer::getTurnOrder))
                .map(this::mapToMatchPlayerDto)
                .collect(Collectors.toList());

        String currentTurnName = null;
        if (match.getCurrentTurnPlayer() != null) {
            currentTurnName = match.getCurrentTurnPlayer().getDisplayName();
        } else if (match.getCurrentTurnPlayerId() != null) {
            currentTurnName = players.stream()
                    .filter(p -> p.getPlayerId().equals(match.getCurrentTurnPlayerId()))
                    .map(p -> p.getPlayer().getDisplayName())
                    .findFirst()
                    .orElse(null);
        }

        String winnerName = null;
        if (match.getWinner() != null) {
            winnerName = match.getWinner().getDisplayName();
        }

        long resolvedDiceRollCount = activeState != null
                ? Math.max(0L, activeState.eventSeq - 1L)
                : (match.getStatus() == MatchStatus.IN_PROGRESS
                        ? Math.max(0L, gameEventRepository.countByMatchId(match.getId()) - 1L)
                        : 0L);

        return GameMatchDto.builder()
                .id(match.getId())
                .roomId(room != null ? room.getId() : null)
                .roomName(room != null ? room.getName() : "Classic")
                .entryFee(financials.entryFee())
                .totalPool(financials.totalPool())
                .winUpTo(financials.prizeAmount())
                .maxPlayers(financials.maxPlayers())
                .status(match.getStatus())
                .currentTurnPlayerId(match.getCurrentTurnPlayerId())
                .currentTurnPlayerName(currentTurnName)
                .winnerId(match.getWinnerId())
                .winnerName(winnerName)
                .boardVersion(match.getBoardVersion())
                .snakes(getSnakes())
                .ladders(getLadders())
                .players(playerDtos)
                .startedAt(match.getStartedAt())
                .completedAt(match.getCompletedAt())
                .settlement(settlementDto)
                .lastRollResult(activeState != null ? activeState.lastRollResult : null)
                .diceRollCount(resolvedDiceRollCount)
                .autoRollsUsed(activeState != null ? new HashMap<>(activeState.consecutiveTimeouts) : Collections.emptyMap())
                .build();
    }

    private MatchPlayerDto mapToMatchPlayerDto(MatchPlayer mp) {
        Player player = mp.getPlayer();
        return MatchPlayerDto.builder()
                .id(mp.getId())
                .playerId(mp.getPlayerId())
                .username(player != null ? player.getUsername() : "Player")
                .displayName(player != null && player.getDisplayName() != null ? player.getDisplayName() : (player != null ? player.getUsername() : "Player"))
                .avatarUrl(player != null ? player.getAvatarUrl() : null)
                .isBot(player != null && player.isBot())
                .tokenColor(mp.getTokenColor())
                .position(mp.getPosition())
                .turnOrder(mp.getTurnOrder())
                .build();
    }

    private Map<Integer, Integer> getSnakes() {
        if (cachedSnakes != null) {
            return cachedSnakes;
        }
        Map<Integer, Integer> loaded = boardDefinitionRepository.findByVersion(1)
                .map(b -> {
                    try {
                        return objectMapper.readValue(b.getSnakesJson(), new TypeReference<Map<Integer, Integer>>() {});
                    } catch (Exception e) {
                        return getDefaultSnakes();
                    }
                })
                .orElseGet(this::getDefaultSnakes);
        cachedSnakes = Collections.unmodifiableMap(loaded);
        return cachedSnakes;
    }

    private Map<Integer, Integer> getLadders() {
        if (cachedLadders != null) {
            return cachedLadders;
        }
        Map<Integer, Integer> loaded = boardDefinitionRepository.findByVersion(1)
                .map(b -> {
                    try {
                        return objectMapper.readValue(b.getLaddersJson(), new TypeReference<Map<Integer, Integer>>() {});
                    } catch (Exception e) {
                        return getDefaultLadders();
                    }
                })
                .orElseGet(this::getDefaultLadders);
        cachedLadders = Collections.unmodifiableMap(loaded);
        return cachedLadders;
    }

    @Override
    public List<MatchHistoryItemDto> getPlayerMatchHistory(
            UUID principalId,
            UUID requestedPlayerId,
            String partnerCode,
            String operatorUserId
    ) {
        UUID resolvedPlayerId = null;
        if (principalId != null) {
            resolvedPlayerId = principalId;
        } else if (operatorUserId != null && !operatorUserId.isBlank()) {
            resolvedPlayerId = resolveOperatorPlayerUuid(partnerCode, operatorUserId);
        } else if (requestedPlayerId != null) {
            resolvedPlayerId = requestedPlayerId;
        }

        if (resolvedPlayerId == null) {
            return List.of();
        }

        List<MatchPlayer> participations = matchPlayerRepository.findTop50ByPlayerIdOrderByCreatedAtDesc(resolvedPlayerId);
        if (participations.isEmpty()) {
            return List.of();
        }

        List<UUID> candidateMatchIds = participations.stream()
                .map(MatchPlayer::getMatchId)
                .filter(Objects::nonNull)
                .distinct()
                .limit(50)
                .toList();

        List<GameMatch> completedMatches = new ArrayList<>();
        for (GameMatch match : matchRepository.findAllById(candidateMatchIds)) {
            if (match.getStatus() == MatchStatus.COMPLETED) {
                completedMatches.add(match);
            }
        }
        if (completedMatches.isEmpty()) {
            return List.of();
        }

        completedMatches.sort((a, b) -> {
            Instant timeA = a.getCompletedAt() != null ? a.getCompletedAt() : a.getCreatedAt();
            Instant timeB = b.getCompletedAt() != null ? b.getCompletedAt() : b.getCreatedAt();
            if (timeA == null && timeB == null) return 0;
            if (timeA == null) return 1;
            if (timeB == null) return -1;
            return timeB.compareTo(timeA);
        });

        List<UUID> completedIds = completedMatches.stream().map(GameMatch::getId).toList();
        Map<UUID, Settlement> settlementsByMatchId = new HashMap<>();
        for (Settlement s : settlementRepository.findByMatchIdIn(completedIds)) {
            if (s.getMatchId() != null) {
                settlementsByMatchId.put(s.getMatchId(), s);
            }
        }

        List<MatchPlayer> allMatchPlayers = matchPlayerRepository.findByMatchIdIn(completedIds);
        Map<UUID, List<MatchPlayer>> playersByMatchId = new HashMap<>();
        Set<UUID> playerIds = new HashSet<>();
        for (MatchPlayer mp : allMatchPlayers) {
            if (mp.getMatchId() != null) {
                playersByMatchId.computeIfAbsent(mp.getMatchId(), k -> new ArrayList<>()).add(mp);
            }
            if (mp.getPlayerId() != null) {
                playerIds.add(mp.getPlayerId());
            }
        }

        Map<UUID, Player> playersById = new HashMap<>();
        for (Player p : playerRepository.findAllById(playerIds)) {
            playersById.put(p.getId(), p);
        }

        Set<UUID> roomIds = new HashSet<>();
        for (GameMatch m : completedMatches) {
            if (m.getRoomId() != null) {
                roomIds.add(m.getRoomId());
            }
        }
        Map<UUID, GameRoom> roomsById = new HashMap<>();
        for (GameRoom r : roomRepository.findAllById(roomIds)) {
            roomsById.put(r.getId(), r);
        }

        List<MatchHistoryItemDto> history = new ArrayList<>(completedMatches.size());
        for (GameMatch match : completedMatches) {
            List<MatchPlayer> matchPlayers = playersByMatchId.getOrDefault(match.getId(), List.of());
            int playersCount = match.getMaxPlayers() != null
                    ? match.getMaxPlayers()
                    : Math.max(2, matchPlayers.size());
            long humanCount = matchPlayers.stream()
                    .map(mp -> playersById.get(mp.getPlayerId()))
                    .filter(p -> p != null && !p.isBot())
                    .count();
            String mode = humanCount > 1 ? "Online" : "Bot";

            GameRoom room = match.getRoomId() != null ? roomsById.get(match.getRoomId()) : null;
            BigDecimal bet = match.getEntryFee() != null
                    ? match.getEntryFee().setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            Settlement settlement = settlementsByMatchId.get(match.getId());
            BigDecimal prizeAmount = (settlement != null && settlement.getPrizeAmount() != null)
                    ? settlement.getPrizeAmount().setScale(2, RoundingMode.HALF_UP)
                    : calculateFinancials(match, room, playersCount).prizeAmount();

            boolean isWinner = resolvedPlayerId.equals(match.getWinnerId());
            boolean isPaidRunnerUp = !isWinner
                    && settlement != null
                    && resolvedPlayerId.equals(settlement.getRunnerUpId())
                    && settlement.getRunnerUpPrizeAmount() != null
                    && settlement.getRunnerUpPrizeAmount().compareTo(BigDecimal.ZERO) > 0;
            BigDecimal win = isWinner
                    ? prizeAmount
                    : (isPaidRunnerUp
                            ? settlement.getRunnerUpPrizeAmount().setScale(2, RoundingMode.HALF_UP)
                            : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            boolean hasPositiveWin = isWinner || isPaidRunnerUp;
            BigDecimal profitLoss = hasPositiveWin
                    ? win.subtract(bet).setScale(2, RoundingMode.HALF_UP)
                    : bet.negate().setScale(2, RoundingMode.HALF_UP);

            String roomName = room != null && room.getName() != null ? room.getName() : "Classic";
            String roundId = formatTableId(match.getId());

            history.add(MatchHistoryItemDto.builder()
                    .matchId(match.getId())
                    .roundId(roundId)
                    .roomName(roomName)
                    .playersCount(playersCount)
                    .mode(mode)
                    .completedAt(match.getCompletedAt() != null ? match.getCompletedAt() : match.getCreatedAt())
                    .result(hasPositiveWin ? "won" : "lost")
                    .bet(bet)
                    .win(win)
                    .profitLoss(profitLoss)
                    .build());
        }
        return history;
    }

    @Override
    public void clearBoardCache() {
        this.cachedSnakes = null;
        this.cachedLadders = null;
    }

    @Override
    public void refundCancelledMatch(UUID matchId) {
        activeMatches.remove(matchId);
        GameMatch match = matchRepository.findById(matchId).orElse(null);
        BigDecimal entryFee = match != null && match.getEntryFee() != null
                ? match.getEntryFee().setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        Map<UUID, OperatorContext> sessions = matchOperatorContexts.remove(matchId);
        if (sessions != null && !sessions.isEmpty() && gamotechWalletService != null
                && gamotechWalletService.isConfigured() && entryFee.compareTo(BigDecimal.ZERO) > 0) {
            String matchShort = matchId.toString().replace("-", "").substring(0, 8);
            for (Map.Entry<UUID, OperatorContext> entry : sessions.entrySet()) {
                OperatorContext ctx = entry.getValue();
                if (ctx != null && ctx.isActive()) {
                    String pShort = entry.getKey().toString().replace("-", "").substring(0, 6);
                    String gidTag = (ctx.gid() != null && !ctx.gid().isBlank()) ? ctx.gid().trim() : "snl";
                    gamotechWalletService.refundBet(
                            ctx.token(),
                            ctx.partnerCode(),
                            ctx.gid(),
                            ctx.userId(),
                            ctx.extsess(),
                            entryFee,
                            formatTableId(matchId),
                            gidTag + "-" + matchShort + "-adminrefund-" + pShort
                    );
                }
            }
        }

        if (walletService != null && entryFee.compareTo(BigDecimal.ZERO) > 0) {
            for (MatchPlayer mp : matchPlayerRepository.findByMatchId(matchId)) {
                UUID pid = mp.getPlayerId();
                if (pid != null && (sessions == null || !sessions.containsKey(pid))) {
                    Player p = playerRepository.findById(pid).orElse(null);
                    if (p != null && !p.isBot() && !p.isGuest()) {
                        walletService.refundEntryFee(pid, matchId, entryFee);
                    }
                }
            }
        }
    }

    private Map<Integer, Integer> getDefaultSnakes() {
        Map<Integer, Integer> s = new HashMap<>();
        s.put(40, 17);
        s.put(56, 25);
        s.put(76, 53);
        s.put(91, 11);
        s.put(98, 58);
        return s;
    }

    private Map<Integer, Integer> getDefaultLadders() {
        Map<Integer, Integer> l = new HashMap<>();
        l.put(7, 14);
        l.put(21, 80);
        l.put(24, 36);
        l.put(33, 55);
        l.put(58, 77);
        l.put(73, 87);
        return l;
    }
}

