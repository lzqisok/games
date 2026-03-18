import { useRef, useEffect, useCallback } from 'react';
import { useGameStore } from '../store/gameStore';
import { Color, posRow, posCol } from '../core/types';
import type { Piece, PieceType, Position } from '../core/types';
import { PIECE_NAMES } from '../core/constants';
import { isInCheck } from '../core/rules';
import { findKingPos } from '../core/board';

const CELL_SIZE = 64;
const PADDING = 40;
const BOARD_WIDTH = 8 * CELL_SIZE;
const BOARD_HEIGHT = 9 * CELL_SIZE;
const CANVAS_WIDTH = BOARD_WIDTH + PADDING * 2;
const CANVAS_HEIGHT = BOARD_HEIGHT + PADDING * 2;
const PIECE_RADIUS = 26;

const ANIMATION_DURATION = 200;
const CHECK_PULSE_DURATION = 1100;

const COLORS = {
  boardBg: '#f0d9a0',
  boardLine: '#4a3728',
  riverText: '#4a3728',
  redPiece: '#c23531',
  blackPiece: '#1a1a1a',
  pieceBg: '#fef3c7',
  selectedHighlight: 'rgba(59, 130, 246, 0.4)',
  legalMoveHint: 'rgba(34, 197, 94, 0.5)',
  lastMoveHighlight: 'rgba(250, 204, 21, 0.35)',
  checkGlow: 'rgba(239, 68, 68, 0.6)',
};

interface AnimatingPiece {
  piece: Piece;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  startTime: number;
}

function boardToCanvas(row: number, col: number): { x: number; y: number } {
  return {
    x: PADDING + col * CELL_SIZE,
    y: PADDING + row * CELL_SIZE,
  };
}

