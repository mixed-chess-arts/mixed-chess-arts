/**
 * Turns a puzzle from puzzles/puzzles.json into everything the video needs: where each piece goes and
 * when, the arrows, rings, words and sounds. ffish makes every move, so drops, castling, promotions and
 * explosions come out right. Times are in beats of 0.625 seconds.
 *   node prepare.ts <puzzle id> > data/<puzzle id>.json
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import Module from 'ffish-es6';
import { parseMove } from '../src/lib/rules/moves.ts';
import { handsIn, piecesIn } from '../src/lib/rules/position.ts';
import { forces } from '../src/lib/rules/prove.ts';
import { en } from '../src/lib/text/en.ts';
import ja from '../src/lib/text/ja.ts';
import ko from '../src/lib/text/ko.ts';
import zhHans from '../src/lib/text/zh-hans.ts';
import { pieceName } from '../src/lib/text/pieces.ts';
import { langFor, screen } from './words.ts';

const id = process.argv[2];
const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
// Approved puzzles without a day yet can be tried out too. Their number is not the final one.
const list = [...read('../puzzles/puzzles.json'), ...read('../puzzles/approved.json')];
const number = list.findIndex((each: { id: string }) => each.id === id) + 1;
if (!number) throw new Error(`No puzzle ${id} in puzzles.json`);
const { variant, position, solution, date } = list[number - 1];
const lang = langFor(variant);
const say = screen[lang];
const called = (letter: string) => pieceName({ en, ja, ko, 'zh-hans': zhHans }[lang], variant, letter);
const ideas = lang === 'en' ? 'ideas.json' : 'ideas-native.json';
const written: string | undefined = read(ideas)[id];

const ffish = await Module({ wasmBinary: readFileSync(createRequire(import.meta.url).resolve('ffish-es6/ffish.wasm')) } as object);
new ffish.Board().delete();
const board = new ffish.Board(variant, position);

const games = { atomic: 'Atomic', antichess: 'Antichess', chess: 'Chess', chaturanga: 'Chaturanga', xiangqi: 'Xiangqi', janggi: 'Janggi', shogi: 'Shogi' };
const game = games[variant as keyof typeof games];
const rows = position.split(' ')[0].split('/').length;
const cols = rows > 8 ? 9 : 8;
const white = board.turn();
const names = { me: say.side(white ? 'white' : 'black'), them: say.side(white ? 'black' : 'white') };

/** The line written by hand if there is one, or else one made from what ffish counts. */
function reasonFor(): string {
	if (written?.trim()) return written;
	const legal: string[] = board.legalMoves().split(' ');
	const winners = legal.filter((uci) => {
		board.push(uci);
		const won = board.result(true) === (white ? '1-0' : '0-1');
		board.pop();
		return won;
	});
	board.push(solution[0]);
	const answers: string[] = board.legalMoves().split(' ').filter(Boolean);
	const facts = { check: board.isCheck(), replies: answers.length, mustTake: variant === 'antichess' && answers.every((uci) => board.isCapture(uci)) };
	board.pop();
	return say.why({ ...names, choices: legal.length, wins: solution.length === 1, onlyWin: winners.length === 1, ...facts });
}
const idea = reasonFor();

/** The solver is always at the bottom. */
const flip = !white;
const spot = (square: string): [number, number] => {
	const [x, y] = ['abcdefghi'.indexOf(square[0]), rows - Number(square.slice(1))];
	return flip ? [cols - 1 - x, rows - 1 - y] : [x, y];
};
/** ffish writes chaturanga's elephant and minister as a bishop and queen. The drawings have their own. */
const drawn = (letter: string) => (variant === 'chaturanga' ? letter.replace('b', 'e').replace('B', 'E').replace('q', 'm').replace('Q', 'M') : letter);

const own = Math.ceil(solution.length / 2);
/** When each move lands. */
const beats = solution.map((_: string, n: number) => (n === 0 ? 29.5 : n === 1 ? (own === 1 ? 33 : 36) : 41.5 + (n - 2) * 4.5));
// A reply that only takes the last piece in antichess needs less time.
if (solution.length % 2 === 0 && own > 1) beats[beats.length - 1] = beats[beats.length - 2] + 3.5;
const last: number = beats.at(-1)!;
const end = Math.min(last + 12.5, 64);

interface Piece {
	c: string;
	x: number;
	y: number;
	in: number;
	drop?: true;
	out?: number;
	ev: (number | string)[][];
	/** Promotion: what it becomes, and when. */
	turn?: [number, string][];
}
const onBoard = new Map<string, Piece>();
const pieces: Piece[] = [];
const put = (square: string, letter: string, beat: number, drop = false) => {
	const [x, y] = spot(square);
	const piece: Piece = { c: drawn(letter), x, y, in: beat, ev: [], ...(drop ? { drop: true } : {}) };
	pieces.push(piece);
	onBoard.set(square, piece);
};
for (const [square, letter] of piecesIn(position)) put(square, letter, -9);

