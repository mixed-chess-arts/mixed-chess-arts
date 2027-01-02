import type { VariantId } from '#lib/rules/types.ts';
import type { Lang } from '#lib/text/languages.ts';

/** The languages the rules videos are made in. */
type VideoLang = 'en' | 'zh-hans' | 'ja' | 'ko' | 'vi';

/** The rules videos on the Mixed Chess Arts YouTube channel. Each needs a picture in assets/videos. */
export const videos: Record<VariantId, Record<VideoLang, string>> = {
	chess: { en: 'PS3HObuszII', 'zh-hans': 'cn3wU_3NwiI', ja: 'HTwPYx3LPZI', ko: 'fri5pgU0sj4', vi: 'eOXCWn9aGFE' },
	antichess: { en: 'InpO7-DfApU', 'zh-hans': '7Xjj-yUGU4c', ja: '0xCU0sJkmG4', ko: 'OATJDOPeVlM', vi: 'HbuRqTZ4Bew' },
	atomic: { en: 'q-BrlAWd2ZA', 'zh-hans': 'afDIon6U0i0', ja: 'EJapJFLBY2k', ko: '9KNKgII32KY', vi: 'nHh8VglrzT8' },
	chaturanga: { en: 'eg90yzQbEQQ', 'zh-hans': 'DzO0WQ77mfk', ja: 'HFQWE665m18', ko: 'W3FEhIuUqZo', vi: '5kPFCv0u7kI' },
	xiangqi: { en: 'qcFH-f9Llu4', 'zh-hans': 'UgG0JylhZC8', ja: 'eRP8hnxZQag', ko: 'KBQlbqDzUWs', vi: '7mYEHJnfLCQ' },
	janggi: { en: 'PS_ATmOBLMA', 'zh-hans': 'dL8p2IjFonA', ja: '3AKHvNZIlIc', ko: '_MlKkSQHhjo', vi: 'THiWBTcbDIc' },
	shogi: { en: 'E-0SfI_NfUE', 'zh-hans': 'hnGdjAz80Gc', ja: 'yYgPv9_u_fI', ko: 'pxcOpCprBII', vi: 'EBSbWt-5Qvk' }
};

/** Languages with no video of their own. The video's title in their text files says which language it is in. */
const instead: Partial<Record<Lang, VideoLang>> = { 'zh-hant': 'zh-hans', 'en-xa': 'en' };

/** The still pictures, kept on this site so that YouTube hears nothing until someone plays the video. */
const pictures = import.meta.glob<string>('../assets/videos/*.webp', { query: '?url&no-inline', import: 'default', eager: true });

export function videoFor(variant: VariantId, lang: Lang): { id: string; picture: string } {
	const made = instead[lang] ?? (lang as VideoLang);
	return { id: videos[variant][made], picture: pictures[`../assets/videos/${variant}.${made}.webp`] };
}
