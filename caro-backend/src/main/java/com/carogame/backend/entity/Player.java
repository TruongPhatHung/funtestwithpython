package com.carogame.backend.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import lombok.Data;

@Entity
@Data
public class Player {
    @Id
    private String playerName;

    private int wins = 0;
    private int draws = 0;
    private int losses = 0;
    private int elo = 1000;
}
