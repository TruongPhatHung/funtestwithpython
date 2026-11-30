package com.carogame.backend.websocket;

import com.carogame.backend.dto.ChatMessage;
import com.carogame.backend.model.Room;
import com.carogame.backend.service.RoomService;
import com.carogame.backend.service.RoomTimerService;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.Map;

@Component
public class WebSocketEventListener {

    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("HH:mm");

    private final SimpMessagingTemplate messagingTemplate;
    private final RoomService roomService;
    private final RoomTimerService roomTimerService;

    public WebSocketEventListener(
            SimpMessagingTemplate messagingTemplate,
            RoomService roomService,
            RoomTimerService roomTimerService
    ) {
        this.messagingTemplate = messagingTemplate;
        this.roomService = roomService;
        this.roomTimerService = roomTimerService;
    }

    @EventListener
    public void handleWebSocketDisconnectListener(SessionDisconnectEvent event) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        Map<String, Object> sessionAttributes = headerAccessor.getSessionAttributes();

        if (sessionAttributes == null) {
            return;
        }

        String username = (String) sessionAttributes.get("username");
        String roomId = (String) sessionAttributes.get("roomId");

        if (roomId != null && username != null) {
            Room updated = roomService.leaveRoom(roomId, username);
            if (updated == null || updated.isGameOver()) {
                roomTimerService.cancelTimer(roomId);
            }
            if (updated != null) {
                messagingTemplate.convertAndSend("/topic/room/" + updated.getRoomId(), updated);
                messagingTemplate.convertAndSend(
                        "/topic/room/" + updated.getRoomId() + "/chat",
                        new ChatMessage(
                                updated.getRoomId(),
                                "Hệ thống",
                                username + " đã mất kết nối.",
                                LocalTime.now().format(TIME_FMT),
                                "SYSTEM"
                        )
                );
            }
        }
    }
}
