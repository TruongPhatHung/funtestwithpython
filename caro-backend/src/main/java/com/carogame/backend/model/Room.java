package com.carogame.backend.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

@Data
public class Room {
    private String roomId;
    private String playerX;
    private String playerO;
    private String playerY; // Dành cho chế độ 3 người chơi

    private int maxPlayers;
    private int boardSize;
    private boolean blockTwoEnds;
    private int turnTimeSeconds;

    @JsonIgnore
    private String password;

    private String[][] board;
    private String currentTurn;
    private boolean isGameOver;
    private String winner;
    private int[][] winningLine;

    private int[] lastMove;
    private int moveCount;
    private long startTimeEpochMs;
    private long turnDeadlineEpochMs;

    @JsonIgnore
    private long lastActivityEpochMs;

    private String rematchRequestedBy;
    private String drawRequestedBy;
    private String undoRequestedBy;

    private List<String> spectators = new CopyOnWriteArrayList<>();
    private List<MoveRecord> moveHistory = new ArrayList<>();

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MoveRecord {
        private int row;
        private int col;
        private String symbol;
    }

    public Room(String roomId, int maxPlayers, int boardSize) {
        this(roomId, maxPlayers, boardSize, false, 60, null);
    }

    public Room(String roomId, int maxPlayers, int boardSize, boolean blockTwoEnds, int turnTimeSeconds) {
        this(roomId, maxPlayers, boardSize, blockTwoEnds, turnTimeSeconds, null);
    }

    public Room(String roomId, int maxPlayers, int boardSize, boolean blockTwoEnds, int turnTimeSeconds, String password) {
        this.roomId = roomId;
        this.maxPlayers = maxPlayers;
        this.boardSize = boardSize;
        this.blockTwoEnds = blockTwoEnds;
        this.turnTimeSeconds = turnTimeSeconds > 0 ? turnTimeSeconds : 60;
        this.password = (password != null && !password.isBlank()) ? password.trim() : null;
        this.board = new String[boardSize][boardSize];
        this.currentTurn = "X";
        this.isGameOver = false;
        this.moveCount = 0;
        this.startTimeEpochMs = 0L;
        this.turnDeadlineEpochMs = 0L;
        this.lastActivityEpochMs = System.currentTimeMillis();
    }

    public boolean isHasPassword() {
        return password != null && !password.isBlank();
    }

    public void touch() {
        this.lastActivityEpochMs = System.currentTimeMillis();
    }

    public void resetBoard() {
        this.board = new String[this.boardSize][this.boardSize];
        this.currentTurn = "X";
        this.isGameOver = false;
        this.winner = null;
        this.winningLine = null;
        this.lastMove = null;
        this.moveCount = 0;
        this.startTimeEpochMs = 0L;
        this.turnDeadlineEpochMs = 0L;
        this.rematchRequestedBy = null;
        this.drawRequestedBy = null;
        this.undoRequestedBy = null;
        this.moveHistory.clear();
        touch();
    }
}
