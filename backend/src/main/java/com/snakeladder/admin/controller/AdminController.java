package com.snakeladder.admin.controller;

import com.snakeladder.admin.dto.*;
import com.snakeladder.admin.service.AdminService;
import com.snakeladder.game.enums.MatchStatus;
import com.snakeladder.room.dto.RoomDTO;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    @PostMapping("/auth/login")
    public ResponseEntity<AdminLoginResponse> login(@Valid @RequestBody AdminLoginRequest request) {
        return ResponseEntity.ok(adminService.login(request));
    }

    @GetMapping("/overview")
    public ResponseEntity<AdminOverviewDto> getOverview() {
        return ResponseEntity.ok(adminService.getOverview());
    }

    @GetMapping("/rooms")
    public ResponseEntity<List<RoomDTO>> getAllRooms() {
        return ResponseEntity.ok(adminService.getAllRooms());
    }

    @PostMapping("/rooms")
    public ResponseEntity<RoomDTO> createRoom(@Valid @RequestBody AdminRoomRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createRoom(request));
    }

    @PutMapping("/rooms/{id}")
    public ResponseEntity<RoomDTO> updateRoom(
            @PathVariable UUID id,
            @Valid @RequestBody AdminRoomRequest request) {
        return ResponseEntity.ok(adminService.updateRoom(id, request));
    }

    @PatchMapping("/rooms/{id}/toggle")
    public ResponseEntity<RoomDTO> toggleRoom(@PathVariable UUID id) {
        return ResponseEntity.ok(adminService.toggleRoom(id));
    }

    @DeleteMapping("/rooms/{id}")
    public ResponseEntity<Void> deleteRoom(@PathVariable UUID id) {
        adminService.deleteRoom(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/matches")
    public ResponseEntity<List<AdminMatchSummaryDto>> getMatches(
            @RequestParam(required = false) MatchStatus status,
            @RequestParam(defaultValue = "50") int limit) {
        return ResponseEntity.ok(adminService.getMatches(status, limit));
    }

    @GetMapping("/matches/{id}")
    public ResponseEntity<AdminMatchDetailDto> getMatchDetail(@PathVariable UUID id) {
        return ResponseEntity.ok(adminService.getMatchDetail(id));
    }

    @PostMapping("/matches/{id}/cancel")
    public ResponseEntity<AdminMatchSummaryDto> cancelMatch(@PathVariable UUID id) {
        return ResponseEntity.ok(adminService.cancelMatch(id));
    }

    @GetMapping("/players")
    public ResponseEntity<List<AdminPlayerDto>> getPlayers(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "ALL") String type) {
        return ResponseEntity.ok(adminService.getPlayers(search, type));
    }

    @GetMapping("/players/{id}/detail")
    public ResponseEntity<AdminPlayerDetailDto> getPlayerDetail(@PathVariable UUID id) {
        return ResponseEntity.ok(adminService.getPlayerDetail(id));
    }

    @PostMapping("/players/{id}/wallet/adjust")
    public ResponseEntity<AdminPlayerDto> adjustPlayerWallet(
            @PathVariable UUID id,
            @Valid @RequestBody AdminWalletAdjustRequest request) {
        return ResponseEntity.ok(adminService.adjustPlayerWallet(id, request));
    }

    @GetMapping("/settlements")
    public ResponseEntity<List<AdminSettlementDto>> getSettlements(
            @RequestParam(defaultValue = "100") int limit) {
        return ResponseEntity.ok(adminService.getSettlements(limit));
    }

    @GetMapping("/board")
    public ResponseEntity<AdminBoardConfigDto> getBoardConfig() {
        return ResponseEntity.ok(adminService.getBoardConfig());
    }

    @PutMapping("/board")
    public ResponseEntity<AdminBoardConfigDto> updateBoardConfig(
            @Valid @RequestBody AdminBoardConfigDto request) {
        return ResponseEntity.ok(adminService.updateBoardConfig(request));
    }

    @PutMapping("/pricing/commission")
    public ResponseEntity<List<RoomDTO>> updateCommissionRate(
            @Valid @RequestBody AdminCommissionRequest request) {
        return ResponseEntity.ok(adminService.updateCommissionRate(request));
    }

    @PostMapping("/pricing/sync-all")
    public ResponseEntity<List<RoomDTO>> syncAllRoomPayouts() {
        return ResponseEntity.ok(adminService.syncAllRoomPayouts());
    }
}
