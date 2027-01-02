import type { Side } from '#lib/rules/types.ts';
import type { ChallengeText } from './en.ts';

const sideName: Record<Side, string> = { white: '白方', black: '黑方' };

const text: ChallengeText = {
	title: '挑战朋友',
	description: '发个链接，和朋友各用自己的设备对战。',
	loading: '正在找这盘棋。',

	make: {
		intro: '选一种棋，把链接发给朋友。双方都不用注册。',
		variant: '棋种',
		side: '你的一方',
		random: '随机',
		time: '每方用时',
		timeNote: '每走一步，加上后面的秒数。双方都走过一步后，开始计时。',
		getLink: '生成链接',
		making: '正在生成链接。'
	},
	sides: sideName,
	time: (minutes, seconds) => `${minutes} 分 + ${seconds} 秒`,
	noClock: '不限时',
	failed: '对局服务器没有回应。请检查网络，再试一次。',
	tooMany: '你新建的对局太多了。请等一分钟再试。',
	retry: '再试一次',

	link: {
		title: '把这个链接发给朋友',
		label: '对局链接',
		copy: '复制链接',
		copied: '已复制。',
		notCopied: '浏览器不允许复制。',
		share: '分享',
		message: (variant) => `来和我下一盘${variant}吧。`,
		waiting: '朋友点“开始”后，对局就开始。你可以关掉这个页面，再用这台设备打开同一个链接。'
	},

	invite: {
		title: (variant) => `朋友想和你下${variant}`,
		youPlay: (side) => `你是${sideName[side]}。`,
		rules: '看看两分钟规则',
		play: '开始'
	},
	full: { title: '这盘棋人满了', text: '已经有两个人在下了。你可以自己新建一盘。' },
	gone: { title: '这盘棋已经不在了', text: '对局在最后一步的 14 天后删除，下完的在 7 天后删除。也可能是链接不完整。' },
	elsewhere: { title: '这盘棋打开的地方太多了', text: '请关掉其他标签页，再刷新这个页面。' },
	startOwn: '新建一盘',

	you: '你',
	opponent: '对手',
	theirMove: '轮到对手走。',
	offline: '你的网络断了，正在重新连接。',
	lost: '对手掉线了。',
	lostClock: '时钟继续走。',
	lostNoClock: '对手随时可以回来。',
	setup: {
		yours: '请选择摆法。',
		theirs: '对手正在选择摆法。',
		swap: '交换马和象',
		left: '左边',
		right: '右边',
		ready: '选好了'
	},
	resign: '认输',
	confirmResign: '确定认输吗？',

	again: {
		rematch: '再来一盘',
		different: '换一种棋',
		offered: (variant, side) => `对手想下${variant}。你是${sideName[side]}。`,
		accept: '开始',
		asked: (variant) => `你邀请对手下${variant}，正在等对手回应。`
	}
};

export default text;