const count = (letters: string[]) => [...'rbgsnlp'].filter((l) => letters.includes(l)).map((l) => [l, letters.filter((each) => each === l).length]);
const handsAt = (fen: string) => {
	const { white: w, black: b } = handsIn(fen);
	return { near: count(flip ? b : w), far: count(flip ? w : b) };
};
const hands: [number, ReturnType<typeof handsAt>][] = [[-9, handsAt(position)]];

const ring: number[][] = [];
const dash: [number, number, string][] = [];
const blast: number[][] = [];
const tags: [number, string][] = [];
/** [beat, how loud, left or right, whether it is an explosion] */
const hits: [number, number, number, boolean][] = [];
/** What must be on the board at each moment when nothing moves. The video checks itself against this. */
const expect: [number, string[]][] = [];
const settled = (beat: number, fen: string) =>
	expect.push([beat, [...piecesIn(fen)].map(([square, letter]) => `${drawn(letter)}@${spot(square)}`).sort()]);
settled(10, position);

const line = (from: string, to: string) => `M${spot(from).map((n) => n + 0.5).join(' ')}L${spot(to).map((n) => n + 0.5).join(' ')}`;
const titles: string[] = [];
const replies: number[] = [];

solution.forEach((uci: string, n: number) => {
	const beat = beats[n];
	const before = piecesIn(board.fen());
	const move = parseMove(uci);
	if (move.kind === 'pass') throw new Error('Passing is not drawn yet');
	const san = board.sanMove(uci).replace(/[+#]+$/, '').replace(/^H/, variant === 'shogi' ? '+B' : 'H').replace(/^D/, variant === 'shogi' ? '+R' : 'D');
	const takes = board.isCapture(uci);
	const mover = move.kind === 'drop' ? move.piece : before.get(move.from)!;
	const name = called(mover);
	const promotes = move.kind === 'move' && uci.endsWith('+');
	board.push(uci);
	const fen = board.fen();
	const now = piecesIn(fen);
	const over = n === solution.length - 1;
	if (over && board.numberLegalMoves() > 0) throw new Error('The solution does not end the game');
	replies.push(board.numberLegalMoves());

	const turnNumber = Math.floor(n / 2) + 1;
	const prefix = white ? (n % 2 ? `${turnNumber}...` : `${turnNumber}.`) : n % 2 ? `${turnNumber + 1}.` : `${turnNumber}...`;
	tags.push([beat - 1, `${prefix} ${say.tag?.(name, move.to, move.kind === 'drop' ? 'drop' : promotes ? 'promote' : 'move') ?? san}${over ? '#' : board.isCheck() ? '+' : ''}`]);
	const castled = /^O-O/.test(san);
	titles.push(castled ? 'Castles' : move.kind === 'drop' ? say.drop(name, move.to) : say[takes ? 'takes' : 'moves'](name, move.to, promotes));

	const [x, y] = spot(move.to);
	const gone: [string, Piece][] = [];
	if (move.kind === 'drop') put(move.to, white === (n % 2 === 0) ? mover.toUpperCase() : mover, beat, true);
	else {
		const piece = onBoard.get(move.from)!;
		const victim = onBoard.get(move.to);
		if (victim) victim.out = beat;
		piece.ev.push(takes ? [beat, x, y, 'cap'] : [beat, x, y]);
		onBoard.delete(move.from);
		onBoard.set(move.to, piece);
		const became = now.get(move.to);
		if (became && became !== mover) (piece.turn ??= []).push([beat, drawn(became)]);
		dash.push([beat - 2, beat + 0.3, line(move.from, move.to)]);
	}
	ring.push([beat - 1.8, beat + 0.5, x, y]);
	// Whatever else ffish removed: exploded, or taken in passing. Whatever else is new: a castled rook.
	for (const [square, piece] of onBoard) if (!now.has(square)) gone.push([square, piece]);
	for (const [square, letter] of now) {
		if (onBoard.has(square)) continue;
		const at = gone.findIndex(([, piece]) => piece.c === drawn(letter));
		if (at < 0) throw new Error(`Nothing could have moved to ${square}`);
		const [[from, piece]] = gone.splice(at, 1);
		piece.ev.push([beat, ...spot(square)]);
		onBoard.delete(from);
		onBoard.set(square, piece);
	}
	for (const [square, piece] of gone) {
		piece.out = beat;
		onBoard.delete(square);
	}
	const explodes = variant === 'atomic' && takes;
	if (explodes) blast.push([beat, x, y]);
	hits.push([beat, explodes ? 0.3 : takes ? 0.18 : 0.09, (x - (cols - 1) / 2) * 0.08, explodes]);
	// A dropped piece leaves the hand as it starts to appear on the board.
	hands.push([move.kind === 'drop' ? beat - 0.3 : beat, handsAt(fen)]);
	settled(beat + 1.8, fen);
});

// How it ended.
const final = board.fen();
const left = piecesIn(final);
const isWhite = (letter: string) => letter === letter.toUpperCase();
const king = [...left].find(([, letter]) => letter === (white ? 'k' : 'K'))?.[0];
let ending: [string, string];
if (variant === 'antichess') {
	const mine = [...left.values()].filter((letter) => isWhite(letter) === white).length;
	ending = mine ? ['No moves left', `${names.me} is stuck. In antichess, that wins.`] : ['Nothing left', `${names.me} has lost every piece. In antichess, that wins.`];
} else if (!king) {
	ending = ['The king explodes', `The blast reaches ${names.them}'s king, so ${names.me} wins.`];
} else {
	ending = [say.checkmate, say.noWayOut(names.them, called(white ? 'k' : 'K'))];
	ring.push([last + 0.7, end, ...spot(king)]);
	// Point from each piece giving check: without it, there would be no check.
	for (const [square, letter] of left) {
		if (isWhite(letter) !== white || letter.toLowerCase() === 'k') continue;
		const grid = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, f) => {
			const at = 'abcdefghi'[f] + (rows - r);
			return at === square ? '1' : (left.get(at) ?? '1');
		}).join('').replace(/1+/g, (gap) => String(gap.length))).join('/');
		const without = new ffish.Board(variant, [grid + (/\[.*\]/.exec(final)?.[0] ?? ''), ...final.split(' ').slice(1)].join(' '));
		if (!without.isCheck()) dash.push([last + 1.5, end, line(square, king)]);
		without.delete();
	}
}
board.delete();

