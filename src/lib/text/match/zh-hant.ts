import type { Side } from '#lib/rules/types.ts';
import type { MatchText } from './en.ts';

const sideName: Record<Side, string> = { white: '白方', black: '黑方' };

const text: MatchText = {
	title: 'MCA 對抗賽',
	description: '兩個人，最多三輪，每輪換一個棋種。',
	intro: '兩個人，最多三輪，每輪換一個棋種。先贏兩輪的人獲勝。',
	loading: '正在找這場比賽。',
	failed: '對局伺服器沒有回應。請檢查網路，再試一次。',
	round: (round) => `第 ${round} 輪`,

	how: {
		title: '比賽怎麼進行',
		steps: [
			{ title: '禁用', text: '擲硬幣決定誰先來。每人去掉一個棋種。' },
			{ title: '秘密選擇', text: '每人選一個棋種，再選一個備用。兩人的選擇同時公開。' },
			{ title: '對戰', text: '每人選的棋種各下一輪。沒選這個棋種的人決定執白還是執黑。' },
			{ title: '決勝', text: '如果一比一，就下一局恰圖蘭卡定勝負。如果恰圖蘭卡被禁用，就隨機選另一個棋種。' }
		],
		time: '每人 10 分鐘，每走一步加 5 秒。和棋會用更短的時間重下，所以每輪都有贏家。'
	},

	practice: {
		title: '練習一場比賽',
		text: '跟電腦下完整的一場。電腦隨機禁用和選擇棋種。',
		go: '跟電腦對戰',
		level: '電腦難度',
		levelNote: '1 最容易。整場比賽難度不變。',
		start: '開始比賽',
		you: '你',
		computer: '電腦',
		leave: '結束這場比賽',
		confirmLeave: '要結束這場比賽嗎？之後不能繼續。',
		notSaved: '這個瀏覽器不讓網站儲存。關掉頁面，這場比賽就沒有了。'
	},

	friend: {
		title: '跟認識的人下',
		text: '把連結傳給對方。雙方都不用註冊。',
		name: '你的名字',
		nameNote: '2 到 20 個字。對方會看到。',
		badName: '名字要有 2 到 20 個字。',
		make: '產生連結',
		making: '正在產生連結。'
	},
	link: {
		title: '把這個連結傳給對手',
		label: '比賽連結',
		message: '來和我下一場 MCA 對抗賽吧。',
		waiting: '對方點「開始」後，比賽就開始。你可以關掉這個頁面，再用這台裝置打開同一個連結。'
	},
	invite: { title: (name) => `${name} 想和你下一場 MCA 對抗賽`, play: '開始' },
	full: { title: '這場比賽人滿了', text: '已經有兩個人在下了。你可以自己開一場。' },
	gone: { title: '這場比賽已經不在了', text: '比賽結束 7 天後刪除，沒人加入的在 14 天後刪除。也可能是連結不完整。' },
	elsewhere: { title: '這場比賽開啟的地方太多了', text: '請關掉其他分頁，再重新整理這個頁面。' },
	startOwn: '開一場新比賽',

	ban: {
		toss: (who) => (who === null ? '擲硬幣你贏了，由你先禁用。' : `擲硬幣 ${who} 贏了，由對方先禁用。`),
		title: '禁用一個棋種',
		note: '這場比賽不會再下它。',
		button: (variant) => `禁用${variant}`,
		choose: '選擇一個棋種',
		waiting: (name) => `${name} 正在選擇要禁用的棋種`
	},

	pick: {
		title: '秘密選擇',
		note: (name) => `兩人都選好之前，${name} 什麼也看不到。`,
		pick: '你的選擇',
		reserve: '你的備用',
		reserveNote: '只有兩人選了同一個棋種，而且那一輪你輸了，才會下備用的棋種。',
		lock: '確定',
		locked: '你已經選好了',
		has: (name) => `${name} 已經選好了。`,
		hasNot: (name) => `${name} 還在選。`
	},

	corner: {
		side: '選擇執白或執黑',
		sideNote: '白方先走。如果時間到了還沒選，就擲硬幣決定。',
		theyChoose: (name) => `${name} 正在選擇執白或執黑。`,
		youPlay: (side) => `你是${sideName[side]}。`,
		random: (decider) => `${decider}已被禁用，所以隨機選了這個棋種。`,
		tossed: (side) => `擲硬幣的結果：你是${sideName[side]}。`,
		replay: '剛才是和棋。交換黑白，用更短的時間重下。',
		last: '又是和棋，所以用最後一局決定這一輪。白方必須贏，和棋算黑方贏。',
		lastTime: (white, black, seconds) => `白方 ${white} 分鐘，黑方 ${black} 分鐘，每走一步加 ${seconds} 秒。`,
		startsIn: (time) => `${time} 後開始，兩人都準備好就馬上開始。`,
		ready: '準備好了',
		waiting: (name) => `你準備好了。正在等 ${name}。`,
		isReady: (name) => `${name} 準備好了。`
	},

	game: {
		replay: '重下',
		last: '最後一局。白方必須贏，和棋算黑方贏。',
		confirmResign: '這一局要認輸嗎？這一輪就輸了。',
		theirMove: (name) => `輪到 ${name} 走。`,
		drawCounts: (side) => `和棋，所以${sideName[side]}贏得這一輪。`,
		onward: '繼續'
	},

	card: {
		against: (one, two) => `${one} 對 ${two}`,
		score: (one, a, two, b) => `${one} ${a}，${two} ${b}`,
		firstTo: (wins) => `先贏 ${wins} 輪`,
		picks: (pick, reserve) => `${pick}，備用${reserve}`,
		pick: (who) => (who === null ? '你的選擇' : `${who} 的選擇`),
		reserve: (who) => (who === null ? '你的備用' : `${who} 的備用`),
		both: '兩人都選了它',
		decider: '決勝局',
		banned: (who) => (who === null ? '被你禁用' : `被 ${who} 禁用`),
		open: '可選',
		next: '下一局',
		playing: '正在下',
		won: (who) => (who === null ? '你贏了' : `${who} 贏了`),
		byReplay: '重下獲勝',
		byLast: '最後一局獲勝',
		seven: '七個棋種',
		look: '回看這一局',
		lookAt: (game) => `回看第 ${game} 局`
	},

	over: {
		won: (who) => (who === null ? '你贏得了比賽' : `${who} 贏得了比賽`),
		claimed: (who) => (who === null ? '對手離開了，所以這場比賽算你贏。' : `你離開太久，${who} 已經領取勝利。`),
		abandoned: '沒有結果',
		abandonedNote: '一天裡沒有人回來，所以比賽結束了。',
		rematch: '再來一場',
		offered: (name) => `${name} 想再來一場，從禁用開始。`,
		asked: (name) => `你邀請對方再來一場。正在等 ${name}。`,
		picture: '儲存圖片',
		noPicture: '瀏覽器無法產生圖片。'
	},

	away: {
		lost: (name) => `${name} 斷線了。`,
		clock: '時鐘繼續走。',
		claimIn: (time) => `如果對方 ${time} 內沒有回來，你可以領取勝利。`,
		claim: '領取勝利',
		confirmClaim: '要領取勝利嗎？比賽馬上結束，算你贏。'
	}
};

export default text;
