package com.carogame.backend.model;

import lombok.Data;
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

    private String[][] board;
    private String currentTurn;
    private boolean isGameOver;
    private String winner;
    private int[][] winningLine;

    private int[] lastMove;
    private int moveCount;
    private long startTimeEpochMs;

    private String rematchRequestedBy;
    private String drawRequestedBy;

    private List<String> spectators = new CopyOnWriteArrayList<>();

    public Room(String roomId, int maxPlayers, int boardSize) {
        this(roomId, maxPlayers, boardSize, false, 60);
    }

    public Room(String roomId, int maxPlayers, int boardSize, boolean blockTwoEnds, int turnTimeSeconds) {
        this.roomId = roomId;
        this.maxPlayers = maxPlayers;
        this.boardSize = boardSize;
        this.blockTwoEnds = blockTwoEnds;
        this.turnTimeSeconds = turnTimeSeconds > 0 ? turnTimeSeconds : 60;
        this.board = new String[boardSize][boardSize];
        this.currentTurn = "X";
        this.isGameOver = false;
        this.moveCount = 0;
        this.startTimeEpochMs = 0L;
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
        this.rematchRequestedBy = null;
        this.drawRequestedBy = null;
    }
}
