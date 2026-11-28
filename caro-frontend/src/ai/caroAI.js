const DIRECTIONS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

export function checkWinLocal(board, row, col, symbol, blockTwoEnds = false) {
  const size = board.length;
  for (const [dr, dc] of DIRECTIONS) {
    const line = [[row, col]];

    let f = 1;
    while (true) {
      const r = row + dr * f;
      const c = col + dc * f;
      if (r < 0 || r >= size || c < 0 || c >= size || board[r][c] !== symbol) break;
      line.push([r, c]);
      f++;
    }

    let b = 1;
    while (true) {
      const r = row - dr * b;
      const c = col - dc * b;
      if (r < 0 || r >= size || c < 0 || c >= size || board[r][c] !== symbol) break;
      line.push([r, c]);
      b++;
    }

    if (line.length >= 5) {
      if (blockTwoEnds && line.length === 5) {
        const er1 = row + dr * f;
        const ec1 = col + dc * f;
        const er2 = row - dr * b;
        const ec2 = col - dc * b;
        const blocked1 = er1 >= 0 && er1 < size && ec1 >= 0 && ec1 < size && board[er1][ec1] && board[er1][ec1] !== symbol;
        const blocked2 = er2 >= 0 && er2 < size && ec2 >= 0 && ec2 < size && board[er2][ec2] && board[er2][ec2] !== symbol;
        if (blocked1 && blocked2) continue;
      }
      return line;
    }
  }
  return null;
}

export function isBoardFullLocal(board) {
  return board.every((row) => row.every((cell) => cell !== null));
}

function getCandidateMoves(board, radius = 2) {
  const size = board.length;
  const visited = new Set();
  const candidates = [];
  let hasStone = false;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r][c] !== null) {
        hasStone = true;
        for (let dr = -radius; dr <= radius; dr++) {
          for (let dc = -radius; dc <= radius; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < size && nc >= 0 && nc < size && board[nr][nc] === null) {
              const key = `${nr},${nc}`;
              if (!visited.has(key)) {
                visited.add(key);
                candidates.push([nr, nc]);
              }
            }
          }
        }
      }
    }
  }

  if (!hasStone) {
    const mid = Math.floor(size / 2);
    return [[mid, mid]];
  }

  return candidates;
}

function evaluatePoint(board, row, col, symbol, blockTwoEnds) {
  const size = board.length;
  let total = 0;

  for (const [dr, dc] of DIRECTIONS) {
    let count = 1;
    let openEnds = 0;

    let f = 1;
    while (true) {
      const r = row + dr * f;
      const c = col + dc * f;
      if (r < 0 || r >= size || c < 0 || c >= size) break;
      if (board[r][c] === symbol) {
        count++;
        f++;
      } else {
        if (board[r][c] === null) openEnds++;
        break;
      }
    }

    let b = 1;
    while (true) {
      const r = row - dr * b;
      const c = col - dc * b;
      if (r < 0 || r >= size || c < 0 || c >= size) break;
      if (board[r][c] === symbol) {
        count++;
        b++;
      } else {
        if (board[r][c] === null) openEnds++;
        break;
      }
    }

    if (count >= 5) {
      if (blockTwoEnds && count === 5 && openEnds === 0) {
        total += 10;
      } else {
        total += 100000;
      }
    } else if (count === 4) {
      total += openEnds === 2 ? 15000 : openEnds === 1 ? 2500 : 0;
    } else if (count === 3) {
      total += openEnds === 2 ? 2000 : openEnds === 1 ? 200 : 0;
    } else if (count === 2) {
      total += openEnds === 2 ? 150 : openEnds === 1 ? 30 : 0;
    } else {
      total += openEnds === 2 ? 12 : 2;
    }
  }

  return total;
}

function evaluateBoard(board, aiSymbol, humanSymbol, blockTwoEnds) {
  let score = 0;
  const candidates = getCandidateMoves(board, 1);
  for (const [r, c] of candidates) {
    score += evaluatePoint(board, r, c, aiSymbol, blockTwoEnds) * 0.4;
    score -= evaluatePoint(board, r, c, humanSymbol, blockTwoEnds) * 0.45;
  }
  return score;
}

