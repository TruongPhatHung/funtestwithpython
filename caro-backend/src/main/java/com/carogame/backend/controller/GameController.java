package com.carogame.backend.controller;

import com.carogame.backend.dto.ChatMessage;
import com.carogame.backend.dto.LeaveMessage;
import com.carogame.backend.dto.MoveMessage;
import com.carogame.backend.dto.PlayerActionMessage;
import com.carogame.backend.model.Room;
import com.carogame.backend.service.GameHistoryService;
import com.carogame.backend.service.GameLogicService;
import com.carogame.backend.service.RoomService;
import com.carogame.backend.service.RoomTimerService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.time.LocalTime;
import java.time.format.DateTimeFormatter;

@Controller
public class GameController {

    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("HH:mm");

    @Autowired
    private RoomService roomService;

    @Autowired
    private GameLogicService gameLogicService;

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @Autowired
    private GameHistoryService gameHistoryService;

    @Autowired
    private RoomTimerService roomTimerService;

    @MessageMapping("/game.register")
    public void registerSession(@Payload LeaveMessage message, SimpMessageHeaderAccessor headerAccessor) {
        if (headerAccessor.getSessionAttributes() != null && message.getRoomId() != null) {
            headerAccessor.getSessionAttributes().put("username", message.getPlayerName());
            headerAccessor.getSessionAttributes().put("roomId", message.getRoomId().trim().toUpperCase());
        }
    }

    @MessageMapping("/game.move")
    public void makeMove(@Payload MoveMessage move, SimpMessageHeaderAccessor headerAccessor) {
        if (move.getRoomId() == null || move.getPlayerName() == null) return;

        if (headerAccessor.getSessionAttributes() != null) {
            headerAccessor.getSessionAttributes().put("username", move.getPlayerName());
            headerAccessor.getSessionAttributes().put("roomId", move.getRoomId().trim().toUpperCase());
        }

        Room room = roomService.getRoom(move.getRoomId());
        if (room == null) return;

        synchronized (room) {
            if (room.isGameOver()) return;

            int currentPlayerCount = roomService.countActivePlayers(room);
            if (currentPlayerCount < room.getMaxPlayers()) {
                messagingTemplate.convertAndSend(
                        "/topic/room/" + room.getRoomId() + "/system",
                        "Chưa đủ " + room.getMaxPlayers() + " người chơi. Ván đấu chưa thể bắt đầu!"
                );
                return;
            }

            String symbol = resolvePlayerSymbol(room, move.getPlayerName());
            if (symbol == null || !symbol.equals(room.getCurrentTurn())) {
                return;
            }

            String[][] board = room.getBoard();
            int r = move.getRow();
            int c = move.getCol();
            if (r < 0 || r >= board.length || c < 0 || c >= board.length) {
                return;
            }

            if (board[r][c] == null) {
                if (room.getMoveCount() == 0) {
                    room.setStartTimeEpochMs(System.currentTimeMillis());
                }

                board[r][c] = symbol;
                room.setLastMove(new int[]{r, c});
                room.setMoveCount(room.getMoveCount() + 1);
                room.getMoveHistory().add(new Room.MoveRecord(r, c, symbol));
                room.setDrawRequestedBy(null);
                room.setUndoRequestedBy(null);
                room.touch();

                int[][] winningLine = gameLogicService.checkWin(board, r, c, symbol, room.isBlockTwoEnds());

                if (winningLine != null) {
                    room.setGameOver(true);
                    room.setWinner(symbol);
                    room.setWinningLine(winningLine);
                    room.setTurnDeadlineEpochMs(0L);
                    roomTimerService.cancelTimer(room.getRoomId());
                    saveResultSafely(room, symbol);
                } else if (gameLogicService.isBoardFull(board)) {
                    room.setGameOver(true);
                    room.setWinner("DRAW");
                    room.setTurnDeadlineEpochMs(0L);
                    roomTimerService.cancelTimer(room.getRoomId());
                    saveResultSafely(room, "DRAW");
                } else {
                    room.setCurrentTurn(nextTurn(room, symbol));
                    roomTimerService.scheduleTurnTimeout(room, () -> executeServerTimeout(room.getRoomId()));
                }

                messagingTemplate.convertAndSend("/topic/room/" + room.getRoomId(), room);
            }
        }
    }

