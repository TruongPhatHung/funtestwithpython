package com.carogame.backend.service;

import com.carogame.backend.entity.MatchHistory;
import com.carogame.backend.entity.Player;
import com.carogame.backend.model.Room;
import com.carogame.backend.repository.MatchHistoryRepository;
import com.carogame.backend.repository.PlayerRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Objects;
import java.util.stream.Stream;

@Service
public class GameHistoryService {

    @Autowired
    private MatchHistoryRepository matchRepo;

    @Autowired
    private PlayerRepository playerRepo;

    public void saveRoomResult(Room room, String winnerSymbol) {
        long durationSeconds = room.getStartTimeEpochMs() > 0
                ? Math.max(1, (System.currentTimeMillis() - room.getStartTimeEpochMs()) / 1000)
                : 0;
        String mode = room.getMaxPlayers() == 3 ? "3P" : "2P";

        saveGameResult(
                room.getRoomId(),
                room.getPlayerX(),
                room.getPlayerO(),
                room.getPlayerY(),
                winnerSymbol,
                room.getMoveCount(),
                durationSeconds,
                mode
        );
    }

    public void saveGameResult(String roomId, String playerX, String playerO, String winnerSymbol) {
        saveGameResult(roomId, playerX, playerO, null, winnerSymbol, 0, 0, "2P");
    }

    public void saveGameResult(
            String roomId,
            String playerX,
            String playerO,
            String playerY,
            String winnerSymbol,
            int moveCount,
            long durationSeconds,
            String mode
    ) {
        boolean isDraw = "DRAW".equals(winnerSymbol);
        boolean isCancelled = "CANCELLED".equals(winnerSymbol);

        String winnerName = winnerSymbol;
        if (!isDraw && !isCancelled) {
            if ("X".equals(winnerSymbol)) winnerName = playerX;
            else if ("O".equals(winnerSymbol)) winnerName = playerO;
            else if ("Y".equals(winnerSymbol)) winnerName = playerY;
        }

        MatchHistory history = new MatchHistory();
        history.setRoomId(roomId);
        history.setPlayerX(playerX);
        history.setPlayerO(playerO);
        history.setPlayerY(playerY);
        history.setWinner(winnerName);
        history.setMoveCount(moveCount);
        history.setDurationSeconds(durationSeconds);
        history.setMode(mode);
        history.setEndTime(LocalDateTime.now());
        matchRepo.save(history);

        if (isCancelled || "AI".equals(mode)) {
            return;
        }

        if (isDraw) {
            String finalWinner = winnerName;
            Stream.of(playerX, playerO, playerY)
                    .filter(Objects::nonNull)
                    .filter(name -> !name.isBlank())
                    .distinct()
                    .forEach(name -> updatePlayerStats(name, false, true, finalWinner));
            return;
        }

        String finalWinnerName = winnerName;
        Stream.of(playerX, playerO, playerY)
                .filter(Objects::nonNull)
                .filter(name -> !name.isBlank())
                .distinct()
                .forEach(name -> updatePlayerStats(name, name.equals(finalWinnerName), false, finalWinnerName));
    }

    private void updatePlayerStats(String playerName, boolean isWinner, boolean isDraw, String winnerName) {
        Player player = playerRepo.findById(playerName).orElseGet(() -> {
            Player p = new Player();
            p.setPlayerName(playerName);
            p.setElo(1000);
            return p;
        });

        if (isDraw) {
            player.setDraws(player.getDraws() + 1);
            player.setElo(player.getElo() + 5);
        } else if (isWinner) {
            player.setWins(player.getWins() + 1);
            player.setElo(player.getElo() + 25);
        } else {
            player.setLosses(player.getLosses() + 1);
            player.setElo(Math.max(100, player.getElo() - 20));
        }

        playerRepo.save(player);
    }
}
