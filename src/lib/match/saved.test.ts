import { expect, it } from 'vitest';
import { afterMove, newClock } from '#lib/games/clock.ts';
import { join, newMatch } from './match.ts';
import { readPractice, writePractice } from './saved.ts';

const person = (name: string) => ({ id: name, name, account: null });
const match = join(newMatch(person('you'), 'you', 0), person('computer'), 'computer', () => true, 0)!;

it('comes back as it was', () => {
	expect(readPractice(writePractice({ match, level: 2, playing: null }, 0))).toEqual({ match, level: 2, playing: null });
});

it('saves a running clock stopped, so that no time passes while the page is closed', () => {
	const bout = { kind: 'full', white: 'host', tossed: true, game: 'g', result: null, winner: null, record: null } as const;
	const picks = { pick: 'xiangqi', reserve: 'shogi' } as const;
	const playing = { ...match, bans: { host: 'atomic', guest: 'chess' }, picks: { host: picks, guest: picks }, rounds: [{ variant: 'xiangqi', pickedBy: 'both', reserve: false, chooser: null, bouts: [bout], winner: null }] } as const;
	const clock = afterMove(afterMove(newClock(10, 5), 'white', 0), 'black', 0);
	const saved = readPractice(writePractice({ match: playing, level: 0, playing: { choosing: null, moves: ['a1a2', 'a10a9'], clock } }, 60_000))!;
	expect(saved.playing!.clock).toMatchObject({ since: null, running: 'white', left: { white: 9 * 60_000, black: 10 * 60_000 } });
});

it('reads nothing that makes no sense', () => {
	for (const text of [null, '', 'null', '{}', '{"version":2}', '{"version":1,"match":{"version":1},"level":0}', JSON.stringify({ version: 1, match, level: 0, playing: {} })]) expect(readPractice(text), String(text)).toBeNull();
});
