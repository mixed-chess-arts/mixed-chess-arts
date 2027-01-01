import type { Puzzle } from './index.ts';

export type OpeningVariant = 'atomic' | 'xiangqi' | 'janggi' | 'shogi';
export type Opening = Pick<Puzzle, 'variant' | 'position' | 'solution'>;

/**
 * Where the home page starts: White to play, and one or two moves from winning. Each comes from a game
 * the computer played against itself. openings.test.ts asks ffish to check that only one first move wins.
 */
export const openings: Record<OpeningVariant, Opening> = {
	// The bishop takes the pawn beside the king.
	atomic: {
		variant: 'atomic',
		position: 'r1bqkb1r/ppp1pppp/2np1n2/8/2B5/N3P3/PPPP1PPP/R1BQK1NR w KQkq - 0 4',
		solution: ['c4f7']
	},
	// Gives up one rook so that the other can checkmate.
	xiangqi: {
		variant: 'xiangqi',
		position: '1n1akabcr/4r4/bC3R3/2p1p1p2/p7p/P4R3/2P1P1P1P/2N1B1NC1/4A4/2BA1K3 w - - 1 17',
		solution: ['f8f10', 'h10f10', 'f5f10']
	},
	// The same idea: the horse takes one rook, and lets the other in.
	janggi: {
		variant: 'janggi',
		position: 'rnR1aab2/3r5/1c1k2Cc1/4p3p/p4R3/3N5/P2P1PPP1/4C1N2/4K4/2BA1AB2 w - - 11 19',
		solution: ['c10c8', 'b10c8', 'f6f8']
	},
	// Two drops: a bishop, then a gold.
	shogi: {
		variant: 'shogi',
		position: 'ln1k3+B1/1rgs1s3/p1ppL2p1/1p2p1p1p/5N3/P1P1PPP2/1P1P3PP/3S1S1R1/LN1GKG2L[GPBn] w - - 1 16',
		solution: ['B@e8', 'd9c9', 'G@d9']
	}
};
