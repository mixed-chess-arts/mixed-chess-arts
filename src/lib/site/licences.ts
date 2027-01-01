import type { en } from '#lib/text/en.ts';

interface Work {
	/** Which words describe it, in en.ts. */
	id: keyof typeof en.licences.uses;
	name: string;
	url: string;
	licence: string;
	licenceUrl: string;
}

const gpl = { licence: 'GPL-3.0', licenceUrl: 'https://www.gnu.org/licenses/gpl-3.0.html' };

/** Other people's work on this site. docs/README.md lists it too. */
export const works: Work[] = [
	{ id: 'rules', name: 'ffish', url: 'https://github.com/fairy-stockfish/Fairy-Stockfish', ...gpl },
	{ id: 'board', name: 'chessgroundx', url: 'https://github.com/gbtami/chessgroundx', ...gpl },
	{ id: 'engine', name: 'Fairy-Stockfish', url: 'https://github.com/fairy-stockfish/fairy-stockfish.wasm', ...gpl },
	{
		id: 'puzzles',
		name: 'Lichess puzzle database',
		url: 'https://database.lichess.org/#puzzles',
		licence: 'CC0',
		licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/'
	},
	{
		id: 'font',
		name: 'Archivo',
		url: 'https://github.com/Omnibus-Type/Archivo',
		licence: 'SIL Open Font License 1.1',
		licenceUrl: 'https://openfontlicense.org/open-font-license-official-text/'
	},
	{
		id: 'characters',
		name: 'Noto Serif CJK',
		url: 'https://github.com/notofonts/noto-cjk',
		licence: 'SIL Open Font License 1.1',
		licenceUrl: 'https://openfontlicense.org/open-font-license-official-text/'
	},
	{
		id: 'pages',
		name: 'Svelte and SvelteKit',
		url: 'https://github.com/sveltejs',
		licence: 'MIT',
		licenceUrl: 'https://github.com/sveltejs/svelte/blob/main/LICENSE.md'
	}
];
