package com.carogame.backend.service;

import com.carogame.backend.model.Room;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
public class RoomService {
    private final Map<String, Room> rooms = new ConcurrentHashMap<>();

    public Room createRoom(String playerName, int maxPlayers, int boardSize) {
        return createRoom(playerName, maxPlayers, boardSize, false, 60);
    }

    public Room createRoom(String playerName, int maxPlayers, int boardSize, boolean blockTwoEnds, int turnTimeSeconds) {
        String cleanName = playerName == null ? "" : playerName.trim();
        if (cleanName.isEmpty()) {
            throw new IllegalArgumentException("Tên người chơi không được để trống!");
        }

        int validMaxPlayers = (maxPlayers == 3) ? 3 : 2;
        int validBoardSize = (boardSize == 20 || boardSize == 25) ? boardSize : 15;
        int validTurnTime = Math.max(15, Math.min(180, turnTimeSeconds > 0 ? turnTimeSeconds : 60));

        String roomId = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        Room room = new Room(roomId, validMaxPlayers, validBoardSize, blockTwoEnds, validTurnTime);
        room.setPlayerX(cleanName);

        rooms.put(roomId, room);
        return room;
    }

    public Room joinRoom(String roomId, String playerName) {
        return joinRoom(roomId, playerName, false);
    }

    public Room joinRoom(String roomId, String playerName, boolean asSpectator) {
        if (roomId == null || playerName == null) {
            throw new IllegalArgumentException("Thiếu mã phòng hoặc tên người chơi!");
        }
        String normalizedRoomId = roomId.trim().toUpperCase();
        String cleanName = playerName.trim();

        Room room = rooms.get(normalizedRoomId);
        if (room == null) {
            throw new IllegalArgumentException("Phòng không tồn tại hoặc đã kết thúc!");
        }

        synchronized (room) {
            if (cleanName.equals(room.getPlayerX())
                    || cleanName.equals(room.getPlayerO())
                    || cleanName.equals(room.getPlayerY())) {
                return room;
            }

            if (asSpectator) {
                if (!room.getSpectators().contains(cleanName)) {
                    room.getSpectators().add(cleanName);
                }
                return room;
            }

            if (room.getPlayerX() == null) {
                room.setPlayerX(cleanName);
            } else if (room.getPlayerO() == null) {
                room.setPlayerO(cleanName);
            } else if (room.getMaxPlayers() == 3 && room.getPlayerY() == null) {
                room.setPlayerY(cleanName);
            } else {
                throw new IllegalStateException("Phòng đã đủ người chơi!");
            }
            return room;
        }
    }

    public Room getRoom(String roomId) {
        if (roomId == null) return null;
        return rooms.get(roomId.trim().toUpperCase());
    }

    public List<Map<String, Object>> getPublicRooms() {
        return rooms.values().stream()
                .filter(r -> !r.isGameOver())
                .map(r -> {
                    int activePlayers = countActivePlayers(r);
                    return Map.<String, Object>of(
                            "roomId", r.getRoomId(),
                            "host", r.getPlayerX() != null ? r.getPlayerX() : "Ẩn danh",
                            "activePlayers", activePlayers,
                            "maxPlayers", r.getMaxPlayers(),
                            "boardSize", r.getBoardSize(),
                            "blockTwoEnds", r.isBlockTwoEnds(),
                            "turnTimeSeconds", r.getTurnTimeSeconds(),
                            "spectators", r.getSpectators().size(),
                            "status", activePlayers < r.getMaxPlayers() ? "WAITING" : "PLAYING"
                    );
                })
                .collect(Collectors.toList());
    }

    public Room leaveRoom(String roomId, String playerName) {
        if (roomId == null) return null;
        String normalizedRoomId = roomId.trim().toUpperCase();
        Room room = rooms.get(normalizedRoomId);
        if (room == null || playerName == null) return null;

        synchronized (room) {
            if (room.getSpectators().remove(playerName)) {
                return room;
            }

            boolean wasPlayer = false;
            if (playerName.equals(room.getPlayerX())) {
                room.setPlayerX(null);
                wasPlayer = true;
            } else if (playerName.equals(room.getPlayerO())) {
                room.setPlayerO(null);
                wasPlayer = true;
            } else if (playerName.equals(room.getPlayerY())) {
                room.setPlayerY(null);
                wasPlayer = true;
            }

            if (!wasPlayer) {
                return room;
            }

            int activePlayers = countActivePlayers(room);
            if (activePlayers == 0) {
                rooms.remove(normalizedRoomId);
                return null;
            }

            if (activePlayers < 2) {
                room.setGameOver(true);
                room.setWinner("CANCELLED");
                rooms.remove(normalizedRoomId);
            }

            return room;
        }
    }

    public int countActivePlayers(Room room) {
        int count = 0;
        if (room.getPlayerX() != null) count++;
        if (room.getPlayerO() != null) count++;
        if (room.getMaxPlayers() == 3 && room.getPlayerY() != null) count++;
        return count;
    }
}
