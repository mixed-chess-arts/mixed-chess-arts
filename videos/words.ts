/**
 * Every word in a puzzle Short, and in its title and description on YouTube. Xiangqi, shogi and janggi
 * are in the language of the country they come from, and the rest are in English. Game terms come from
 * docs/glossary.md, and piece names from the website's own language files.
 */
export type VideoLang = 'en' | 'zh-hans' | 'ja' | 'ko';
const native: Record<string, VideoLang> = { xiangqi: 'zh-hans', shogi: 'ja', janggi: 'ko' };
export const langFor = (variant: string): VideoLang => native[variant] ?? 'en';
/** What YouTube and web pages call each language. */
export const tagOf: Record<VideoLang, string> = { en: 'en', 'zh-hans': 'zh-CN', ja: 'ja', ko: 'ko' };

type Side = 'white' | 'black';
interface Screen {
	/** The variant's name beside the symbol. Empty keeps the English one. */
	name: string;
	number(n: number): string;
	goal(variant: string, moves: number): string;
	side(side: Side): string;
	toMove(side: string): string;
	pause: string;
	lookAt(piece: string): string;
	captured(piece: string): string;
	onlyOne(goal: string): string;
	drop(piece: string, to: string): string;
	takes(piece: string, to: string, promotes: boolean): string;
	moves(piece: string, to: string, promotes: boolean): string;
	/** The move in the black box. English uses ffish's letters. */
	tag?(piece: string, to: string, kind: 'drop' | 'promote' | 'move'): string;
	oneReply(them: string): string;
	allLose(them: string): string;
	nothingStops(them: string): string;
	checkmate: string;
	noWayOut(them: string, king: string): string;
	/** Why the first move works, for a puzzle with no line of its own. Only says what ffish counted. */
	why(facts: Facts): string;
	found: string;
	howLong: string;
}

export interface Facts {
	me: string;
	them: string;
	/** How many moves the solver can choose from. */
	choices: number;
	/** Whether the first move ends the game, and whether no other move does. */
	wins: boolean;
	onlyWin: boolean;
	check: boolean;
	/** How many replies there are, and whether every one is a capture, which antichess forces. */
	replies: number;
	mustTake: boolean;
}

const count = ['', 'one', 'two', 'three'];
const isWin = (variant: string) => variant === 'atomic' || variant === 'antichess';
/** Adds the Korean particle that fits the word's last sound. */
const last = (word: string) => (word.charCodeAt(word.length - 1) - 0xac00) % 28;
const object = (word: string) => word + (last(word) ? '을' : '를');
const using = (word: string) => word + (last(word) && last(word) !== 8 ? '으로' : '로');

