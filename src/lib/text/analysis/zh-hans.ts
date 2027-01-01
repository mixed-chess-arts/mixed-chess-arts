import type { Side } from '#lib/rules/index.ts';
import type { AnalysisText } from './en.ts';

const sideName: Record<Side, string> = { white: '白方', black: '黑方' };

const text: AnalysisText = {
	title: '分析棋盘',
	description: '一步步回看对局，看看还有什么别的走法。',
	analyse: '回看这一局',

	steps: { first: '最初局面', back: '后退一步', forward: '前进一步', last: '最后局面' },
	keys: '按左右方向键可以一步步回看对局。按 Home 键回到开头，按 End 键跳到结尾。',
	moves: { title: '着法', none: '还没有着法。在棋盘上走一步吧。', other: '你的走法', back: '回到原来的对局', turning: '转折点' },
	ended: (how) => `对局结果：${how}`,
	leftOut: (count) => `按我们的规则，对局到这里就结束了，所以后面的 ${count} 步没有放进来。`,

	engine: {
		title: '引擎',
		intro: '看看哪一方更好，以及最好的走法。引擎在你的设备上运行。',
		on: '打开引擎',
		off: '关闭引擎',
		loading: '正在准备引擎。',
		working: '引擎正在计算。',
		done: (depth) => `计算完成，向前看了 ${depth} 步。`,
		failed: '引擎停止了。请检查网络，再试一次。',
		retry: '再试一次',
		over: '对局已经结束，没有什么要计算的。',
		paused: '正在寻找转折点，请稍等。',
		chance: (percent) => `白方获胜的机会：${percent}%`,
		even: '双方差不多。',
		slightly: (side) => `${sideName[side]}稍好。`,
		clearly: (side) => `${sideName[side]}更好。`,
		winning: (side) => `${sideName[side]}胜势。`,
		forced: (side, moves) => `${sideName[side]} ${moves} 步内必胜。`,
		lines: '最佳走法',
		follow: '点一条走法，就可以一步步看下去。'
	},

	turning: {
		title: '转折点',
		intro: '把对局看一遍，标出变化最大的三步棋。',
		find: '寻找转折点',
		cancel: '取消',
		progress: (done, all) => `第 ${done} 个局面，共 ${all} 个。`,
		none: '这一局没有大的变化。',
		change: (before, after) => `白方获胜的机会从 ${before}% 变成 ${after}%。`
	},

	share: {
		title: '分享',
		link: '复制链接',
		linkNote: '链接里有整盘对局。我们不会保存任何内容。',
		position: '复制局面',
		copied: '已复制。',
		failed: '浏览器不允许复制。'
	},

	video: {
		title: '制作视频',
		wide: '横向图片',
		tall: '竖向图片',
		saved: '图片已保存。',
		failed: '图片没有做成。',
		clean: '只看棋盘',
		copy: '复制给谜题视频',
		copyNote: '复制当前局面和后面的着法。我们的视频工具要求这些着法是必胜的。'
	},

	clean: { label: '只看棋盘', leave: '关闭' },

	open: {
		title: '打开别的对局',
		variant: '从空白对局开始',
		paste: '或者粘贴对局、着法或局面',
		pasteNote: (variant) => `从 Lichess 或 PyChess 复制的对局会写明棋种。其他内容会当作${variant}来读。`,
		button: '打开',
		confirm: '要从头开始吗？这里的着法不会保留。'
	},

	problem: {
		empty: '没有可以打开的内容。请先粘贴。',
		unreadable: '这个链接或对局已损坏，打不开。',
		variant: (name) => `我们没有这个棋种：${name}。`,
		position: (variant) => `这不是我们能读的${variant}局面。会不会是别的棋种？`,
		move: (number, side, move) => `${sideName[side]}第 ${number} 步有问题：那里不能走“${move}”。`,
		playing: '这一局还在进行。结束之后才能回看。',
		failed: '棋盘没有加载成功。请检查网络，再试一次。'
	}
};

export default text;
