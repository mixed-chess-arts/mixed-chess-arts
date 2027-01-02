import type { Side } from '#lib/rules/types.ts';
import type { ChallengeText } from './en.ts';

const sideName: Record<Side, string> = { white: 'Trắng', black: 'Đen' };

const text: ChallengeText = {
	title: 'Thách đấu bạn bè',
	description: 'Gửi liên kết và chơi với bạn, mỗi người một máy.',
	loading: 'Đang tìm ván cờ.',

	make: {
		intro: 'Chọn loại cờ rồi gửi liên kết cho bạn. Không ai cần tài khoản.',
		variant: 'Loại cờ',
		side: 'Bạn cầm quân',
		random: 'Ngẫu nhiên',
		time: 'Thời gian mỗi bên',
		timeNote: 'Sau mỗi nước, bạn được cộng thêm số giây đó. Đồng hồ chạy khi cả hai đã đi nước đầu.',
		getLink: 'Lấy liên kết',
		making: 'Đang tạo liên kết.'
	},
	sides: sideName,
	time: (minutes, seconds) => `${minutes}\u00a0phút + ${seconds}\u00a0giây`,
	noClock: 'Không tính giờ',
	failed: 'Máy chủ không trả lời. Hãy kiểm tra kết nối rồi thử lại.',
	tooMany: 'Bạn đã tạo nhiều ván. Hãy chờ một phút rồi thử lại.',
	retry: 'Thử lại',

	link: {
		title: 'Gửi liên kết này cho bạn của bạn',
		label: 'Liên kết đến ván cờ',
		copy: 'Chép liên kết',
		copied: 'Đã chép.',
		notCopied: 'Trình duyệt không cho phép chép.',
		share: 'Chia sẻ',
		message: (variant) => `Chơi ${variant} với mình nhé.`,
		waiting: 'Ván cờ bắt đầu khi bạn của bạn bấm Chơi. Bạn có thể đóng trang này rồi mở lại liên kết trên máy này.'
	},

	invite: {
		title: (variant) => `Bạn của bạn muốn chơi ${variant}`,
		youPlay: (side) => `Bạn cầm quân ${sideName[side]}.`,
		rules: 'Đọc luật trong hai phút',
		play: 'Chơi'
	},
	full: { title: 'Ván này đã đủ người', text: 'Đã có hai người đang chơi. Bạn có thể tạo ván của mình.' },
	gone: { title: 'Ván này không còn nữa', text: 'Ván cờ bị xóa 14 ngày sau nước cuối, hoặc 7 ngày sau khi kết thúc. Cũng có thể liên kết bị thiếu.' },
	elsewhere: { title: 'Ván này đang mở ở quá nhiều nơi', text: 'Hãy đóng các trang khác, rồi tải lại trang này.' },
	startOwn: 'Tạo ván mới',

	you: 'Bạn',
	opponent: 'Đối thủ',
	theirMove: 'Đến lượt đối thủ.',
	offline: 'Bạn bị mất kết nối. Đang thử lại.',
	lost: 'Đối thủ bị mất kết nối.',
	lostClock: 'Đồng hồ vẫn chạy.',
	lostNoClock: 'Họ có thể quay lại bất cứ lúc nào.',
	setup: {
		yours: 'Hãy chọn cách xếp quân.',
		theirs: 'Đối thủ đang chọn cách xếp quân.',
		swap: 'Đổi chỗ Mã và Tượng',
		left: 'Trái',
		right: 'Phải',
		ready: 'Xong'
	},
	resign: 'Xin thua',
	confirmResign: 'Bạn xin thua ván này?',

	again: {
		rematch: 'Chơi lại',
		different: 'Thử loại cờ khác',
		offered: (variant, side) => `Đối thủ muốn chơi ${variant}. Bạn sẽ cầm quân ${sideName[side]}.`,
		accept: 'Chơi',
		asked: (variant) => `Bạn đã mời chơi ${variant}. Đang chờ đối thủ.`
	}
};

export default text;
