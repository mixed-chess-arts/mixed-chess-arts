/**
 * Adds new puzzles to approved.json, if a video can be made of each, and then gives them days.
 *   node scripts/puzzles/add.ts <ready.json ...>
 * It needs no person, so everything a person would have caught has to be caught here or by the tests.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

interface Ready {
	id: string;
	variant: string;
}
const read = (path: string | URL): Ready[] => JSON.parse(readFileSync(path, 'utf8'));
const approved = new URL('../../puzzles/approved.json', import.meta.url);
const save = (list: Ready[]) => writeFileSync(approved, JSON.stringify(list, null, '\t') + '\n');

const before = read(approved);
const ours = new Set([...before, ...read(new URL('../../puzzles/puzzles.json', import.meta.url))].map(({ id }) => id));
const fresh = process.argv.slice(2).flatMap(read).filter(({ id }) => !ours.has(id) && ours.add(id));
save([...before, ...fresh]);
// This plays the whole answer in ffish, and proves that the first move beats every reply.
const good = fresh.filter(({ id }) => {
	const { status, stderr } = spawnSync('node', ['videos/prepare.ts', id], { cwd: new URL('../../', import.meta.url), encoding: 'utf8' });
	if (status !== 0) console.error(`${id} is left out: ${/Error: .*/.exec(stderr)?.[0] ?? stderr.slice(-300)}`);
	return status === 0;
});
save([...before, ...good]);
console.log(`Added ${good.length} of ${fresh.length}: ${JSON.stringify(good.reduce<Record<string, number>>((sum, { variant }) => ({ ...sum, [variant]: (sum[variant] ?? 0) + 1 }), {}))}`);
const { status } = spawnSync('node', ['scripts/puzzles/schedule.ts'], { cwd: new URL('../../', import.meta.url), stdio: 'inherit' });
process.exit(status ?? 1);
