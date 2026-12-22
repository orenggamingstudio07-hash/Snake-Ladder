package com.snakeladder.game.controller;

import com.snakeladder.auth.security.UserPrincipal;
import com.snakeladder.game.dto.CreateMatchRequest;
import com.snakeladder.game.dto.DiceRollResultDto;
import com.snakeladder.game.dto.GameMatchDto;
import com.snakeladder.game.dto.MatchHistoryItemDto;
import com.snakeladder.game.dto.MatchmakingResponseDto;
import com.snakeladder.game.service.GameService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/matches")
@RequiredArgsConstructor
public class GameController {

    private final GameService gameService;

    @PostMapping("/bot-match")
    public ResponseEntity<GameMatchDto> createBotMatch(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateMatchRequest request) {
        UUID playerId = principal != null ? principal.getId() : request.getPlayerId();
        GameMatchDto match = gameService.createBotMatch(playerId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(match);
    }

    @PostMapping("/matchmaking/join")
    public ResponseEntity<MatchmakingResponseDto> joinMatchmaking(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateMatchRequest request) {
        UUID playerId = principal != null ? principal.getId() : null;
        MatchmakingResponseDto response = gameService.joinMatchmaking(playerId, request);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/matchmaking/{ticketId}")
    public ResponseEntity<MatchmakingResponseDto> getMatchmakingStatus(@PathVariable UUID ticketId) {
        return ResponseEntity.ok(gameService.getMatchmakingStatus(ticketId));
    }

    @PostMapping("/matchmaking/{ticketId}/fill-bots")
    public ResponseEntity<MatchmakingResponseDto> fillBotsNow(@PathVariable UUID ticketId) {
        return ResponseEntity.ok(gameService.startMatchmakingWithBots(ticketId));
    }

    @DeleteMapping("/matchmaking/{ticketId}")
    public ResponseEntity<Void> cancelMatchmaking(@PathVariable UUID ticketId) {
        gameService.cancelMatchmaking(ticketId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/history")
    public ResponseEntity<List<MatchHistoryItemDto>> getMatchHistory(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) UUID playerId,
            @RequestParam(required = false) String partnerCode,
            @RequestParam(required = false) String operatorUserId) {
        UUID principalId = principal != null ? principal.getId() : null;
        return ResponseEntity.ok(gameService.getPlayerMatchHistory(principalId, playerId, partnerCode, operatorUserId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<GameMatchDto> getMatch(@PathVariable UUID id) {
        GameMatchDto match = gameService.getMatch(id);
        return ResponseEntity.ok(match);
    }

    @PostMapping("/{id}/roll")
    public ResponseEntity<DiceRollResultDto> rollDice(
            @PathVariable UUID id,
            @RequestParam(required = false) UUID playerId,
            @RequestParam(defaultValue = "false") boolean auto,
            @AuthenticationPrincipal UserPrincipal principal) {
        UUID resolvedPlayerId;
        if (principal != null) {
            resolvedPlayerId = principal.getId();
        } else if (playerId != null) {
            resolvedPlayerId = playerId;
        } else {
            GameMatchDto match = gameService.getMatch(id);
            resolvedPlayerId = match.getPlayers().stream()
                    .filter(p -> !p.isBot())
                    .map(p -> p.getPlayerId())
                    .findFirst()
                    .orElse(match.getCurrentTurnPlayerId());
        }
        DiceRollResultDto result = gameService.rollDice(id, resolvedPlayerId, auto);
        return ResponseEntity.ok(result);
    }

    @PostMapping("/{id}/bot-turn")
    public ResponseEntity<DiceRollResultDto> rollForBot(@PathVariable UUID id) {
        DiceRollResultDto result = gameService.rollForBot(id);
        return ResponseEntity.ok(result);
    }
}

