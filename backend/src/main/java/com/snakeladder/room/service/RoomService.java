package com.snakeladder.room.service;

import com.snakeladder.room.dto.RoomDTO;
import com.snakeladder.room.entity.GameRoom;

import java.util.List;
import java.util.UUID;

public interface RoomService {
    List<RoomDTO> getAllActiveRooms();
    RoomDTO getRoomById(UUID id);
    RoomDTO calculateRoomPrizes(GameRoom room);
    void seedDefaultRoomsIfEmpty();
}

