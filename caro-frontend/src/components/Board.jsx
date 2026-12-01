import './Board.css';

const COL_LABELS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function StoneIcon({ symbol }) {
  if (symbol === 'X') {
    return (
      <svg className="stone-svg stone-x" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M5 5L19 19M19 5L5 19"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (symbol === 'O') {
    return (
      <svg className="stone-svg stone-o" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="7.5" stroke="currentColor" strokeWidth="3.2" />
      </svg>
    );
  }
  if (symbol === 'Y') {
    return (
      <svg className="stone-svg stone-y" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <polygon
          points="12,4 20,19 4,19"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return null;
}

function isStarPoint(r, c, size) {
  const center = Math.floor(size / 2);
  if (r === center && c === center) return true;
  if (size >= 15) {
    const offset = 3;
    const far = size - 1 - offset;
    return (r === offset || r === far) && (c === offset || c === far);
  }
  return false;
}

export default function Board({
  board,
  onSquareClick,
  winningLine,
  lastMove,
  hintCell,
  hoverSymbol,
  disabled = false,
}) {
  const isWinningSquare = (r, c) => {
    if (!winningLine) return false;
    return winningLine.some((cell) => cell[0] === r && cell[1] === c);
  };

  const isLastMove = (r, c) => {
    if (!lastMove) return false;
    return lastMove[0] === r && lastMove[1] === c;
  };

  const isHintCell = (r, c) => {
    if (!hintCell) return false;
    return hintCell[0] === r && hintCell[1] === c;
  };

  const boardSize = board.length;

  return (
    <div className="board-wrapper">
      <div
        className={`board ${disabled ? 'board-disabled' : ''}`}
        style={{ '--board-size': boardSize }}
        data-hover-symbol={hoverSymbol || ''}
      >
        <div className="board-coords-top">
          <span className="coord-corner" />
          {Array.from({ length: boardSize }, (_, idx) => (
            <span key={idx} className="coord-label">
              {COL_LABELS[idx] || idx + 1}
            </span>
          ))}
        </div>

        {board.map((row, rIndex) => (
          <div key={rIndex} className="board-row">
            <span className="coord-row-label">{rIndex + 1}</span>
            {row.map((cell, cIndex) => {
              const winning = isWinningSquare(rIndex, cIndex);
              const recent = isLastMove(rIndex, cIndex);
              const hinted = isHintCell(rIndex, cIndex);
              const star = !cell && isStarPoint(rIndex, cIndex, boardSize);

              return (
                <button
                  key={cIndex}
                  type="button"
                  disabled={disabled && !cell}
                  className={`square ${winning ? 'highlight' : ''} ${
                    recent ? 'last-move' : ''
                  } ${hinted ? 'hint-cell' : ''} ${star ? 'star-point' : ''} ${
                    !cell && !disabled && hoverSymbol ? 'can-hover' : ''
                  }`}
                  data-preview={!cell && !disabled ? hoverSymbol : ''}
                  onClick={() => onSquareClick(rIndex, cIndex)}
                  aria-label={`${COL_LABELS[cIndex] || cIndex + 1}${rIndex + 1}`}
                >
                  <StoneIcon symbol={cell} />
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
