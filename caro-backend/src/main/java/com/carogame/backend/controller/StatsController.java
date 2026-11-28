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
