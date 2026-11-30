package com.carogame.backend.dto;

import lombok.Data;

@Data
public class CreateRoomRequest {
    private String playerName;
    private int maxPlayers = 2; // Mặc định 2 người
    private int boardSize = 15; // Mặc định 15x15
    private boolean blockTwoEnds = false; // Luật chặn 2 đầu (Caro VN)
    private int turnTimeSeconds = 60; // Thời gian mỗi lượt (giây)
    private String password; // Mật khẩu phòng (tùy chọn)
}
