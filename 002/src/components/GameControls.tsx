import { useGameStore } from '../store/gameStore';
import { Color } from '../core/types';

interface GameControlsProps {
  onRequestRestart: () => void;
}

export default function GameControls({ onRequestRestart }: GameControlsProps) {
  const {
    startGame,
    undoMove,
    setDifficulty,
    setRedAiDifficulty,
    setBlackAiDifficulty,
    setMode,
    setAiSide,
    setTimerEnabled,
    setTotalTimeSec,
    setTimerPolicy,
    difficulty,
    mode,
    aiThinking,
    isStarted,
    timerEnabled,
    timerPolicy,
    totalTimeSec,
    humanColor,
    redAiDifficulty,
    blackAiDifficulty,
    moveHistory,
  } =
    useGameStore();
  const configLocked = isStarted || aiThinking;

  return (
    <div className="game-controls">
      <h3>游戏控制</h3>

      <div className="control-group">
        <label>对战模式</label>
        <div className="btn-group">
          <button
            className={`btn btn-sm ${mode === 'pvp' ? 'btn-active' : ''}`}
            onClick={() => setMode('pvp')}
            disabled={configLocked}
          >
            本地双人
          </button>
          <button
            className={`btn btn-sm ${mode === 'ai' ? 'btn-active' : ''}`}
            onClick={() => setMode('ai')}
            disabled={configLocked}
          >
            人机对战
          </button>
          <button
            className={`btn btn-sm ${mode === 'aivai' ? 'btn-active' : ''}`}
            onClick={() => setMode('aivai')}
            disabled={configLocked}
          >
            AI 对 AI
          </button>
        </div>
      </div>

      {mode === 'ai' && (
        <>
          <div className="control-group">
            <label>执子选择</label>
            <div className="btn-group">
              <button
                className={`btn btn-sm ${humanColor === Color.Red ? 'btn-active' : ''}`}
                onClick={() => setAiSide(Color.Red)}
                disabled={configLocked}
              >
                我执红
              </button>
              <button
                className={`btn btn-sm ${humanColor === Color.Black ? 'btn-active' : ''}`}
                onClick={() => setAiSide(Color.Black)}
                disabled={configLocked}
              >
                我执黑
              </button>
            </div>
          </div>

          <div className="control-group">
            <label>难度选择</label>
            <div className="btn-group">
              {(['easy', 'medium', 'hard'] as const).map(d => (
                <button
                  key={d}
                  className={`btn btn-sm ${difficulty === d ? 'btn-active' : ''}`}
                  onClick={() => setDifficulty(d)}
                  disabled={configLocked}
                >
                  {{ easy: '初级', medium: '中级', hard: '高级' }[d]}
                </button>
              ))}
            </div>
          </div>

        </>
      )}

      {mode === 'aivai' && (
        <>
          <div className="control-group">
            <label>红方 AI 难度</label>
            <div className="btn-group">
              {(['easy', 'medium', 'hard'] as const).map(d => (
                <button
                  key={`red-${d}`}
                  className={`btn btn-sm ${redAiDifficulty === d ? 'btn-active' : ''}`}
                  onClick={() => setRedAiDifficulty(d)}
                  disabled={configLocked}
                >
                  {{ easy: '初级', medium: '中级', hard: '高级' }[d]}
                </button>
              ))}
            </div>
          </div>
          <div className="control-group">
            <label>黑方 AI 难度</label>
            <div className="btn-group">
              {(['easy', 'medium', 'hard'] as const).map(d => (
                <button
                  key={`black-${d}`}
                  className={`btn btn-sm ${blackAiDifficulty === d ? 'btn-active' : ''}`}
                  onClick={() => setBlackAiDifficulty(d)}
                  disabled={configLocked}
                >
                  {{ easy: '初级', medium: '中级', hard: '高级' }[d]}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="control-group">
        <label>计时模式</label>
        <div className="btn-group">
          <button
            className={`btn btn-sm ${!timerEnabled ? 'btn-active' : ''}`}
            onClick={() => setTimerEnabled(false)}
            disabled={configLocked}
          >
            关闭
          </button>
          <button
            className={`btn btn-sm ${timerEnabled ? 'btn-active' : ''}`}
            onClick={() => setTimerEnabled(true)}
            disabled={configLocked}
          >
            开启
          </button>
        </div>
      </div>

      {timerEnabled && (
        <div className="control-group">
          <label>整局时长（每方，秒）</label>
          <div className="btn-group">
            {[300, 600, 900, 1200].map(sec => (
              <button
                key={sec}
                className={`btn btn-sm ${totalTimeSec === sec ? 'btn-active' : ''}`}
                onClick={() => setTotalTimeSec(sec)}
                disabled={configLocked}
              >
                {Math.floor(sec / 60)}分
              </button>
            ))}
          </div>
          <input
            className="timer-input"
            type="number"
            min={60}
            max={3600}
            step={10}
            value={totalTimeSec}
            disabled={configLocked}
            onChange={(e) => setTotalTimeSec(Number(e.target.value || 600))}
          />
        </div>
      )}

      {timerEnabled && mode !== 'pvp' && (
        <div className="control-group">
          <label>计时策略</label>
          <div className="btn-group">
            <button
              className={`btn btn-sm ${timerPolicy === 'both' ? 'btn-active' : ''}`}
              onClick={() => setTimerPolicy('both')}
              disabled={configLocked}
            >
              双方计时
            </button>
            <button
              className={`btn btn-sm ${timerPolicy === 'humanOnly' ? 'btn-active' : ''}`}
              onClick={() => setTimerPolicy('humanOnly')}
              disabled={configLocked || mode === 'aivai'}
            >
              仅玩家计时
            </button>
          </div>
        </div>
      )}
      <div className="control-group">
        <label>对局操作</label>
        <button
          className="btn btn-full"
          onClick={() => {
            if (!isStarted) {
              startGame();
              return;
            }
            onRequestRestart();
          }}
          disabled={aiThinking}
        >
          {isStarted ? '重新开始' : '开始游戏'}
        </button>
      </div>

      <div className="control-group">
        <button
          className="btn btn-full"
          onClick={undoMove}
          disabled={!isStarted || aiThinking || moveHistory.length < (mode === 'ai' ? 2 : 1)}
        >
          悔棋
        </button>
      </div>

      <div className="info-text">
        {!isStarted
          ? '请先点击开始游戏'
          : mode === 'pvp'
            ? '本地双人：红方先行'
            : mode === 'ai'
              ? `当前你执${humanColor === Color.Red ? '红' : '黑'}棋`
              : `AI 对弈中：红方${{ easy: '初级', medium: '中级', hard: '高级' }[redAiDifficulty]}，黑方${{ easy: '初级', medium: '中级', hard: '高级' }[blackAiDifficulty]}`}
      </div>
    </div>
  );
}