    @MessageMapping("/game.reset")
    public void resetGame(@Payload String roomId) {
        Room room = roomService.getRoom(roomId);
        if (room != null) {
            synchronized (room) {
                roomTimerService.cancelTimer(room.getRoomId());
                room.resetBoard();
                messagingTemplate.convertAndSend("/topic/room/" + room.getRoomId(), room);
            }
        }
    }

    @MessageMapping("/game.rematch.request")
    public void requestRematch(@Payload PlayerActionMessage action) {
        Room room = roomService.getRoom(action.getRoomId());
        if (room == null) return;

        synchronized (room) {
            if (!room.isGameOver() || resolvePlayerSymbol(room, action.getPlayerName()) == null) return;
            room.setRematchRequestedBy(action.getPlayerName());
            room.touch();
            messagingTemplate.convertAndSend("/topic/room/" + room.getRoomId(), room);
            broadcastSystemChat(room.getRoomId(), action.getPlayerName() + " muốn chơi ván mới!");
        }
    }

    @MessageMapping("/game.rematch.accept")
    public void acceptRematch(@Payload PlayerActionMessage action) {
        Room room = roomService.getRoom(action.getRoomId());
        if (room == null) return;

        synchronized (room) {
            if (resolvePlayerSymbol(room, action.getPlayerName()) == null) return;
            roomTimerService.cancelTimer(room.getRoomId());
            room.resetBoard();
            messagingTemplate.convertAndSend("/topic/room/" + room.getRoomId(), room);
            broadcastSystemChat(room.getRoomId(), "Ván đấu mới đã bắt đầu!");
        }
    }

    @MessageMapping("/game.rematch.decline")
    public void declineRematch(@Payload PlayerActionMessage action) {
        Room room = roomService.getRoom(action.getRoomId());
        if (room == null) return;

        synchronized (room) {
            room.setRematchRequestedBy(null);
            room.touch();
            messagingTemplate.convertAndSend("/topic/room/" + room.getRoomId(), room);
            broadcastSystemChat(room.getRoomId(), action.getPlayerName() + " đã từ chối chơi lại.");
        }
    }

    @MessageMapping("/game.draw.request")
    public void requestDraw(@Payload PlayerActionMessage action) {
        Room room = roomService.getRoom(action.getRoomId());
        if (room == null) return;

        synchronized (room) {
            if (room.isGameOver() || resolvePlayerSymbol(room, action.getPlayerName()) == null) return;
            room.setDrawRequestedBy(action.getPlayerName());
            room.touch();
            messagingTemplate.convertAndSend("/topic/room/" + room.getRoomId(), room);
            broadcastSystemChat(room.getRoomId(), action.getPlayerName() + " đã đề nghị hòa.");
        }
    }

    @MessageMapping("/game.draw.accept")
    public void acceptDraw(@Payload PlayerActionMessage action) {
        Room room = roomService.getRoom(action.getRoomId());
        if (room == null) return;

        synchronized (room) {
            if (room.isGameOver() || resolvePlayerSymbol(room, action.getPlayerName()) == null) return;
            room.setGameOver(true);
            room.setWinner("DRAW");
            room.setDrawRequestedBy(null);
            room.setUndoRequestedBy(null);
            room.setTurnDeadlineEpochMs(0L);
            roomTimerService.cancelTimer(room.getRoomId());
            saveResultSafely(room, "DRAW");
            messagingTemplate.convertAndSend("/topic/room/" + room.getRoomId(), room);
            broadcastSystemChat(room.getRoomId(), "Hai bên đồng ý hòa!");
        }
    }

