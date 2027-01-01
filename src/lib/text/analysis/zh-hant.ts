import type { Side } from '#lib/rules/index.ts';
import type { AnalysisText } from './en.ts';

const sideName: Record<Side, string> = { white: '白方', black: '黑方' };

const text: AnalysisText = {
	title: '分析棋盤',
	description: '一步步回顧對局，看看還有什麼別的走法。',
	analyse: '回顧這一局',

	steps: { first: '最初局面', back: '後退一步', forward: '前進一步', last: '最後局面' },
	keys: '按左右方向鍵可以一步步回顧對局。按 Home 鍵回到開頭，按 End 鍵跳到結尾。',
	moves: { title: '著法', none: '還沒有著法。在棋盤上走一步吧。', other: '你的走法', back: '回到原來的對局', turning: '轉折點' },
	ended: (how) => `對局結果：${how}`,
	leftOut: (count) => `按我們的規則，對局到這裡就結束了，所以後面的 ${count} 步沒有放進來。`,

	engine: {
		title: '引擎',
		intro: '看看哪一方比較好，以及最好的走法。引擎在你的裝置上執行。',
		on: '開啟引擎',
		off: '關閉引擎',
		loading: '正在準備引擎。',
		working: '引擎正在計算。',
		done: (depth) => `計算完成，往前看了 ${depth} 步。`,
		failed: '引擎停止了。請檢查網路，再試一次。',
		retry: '再試一次',
		over: '對局已經結束，沒有什麼要計算的。',
		paused: '正在尋找轉折點，請稍等。',
		chance: (percent) => `白方獲勝的機會：${percent}%`,
		even: '雙方差不多。',
		slightly: (side) => `${sideName[side]}稍好。`,
		clearly: (side) => `${sideName[side]}比較好。`,
		winning: (side) => `${sideName[side]}勝勢。`,
		forced: (side, moves) => `${sideName[side]} ${moves} 步內必勝。`,
		lines: '最佳走法',
		follow: '點一條走法，就可以一步步看下去。'
	},

	turning: {
		title: '轉折點',
		intro: '把對局看一遍，標出變化最大的三步棋。',
		find: '尋找轉折點',
		cancel: '取消',
		progress: (done, all) => `第 ${done} 個局面，共 ${all} 個。`,
		none: '這一局沒有大的變化。',
		change: (before, after) => `白方獲勝的機會從 ${before}% 變成 ${after}%。`
	},

	share: {
		title: '分享',
		link: '複製連結',
		linkNote: '連結裡有整盤對局。我們不會儲存任何內容。',
		position: '複製局面',
		copied: '已複製。',
		failed: '瀏覽器不允許複製。'
	},

	video: {
		title: '製作影片',
		wide: '橫向圖片',
		tall: '直向圖片',
		saved: '圖片已儲存。',
		failed: '圖片沒有做成。',
		clean: '只看棋盤',
		copy: '複製給謎題影片',
		copyNote: '複製目前局面和後面的著法。我們的影片工具要求這些著法是必勝的。'
	},

	clean: { label: '只看棋盤', leave: '關閉' },

	open: {
		title: '開啟別的對局',
		variant: '從空白對局開始',
		paste: '或者貼上對局、著法或局面',
		pasteNote: (variant) => `從 Lichess 或 PyChess 複製的對局會寫明棋種。其他內容會當作${variant}來讀。`,
		button: '開啟',
		confirm: '要從頭開始嗎？這裡的著法不會保留。'
	},

	problem: {
		empty: '沒有可以開啟的內容。請先貼上。',
		unreadable: '這個連結或對局已損壞，打不開。',
		variant: (name) => `我們沒有這個棋種：${name}。`,
		position: (variant) => `這不是我們能讀的${variant}局面。會不會是別的棋種？`,
		move: (number, side, move) => `${sideName[side]}第 ${number} 步有問題：那裡不能走「${move}」。`,
		playing: '這一局還在進行。結束之後才能回顧。',
		failed: '棋盤沒有載入成功。請檢查網路，再試一次。'
	}
};

export default text;