export const screen: Record<VideoLang, Screen> = {
	en: {
		name: '',
		number: (n) => `Puzzle ${n}`,
		goal: (variant, moves) => `${isWin(variant) ? 'Win' : 'Checkmate'} in ${count[moves]}`,
		side: (side) => (side === 'white' ? 'White' : 'Black'),
		toMove: (side) => `${side} to move. What do you play first?`,
		pause: 'Pause if you want longer.',
		lookAt: (piece) => `Look at the ${piece}`,
		captured: (piece) => `The captured ${piece}`,
		onlyOne: () => 'Only one first move wins in time.',
		drop: (piece, to) => `Drop the ${piece} on ${to}`,
		takes: (piece, to) => `${piece[0].toUpperCase() + piece.slice(1)} takes ${to}`,
		moves: (piece, to) => `${piece[0].toUpperCase() + piece.slice(1)} to ${to}`,
		oneReply: (them) => `${them} has only one reply.`,
		allLose: (them) => `${them}'s other replies all lose too.`,
		nothingStops: (them) => `Nothing ${them} plays can stop the next move.`,
		checkmate: 'Checkmate',
		noWayOut: (them) => `${them}'s king has no way out.`,
		why({ me, them, choices, wins, onlyWin, check, replies, mustTake }) {
			if (wins) return `${me} has ${choices} legal moves. ${onlyWin ? 'Only this one' : 'This one'} wins at once.`;
			if (mustTake) return replies === 1 ? `${them} has to take. There is no other legal move.` : `${them} has to take. Every legal move is a capture.`;
			if (check) return replies === 1 ? `It's check, so ${them} has to answer it.` : `It's check, and ${them} has only ${replies} legal moves.`;
			return replies === 1 ? `It leaves ${them} just one legal move.` : `${them} has ${replies} legal moves now, and none of them helps.`;
		},
		found: 'Did you find it?',
		howLong: 'Tell me how long it took you.'
	},
	'zh-hans': {
		name: '象棋',
		number: (n) => `谜题 ${n}`,
		goal: (_, moves) => `${['', '一', '两', '三'][moves]}步杀`,
		side: (side) => (side === 'white' ? '白方' : '黑方'),
		toMove: (side) => `${side}先走。第一步怎么走？`,
		pause: '想多看一会儿，可以先暂停。',
		lookAt: (piece) => `关键是${piece}`,
		captured: (piece) => `关键是${piece}`,
		onlyOne: (goal) => `能${goal}的第一步只有一种。`,
		drop: (piece, to) => `${piece}打入 ${to}`,
		takes: (piece, to) => `${piece}吃 ${to}`,
		moves: (piece, to) => `${piece}到 ${to}`,
		tag: (piece, to) => `${piece} ${to}`,
		oneReply: (them) => `${them}只有一种应法。`,
		allLose: (them) => `${them}换别的应法也会输。`,
		nothingStops: (them) => `${them}怎么走都挡不住下一步。`,
		checkmate: '将死',
		noWayOut: (them, king) => `${them}的${king}无路可逃。`,
		why({ me, them, choices, wins, onlyWin, check, replies }) {
			if (wins) return `${me}有 ${choices} 种走法，${onlyWin ? '只有这一种' : '这一种'}能马上赢。`;
			if (check) return replies === 1 ? `这步将军，${them}必须应将。` : `这步将军，${them}只有 ${replies} 种走法。`;
			return replies === 1 ? `这步不将军，但${them}只剩一种走法。` : `这步不将军，但${them}的 ${replies} 种走法都没有用。`;
		},
		found: '你找到了吗？',
		howLong: '用了多久？留言告诉我。'
	},
	ja: {
		name: '将棋',
		number: (n) => `問題 ${n}`,
		goal: (_, moves) => `${moves * 2 - 1}手詰め`,
		side: (side) => (side === 'white' ? '白' : '黒'),
		toMove: (side) => `${side}の番です。最初の一手は？`,
		pause: 'じっくり考えるなら、一時停止してください。',
		lookAt: (piece) => `注目は${piece}`,
		captured: (piece) => `注目は持ち駒の${piece}`,
		onlyOne: (goal) => `${goal}になる初手は一つだけです。`,
		drop: (piece, to) => `${to} に${piece}を打つ`,
		takes: (piece, to, promotes) => `${piece}で ${to} を取${promotes ? 'って成る' : 'る'}`,
		moves: (piece, to, promotes) => (promotes ? `${piece}が ${to} で成る` : `${piece}を ${to} へ`),
		tag: (piece, to, kind) => `${piece}${{ drop: '打', promote: '成', move: '' }[kind]} ${to}`,
		oneReply: (them) => `${them}の応手は一つだけです。`,
		allLose: (them) => `${them}はほかの手でも負けます。`,
		nothingStops: (them) => `${them}が何を指しても、次の手は防げません。`,
		checkmate: '詰み',
		noWayOut: (them, king) => `${them}の${king}に逃げ場はありません。`,
		why({ me, them, choices, wins, onlyWin, check, replies }) {
			if (wins) return `${me}の指せる手は${choices}通り。すぐに勝てるのは${onlyWin ? 'この手だけ' : 'この手'}です。`;
			if (check) return replies === 1 ? `王手なので、${them}は受けるしかありません。` : `王手です。${them}の指せる手は${replies}通りしかありません。`;
			return replies === 1 ? `王手ではありませんが、${them}の指せる手は一つだけです。` : `王手ではありませんが、${them}の${replies}通りの手はどれも負けです。`;
		},
		found: '解けましたか？',
		howLong: '何秒かかったか、コメントで教えてください。'
	},
	ko: {
		name: '장기',
		number: (n) => `퍼즐 ${n}`,
		goal: (_, moves) => `${moves}수 외통`,
		side: (side) => (side === 'white' ? '백' : '흑'),
		toMove: (side) => `${side} 차례입니다. 첫 수는?`,
		pause: '더 생각하려면 잠시 멈추세요.',
		lookAt: (piece) => `${piece}에 주목`,
		captured: (piece) => `잡은 ${piece}에 주목`,
		onlyOne: (goal) => `${goal}이 되는 첫 수는 하나뿐입니다.`,
		drop: (piece, to) => `${object(piece)} ${to}에 놓기`,
		takes: (piece, to) => `${using(piece)} ${to} 잡기`,
		moves: (piece, to) => `${object(piece)} ${to}에`,
		tag: (piece, to) => `${piece} ${to}`,
		oneReply: (them) => `${them}의 응수는 하나뿐입니다.`,
		allLose: (them) => `${them}이 다르게 두어도 집니다.`,
		nothingStops: (them) => `${them}이 무엇을 두어도 다음 수를 막을 수 없습니다.`,
		checkmate: '외통',
		noWayOut: (them) => `${them}의 왕은 피할 곳이 없습니다.`,
		why({ me, them, choices, wins, onlyWin, check, replies }) {
			if (wins) return `${me}이 둘 수 있는 수는 ${choices}가지. 바로 이기는 수는 ${onlyWin ? '이것뿐입니다' : '이것입니다'}.`;
			if (check) return replies === 1 ? `장군이므로 ${them}은 멍군을 해야 합니다.` : `장군입니다. ${them}이 둘 수 있는 수는 ${replies}가지뿐입니다.`;
			return replies === 1 ? `장군은 아니지만, ${them}이 둘 수 있는 수는 하나뿐입니다.` : `장군은 아니지만, ${them}의 ${replies}가지 수가 모두 집니다.`;
		},
		found: '찾으셨나요?',
		howLong: '얼마나 걸렸는지 댓글로 알려 주세요.'
	}
};

