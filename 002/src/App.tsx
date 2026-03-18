import { useState } from 'react';
import ChessBoard from './components/ChessBoard';
import GameControls from './components/GameControls';
import MoveHistory from './components/MoveHistory';
import GameStatusBar from './components/GameStatus';
import { useGameStore } from './store/gameStore';
import './App.css';

function App() {
  const isStarted = useGameStore(s => s.isStarted);
  const startGame = useGameStore(s => s.startGame);
  const resetGame = useGameStore(s => s.resetGame);
  const timerEnabled = useGameStore(s => s.timerEnabled);
  const timerPolicy = useGameStore(s => s.timerPolicy);
  const currentPlayer = useGameStore(s => s.currentPlayer);
  const mode = useGameStore(s => s.mode);
  const aiColor = useGameStore(s => s.aiColor);
  const status = useGameStore(s => s.status);
  const redTimeLeftSec = useGameStore(s => s.redTimeLeftSec);
  const blackTimeLeftSec = useGameStore(s => s.blackTimeLeftSec);
  const [showRestartConfirm, setShowRestartConfirm] = useState(false);

  const formatClock = (totalSec: number): string => {
    const sec = Math.max(0, totalSec);
    const mm = Math.floor(sec / 60);
    const ss = sec % 60;
    return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  };

  const hideAiClockByPolicy =
    timerEnabled &&
    mode === 'ai' &&
    timerPolicy === 'humanOnly' &&
    isStarted;

  const hideBlackTime = hideAiClockByPolicy && aiColor === 'black';
  const hideRedTime = hideAiClockByPolicy && aiColor === 'red';
  const modeText =
    mode === 'pvp'
      ? '本地双人'
      : mode === 'ai'
        ? '人机对弈'
        : 'AI 对 AI';

  return (
    <div className="app">
      <header className="app-header">
        <h1>中国象棋</h1>
        <p className="subtitle">当前模式：{modeText}</p>
      </header>
      <main className="app-main">
        <div className="board-area">
          <GameStatusBar />
          <div className="board-row">
            <div className="time-panel">
              <div className={`time-box time-box-black ${timerEnabled && isStarted && status === 'playing' && currentPlayer === 'black' ? 'time-box-active' : ''}`}>
                <div className="time-label">黑方</div>
                <div className="time-value">{timerEnabled ? (hideBlackTime ? '' : formatClock(blackTimeLeftSec)) : '--:--'}</div>
              </div>
              <div className={`time-box time-box-red ${timerEnabled && isStarted && status === 'playing' && currentPlayer === 'red' ? 'time-box-active' : ''}`}>
                <div className="time-label">红方</div>
                <div className="time-value">{timerEnabled ? (hideRedTime ? '' : formatClock(redTimeLeftSec)) : '--:--'}</div>
              </div>
            </div>
            <div className="board-wrap">
              <ChessBoard />
              {!isStarted && (
                <div className="start-overlay">
                  <button className="btn start-btn" onClick={startGame}>
                    开始游戏
                  </button>
                </div>
              )}
              {showRestartConfirm && (
                <div className="board-dialog-overlay">
                  <div className="board-dialog-card">
                    <h4>确认重开</h4>
                    <p>将返回待开始状态，当前对局记录会清空。</p>
                    <div className="board-dialog-actions">
                      <button className="btn" onClick={() => setShowRestartConfirm(false)}>
                        取消
                      </button>
                      <button
                        className="btn btn-active"
                        onClick={() => {
                          setShowRestartConfirm(false);
                          resetGame();
                        }}
                      >
                        确定
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        <aside className="side-panel">
          <GameControls onRequestRestart={() => setShowRestartConfirm(true)} />
          <MoveHistory />
        </aside>
      </main>
    </div>
  );
}

export default App;
