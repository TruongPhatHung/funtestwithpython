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
        {board.map((row, rIndex) => (
          <div key={rIndex} className="board-row">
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
                  aria-label={`Hàng ${rIndex + 1} Cột ${cIndex + 1}`}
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