function scoreMove(board, r, c, aiSymbol, humanSymbol, blockTwoEnds) {
  const attack = evaluatePoint(board, r, c, aiSymbol, blockTwoEnds);
  const defense = evaluatePoint(board, r, c, humanSymbol, blockTwoEnds);
  return attack * 1.15 + defense;
}

function minimax(board, depth, alpha, beta, isMaximizing, aiSymbol, humanSymbol, blockTwoEnds, lastR, lastC, lastSym) {
  if (lastR !== -1 && checkWinLocal(board, lastR, lastC, lastSym, blockTwoEnds)) {
    return lastSym === aiSymbol ? 1000000 + depth * 100 : -1000000 - depth * 100;
  }
  if (depth === 0) {
    return evaluateBoard(board, aiSymbol, humanSymbol, blockTwoEnds);
  }

  const candidates = getCandidateMoves(board, 2);
  if (candidates.length === 0) return 0;

  const ranked = candidates
    .map(([r, c]) => ({
      r,
      c,
      s: scoreMove(board, r, c, aiSymbol, humanSymbol, blockTwoEnds),
    }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 10);

  if (isMaximizing) {
    let maxEval = -Infinity;
    for (const { r, c } of ranked) {
      board[r][c] = aiSymbol;
      const ev = minimax(board, depth - 1, alpha, beta, false, aiSymbol, humanSymbol, blockTwoEnds, r, c, aiSymbol);
      board[r][c] = null;
      if (ev > maxEval) maxEval = ev;
      if (ev > alpha) alpha = ev;
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const { r, c } of ranked) {
      board[r][c] = humanSymbol;
      const ev = minimax(board, depth - 1, alpha, beta, true, aiSymbol, humanSymbol, blockTwoEnds, r, c, humanSymbol);
      board[r][c] = null;
      if (ev < minEval) minEval = ev;
      if (ev < beta) beta = ev;
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

export function getAIMove(board, aiSymbol, humanSymbol, difficulty = 'hard', blockTwoEnds = false) {
  const candidates = getCandidateMoves(board, difficulty === 'easy' ? 1 : 2);
  if (candidates.length === 0) return null;

  // Dễ: chọn ngẫu nhiên trong vùng lân cận
  if (difficulty === 'easy') {
    const idx = Math.floor(Math.random() * candidates.length);
    return candidates[idx];
  }

  // Kiểm tra thắng ngay hoặc chặn 4 ngay lập tức
  for (const [r, c] of candidates) {
    board[r][c] = aiSymbol;
    const win = checkWinLocal(board, r, c, aiSymbol, blockTwoEnds);
    board[r][c] = null;
    if (win) return [r, c];
  }
  for (const [r, c] of candidates) {
    board[r][c] = humanSymbol;
    const lose = checkWinLocal(board, r, c, humanSymbol, blockTwoEnds);
    board[r][c] = null;
    if (lose) return [r, c];
  }

  const ranked = candidates
    .map(([r, c]) => ({
      r,
      c,
      s: scoreMove(board, r, c, aiSymbol, humanSymbol, blockTwoEnds),
    }))
    .sort((a, b) => b.s - a.s);

  // Trung bình: chọn nước có điểm heuristic cao nhất
  if (difficulty === 'medium') {
    return [ranked[0].r, ranked[0].c];
  }

  // Khó: Minimax + Alpha-Beta Pruning (depth 3 trên top 10 ứng viên)
  const topMoves = ranked.slice(0, 10);
  let bestMove = [topMoves[0].r, topMoves[0].c];
  let bestVal = -Infinity;

  for (const { r, c } of topMoves) {
    board[r][c] = aiSymbol;
    const val = minimax(board, 2, -Infinity, Infinity, false, aiSymbol, humanSymbol, blockTwoEnds, r, c, aiSymbol);
    board[r][c] = null;
    if (val > bestVal) {
      bestVal = val;
      bestMove = [r, c];
    }
  }

  return bestMove;
}