// The first move must beat every reply, since the video says so.
const check = new ffish.Board(variant, position);
if (!forces(check, solution[0], own)) throw new Error('The first move does not force a win');
check.delete();

const goal = say.goal(variant, own);
/** One rule that someone new to the variant needs for this puzzle. People know their own country's game. */
const rule: Record<string, string> = {
	atomic: 'Captures explode. Blow up the king to win.',
	antichess: 'Lose all your pieces to win. If you can take, you must.',
	chaturanga: 'Soldiers move like pawns, but never two squares.'
};
const firstMove = parseMove(solution[0]);
const firstPiece = firstMove.kind === 'drop' ? firstMove.piece : piecesIn(position).get(firstMove.kind === 'move' ? firstMove.from : '')!;
const firstName = called(firstPiece);
const inHand = firstMove.kind === 'drop';
if (firstMove.kind === 'move') ring.push([20.8, 27.4, ...spot(firstMove.from)]);
const handRing = firstMove.kind === 'drop' ? [20.8, 27.4, firstMove.piece] : null;

type Small = [number, number, string];
const question: Small[] = rule[variant]
	? [[-3, 8, say.toMove(names.me)], [8, 15, rule[variant]], [15, 20.2, say.pause]]
	: [[-3, 12, say.toMove(names.me)], [12, 20.2, say.pause]];
const text: [number, number, string, Small[]][] = [
	[-3, 20.2, goal, question],
	[20.2, 27.8, inHand ? say.captured(firstName) : say.lookAt(firstName), [[0.6, 7.6, say.onlyOne(goal)]]]
];
const replied = replies[0] === 1 ? say.oneReply(names.them) : say.allLose(names.them);
const finish = last - 0.6;
if (own === 1) text.push([27.8, last + 6.5, ending[0], [[0.6, last + 6.5 - 27.8, idea]]]);
else {
	const second = own === 3 ? beats[2] - 1.6 : finish;
	text.push([27.8, second, titles[0], [[0.6, second - 27.8 - 3.6, idea], [second - 27.8 - 3.6, second - 27.8, replied]]]);
	if (own === 3) text.push([second, finish, titles[2], [[0.6, finish - second, replies[2] === 1 ? say.oneReply(names.them) : say.nothingStops(names.them)]]]);
	text.push([finish, last + 6.5, ending[0], [[0.8, last + 6.5 - finish, ending[1]]]]);
}
text.push([last + 6.5, 99, say.found, [[0.4, 50, say.howLong]]]);

process.stdout.write(JSON.stringify({ id, game, lang, name: say.name, label: say.number(number), variant, date, flip, cols, rows, think: [4, 20], end, pieces, hands: variant === 'shogi' ? hands : null, handRing, ring, dash, blast, tags, hits, text, expect }) + '\n', () => process.exit(0));
