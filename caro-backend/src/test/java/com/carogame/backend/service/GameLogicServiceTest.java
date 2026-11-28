package com.carogame.backend.service;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class GameLogicServiceTest {

    private final GameLogicService logic = new GameLogicService();

    @Test
    void detectsHorizontalWin() {
        String[][] board = new String[15][15];
        for (int c = 3; c < 8; c++) {
            board[5][c] = "X";
        }
        int[][] line = logic.checkWin(board, 5, 5, "X");
        assertNotNull(line);
        assertEquals(5, line.length);
    }

    @Test
    void detectsSixInARowWithoutOutOfBounds() {
        String[][] board = new String[15][15];
        for (int i = 0; i < 6; i++) {
            board[i][i] = "O";
        }
        int[][] line = logic.checkWin(board, 3, 3, "O");
        assertNotNull(line);
        assertEquals(6, line.length);
    }

    @Test
    void blockTwoEndsPreventsWinWhenBlockedOnBothSides() {
        String[][] board = new String[15][15];
        board[7][2] = "O";
        for (int c = 3; c <= 7; c++) {
            board[7][c] = "X";
        }
        board[7][8] = "O";

        assertNull(logic.checkWin(board, 7, 5, "X", true));
        assertNotNull(logic.checkWin(board, 7, 5, "X", false));
    }

    @Test
    void detectsFullBoardDraw() {
        String[][] board = new String[3][3];
        for (int r = 0; r < 3; r++) {
            for (int c = 0; c < 3; c++) {
                board[r][c] = (r + c) % 2 == 0 ? "X" : "O";
            }
        }
        assertTrue(logic.isBoardFull(board));
        board[1][1] = null;
        assertFalse(logic.isBoardFull(board));
    }
}
