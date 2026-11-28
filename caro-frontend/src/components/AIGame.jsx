import { useState, useEffect, useRef, useCallback } from 'react';
import Confetti from 'react-confetti';
import {
  Bot,
  Cpu,
  LogOut,
  RotateCcw,
  Undo2,
  Trophy,
  Skull,
  Handshake,
  Volume2,
  VolumeX,
  Clock,
  Layers,
} from 'lucide-react';
import Board from './Board';
import { checkWinLocal, isBoardFullLocal, getAIMove } from '../ai/caroAI';
import { statsApi } from '../services/api';
import { playSound } from '../utils/sound';

const DIFFICULTY_LABELS = {
  easy: 'Dễ',
  medium: 'Trung bình',
  hard: 'Khó (Minimax)',
};

export default function AIGame({ config, playerName, onLeave }) {
  const { boardSize, difficulty, playerSymbol, blockTwoEnds } = config;
  const aiSymbol = playerSymbol === 'X' ? 'O' : 'X';

  const createEmptyBoard = () =>
    Array.from({ length: boardSize }, () => Array(boardSize).fill(null));

  const [board, setBoard] = useState(createEmptyBoard);
  const [currentTurn, setCurrentTurn] = useState('X');
  const [winner, setWinner] = useState(null);
  const [winningLine, setWinningLine] = useState(null);
  const [lastMove, setLastMove] = useState(null);
  const [moveHistory, setMoveHistory] = useState([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const savedRef = useRef(false);

  const aiThinking = !winner && currentTurn === aiSymbol;

  const saveMatch = useCallback(
    (winSymbol, totalMoves) => {
      if (savedRef.current) return;
      savedRef.current = true;
      const winnerName =
        winSymbol === 'DRAW'
          ? 'DRAW'
          : winSymbol === playerSymbol
          ? playerName
          : `Bot (${DIFFICULTY_LABELS[difficulty]})`;

      statsApi
        .recordAiMatch({
          playerName,
          aiLevel: difficulty,
          winner: winnerName,
          moveCount: totalMoves,
          durationSeconds: elapsedSeconds,
        })
        .catch(() => {});
    },
    [difficulty, elapsedSeconds, playerName, playerSymbol]
  );

  const applyMove = useCallback(
    (row, col, symbol) => {
      setBoard((prev) => {
        const next = prev.map((r) => [...r]);
        if (next[row][col] !== null) return prev;
        next[row][col] = symbol;

        const winLine = checkWinLocal(next, row, col, symbol, blockTwoEnds);
        if (winLine) {
          setWinner(symbol);
          setWinningLine(winLine);
          playSound(symbol === playerSymbol ? 'win' : 'lose', muted);
          saveMatch(symbol, moveHistory.length + 1);
        } else if (isBoardFullLocal(next)) {
          setWinner('DRAW');
          playSound('notify', muted);
          saveMatch('DRAW', moveHistory.length + 1);
        } else {
          playSound('move', muted);
          setCurrentTurn(symbol === 'X' ? 'O' : 'X');
        }
        return next;
      });

      setLastMove([row, col]);
      setMoveHistory((prev) => [...prev, { row, col, symbol }]);
    },
    [blockTwoEnds, moveHistory.length, muted, playerSymbol, saveMatch]
  );

  // Đồng hồ trận đấu
  useEffect(() => {
    if (winner) return;
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [winner]);

  // Lượt của AI
  useEffect(() => {
    if (winner || currentTurn !== aiSymbol) return;

    const timeout = setTimeout(() => {
      const cloned = board.map((r) => [...r]);
      const move = getAIMove(cloned, aiSymbol, playerSymbol, difficulty, blockTwoEnds);
      if (move) {
        applyMove(move[0], move[1], aiSymbol);
      }
    }, 260);

    return () => clearTimeout(timeout);
  }, [aiSymbol, applyMove, blockTwoEnds, board, currentTurn, difficulty, playerSymbol, winner]);

  const handleSquareClick = (row, col) => {
    if (winner || aiThinking || currentTurn !== playerSymbol || board[row][col] !== null) {
      return;
    }
    applyMove(row, col, playerSymbol);
  };

  const handleUndo = () => {
    if (winner || aiThinking || moveHistory.length < 2) return;
    const trimmed = moveHistory.slice(0, moveHistory.length - 2);
    const rebuilt = createEmptyBoard();
    trimmed.forEach((m) => {
      rebuilt[m.row][m.col] = m.symbol;
    });
    const last = trimmed.length > 0 ? [trimmed[trimmed.length - 1].row, trimmed[trimmed.length - 1].col] : null;
    setBoard(rebuilt);
    setMoveHistory(trimmed);
    setLastMove(last);
    setCurrentTurn(playerSymbol);
  };

  const handleReset = () => {
    savedRef.current = false;
    setBoard(createEmptyBoard());
    setCurrentTurn('X');
    setWinner(null);
    setWinningLine(null);
    setLastMove(null);
    setMoveHistory([]);
    setElapsedSeconds(0);
  };

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="arena-page">
      {winner === playerSymbol && (
        <Confetti width={window.innerWidth} height={window.innerHeight} recycle={false} numberOfPieces={400} />
      )}

      <header className="arena-topbar modern-card">
        <button className="modern-btn ghost-btn" onClick={onLeave}>
          <LogOut size={17} /> Thoát về sảnh
        </button>

        <div className="arena-badges">
          <span className="modern-badge">
            <Bot size={16} /> Chế độ AI: {DIFFICULTY_LABELS[difficulty]}
          </span>
          <span className="modern-badge">
            <Layers size={16} /> {boardSize}x{boardSize} • {blockTwoEnds ? 'Chặn 2 đầu' : 'Tự do'}
          </span>
        </div>

        <button
          className="modern-btn icon-only-btn"
          onClick={() => setMuted((m) => !m)}
          title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
      </header>

      <div className="arena-layout">
        <div className="arena-board-col">
          {winner && (
            <div className={`result-banner modern-card ${winner === playerSymbol ? 'win-banner' : winner === 'DRAW' ? 'draw-banner' : 'lose-banner'}`}>
              <div className="result-title">
                {winner === playerSymbol ? (
                  <>
                    <Trophy size={26} className="bounce-icon" />
                    <span>CHIẾN THẮNG! BẠN ĐÃ ĐÁNH BẠI AI!</span>
                  </>
                ) : winner === 'DRAW' ? (
                  <>
                    <Handshake size={26} />
                    <span>HÒA NHAU! TRẬN ĐẤU CÂN TÀI CÂN SỨC!</span>
                  </>
                ) : (
                  <>
                    <Skull size={26} />
                    <span>AI ĐÃ CHIẾN THẮNG! THỬ LẠI NHÉ!</span>
                  </>
                )}
              </div>
              <button className="modern-btn success-btn" onClick={handleReset}>
                <RotateCcw size={17} /> Chơi Lại Ngay
              </button>
            </div>
          )}

          <Board
            board={board}
            onSquareClick={handleSquareClick}
            winningLine={winningLine}
            lastMove={lastMove}
            hoverSymbol={currentTurn === playerSymbol && !winner ? playerSymbol : ''}
            disabled={Boolean(winner) || aiThinking || currentTurn !== playerSymbol}
          />
        </div>

        <aside className="arena-side-col">
          <div className="modern-card players-panel">
            <div className={`player-card ${currentTurn === playerSymbol && !winner ? 'active-turn' : ''}`}>
              <div className={`player-avatar symbol-${playerSymbol.toLowerCase()}`}>{playerSymbol}</div>
              <div className="player-meta">
                <div className="player-name">{playerName} (Bạn)</div>
                <div className="player-status">
                  {currentTurn === playerSymbol && !winner ? 'Đang tới lượt bạn' : 'Đang chờ'}
                </div>
              </div>
            </div>

            <div className={`player-card ${currentTurn === aiSymbol && !winner ? 'active-turn' : ''}`}>
              <div className={`player-avatar symbol-${aiSymbol.toLowerCase()}`}>
                <Cpu size={18} />
              </div>
              <div className="player-meta">
                <div className="player-name">Caro Bot ({aiSymbol})</div>
                <div className="player-status">
                  {aiThinking ? 'Đang tính nước đi...' : currentTurn === aiSymbol && !winner ? 'Tới lượt Bot' : 'Sẵn sàng'}
                </div>
              </div>
            </div>

            <div className="match-metrics">
              <div className="metric-box">
                <span className="metric-label">Số nước</span>
                <span className="metric-value">{moveHistory.length}</span>
              </div>
              <div className="metric-box">
                <span className="metric-label"><Clock size={13} /> Thời gian</span>
                <span className="metric-value">{formatTime(elapsedSeconds)}</span>
              </div>
            </div>

            <div className="side-actions">
              <button
                className="modern-btn secondary-btn"
                onClick={handleUndo}
                disabled={Boolean(winner) || aiThinking || moveHistory.length < 2}
              >
                <Undo2 size={17} /> Đi Lại (Undo)
              </button>
              <button className="modern-btn primary-btn" onClick={handleReset}>
                <RotateCcw size={17} /> Ván Mới
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
