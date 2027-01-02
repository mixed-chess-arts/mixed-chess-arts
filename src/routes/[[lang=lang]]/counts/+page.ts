import { isOn, needs } from '#lib/site/switches.ts';
import type { PageLoad } from './$types';

export const prerender = isOn('seven');
export const load: PageLoad = () => needs('seven');
