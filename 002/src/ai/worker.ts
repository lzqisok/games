import type { NBoard, WorkerMessage, WorkerResponse } from '../core/types';
import { ChessSearcher } from './search';
import { lookupOpeningBook } from './openingBook';

const searcher = new ChessSearcher();

self.onmessage = (e: MessageEvent<WorkerMessage>) => {
  const msg = e.data;

  if (msg.type === 'stop') {
    searcher.stop();
    return;
  }

  if (msg.type === 'search') {
    const requestId = msg.requestId;
    const board: NBoard = new Int8Array(msg.boardBuf!);
    const isRed = msg.color === 1;
    const depth = msg.depth ?? 6;
    const timeLimit = msg.timeLimit ?? 5000;
    const tuningProfile = msg.tuningProfile ?? 'medium';
    const partitionModulo = msg.partitionModulo;
    const partitionIndex = msg.partitionIndex;
    const useOpeningBook = msg.useOpeningBook ?? true;

    const bookMove = useOpeningBook ? lookupOpeningBook(board) : null;
    if (bookMove) {
      const response: WorkerResponse = {
        type: 'bestMove',
        requestId,
        move: bookMove,
        score: 0,
        depth: 0,
        nodes: 0,
      };
      self.postMessage(response);
      return;
    }

    const result = searcher.search(board, isRed, {
      maxDepth: depth,
      timeLimit,
      tuningProfile,
      partitionModulo,
      partitionIndex,
      onProgress: (d, n, s) => {
        const progress: WorkerResponse = {
          type: 'thinking',
          requestId,
          depth: d,
          nodes: n,
          score: s,
        };
        self.postMessage(progress);
      },
    });

    if (result.move) {
      const response: WorkerResponse = {
        type: 'bestMove',
        requestId,
        move: result.move,
        score: result.score,
        depth,
        nodes: result.nodes,
      };
      self.postMessage(response);
    } else {
      const response: WorkerResponse = {
        type: 'error',
        requestId,
        message: 'No legal moves found',
      };
      self.postMessage(response);
    }
  }
};
