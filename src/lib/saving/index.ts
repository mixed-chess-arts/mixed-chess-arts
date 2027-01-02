/**
 * The only part of the site that keeps things in the browser. A browser may refuse, or have no room
 * left. Then the newest value is kept in memory, so it still holds until the visitor leaves the page.
 * Anything new kept here has to be in the privacy policy too: see text/privacy/.
 */
const unsaved = new Map<string, string | null>();

/** What was kept under this name, or null. Call it in the browser only, such as in onMount. */
export function recall(key: string): string | null {
	if (unsaved.has(key)) return unsaved.get(key)!;
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
}

/** Keeps a value. Returns false if it will be gone once the visitor leaves the page. */
export function keep(key: string, value: string): boolean {
	return change(key, value, () => localStorage.setItem(key, value));
}

/** Removes a value. Returns false if the browser may still have it next time. */
export function forget(key: string): boolean {
	return change(key, null, () => localStorage.removeItem(key));
}

function change(key: string, value: string | null, save: () => void): boolean {
	try {
		save();
		unsaved.delete(key);
		return true;
	} catch {
		unsaved.set(key, value);
		return false;
	}
}