    @MessageMapping("/game.draw.decline")
    public void declineDraw(@Payload PlayerActionMessage action) {
        Room room = roomService.getRoom(action.getRoomId());
        if (room == null) return;

        synchronized (room) {
            room.setDrawRequestedBy(null);
            room.touch();
            messagingTemplate.convertAndSend("/topic/room/" + room.getRoomId(), room);
            broadcastSystemChat(room.getRoomId(), action.getPlayerName() + " đã từ chối cầu hòa.");
        }
    }

    @MessageMapping("/game.undo.request")
    public void requestUndo(@Payload PlayerActionMessage action) {
        Room room = roomService.getRoom(action.getRoomId());
        if (room == null) return;

        synchronized (room) {
            if (room.isGameOver() || room.getMoveHistory().isEmpty()) return;
            if (resolvePlayerSymbol(room, action.getPlayerName()) == null) return;
            room.setUndoRequestedBy(action.getPlayerName());
            room.touch();
            messagingTemplate.convertAndSend("/topic/room/" + room.getRoomId(), room);
            broadcastSystemChat(room.getRoomId(), action.getPlayerName() + " xin đi lại nước vừa đánh.");
        }
    }

    @MessageMapping("/game.undo.accept")
    public void acceptUndo(@Payload PlayerActionMessage action) {
        Room room = roomService.getRoom(action.getRoomId());
        if (room == null) return;

        synchronized (room) {
            if (room.isGameOver() || room.getMoveHistory().isEmpty()) return;
            if (resolvePlayerSymbol(room, action.getPlayerName()) == null) return;

            int lastIdx = room.getMoveHistory().size() - 1;
            Room.MoveRecord last = room.getMoveHistory().remove(lastIdx);
            room.getBoard()[last.getRow()][last.getCol()] = null;
            room.setMoveCount(Math.max(0, room.getMoveCount() - 1));
            room.setCurrentTurn(last.getSymbol());
            room.setUndoRequestedBy(null);

            if (room.getMoveHistory().isEmpty()) {
                room.setLastMove(null);
                room.setTurnDeadlineEpochMs(0L);
                roomTimerService.cancelTimer(room.getRoomId());
            } else {
                Room.MoveRecord prev = room.getMoveHistory().get(room.getMoveHistory().size() - 1);
                room.setLastMove(new int[]{prev.getRow(), prev.getCol()});
                roomTimerService.scheduleTurnTimeout(room, () -> executeServerTimeout(room.getRoomId()));
            }

            room.touch();
            messagingTemplate.convertAndSend("/topic/room/" + room.getRoomId(), room);
            broadcastSystemChat(room.getRoomId(), "Đã hoàn tác nước đi gần nhất.");
        }
    }

    @MessageMapping("/game.undo.decline")
    public void declineUndo(@Payload PlayerActionMessage action) {
        Room room = roomService.getRoom(action.getRoomId());
        if (room == null) return;

        synchronized (room) {
            room.setUndoRequestedBy(null);
            room.touch();
            messagingTemplate.convertAndSend("/topic/room/" + room.getRoomId(), room);
            broadcastSystemChat(room.getRoomId(), action.getPlayerName() + " không đồng ý cho đi lại.");
        }
    }

    @MessageMapping("/game.surrender")
    public void surrender(@Payload PlayerActionMessage action) {
        Room room = roomService.getRoom(action.getRoomId());
        if (room == null) return;

        synchronized (room) {
            if (room.isGameOver()) return;
            String symbol = resolvePlayerSymbol(room, action.getPlayerName());
            if (symbol == null) return;

            String winner = nextTurn(room, symbol);
            room.setGameOver(true);
            room.setWinner(winner);
            room.setDrawRequestedBy(null);
            room.setUndoRequestedBy(null);
            room.setTurnDeadlineEpochMs(0L);
            roomTimerService.cancelTimer(room.getRoomId());
            saveResultSafely(room, winner);
            messagingTemplate.convertAndSend("/topic/room/" + room.getRoomId(), room);
            broadcastSystemChat(room.getRoomId(), action.getPlayerName() + " đã xin thua!");
        }
    }