const names: Record<string, { short: string; long: string; about: string; tag: string }> = {
	atomic: { short: 'Atomic chess', long: 'Atomic chess', about: 'In atomic chess every capture explodes. Blow up the enemy king and you win.', tag: '#atomicchess' },
	antichess: { short: 'Antichess', long: 'Antichess', about: 'In antichess you win by losing all your pieces, and if you can take, you must.', tag: '#antichess' },
	chess: { short: 'Chess', long: 'Chess', about: 'This one comes from a real game.', tag: '#chesspuzzle' },
	chaturanga: { short: 'Chaturanga', long: 'Chaturanga (ancient Indian chess)', about: 'Chaturanga is the old Indian game that chess grew from.', tag: '#chaturanga' },
	xiangqi: { short: 'Xiangqi', long: 'Xiangqi (Chinese chess)', about: 'Xiangqi is Chinese chess. The pieces sit on the lines, and a river runs across the middle.', tag: '#xiangqi' },
	janggi: { short: 'Janggi', long: 'Janggi (Korean chess)', about: 'Janggi is Korean chess. The king and his guards never leave the palace.', tag: '#janggi' },
	shogi: { short: 'Shogi', long: 'Shogi (Japanese chess)', about: 'Shogi is Japanese chess. Pieces you capture can come back on your side.', tag: '#shogi' }
};

/** Several ways to say each part. Each video takes the next one, so that no two in a row sound the same. */
interface Post {
	titles: string[];
	openings: string[];
	/** What the variant is. Nobody needs telling about their own country's game. */
	about: string;
	endings: string[];
	tag: string;
}

