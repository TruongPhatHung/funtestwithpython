package com.carogame.backend.service;

import com.carogame.backend.model.Room;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class RoomServiceTest {

    private final RoomService roomService = new RoomService();

    @Test
    void createJoinAndLeaveCleansUpRoom() {
        Room created = roomService.createRoom("Alice", 2, 15, true, 45);
        assertNotNull(created.getRoomId());
        assertEquals("Alice", created.getPlayerX());
        assertTrue(created.isBlockTwoEnds());
        assertEquals(45, created.getTurnTimeSeconds());

        Room joined = roomService.joinRoom(created.getRoomId().toLowerCase(), "Bob");
        assertEquals("Bob", joined.getPlayerO());

        assertThrows(IllegalStateException.class, () ->
                roomService.joinRoom(created.getRoomId(), "Charlie", false));

        Room spectated = roomService.joinRoom(created.getRoomId(), "Charlie", true);
        assertTrue(spectated.getSpectators().contains("Charlie"));

        Room afterLeave = roomService.leaveRoom(created.getRoomId(), "Bob");
        assertNotNull(afterLeave);
        assertTrue(afterLeave.isGameOver());
        assertEquals("CANCELLED", afterLeave.getWinner());
        assertNull(roomService.getRoom(created.getRoomId()));
    }
}
