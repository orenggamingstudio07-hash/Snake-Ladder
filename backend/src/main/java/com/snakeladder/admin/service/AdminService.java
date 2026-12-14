package com.snakeladder.admin.service;

import com.snakeladder.admin.dto.*;
import com.snakeladder.game.enums.MatchStatus;
import com.snakeladder.room.dto.RoomDTO;

import java.util.List;
import java.util.UUID;

public interface AdminService {
    AdminLoginResponse login(AdminLoginRequest request);
    AdminOverviewDto getOverview();

    List<RoomDTO> getAllRooms();
    RoomDTO createRoom(AdminRoomRequest request);
    RoomDTO updateRoom(UUID roomId, AdminRoomRequest request);
    RoomDTO toggleRoom(UUID roomId);
    void deleteRoom(UUID roomId);

    List<AdminMatchSummaryDto> getMatches(MatchStatus status, int limit);
    AdminMatchDetailDto getMatchDetail(UUID matchId);
    AdminMatchSummaryDto cancelMatch(UUID matchId);

    List<AdminPlayerDto> getPlayers(String search, String type);
    AdminPlayerDetailDto getPlayerDetail(UUID playerId);
    AdminPlayerDto adjustPlayerWallet(UUID playerId, AdminWalletAdjustRequest request);

    List<AdminSettlementDto> getSettlements(int limit);

    AdminBoardConfigDto getBoardConfig();
    AdminBoardConfigDto updateBoardConfig(AdminBoardConfigDto request);

    List<RoomDTO> updateCommissionRate(AdminCommissionRequest request);
    List<RoomDTO> syncAllRoomPayouts();
}
