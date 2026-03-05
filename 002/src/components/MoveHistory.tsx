import { useGameStore } from '../store/gameStore';
import { useRef, useEffect } from 'react';

export default function MoveHistory() {
  const { moveHistory } = useGameStore();
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [moveHistory.length]);

  return (
    <div className="move-history">
      <h3>走法记录</h3>
      <div className="move-list" ref={listRef}>
        {moveHistory.length === 0 && (
          <div className="empty-text">暂无走法</div>
        )}
        {moveHistory.map((entry, i) => (
          <div key={i} className={`move-entry ${i % 2 === 0 ? 'red-move' : 'black-move'}`}>
            <span className="move-number">{Math.floor(i / 2) + 1}{i % 2 === 0 ? '.' : '...'}</span>
            <span className="move-notation">{entry.notation}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
