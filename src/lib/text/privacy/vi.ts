import type { PrivacyText } from './en.ts';

const text: PrivacyText = {
	dated: (date) => `Cập nhật lần cuối: ${date}`,
	official: 'Đây là bản dịch. Nếu có chỗ khác với bản tiếng Anh, bản tiếng Anh được áp dụng.',
	intro: (site) => `Chính sách này áp dụng cho trang Mixed Chess Arts tại ${site}, và các công cụ chúng tôi dùng để đăng video của chính mình lên YouTube và TikTok. “Chúng tôi” là Mixed Chess Arts.`,
	sections: {
		short: {
			title: 'Nói ngắn gọn',
			text: ['Không có tài khoản, không có quảng cáo và không theo dõi. Chúng tôi không hỏi tên hay địa chỉ email, và không bán hay chia sẻ thông tin về bạn. Các ván cờ nằm trên máy của bạn, trừ những ván bạn chơi với bạn bè qua liên kết. Những ván đó đi qua máy chủ ván cờ của chúng tôi, và sẽ được xoá sau.'],
			seven: ['Chúng tôi có đếm số ván được chơi, nhưng không biết ai chơi.']
		},
		device: {
			title: 'Những gì được lưu trên máy của bạn',
			text: [
				'Trang này nhớ tối đa ba lựa chọn trong bộ nhớ cục bộ của trình duyệt: ngôn ngữ, kiểu quân cờ, và cấp độ của máy ở mỗi môn cờ. Nếu bạn chơi Sinh tồn, trang còn lưu thành tích tốt nhất và lượt đấu gần nhất, kèm các nước đi của ván đang chơi hoặc ván đã kết thúc lượt đấu. Không có gì trong số này được gửi cho chúng tôi. Xoá dữ liệu của trang trong trình duyệt là xoá hết.',
				'Nếu bạn chơi với bạn bè qua liên kết, trang còn lưu một khoá ngẫu nhiên cho mỗi ván, và ghi lại ván nào đã kết thúc. Ghi chú này không được gửi đi đâu. Khoá chứng minh bạn là bên nào, nên được gửi tới máy chủ ván cờ khi bạn mở ván. Khoá ở lại cho đến khi bạn xoá dữ liệu của trang, hoặc mở lại ván sau khi ván đã bị xoá.',
				'Chúng tôi không đặt cookie. Đối thủ máy chạy ngay trong trình duyệt của bạn, nên các nước bạn đi với máy không được gửi đi đâu.'
			],
			seven: ['Khi bạn chơi xong một ván, trang còn nhớ đó là môn cờ nào để tô huy hiệu của bạn. Trang chỉ lưu danh sách môn cờ, và không bao giờ gửi danh sách đó đi đâu. Bạn cũng có thể xoá nó ở trang huy hiệu. Nếu bạn chia sẻ hình huy hiệu, máy của bạn tự tạo hình, và hình chỉ đến nơi bạn gửi.']
		},
		counts: {
			title: 'Số đếm ẩn danh',
			seven: [
				'Chúng tôi đếm số ván bắt đầu và kết thúc ở mỗi môn cờ, và số người đã chơi xong hai, ba và cả bảy môn. Nhờ vậy chúng tôi biết mọi người có thử môn mới hay không.',
				'Mỗi lần như vậy, trình duyệt của bạn gửi cho máy chủ ván cờ một tên ngắn, như “finished:atomic” hoặc “reached:2”. Không gửi mã số, tên người dùng, nước đi hay danh sách môn bạn đã chơi. Máy chủ cộng một vào tổng của ngày hôm đó. Máy chủ chỉ giữ các tổng số, và chưa định ngày xoá.',
				'Như mọi thứ ở đây, tin nhắn này đi qua Cloudflare, bên xử lý địa chỉ IP của bạn để chuyển tin. Để hạn chế số đếm giả, Cloudflare còn đếm số tin như vậy từ mỗi địa chỉ IP trong một phút. Chúng tôi không lưu địa chỉ IP.',
				'Nếu trình duyệt của bạn bật Do Not Track (không theo dõi) hoặc Global Privacy Control, sẽ không có số đếm nào được gửi.'
			]
		},
		passport: {
			title: 'Hộ chiếu Lichess',
			seven: [
				'Nếu bạn nhập một tên người dùng Lichess ở trang hộ chiếu, trình duyệt của bạn sẽ hỏi Lichess số ván và điểm công khai của người đó. Lichess khi đó nhận được tên người dùng, địa chỉ IP và thông tin trình duyệt của bạn, và chính sách quyền riêng tư của Lichess được áp dụng. Máy chủ của chúng tôi không bao giờ thấy tên hay câu trả lời.',
				'Không có gì được lưu nếu bạn không bấm “Lưu vào huy hiệu của tôi”. Khi bấm, trình duyệt của bạn chỉ lưu những môn đã chơi ở nơi khác, không lưu tên người dùng, số ván hay điểm.'
			]
		},
		friend: {
			title: 'Ván cờ với bạn bè qua liên kết',
			text: [
				'Máy chủ ván cờ nhận môn cờ, bên của mỗi người, thời gian bạn chọn, mọi nước đi và lúc đi nước cuối, ván kết thúc ra sao, và khoá ngẫu nhiên của mỗi người chơi. Khoá chỉ được lưu ở dạng đã xáo trộn. Máy chủ không bao giờ hỏi tên, và không có trò chuyện.',
				'Ván cờ được giữ 14 ngày sau lần hoạt động cuối, hoặc 7 ngày sau khi kết thúc. Sau đó tất cả bị xoá.',
				'Trước khi có đủ hai người, ai có liên kết cũng thấy được môn cờ, thời gian và bên còn trống. Sau đó, họ chỉ thấy ván đã đủ người. Mỗi người chơi thấy được người kia có đang kết nối hay không.',
				'Máy chủ ván cờ chạy trên Cloudflare. Để một người không tạo quá nhiều ván, Cloudflare đếm số ván mới từ mỗi địa chỉ IP trong một phút. Chúng tôi không lưu địa chỉ IP.'
			]
		},
		hosting: {
			title: 'Nơi đặt trang',
			text: ['Cloudflare đưa trang này đến bạn. Như mọi dịch vụ lưu trữ web, Cloudflare xử lý thông tin kỹ thuật của mỗi lượt truy cập, như địa chỉ IP, loại trình duyệt và trang bạn yêu cầu, để chuyển trang và giữ an toàn. Trình duyệt của bạn cũng có thể báo cho Cloudflare khi kết nối thất bại.']
		},
		addresses: {
			title: 'Mọi địa chỉ mà trang của chúng tôi có thể liên hệ',
			text: ['Ngoài trang này, các trang của chúng tôi chỉ có thể liên hệ những địa chỉ dưới đây. Trình duyệt của bạn chặn mọi địa chỉ khác, trừ khi bạn tự mở một liên kết.']
		},
		youtube: {
			title: 'Video YouTube ở trang luật chơi',
			text: ['Trang luật chơi hiện hình của video. Hình nằm trên trang của chúng tôi, nên YouTube không biết bạn đang ở đây. Nếu bạn phát video, trang sẽ tải trình phát tăng cường quyền riêng tư của YouTube. Khi đó Google nhận địa chỉ IP và thông tin trình duyệt của bạn, và có thể lưu thông tin trên máy của bạn và thu thập thêm. Chính sách quyền riêng tư của Google áp dụng cho việc đó. Nếu bạn bấm vào hình trước khi trang tải xong, video sẽ mở trên trang của YouTube.']
		},
		youtubeTool: {
			title: 'Công cụ đăng video lên YouTube',
			text: [
				'Chúng tôi có một công cụ nhỏ dùng YouTube API Services để đăng video câu đố của mình lên kênh YouTube của mình. Khách truy cập không dùng được công cụ này, và không bao giờ bị yêu cầu đăng nhập bằng Google.',
				'Công cụ xin Google một quyền duy nhất: quản lý tài khoản YouTube đã đăng nhập. YouTube không có quyền nào nhỏ hơn cho phép thêm video vào danh sách phát. Công cụ chỉ dùng quyền đó để đăng video của chúng tôi, kèm tiêu đề, mô tả và giờ đăng, rồi tìm danh sách phát câu đố và thêm video vào. Công cụ không đọc thông tin của người xem.',
				'Khoá đăng nhập của kênh chúng tôi được lưu dưới dạng bí mật mã hoá trên GitHub, cùng một danh sách công khai các video đã đăng. Chúng tôi không bán hay chia sẻ thông tin từ Google, và không dùng nó cho quảng cáo hay để huấn luyện mô hình AI. Việc sử dụng tuân theo Google API Services User Data Policy, gồm cả các yêu cầu Limited Use.',
				'Chủ kênh có thể rút lại quyền bất cứ lúc nào trong tài khoản Google. Khi đó khoá hết tác dụng, và chúng tôi xoá nó.'
			]
		},
		tiktokTool: {
			title: 'Công cụ đăng video lên TikTok',
			text: [
				'Chúng tôi dùng một dịch vụ tên là Buffer để đăng video câu đố của mình lên tài khoản TikTok của mình. Công cụ gửi cho Buffer từng video, phần chữ và giờ đăng. Khách truy cập không dùng được công cụ này, và công cụ không gửi gì về họ.',
				'Khoá tài khoản Buffer của chúng tôi được lưu dưới dạng bí mật mã hoá trên GitHub, cùng một danh sách công khai các video đã gửi.'
			]
		},
		links: {
			title: 'Liên kết đến trang khác',
			text: ['Chúng tôi có liên kết đến các trang khác, như Discord, GitHub và Lichess. Khi bạn mở, chính sách quyền riêng tư của họ được áp dụng. Nếu bạn vào Discord của chúng tôi, Discord xử lý tài khoản và tin nhắn của bạn, và chúng tôi thấy được những gì bạn đăng ở đó.']
		},
		children: {
			title: 'Trẻ em',
			text: ['Ai cũng có thể chơi ở đây mà không cần cho chúng tôi thông tin cá nhân. Discord và YouTube có giới hạn tuổi riêng.']
		},
		rights: {
			title: 'Quyền của bạn',
			text: ['Tuỳ nơi bạn sống, bạn có thể có quyền xem, sửa hoặc xoá thông tin về mình. Chúng tôi không giữ thông tin nào về bạn từ các lần bạn vào trang này. Ván cờ với bạn bè không có tên, nên chúng tôi không thể biết ván nào là của bạn nếu bạn không gửi liên kết. Bạn vẫn có thể hỏi chúng tôi.']
		},
		changes: {
			title: 'Thay đổi',
			text: ['Nếu chính sách này thay đổi, chúng tôi sẽ cập nhật trang này và ngày ở đầu trang. Các bản cũ nằm trong mã nguồn công khai của trang.']
		},
		contact: {
			title: 'Liên hệ',
			text: [
				'Hãy gửi email đến địa chỉ bên dưới. Bạn cũng có thể hỏi trong Discord của chúng tôi hoặc mở một vấn đề trên GitHub, nhưng cả hai nơi đều công khai, nên đừng đăng thông tin riêng tư ở đó.',
				'Nếu bạn gửi email, chúng tôi nhận được địa chỉ của bạn và những gì bạn viết. Chúng tôi chỉ dùng chúng để trả lời bạn, và xoá nếu bạn yêu cầu. Proton vận hành hộp thư của chúng tôi.'
			]
		}
	},
	addresses: {
		games: 'máy chủ ván cờ của chúng tôi',
		cloudflare: 'Cloudflare, khi kết nối thất bại',
		youtube: 'trình phát video, khi bạn phát video. Sau đó nó tải thêm từ Google',
		lichess: 'Lichess, khi bạn dùng hộ chiếu'
	},
	links: {
		english: 'Đọc bản tiếng Anh',
		cloudflare: 'Chính sách quyền riêng tư của Cloudflare',
		google: 'Chính sách quyền riêng tư của Google',
		googleData: 'Google API Services User Data Policy (tiếng Anh)',
		googleAccess: 'Quản lý quyền truy cập trong tài khoản Google',
		buffer: 'Chính sách quyền riêng tư của Buffer',
		proton: 'Chính sách quyền riêng tư của Proton',
		lichess: 'Chính sách quyền riêng tư của Lichess',
		discordPrivacy: 'Chính sách quyền riêng tư của Discord',
		source: 'Mã nguồn',
		discord: 'Discord',
		issues: 'Vấn đề trên GitHub'
	}
};

export default text;
