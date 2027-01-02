import type { Side } from '#lib/rules/types.ts';
import type { MatchText } from './en.ts';

const sideName: Record<Side, string> = { white: '白', black: '黒' };

const text: MatchText = {
	title: 'MCAマッチ',
	description: '2人で最大3ラウンド。毎回ちがう種目で戦います。',
	intro: '2人で最大3ラウンド。毎回ちがう種目で戦い、先に2勝した人の勝ちです。',
	loading: 'マッチを探しています。',
	failed: '対局サーバーから返事がありません。接続を確認して、もう一度お試しください。',
	round: (round) => `第${round}ラウンド`,

	how: {
		title: 'マッチの流れ',
		steps: [
			{ title: '禁止', text: 'コイントスで先に選ぶ人を決め、1人1つずつ種目を外します。' },
			{ title: 'ひそかに選ぶ', text: '種目を1つと、予備を1つ選びます。2人の選択は同時に公開されます。' },
			{ title: '対戦', text: 'それぞれが選んだ種目で1ラウンドずつ。その種目を選ばなかった人が白か黒を決めます。' },
			{ title: '決着', text: '1勝1敗なら、チャトランガ1局で決めます。チャトランガが外されていれば、別の種目をランダムに選びます。' }
		],
		time: '持ち時間は各10分、1手ごとに5秒加わります。引き分けは短い時間で指し直すので、どのラウンドにも勝者がいます。'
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
		title: 'ひそかに選ぶ',
		note: (name) => `2人とも選び終わるまで、${name}には何も見えません。`,
		pick: 'あなたの選択',
		reserve: 'あなたの予備',
		reserveNote: '2人が同じ種目を選び、あなたがそのラウンドに負けたときだけ使います。',
		lock: '決定',
		locked: '選択を決定しました',
		has: (name) => `${name}は選び終わりました。`,
		hasNot: (name) => `${name}はまだ選んでいます。`
	},

	corner: {
		side: '白か黒を選ぶ',
		sideNote: '先に動くのは白です。時間内に選ばなければ、コイントスで決まります。',
		theyChoose: (name) => `${name}が白か黒を選んでいます。`,
		youPlay: (side) => `あなたは${sideName[side]}です。`,
		random: (decider) => `${decider}が外されたため、この種目がランダムに選ばれました。`,
		tossed: (side) => `コイントスの結果、あなたは${sideName[side]}です。`,
		replay: '引き分けでした。白と黒を入れかえ、短い時間で指し直します。',
		last: 'また引き分けなので、最後の1局でこのラウンドを決めます。白は勝つしかなく、引き分けは黒の勝ちになります。',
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
		drawCounts: (side) => `引き分けなので、このラウンドは${sideName[side]}の勝ちです。`,
		onward: '続ける'
	},

	card: {
		against: (one, two) => `${one} 対 ${two}`,
		score: (one, a, two, b) => `${one} ${a}、${two} ${b}`,
		firstTo: (wins) => `${wins}勝先取`,
		picks: (pick, reserve) => `${pick}、予備は${reserve}`,
		pick: (who) => (who === null ? 'あなたの選択' : `${who}の選択`),
		reserve: (who) => (who === null ? 'あなたの予備' : `${who}の予備`),
		both: '2人とも選択',
		decider: '決着の1局',
		banned: (who) => (who === null ? 'あなたが禁止' : `${who}が禁止`),
		open: '選択可',
		next: '次の対局',
		playing: '対局中',
		won: (who) => (who === null ? 'あなたの勝ち' : `${who}の勝ち`),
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
