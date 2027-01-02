import type { SevenText } from './en.ts';

const text: SevenText = {
	title: 'あなたの七辺バッジ',
	description: 'バッジには七つの辺があり、それぞれが一つの種目です。一局終えると、辺が一つ埋まります。',
	intro: '七つの辺に、七つの種目。それぞれ一局終えると、バッジが埋まります。勝っても負けても数えます。',

	progress: (done) => `7種目中${done}種目。`,
	next: (variant) => `次は${variant}。`,
	all: '七種目すべて達成。あなたは真のオールラウンダーです。',
	states: { solid: 'ここで対局済み', outline: 'ほかの場所で対局済み', empty: 'まだ試していません' },
	sides: '七つの辺',
	see: 'バッジを見る',

	filled: (variant) => `新しい辺が埋まりました：${variant}。`,
	cheer: (done) => ['最初の一辺！', 'ダブル達成！', 'トリプル達成！', '七つのうち四つ！', '七つのうち五つ！', '七つのうち六つ！', '七つすべて達成！'][done - 1],

	share: '画像をシェア',
	saved: '画像を保存しました。',
	notShared: 'うまくいきませんでした。もう一度お試しください。',
	kept: 'バッジはこのブラウザだけに保存されます。ブラウザのデータを消すと、バッジも消えます。',
	clear: 'バッジを消す',
	confirmClear: 'バッジを消しますか？元には戻せません。',
	cleared: 'バッジを空に戻しました。',

	passport: {
		title: 'パスポート',
		description: 'Lichessのユーザー名を入れると、その人が七種目のうちいくつ試したかがわかります。',
		intro: 'Lichessで遊んでいますか？七種目のうち、いくつ試したか見てみましょう。',
		name: 'Lichessのユーザー名',
		look: '調べる',
		looking: 'Lichessに問い合わせ中…',
		privacy: 'ブラウザがLichessに直接問い合わせます。ユーザー名が私たちに届くことはありません。',
		anyone: 'だれでも、どんな名前でも入力できます。何かの証明にはならない、お楽しみの機能です。',

		played: (list, rest) => `これまでの対局は${list}。残りの${rest}種目はまだありません。`,
		part: (games, variant) => `${variant}${games}局`,
		total: (tried) => `7種目中${tried}種目を経験済みです。`,
		withHere: 'ここで終えた種目も含みます。',
		only: 'Lichessにあるのは七種目のうち三つ、チェス、アンチチェス、アトミックチェスです。',
		level: (variant, level) => `${variant}：コンピューターのレベル${level}がちょうどよさそうです。`,

		badName: 'Lichessのユーザー名ではありません。英数字と_と-だけで、2〜30文字です。',
		missing: 'その名前の人はLichessにいません。つづりを確かめてください。',
		closed: 'そのLichessアカウントは閉鎖されています。',
		none: 'このアカウントには、まだ七種目の対局がありません。七つとも、あなたを待っています。',
		wait: 'Lichessから、間隔をあけるように言われました。1分後にもう一度お試しください。',
		failed: 'Lichessにつながりません。接続を確かめて、もう一度お試しください。',

		save: 'バッジに保存',
		savedToBadge: '保存しました。これらの辺は輪郭だけになりました。ここで一局終えると埋まります。',
		nothingKept: '「バッジに保存」を押さないかぎり、何も残りません。保存するのは種目だけで、名前や対局数は残しません。'
	}
};

export default text;
