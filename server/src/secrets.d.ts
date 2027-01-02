/** Secrets Edward sets in Cloudflare with `npx wrangler secret put`. wrangler.jsonc can't hold them, so their types are here. */
interface Env {
	/** Opens the counts page. */
	COUNTS_KEY?: string;
}
