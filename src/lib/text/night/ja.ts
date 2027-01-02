import type { Side } from '#lib/rules/types.ts';
import type { NightText } from './en.ts';

const sideName: Record<Side, string> = { white: '白', black: '黒' };

const text: NightText = {
	title: 'ファイトナイト',
	description: '一夜かぎり、7つの種目で玉座を争います。コードを読み取り、名前を入れるだけで対局できます。',
	intro: '一夜、ひとつの玉座、7つの種目。会場でもオンラインでも参加できます。アカウントは要りません。',
	loading: 'イベントを探しています。',
	failed: '対局サーバーから返事がありません。接続を確認して、もう一度お試しください。',
	tooMany: '一度に多くの人が試しました。1分ほど待ってから、もう一度お試しください。',
	retry: 'もう一度',
	offline: '接続が切れました。つなぎ直しています。',
	guest: 'ゲスト',
	sides: sideName,
	time: (minutes, seconds) => `${minutes}分＋${seconds}秒`,

	rules: {
		title: '玉座',
		list: ['勝った人が玉座に残ります。', '挑戦者が種目を選びます。', '王者が白か黒かを選びます。', '引き分けなら、王者が玉座に残ります。', '5回防衛した王者は無敗のまま玉座を降り、列の最後に並びます。']
	},

	past: {
		title: 'これまでのイベント',
		loading: 'これまでのイベントを探しています。',
		none: 'まだイベントはありません。',
		line: (people, games) => `参加者：${people}。対局：${games}。`
	},
	hostLink: 'イベントを開く',

	join: {
		name: 'あなたの名前',
		help: '2〜20文字。参加者全員に見えます。',
		go: '列に並ぶ',
		here: (people) => `参加者：${people}`,
		featured: (variant) => `今夜の種目：${variant}`,
		badName: '名前を2〜20文字で入れてください。',
		taken: 'その名前はもう使われています。文字を足すか、名字を加えてください。',
		full: 'このイベントは満員です。',
		ended: 'このイベントは終わりました。',
		removed: '主催者があなたをこのイベントから外しました。間違いなら、主催者に伝えてください。'
	},
	gone: { title: 'このイベントは見つかりません', text: 'リンクが途中で切れているかもしれません。主催者にもう一度聞いてください。' },
	elsewhere: { title: 'このイベントを開きすぎています', text: 'ほかのタブを閉じてから、このページを読み込み直してください。' },
	removed: { title: 'このイベントから外れました', text: '主催者があなたを外しました。間違いなら、主催者に伝えてください。' },
	allNights: 'すべてのイベント',

	you: {
		next: '次はあなたです。近くにいてください。',
		place: (place) => `列の順番：${place}`,
		out: '休憩中です。順番はそのままです。',
		sitOut: '休憩する',
		back: '戻りました',
		champion: 'あなたが玉座にいます。',
		up: (name) => `あなたの出番です。相手は${name}さんです。`,
		pick: '種目を選ぶ',
		play: (variant) => `${variant}で対局する`,
		theyPick: (name) => `${name}さんが種目を選んでいます。`,
		picked: (name, variant) => `${name}さんは${variant}を選びました。`,
		side: '白か黒かを選ぶ',
		theySide: (name) => `${name}さんが白か黒かを選んでいます。`,
		soon: 'まもなく盤が出ます。',
		real: '本物の盤で対局してください。結果は主催者が入れます。',
		yourSide: (side) => `あなたは${sideName[side]}です。`,
		return: 'イベントに戻る',
		asGuest: '保存される結果で「ゲスト」と表示する',
		tab: 'あなたの出番です！',
		bye: 'この回戦は休みで、1点が入ります。',
		titleWait: 'まもなく次の回戦が始まります。'
	},

	throne: (number) => `玉座${number}`,
	onNow: 'ただいまの対局',
	empty: '玉座は空いています。',
	defences: (count) => `防衛：${count}`,
	waiting: '挑戦者を待っています',
	versus: (champion, challenger) => `${champion} 対 ${challenger}`,
	picking: '種目を選んでいます',
	queue: '順番待ち',
	nobody: '待っている人はいません。',
	out: '休憩中',
	longest: '今夜の最多防衛',
	reign: (name, count) => `${name}、${count}`,
	won: (name) => `${name}の勝ち`,
	draw: '引き分け',

	titles: {
		name: (variant) => `${variant}今夜の優勝者`,
		round: (round, rounds) => `${rounds}回戦のうち第${round}回戦`,
		table: '得点',
		bye: (name) => `${name}さんはこの回戦は休みです。`,
		level: (names) => `同点首位：${names}。早指しの1局で決めます。`,
		decider: '決定戦。引き分けなら黒の勝ちです。'
	},

	results: {
		players: '参加者',
		player: '名前',
		games: '対局',
		wins: '勝ち',
		variants: '種目',
		reign: '最多防衛',
		beat: (winner, loser) => `${winner}が${loser}に勝ち`,
		drew: (a, b) => `${a}と${b}は引き分け`,
		open: '対局を振り返る',
		real: '主催者が入力',
		none: '対局はありませんでした。',
		makeGuest: (name) => `${name}さんを「ゲスト」と表示する`
	},

	host: {
		title: 'イベントを開く',
		key: '主催者キー',
		keyHelp: '主催者だけが持っています。この端末が覚えます。',
		signIn: '続ける',
		wrongKey: 'キーが違います。',
		forgetKey: 'この端末からキーを消す',
		open: '終わっていないイベント',
		create: '新しいイベント',
		name: '名前',
		when: '開始',
		place: '場所、または「オンライン」',
		featured: '注目の種目',
		none: 'なし',
		speed: '持ち時間',
		where: '対局する場所',
		phones: 'スマホ',
		real: '本物の盤',
		make: 'イベントを作る',
		incomplete: '2〜60文字の名前と、開始の日時を入れてください。',
		save: '保存',

		link: '参加者用のリンク',
		qr: 'このイベントを開くQRコード',
		copy: 'リンクをコピー',
		copied: 'コピーしました。',
		notCopied: 'ブラウザがコピーを許可しませんでした。',
		screen: '大画面を開く',

		undo: '取り消す',
		redo: '元に戻す',
		last: '最後にしたこと',
		earlier: 'その前',
		undone: '取り消したこと',
		notYet: '先に、そのあとの操作を取り消してください。',
		nothing: '取り消せることはまだありません。',
		deed: {
			details: '設定を変えました',
			thrones: '玉座の数を変えました',
			add: (name) => `${name}さんを加えました`,
			rename: (name) => `名前を${name}に変えました`,
			hide: (name) => `${name}という名前を隠しました`,
			show: (name) => `${name}という名前を表示しました`,
			guest: (name) => `結果で${name}さんをゲストにしました`,
			notGuest: (name) => `結果に${name}さんの名前を出しました`,
			remove: (name) => `${name}さんを外しました`,
			call: (names, throne) => `${names}さんを玉座${throne}に呼びました`,
			vacate: (name) => `${name}さんを玉座から降ろしました`,
			out: (name) => `${name}さんを飛ばしました`,
			back: (name) => `${name}さんを列に戻しました`,
			pick: (variant) => `${variant}を選びました`,
			side: '白か黒かを選びました',
			title: (variant) => `${variant}の優勝決定戦を始めました`,
			pair: '回戦を始めました',
			decider: '決定戦を始めました',
			stop: '優勝決定戦をやめました',
			end: 'イベントを終えました'
		},

		refused: {
			'not-now': '少し前に状況が変わりました。確認してから、もう一度お試しください。',
			name: '名前は2〜20文字にしてください。',
			taken: 'その名前はもう使われています。',
			full: 'このイベントは満員です。',
			playing: '先に対局を終えるか、結果を入れてください。',
			offline: '接続が切れているため、送れませんでした。'
		},

		thrones: '玉座',
		suggest: (people, thrones) => `対局できる人：${people}。待ち時間が短くなる玉座の数：${thrones}。`,
		call: (names) => `${names}さんを呼ぶ`,
		and: (a, b) => `${a}さんと${b}`,
		skip: (name) => `${name}さんを飛ばす`,
		leave: (name) => `${name}さんが玉座を降りる`,
		pickFor: (name) => `${name}さんの代わりに選ぶ`,
		sideFor: (name) => `${name}さんの色`,
		making: 'まもなく盤が出ます。',
		playing: 'スマホで対局しています。',
		onBoard: '本物の盤で対局しています。どちらが勝ちましたか？',
		byHand: '結果を手で入れる',

		away: (name, minutes) => `${name}さんが${minutes}分離れています。どうしますか？`,
		wait: 'まだ待つ',
		give: (name) => `玉座を${name}さんに渡す`,

		people: '参加者',
		add: 'スマホのない人を加える',
		addGo: '加える',
		noPhone: 'スマホなし',
		isAway: '離席中',
		hidden: '名前は非表示',
		isGuest: '結果ではゲスト',
		change: (name) => `${name}さんを変更`,
		rename: '名前を変える',
		newName: (name) => `${name}さんの新しい名前`,
		hide: '名前を隠す',
		show: '名前を出す',
		makeGuest: '結果ではゲストにする',
		makeNamed: '結果に名前を出す',
		remove: '外す',

		titleHead: '1種目の優勝決定戦',
		titleHelp: '全員が同じ種目で3〜5回戦を行い、同じ得点の人と当たります。その間、玉座は休みです。',
		variant: '種目',
		rounds: '回戦数',
		begin: '優勝決定戦を始める',
		tooFew: '優勝決定戦には、対局できる人が3人以上必要です。',
		busy: '先に玉座の対局を終えてください。',
		beginRound: (round) => `第${round}回戦を始める`,
		beginDecider: '決定戦を始める',
		missing: '対局する人が休憩中です。呼び戻すか、外すか、優勝決定戦をやめてください。',
		stop: '優勝決定戦をやめる',

		settings: '設定',
		end: 'イベントを終える',
		endHelp: '結果はずっと残ります。取り消すこともできます。',
		over: 'イベントは終わりました。',
		seeResults: '結果を見る'
	},

	screen: {
		title: '大画面',
		join: '読み取って参加',
		more: (count) => `ほか${count}人`
	}
};

export default text;