function canvasToBoard(cx: number, cy: number): Position | null {
  const col = Math.round((cx - PADDING) / CELL_SIZE);
  const row = Math.round((cy - PADDING) / CELL_SIZE);
  if (row < 0 || row > 9 || col < 0 || col > 8) return null;
  return { row, col };
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export default function ChessBoard() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<AnimatingPiece | null>(null);
  const rafRef = useRef<number>(0);
  const prevMoveCountRef = useRef(0);
  const checkAnimStartRef = useRef<number | null>(null);
  const prevInCheckRef = useRef(false);

  const {
    board,
    nboard,
    selectedPosition,
    legalMoves,
    lastMove,
    currentPlayer,
    mode,
    humanColor,
    isStarted,
    aiThinking,
    status,
    selectPosition,
    moveHistory,
  } = useGameStore();

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = CANVAS_WIDTH * dpr;
    canvas.height = CANVAS_HEIGHT * dpr;
    canvas.style.width = `${CANVAS_WIDTH}px`;
    canvas.style.height = `${CANVAS_HEIGHT}px`;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = COLORS.boardBg;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    drawBoard(ctx);
    drawLastMoveHighlight(ctx);
    drawCheckHighlight(ctx);
    drawSelectedHighlight(ctx);
    drawLegalMoveHints(ctx);
    drawPieces(ctx);
    drawAnimatingPiece(ctx);
  }, [board, nboard, selectedPosition, legalMoves, lastMove, currentPlayer, status]);

  // Trigger animation on new moves
  useEffect(() => {
    const currentCount = moveHistory.length;
    if (currentCount > prevMoveCountRef.current && lastMove) {
      const from = boardToCanvas(lastMove.from.row, lastMove.from.col);
      const to = boardToCanvas(lastMove.to.row, lastMove.to.col);
      const piece = board[lastMove.to.row][lastMove.to.col];
      if (piece) {
        animRef.current = {
          piece,
          fromX: from.x,
          fromY: from.y,
          toX: to.x,
          toY: to.y,
          startTime: performance.now(),
        };
        // Always restart RAF on a brand new move to avoid stale-loop race.
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(animateLoop);
      } else {
        // Fallback: if animation piece cannot be resolved, still force redraw.
        animRef.current = null;
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
        drawFrame();
      }
    }
    prevMoveCountRef.current = currentCount;
  }, [moveHistory.length, lastMove, board, drawFrame]);

  useEffect(() => {
    drawFrame();
  }, [drawFrame]);

  useEffect(() => {
    const inCheckNow = isStarted && status === 'playing' && isInCheck(nboard, currentPlayer === Color.Red);

    if (inCheckNow && !prevInCheckRef.current) {
      checkAnimStartRef.current = performance.now();
      if (!rafRef.current) {
        rafRef.current = requestAnimationFrame(animateLoop);
      }
    }

    if (!inCheckNow) {
      checkAnimStartRef.current = null;
    }

    prevInCheckRef.current = inCheckNow;
  }, [nboard, currentPlayer, status, isStarted]);

  function hasActiveCheckPulse(now: number): boolean {
    const start = checkAnimStartRef.current;
    if (!start) return false;
    if (now - start > CHECK_PULSE_DURATION) {
      checkAnimStartRef.current = null;
      return false;
    }
    return true;
  }

  function animateLoop() {
    const now = performance.now();
    const anim = animRef.current;
    if (anim) {
      const elapsed = now - anim.startTime;
      if (elapsed >= ANIMATION_DURATION) {
        animRef.current = null;
      }
    }

    drawFrame();
    const keepAnimating = Boolean(animRef.current) || hasActiveCheckPulse(now);
    if (!keepAnimating) {
      rafRef.current = 0;
      return;
    }
    rafRef.current = requestAnimationFrame(animateLoop);
  }

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  function drawBoard(ctx: CanvasRenderingContext2D) {
    ctx.strokeStyle = COLORS.boardLine;
    ctx.lineWidth = 1.2;

    for (let row = 0; row <= 9; row++) {
      const { x: x0, y } = boardToCanvas(row, 0);
      const { x: x1 } = boardToCanvas(row, 8);
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x1, y);
      ctx.stroke();
    }

    for (let col = 0; col <= 8; col++) {
      const { x, y: y0 } = boardToCanvas(0, col);
      const { y: y1 } = boardToCanvas(4, col);
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x, y1);
      ctx.stroke();
    }

    for (let col = 0; col <= 8; col++) {
      const { x, y: y0 } = boardToCanvas(5, col);
      const { y: y1 } = boardToCanvas(9, col);
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x, y1);
      ctx.stroke();
    }

    for (const col of [0, 8]) {
      const { x, y: y0 } = boardToCanvas(4, col);
      const { y: y1 } = boardToCanvas(5, col);
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x, y1);
      ctx.stroke();
    }

    let p = boardToCanvas(0, 3);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    p = boardToCanvas(2, 5);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();

    p = boardToCanvas(0, 5);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    p = boardToCanvas(2, 3);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();

    p = boardToCanvas(7, 3);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    p = boardToCanvas(9, 5);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();

    p = boardToCanvas(7, 5);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    p = boardToCanvas(9, 3);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();

    const starPositions: [number, number][] = [
      [2, 1], [2, 7], [3, 0], [3, 2], [3, 4], [3, 6], [3, 8],
      [6, 0], [6, 2], [6, 4], [6, 6], [6, 8], [7, 1], [7, 7],
    ];
    for (const [row, col] of starPositions) {
      drawStarMark(ctx, row, col);
    }

    ctx.fillStyle = COLORS.riverText;
    ctx.font = `bold 22px "KaiTi", "STKaiti", "SimSun", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const riverY = (boardToCanvas(4, 0).y + boardToCanvas(5, 0).y) / 2;
    const leftX = (boardToCanvas(0, 1).x + boardToCanvas(0, 3).x) / 2;
    const rightX = (boardToCanvas(0, 5).x + boardToCanvas(0, 7).x) / 2;

    ctx.fillText('楚 河', leftX, riverY);
    ctx.fillText('漢 界', rightX, riverY);
  }

  function drawStarMark(ctx: CanvasRenderingContext2D, row: number, col: number) {
    const { x, y } = boardToCanvas(row, col);
    const len = 7;
    const gap = 4;
    ctx.strokeStyle = COLORS.boardLine;
    ctx.lineWidth = 1;

    const segments: [number, number, number, number][] = [];

    if (col > 0) {
      segments.push([x - gap, y - gap, x - gap - len, y - gap]);
      segments.push([x - gap, y - gap, x - gap, y - gap - len]);
      segments.push([x - gap, y + gap, x - gap - len, y + gap]);
      segments.push([x - gap, y + gap, x - gap, y + gap + len]);
    }
    if (col < 8) {
      segments.push([x + gap, y - gap, x + gap + len, y - gap]);
      segments.push([x + gap, y - gap, x + gap, y - gap - len]);
      segments.push([x + gap, y + gap, x + gap + len, y + gap]);
      segments.push([x + gap, y + gap, x + gap, y + gap + len]);
    }

    for (const [x1, y1, x2, y2] of segments) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  }

  function drawLastMoveHighlight(ctx: CanvasRenderingContext2D) {
    if (!lastMove) return;
    for (const pos of [lastMove.from, lastMove.to]) {
      const { x, y } = boardToCanvas(pos.row, pos.col);
      ctx.fillStyle = COLORS.lastMoveHighlight;
      ctx.fillRect(x - CELL_SIZE / 2, y - CELL_SIZE / 2, CELL_SIZE, CELL_SIZE);
    }
  }

  function drawCheckHighlight(ctx: CanvasRenderingContext2D) {
    if (status !== 'playing') return;
    const isRed = currentPlayer === Color.Red;
    if (isInCheck(nboard, isRed)) {
      const kp = findKingPos(nboard, isRed);
      if (kp >= 0) {
        const now = performance.now();
        const pulseActive = hasActiveCheckPulse(now);
        const pulseProgress = pulseActive && checkAnimStartRef.current
          ? (now - checkAnimStartRef.current) / CHECK_PULSE_DURATION
          : 0;
        const pulse = pulseActive ? (Math.sin(pulseProgress * Math.PI * 4) + 1) / 2 : 0;
        const glowRadius = PIECE_RADIUS + 6 + pulse * 6;
        const glowAlpha = pulseActive ? 0.35 + pulse * 0.35 : 0.5;
        const glowBlur = pulseActive ? 12 + pulse * 14 : 20;

        const { x, y } = boardToCanvas(posRow(kp), posCol(kp));
        ctx.save();
        ctx.shadowColor = 'rgba(239, 68, 68, 0.8)';
        ctx.shadowBlur = glowBlur;
        ctx.fillStyle = COLORS.checkGlow;
        ctx.globalAlpha = glowAlpha;
        ctx.beginPath();
        ctx.arc(x, y, glowRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawSelectedHighlight(ctx: CanvasRenderingContext2D) {
    if (!selectedPosition) return;
    const { x, y } = boardToCanvas(selectedPosition.row, selectedPosition.col);
    ctx.fillStyle = COLORS.selectedHighlight;
    ctx.beginPath();
    ctx.arc(x, y, PIECE_RADIUS + 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawLegalMoveHints(ctx: CanvasRenderingContext2D) {
    for (const pos of legalMoves) {
      const { x, y } = boardToCanvas(pos.row, pos.col);
      const piece = board[pos.row][pos.col];
      ctx.fillStyle = COLORS.legalMoveHint;
      if (piece) {
        ctx.beginPath();
        ctx.arc(x, y, PIECE_RADIUS + 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawPieces(ctx: CanvasRenderingContext2D) {
    const anim = animRef.current;

    for (let row = 0; row <= 9; row++) {
      for (let col = 0; col <= 8; col++) {
        const piece = board[row][col];
        if (!piece) continue;

        // Skip the animating piece at its destination (we'll draw it separately)
        if (anim && lastMove &&
            row === lastMove.to.row && col === lastMove.to.col) {
          continue;
        }

        const { x, y } = boardToCanvas(row, col);
        drawPiece(ctx, x, y, piece.type, piece.color);
      }
    }
  }

  function drawAnimatingPiece(ctx: CanvasRenderingContext2D) {
    const anim = animRef.current;
    if (!anim) return;

    const elapsed = performance.now() - anim.startTime;
    const progress = Math.min(elapsed / ANIMATION_DURATION, 1);
    const eased = easeOutCubic(progress);

    const x = anim.fromX + (anim.toX - anim.fromX) * eased;
    const y = anim.fromY + (anim.toY - anim.fromY) * eased;

    drawPiece(ctx, x, y, anim.piece.type, anim.piece.color);
  }

  function drawPiece(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    type: PieceType,
    color: Color,
  ) {
    // Shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.15)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;

    ctx.beginPath();
    ctx.arc(x, y, PIECE_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.pieceBg;
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = color === Color.Red ? COLORS.redPiece : COLORS.blackPiece;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, PIECE_RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y, PIECE_RADIUS - 4, 0, Math.PI * 2);
    ctx.strokeStyle = color === Color.Red ? COLORS.redPiece : COLORS.blackPiece;
    ctx.lineWidth = 1;
    ctx.stroke();

    const name = PIECE_NAMES[color][type];
    ctx.fillStyle = color === Color.Red ? COLORS.redPiece : COLORS.blackPiece;
    ctx.font = `bold 22px "KaiTi", "STKaiti", "SimSun", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, x, y + 1);
  }

  function handleClick(e: React.MouseEvent<HTMLCanvasElement>) {
    if (!isStarted) return;
    if (status !== 'playing') return;
    if (aiThinking) return;
    if (mode === 'aivai') return;
    if (mode === 'ai' && currentPlayer !== humanColor) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const pos = canvasToBoard(cx, cy);
    if (pos) {
      selectPosition(pos);
    }
  }

  return (
    <canvas
      ref={canvasRef}
      style={{
        cursor: !isStarted || mode === 'aivai' ? 'not-allowed' : aiThinking ? 'wait' : 'pointer',
        borderRadius: '8px',
        boxShadow: '0 4px 24px rgba(0,0,0,0.18)',
      }}
      onClick={handleClick}
    />
  );
}
