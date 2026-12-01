package com.carogame.backend.service;

import com.carogame.backend.entity.MatchHistory;
import com.carogame.backend.entity.Player;
import com.carogame.backend.model.Room;
import com.carogame.backend.repository.MatchHistoryRepository;
import com.carogame.backend.repository.PlayerRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Stream;

@Service
public class GameHistoryService {

    private static final int ELO_K_FACTOR = 32;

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

        List<String> participants = Stream.of(playerX, playerO, playerY)
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(name -> !name.isEmpty())
                .distinct()
                .toList();

        if (participants.isEmpty()) return;

        Map<String, Player> loadedPlayers = new LinkedHashMap<>();
        for (String name : participants) {
            loadedPlayers.put(name, playerRepo.findById(name).orElseGet(() -> {
                Player p = new Player();
                p.setPlayerName(name);
                p.setElo(1000);
                return p;
            }));
        }

        Map<String, Integer> oldElos = new HashMap<>();
        loadedPlayers.forEach((k, v) -> oldElos.put(k, v.getElo()));

        for (String name : participants) {
            Player player = loadedPlayers.get(name);
            double avgOpponentElo = participants.stream()
                    .filter(other -> !other.equals(name))
                    .mapToInt(oldElos::get)
                    .average()
                    .orElse(oldElos.get(name));

            double actualScore;
            if (isDraw) {
                player.setDraws(player.getDraws() + 1);
                actualScore = 0.5;
            } else if (name.equals(winnerName)) {
                player.setWins(player.getWins() + 1);
                actualScore = 1.0;
            } else {
                player.setLosses(player.getLosses() + 1);
                actualScore = 0.0;
            }

            double expected = 1.0 / (1.0 + Math.pow(10.0, (avgOpponentElo - oldElos.get(name)) / 400.0));
            int delta = (int) Math.round(ELO_K_FACTOR * (actualScore - expected));
            player.setElo(Math.max(100, oldElos.get(name) + delta));
            playerRepo.save(player);
        }
    }
}
