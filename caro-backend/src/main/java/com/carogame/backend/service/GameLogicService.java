package com.carogame.backend.service;

import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class GameLogicService {

    public int[][] checkWin(String[][] board, int row, int col, String symbol) {
        return checkWin(board, row, col, symbol, false);
    }

    public int[][] checkWin(String[][] board, int row, int col, String symbol, boolean blockTwoEnds) {
        if (board == null || symbol == null || board.length == 0) {
            return null;
        }
        int size = board.length;
        int[][] directions = {{0, 1}, {1, 0}, {1, 1}, {1, -1}};

        for (int[] d : directions) {
            List<int[]> line = new ArrayList<>();
            line.add(new int[]{row, col});

            // Quét tiến
            int fSteps = 1;
            while (true) {
                int r = row + d[0] * fSteps;
                int c = col + d[1] * fSteps;
                if (r < 0 || r >= size || c < 0 || c >= size || !symbol.equals(board[r][c])) {
                    break;
                }
                line.add(new int[]{r, c});
                fSteps++;
            }

            // Quét lùi
            int bSteps = 1;
            while (true) {
                int r = row - d[0] * bSteps;
                int c = col - d[1] * bSteps;
                if (r < 0 || r >= size || c < 0 || c >= size || !symbol.equals(board[r][c])) {
                    break;
                }
                line.add(new int[]{r, c});
                bSteps++;
            }

            if (line.size() >= 5) {
                if (blockTwoEnds && line.size() == 5) {
                    int endR1 = row + d[0] * fSteps;
                    int endC1 = col + d[1] * fSteps;
                    int endR2 = row - d[0] * bSteps;
                    int endC2 = col - d[1] * bSteps;

                    boolean blocked1 = endR1 >= 0 && endR1 < size && endC1 >= 0 && endC1 < size
                            && board[endR1][endC1] != null && !symbol.equals(board[endR1][endC1]);
                    boolean blocked2 = endR2 >= 0 && endR2 < size && endC2 >= 0 && endC2 < size
                            && board[endR2][endC2] != null && !symbol.equals(board[endR2][endC2]);

                    if (blocked1 && blocked2) {
                        continue; // Bị chặn 2 đầu theo luật Caro Việt Nam
                    }
                }
                return line.toArray(new int[0][]);
            }
        }
        return null;
    }

    public boolean isBoardFull(String[][] board) {
        for (String[] row : board) {
            for (String cell : row) {
                if (cell == null || cell.isEmpty()) {
                    return false;
                }
            }
        }
        return true;
    }
}
