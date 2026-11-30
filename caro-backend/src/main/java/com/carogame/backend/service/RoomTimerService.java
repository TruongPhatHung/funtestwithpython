package com.carogame.backend.service;

import com.carogame.backend.model.Room;
import jakarta.annotation.PreDestroy;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.concurrent.*;

@Service
public class RoomTimerService {

    private final ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(2, r -> {
        Thread t = new Thread(r, "room-timer");
        t.setDaemon(true);
        return t;
    });

    private final Map<String, ScheduledFuture<?>> activeTimers = new ConcurrentHashMap<>();

    public void scheduleTurnTimeout(Room room, Runnable onTimeout) {
        cancelTimer(room.getRoomId());
        long delayMs = room.getTurnTimeSeconds() * 1000L;
        room.setTurnDeadlineEpochMs(System.currentTimeMillis() + delayMs);

        ScheduledFuture<?> future = scheduler.schedule(onTimeout, delayMs, TimeUnit.MILLISECONDS);
        activeTimers.put(room.getRoomId(), future);
    }

    public void cancelTimer(String roomId) {
        if (roomId == null) return;
        ScheduledFuture<?> existing = activeTimers.remove(roomId.trim().toUpperCase());
        if (existing != null) {
            existing.cancel(false);
        }
    }

    @PreDestroy
    public void shutdown() {
        scheduler.shutdownNow();
    }
}
