/** Where the live site is. Share cards and the sitemap need full addresses. static/robots.txt has it too. */
export const siteUrl = 'https://mixed-chess-arts.mca-federation.workers.dev';
/** The AGPL asks the live site to offer its source. */
export const sourceUrl = 'https://github.com/mixed-chess-arts/mixed-chess-arts';
/** Shown in the privacy policy and the terms. */
export const contactEmail = 'mixedchessarts@proton.me';

export const discordUrl = 'https://discord.gg/7dsdcS5m85';

/**
 * Pages that may load the engine, given an address without its language. static/_headers sends them two
 * special headers, so keep the two lists the same. Links into and out of them need a full page load.
 */
export const usesEngine = (path: string): boolean => path.startsWith('/play/') || path === '/survival' || path === '/analysis';
