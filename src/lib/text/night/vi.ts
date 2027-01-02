import type { Side } from '#lib/rules/types.ts';
import type { NightText } from './en.ts';

const sideName: Record<Side, string> = { white: 'Trắng', black: 'Đen' };

const text: NightText = {
	title: 'Đêm thi đấu',
	description: 'Một buổi tối tranh Ngai vàng với bảy môn cờ. Quét mã, nhập tên và chơi.',
	intro: 'Một buổi tối, một ngai vàng, bảy môn cờ. Đến tận nơi hoặc chơi trực tuyến. Không cần tài khoản.',
	loading: 'Đang tìm đêm thi đấu.',
	failed: 'Máy chủ không trả lời. Hãy kiểm tra kết nối rồi thử lại.',
	tooMany: 'Có quá nhiều người thử cùng lúc. Hãy chờ một phút rồi thử lại.',
	retry: 'Thử lại',
	offline: 'Bạn bị mất kết nối. Đang thử lại.',
	guest: 'Khách',
	sides: sideName,
	time: (minutes, seconds) => `${minutes}\u00a0phút + ${seconds}\u00a0giây`,

	rules: {
		title: 'Ngai vàng',
		list: [
			'Người thắng ở lại.',
			'Người thách đấu chọn môn cờ.',
			'Nhà vô địch chọn bên.',
			'Nếu hoà, nhà vô địch giữ ngai.',
			'Sau năm lần giữ ngai, nhà vô địch rời ngai bất bại và xuống cuối hàng.'
		]
	},

	past: {
		title: 'Các đêm trước',
		loading: 'Đang tìm các đêm trước.',
		none: 'Chưa có đêm nào.',
		line: (people, games) => `Người chơi: ${people}. Ván cờ: ${games}.`
	},
	hostLink: 'Tổ chức một đêm',

	join: {
		name: 'Tên của bạn',
		help: 'Từ 2 đến 20 ký tự. Mọi người trong đêm đều thấy.',
		go: 'Vào hàng chờ',
		here: (people) => `Số người đã đến: ${people}`,
		featured: (variant) => `Môn cờ tối nay: ${variant}`,
		badName: 'Hãy nhập tên từ 2 đến 20 ký tự.',
		taken: 'Đã có người dùng tên này. Hãy thêm một chữ hoặc họ của bạn.',
		full: 'Đêm này đã đủ người.',
		ended: 'Đêm này đã kết thúc.',
		removed: 'Người tổ chức đã đưa bạn ra khỏi đêm này. Nếu nhầm, hãy nói với họ.'
	},
	gone: { title: 'Không tìm thấy đêm này', text: 'Có thể liên kết bị thiếu. Hãy hỏi lại người tổ chức.' },
	elsewhere: { title: 'Đêm này đang mở ở quá nhiều nơi', text: 'Hãy đóng các trang khác, rồi tải lại trang này.' },
	removed: { title: 'Bạn không còn trong đêm này', text: 'Người tổ chức đã đưa bạn ra. Nếu nhầm, hãy nói với họ.' },
	allNights: 'Tất cả các đêm',

	you: {
		next: 'Tiếp theo là bạn. Hãy ở gần đây.',
		place: (place) => `Vị trí của bạn trong hàng: ${place}`,
		out: 'Bạn đang nghỉ. Bạn vẫn giữ chỗ.',
		sitOut: 'Tạm nghỉ',
		back: 'Tôi đã quay lại',
		champion: 'Bạn đang giữ ngai.',
		up: (name) => `Đến lượt bạn, gặp ${name}.`,
		pick: 'Chọn môn cờ',
		play: (variant) => `Chơi ${variant}`,
		theyPick: (name) => `${name} đang chọn môn cờ.`,
		picked: (name, variant) => `${name} đã chọn ${variant}.`,
		side: 'Chọn bên của bạn',
		theySide: (name) => `${name} đang chọn bên.`,
		soon: 'Bàn cờ sắp hiện ra.',
		real: 'Hãy chơi trên bàn cờ thật. Người tổ chức sẽ nhập kết quả.',
		yourSide: (side) => `Bạn cầm quân ${sideName[side]}.`,
		return: 'Về đêm thi đấu',
		asGuest: 'Ghi tôi là “Khách” trong kết quả được lưu',
		tab: 'Đến lượt bạn!',
		bye: 'Bạn nghỉ vòng này và được một điểm.',
		titleWait: 'Vòng tiếp theo sắp bắt đầu.'
	},

	throne: (number) => `Ngai ${number}`,
	onNow: 'Đang diễn ra',
	empty: 'Ngai đang trống.',
	defences: (count) => `Số lần giữ ngai: ${count}`,
	waiting: 'Đang chờ người thách đấu',
	versus: (champion, challenger) => `${champion} gặp ${challenger}`,
	picking: 'Đang chọn môn cờ',
	queue: 'Hàng chờ',
	nobody: 'Không có ai đang chờ.',
	out: 'Đang nghỉ',
	longest: 'Giữ ngai lâu nhất tối nay',
	reign: (name, count) => `${name}, ${count}`,
	won: (name) => `${name} thắng`,
	draw: 'Hoà',

	titles: {
		name: (variant) => `Vô địch ${variant} tối nay`,
		round: (round, rounds) => `Vòng ${round} trên ${rounds}`,
		table: 'Điểm',
		bye: (name) => `${name} nghỉ vòng này.`,
		level: (names) => `Bằng điểm dẫn đầu: ${names}. Một ván cờ nhanh sẽ quyết định.`,
		decider: 'Ván quyết định. Nếu hoà, Đen thắng.'
	},

	results: {
		players: 'Người chơi',
		player: 'Tên',
		games: 'Ván',
		wins: 'Thắng',
		variants: 'Môn cờ',
		reign: 'Giữ ngai',
		beat: (winner, loser) => `${winner} thắng ${loser}`,
		drew: (a, b) => `${a} và ${b} hoà`,
		open: 'Xem lại ván này',
		real: 'Người tổ chức nhập',
		none: 'Không có ván nào.',
		makeGuest: (name) => `Ghi ${name} là “Khách”`
	},

	host: {
		title: 'Tổ chức một đêm',
		key: 'Khoá của người tổ chức',
		keyHelp: 'Chỉ người tổ chức có. Máy này sẽ nhớ khoá.',
		signIn: 'Tiếp tục',
		wrongKey: 'Khoá không đúng.',
		forgetKey: 'Xoá khoá khỏi máy này',
		open: 'Các đêm chưa kết thúc',
		create: 'Đêm mới',
		name: 'Tên',
		when: 'Bắt đầu',
		place: 'Địa điểm, hoặc “Trực tuyến”',
		featured: 'Môn cờ chính',
		none: 'Không có',
		speed: 'Thời gian mỗi bên',
		where: 'Chơi trên',
		phones: 'Điện thoại',
		real: 'Bàn cờ thật',
		make: 'Tạo đêm thi đấu',
		incomplete: 'Hãy nhập tên từ 2 đến 60 ký tự và giờ bắt đầu.',
		save: 'Lưu',

		link: 'Liên kết cho người chơi',
		qr: 'Mã QR mở đêm này',
		copy: 'Sao chép liên kết',
		copied: 'Đã sao chép.',
		notCopied: 'Trình duyệt không cho sao chép.',
		screen: 'Mở màn hình lớn',

		undo: 'Hoàn tác',
		redo: 'Làm lại',
		last: 'Việc bạn vừa làm',
		earlier: 'Trước đó',
		undone: 'Bạn đã hoàn tác',
		notYet: 'Hãy hoàn tác những việc sau nó trước.',
		nothing: 'Chưa có gì để hoàn tác.',
		deed: {
			details: 'Đã đổi cài đặt',
			thrones: 'Đã đổi số ngai',
			add: (name) => `Đã thêm ${name}`,
			rename: (name) => `Đã đổi tên thành ${name}`,
			hide: (name) => `Đã ẩn tên ${name}`,
			show: (name) => `Đã hiện tên ${name}`,
			guest: (name) => `Đã ghi ${name} là khách trong kết quả`,
			notGuest: (name) => `Đã ghi tên ${name} trong kết quả`,
			remove: (name) => `Đã đưa ${name} ra`,
			call: (names, throne) => `Đã gọi ${names} đến ngai ${throne}`,
			vacate: (name) => `Đã cho ${name} rời ngai`,
			out: (name) => `Đã bỏ qua ${name}`,
			back: (name) => `Đã đưa ${name} trở lại`,
			pick: (variant) => `Đã chọn ${variant}`,
			side: 'Đã chọn bên',
			title: (variant) => `Đã bắt đầu giải ${variant}`,
			pair: 'Đã bắt đầu một vòng',
			decider: 'Đã bắt đầu ván quyết định',
			stop: 'Đã dừng giải',
			end: 'Đã kết thúc đêm'
		},

		refused: {
			'not-now': 'Tình hình vừa thay đổi. Hãy xem lại rồi thử lần nữa.',
			name: 'Tên phải có từ 2 đến 20 ký tự.',
			taken: 'Đã có người dùng tên này.',
			full: 'Đêm này đã đủ người.',
			playing: 'Hãy chơi xong ván này hoặc nhập kết quả trước.',
			offline: 'Chưa gửi được vì bạn mất kết nối.'
		},

		thrones: 'Ngai',
		suggest: (people, thrones) => `Người sẵn sàng: ${people}. Số ngai để hàng chờ ngắn: ${thrones}.`,
		call: (names) => `Gọi ${names}`,
		and: (a, b) => `${a} và ${b}`,
		skip: (name) => `Bỏ qua ${name}`,
		leave: (name) => `${name} rời ngai`,
		pickFor: (name) => `Chọn giúp ${name}`,
		sideFor: (name) => `${name} cầm quân`,
		making: 'Bàn cờ sắp hiện ra.',
		playing: 'Họ đang chơi trên điện thoại.',
		onBoard: 'Họ đang chơi trên bàn cờ thật. Ai thắng?',
		byHand: 'Tự nhập kết quả',

		away: (name, minutes) => `${name} đã vắng mặt ${minutes} phút. Bạn muốn làm gì?`,
		wait: 'Chờ tiếp',
		give: (name) => `Trao ngai cho ${name}`,

		people: 'Người chơi',
		add: 'Thêm người không có điện thoại',
		addGo: 'Thêm',
		noPhone: 'Không có điện thoại',
		isAway: 'Vắng mặt',
		hidden: 'Đã ẩn tên',
		isGuest: 'Là khách trong kết quả',
		change: (name) => `Sửa ${name}`,
		rename: 'Đổi tên',
		newName: (name) => `Tên mới cho ${name}`,
		hide: 'Ẩn tên',
		show: 'Hiện tên',
		makeGuest: 'Ghi là khách trong kết quả',
		makeNamed: 'Ghi tên trong kết quả',
		remove: 'Đưa ra',

		titleHead: 'Giải một môn cờ',
		titleHelp: 'Mọi người chơi từ ba đến năm vòng cùng một môn cờ, gặp người bằng điểm. Ngai tạm dừng.',
		variant: 'Môn cờ',
		rounds: 'Số vòng',
		begin: 'Bắt đầu giải',
		tooFew: 'Giải cần ít nhất ba người sẵn sàng.',
		busy: 'Hãy chơi xong các ván trên ngai trước.',
		beginRound: (round) => `Bắt đầu vòng ${round}`,
		beginDecider: 'Bắt đầu ván quyết định',
		missing: 'Người cần chơi đang nghỉ. Hãy gọi họ lại, đưa họ ra hoặc dừng giải.',
		stop: 'Dừng giải',

		settings: 'Cài đặt',
		end: 'Kết thúc đêm',
		endHelp: 'Kết quả được lưu mãi. Bạn có thể hoàn tác.',
		over: 'Đêm đã kết thúc.',
		seeResults: 'Xem kết quả'
	},

	screen: {
		title: 'Màn hình lớn',
		join: 'Quét để chơi',
		more: (count) => `và ${count} người nữa`
	}
};

export default text;
