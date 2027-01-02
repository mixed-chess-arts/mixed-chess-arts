import type { Side } from '#lib/rules/index.ts';
import type { Text } from './en.ts';

// Vietnamese. The game terms come from docs/glossary.md.

const western = { p: 'Tốt', n: 'Mã', b: 'Tượng', r: 'Xe', q: 'Hậu', k: 'Vua' };
const sideName: Record<Side, string> = { white: 'Trắng', black: 'Đen' };
/** After a piece's name: Tốt trắng. */
const colour: Record<Side, string> = { white: 'trắng', black: 'đen' };
const other: Record<Side, Side> = { white: 'black', black: 'white' };

const rules: Text['rules'] = {
	atomic: {
		how: 'Luật cờ nguyên tử',
		play: 'Chơi cờ nguyên tử',
		summary: 'Mỗi lần ăn quân là một vụ nổ. Ở đây Mã trắng ăn quân ở f7, và vụ nổ cuốn luôn Vua đen.',
		description: 'Luật cờ nguyên tử qua bảy bước ngắn, bước nào cũng có hình.',
		intro: 'Cùng bàn cờ, cùng quân cờ, cùng cách đi như cờ vua. Nhưng mỗi lần ăn quân đều gây nổ. Cho nổ Vua đối phương là thắng.',
		video: 'Video: luật cờ nguyên tử trong 1 phút (tiếng Anh)',
		playIntro: 'Bạn đấu với máy. Ăn quân ngay cạnh Vua đối phương để cho nổ Vua.',
		friendTitle: 'Cờ nguyên tử hai người',
		friendIntro: 'Hai người, một màn hình. Mỗi lần ăn quân đều gây nổ.',
		steps: {
			blast: {
				title: 'Vụ nổ',
				text: 'Quân ăn và quân bị ăn đều biến mất, cùng mọi quân trong phạm vi một ô xung quanh.',
				picture: 'Xe trắng ăn Mã ở d5. Hai quân đó cùng Mã, Tượng và Xe bên cạnh đều biến mất.'
			},
			pawns: {
				title: 'Tốt không bị nổ',
				text: 'Vụ nổ không ảnh hưởng đến Tốt. Tốt chỉ mất khi nó ăn quân hoặc bị ăn.',
				picture: 'Vẫn bàn cờ đó sau vụ nổ. Các Tốt ở c5 và e4 vẫn còn.'
			},
			kingCapture: {
				title: 'Vua không được ăn quân',
				text: 'Nếu ăn, Vua sẽ tự làm nổ mình.',
				picture: 'Vua trắng ở e3 không được ăn Mã ở f4.'
			},
			win: {
				title: 'Thắng bằng vụ nổ',
				text: 'Bạn không cần chạm vào Vua. Chỉ cần ăn một quân ngay bên cạnh.',
				picture: 'Mã trắng ăn Tốt ở f7. Vua đen ở e8 dính vụ nổ, nên Trắng thắng.'
			},
			ownKing: {
				title: 'Coi chừng Vua của mình',
				text: 'Bạn không được ăn quân nếu nước đó làm nổ Vua của chính bạn.',
				picture: 'Xe trắng ở a3 không được ăn Mã ở e3, vì Vua trắng đứng ngay bên cạnh, ở e2.'
			},
			touching: {
				title: 'Hai Vua được đứng cạnh nhau',
				text: 'Khi đó chiếu không còn tác dụng. Cho nổ một Vua thì cả hai cùng mất.',
				picture: 'Hai Vua đứng ở e4 và e5. Xe đen ở a4 không chiếu được.'
			},
			checkmate: {
				title: 'Chiếu hết cũng thắng',
				text: 'Không còn đường thoát, và cũng không vụ nổ nào cứu được Vua.',
				picture: 'Xe trắng ở d8 chiếu hết Vua đen ở g8, đang bị chính các Tốt của mình chặn đường.'
			}
		}
	},

	antichess: {
		how: 'Luật phản cờ vua',
		play: 'Chơi phản cờ vua',
		summary: 'Mất hết quân là thắng. Ăn được thì phải ăn. Ở đây Tượng trắng buộc phải ăn Tốt.',
		description: 'Luật phản cờ vua qua bảy bước ngắn, bước nào cũng có hình.',
		intro: 'Cùng bàn cờ, cùng quân cờ, cùng cách đi như cờ vua. Nhưng giờ bạn phải cố thua. Bỏ hết quân của mình là thắng.',
		video: 'Video: luật phản cờ vua trong 1 phút (tiếng Anh)',
		playIntro: 'Bạn đấu với máy. Mất hết quân là thắng. Ăn được thì phải ăn.',
		friendTitle: 'Phản cờ vua hai người',
		friendIntro: 'Hai người, một màn hình. Mất hết quân là thắng. Ăn được thì phải ăn.',
		steps: {
			mustCapture: {
				title: 'Bắt buộc phải ăn',
				text: 'Nếu ăn được quân thì bạn phải ăn. Ở đây Trắng chỉ có một nước đi hợp lệ.',
				picture: 'Tượng trắng ở f1 buộc phải ăn Tốt ở b5.'
			},
			choose: {
				title: 'Ăn được nhiều quân?',
				text: 'Khi đó bạn được chọn ăn quân nào.',
				picture: 'Xe trắng ở d4 có thể ăn Mã ở d7 hoặc Tượng ở g4.'
			},
			offer: {
				title: 'Tấn công bằng cách cho quân',
				text: 'Bạn đưa quân ra, đối phương buộc phải ăn. Mỗi lần như vậy, bạn kéo quân của họ đến nơi mình muốn.',
				picture: 'Tốt đen ở b5 buộc phải ăn Xe trắng ở a4.'
			},
			king: {
				title: 'Vua cũng chỉ là một quân cờ',
				text: 'Vua có thể bị ăn. Không có chiếu, không có chiếu hết, không có nhập thành.',
				picture: 'Xe đen ở e7 buộc phải ăn Vua trắng ở e3. Ván cờ vẫn tiếp tục.'
			},
			promotion: {
				title: 'Đi đến hàng cuối',
				text: 'Tốt biến thành quân khác. Nó còn có thể thành Vua.',
				picture: 'Tốt trắng ở b7 chỉ còn một bước là đến hàng cuối.'
			},
			win: {
				title: 'Mất hết là thắng',
				text: 'Ai hết quân trước thì người đó thắng.',
				picture: 'Xe đen ở e7 buộc phải ăn quân cuối cùng của Trắng, Tốt ở e4. Trắng thắng.'
			},
			stuck: {
				title: 'Hết nước đi cũng thắng',
				text: 'Đến lượt Trắng nhưng không còn nước đi hợp lệ, nên Trắng thắng.',
				picture: 'Tốt trắng ở c4 bị Tốt đen ở c5 chặn lại.'
			}
		}
	},

	chess: {
		how: 'Luật cờ vua',
		play: 'Chơi cờ vua',
		summary: 'Môn cờ được biết đến nhiều nhất. Hậu tung hoành khắp bàn, tàn cuộc cần kiên nhẫn. Chiếu hết là thắng.',
		description: 'Luật cờ vua qua các bước ngắn có hình. Cách đi quân, nhập thành, bắt Tốt qua đường và chiếu hết.',
		intro: 'Môn cờ được biết đến nhiều nhất. Hai đội quân, một bàn cờ. Hãy tấn công Vua đối phương đến khi hết đường thoát.',
		video: 'Video: luật cờ vua trong 2 phút (tiếng Anh)',
		playIntro: 'Bạn đấu với máy. Dồn Vua đối phương vào thế bí là thắng.',
		friendTitle: 'Cờ vua hai người',
		friendIntro: 'Hai người, một màn hình. Dồn Vua đối phương vào thế bí là thắng.',
		steps: {
			setup: {
				title: 'Mỗi bên mười sáu quân',
				text: 'Trắng đi trước. Dồn Vua đối phương vào thế bí là thắng. Mỗi Hậu bắt đầu ở ô cùng màu với mình.',
				picture: 'Vị trí ban đầu. Hàng cuối từ trái sang phải: Xe, Mã, Tượng, Hậu, Vua, Tượng, Mã, Xe. Tám Tốt đứng phía trước.'
			},
			rook: {
				title: 'Xe',
				text: 'Đi thẳng, bao xa cũng được.',
				picture: 'Xe trắng ở c3 đi được dọc theo hàng và cột của nó, và ăn được Mã ở g3.'
			},
			bishop: {
				title: 'Tượng',
				text: 'Đi chéo, bao xa cũng được. Vì thế cả ván nó chỉ ở trên một màu ô.',
				picture: 'Tượng trắng ở d3 đi được theo cả hai đường chéo.'
			},
			queen: {
				title: 'Hậu',
				text: 'Xe và Tượng gộp lại. Quân mạnh nhất.',
				picture: 'Hậu trắng ở d4 đi được theo cả tám hướng.'
			},
			knight: {
				title: 'Mã',
				text: 'Đi thẳng hai ô rồi sang ngang một ô. Quân duy nhất nhảy được qua quân khác.',
				picture: 'Mã trắng ở d4 bị vây kín nhưng vẫn nhảy được đến tám ô.'
			},
			king: {
				title: 'Vua',
				text: 'Đi một ô theo mọi hướng, nhưng không được vào ô đang bị tấn công.',
				picture: 'Vua trắng ở e2 đi được đến năm ô. Xe đen ở d7 canh ba ô trên cột d.'
			},
			pawn: {
				title: 'Tốt',
				text: 'Tiến một ô, nước đầu tiên có thể tiến hai ô. Không bao giờ lùi.',
				picture: 'Tốt trắng ở e2 đi được đến e3 hoặc e4.'
			},
			pawnCapture: {
				title: 'Tốt ăn chéo',
				text: 'Tốt ăn quân ở ô chéo phía trước. Nó không ăn được quân đứng ngay trước mặt.',
				picture: 'Tốt trắng ở e4 ăn được Tốt ở f5, nhưng không ăn được Mã ở e5.'
			},
			promotion: {
				title: 'Đi đến hàng cuối',
				text: 'Tốt phải biến thành Hậu, Xe, Tượng hoặc Mã. Hầu như luôn là Hậu.',
				picture: 'Tốt trắng ở f7 chỉ còn một bước là đến hàng cuối.'
			},
			castling: {
				title: 'Nhập thành',
				text: 'Vua đi hai ô về phía Xe, rồi Xe nhảy qua Vua. Chỉ được làm khi cả hai chưa từng đi và ở giữa không có quân nào.',
				picture: 'Vua trắng ở e1 có thể nhập thành đến g1 hoặc c1. Mỗi góc có một Xe trắng.'
			},
			noCastling: {
				title: 'Khi nào không được nhập thành',
				text: 'Khi Vua đang bị chiếu, hoặc phải đi qua hay đi đến ô đang bị tấn công.',
				picture: 'Xe đen ở f7 tấn công ô f1, nên Vua trắng ở e1 không được đi qua đó.'
			},
			enPassant: {
				title: 'Bắt Tốt qua đường',
				text: 'Tốt đối phương tiến hai ô và đứng cạnh Tốt của bạn. Bạn có thể ăn nó như thể nó chỉ tiến một ô, nhưng chỉ ngay ở nước kế tiếp.',
				picture: 'Tốt đen vừa đi từ d7 đến d5, đứng cạnh Tốt trắng ở e5. Tốt trắng ăn nó bằng cách đi đến d6.'
			},
			check: {
				title: 'Chiếu',
				text: 'Vua của bạn đang bị tấn công. Bạn phải gỡ ngay: chạy đi, chắn lại, hoặc ăn quân đang chiếu.',
				picture: 'Xe đen ở e7 tấn công Vua trắng ở e1. Vua có thể tránh, Tượng có thể chắn ở e5, hoặc Xe ở h7 có thể ăn.'
			},
			checkmate: {
				title: 'Chiếu hết là thắng',
				text: 'Vua bị tấn công và không còn cách nào thoát.',
				picture: 'Xe trắng ở d8 chiếu hết Vua đen ở g8, đang bị chính các Tốt của mình chặn đường.'
			},
			stalemate: {
				title: 'Hết nước đi thì hoà',
				text: 'Đen không bị chiếu nhưng không còn nước đi hợp lệ. Không ai thắng.',
				picture: 'Vua đen ở h8 không bị tấn công, nhưng Hậu trắng ở g6 canh hết các ô xung quanh.'
			},
			draws: {
				title: 'Các cách hoà khác',
				text: 'Một thế cờ lặp lại ba lần. Mỗi bên đi năm mươi nước mà không ăn quân và không đi Tốt. Hoặc còn quá ít quân để chiếu hết.',
				picture: 'Chỉ còn Vua trắng, Tượng trắng và Vua đen, nên không ai thắng được.'
			}
		}
	},

	chaturanga: {
		how: 'Luật Saturanga',
		play: 'Chơi Saturanga',
		summary: 'Đến từ Ấn Độ, tổ tiên của cờ vua. Sĩ đi chéo một ô, còn Tượng nhảy chéo hai ô.',
		description: 'Luật Saturanga, môn cờ Ấn Độ cổ và là tổ tiên của cờ vua, qua các bước ngắn có hình.',
		intro: 'Môn cờ Ấn Độ cổ, tổ tiên của cờ vua. Tượng biết nhảy, và Sĩ đứng ở chỗ của Hậu.',
		video: 'Video: luật Saturanga trong 90 giây (tiếng Anh)',
		playIntro: 'Chơi cờ Ấn Độ cổ với máy. Dồn Vua đối phương vào thế bí là thắng.',
		friendTitle: 'Saturanga hai người',
		friendIntro: 'Cờ Ấn Độ cổ cho hai người trên một màn hình. Dồn Vua đối phương vào thế bí là thắng.',
		steps: {
			setup: {
				title: 'Mỗi bên mười sáu quân',
				text: 'Trắng đi trước. Dồn Vua đối phương vào thế bí là thắng. Các dấu chéo trên bàn là dấu vết của một trò chơi cổ hơn và không có tác dụng gì.',
				picture: 'Vị trí ban đầu. Hàng cuối từ trái sang phải: Xe, Mã, Tượng, Sĩ, Vua, Tượng, Mã, Xe. Tám Tốt đứng phía trước.'
			},
			king: {
				title: 'Vua',
				text: 'Đi một ô theo mọi hướng. Không có nhập thành.',
				picture: 'Vua trắng ở e3 đi được đến cả tám ô xung quanh.'
			},
			rook: {
				title: 'Xe',
				text: 'Đi thẳng, bao xa cũng được. Mạnh hơn hẳn các quân khác.',
				picture: 'Xe trắng ở c3 đi được dọc theo hàng và cột của nó, và ăn được Mã ở g3.'
			},
			horse: {
				title: 'Mã',
				text: 'Đi thẳng hai ô rồi sang ngang một ô. Nó nhảy được, giống hệt Mã trong cờ vua.',
				picture: 'Mã trắng ở d4 bị vây kín nhưng vẫn nhảy được đến tám ô.'
			},
			elephant: {
				title: 'Tượng',
				text: 'Đi chéo đúng hai ô. Nó nhảy nên không gì chặn được. Cả ván mỗi Tượng chỉ đến được tám ô.',
				picture: 'Tượng trắng ở e3 nhảy được đến c1, c5, g1 và g5, qua cả các Tốt bên cạnh.'
			},
			minister: {
				title: 'Sĩ',
				text: 'Đi chéo một ô. Về sau nó trở thành quân Hậu ngày nay.',
				picture: 'Sĩ trắng ở d3 đi được đến c2, c4, e2 và e4.'
			},
			soldier: {
				title: 'Tốt',
				text: 'Tiến một ô, nước đầu tiên cũng không được tiến hai ô. Nó ăn quân ở ô chéo phía trước.',
				picture: 'Tốt trắng ở e3 có thể đi đến e4 hoặc ăn Tốt ở f4.'
			},
			promotion: {
				title: 'Đi đến hàng cuối',
				text: 'Tốt trở thành Sĩ. Không có lựa chọn nào khác.',
				picture: 'Tốt trắng ở c7 chỉ còn một bước là đến hàng cuối.'
			},
			checkmate: {
				title: 'Chiếu hết là thắng',
				text: 'Vua bị tấn công và không còn cách nào thoát.',
				picture: 'Xe trắng ở h8 tấn công Vua đen ở e8, và Xe ở a7 canh hàng trước mặt Vua.'
			},
			stalemate: {
				title: 'Đối phương hết nước đi cũng thắng',
				text: 'Đen không bị chiếu nhưng không còn nước đi hợp lệ, nên Đen thua.',
				picture: 'Vua đen ở a8 không bị tấn công, nhưng Vua trắng và Sĩ trắng canh hết các ô xung quanh.'
			},
			loneKing: {
				title: 'Còn mỗi Vua vẫn đánh tiếp',
				text: 'Mất hết các quân khác thì ván cờ vẫn chưa kết thúc.',
				picture: 'Vua đen ở f7 không còn quân nào khác nhưng vẫn chống lại Vua và Xe của Trắng.'
			},
			draws: {
				title: 'Hai cách hoà',
				text: 'Một thế cờ lặp lại ba lần. Hoặc mỗi bên đi bảy mươi nước mà không ăn quân và không đi Tốt.',
				picture: 'Mỗi bên có một Vua và một Xe.'
			}
		}
	},

	xiangqi: {
		how: 'Luật cờ tướng',
		play: 'Chơi cờ tướng',
		summary: 'Hai quân đối đầu qua sông. Pháo cần một quân làm ngòi mới ăn được. Tướng không rời Cửu cung.',
		description: 'Luật cờ tướng qua các bước ngắn có hình. Quân cờ có thể là chữ hoặc hình vẽ, nên không cần biết chữ Hán.',
		intro: 'Hai đội quân đối mặt qua sông, và Pháo ăn quân bằng cách nhảy qua ngòi. Ở đây Trắng chính là bên Đỏ, và quân cờ có thể là chữ hoặc hình vẽ.',
		video: 'Video: luật cờ tướng trong 2 phút (tiếng Anh)',
		playIntro: 'Chơi cờ tướng với máy. Trắng chính là bên Đỏ. Chiếu hết Tướng đối phương là thắng.',
		friendTitle: 'Cờ tướng hai người',
		friendIntro: 'Cờ tướng cho hai người trên một màn hình. Trắng chính là bên Đỏ. Chiếu hết Tướng đối phương là thắng.',
		steps: {
			setup: {
				title: 'Mỗi bên mười sáu quân',
				text: 'Quân cờ đứng ở giao điểm của các đường, không nằm trong ô. Trắng chính là bên Đỏ và đi trước. Chiếu hết Tướng đối phương là thắng.',
				picture: 'Vị trí ban đầu. Hàng cuối từ trái sang phải: Xe, Mã, Tượng, Sĩ, Tướng, Sĩ, Tượng, Mã, Xe. Phía trước có hai Pháo và năm Tốt.'
			},
			palace: {
				title: 'Cửu cung và sông',
				text: 'Tướng và hai Sĩ không bao giờ rời Cửu cung, khung có các đường chéo. Khoảng trống ở giữa là sông.',
				picture: 'Hai Cửu cung được đóng khung. Mỗi cung rộng ba điểm, sâu ba điểm, nằm giữa các hàng cuối của mỗi bên.'
			},
			king: {
				title: 'Tướng',
				text: 'Đi một bước ngang hoặc dọc. Không đi chéo và không ra khỏi cung.',
				picture: 'Tướng trắng ở e2 đi được đến d2, e1, e3 và f2.'
			},
			guard: {
				title: 'Sĩ',
				text: 'Đi chéo một bước, trong Cửu cung.',
				picture: 'Sĩ trắng ở e2, chính giữa cung, đi được đến bốn góc.'
			},
			elephant: {
				title: 'Tượng',
				text: 'Đi chéo đúng hai bước. Không được qua sông.',
				picture: 'Tượng trắng ở e3 đi được đến c1, c5, g1 và g5.'
			},
			elephantBlocked: {
				title: 'Tượng bị cản',
				text: 'Có quân ở điểm chính giữa thì Tượng không đi hướng đó được.',
				picture: 'Tốt đen ở f4 cản Tượng trắng ở e3, nên nó không đến được g5.'
			},
			horse: {
				title: 'Mã',
				text: 'Đi thẳng một bước rồi chéo ra ngoài một bước.',
				picture: 'Mã trắng ở e4 đi được đến tám điểm.'
			},
			horseBlocked: {
				title: 'Mã bị cản',
				text: 'Nó không nhảy được như Mã cờ vua. Bước đầu bị chặn thì không đi hướng đó được.',
				picture: 'Tốt trắng ở e5 cản Mã trắng ở e4, nên nó không đến được d6 và f6. Sáu nước còn lại vẫn đi được.'
			},
			rook: {
				title: 'Xe',
				text: 'Đi thẳng, bao xa cũng được. Quân mạnh nhất.',
				picture: 'Xe trắng ở c4 đi được theo hàng ngang và cột dọc, và ăn được Mã ở h4.'
			},
			cannon: {
				title: 'Pháo',
				text: 'Khi không ăn quân, nó đi giống hệt Xe.',
				picture: 'Pháo trắng ở h3 đi được theo hàng ngang và cột dọc.'
			},
			cannonCapture: {
				title: 'Muốn ăn phải có ngòi',
				text: 'Ở giữa phải có đúng một quân, của bên nào cũng được. Nhưng hãy nhìn kỹ: ở đây Xe sẽ ăn lại ngay.',
				picture: 'Pháo trắng ở h3 nhảy qua Pháo đen ở h8 để ăn Mã ở h10. Ngay bên cạnh, ở i10, có một Xe đen.'
			},
			soldier: {
				title: 'Tốt',
				text: 'Mỗi lần tiến một bước. Đi thế nào thì ăn thế ấy.',
				picture: 'Tốt trắng ở e4 chưa qua sông, nên chỉ đi được đến e5.'
			},
			soldierCrossed: {
				title: 'Khi đã qua sông',
				text: 'Tốt đi ngang được một bước. Nó không bao giờ lùi và không biến thành quân khác.',
				picture: 'Tốt trắng ở e6 đã qua sông. Nó đi được đến d6, e7 hoặc f6.'
			},
			facingKings: {
				title: 'Không được lộ mặt Tướng',
				text: 'Hai Tướng không được đối mặt trên một cột trống. Vì thế Mã này không đi được. Nó đi là hai Tướng lộ mặt.',
				picture: 'Mã trắng ở e5 đứng giữa hai Tướng ở e1 và e10. Cả tám nước đi của nó đều bị gạch chéo.'
			},
			endlessChecks: {
				title: 'Không được chiếu mãi',
				text: 'Cứ lặp lại nước chiếu, hoặc cứ đuổi mãi một quân, thì bạn thua.',
				picture: 'Xe trắng ở i10 chiếu Tướng đen ở e10. Tướng chỉ có thể đến e9, và Xe lại chiếu tiếp được.'
			},
			checkmate: {
				title: 'Chiếu hết là thắng',
				text: 'Tướng bị tấn công và không còn cách nào thoát.',
				picture: 'Xe trắng ở i10 tấn công Tướng đen ở e10, và Xe ở a9 canh hàng trước mặt Tướng.'
			},
			stalemate: {
				title: 'Đối phương hết nước đi cũng thắng',
				text: 'Đen không bị chiếu nhưng không còn nước đi hợp lệ, nên Đen thua.',
				picture: 'Tướng đen ở d10 không bị tấn công. Nhưng Tốt trắng canh d9, còn đi sang e10 thì lộ mặt với Tướng trắng.'
			},
			draws: {
				title: 'Các cách hoà',
				text: 'Một thế cờ lặp lại ba lần mà không bên nào ép. Mỗi bên đi năm mươi nước mà không ăn quân. Hoặc còn quá ít quân để thắng.',
				picture: 'Mỗi bên có một Tướng và một Xe.'
			}
		}
	},

	janggi: {
		how: 'Luật Janggi',
		play: 'Chơi Janggi',
		summary: 'Cờ tướng Hàn Quốc. Không có sông, Pháo luôn phải nhảy. Bạn được bỏ lượt, và có thể thắng bằng điểm.',
		description: 'Luật Janggi, hay cờ tướng Hàn Quốc, qua các bước ngắn có hình. Không cần biết chữ Hàn hay chữ Hán.',
		intro: 'Janggi là cờ tướng Hàn Quốc. Nó giống cờ tướng, nhưng không có sông, Pháo luôn phải nhảy, và bạn được bỏ lượt.',
		video: 'Video: luật Janggi trong 2 phút (tiếng Anh)',
		playIntro: 'Chơi cờ tướng Hàn Quốc với máy. Chiếu hết Tướng đối phương hoặc thắng bằng điểm.',
		friendTitle: 'Janggi hai người',
		friendIntro: 'Cờ tướng Hàn Quốc cho hai người trên một màn hình. Chiếu hết Tướng đối phương hoặc thắng bằng điểm.',
		steps: {
			setup: {
				title: 'Mỗi bên mười sáu quân',
				text: 'Quân cờ đứng ở giao điểm của các đường. Trắng đi trước. Chiếu hết Tướng đối phương là thắng.',
				picture: 'Vị trí ban đầu. Hàng cuối từ trái sang phải: Xe, Mã, Tượng, Sĩ, chỗ trống, Sĩ, Tượng, Mã, Xe. Tướng đứng trước chỗ trống, phía trước nữa là hai Pháo và năm Tốt.'
			},
			palace: {
				title: 'Cung',
				text: 'Tướng bắt đầu ở chính giữa. Tướng và Sĩ không bao giờ rời khung có các đường chéo này.',
				picture: 'Hai cung được đóng khung. Mỗi cung rộng ba điểm, sâu ba điểm, có Tướng ở giữa và hai Sĩ phía sau.'
			},
			chooseSetup: {
				title: 'Chọn cách xếp quân',
				text: 'Trước nước đi đầu tiên, bạn được đổi chỗ Mã và Tượng ở mỗi bên cánh.',
				picture: 'Vị trí ban đầu, nhưng Trắng đã đổi chỗ Mã và Tượng bên trái. Giờ Tượng ở b1 và Mã ở c1.'
			},
			king: {
				title: 'Tướng',
				text: 'Đi một bước theo các đường kẻ trong cung, kể cả đường chéo.',
				picture: 'Tướng trắng ở e2, chính giữa cung, đi được đến cả tám điểm xung quanh.'
			},
			guard: {
				title: 'Sĩ',
				text: 'Đi giống Tướng. Đường chéo chỉ nối các góc với điểm chính giữa.',
				picture: 'Sĩ trắng ở d3, một góc của cung, đi được đến d2, e2 và e3.'
			},
			rook: {
				title: 'Xe',
				text: 'Đi thẳng, bao xa cũng được. Quân mạnh nhất.',
				picture: 'Xe trắng ở c4 đi được theo hàng ngang và cột dọc, và ăn được Mã ở h4.'
			},
			rookPalace: {
				title: 'Đường chéo trong cung',
				text: 'Trong cung, Xe và Pháo cũng đi được theo đường chéo.',
				picture: 'Xe trắng ở d8, một góc cung của Đen, đi qua điểm giữa để ăn Sĩ ở f10.'
			},
			horse: {
				title: 'Mã',
				text: 'Đi thẳng một bước rồi chéo ra ngoài một bước.',
				picture: 'Mã trắng ở e4 đi được đến tám điểm.'
			},
			horseBlocked: {
				title: 'Mã bị cản',
				text: 'Nó không nhảy được như Mã cờ vua. Bước đầu bị chặn thì không đi hướng đó được.',
				picture: 'Tốt trắng ở e5 cản Mã trắng ở e4, nên nó không đến được d6 và f6. Sáu nước còn lại vẫn đi được.'
			},
			elephant: {
				title: 'Tượng',
				text: 'Đi thẳng một bước rồi chéo ra ngoài hai bước. Không có sông nên nó đi đâu cũng được.',
				picture: 'Tượng trắng ở e4 đi được đến tám điểm, điểm nào cũng cách ba hàng hoặc ba cột.'
			},
			elephantBlocked: {
				title: 'Tượng bị cản',
				text: 'Có bất kỳ quân nào trên đường đi thì nó bị chặn.',
				picture: 'Tốt đen ở f6 cản Tượng trắng ở e4, nên nó không đến được g7. Bảy nước còn lại vẫn đi được.'
			},
			cannon: {
				title: 'Pháo',
				text: 'Nó phải nhảy qua đúng một quân. Không chỉ khi ăn, mà cả khi đi.',
				picture: 'Pháo trắng ở c1 nhảy qua Tốt ở c4. Nó có thể đến c5, c6 hoặc c7, hoặc ăn Mã ở c8.'
			},
			cannonLimits: {
				title: 'Pháo không động đến Pháo',
				text: 'Pháo không được nhảy qua Pháo khác, cũng không được ăn Pháo.',
				picture: 'Pháo trắng ở g2 không được nhảy qua Pháo đen ở g5 để ăn Tốt ở g8. Nó nhảy được qua Tốt ở e2, nhưng không ăn được Pháo ở b2.'
			},
			soldier: {
				title: 'Tốt',
				text: 'Đi một bước tới hoặc ngang, ngay từ đầu. Không bao giờ lùi.',
				picture: 'Tốt trắng ở e4 đi được đến d4, e5 hoặc f4.'
			},
			soldierPalace: {
				title: 'Tốt trong cung',
				text: 'Trong cung đối phương, Tốt cũng tiến được theo đường chéo.',
				picture: 'Tốt trắng ở d8, một góc cung của Đen, đi được đến c8, d9, e8 hoặc e9.'
			},
			pass: {
				title: 'Bạn được bỏ lượt',
				text: 'Khi không bị chiếu, lúc nào bạn cũng được bỏ lượt. Nếu hai bên bỏ lượt liên tiếp, ván cờ kết thúc và tính điểm.',
				picture: 'Trắng có Tướng và Tốt, Đen có Tướng và Xe. Tướng trắng không bị chiếu, nên Trắng được bỏ lượt.'
			},
			facingKings: {
				title: 'Khi hai Tướng lộ mặt',
				text: 'Thế này gọi là bikjang. Người đi tiếp phải tránh ra hoặc bỏ lượt. Bỏ lượt thì ván cờ kết thúc ngay và tính điểm.',
				picture: 'Hai Tướng ở e2 và e9, ở giữa không có quân nào. Tướng đen đi được đến d9, d10, f8, f9 hoặc f10.'
			},
			points: {
				title: 'Tính điểm',
				text: 'Cộng điểm các quân còn lại của mỗi bên. Người đi sau được cộng 1,5 điểm, nên không bao giờ bằng điểm.',
				picture: 'Xe 13, Pháo 7, Mã 5, Tượng 3, Sĩ 3, Tốt 2.'
			},
			checkmate: {
				title: 'Chiếu hết là thắng',
				text: 'Tướng bị tấn công và không còn cách nào thoát. Hết nước đi thì không thua, vì bạn được bỏ lượt.',
				picture: 'Xe trắng ở i10 tấn công Tướng đen ở e10, và Xe ở a9 canh hàng trước mặt Tướng.'
			},
			noDraws: {
				title: 'Không có hoà',
				text: 'Khi một thế cờ lặp lại ba lần, khi mỗi bên đi năm mươi nước mà không ăn quân, hoặc khi còn quá ít quân để thắng, điểm cũng quyết định.',
				picture: 'Mỗi bên có một Tướng và một Xe. Điểm bằng nhau, nên 1,5 điểm cộng thêm giúp Đen thắng.'
			},
			endlessChecks: {
				title: 'Không được chiếu mãi',
				text: 'Cứ lặp lại nước chiếu thì bạn thua, bất kể điểm số.',
				picture: 'Xe trắng ở i10 chiếu Tướng đen ở e10. Tướng chỉ có thể đến e9, và Xe lại chiếu tiếp được.'
			}
		}
	},

	shogi: {
		how: 'Luật Shogi',
		play: 'Chơi Shogi',
		summary: 'Cờ tướng Nhật Bản. Quân bị bắt sẽ đổi phe, và bạn có thể thả chúng trở lại bàn cờ.',
		description: 'Luật Shogi, hay cờ tướng Nhật Bản, qua các bước ngắn có hình. Không cần biết chữ Nhật.',
		intro: 'Shogi là cờ tướng Nhật Bản. Quân bạn bắt được sẽ về phe bạn, và bạn có thể thả chúng trở lại bàn cờ.',
		video: 'Video: luật Shogi trong 2 phút (tiếng Anh)',
		playIntro: 'Chơi cờ tướng Nhật Bản với máy. Chiếu hết Vua đối phương là thắng.',
		friendTitle: 'Shogi hai người',
		friendIntro: 'Cờ tướng Nhật Bản cho hai người trên một màn hình. Chiếu hết Vua đối phương là thắng.',
		steps: {
			setup: {
				title: 'Mỗi bên hai mươi quân',
				text: 'Trắng đi trước. Chiếu hết Vua đối phương là thắng.',
				picture: 'Vị trí ban đầu. Hàng cuối: Thương, Mã, Bạc, Vàng, Vua, Vàng, Bạc, Mã, Thương. Phía trước là Tượng và Xe, rồi đến chín Tốt.'
			},
			direction: {
				title: 'Nhìn vào mũi nhọn',
				text: 'Mũi nhọn của quân cờ hướng về phía đối phương. Quân cờ thật của hai bên cùng màu, nên mũi nhọn cho biết quân đó của ai.',
				picture: 'Quân của Trắng hướng lên trên. Quân của Đen hướng xuống dưới.'
			},
			king: {
				title: 'Vua',
				text: 'Đi một ô theo mọi hướng.',
				picture: 'Vua trắng ở e3 đi được đến cả tám ô xung quanh.'
			},
			rook: {
				title: 'Xe',
				text: 'Đi thẳng, bao xa cũng được. Mỗi bên chỉ có một.',
				picture: 'Xe trắng ở c4 đi được dọc theo hàng và cột của nó, và ăn được Bạc ở g4.'
			},
			bishop: {
				title: 'Tượng',
				text: 'Đi chéo, bao xa cũng được. Mỗi bên chỉ có một.',
				picture: 'Tượng trắng ở e4 đi được theo cả hai đường chéo.'
			},
			gold: {
				title: 'Vàng',
				text: 'Đi một ô theo mọi hướng, trừ hai ô chéo phía sau.',
				picture: 'Vàng trắng ở e4 đi được đến d5, e5, f5, d4, f4 hoặc e3.'
			},
			silver: {
				title: 'Bạc',
				text: 'Đi chéo một ô, hoặc tiến thẳng một ô.',
				picture: 'Bạc trắng ở e4 đi được đến d5, e5, f5, d3 hoặc f3.'
			},
			knight: {
				title: 'Mã',
				text: 'Tiến hai ô, sang ngang một ô. Nó nhảy được nhưng không bao giờ lùi.',
				picture: 'Mã trắng ở e3 nhảy qua Tốt trước mặt để đến d5 hoặc f5.'
			},
			lance: {
				title: 'Thương',
				text: 'Đi bao xa cũng được, nhưng chỉ tiến thẳng.',
				picture: 'Thương trắng ở e2 đi được đến mọi ô phía trước trên cột của nó.'
			},
			pawn: {
				title: 'Tốt',
				text: 'Tiến một ô. Nó cũng ăn quân ngay trước mặt.',
				picture: 'Tốt trắng ở e4 ăn được Tốt đen ở e5.'
			},
			zone: {
				title: 'Vùng phong cấp',
				text: 'Đó là ba hàng cuối. Khi quân đi vào, đi bên trong hoặc đi ra khỏi vùng này, bạn được phong cấp cho nó.',
				picture: 'Ba hàng cuối được đóng khung. Bạc trắng ở e6 có thể vào d7, e7 hoặc f7 rồi phong cấp.'
			},
			forced: {
				title: 'Có lúc bắt buộc',
				text: 'Nếu quân cờ sẽ không bao giờ đi được nữa thì nó phải phong cấp.',
				picture: 'Tốt trắng ở e8 đi đến e9, hàng cuối cùng, nên phải phong cấp.'
			},
			becomesGold: {
				title: 'Bốn quân đi như Vàng',
				text: 'Bạc, Mã, Thương và Tốt sau khi phong cấp đều đi như Vàng. Vạch ngang cho biết quân đã phong cấp.',
				picture: 'Bạc trắng đã phong cấp ở e5 đi được đến d6, e6, f6, d5, f5 hoặc e4.'
			},
			dragon: {
				title: 'Xe rồng',
				text: 'Xe đã phong cấp đi thêm được một ô chéo.',
				picture: 'Xe rồng trắng ở e5 đi được dọc theo hàng và cột, và một ô chéo.'
			},
			dragonHorse: {
				title: 'Tượng rồng',
				text: 'Tượng đã phong cấp đi thêm được một ô thẳng.',
				picture: 'Tượng rồng trắng ở e5 đi được theo cả hai đường chéo, và một ô lên, xuống hoặc sang ngang.'
			},
			capture: {
				title: 'Quân bị bắt sẽ đổi phe',
				text: 'Bắt được quân nào thì quân đó là của bạn. Nó luôn mất phong cấp.',
				picture: 'Xe trắng ở g3 ăn Bạc ở g6. Trắng đã có sẵn một Tốt bắt được.'
			},
			drop: {
				title: 'Thả quân trở lại',
				text: 'Thay vì đi quân, bạn có thể thả một quân bắt được vào gần như bất kỳ ô trống nào.',
				picture: 'Trắng có một Tốt và một Bạc bắt được, và có thể thả Bạc vào d7.'
			},
			twoPawns: {
				title: 'Mỗi cột một Tốt',
				text: 'Bạn không được thả Tốt vào cột đã có Tốt của mình. Tốt đã phong cấp thì không tính.',
				picture: 'Trắng có Tốt ở c3, nên không được thả Tốt bắt được vào cột đó nữa.'
			},
			stuck: {
				title: 'Không thả vào chỗ chết',
				text: 'Không được thả quân vào nơi nó không bao giờ đi được. Vì thế Tốt và Thương không được thả ở hàng cuối, Mã không được thả ở hai hàng cuối.',
				picture: 'Trắng có Mã, Thương và Tốt bắt được. Không quân nào được thả ở hàng cuối.'
			},
			pawnMate: {
				title: 'Không thả Tốt để chiếu hết',
				text: 'Thả Tốt để chiếu thì được, nhưng để chiếu hết thì không. Các quân khác thì được.',
				picture: 'Thả Tốt vào e8 sẽ là chiếu hết, nên Trắng không được thả ở đó.'
			},
			checkmate: {
				title: 'Chiếu hết là thắng',
				text: 'Vua bị tấn công và không còn cách nào thoát. Thả quân để chiếu hết cũng được.',
				picture: 'Vàng trắng ở e8, có Tốt ở e7 bảo vệ, tấn công Vua đen ở e9.'
			},
			noMoves: {
				title: 'Hết nước đi thì thua',
				text: 'Hiếm khi xảy ra, nhưng nếu không đi và cũng không thả được quân nào thì bạn thua.',
				picture: 'Vua đen ở a9 không bị chiếu, nhưng các Vàng trắng ở b7 và c8 canh hết các ô xung quanh.'
			},
			repetition: {
				title: 'Không lặp lại mãi',
				text: 'Một thế cờ lặp lại bốn lần thì hoà. Nhưng nếu một bên cứ chiếu liên tục thì bên đó thua.',
				picture: 'Xe trắng ở i9 chiếu Vua đen ở e9. Vua tránh đi thì Xe lại chiếu tiếp được.'
			}
		}
	}
};

