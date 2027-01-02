import type { SevenText } from './en.ts';

const text: SevenText = {
	title: 'Huy hiệu bảy cạnh',
	description: 'Huy hiệu có bảy cạnh, mỗi cạnh là một môn cờ. Chơi xong một ván là tô kín một cạnh.',
	intro: 'Bảy cạnh, bảy môn cờ. Chơi xong một ván mỗi loại để tô kín huy hiệu. Thắng hay thua đều được tính.',

	progress: (done) => `${done}/7 môn cờ.`,
	next: (variant) => `Tiếp theo: ${variant}.`,
	all: 'Đủ cả bảy. Bạn là kỳ thủ toàn năng.',
	states: { solid: 'Đã chơi xong ở đây', outline: 'Đã chơi ở nơi khác', empty: 'Chưa thử' },
	sides: 'Bảy cạnh',
	see: 'Xem huy hiệu của bạn',

	filled: (variant) => `Cạnh mới: ${variant}.`,
	cheer: (done) => ['Cạnh đầu tiên!', 'Cú đúp!', 'Cú ăn ba!', 'Bốn trên bảy!', 'Năm trên bảy!', 'Sáu trên bảy!', 'Đủ cả bảy!'][done - 1],

	share: 'Chia sẻ hình',
	saved: 'Đã lưu hình.',
	notShared: 'Không được rồi. Hãy thử lại.',
	kept: 'Huy hiệu chỉ được lưu trong trình duyệt này. Xoá dữ liệu trình duyệt thì huy hiệu cũng mất.',
	clear: 'Xoá huy hiệu của tôi',
	confirmClear: 'Xoá huy hiệu? Bạn sẽ không lấy lại được.',
	cleared: 'Huy hiệu đã trống trở lại.',

	passport: {
		title: 'Hộ chiếu',
		description: 'Nhập tên người dùng Lichess để xem người đó đã thử mấy trong bảy môn cờ.',
		intro: 'Bạn đang chơi trên Lichess? Hãy xem bạn đã thử mấy trong bảy môn cờ.',
		name: 'Tên người dùng Lichess',
		look: 'Xem',
		looking: 'Đang hỏi Lichess…',
		privacy: 'Trình duyệt của bạn hỏi thẳng Lichess. Chúng tôi không hề thấy tên này.',
		anyone: 'Ai cũng có thể nhập bất kỳ tên nào, nên đây không phải là bằng chứng. Chỉ để cho vui.',

		played: (list, rest) => `Bạn đã chơi ${list}, và chưa chơi ${rest} môn cờ còn lại.`,
		part: (games, variant) => `${games} ván ${variant.toLowerCase()}`,
		total: (tried) => `Bạn đã thử ${tried} trên 7.`,
		withHere: 'Số này gồm cả các môn cờ bạn đã chơi xong ở đây.',
		only: 'Lichess có ba trong bảy môn cờ: cờ vua, phản cờ vua và cờ nguyên tử.',
		level: (variant, level) => `${variant}: máy ở cấp độ ${level} có lẽ hợp với bạn.`,

		badName: 'Đây không phải tên người dùng Lichess. Tên có từ 2 đến 30 ký tự, gồm chữ không dấu, số, _ hoặc -.',
		missing: 'Lichess không có ai tên như vậy. Hãy kiểm tra chính tả.',
		closed: 'Tài khoản Lichess này đã đóng.',
		none: 'Tài khoản này chưa có ván nào thuộc các môn cờ của chúng tôi. Cả bảy đang chờ bạn.',
		wait: 'Lichess yêu cầu chúng tôi chậm lại. Hãy thử lại sau một phút.',
		failed: 'Không kết nối được với Lichess. Hãy kiểm tra mạng rồi thử lại.',

		save: 'Lưu vào huy hiệu của tôi',
		savedToBadge: 'Đã lưu. Các cạnh này giờ có đường viền. Chơi xong một ván ở đây để tô kín.',
		nothingKept: 'Không có gì được lưu nếu bạn không bấm “Lưu vào huy hiệu của tôi”. Khi bấm, chỉ lưu các môn cờ, không lưu tên hay số ván.'
	}
};

export default text;
