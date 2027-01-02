import type { Side } from '#lib/rules/types.ts';
import type { ChallengeText } from './en.ts';

const sideName: Record<Side, string> = { white: '白', black: '黒' };

const text: ChallengeText = {
	title: '友だちに挑戦',
	description: 'リンクを送って、それぞれの端末で対戦できます。',
	loading: '対局を探しています。',

	make: {
		intro: 'ゲームを選んで、友だちにリンクを送りましょう。どちらもアカウントは要りません。',
		variant: 'ゲーム',
		side: 'あなたの色',
		random: 'ランダム',
		time: '持ち時間',
		timeNote: '1手ごとに秒数が加わります。2人とも1手目を指すと、時計が動き始めます。',
		getLink: 'リンクを作る',
		making: 'リンクを作っています。'
	},
	sides: sideName,
	time: (minutes, seconds) => `${minutes}分＋${seconds}秒`,
	noClock: '時間制限なし',
	failed: '対局サーバーから返事がありません。接続を確認して、もう一度お試しください。',
	tooMany: '対局をたくさん作りました。1分ほど待ってから、もう一度お試しください。',
	retry: 'もう一度',

	link: {
		title: 'このリンクを友だちに送ってください',
		label: '対局のリンク',
		copy: 'リンクをコピー',
		copied: 'コピーしました。',
		notCopied: 'ブラウザがコピーを許可しませんでした。',
		share: '共有',
		message: (variant) => `${variant}で対戦しよう。`,
		waiting: '友だちが「対戦する」を押すと始まります。このページを閉じても、この端末で同じリンクを開けば戻れます。'
	},

	invite: {
		title: (variant) => `友だちから${variant}の挑戦です`,
		youPlay: (side) => `あなたは${sideName[side]}です。`,
		rules: '2分でわかるルールを読む',
		play: '対戦する'
	},
	full: { title: 'この対局は満員です', text: 'すでに2人が対戦しています。自分で新しい対局を作れます。' },
	gone: { title: 'この対局はもうありません', text: '対局は最後の手から14日後、終わった対局は7日後に消えます。リンクが途中で切れている場合もあります。' },
	elsewhere: { title: 'この対局を開きすぎています', text: 'ほかのタブを閉じてから、このページを読み込み直してください。' },
	startOwn: '新しい対局を作る',

	you: 'あなた',
	opponent: '相手',
	theirMove: '相手の番です。',
	offline: '接続が切れました。つなぎ直しています。',
	lost: '相手の接続が切れました。',
	lostClock: '時計は動き続けます。',
	lostNoClock: '相手はいつでも戻れます。',
	setup: {
		yours: '配置を選んでください。',
		theirs: '相手が配置を選んでいます。',
		swap: '馬と象を入れかえる',
		left: '左',
		right: '右',
		ready: '決定'
	},
	resign: '投了',
	confirmResign: '投了しますか？',

	again: {
		rematch: '再戦',
		different: 'ほかのゲームを試す',
		offered: (variant, side) => `相手が${variant}で対戦したいと言っています。あなたは${sideName[side]}です。`,
		accept: '対戦する',
		asked: (variant) => `${variant}での対戦を申し込みました。相手の返事を待っています。`
	}
};

export default text;