const text: Text = {
	siteName: 'Mixed Chess Arts',

	nav: { skip: 'Đến phần nội dung chính', label: 'Menu chính', variants: 'Môn cờ', puzzle: 'Câu đố', survival: 'Sinh tồn', friend: 'Thách đấu bạn bè', analysis: 'Bàn phân tích', discord: 'Discord', menu: 'Menu' },

	footer: {
		title: 'Tham gia Discord',
		text: 'Hỏi về luật chơi, hoặc tìm người chơi cùng.',
		join: 'Mở Discord',
		source: 'Mã nguồn',
		qrAlt: 'Mã QR để mở Discord',
		qrCaption: 'Quét bằng điện thoại',
		languages: 'Ngôn ngữ',
		unreviewed: 'Bản dịch này còn mới.',
		tellUs: 'Hãy báo cho chúng tôi nếu có chỗ sai.'
	},

	share: {
		home: 'Học và chơi bảy môn cờ ngay trên trình duyệt. Miễn phí, không cần tài khoản.',
		variantsTitle: 'Bảy môn cờ',
		variants: 'Cờ nguyên tử, phản cờ vua, cờ vua, Saturanga, cờ tướng, Janggi và Shogi.',
		puzzle: 'Mỗi ngày một câu, thuộc một trong bảy môn cờ. Hãy tìm nước thắng.'
	},

	legal: {
		privacy: { title: 'Chính sách quyền riêng tư', description: 'Mixed Chess Arts lưu gì trên máy của bạn, không thu thập gì, và dùng dịch vụ nào của bên khác.' },
		terms: { title: 'Điều khoản sử dụng', description: 'Điều khoản khi dùng trang Mixed Chess Arts.' },
		englishOnly: 'Nội dung trang này chỉ có tiếng Anh.'
	},

	licences: {
		title: 'Giấy phép',
		description: 'Phần mềm tự do, câu đố và phông chữ mà Mixed Chess Arts sử dụng, cùng giấy phép của chúng.',
		ours: 'Mã nguồn của trang này là phần mềm tự do. Bạn được dùng, sửa và chia sẻ theo Giấy phép Công cộng GNU Affero, phiên bản 3.',
		name: 'Tên và biểu trưng Mixed Chess Arts không thuộc giấy phép này. Hãy đặt tên và biểu trưng khác cho phiên bản của bạn.',
		read: 'Đọc giấy phép',
		others: 'Các sản phẩm được sử dụng',
		under: (licence) => `Giấy phép: ${licence}`,
		uses: {
			rules: 'Nắm luật của mọi môn cờ.',
			board: 'Vẽ bàn cờ và di chuyển quân.',
			engine: 'Máy đấu với bạn.',
			puzzles: 'Những ván cờ thật dùng cho một số câu đố hằng ngày.',
			font: 'Kiểu chữ của trang.',
			characters: 'Chữ trên các quân cờ truyền thống.',
			pages: 'Dựng nên các trang.'
		}
	},

	notFound: { title: 'Không tìm thấy trang', text: 'Không có gì ở địa chỉ này.' },
	broken: { title: 'Đã có lỗi', text: 'Trang này không tải được. Hãy thử lại.' },

	home: {
		description: 'Chơi cờ nguyên tử trên trình duyệt, miễn phí và không cần tài khoản. Mỗi lần ăn quân đều gây nổ.',
		headline: ['Bảy môn cờ.', 'Hai đấu thủ.'],
		hint: 'Đây là cờ nguyên tử. Bạn cầm quân Trắng. Hãy ăn quân ngay cạnh Vua đen để cho nổ Vua.',
		mateHint: (name, moves) => `Đây là ${name.replace('Cờ', 'cờ')}. Bạn cầm quân Trắng. Chiếu hết trong ${moves} nước.`,
		wrong: 'Không phải nước đó. Hãy thử nước khác.',
		shown: 'Đó là đáp án.',
		pitch: 'Môn này bạn biết rồi. Giờ hãy thử môn bạn chưa biết.',
		full: 'Chơi cả ván',
		about: 'Chọn môn cờ bạn giỏi nhất, rồi trụ vững ở môn của đối thủ. Mixed Chess Arts đưa kỳ thủ từ nhiều truyền thống cờ vào cùng một trận đấu.',
		discord: 'Tham gia Discord',
		features: {
			survival: { teaser: 'Đấu với máy hết ván này đến ván khác, xem bạn trụ được bao lâu.', go: 'Bắt đầu chơi' },
			friend: { teaser: 'Gửi liên kết và chơi với bạn, mỗi người một máy.', go: 'Tạo liên kết' },
			analysis: { teaser: 'Xem lại ván cờ từng nước và thử những nước khác.', go: 'Mở bàn phân tích' }
		}
	},

	puzzle: {
		title: 'Câu đố hằng ngày',
		description: 'Mỗi ngày một câu đố mới, thuộc một trong bảy môn cờ. Hãy tìm nước thắng.',
		teaser: 'Chỉ còn một, hai hoặc ba nước là thắng. Mỗi ngày có một câu mới, thuộc một trong bảy môn cờ.',
		solveToday: 'Giải câu đố hôm nay',
		goal: (solver, moves, mate) => `${sideName[solver]} đi trước. ${mate ? `Chiếu hết trong ${moves} nước.` : `Thắng trong ${moves} nước.`}`,
		watch: (solver) => `Hãy xem nước đi của ${sideName[other[solver]]}.`,
		start: (solver) => `Chạm vào một quân ${colour[solver]}, rồi chạm vào ô muốn đến.`,
		wrong: (moves, mate) => `Không phải nước đó. ${mate ? `Hãy tìm cách chiếu hết trong ${moves} nước.` : `Hãy tìm cách thắng trong ${moves} nước.`}`,
		right: 'Đúng rồi. Tiếp tục nhé.',
		next: (solver) => `${sideName[other[solver]]} đã đáp lại. Tiếp theo là gì?`,
		hinted: (piece, square) => (square ? `Hãy đi ${piece} ở ${square}.` : `Hãy thả ${piece} bắt được.`),
		showing: 'Đây là đáp án.',
		solved: (wrong, hinted, mate) => {
			const how = wrong ? `Bạn đã giải được sau ${wrong} nước sai` : hinted ? 'Bạn đã giải được nhờ gợi ý' : 'Bạn đã giải được ngay lần đầu';
			return `${mate ? 'Chiếu hết.' : 'Bạn thắng.'} ${how}. Ngày mai sẽ có câu mới.`;
		},
		shown: (mate) => `${mate ? 'Chiếu hết.' : 'Bạn thắng.'} Đó là đáp án. Ngày mai sẽ có câu mới.`,
		hint: 'Gợi ý',
		answer: 'Xem đáp án',
		again: 'Thử lại',
		source: 'Từ một ván cờ thật',
		selfPlay: 'Từ một ván máy tính tự chơi với chính mình',
		quiet: 'Trong câu này, không phải nước nào cũng là nước chiếu.'
	},

	variantsPage: {
		title: 'Môn cờ',
		description: 'Chơi cờ nguyên tử, phản cờ vua, cờ vua, Saturanga, cờ tướng, Janggi và Shogi trên trình duyệt, miễn phí và không cần tài khoản.',
		intro: 'Cả bảy môn đều chơi được. Trắng luôn đi trước.',
		teaser: 'Mất hết quân để thắng, hoặc bắn Pháo qua sông. Cả bảy môn đều chơi được.',
		see: 'Xem các môn cờ'
	},

	rulesPage: {
		playComputer: 'Đấu với máy',
		playFriend: 'Hai người, một màn hình',
		groups: {
			board: 'Bàn cờ',
			pieces: 'Quân cờ',
			special: 'Nước đi đặc biệt',
			limits: 'Hai luật đặc biệt',
			points: 'Bỏ lượt và điểm',
			promotion: 'Phong cấp',
			drops: 'Quân bắt được',
			endings: 'Ván cờ kết thúc thế nào'
		}
	},

	rules,

	variants: {
		chess: 'Cờ vua',
		antichess: 'Phản cờ vua',
		atomic: 'Cờ nguyên tử',
		chaturanga: 'Saturanga',
		xiangqi: 'Cờ tướng',
		janggi: 'Janggi',
		shogi: 'Shogi'
	},

	pieces: {
		chess: western,
		antichess: western,
		atomic: western,
		chaturanga: { p: 'Tốt', n: 'Mã', b: 'Tượng', r: 'Xe', q: 'Sĩ', k: 'Vua' },
		xiangqi: { p: 'Tốt', a: 'Sĩ', b: 'Tượng', c: 'Pháo', n: 'Mã', r: 'Xe', k: 'Tướng' },
		janggi: { p: 'Tốt', a: 'Sĩ', b: 'Tượng', c: 'Pháo', n: 'Mã', r: 'Xe', k: 'Tướng' },
		shogi: {
			p: 'Tốt', l: 'Thương', n: 'Mã', s: 'Bạc', g: 'Vàng', b: 'Tượng', r: 'Xe', k: 'Vua',
			'+p': 'Tốt phong cấp', '+l': 'Thương phong cấp', '+n': 'Mã phong cấp', '+s': 'Bạc phong cấp', '+b': 'Tượng rồng', '+r': 'Xe rồng'
		}
	},

	board: {
		style: { title: 'Kiểu quân cờ', symbols: 'Hình vẽ', traditional: 'Chữ truyền thống' },
		label: (variant) => `Bàn cờ ${variant}`,
		square: (square, side, piece, canMoveHere, note) =>
			[
				square,
				side ? `${piece} ${colour[side]}` : 'trống',
				...(note ? [{ from: 'vừa rời khỏi đây', to: 'vừa đi đến đây', check: 'đang bị chiếu' }[note]] : []),
				...(canMoveHere ? ['có thể đi đến đây'] : [])
			].join(', '),
		keys: (hands) =>
			'Dùng phím mũi tên để di chuyển trên bàn cờ. Nhấn Enter để nhấc quân và đặt quân. Nhấn Esc để huỷ.' +
			(hands ? ' Quân bắt được là các nút ở trên và dưới bàn cờ.' : ''),
		held: (piece, square, places) =>
			`Đang cầm ${piece} ${square ? `ở ${square}` : 'bắt được'}. Có thể đi đến ${places.length > 10 ? `${places.length} nơi` : places.join(', ')}.`,
		putDown: 'Đã đặt xuống.',
		cannotGo: 'Không đi đến đó được. Đã đặt xuống.',
		cannotMove: 'Lúc này quân đó không đi được.',
		noPiece: 'Ở đây không có quân nào.',
		promote: 'Chọn một quân',
		promoteOr: { title: 'Phong cấp cho quân này?', yes: 'Phong cấp', no: 'Giữ nguyên' },
		hand: (side) => `Quân ${sideName[side]} bắt được`,
		emptyHand: (side) => `${sideName[side]} chưa bắt được quân nào.`,
		inHand: (piece, count) => `${piece}, thả được ${count} quân`,
		handLabel: 'Quân bắt được',
		cancel: 'Huỷ'
	},

	moves: {
		piece: (side, piece, square) => `${piece} ${colour[side]} ở ${square}`,
		move: (side, piece, from, to) => `${piece} ${colour[side]}, từ ${from} đến ${to}.`,
		take: (side, piece, from, taken, to) => `${piece} ${colour[side]} ở ${from} ăn ${taken} ở ${to}.`,
		drop: (side, piece, to) => `${sideName[side]} thả ${piece} vào ${to}.`,
		castle: (side, to) => `${sideName[side]} nhập thành. Vua đến ${to}.`,
		pass: (side) => `${sideName[side]} bỏ lượt.`,
		becomes: (piece) => `Quân này trở thành ${piece}.`,
		explode: (others) => (others.length ? `Nổ. Cùng biến mất: ${others.join(', ')}.` : 'Nổ.'),
		takenBack: 'Đã đi lại.',
		newGame: 'Ván mới.'
	},

	play: {
		loading: 'Đang bày bàn cờ.',
		failed: 'Bàn cờ không tải được. Hãy kiểm tra kết nối rồi thử lại.',
		retry: 'Thử lại',
		undo: 'Đi lại',
		flip: 'Quay bàn cờ',
		newGame: 'Ván mới',
		confirmNewGame: 'Bắt đầu ván mới? Ván này sẽ mất.',
		toMove: (side) => `Đến lượt ${sideName[side]}.`,
		check: () => 'Chiếu.',
		mustCapture: 'Bạn phải ăn quân.',
		pass: 'Bỏ lượt',
		passed: (side) => `${sideName[side]} đã bỏ lượt. Nếu bạn cũng bỏ lượt, ván cờ kết thúc và tính điểm.`,
		facing: 'Hai Tướng lộ mặt. Hãy tránh ra, hoặc bỏ lượt để tính điểm.',
		points: ({ white, black }) => `Điểm: Trắng ${white}, Đen ${black}.`,
		pointsDecide: 'Điểm quyết định thắng thua.',
		setup: 'Trước khi đi: đổi chỗ Mã và Tượng',
		swap: (side, end) => (side ? `${sideName[side]}, ${end === 'left' ? 'trái' : 'phải'}` : end === 'left' ? 'Trái' : 'Phải'),
		wins: (side) => `${sideName[side]} thắng.`,
		draw: 'Hoà.',
		yourMove: 'Đến lượt bạn.',
		thinking: (side) => `${sideName[side]} đang nghĩ.`,
		preparing: 'Đang chuẩn bị máy.',
		stuck: 'Máy không đáp lại được. Hãy kiểm tra kết nối rồi thử lại.',
		playAs: (side) => `Cầm quân ${sideName[side]}`,
		experience: { ask: 'Bạn mới chơi, hay đã từng chơi?', new: 'Mới chơi', played: 'Đã từng chơi' },
		level: 'Cấp độ',
		levels: {
			mostlyRandom: 'Hầu hết là đi bừa. Hãy bắt đầu từ đây.',
			manyRandom: 'Vẫn còn nhiều nước đi bừa.',
			mixed: 'Lẫn lộn nước hay và nước đi bừa.',
			someRandom: 'Phần lớn là nước hay, đôi khi đi bừa.',
			shallow: 'Không đi bừa, nhưng không tính xa.',
			full: 'Dốc toàn lực. Rất khó thắng.'
		},
		youWin: 'Bạn thắng.',
		youLose: 'Bạn thua.'
	},

	endReason: (reason, winner, turn, pawn, onPoints, times) => {
		switch (reason) {
			case 'checkmate':
				return 'Chiếu hết.';
			case 'king-exploded':
				return `Vua ${colour[winner ? other[winner] : turn]} đã nổ.`;
			case 'no-pieces':
				return `${sideName[winner ?? turn]} không còn quân nào.`;
			case 'stalemate':
				return `${sideName[turn]} hết nước đi.`;
			case 'insufficient-material':
				return 'Không bên nào còn đủ quân để thắng.';
			case 'move-limit':
				return pawn ? `Quá nhiều nước mà không ăn quân và không đi ${pawn}.` : 'Quá nhiều nước mà không ăn quân.';
			case 'repetition':
				if (winner && !onPoints) return `Thế cờ này đã lặp lại ${times} lần, và ${sideName[other[winner]]} là bên ép lặp lại.`;
				return `Thế cờ này đã lặp lại ${times} lần.`;
			case 'facing-kings':
				return 'Hai Tướng lộ mặt.';
			case 'both-passed':
				return 'Cả hai bên đều bỏ lượt.';
			case 'time':
				return `${sideName[winner ? other[winner] : turn]} hết giờ.`;
			case 'resigned':
				return `${sideName[winner ? other[winner] : turn]} xin thua.`;
			case 'too-long':
				return 'Ván cờ đã đạt giới hạn 500 nước.';
		}
	}
};

export default text;
