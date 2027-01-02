import type { Side } from '#lib/rules/types.ts';
import type { ChallengeText } from './en.ts';

const sideName: Record<Side, string> = { white: '白方', black: '黑方' };

const text: ChallengeText = {
	title: '挑戰朋友',
	description: '傳個連結，和朋友各用自己的裝置對戰。',
	loading: '正在找這盤棋。',

	make: {
		intro: '選一種棋，把連結傳給朋友。雙方都不用註冊。',
		variant: '棋種',
		side: '你的一方',
		random: '隨機',
		time: '每方用時',
		timeNote: '每走一步，加上後面的秒數。雙方都走過一步後，開始計時。',
		getLink: '產生連結',
		making: '正在產生連結。'
	},
	sides: sideName,
	time: (minutes, seconds) => `${minutes} 分 + ${seconds} 秒`,
	noClock: '不限時',
	failed: '對局伺服器沒有回應。請檢查網路，再試一次。',
	tooMany: '你開了太多新對局。請等一分鐘再試。',
	retry: '再試一次',

	link: {
		title: '把這個連結傳給朋友',
		label: '對局連結',
		copy: '複製連結',
		copied: '已複製。',
		notCopied: '瀏覽器不允許複製。',
		share: '分享',
		message: (variant) => `來和我下一盤${variant}吧。`,
		waiting: '朋友點「開始」後，對局就開始。你可以關掉這個頁面，再用這台裝置打開同一個連結。'
	},

	invite: {
		title: (variant) => `朋友想和你下${variant}`,
		youPlay: (side) => `你是${sideName[side]}。`,
		rules: '看看兩分鐘規則',
		play: '開始'
	},
	full: { title: '這盤棋人滿了', text: '已經有兩個人在下了。你可以自己開一盤。' },
	gone: { title: '這盤棋已經不在了', text: '對局在最後一步的 14 天後刪除，下完的在 7 天後刪除。也可能是連結不完整。' },
	elsewhere: { title: '這盤棋打開的地方太多了', text: '請關掉其他分頁，再重新整理這個頁面。' },
	startOwn: '新開一盤',

	you: '你',
	opponent: '對手',
	theirMove: '輪到對手走。',
	offline: '你的網路斷了，正在重新連線。',
	lost: '對手斷線了。',
	lostClock: '時鐘繼續走。',
	lostNoClock: '對手隨時可以回來。',
	setup: {
		yours: '請選擇擺法。',
		theirs: '對手正在選擇擺法。',
		swap: '交換馬和象',
		left: '左邊',
		right: '右邊',
		ready: '選好了'
	},
	resign: '認輸',
	confirmResign: '確定認輸嗎？',

	again: {
		rematch: '再來一盤',
		different: '換一種棋',
		offered: (variant, side) => `對手想下${variant}。你是${sideName[side]}。`,
		accept: '開始',
		asked: (variant) => `你邀請對手下${variant}，正在等對手回應。`
	}
};

export default text;
