import type { BoardVariant } from '#lib/board/shapes.ts';
import antichess from '#lib/assets/symbols/antichess.svg';
import janggi from '#lib/assets/symbols/janggi.svg';
import shogi from '#lib/assets/symbols/shogi.svg';
import xiangqi from '#lib/assets/symbols/xiangqi.svg';
import atomic from '#lib/assets/symbols/atomic.svg';
import chaturanga from '#lib/assets/symbols/chaturanga.svg';
import chess from '#lib/assets/symbols/chess.svg';

/** Each variant's symbol, from design/symbols. TypeScript complains if a variant is missing. */
export const symbols: Record<BoardVariant, string> = { chess, antichess, atomic, chaturanga, xiangqi, janggi, shogi };
