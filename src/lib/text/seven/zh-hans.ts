import type { SevenText } from './en.ts';

const text: SevenText = {
	title: '你的七边徽章',
	description: '徽章有七条边，每条边代表一个棋种。下完一局，就填满一条。',
	intro: '七条边，七个棋种。每个棋种下完一局，就能填满徽章。输赢都算。',

	progress: (done) => `已完成 ${done}/7。`,
	next: (variant) => `下一个：${variant}。`,
	all: '七个棋种全部完成。你是真正的全能棋手。',
	states: { solid: '在这里下完过', outline: '在别处下过', empty: '还没试过' },
	sides: '七条边',
	see: '查看你的徽章',

	filled: (variant) => `新填满一条边：${variant}。`,
	cheer: (done) => ['第一条边！', '两种达成！', '三种达成！', '七种已有四种！', '七种已有五种！', '七种已有六种！', '七种全部达成！'][done - 1],

	share: '分享图片',
	saved: '图片已保存。',
	notShared: '没有成功，请再试一次。',
	kept: '徽章只保存在这个浏览器里。清除浏览器数据就会删除它。',
	clear: '清空我的徽章',
	confirmClear: '要清空徽章吗？清空后无法恢复。',
	cleared: '徽章已清空。',

	passport: {
		title: '棋种护照',
		description: '输入 Lichess 用户名，看看这位棋手试过七个棋种中的几个。',
		intro: '已经在 Lichess 下棋了吗？看看七个棋种你试过几个。',
		name: 'Lichess 用户名',
		look: '查看',
		looking: '正在询问 Lichess…',
		privacy: '你的浏览器直接询问 Lichess，我们看不到这个用户名。',
		anyone: '任何人都可以输入任何用户名，所以这不能证明什么，只是好玩。',

		played: (list, rest) => `你下过${list}，其他 ${rest} 个棋种还没下过。`,
		part: (games, variant) => ` ${games} 局${variant}`,
		total: (tried) => `七个棋种，你试过 ${tried} 个。`,
		withHere: '其中包括你在这里下完的棋种。',
		only: '七个棋种中，Lichess 有三个：国际象棋、弃子棋和原子棋。',
		level: (variant, level) => `${variant}：我们的电脑第 ${level} 级应该适合你。`,

		badName: '这不是 Lichess 用户名。用户名有 2 到 30 个字符，只能用英文字母、数字、_ 或 -。',
		missing: 'Lichess 上没有这个用户名。请检查拼写。',
		closed: '这个 Lichess 账号已关闭。',
		none: '这个账号还没下过我们的棋种。七个棋种都在等你。',
		wait: 'Lichess 要我们慢一点。请一分钟后再试。',
		failed: '连不上 Lichess。请检查网络后再试。',

		save: '存入我的徽章',
		savedToBadge: '已保存。这些边现在是空心的。在这里下完一局，就能填满。',
		nothingKept: '不点“存入我的徽章”，就什么都不会保存。点了也只保存是哪些棋种，不保存用户名和局数。'
	}
};

export default text;
