/**
 * Signs in to YouTube once, and puts the three keys in GitHub's "youtube" environment. It never shows or
 * saves them. It also finds the playlist the videos go in, and puts its id there.
 * It asks to manage the channel, the smallest permission that can add to a playlist. Uploading alone is not enough.
 *   node login.ts ~/Downloads/client_secret_....json
 * The file is the one Google gives for a "Desktop app". Git ignores it while its name starts with client_secret.
 */
import { spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';

export const scope = 'https://www.googleapis.com/auth/youtube';
export const playlistTitle = 'Chess Puzzles';

/** The address to sign in at, and what to check and send when Google answers. */
export function begin(clientId: string, redirect: string) {
	const verifier = randomBytes(48).toString('base64url');
	const state = randomBytes(24).toString('base64url');
	const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
	url.search = new URLSearchParams({
		client_id: clientId,
		redirect_uri: redirect,
		response_type: 'code',
		scope,
		state,
		code_challenge: createHash('sha256').update(verifier).digest('base64url'),
		code_challenge_method: 'S256',
		access_type: 'offline',
		prompt: 'consent'
	}).toString();
	return { url: url.toString(), state, verifier };
}

/** The code in Google's answer. Throws if it is not the answer to our question. */
export function codeFrom(answer: URLSearchParams, state: string): string {
	if (answer.get('state') !== state) throw new Error('That answer was not for this sign-in.');
	const code = answer.get('code');
	if (!code) throw new Error(`Google said no: ${answer.get('error') ?? 'no reason given'}`);
	return code;
}

/** The channel's playlist with our title. Throws unless there is exactly one. */
export async function findPlaylist(access: string, api = 'https://www.googleapis.com/youtube/v3/playlists'): Promise<{ id: string; channel: string }> {
	const found: { id: string; channel: string }[] = [];
	let pageToken = '';
	do {
		const query = new URLSearchParams({ part: 'snippet', mine: 'true', maxResults: '50', ...(pageToken && { pageToken }) });
		const response = await fetch(`${api}?${query}`, { headers: { authorization: `Bearer ${access}` } });
		if (!response.ok) throw new Error(`Looking for the playlist failed: ${response.status} ${(await response.text()).slice(0, 500)}`);
		const page = (await response.json()) as { nextPageToken?: string; items?: { id: string; snippet: { title: string; channelTitle: string } }[] };
		for (const { id, snippet } of page.items ?? []) {
			if (snippet.title.trim().toLowerCase() === playlistTitle.toLowerCase()) found.push({ id, channel: snippet.channelTitle });
		}
		pageToken = page.nextPageToken ?? '';
	} while (pageToken);
	if (found.length !== 1) throw new Error(`That channel has ${found.length} playlists called "${playlistTitle}", and it needs exactly one. Did you choose the right channel?`);
	return found[0];
}

/** The value goes in through standard input, so that it is never in the list of running programs. */
function setSecret(name: string, value: string): void {
	const { status, stderr } = spawnSync('gh', ['secret', 'set', name, '--env', 'youtube'], { input: value, encoding: 'utf8' });
	if (status !== 0) throw new Error(`GitHub did not take ${name}: ${stderr}`);
	console.log(`${name} is in GitHub.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	if (!process.argv[2]) throw new Error('Give the client_secret file that Google let you download.');
	const client = JSON.parse(readFileSync(process.argv[2], 'utf8')).installed;
	if (!client) throw new Error('That file is not for a "Desktop app". Make a client of that type.');
	if (spawnSync('gh', ['auth', 'status']).status !== 0) throw new Error('Sign in to GitHub first: gh auth login');

	const server = createServer();
	await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
	const redirect = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
	const { url, state, verifier } = begin(client.client_id, redirect);
	console.log(`Open this in your browser, and choose the Mixed Chess Arts channel:\n\n${url}\n\nWaiting for up to 10 minutes.`);

	const code = await new Promise<string>((resolve, reject) => {
		const late = setTimeout(() => reject(new Error('Nobody signed in. Run it again.')), 600_000);
		server.on('request', (request, response) => {
			const asked = new URL(request.url ?? '/', redirect);
			if (!asked.searchParams.has('state')) return void response.writeHead(404).end();
			clearTimeout(late);
			response.setHeader('content-type', 'text/plain');
			try {
				const found = codeFrom(asked.searchParams, state);
				response.end('Done. You can close this tab.');
				resolve(found);
			} catch (error) {
				response.end('That did not work. Look in the terminal.');
				reject(error);
			}
		});
	}).finally(() => server.close());

	const response = await fetch('https://oauth2.googleapis.com/token', {
		method: 'POST',
		body: new URLSearchParams({ client_id: client.client_id, client_secret: client.client_secret, code, code_verifier: verifier, grant_type: 'authorization_code', redirect_uri: redirect })
	});
	const answer = (await response.json()) as { access_token?: string; refresh_token?: string; scope?: string; error?: string };
	if (!response.ok || !answer.refresh_token || !answer.access_token) throw new Error(`Google gave no key: ${answer.error ?? response.status}`);
	if (answer.scope !== scope) throw new Error('Permission to manage the channel was not ticked. Run it again and tick it.');

	// Before the keys, so that the wrong channel changes nothing.
	const { id, channel } = await findPlaylist(answer.access_token);
	console.log(`Signed in to the channel "${channel}".`);
	setSecret('YOUTUBE_CLIENT_ID', client.client_id);
	setSecret('YOUTUBE_CLIENT_SECRET', client.client_secret);
	setSecret('YOUTUBE_REFRESH_TOKEN', answer.refresh_token);
	const { status, stderr } = spawnSync('gh', ['variable', 'set', 'YOUTUBE_PLAYLIST', '--env', 'youtube', '--body', id], { encoding: 'utf8' });
	if (status !== 0) throw new Error(`GitHub did not take the playlist: ${stderr}`);
	console.log(`\nAll set. Videos will go in the playlist "${playlistTitle}". This did not turn uploading on or off.`);
	process.exit(0);
}
