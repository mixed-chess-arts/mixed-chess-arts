import type { Side } from '#lib/rules/types.ts';
import type { NightText } from './en.ts';

const sideName: Record<Side, string> = { white: '白方', black: '黑方' };

const text: NightText = {
	title: '對戰之夜',
	description: '一個晚上，七個棋種，爭奪王座。掃碼，輸入名字，就能下。',
	intro: '一個晚上，一個王座，七個棋種。到現場或線上參加都行，不用註冊。',
	loading: '正在找這場活動。',
	failed: '對局伺服器沒有回應。請檢查網路，再試一次。',
	tooMany: '同時嘗試的人太多了。請等一分鐘再試。',
	retry: '再試一次',
	offline: '你的網路斷了，正在重新連線。',
	guest: '訪客',
	sides: sideName,
	time: (minutes, seconds) => `${minutes} 分 + ${seconds} 秒`,

	rules: {
		title: '王座',
		list: ['勝者留在王座上。', '挑戰者選棋種。', '擂主選哪一方。', '和棋時，擂主留在王座上。', '守擂五次後，擂主不敗退位，回到隊尾。']
	},

	past: {
		title: '過去的活動',
		loading: '正在找過去的活動。',
		none: '還沒有活動。',
		line: (people, games) => `棋手：${people}。對局：${games}。`
	},
	hostLink: '主持一場活動',

	join: {
		name: '你的名字',
		help: '2 到 20 個字元。活動裡的人都看得到。',
		go: '加入隊伍',
		here: (people) => `已到人數：${people}`,
		featured: (variant) => `今晚的棋種：${variant}`,
		badName: '請輸入 2 到 20 個字元的名字。',
		taken: '這裡已經有人用這個名字了。請加一個字或加上姓。',
		full: '這場活動人滿了。',
		ended: '這場活動結束了。',
		removed: '主持人把你移出了這場活動。如果弄錯了，請找主持人。'
	},
	gone: { title: '找不到這場活動', text: '連結可能不完整。請再向主持人要一次。' },
	elsewhere: { title: '這場活動打開的地方太多了', text: '請關掉其他分頁，再重新整理這個頁面。' },
	removed: { title: '你已不在這場活動裡', text: '主持人把你移出了活動。如果弄錯了，請找主持人。' },
	allNights: '全部活動',

	you: {
		next: '下一個就是你，別走遠。',
		place: (place) => `你在隊伍中的位置：${place}`,
		out: '你在休息，位置會保留。',
		sitOut: '先休息',
		back: '我回來了',
		champion: '你在王座上。',
		up: (name) => `輪到你了，對手是${name}。`,
		pick: '選一個棋種',
		play: (variant) => `下${variant}`,
		theyPick: (name) => `${name}正在選棋種。`,
		picked: (name, variant) => `${name}選了${variant}。`,
		side: '選你的一方',
		theySide: (name) => `${name}正在選哪一方。`,
		soon: '棋盤馬上就來。',
		real: '請在真實棋盤上下。主持人會輸入結果。',
		yourSide: (side) => `你是${sideName[side]}。`,
		return: '回到活動',
		asGuest: '在儲存的結果裡把我顯示為「訪客」',
		tab: '輪到你了！',
		bye: '這一輪你輪空，得一分。',
		titleWait: '下一輪很快開始。'
	},

	throne: (number) => `王座 ${number}`,
	onNow: '正在進行',
	empty: '王座空著。',
	defences: (count) => `守擂次數：${count}`,
	waiting: '等待挑戰者',
	versus: (champion, challenger) => `${champion} 對 ${challenger}`,
	picking: '正在選棋種',
	queue: '隊伍',
	nobody: '沒有人在等。',
	out: '休息中',
	longest: '今晚守擂最多',
	reign: (name, count) => `${name}，${count}`,
	won: (name) => `${name}勝`,
	draw: '和棋',

	titles: {
		name: (variant) => `${variant}今晚冠軍`,
		round: (round, rounds) => `第 ${round} 輪，共 ${rounds} 輪`,
		table: '積分',
		bye: (name) => `${name}這一輪輪空。`,
		level: (names) => `並列第一：${names}。用一盤快棋決定。`,
		decider: '決勝局。和棋算黑方勝。'
	},

	results: {
		players: '棋手',
		player: '棋手',
		games: '對局',
		wins: '勝',
		variants: '棋種',
		reign: '最多守擂',
		beat: (winner, loser) => `${winner}勝${loser}`,
		drew: (a, b) => `${a}與${b}和棋`,
		open: '回看這盤棋',
		real: '由主持人輸入',
		none: '沒有人下過棋。',
		makeGuest: (name) => `把${name}顯示為「訪客」`
	},

	host: {
		title: '主持一場活動',
		key: '主持人金鑰',
		keyHelp: '只有主持人有。這台裝置會記住它。',
		signIn: '繼續',
		wrongKey: '金鑰不對。',
		forgetKey: '讓這台裝置忘記金鑰',
		open: '還沒結束的活動',
		create: '新活動',
		name: '名稱',
		when: '開始時間',
		place: '地點，或「線上」',
		featured: '主打棋種',
		none: '無',
		speed: '每方用時',
		where: '在哪裡下',
		phones: '手機',
		real: '真實棋盤',
		make: '建立活動',
		incomplete: '請填寫 2 到 60 個字元的名稱，以及開始時間。',
		save: '儲存',

		link: '給棋手的連結',
		qr: '打開這場活動的 QR 碼',
		copy: '複製連結',
		copied: '已複製。',
		notCopied: '瀏覽器不允許複製。',
		screen: '打開大螢幕',

		undo: '復原',
		redo: '取消復原',
		last: '你剛才做的',
		earlier: '更早的',
		undone: '你復原了',
		notYet: '請先復原它之後的操作。',
		nothing: '還沒有可以復原的。',
		deed: {
			details: '改了設定',
			thrones: '改了王座數量',
			add: (name) => `加入了${name}`,
			rename: (name) => `改名為${name}`,
			hide: (name) => `隱藏了名字${name}`,
			show: (name) => `顯示了名字${name}`,
			guest: (name) => `在結果裡把${name}改為訪客`,
			notGuest: (name) => `在結果裡顯示${name}的名字`,
			remove: (name) => `移出了${name}`,
			call: (names, throne) => `叫${names}到王座 ${throne}`,
			vacate: (name) => `讓${name}離開了王座`,
			out: (name) => `跳過了${name}`,
			back: (name) => `讓${name}回到隊伍`,
			pick: (variant) => `選了${variant}`,
			side: '選了一方',
			title: (variant) => `開始了${variant}冠軍賽`,
			pair: '開始了一輪',
			decider: '開始了決勝局',
			stop: '停止了冠軍賽',
			end: '結束了活動'
		},

		refused: {
			'not-now': '情況剛剛變了。請再看一下，然後重試。',
			name: '名字要有 2 到 20 個字元。',
			taken: '這裡已經有人用這個名字了。',
			full: '這場活動人滿了。',
			playing: '請先下完這盤棋，或輸入結果。',
			offline: '沒有送出，因為你的網路斷了。'
		},

		thrones: '王座',
		suggest: (people, thrones) => `可以下棋的人：${people}。讓隊伍不太長的王座數：${thrones}。`,
		call: (names) => `叫${names}`,
		and: (a, b) => `${a}和${b}`,
		skip: (name) => `跳過${name}`,
		leave: (name) => `${name}離開王座`,
		pickFor: (name) => `替${name}選`,
		sideFor: (name) => `${name}下`,
		making: '棋盤馬上就來。',
		playing: '他們正在手機上下棋。',
		onBoard: '他們正在真實棋盤上下棋。誰贏了？',
		byHand: '手動輸入結果',

		away: (name, minutes) => `${name}已離開 ${minutes} 分鐘。怎麼辦？`,
		wait: '繼續等',
		give: (name) => `把王座給${name}`,

		people: '棋手',
		add: '加入沒有手機的人',
		addGo: '加入',
		noPhone: '沒有手機',
		isAway: '離開',
		hidden: '名字已隱藏',
		isGuest: '結果裡是訪客',
		change: (name) => `更改${name}`,
		rename: '改名',
		newName: (name) => `${name}的新名字`,
		hide: '隱藏名字',
		show: '顯示名字',
		makeGuest: '結果裡顯示為訪客',
		makeNamed: '結果裡顯示名字',
		remove: '移出',

		titleHead: '單一棋種冠軍賽',
		titleHelp: '每個人用同一個棋種下三到五輪，對手是積分相同的人。王座先等一等。',
		variant: '棋種',
		rounds: '輪數',
		begin: '開始冠軍賽',
		tooFew: '冠軍賽至少要有三個人可以下棋。',
		busy: '請先下完王座上的對局。',
		beginRound: (round) => `開始第 ${round} 輪`,
		beginDecider: '開始決勝局',
		missing: '該下棋的人在休息。請讓他們回來、移出他們，或停止冠軍賽。',
		stop: '停止冠軍賽',

		settings: '設定',
		end: '結束活動',
		endHelp: '結果會一直保存。這一步可以復原。',
		over: '活動結束了。',
		seeResults: '查看結果'
	},

	screen: {
		title: '大螢幕',
		join: '掃碼參加',
		more: (count) => `還有 ${count} 人`
	}
};

export default text;