const posts: Record<VideoLang, (side: string, goal: string, variant: string) => Post> = {
	en(side, capital, variant) {
		const { short, long, about, tag } = names[variant];
		const goal = capital.toLowerCase();
		/** "a win in two", but "checkmate in two". */
		const aGoal = isWin(variant) ? `a ${goal}` : goal;
		return {
			titles: [
				`Can you find the ${goal}? ${long}`,
				`${long} puzzle: ${side} to move and win`,
				`One move forces ${aGoal}. Can you see it? ${short} puzzle`,
				`10 seconds to solve this. ${long}`,
				`${short}: what would you play as ${side}?`,
				`${long} puzzle, ${goal}`
			],
			openings: [
				`${side} to move. There is a forced ${goal}, and only one first move does it in time.`,
				`You are ${side}. Find the move that forces ${aGoal}.`,
				`Ten seconds on the clock, ${side} to move, ${goal}. Pause if you want longer.`,
				`How fast can you see it? ${side} to move, ${goal}.`
			],
			about,
			endings: [
				'Did you find it? Tell me how long it took.',
				'What was the first move you looked at?',
				'Which variant should I do more of?',
				'Did you see it before the clock ran out?',
				'If you found a different move, tell me which.'
			],
			tag
		};
	},
	'zh-hans': (side, goal) => ({
		titles: [
			`你能找到${goal}吗？象棋谜题`,
			`象棋谜题：${side}先走，怎么赢？`,
			`只有一种第一步能${goal}，你看得出来吗？象棋谜题`,
			'10 秒解开这道象棋谜题',
			`象棋：如果你是${side}，会怎么走？`,
			`象棋谜题：${goal}`
		],
		openings: [
			`${side}先走，可以${goal}。能做到的第一步只有一种。`,
			`你是${side}。找出能${goal}的第一步。`,
			`限时 10 秒，${side}先走，${goal}。想多看一会儿，可以先暂停。`,
			`你多快能看出来？${side}先走，${goal}。`
		],
		about: '',
		endings: ['你找到了吗？留言告诉我用了多久。', '你最先想到的是哪一步？', '还想看哪种棋的谜题？', '你在时间到之前看出来了吗？', '如果你找到了别的走法，留言告诉我。'],
		tag: '#象棋'
	}),
	ja: (side, goal) => ({
		titles: [
			`${goal}、見つけられますか？ 将棋の問題`,
			`将棋の問題：${side}の番、勝つ手は？`,
			`正解の初手は一つだけ。${goal}、解けますか？ 将棋の問題`,
			'10秒で解けますか？ 将棋の問題',
			`将棋：あなたが${side}なら、どう指しますか？`,
			`将棋の問題：${goal}`
		],
		openings: [
			`${side}の番で、${goal}です。正解の初手は一つだけです。`,
			`あなたは${side}です。${goal}になる初手を見つけてください。`,
			`制限時間は10秒。${side}の番で、${goal}です。じっくり考えるなら、一時停止してください。`,
			`どれだけ早く見つけられますか？ ${side}の番で、${goal}です。`
		],
		about: '',
		endings: ['解けましたか？ 何秒かかったか、コメントで教えてください。', '最初に考えた手は何でしたか？', 'ほかにどの種目の問題が見たいですか？', '時間内に見つけられましたか？', '別の手を見つけたら、コメントで教えてください。'],
		tag: '#将棋'
	}),
	ko: (side, goal) => ({
		titles: [
			`${goal}, 찾을 수 있나요? 장기 퍼즐`,
			`장기 퍼즐: ${side} 차례, 이기는 수는?`,
			`정답인 첫 수는 하나뿐. ${goal}, 보이시나요? 장기 퍼즐`,
			'10초 안에 풀어 보세요. 장기 퍼즐',
			`장기: 당신이 ${side}이라면 어떻게 두시겠어요?`,
			`장기 퍼즐: ${goal}`
		],
		openings: [
			`${side} 차례이고, ${goal}입니다. 정답인 첫 수는 하나뿐입니다.`,
			`당신은 ${side}입니다. ${goal}이 되는 첫 수를 찾아보세요.`,
			`제한 시간은 10초. ${side} 차례이고, ${goal}입니다. 더 생각하려면 잠시 멈추세요.`,
			`얼마나 빨리 찾을 수 있나요? ${side} 차례이고, ${goal}입니다.`
		],
		about: '',
		endings: ['찾으셨나요? 얼마나 걸렸는지 댓글로 알려 주세요.', '가장 먼저 떠올린 수는 무엇이었나요?', '어떤 종목의 퍼즐을 더 보고 싶으세요?', '시간 안에 찾으셨나요?', '다른 수를 찾으셨다면 댓글로 알려 주세요.'],
		tag: '#장기'
	})
};

/** The title and description. `turn` picks which of the ways to say it. */
export function post(lang: VideoLang, variant: string, side: Side, moves: number, turn: number): { title: string; description: string } {
	const { titles, openings, about, endings, tag } = posts[lang](screen[lang].side(side), screen[lang].goal(variant, moves), variant);
	const pick = (list: string[]) => list[turn % list.length];
	return { title: pick(titles), description: [pick(openings), about, pick(endings), `#shorts ${tag} #mixedchessarts`].filter(Boolean).join('\n\n') };
}
