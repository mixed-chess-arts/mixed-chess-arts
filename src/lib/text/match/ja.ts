import type { Side } from '#lib/rules/types.ts';
import type { MatchText } from './en.ts';

const sideName: Record<Side, string> = { white: '白', black: '黒' };

const text: MatchText = {
	title: 'MCAマッチ',
	description: '2人で、毎回ちがう種目で戦います。',
	intro: '2人で交互に種目を禁止し、残った種目で戦います。',
	tie: 'タイブレーク',
	formats: {
		title: 'マッチの種類',
		normal: { name: '通常', note: '1人2つずつ種目を禁止します。最大3ラウンドで、先に2勝した人の勝ちです。' },
		championship: { name: 'タイトル戦', note: '1人1つずつ種目を禁止します。最大5ラウンドで、先に3勝した人の勝ちです。' }
	},
	loading: 'マッチを探しています。',
	failed: '対局サーバーから返事がありません。接続を確認して、もう一度お試しください。',
	round: (round) => `第${round}ラウンド`,

	how: {
		title: 'マッチの流れ',
		steps: [
			{ title: '禁止', text: 'コイントスで先に禁止する人を決め、交互に禁止します。' },
			{ title: '選択', text: '後に禁止した人が第1ラウンドの種目を選び、もう1人が先に指します。' },
			{ title: '続き', text: '負けた人が次の種目を選び、先に指します。引き分けなら、同じ人がもう一度選びます。' },
			{ title: '勝利', text: '先に2勝、タイトル戦では3勝した人の勝ちです。最後に同点なら、短い対局で決めます。' }
		],
		time: '持ち時間は各10分、1手ごとに5秒加わります。'
	},

	practice: {
		title: 'マッチを練習する',
		text: 'コンピューターと1マッチ通して対戦します。相手の禁止と選択はランダムです。',
		go: 'コンピューターと対戦',
		level: 'コンピューターのレベル',
		levelNote: '1がいちばんやさしいレベルです。マッチの間は変わりません。',
		start: 'マッチを始める',
		you: 'あなた',
		computer: 'コンピューター',
		leave: 'このマッチをやめる',
		confirmLeave: 'このマッチをやめますか？ あとで続けることはできません。',
		notSaved: 'このブラウザーでは保存できません。ページを閉じると、マッチは消えます。'
	},

	friend: {
		title: '知り合いと対戦する',
		text: '相手にリンクを送りましょう。どちらもアカウントは要りません。',
		name: 'あなたの名前',
		nameNote: '2〜20文字。相手に表示されます。',
		badName: '名前は2〜20文字で入力してください。',
		make: 'リンクを作る',
		making: 'リンクを作っています。'
	},
	link: {
		title: 'このリンクを相手に送ってください',
		label: 'マッチのリンク',
		message: 'MCAマッチで対戦しよう。',
		waiting: '相手が「対戦する」を押すと始まります。このページを閉じても、この端末で同じリンクを開けば戻れます。'
	},
	invite: { title: (name) => `${name}さんからMCAマッチの挑戦です`, play: '対戦する' },
	full: { title: 'このマッチは満員です', text: 'すでに2人が対戦しています。自分で新しいマッチを作れます。' },
	gone: { title: 'このマッチはもうありません', text: 'マッチは終了の7日後、相手が来なければ14日後に消えます。リンクが途中で切れている場合もあります。' },
	elsewhere: { title: 'このマッチを開きすぎています', text: 'ほかのタブを閉じてから、このページを読み込み直してください。' },
	startOwn: '新しいマッチを作る',

	ban: {
		toss: (who) => (who === null ? 'コイントスに勝ちました。あなたが先に禁止します。' : `コイントスの勝者は${who}。先に禁止します。`),
		title: '種目を1つ禁止する',
		note: 'このマッチでは使われなくなります。',
		button: (variant) => `${variant}を禁止`,
		choose: '種目を選ぶ',
		waiting: (name) => `${name}が禁止する種目を選んでいます`
	},

	pick: {
		title: '次の種目を選ぶ',
		first: (name) => `後に禁止したので、あなたが選びます。先に指すのは${name}です。`,
		lost: '前のラウンドに負けたので、あなたが選び、先に指します。',
		again: '引き分けだったので、もう一度あなたが選び、先に指します。',
		button: (variant) => `${variant}で対戦`,
		waiting: (name) => `${name}が次の種目を選んでいます`
	},

	corner: {
		youPlay: (side) => `あなたは${sideName[side]}です。`,
		only: '残っている種目はこれだけです。',
		tossed: (side) => `コイントスの結果、あなたは${sideName[side]}です。`,
		replay: '同点なので、最後の種目を白と黒を入れかえ、短い時間でもう一度指します。',
		last: 'また引き分けなので、最後の1局でマッチを決めます。白は勝つしかなく、引き分けは黒の勝ちになります。',
		lastTime: (white, black, seconds) => `白は${white}分、黒は${black}分。1手ごとに${seconds}秒加わります。`,
		startsIn: (time) => `あと${time}で始まります。2人とも準備ができれば、すぐに始まります。`,
		ready: '準備OK',
		waiting: (name) => `準備ができました。${name}を待っています。`,
		isReady: (name) => `${name}は準備ができました。`
	},

	game: {
		replay: '指し直し',
		last: '最後の1局。白は勝つしかなく、引き分けは黒の勝ちになります。',
		confirmResign: '投了しますか？ このラウンドは負けになります。',
		theirMove: (name) => `${name}の番です。`,
		drawCounts: (side) => `引き分けなので、マッチは${sideName[side]}の勝ちです。`,
		onward: '続ける'
	},

	card: {
		against: (one, two) => `${one} 対 ${two}`,
		score: (one, a, two, b) => `${one} ${a}、${two} ${b}`,
		firstTo: (wins) => `${wins}勝先取`,
		bans: (one, two) => (two ? `禁止：${one}、${two}` : `禁止：${one}`),
		pick: (who) => (who === null ? 'あなたの選択' : `${who}の選択`),
		banned: (who) => (who === null ? 'あなたが禁止' : `${who}が禁止`),
		open: '選択可',
		next: '次の対局',
		playing: '対局中',
		won: (who) => (who === null ? 'あなたの勝ち' : `${who}の勝ち`),
		drawn: '引き分け',
		byReplay: '指し直しで決着',
		byLast: '最後の1局で決着',
		seven: '7つの種目',
		look: '対局を振り返る',
		lookAt: (game) => `第${game}局を振り返る`
	},

	over: {
		won: (who) => (who === null ? 'マッチはあなたの勝ちです' : `マッチは${who}の勝ちです`),
		claimed: (who) => (who === null ? '相手がいなくなったので、あなたの勝ちです。' : `長く離れていたため、${who}が勝ちを宣言しました。`),
		abandoned: '結果なし',
		abandonedNote: '1日だれも戻らなかったので、マッチは終わりました。',
		rematch: '再戦',
		offered: (name) => `${name}が再戦を希望しています。禁止からやり直します。`,
		asked: (name) => `再戦を申し込みました。${name}の返事を待っています。`,
		picture: '画像を保存',
		noPicture: 'ブラウザーで画像を作れませんでした。'
	},

	away: {
		lost: (name) => `${name}の接続が切れました。`,
		clock: '時計は動き続けます。',
		claimIn: (time) => `あと${time}で戻らなければ、勝ちを宣言できます。`,
		claim: '勝ちを宣言する',
		confirmClaim: '勝ちを宣言しますか？ マッチはここで終わり、あなたの勝ちになります。'
	}
};

export default text;
