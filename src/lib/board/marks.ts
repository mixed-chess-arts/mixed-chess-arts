/** What to draw on top of a diagram. Squares are named as in `e4`. */
export interface Marks {
	/** A dashed line between two squares. */
	line?: [from: string, to: string];
	/** Thick frames, drawn through the middle of two opposite corner squares. */
	boxes?: [from: string, to: string][];
	/** Short words or numbers, centred on a square. */
	labels?: [square: string, text: string][];
	rings?: string[];
	/** Empty squares a piece can move to. */
	dots?: string[];
	/** On an empty square, or at the corner of a square with a piece. */
	crosses?: string[];
	/** The square where a capture exploded. */
	blast?: string;
	/** Pieces the blast removes, drawn faint. */
	gone?: string[];
}
