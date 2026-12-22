package com.snakeladder.game.service;

import com.snakeladder.game.dto.CreateMatchRequest;
import com.snakeladder.game.dto.DiceRollResultDto;
import com.snakeladder.game.dto.GameMatchDto;
import com.snakeladder.game.dto.MatchHistoryItemDto;
import com.snakeladder.game.dto.MatchmakingResponseDto;

import java.util.List;
import java.util.UUID;

public interface GameService {
    GameMatchDto createBotMatch(UUID humanPlayerId, CreateMatchRequest request);
    MatchmakingResponseDto joinMatchmaking(UUID humanPlayerId, CreateMatchRequest request);
    MatchmakingResponseDto getMatchmakingStatus(UUID ticketId);
    MatchmakingResponseDto startMatchmakingWithBots(UUID ticketId);
    void cancelMatchmaking(UUID ticketId);
    GameMatchDto getMatch(UUID matchId);
    DiceRollResultDto rollDice(UUID matchId, UUID requestingPlayerId);
    DiceRollResultDto rollDice(UUID matchId, UUID requestingPlayerId, boolean isAutoRoll);
    DiceRollResultDto rollForBot(UUID matchId);
    List<MatchHistoryItemDto> getPlayerMatchHistory(
            UUID principalId,
            UUID requestedPlayerId,
            String partnerCode,
            String operatorUserId
    );
    void clearBoardCache();
    void refundCancelledMatch(UUID matchId);
}

