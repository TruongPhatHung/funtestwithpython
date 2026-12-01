package com.carogame.backend.controller;

import com.carogame.backend.entity.MatchHistory;
import com.carogame.backend.entity.Player;
import com.carogame.backend.repository.MatchHistoryRepository;
import com.carogame.backend.repository.PlayerRepository;
import com.carogame.backend.service.GameHistoryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/stats")
@CrossOrigin(origins = "*")
public class StatsController {

    @Autowired
    private PlayerRepository playerRepo;

    @Autowired
    private MatchHistoryRepository matchRepo;

    @Autowired
    private GameHistoryService gameHistoryService;

    @GetMapping("/leaderboard")
    public List<Player> getLeaderboard() {
        return playerRepo.findAll(
                PageRequest.of(0, 10, Sort.by(Sort.Order.desc("elo"), Sort.Order.desc("wins")))
        ).getContent();
    }

    @GetMapping("/history")
    public List<MatchHistory> getRecentHistory() {
        return matchRepo.findAll(
                PageRequest.of(0, 15, Sort.by(Sort.Direction.DESC, "endTime"))
        ).getContent();
    }

    @GetMapping("/summary")
    public Map<String, Object> getSummary() {
        List<Player> players = playerRepo.findAll(Sort.by(Sort.Order.desc("elo")));
        long totalMatches = matchRepo.count();
        long totalPlayers = players.size();
        int topElo = players.isEmpty() ? 1000 : players.get(0).getElo();
        String topPlayer = players.isEmpty() ? "-" : players.get(0).getPlayerName();

        int totalWins = players.stream().mapToInt(Player::getWins).sum();
        int totalGames = players.stream().mapToInt(p -> p.getWins() + p.getDraws() + p.getLosses()).sum();
        int avgWinRate = totalGames > 0 ? Math.round((totalWins * 100f) / totalGames) : 0;

        return Map.of(
                "totalMatches", totalMatches,
                "totalPlayers", totalPlayers,
                "topElo", topElo,
                "topPlayer", topPlayer,
                "avgWinRate", avgWinRate
        );
    }

    @PostMapping("/ai-match")
    public ResponseEntity<?> recordAiMatch(@RequestBody Map<String, Object> payload) {
        String playerName = payload.getOrDefault("playerName", "Player").toString();
        String aiLabel = payload.getOrDefault("aiLevel", "AI").toString();
        String winner = payload.getOrDefault("winner", "DRAW").toString();
        int moveCount = ((Number) payload.getOrDefault("moveCount", 0)).intValue();
        long durationSeconds = ((Number) payload.getOrDefault("durationSeconds", 0)).longValue();

        gameHistoryService.saveGameResult(
                "AI-" + aiLabel.toUpperCase(),
                playerName,
                "Bot (" + aiLabel + ")",
                null,
                winner,
                moveCount,
                durationSeconds,
                "AI"
        );
        return ResponseEntity.ok(Map.of("saved", true));
    }
}
