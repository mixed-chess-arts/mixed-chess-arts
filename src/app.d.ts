import type { Text } from '#lib/text/en.ts';
import type { Lang } from '#lib/text/languages.ts';

// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	/** Whether to build the made-up test language too. Set in vite.config.ts. */
	const __TEST_LANGUAGE__: boolean;
	/** Whether every feature in site/switches.ts is on. Set in vite.config.ts. */
	const __ALL_ON__: boolean;
	/** The address of the server for challenge games. Set in vite.config.ts. */
	const __GAME_SERVER__: string;

	namespace App {
		// interface Error {}
		// interface Locals {}
		interface PageData {
			lang?: Lang;
			text?: Text;
		}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
