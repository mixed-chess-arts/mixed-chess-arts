import type { SevenText } from './en.ts';

const text: SevenText = {
	title: '你的七邊徽章',
	description: '徽章有七條邊，每條邊代表一個棋種。下完一局，就填滿一條。',
	intro: '七條邊，七個棋種。每個棋種下完一局，就能填滿徽章。輸贏都算。',

	progress: (done) => `已完成 ${done}/7。`,
	next: (variant) => `下一個：${variant}。`,
	all: '七個棋種全部完成。你是真正的全能棋手。',
	states: { solid: '在這裡下完過', outline: '在別處下過', empty: '還沒試過' },
	sides: '七條邊',
	see: '查看你的徽章',

	filled: (variant) => `新填滿一條邊：${variant}。`,
	cheer: (done) => ['第一條邊！', '兩種達成！', '三種達成！', '七種已有四種！', '七種已有五種！', '七種已有六種！', '七種全部達成！'][done - 1],

	share: '分享圖片',
	saved: '圖片已儲存。',
	notShared: '沒有成功，請再試一次。',
	kept: '徽章只存在這個瀏覽器裡。清除瀏覽器資料就會刪除它。',
	clear: '清空我的徽章',
	confirmClear: '要清空徽章嗎？清空後無法復原。',
	cleared: '徽章已清空。',

	passport: {
		title: '棋種護照',
		description: '輸入 Lichess 使用者名稱，看看這位棋手試過七個棋種中的幾個。',
		intro: '已經在 Lichess 下棋了嗎？看看七個棋種你試過幾個。',
		name: 'Lichess 使用者名稱',
		look: '查看',
		looking: '正在詢問 Lichess…',
		privacy: '你的瀏覽器直接詢問 Lichess，我們看不到這個名稱。',
		anyone: '任何人都可以輸入任何名稱，所以這不能證明什麼，只是好玩。',

		played: (list, rest) => `你下過${list}，其他 ${rest} 個棋種還沒下過。`,
		part: (games, variant) => ` ${games} 局${variant}`,
		total: (tried) => `七個棋種，你試過 ${tried} 個。`,
		withHere: '其中包括你在這裡下完的棋種。',
		only: '七個棋種中，Lichess 有三個：西洋棋、有子必吃和原子棋。',
		level: (variant, level) => `${variant}：我們的電腦難度 ${level} 應該適合你。`,

		badName: '這不是 Lichess 使用者名稱。名稱有 2 到 30 個字元，只能用英文字母、數字、_ 或 -。',
		missing: 'Lichess 上沒有這個名稱。請檢查拼字。',
		closed: '這個 Lichess 帳號已關閉。',
		none: '這個帳號還沒下過我們的棋種。七個棋種都在等你。',
		wait: 'Lichess 要我們慢一點。請一分鐘後再試。',
		failed: '連不上 Lichess。請檢查網路後再試。',

		save: '存入我的徽章',
		savedToBadge: '已儲存。這些邊現在是空心的。在這裡下完一局，就能填滿。',
		nothingKept: '不點「存入我的徽章」，就什麼都不會儲存。點了也只儲存是哪些棋種，不儲存名稱和局數。'
	}
};

export default text;
