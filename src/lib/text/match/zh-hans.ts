import type { Side } from '#lib/rules/types.ts';
import type { MatchText } from './en.ts';

const sideName: Record<Side, string> = { white: '白方', black: '黑方' };

const text: MatchText = {
	title: 'MCA 对抗赛',
	description: '两个人，每轮换一个棋种。',
	intro: '两人轮流禁用棋种，再下剩下的棋种。',
	tie: '加赛',
	formats: {
		title: '比赛类型',
		normal: { name: '普通赛', note: '每人禁用两个棋种。最多三轮，先赢两轮的人获胜。' },
		championship: { name: '冠军赛', note: '每人禁用一个棋种。最多五轮，先赢三轮的人获胜。' }
	},
	loading: '正在找这场比赛。',
	failed: '对局服务器没有回应。请检查网络，再试一次。',
	round: (round) => `第 ${round} 轮`,

	how: {
		title: '比赛怎么进行',
		steps: [
			{ title: '禁用', text: '抛硬币决定谁先来，然后轮流禁用。' },
			{ title: '选择', text: '后禁用的人选第一轮的棋种，由另一人先走。' },
			{ title: '继续', text: '输的人选下一个棋种，并且先走。如果和棋，就由同一个人再选。' },
			{ title: '获胜', text: '先赢两轮的人获胜，冠军赛要赢三轮。如果最后打平，就用更快的对局决胜。' }
		],
		time: '每人 10 分钟，每走一步加 5 秒。'
	},

	practice: {
		title: '练习一场比赛',
		text: '和电脑下完整的一场。电脑随机禁用和选择棋种。',
		go: '和电脑下',
		level: '电脑级别',
		levelNote: '1 最容易。整场比赛级别不变。',
		start: '开始比赛',
		you: '你',
		computer: '电脑',
		leave: '结束这场比赛',
		confirmLeave: '要结束这场比赛吗？之后不能继续。',
		notSaved: '这个浏览器不让网站保存。关掉页面，这场比赛就没有了。'
	},

	friend: {
		title: '和认识的人下',
		text: '把链接发给对方。双方都不用注册。',
		name: '你的名字',
		nameNote: '2 到 20 个字。对方会看到。',
		badName: '名字要有 2 到 20 个字。',
		make: '生成链接',
		making: '正在生成链接。'
	},
	link: {
		title: '把这个链接发给对手',
		label: '比赛链接',
		message: '来和我下一场 MCA 对抗赛吧。',
		waiting: '对方点“开始”后，比赛就开始。你可以关掉这个页面，再用这台设备打开同一个链接。'
	},
	invite: { title: (name) => `${name} 想和你下一场 MCA 对抗赛`, play: '开始' },
	full: { title: '这场比赛人满了', text: '已经有两个人在下了。你可以自己新建一场。' },
	gone: { title: '这场比赛已经不在了', text: '比赛结束 7 天后删除，没人加入的在 14 天后删除。也可能是链接不完整。' },
	elsewhere: { title: '这场比赛打开的地方太多了', text: '请关掉其他标签页，再刷新这个页面。' },
	startOwn: '新建一场比赛',

	ban: {
		toss: (who) => (who === null ? '抛硬币你赢了，由你先禁用。' : `抛硬币 ${who} 赢了，由对方先禁用。`),
		title: '禁用一个棋种',
		note: '这场比赛不会再下它。',
		button: (variant) => `禁用${variant}`,
		choose: '选择一个棋种',
		waiting: (name) => `${name} 正在选择要禁用的棋种`
	},

	pick: {
		title: '选择下一个棋种',
		first: (name) => `你是后禁用的，所以由你选。${name} 先走。`,
		lost: '上一轮你输了，所以由你选，并且你先走。',
		again: '上一轮是和棋，所以由你再选，并且你先走。',
		button: (variant) => `下${variant}`,
		waiting: (name) => `${name} 正在选择下一个棋种`
	},

	corner: {
		youPlay: (side) => `你是${sideName[side]}。`,
		only: '只剩这个棋种了。',
		tossed: (side) => `抛硬币的结果：你是${sideName[side]}。`,
		replay: '比赛打平，所以最后一个棋种再下一局，时间更短，交换黑白。',
		last: '又是和棋，所以用最后一局决定比赛。白方必须赢，和棋算黑方赢。',
		lastTime: (white, black, seconds) => `白方 ${white} 分钟，黑方 ${black} 分钟，每走一步加 ${seconds} 秒。`,
		startsIn: (time) => `${time} 后开始，两人都准备好就马上开始。`,
		ready: '准备好了',
		waiting: (name) => `你准备好了。正在等 ${name}。`,
		isReady: (name) => `${name} 准备好了。`
	},

	game: {
		replay: '重下',
		last: '最后一局。白方必须赢，和棋算黑方赢。',
		confirmResign: '这一局要认输吗？这一轮就输了。',
		theirMove: (name) => `轮到 ${name} 走。`,
		drawCounts: (side) => `和棋，所以${sideName[side]}赢得比赛。`,
		onward: '继续'
	},

	card: {
		against: (one, two) => `${one} 对 ${two}`,
		score: (one, a, two, b) => `${one} ${a}，${two} ${b}`,
		firstTo: (wins) => `先赢 ${wins} 轮`,
		bans: (one, two) => (two ? `禁用了${one}和${two}` : `禁用了${one}`),
		pick: (who) => (who === null ? '你的选择' : `${who} 的选择`),
		banned: (who) => (who === null ? '被你禁用' : `被 ${who} 禁用`),
		open: '可选',
		next: '下一局',
		playing: '正在下',
		won: (who) => (who === null ? '你赢了' : `${who} 赢了`),
		drawn: '和棋',
		byReplay: '重下获胜',
		byLast: '最后一局获胜',
		seven: '七个棋种',
		look: '回看这一局',
		lookAt: (game) => `回看第 ${game} 局`
	},

	over: {
		won: (who) => (who === null ? '你赢得了比赛' : `${who} 赢得了比赛`),
		claimed: (who) => (who === null ? '对手离开了，所以这场比赛算你赢。' : `你离开太久，${who} 已经领取胜利。`),
		abandoned: '没有结果',
		abandonedNote: '一天里没有人回来，所以比赛结束了。',
		rematch: '再来一场',
		offered: (name) => `${name} 想再来一场，从禁用开始。`,
		asked: (name) => `你邀请对方再来一场。正在等 ${name}。`,
		picture: '保存图片',
		noPicture: '浏览器无法生成图片。'
	},

	away: {
		lost: (name) => `${name} 掉线了。`,
		clock: '时钟继续走。',
		claimIn: (time) => `如果对方 ${time} 内没有回来，你可以领取胜利。`,
		claim: '领取胜利',
		confirmClaim: '要领取胜利吗？比赛马上结束，算你赢。'
	}
};

export default text;