    @MessageMapping("/game.timeout")
    public void handleTimeout(@Payload String roomId) {
        Room room = roomService.getRoom(roomId);
        if (room == null) return;

        synchronized (room) {
            if (room.isGameOver() || room.getMoveCount() == 0) return;
            if (room.getTurnDeadlineEpochMs() > 0
                    && System.currentTimeMillis() < room.getTurnDeadlineEpochMs() - 1000L) {
                return; // Chống client gửi timeout sớm
            }
            executeServerTimeout(room.getRoomId());
        }
    }

    private void executeServerTimeout(String roomId) {
        Room room = roomService.getRoom(roomId);
        if (room == null) return;

        synchronized (room) {
            if (!room.isGameOver() && room.getMoveCount() > 0) {
                room.setGameOver(true);
                String timedOutSymbol = room.getCurrentTurn();
                String winner = nextTurn(room, timedOutSymbol);
                room.setWinner(winner);
                room.setTurnDeadlineEpochMs(0L);
                roomTimerService.cancelTimer(room.getRoomId());
                saveResultSafely(room, winner);
                messagingTemplate.convertAndSend("/topic/room/" + room.getRoomId(), room);
                broadcastSystemChat(room.getRoomId(), "Hết giờ lượt của quân " + timedOutSymbol + "!");
            }
        }
    }

    @MessageMapping("/game.chat")
    public void handleChat(@Payload ChatMessage chat) {
        if (chat.getRoomId() == null || chat.getContent() == null || chat.getContent().trim().isEmpty()) {
            return;
        }
        String cleanRoomId = chat.getRoomId().trim().toUpperCase();
        ChatMessage outbound = new ChatMessage(
                cleanRoomId,
                chat.getSender(),
                chat.getContent().trim(),
                LocalTime.now().format(TIME_FMT),
                "CHAT"
        );
        messagingTemplate.convertAndSend("/topic/room/" + cleanRoomId + "/chat", outbound);
    }

    @MessageMapping("/game.leave")
    public void handleLeave(@Payload LeaveMessage leave) {
        if (leave.getRoomId() == null) return;
        String cleanRoomId = leave.getRoomId().trim().toUpperCase();
        Room updated = roomService.leaveRoom(cleanRoomId, leave.getPlayerName());
        if (updated != null) {
            messagingTemplate.convertAndSend("/topic/room/" + cleanRoomId, updated);
            broadcastSystemChat(cleanRoomId, leave.getPlayerName() + " đã rời phòng.");
        }
    }

    private void saveResultSafely(Room room, String winnerSymbol) {
        try {
            gameHistoryService.saveRoomResult(room, winnerSymbol);
        } catch (Exception e) {
            System.err.println("Lỗi lưu lịch sử trận đấu: " + e.getMessage());
        }
    }

    private String resolvePlayerSymbol(Room room, String playerName) {
        if (playerName == null) return null;
        if (playerName.equals(room.getPlayerX())) return "X";
        if (playerName.equals(room.getPlayerO())) return "O";
        if (room.getMaxPlayers() == 3 && playerName.equals(room.getPlayerY())) return "Y";
        return null;
    }

    private String nextTurn(Room room, String currentSymbol) {
        if (room.getMaxPlayers() == 3) {
            if ("X".equals(currentSymbol)) return "O";
            if ("O".equals(currentSymbol)) return "Y";
            return "X";
        }
        return "X".equals(currentSymbol) ? "O" : "X";
    }

    private void broadcastSystemChat(String roomId, String message) {
        ChatMessage systemMsg = new ChatMessage(
                roomId,
                "Hệ thống",
                message,
                LocalTime.now().format(TIME_FMT),
                "SYSTEM"
        );
        messagingTemplate.convertAndSend("/topic/room/" + roomId + "/chat", systemMsg);
    }
}
