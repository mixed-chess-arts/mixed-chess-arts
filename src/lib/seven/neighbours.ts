import { variantIds, type VariantId } from '#lib/rules/types.ts';
import type { Badge } from './badge.ts';

/** What to try after each variant, nearest first. Change the order here. */
const neighbours: Record<VariantId, VariantId[]> = {
	chess: ['antichess', 'atomic', 'chaturanga', 'xiangqi', 'janggi', 'shogi'],
	antichess: ['atomic', 'chess', 'chaturanga', 'xiangqi', 'janggi', 'shogi'],
	atomic: ['antichess', 'chess', 'chaturanga', 'xiangqi', 'janggi', 'shogi'],
	chaturanga: ['chess', 'xiangqi', 'shogi', 'janggi', 'antichess', 'atomic'],
	xiangqi: ['janggi', 'shogi', 'chaturanga', 'chess', 'atomic', 'antichess'],
	janggi: ['xiangqi', 'shogi', 'chaturanga', 'chess', 'atomic', 'antichess'],
	shogi: ['xiangqi', 'janggi', 'chaturanga', 'chess', 'atomic', 'antichess']
};

/**
 * The best variant to play next: near the last one finished here, or else near the one played most
 * elsewhere. One never tried comes before one only played elsewhere. Null once all seven are finished here.
 * `first` is for someone who has tried nothing.
 */
export function nextVariant({ here, elsewhere }: Badge, first: VariantId): VariantId | null {
	const from = here.at(-1) ?? elsewhere[0];
	const order = from ? [...neighbours[from], from] : [first, ...variantIds];
	const left = order.filter((id) => !here.includes(id));
	return left.find((id) => !elsewhere.includes(id)) ?? left[0] ?? null;
}
