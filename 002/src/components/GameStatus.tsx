import { useGameStore } from '../store/gameStore';
import { Color, GameStatus as GS } from '../core/types';

export default function GameStatusBar() {
  const { status, currentPlayer, aiThinking, thinkingInfo, mode, humanColor, isStarted } = useGameStore();

  function getStatusText(): string {
    if (status === GS.RedWin) return '红方胜！';
    if (status === GS.BlackWin) return '黑方胜！';
    if (status === GS.Draw) return '和棋！';
    if (!isStarted) return '待开始';

    if (mode !== 'pvp' && aiThinking) {
      const side = currentPlayer === Color.Red ? '红方' : '黑方';
      let text = 'AI 思考中';
      if (mode === 'aivai') {
        text = `${side} AI 思考中`;
      }
      if (thinkingInfo) {
        text += `（深度 ${thinkingInfo.depth}，已搜索 ${formatNodes(thinkingInfo.nodes)} 个节点）`;
      }
      return text;
    }

    if (mode === 'pvp') {
      return `轮到${currentPlayer === Color.Red ? '红' : '黑'}方走棋`;
    }

    if (mode === 'aivai') {
      return `AI 对弈进行中（轮到${currentPlayer === Color.Red ? '红' : '黑'}方）`;
    }

    if (currentPlayer === humanColor) {
      return '轮到你走棋';
    }

    return `等待AI（${currentPlayer === Color.Red ? '红' : '黑'}方）走棋...`;
  }

  function getStatusClass(): string {
    if (status === GS.RedWin) return 'status-red-win';
    if (status === GS.BlackWin) return 'status-black-win';
    if (status === GS.Draw) return 'status-draw';
    if (aiThinking) return 'status-thinking';
    return 'status-playing';
  }

  return (
    <div className={`game-status ${getStatusClass()}`}>
      <div className="status-dot" />
      <span>{getStatusText()}</span>
    </div>
  );
}

function formatNodes(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
  return String(n);
}
