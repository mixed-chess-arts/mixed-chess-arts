import type { Side } from '#lib/rules/types.ts';
import type { MatchText } from './en.ts';

const sideName: Record<Side, string> = { white: 'Trắng', black: 'Đen' };

const text: MatchText = {
	title: 'Trận MCA',
	description: 'Hai người, tối đa ba hiệp, mỗi hiệp một môn cờ khác nhau.',
	intro: 'Hai người, tối đa ba hiệp, mỗi hiệp một môn cờ khác nhau. Ai thắng hai hiệp trước là thắng trận.',
	loading: 'Đang tìm trận đấu.',
	failed: 'Máy chủ không trả lời. Hãy kiểm tra kết nối rồi thử lại.',
	round: (round) => `Hiệp ${round}`,

	how: {
		title: 'Trận đấu diễn ra thế nào',
		steps: [
			{ title: 'Cấm', text: 'Tung đồng xu để biết ai cấm trước. Mỗi người loại một môn cờ.' },
			{ title: 'Chọn bí mật', text: 'Mỗi người chọn một môn cờ và một môn dự bị. Lựa chọn của hai người được mở cùng lúc.' },
			{ title: 'Thi đấu', text: 'Mỗi môn đã chọn đấu một hiệp. Người không chọn môn đó được chọn bên.' },
			{ title: 'Phân định', text: 'Nếu hoà 1–1, một ván Saturanga sẽ quyết định. Nếu Saturanga đã bị cấm, một môn khác sẽ được chọn ngẫu nhiên.' }
		],
		time: 'Mỗi bên có 10 phút, cộng 5 giây mỗi nước. Ván hoà được đấu lại nhanh hơn, nên hiệp nào cũng có người thắng.'
	},

	practice: {
		title: 'Tập đấu một trận',
		text: 'Đấu trọn một trận với máy. Máy cấm và chọn ngẫu nhiên.',
		go: 'Đấu với máy',
		level: 'Cấp độ của máy',
		levelNote: '1 là dễ nhất. Cấp độ giữ nguyên trong cả trận.',
		start: 'Bắt đầu trận đấu',
		you: 'Bạn',
		computer: 'Máy',
		leave: 'Kết thúc trận này',
		confirmLeave: 'Kết thúc trận này? Bạn sẽ không thể chơi tiếp.',
		notSaved: 'Trình duyệt này không cho lưu. Nếu đóng trang, trận đấu của bạn sẽ mất.'
	},

	friend: {
		title: 'Đấu với người quen',
		text: 'Gửi liên kết cho họ. Không ai cần tài khoản.',
		name: 'Tên của bạn',
		nameNote: 'Từ 2 đến 20 chữ. Đối thủ sẽ thấy tên này.',
		badName: 'Hãy dùng tên từ 2 đến 20 chữ.',
		make: 'Lấy liên kết',
		making: 'Đang tạo liên kết.'
	},
	link: {
		title: 'Gửi liên kết này cho đối thủ',
		label: 'Liên kết đến trận đấu',
		message: 'Đấu với mình một trận MCA nhé.',
		waiting: 'Trận đấu bắt đầu khi họ bấm Chơi. Bạn có thể đóng trang này rồi mở lại liên kết trên máy này.'
	},
	invite: { title: (name) => `${name} muốn đấu một trận MCA với bạn`, play: 'Chơi' },
	full: { title: 'Trận này đã đủ người', text: 'Đã có hai người đang chơi. Bạn có thể tạo trận của riêng mình.' },
	gone: { title: 'Trận này không còn nữa', text: 'Trận đấu bị xoá 7 ngày sau khi kết thúc, hoặc sau 14 ngày nếu không ai vào. Cũng có thể liên kết bị thiếu.' },
	elsewhere: { title: 'Trận này đang mở ở quá nhiều nơi', text: 'Hãy đóng các trang khác, rồi tải lại trang này.' },
	startOwn: 'Tạo trận mới',

	ban: {
		toss: (who) => (who === null ? 'Bạn thắng lượt tung đồng xu nên được cấm trước.' : `${who} thắng lượt tung đồng xu và cấm trước.`),
		title: 'Cấm một môn cờ',
		note: 'Trận này sẽ không ai chơi môn đó.',
		button: (variant) => `Cấm ${variant}`,
		choose: 'Chọn một môn cờ',
		waiting: (name) => `${name} đang chọn môn để cấm`
	},

	pick: {
		title: 'Chọn bí mật',
		note: (name) => `${name} không thấy gì cho đến khi cả hai đã chọn.`,
		pick: 'Môn bạn chọn',
		reserve: 'Môn dự bị của bạn',
		reserveNote: 'Chỉ dùng khi cả hai chọn cùng một môn và bạn thua hiệp đó.',
		lock: 'Chốt',
		locked: 'Bạn đã chốt lựa chọn',
		has: (name) => `${name} đã chọn xong.`,
		hasNot: (name) => `${name} vẫn đang chọn.`
	},

	corner: {
		side: 'Chọn bên',
		sideNote: 'Trắng đi trước. Nếu bạn không kịp chọn, đồng xu sẽ quyết định.',
		theyChoose: (name) => `${name} đang chọn bên.`,
		youPlay: (side) => `Bạn cầm quân ${sideName[side]}.`,
		random: (decider) => `${decider} đã bị cấm, nên môn này được chọn ngẫu nhiên.`,
		tossed: (side) => `Đồng xu chọn cho bạn quân ${sideName[side]}.`,
		replay: 'Ván vừa rồi hoà. Đổi bên và đấu lại nhanh hơn.',
		last: 'Lại hoà, nên một ván cuối sẽ quyết định hiệp này. Trắng phải thắng. Hoà được tính là Đen thắng.',
		lastTime: (white, black, seconds) => `Trắng có ${white}\u00a0phút, Đen có ${black}\u00a0phút, cộng ${seconds}\u00a0giây mỗi nước.`,
		startsIn: (time) => `Bắt đầu sau ${time}, hoặc khi cả hai sẵn sàng.`,
		ready: 'Sẵn sàng',
		waiting: (name) => `Bạn đã sẵn sàng. Đang chờ ${name}.`,
		isReady: (name) => `${name} đã sẵn sàng.`
	},

	game: {
		replay: 'Đấu lại',
		last: 'Ván cuối. Trắng phải thắng. Hoà được tính là Đen thắng.',
		confirmResign: 'Xin thua ván này? Bạn sẽ thua hiệp này.',
		theirMove: (name) => `Đến lượt ${name}.`,
		drawCounts: (side) => `Hoà, nên ${sideName[side]} thắng hiệp này.`,
		onward: 'Tiếp tục'
	},

	card: {
		against: (one, two) => `${one} gặp ${two}`,
		score: (one, a, two, b) => `${one} ${a}, ${two} ${b}`,
		firstTo: (wins) => `Thắng trước ${wins} hiệp`,
		picks: (pick, reserve) => `${pick}, dự bị ${reserve}`,
		pick: (who) => (who === null ? 'Bạn chọn' : `${who} chọn`),
		reserve: (who) => (who === null ? 'Dự bị của bạn' : `Dự bị của ${who}`),
		both: 'Cả hai cùng chọn',
		decider: 'Quyết định trận đấu',
		banned: (who) => (who === null ? 'Bạn cấm' : `${who} cấm`),
		open: 'Còn chọn được',
		next: 'Tiếp theo',
		playing: 'Đang đấu',
		won: (who) => (who === null ? 'Bạn thắng' : `${who} thắng`),
		byReplay: 'Thắng ở ván đấu lại',
		byLast: 'Thắng ở ván cuối',
		seven: 'Bảy môn cờ',
		look: 'Xem lại ván này',
		lookAt: (game) => `Xem lại ván ${game}`
	},

	over: {
		won: (who) => (who === null ? 'Bạn thắng trận' : `${who} thắng trận`),
		claimed: (who) => (who === null ? 'Đối thủ đã rời đi, nên bạn thắng trận.' : `Bạn vắng mặt quá lâu, nên ${who} đã nhận phần thắng.`),
		abandoned: 'Không có kết quả',
		abandonedNote: 'Suốt một ngày không ai quay lại, nên trận đấu đã kết thúc.',
		rematch: 'Đấu lại',
		offered: (name) => `${name} muốn đấu lại. Trận mới bắt đầu từ lượt cấm.`,
		asked: (name) => `Bạn đã mời đấu lại. Đang chờ ${name}.`,
		picture: 'Lưu ảnh',
		noPicture: 'Trình duyệt không tạo được ảnh.'
	},

	away: {
		lost: (name) => `${name} bị mất kết nối.`,
		clock: 'Đồng hồ vẫn chạy.',
		claimIn: (time) => `Nếu họ không quay lại sau ${time}, bạn có thể nhận phần thắng.`,
		claim: 'Nhận phần thắng',
		confirmClaim: 'Nhận phần thắng? Trận đấu kết thúc ngay và bạn thắng.'
	}
};

export default text;
