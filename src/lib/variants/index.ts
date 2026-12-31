import { antichess } from './antichess.ts';
import { atomic } from './atomic.ts';
import { chaturanga } from './chaturanga.ts';
import { chess } from './chess.ts';
import { janggi } from './janggi.ts';
import { shogi } from './shogi.ts';
import type { PlayableVariant } from './playable.ts';
import type { RulesPage } from './types.ts';
import { xiangqi } from './xiangqi.ts';

export { isPlayable, playable, variantEntries, type PlayableVariant } from './playable.ts';

export const rulesPages: { [V in PlayableVariant]: RulesPage<V> } = { atomic, antichess, chess, chaturanga, xiangqi, janggi, shogi };
