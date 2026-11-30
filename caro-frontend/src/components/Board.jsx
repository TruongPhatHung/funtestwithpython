const COL_LABELS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export default function Board({
  board,
  onSquareClick,
  winningLine,
  lastMove,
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
              const symbolClass =
                cell === 'X'
                  ? 'text-x'
                  : cell === 'O'
                  ? 'text-o'
                  : cell === 'Y'
                  ? 'text-y'
                  : '';

              return (
                <button
                  key={cIndex}
                  type="button"
                  disabled={disabled && !cell}
                  className={`square ${symbolClass} ${winning ? 'highlight' : ''} ${
                    recent ? 'last-move' : ''
                  } ${!cell && !disabled && hoverSymbol ? 'can-hover' : ''}`}
                  data-preview={!cell && !disabled ? hoverSymbol : ''}
                  onClick={() => onSquareClick(rIndex, cIndex)}
                  aria-label={`${COL_LABELS[cIndex] || cIndex + 1}${rIndex + 1}`}
                >
                  {cell}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
