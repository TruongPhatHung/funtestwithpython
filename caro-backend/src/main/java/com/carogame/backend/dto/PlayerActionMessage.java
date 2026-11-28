package com.carogame.backend.dto;

import lombok.Data;

@Data
public class PlayerActionMessage {
    private String roomId;
    private String playerName;
}
