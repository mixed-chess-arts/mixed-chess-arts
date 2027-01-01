import type { Side } from '#lib/rules/index.ts';
import type { AnalysisText } from './en.ts';

const sideName: Record<Side, string> = { white: '白', black: '黒' };

const text: AnalysisText = {
	title: '検討ボード',
	description: '対局を一手ずつ振り返り、ほかの手も試せます。',
	analyse: 'この対局を振り返る',

	steps: { first: '最初の局面', back: '一手戻る', forward: '一手進む', last: '最後の局面' },
	keys: '左右の矢印キーで一手ずつ動きます。Home キーで最初、End キーで最後に移ります。',
	moves: { title: '指し手', none: 'まだ指し手がありません。盤の上で動かしてみてください。', other: '自分で試した手', back: '元の対局に戻る', turning: '分かれ目' },
	ended: (how) => `対局の結果：${how}`,
	leftOut: (count) => `このサイトのルールでは対局はここで終わるため、その後の${count}手は入れていません。`,

	engine: {
		title: 'エンジン',
		intro: 'どちらが良いか、どの手が最善かを調べます。お使いの端末の中で動きます。',
		on: 'エンジンを使う',
		off: 'エンジンを止める',
		loading: 'エンジンを準備しています。',
		working: 'エンジンが考えています。',
		done: (depth) => `終わりました。${depth}手先まで読みました。`,
		failed: 'エンジンが止まりました。接続を確かめて、もう一度お試しください。',
		retry: 'もう一度',
		over: '対局は終わっているので、調べることはありません。',
		paused: '分かれ目を探しています。お待ちください。',
		chance: (percent) => `白が勝つ見込み：${percent}%`,
		even: 'ほぼ互角です。',
		slightly: (side) => `${sideName[side]}が少し良いです。`,
		clearly: (side) => `${sideName[side]}が良いです。`,
		winning: (side) => `${sideName[side]}が勝勢です。`,
		forced: (side, moves) => `${sideName[side]}があと${moves}手で勝ちます。`,
		lines: '最善の手順',
		follow: '手順をタップすると、一手ずつ見られます。'
	},

	turning: {
		title: '分かれ目',
		intro: '対局を一度通して調べ、形勢が大きく動いた三手に印を付けます。',
		find: '分かれ目を探す',
		cancel: 'やめる',
		progress: (done, all) => `${all}局面のうち${done}番目です。`,
		none: 'この対局に大きな動きはありません。',
		change: (before, after) => `白が勝つ見込みが${before}%から${after}%になりました。`
	},

	share: {
		title: '共有',
		link: 'リンクをコピー',
		linkNote: 'リンクに対局がすべて入っています。こちらには何も保存しません。',
		position: '局面をコピー',
		copied: 'コピーしました。',
		failed: 'ブラウザがコピーを許可しませんでした。'
	},

	video: {
		title: '動画用',
		wide: '横長の画像',
		tall: '縦長の画像',
		saved: '画像を保存しました。',
		failed: '画像を作れませんでした。',
		clean: '盤だけを表示',
		copy: 'パズル動画用にコピー',
		copyNote: 'この局面とその後の手をコピーします。動画ツールで使えるのは、必ず勝てる手順だけです。'
	},

	clean: { label: '盤だけを表示', leave: '閉じる' },

	open: {
		title: '別の対局を開く',
		variant: '最初の局面から始める',
		paste: 'または、対局、指し手、局面を貼り付ける',
		pasteNote: (variant) => `Lichess や PyChess からコピーした対局には種目が書かれています。それ以外は${variant}として読みます。`,
		button: '開く',
		confirm: '最初の局面を開きますか？今の指し手は消えます。'
	},

	problem: {
		empty: '開くものがありません。先に貼り付けてください。',
		unreadable: 'このリンクや対局は壊れていて、開けません。',
		variant: (name) => `この種目はありません：${name}。`,
		position: (variant) => `${variant}の局面として読めませんでした。別の種目ではありませんか？`,
		move: (number, side, move) => `${sideName[side]}の${number}手目に問題があります。「${move}」はそこでは指せません。`,
		playing: 'この対局はまだ続いています。終わってから振り返ることができます。',
		failed: '盤を読み込めませんでした。接続を確かめて、もう一度お試しください。'
	}
};

export default text;
