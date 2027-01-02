import type { Side } from '#lib/rules/types.ts';
import type { NightText } from './en.ts';

const sideName: Record<Side, string> = { white: '白方', black: '黑方' };

const text: NightText = {
	title: '对战之夜',
	description: '一个晚上，七个棋种，争夺王座。扫码，输入名字，就能下。',
	intro: '一个晚上，一个王座，七个棋种。到现场或在线参加都行，不用注册。',
	loading: '正在找这场活动。',
	failed: '对局服务器没有回应。请检查网络，再试一次。',
	tooMany: '同时尝试的人太多了。请等一分钟再试。',
	retry: '再试一次',
	offline: '你的网络断了，正在重新连接。',
	guest: '访客',
	sides: sideName,
	time: (minutes, seconds) => `${minutes} 分 + ${seconds} 秒`,

	rules: {
		title: '王座',
		list: ['胜者留在王座上。', '挑战者选棋种。', '擂主选哪一方。', '和棋时，擂主留在王座上。', '守擂五次后，擂主不败退位，回到队尾。']
	},

	past: {
		title: '往期活动',
		loading: '正在找往期活动。',
		none: '还没有活动。',
		line: (people, games) => `棋手：${people}。对局：${games}。`
	},
	hostLink: '主持一场活动',

	join: {
		name: '你的名字',
		help: '2 到 20 个字符。活动里的人都能看到。',
		go: '加入队伍',
		here: (people) => `已到人数：${people}`,
		featured: (variant) => `今晚的棋种：${variant}`,
		badName: '请输入 2 到 20 个字符的名字。',
		taken: '这里已经有人用这个名字了。请加一个字或加上姓。',
		full: '这场活动人满了。',
		ended: '这场活动结束了。',
		removed: '主持人把你移出了这场活动。如果弄错了，请找主持人。'
	},
	gone: { title: '找不到这场活动', text: '链接可能不完整。请再向主持人要一次。' },
	elsewhere: { title: '这场活动打开的地方太多了', text: '请关掉其他标签页，再刷新这个页面。' },
	removed: { title: '你已不在这场活动里', text: '主持人把你移出了活动。如果弄错了，请找主持人。' },
	allNights: '全部活动',

	you: {
		next: '下一个就是你，别走远。',
		place: (place) => `你在队伍中的位置：${place}`,
		out: '你在休息，位置会保留。',
		sitOut: '先休息',
		back: '我回来了',
		champion: '你在王座上。',
		up: (name) => `轮到你了，对手是${name}。`,
		pick: '选一个棋种',
		play: (variant) => `下${variant}`,
		theyPick: (name) => `${name}正在选棋种。`,
		picked: (name, variant) => `${name}选了${variant}。`,
		side: '选你的一方',
		theySide: (name) => `${name}正在选哪一方。`,
		soon: '棋盘马上就来。',
		real: '请在真实棋盘上下。主持人会输入结果。',
		yourSide: (side) => `你是${sideName[side]}。`,
		return: '回到活动',
		asGuest: '在保存的结果里把我显示为“访客”',
		tab: '轮到你了！',
		bye: '这一轮你轮空，得一分。',
		titleWait: '下一轮很快开始。'
	},

	throne: (number) => `王座 ${number}`,
	onNow: '正在进行',
	empty: '王座空着。',
	defences: (count) => `守擂次数：${count}`,
	waiting: '等待挑战者',
	versus: (champion, challenger) => `${champion} 对 ${challenger}`,
	picking: '正在选棋种',
	queue: '队伍',
	nobody: '没有人在等。',
	out: '休息中',
	longest: '今晚守擂最多',
	reign: (name, count) => `${name}，${count}`,
	won: (name) => `${name}胜`,
	draw: '和棋',

	titles: {
		name: (variant) => `${variant}今晚冠军`,
		round: (round, rounds) => `第 ${round} 轮，共 ${rounds} 轮`,
		table: '积分',
		bye: (name) => `${name}这一轮轮空。`,
		level: (names) => `并列第一：${names}。用一盘快棋决定。`,
		decider: '决胜局。和棋算黑方胜。'
	},

	results: {
		players: '棋手',
		player: '棋手',
		games: '对局',
		wins: '胜',
		variants: '棋种',
		reign: '最多守擂',
		beat: (winner, loser) => `${winner}胜${loser}`,
		drew: (a, b) => `${a}与${b}和棋`,
		open: '回看这盘棋',
		real: '由主持人输入',
		none: '没有人下过棋。',
		makeGuest: (name) => `把${name}显示为“访客”`
	},

	host: {
		title: '主持一场活动',
		key: '主持人密钥',
		keyHelp: '只有主持人有。这台设备会记住它。',
		signIn: '继续',
		wrongKey: '密钥不对。',
		forgetKey: '让这台设备忘记密钥',
		open: '还没结束的活动',
		create: '新活动',
		name: '名称',
		when: '开始时间',
		place: '地点，或“线上”',
		featured: '主打棋种',
		none: '无',
		speed: '每方用时',
		where: '在哪里下',
		phones: '手机',
		real: '真实棋盘',
		make: '创建活动',
		incomplete: '请填写 2 到 60 个字符的名称，以及开始时间。',
		save: '保存',

		link: '给棋手的链接',
		qr: '打开这场活动的二维码',
		copy: '复制链接',
		copied: '已复制。',
		notCopied: '浏览器不允许复制。',
		screen: '打开大屏幕',

		undo: '撤销',
		redo: '恢复',
		last: '你刚才做的',
		earlier: '更早的',
		undone: '你撤销了',
		notYet: '请先撤销它之后的操作。',
		nothing: '还没有可以撤销的。',
		deed: {
			details: '改了设置',
			thrones: '改了王座数量',
			add: (name) => `添加了${name}`,
			rename: (name) => `改名为${name}`,
			hide: (name) => `隐藏了名字${name}`,
			show: (name) => `显示了名字${name}`,
			guest: (name) => `在结果里把${name}改为访客`,
			notGuest: (name) => `在结果里显示${name}的名字`,
			remove: (name) => `移出了${name}`,
			call: (names, throne) => `叫${names}到王座 ${throne}`,
			vacate: (name) => `让${name}离开了王座`,
			out: (name) => `跳过了${name}`,
			back: (name) => `让${name}回到队伍`,
			pick: (variant) => `选了${variant}`,
			side: '选了一方',
			title: (variant) => `开始了${variant}冠军赛`,
			pair: '开始了一轮',
			decider: '开始了决胜局',
			stop: '停止了冠军赛',
			end: '结束了活动'
		},

		refused: {
			'not-now': '情况刚刚变了。请再看一下，然后重试。',
			name: '名字要有 2 到 20 个字符。',
			taken: '这里已经有人用这个名字了。',
			full: '这场活动人满了。',
			playing: '请先下完这盘棋，或输入结果。',
			offline: '没有发送，因为你的网络断了。'
		},

		thrones: '王座',
		suggest: (people, thrones) => `可以下棋的人：${people}。让队伍不太长的王座数：${thrones}。`,
		call: (names) => `叫${names}`,
		and: (a, b) => `${a}和${b}`,
		skip: (name) => `跳过${name}`,
		leave: (name) => `${name}离开王座`,
		pickFor: (name) => `替${name}选`,
		sideFor: (name) => `${name}下`,
		making: '棋盘马上就来。',
		playing: '他们正在手机上下棋。',
		onBoard: '他们正在真实棋盘上下棋。谁赢了？',
		byHand: '手动输入结果',

		away: (name, minutes) => `${name}已离开 ${minutes} 分钟。怎么办？`,
		wait: '继续等',
		give: (name) => `把王座给${name}`,

		people: '棋手',
		add: '添加没有手机的人',
		addGo: '添加',
		noPhone: '没有手机',
		isAway: '离开',
		hidden: '名字已隐藏',
		isGuest: '结果里是访客',
		change: (name) => `更改${name}`,
		rename: '改名',
		newName: (name) => `${name}的新名字`,
		hide: '隐藏名字',
		show: '显示名字',
		makeGuest: '结果里显示为访客',
		makeNamed: '结果里显示名字',
		remove: '移出',

		titleHead: '单一棋种冠军赛',
		titleHelp: '每个人用同一个棋种下三到五轮，对手是积分相同的人。王座先等一等。',
		variant: '棋种',
		rounds: '轮数',
		begin: '开始冠军赛',
		tooFew: '冠军赛至少要有三个人可以下棋。',
		busy: '请先下完王座上的对局。',
		beginRound: (round) => `开始第 ${round} 轮`,
		beginDecider: '开始决胜局',
		missing: '该下棋的人在休息。请让他们回来、移出他们，或停止冠军赛。',
		stop: '停止冠军赛',

		settings: '设置',
		end: '结束活动',
		endHelp: '结果会一直保存。这一步可以撤销。',
		over: '活动结束了。',
		seeResults: '查看结果'
	},

	screen: {
		title: '大屏幕',
		join: '扫码参加',
		more: (count) => `还有 ${count} 人`
	}
};

export default text;
