import type { Side } from '#lib/rules/index.ts';
import type { AnalysisText } from './en.ts';

const sideName: Record<Side, string> = { white: 'Trắng', black: 'Đen' };

const text: AnalysisText = {
	title: 'Bàn phân tích',
	description: 'Xem lại ván cờ từng nước và thử những nước khác.',
	analyse: 'Xem lại ván này',

	steps: { first: 'Thế cờ đầu', back: 'Lùi một nước', forward: 'Tiến một nước', last: 'Thế cờ cuối' },
	keys: 'Phím mũi tên trái và phải đi từng nước. Phím Home về đầu ván, phím End đến cuối ván.',
	moves: { title: 'Nước đi', none: 'Chưa có nước nào. Hãy đi thử trên bàn cờ.', other: 'Nước bạn thử', back: 'Về ván cờ gốc', turning: 'bước ngoặt' },
	ended: (how) => `Kết quả ván cờ: ${how}`,
	leftOut: (count) => `Theo luật của chúng tôi, ván cờ kết thúc ở đây, nên ${count} nước sau đó đã được bỏ ra.`,

	engine: {
		title: 'Máy phân tích',
		intro: 'Xem bên nào tốt hơn và những nước hay nhất. Máy chạy ngay trên thiết bị của bạn.',
		on: 'Bật máy phân tích',
		off: 'Tắt máy phân tích',
		loading: 'Đang chuẩn bị máy.',
		working: 'Máy đang tính.',
		done: (depth) => `Xong. Máy đã tính trước ${depth} nước.`,
		failed: 'Máy đã dừng. Hãy kiểm tra kết nối rồi thử lại.',
		retry: 'Thử lại',
		over: 'Ván cờ đã kết thúc nên không còn gì để tính.',
		paused: 'Hãy chờ trong lúc máy tìm bước ngoặt.',
		chance: (percent) => `Cơ hội thắng của Trắng: ${percent}%`,
		even: 'Hai bên gần ngang nhau.',
		slightly: (side) => `${sideName[side]} tốt hơn một chút.`,
		clearly: (side) => `${sideName[side]} tốt hơn.`,
		winning: (side) => `${sideName[side]} đang thắng thế.`,
		forced: (side, moves) => `${sideName[side]} thắng trong ${moves} nước.`,
		lines: 'Những cách đi hay nhất',
		follow: 'Chạm vào một cách đi để xem từng nước.'
	},

	turning: {
		title: 'Bước ngoặt',
		intro: 'Xem qua ván cờ một lần và đánh dấu ba nước thay đổi thế trận nhiều nhất.',
		find: 'Tìm bước ngoặt',
		cancel: 'Huỷ',
		progress: (done, all) => `Thế cờ ${done} trên ${all}.`,
		none: 'Ván này không có thay đổi lớn.',
		change: (before, after) => `Cơ hội thắng của Trắng từ ${before}% thành ${after}%.`
	},

	share: {
		title: 'Chia sẻ',
		link: 'Chép liên kết',
		linkNote: 'Liên kết chứa cả ván cờ. Chúng tôi không lưu gì cả.',
		position: 'Chép thế cờ',
		copied: 'Đã chép.',
		failed: 'Trình duyệt không cho phép chép.'
	},

	video: {
		title: 'Để làm video',
		wide: 'Ảnh ngang',
		tall: 'Ảnh dọc',
		saved: 'Đã lưu ảnh.',
		failed: 'Không tạo được ảnh.',
		clean: 'Chỉ xem bàn cờ',
		copy: 'Chép cho video câu đố',
		copyNote: 'Chép thế cờ này và các nước sau đó. Công cụ làm video của chúng tôi cần các nước chắc chắn thắng.'
	},

	clean: { label: 'Chỉ xem bàn cờ', leave: 'Đóng' },

	open: {
		title: 'Mở ván khác',
		variant: 'Bắt đầu từ thế cờ đầu',
		paste: 'Hoặc dán một ván cờ, các nước đi hay một thế cờ',
		pasteNote: (variant) => `Ván cờ chép từ Lichess hoặc PyChess có ghi rõ môn cờ. Những thứ khác được đọc theo ${variant}.`,
		button: 'Mở',
		confirm: 'Mở thế cờ đầu? Các nước ở đây sẽ mất.'
	},

	problem: {
		empty: 'Chưa có gì để mở. Hãy dán vào trước.',
		unreadable: 'Liên kết hoặc ván cờ này bị hỏng nên không mở được.',
		variant: (name) => `Chúng tôi không có môn cờ này: ${name}.`,
		position: (variant) => `Đây không phải thế cờ mà chúng tôi đọc được trong ${variant}. Có phải của môn khác không?`,
		move: (number, side, move) => `Nước ${number} của ${sideName[side]} bị sai: ở đó không thể đi “${move}”.`,
		playing: 'Ván này vẫn đang chơi. Bạn có thể xem lại khi ván kết thúc.',
		failed: 'Bàn cờ không tải được. Hãy kiểm tra kết nối rồi thử lại.'
	}
};

export default text;
