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

    @Test
    void passwordProtectedRoomAndQuickMatch() {
        Room locked = roomService.createRoom("Host1", 2, 15, false, 60, "secret");
        assertTrue(locked.isHasPassword());

        assertThrows(IllegalArgumentException.class, () ->
                roomService.joinRoom(locked.getRoomId(), "Guest", false, "wrong"));

        // QuickMatch must skip password-protected rooms and create/join an open one
        Room matched1 = roomService.quickMatch("PlayerA");
        assertNotEquals(locked.getRoomId(), matched1.getRoomId());

        Room matched2 = roomService.quickMatch("PlayerB");
        assertEquals(matched1.getRoomId(), matched2.getRoomId());
        assertEquals("PlayerB", matched2.getPlayerO());

        // Correct password joins locked room
        Room joinedLocked = roomService.joinRoom(locked.getRoomId(), "Guest", false, "secret");
        assertEquals("Guest", joinedLocked.getPlayerO());
    }
}
