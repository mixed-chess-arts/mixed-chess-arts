import type { AnalysisText } from './analysis/en.ts';
import type { ChallengeText } from './challenge/en.ts';
import { withFallback, type Lang } from './languages.ts';
import type { PrivacyText } from './privacy/en.ts';
import type { SevenText } from './seven/en.ts';
import type { SurvivalText } from './survival/en.ts';

// Words that only one feature uses. Each feature has a folder with a file for every language, so people
// building different features never change the same file, and other pages never load the words.

interface Features {
	analysis: AnalysisText;
	challenge: ChallengeText;
	/** The privacy policy. */
	privacy: PrivacyText;
	/** The badge and the passport. */
	seven: SevenText;
	survival: SurvivalText;
}

const files = import.meta.glob<{ default: object }>('./{analysis,challenge,privacy,seven,survival}/*.ts');

/** The words of one feature, for the `load` in its `+page.ts`. Uses English wherever a language has nothing. */
export async function loadFeature<F extends keyof Features>(feature: F, lang: Lang): Promise<Features[F]> {
	const read = async (name: string) => (await files[`./${feature}/${name}.ts`]()).default as Features[F];
	const english = await read('en');
	if (lang === 'en') return english;
	if (__TEST_LANGUAGE__ && lang === 'en-xa') return (await import('./fake.ts')).fake(english) as Features[F];
	return withFallback(await read(lang), english);
}
