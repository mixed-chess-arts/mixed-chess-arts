import type { Side } from '#lib/rules/index.ts';
import type { Text } from './en.ts';

// Traditional Chinese, as written in Taiwan. The game terms come from docs/glossary.md.

const western = { p: '兵', n: '騎士', b: '主教', r: '城堡', q: '皇后', k: '國王' };
const sideName: Record<Side, string> = { white: '白方', black: '黑方' };
const other: Record<Side, Side> = { white: 'black', black: 'white' };
const numbers = ['零', '一', '兩', '三', '四'];

const rules: Text['rules'] = {
	atomic: {
		how: '原子棋怎麼玩',
		play: '玩原子棋',
		summary: '每次吃子都會爆炸。圖中白騎士吃掉 f7 的兵，連黑國王也一起炸飛。',
		description: '七個小步驟，用圖說明原子棋的規則。',
		intro: '棋盤、棋子和走法都跟西洋棋一樣，只是一吃子就會爆炸。炸掉對方的國王就贏了。',
		video: '影片：1 分鐘看懂原子棋（簡體中文）',
		playIntro: '跟電腦對戰。在對方國王旁邊吃子，就能把它炸掉。',
		friendTitle: '雙人原子棋',
		friendIntro: '兩人共用一個螢幕。每次吃子都會爆炸。',
		steps: {
			blast: {
				title: '爆炸',
				text: '吃子和被吃的棋子都會消失，周圍一格內的棋子也跟著消失。',
				picture: '白城堡吃 d5 的騎士。這兩個棋子，還有旁邊的騎士、主教和城堡，全部消失。'
			},
			pawns: {
				title: '兵不怕爆炸',
				text: '爆炸不會影響兵。兵只有在吃子或被吃時才會消失。',
				picture: '爆炸後的同一個棋盤。c5 和 e4 的兵都還在。'
			},
			kingCapture: {
				title: '國王不能吃子',
				text: '不然國王會把自己炸掉。',
				picture: 'e3 的白國王不能吃 f4 的騎士。'
			},
			win: {
				title: '炸掉國王就贏',
				text: '不必直接吃到國王，在它旁邊吃子就行了。',
				picture: '白騎士吃 f7 的兵。e8 的黑國王被炸到，白方獲勝。'
			},
			ownKing: {
				title: '小心自己的國王',
				text: '會炸掉自己國王的吃子，不能走。',
				picture: 'a3 的白城堡不能吃 e3 的騎士，因為白國王就在旁邊的 e2。'
			},
			touching: {
				title: '兩個國王可以相鄰',
				text: '國王相鄰時，將軍就沒有作用。因為炸掉一個，另一個也會消失。',
				picture: '兩個國王在 e4 和 e5。a4 的黑城堡沒有形成將軍。'
			},
			checkmate: {
				title: '將死也能贏',
				text: '國王無路可逃，也沒有爆炸可以救它。',
				picture: 'd8 的白城堡將死 g8 的黑國王。黑國王被自己的兵擋住了。'
			}
		}
	},

	antichess: {
		how: '有子必吃怎麼玩',
		play: '玩有子必吃',
		summary: '把棋子送光就贏。能吃就一定要吃。圖中白主教必須吃掉那個兵。',
		description: '七個小步驟，用圖說明有子必吃的規則。',
		intro: '棋盤、棋子和走法都跟西洋棋一樣，目標卻相反：把自己的棋子全部送光就贏了。',
		video: '影片：1 分鐘看懂有子必吃（簡體中文）',
		playIntro: '跟電腦對戰。把棋子送光就贏。能吃就一定要吃。',
		friendTitle: '雙人有子必吃',
		friendIntro: '兩人共用一個螢幕。把棋子送光就贏。能吃就一定要吃。',
		steps: {
			mustCapture: {
				title: '能吃就要吃',
				text: '只要吃得到，就必須吃。圖中白方只有一步可以走。',
				picture: 'f1 的白主教必須吃 b5 的兵。'
			},
			choose: {
				title: '不只一個可以吃？',
				text: '那就由你決定吃哪一個。',
				picture: 'd4 的白城堡可以吃 d7 的騎士，也可以吃 g4 的主教。'
			},
			offer: {
				title: '用送子來進攻',
				text: '把棋子送過去，對方就必須吃。每次強迫吃子，都能把對方引到你要的位置。',
				picture: 'b5 的黑兵必須吃 a4 的白城堡。'
			},
			king: {
				title: '國王只是普通棋子',
				text: '國王可以被吃。沒有將軍，沒有將死，也沒有王車易位。',
				picture: 'e7 的黑城堡必須吃 e3 的白國王。棋局繼續進行。'
			},
			promotion: {
				title: '走到底線',
				text: '兵會變成別的棋子，連國王也可以。',
				picture: 'b7 的白兵再走一步就到底線。'
			},
			win: {
				title: '送光就贏',
				text: '誰先沒有棋子，誰就獲勝。',
				picture: 'e7 的黑城堡必須吃 e4 的兵，那是白方最後一個棋子。白方獲勝。'
			},
			stuck: {
				title: '沒棋可走也算贏',
				text: '輪到白方，卻沒有任何合法的走法，所以白方獲勝。',
				picture: 'c4 的白兵被 c5 的黑兵擋住了。'
			}
		}
	},

	chess: {
		how: '西洋棋怎麼玩',
		play: '玩西洋棋',
		summary: '全世界最多人玩的棋。皇后遠距離出擊，殘局比的是耐心。將死對方就贏。',
		description: '用圖一步步說明西洋棋的規則：棋子走法、王車易位、吃過路兵和將死。',
		intro: '全世界最多人玩的棋。兩軍交戰，攻擊對方的國王，讓它無路可逃。',
		video: '影片：2 分鐘看懂西洋棋（簡體中文）',
		playIntro: '跟電腦對戰。困住對方的國王就贏。',
		friendTitle: '雙人西洋棋',
		friendIntro: '兩人共用一個螢幕。困住對方的國王就贏。',
		steps: {
			setup: {
				title: '雙方各十六個棋子',
				text: '白方先走。困住對方的國王就贏。皇后要放在跟自己同色的格子上。',
				picture: '開局位置。底線由左到右是：城堡、騎士、主教、皇后、國王、主教、騎士、城堡。前面是八個兵。'
			},
			rook: {
				title: '城堡',
				text: '橫走或直走，格數不限。',
				picture: 'c3 的白城堡可以沿著橫排和直行走，也可以吃 g3 的騎士。'
			},
			bishop: {
				title: '主教',
				text: '斜走，格數不限。所以整盤棋都待在同一種顏色的格子上。',
				picture: 'd3 的白主教可以沿著兩條斜線走。'
			},
			queen: {
				title: '皇后',
				text: '結合城堡和主教的走法。最強的棋子。',
				picture: 'd4 的白皇后可以往八個方向走。'
			},
			knight: {
				title: '騎士',
				text: '先直走兩格，再橫走一格。只有騎士可以跳過其他棋子。',
				picture: 'd4 的白騎士被圍住了，還是可以跳到八個格子。'
			},
			king: {
				title: '國王',
				text: '往任何方向走一格，但不能走進會被攻擊的格子。',
				picture: 'e2 的白國王可以走到五個格子。d7 的黑城堡守住 d 行的三個格子。'
			},
			pawn: {
				title: '兵',
				text: '往前走一格，第一步可以走兩格。不能後退。',
				picture: 'e2 的白兵可以走到 e3 或 e4。'
			},
			pawnCapture: {
				title: '兵要斜著吃',
				text: '吃斜前方一格的棋子。正前方的棋子不能吃。',
				picture: 'e4 的白兵可以吃 f5 的兵，但不能吃 e5 的騎士。'
			},
			promotion: {
				title: '走到底線',
				text: '兵必須變成皇后、城堡、主教或騎士。幾乎都會選皇后。',
				picture: 'f7 的白兵再走一步就到底線。'
			},
			castling: {
				title: '王車易位',
				text: '國王往城堡的方向走兩格，城堡再跳到國王的另一邊。兩者都沒走過，中間也沒有棋子，才能這樣走。',
				picture: 'e1 的白國王可以易位到 g1 或 c1。兩個角落各有一個白城堡。'
			},
			noCastling: {
				title: '什麼時候不能易位',
				text: '國王正被將軍時不行。經過或到達的格子受到攻擊時，也不行。',
				picture: 'f7 的黑城堡攻擊 f1，所以 e1 的白國王不能從那裡經過。'
			},
			enPassant: {
				title: '吃過路兵',
				text: '對方的兵一次走兩格，停在你的兵旁邊。你可以當作它只走一格，把它吃掉，但只限緊接著的那一步。',
				picture: '黑兵剛從 d7 走到 d5，停在 e5 的白兵旁邊。白兵可以走到 d6 吃掉它。'
			},
			check: {
				title: '將軍',
				text: '你的國王受到攻擊，必須馬上化解：走開、擋住，或吃掉攻擊的棋子。',
				picture: 'e7 的黑城堡攻擊 e1 的白國王。國王可以閃開，主教可以擋在 e5，h7 的城堡也可以吃掉它。'
			},
			checkmate: {
				title: '將死就贏',
				text: '國王受到攻擊，而且無路可逃。',
				picture: 'd8 的白城堡將死 g8 的黑國王。黑國王被自己的兵擋住了。'
			},
			stalemate: {
				title: '逼和算和棋',
				text: '黑方沒有被將軍，卻沒有合法的走法。雙方平手。',
				picture: 'h8 的黑國王沒有受到攻擊，但 g6 的白皇后守住了它周圍的每個格子。'
			},
			draws: {
				title: '其他和棋',
				text: '同樣的局面出現三次。雙方各走五十步，都沒有吃子或走兵。或者剩下的棋子不足以將死。',
				picture: '只剩白國王、白主教和黑國王，誰都贏不了。'
			}
		}
	},

	chaturanga: {
		how: '恰圖蘭卡怎麼玩',
		play: '玩恰圖蘭卡',
		summary: '來自印度，是西洋棋的前身。士斜走一格，象斜跳兩格。',
		description: '用圖一步步說明恰圖蘭卡的規則。這是古印度的棋，也是西洋棋的前身。',
		intro: '古印度的棋，也是西洋棋的前身。象會跳，皇后的位置上站的是士。',
		video: '影片：90 秒看懂恰圖蘭卡（簡體中文）',
		playIntro: '跟電腦玩古印度的棋。困住對方的王就贏。',
		friendTitle: '雙人恰圖蘭卡',
		friendIntro: '兩人共用一個螢幕，玩古印度的棋。困住對方的王就贏。',
		steps: {
			setup: {
				title: '雙方各十六個棋子',
				text: '白方先走。困住對方的王就贏。棋盤上的叉號來自更古老的棋，不影響走棋。',
				picture: '開局位置。底線由左到右是：車、馬、象、士、王、象、馬、車。前面是八個兵。'
			},
			king: {
				title: '王',
				text: '往任何方向走一格。沒有王車易位。',
				picture: 'e3 的白王可以走到周圍全部八個格子。'
			},
			rook: {
				title: '車',
				text: '橫走或直走，格數不限。遠比其他棋子強。',
				picture: 'c3 的白車可以沿著橫排和直行走，也可以吃 g3 的馬。'
			},
			horse: {
				title: '馬',
				text: '先直走兩格，再橫走一格。它會跳，跟西洋棋的騎士一樣。',
				picture: 'd4 的白馬被圍住了，還是可以跳到八個格子。'
			},
			elephant: {
				title: '象',
				text: '斜走，剛好兩格。它會跳，所以擋不住。每個象整盤棋只能到八個格子。',
				picture: 'e3 的白象可以跳到 c1、c5、g1 和 g5，旁邊的兵也擋不住。'
			},
			minister: {
				title: '士',
				text: '斜走一格。後來演變成現在的皇后。',
				picture: 'd3 的白士可以走到 c2、c4、e2 和 e4。'
			},
			soldier: {
				title: '兵',
				text: '往前走一格，第一步也不能走兩格。吃子時吃斜前方一格。',
				picture: 'e3 的白兵可以走到 e4，也可以吃 f4 的兵。'
			},
			promotion: {
				title: '走到底線',
				text: '兵會變成士，沒有其他選擇。',
				picture: 'c7 的白兵再走一步就到底線。'
			},
			checkmate: {
				title: '將死就贏',
				text: '王受到攻擊，而且無路可逃。',
				picture: 'h8 的白車攻擊 e8 的黑王，a7 的車守住黑王前面那一排。'
			},
			stalemate: {
				title: '對方沒棋可走也贏',
				text: '黑方沒有被將軍，卻沒有合法的走法，所以黑方輸。',
				picture: 'a8 的黑王沒有受到攻擊，但白王和白士守住了它周圍的每個格子。'
			},
			loneKing: {
				title: '只剩王也能繼續',
				text: '就算其他棋子都沒了，棋局也不會結束。',
				picture: 'f7 的黑王沒有其他棋子了，仍然對抗白方的王和車。'
			},
			draws: {
				title: '兩種和棋',
				text: '同樣的局面出現三次。或者雙方各走七十步，都沒有吃子或走兵。',
				picture: '雙方各有一個王和一個車。'
			}
		}
	},

	xiangqi: {
		how: '象棋怎麼玩',
		play: '玩象棋',
		summary: '楚河漢界，兩軍對峙。炮要隔一個子才能吃，將帥不出九宮。',
		description: '用圖一步步說明象棋的規則。棋子可以用文字，也可以用圖案，看不懂棋子上的字也能玩。',
		intro: '兩軍隔著楚河漢界對峙，炮要隔子才能吃。這裡白方就是紅方，棋子可以用文字，也可以換成圖案。',
		video: '影片：2 分鐘看懂象棋（簡體中文）',
		playIntro: '跟電腦下象棋。白方就是紅方。困住對方的將就贏。',
		friendTitle: '雙人象棋',
		friendIntro: '兩人共用一個螢幕下象棋。白方就是紅方。困住對方的將帥就贏。',
		steps: {
			setup: {
				title: '雙方各十六個棋子',
				text: '棋子放在線的交叉點上，不是放在格子裡。白方就是紅方，先走。困住對方的將帥就贏。',
				picture: '開局位置。底線由左到右是：俥、傌、相、仕、帥、仕、相、傌、俥。前面有兩個炮和五個兵。'
			},
			palace: {
				title: '九宮和河界',
				text: '將帥和士不能離開九宮，也就是畫了斜線的方框。中間的空白是河界。',
				picture: '圖中框出兩個九宮。每個九宮寬三個點，深三個點，位在各方底線的正中央。'
			},
			king: {
				title: '將、帥',
				text: '上下左右走一步。不能斜走，也不能走出九宮。',
				picture: 'e2 的白帥可以走到 d2、e1、e3 和 f2。'
			},
			guard: {
				title: '士、仕',
				text: '在九宮裡斜走一步。',
				picture: 'e2 的白仕在九宮正中央，可以走到四個角。'
			},
			elephant: {
				title: '象、相',
				text: '走「田」字，也就是斜走兩步。不能過河。',
				picture: 'e3 的白相可以走到 c1、c5、g1 和 g5。'
			},
			elephantBlocked: {
				title: '塞象眼',
				text: '「田」字中央有棋子，就不能往那裡走。',
				picture: 'f4 的黑卒塞住象眼，e3 的白相走不到 g5。'
			},
			horse: {
				title: '馬、傌',
				text: '走「日」字：先直走一步，再向外斜走一步。',
				picture: 'e4 的白傌可以走到八個點。'
			},
			horseBlocked: {
				title: '拐馬腳',
				text: '它不像西洋棋的騎士會跳。第一步被擋住，那個方向就不能走。',
				picture: 'e5 的白兵拐住 e4 白傌的腳，讓它走不到 d6 和 f6。其他六個點還是能走。'
			},
			rook: {
				title: '車、俥',
				text: '橫走或直走，步數不限。最強的棋子。',
				picture: 'c4 的白俥可以沿著橫線和直線走，也可以吃 h4 的馬。'
			},
			cannon: {
				title: '炮、包',
				text: '不吃子的時候，走法跟車一樣。',
				picture: 'h3 的白炮可以沿著橫線和直線走。'
			},
			cannonCapture: {
				title: '隔子才能吃',
				text: '中間要剛好隔一個棋子，哪一方的都可以。不過要看清楚：圖中的炮吃了馬，馬上會被車吃掉。',
				picture: 'h3 的白炮隔著 h8 的黑包，吃 h10 的馬。旁邊的 i10 有一個黑車。'
			},
			soldier: {
				title: '兵、卒',
				text: '每次往前走一步。怎麼走就怎麼吃。',
				picture: 'e4 的白兵還沒過河，只能走到 e5。'
			},
			soldierCrossed: {
				title: '過河之後',
				text: '還可以橫走一步。永遠不能後退，走到底線也不會變成別的棋子。',
				picture: 'e6 的白兵已經過河，可以走到 d6、e7 或 f6。'
			},
			facingKings: {
				title: '不能王見王',
				text: '將和帥在同一條直線上時，中間不能沒有棋子。所以圖中的傌動不了，一走就會王見王。',
				picture: 'e5 的白傌擋在 e1 的帥和 e10 的將之間。它的八個走法都打了叉。'
			},
			endlessChecks: {
				title: '不能長將、長捉',
				text: '一直重複將軍，或一直追著同一個棋子捉，就算輸。',
				picture: 'i10 的白俥將 e10 的黑將。黑將只能走到 e9，白俥又可以再將軍。'
			},
			checkmate: {
				title: '將死就贏',
				text: '將帥受到攻擊，而且無路可逃。',
				picture: 'i10 的白俥攻擊 e10 的黑將，a9 的俥守住黑將前面那一排。'
			},
			stalemate: {
				title: '困斃也贏',
				text: '黑方沒有被將軍，卻沒有合法的走法，所以黑方輸。',
				picture: 'd10 的黑將沒有受到攻擊。但白兵守住 d9，走到 e10 又會王見王。'
			},
			draws: {
				title: '和棋',
				text: '同樣的局面出現三次，而且沒有一方強迫重複。雙方各走五十步都沒有吃子。或者剩下的棋子不足以獲勝。',
				picture: '雙方各有一個將帥和一個車。'
			}
		}
	},

	janggi: {
		how: '韓國將棋怎麼玩',
		play: '玩韓國將棋',
		summary: '韓國的象棋。沒有河界，包連走棋都要隔子。可以虛手，也能靠點數獲勝。',
		description: '用圖一步步說明韓國將棋的規則。棋子用圖案表示，不必認字也能玩。',
		intro: '韓國將棋看起來像象棋，但沒有河界，包連走棋都要隔子，還可以跳過一步。白方是楚，黑方是漢。',
		video: '影片：2 分鐘看懂韓國將棋（簡體中文）',
		playIntro: '跟電腦下韓國將棋。困住對方的將，或靠點數獲勝。',
		friendTitle: '雙人韓國將棋',
		friendIntro: '兩人共用一個螢幕下韓國將棋。困住對方的將，或靠點數獲勝。',
		steps: {
			setup: {
				title: '雙方各十六個棋子',
				text: '棋子放在線的交叉點上。白方是楚，先走。困住對方的將就贏。',
				picture: '開局位置。底線由左到右是：車、馬、象、士、空位、士、象、馬、車。將在空位前面，再往前是兩個包和五個卒。'
			},
			palace: {
				title: '九宮',
				text: '將從九宮正中央出發。將和士都不能離開這個畫了斜線的方框。',
				picture: '圖中框出兩個九宮。每個九宮寬三個點，深三個點，將在正中央，兩個士在後面。'
			},
			chooseSetup: {
				title: '選擇擺法',
				text: '走第一步之前，左右兩邊的馬和象都可以對調。',
				picture: '開局位置，但白方對調了左邊的馬和象。現在象在 b1，馬在 c1。'
			},
			king: {
				title: '將',
				text: '在九宮裡沿著線走一步，斜線也可以。',
				picture: 'e2 的白將在九宮正中央，可以走到周圍全部八個點。'
			},
			guard: {
				title: '士',
				text: '走法跟將一樣。斜線只連到四個角和中央。',
				picture: 'd3 的白士在九宮的一角，可以走到 d2、e2 和 e3。'
			},
			rook: {
				title: '車',
				text: '橫走或直走，步數不限。最強的棋子。',
				picture: 'c4 的白車可以沿著橫線和直線走，也可以吃 h4 的馬。'
			},
			rookPalace: {
				title: '九宮裡的斜線',
				text: '在九宮裡，車和包也可以沿著斜線走。',
				picture: 'd8 的白車在黑方九宮的一角，可以穿過中央，吃 f10 的士。'
			},
			horse: {
				title: '馬',
				text: '先直走一步，再向外斜走一步。',
				picture: 'e4 的白馬可以走到八個點。'
			},
			horseBlocked: {
				title: '拐馬腳',
				text: '它不像西洋棋的騎士會跳。第一步被擋住，那個方向就不能走。',
				picture: 'e5 的白卒拐住 e4 白馬的腳，讓它走不到 d6 和 f6。其他六個點還是能走。'
			},
			elephant: {
				title: '象',
				text: '先直走一步，再向外斜走兩步。沒有河界，所以哪裡都能去。',
				picture: 'e4 的白象可以走到八個點，每個點都相隔三排或三行。'
			},
			elephantBlocked: {
				title: '象也會被擋住',
				text: '經過的路上有任何棋子，就不能走。',
				picture: 'f6 的黑兵擋住 e4 的白象，讓它走不到 g7。其他七個點還是能走。'
			},
			cannon: {
				title: '包',
				text: '一定要剛好隔一個棋子。不只是吃子，連走棋也一樣。',
				picture: 'c1 的白包跳過 c4 的卒，可以停在 c5、c6 或 c7，也可以吃 c8 的馬。'
			},
			cannonLimits: {
				title: '包碰不了包',
				text: '包不能跳過另一個包，也不能吃包。',
				picture: 'g2 的白包不能跳過 g5 的黑包去吃 g8 的兵。它可以跳過 e2 的卒，但不能吃 b2 的包。'
			},
			soldier: {
				title: '卒、兵',
				text: '一開始就可以往前或往旁邊走一步。不能後退。',
				picture: 'e4 的白卒可以走到 d4、e5 或 f4。'
			},
			soldierPalace: {
				title: '卒進九宮',
				text: '在對方的九宮裡，卒也可以沿著斜線前進。',
				picture: 'd8 的白卒在黑方九宮的一角，可以走到 c8、d9、e8 或 e9。'
			},
			pass: {
				title: '可以虛手',
				text: '沒有被將軍時，你可以跳過這一步，這叫「虛手」。雙方接連虛手，棋局就結束，由點數決定勝負。',
				picture: '白方有將和一個卒，黑方有將和一個車。白將沒有被將軍，所以白方可以虛手。'
			},
			facingKings: {
				title: '兩將相對',
				text: '這叫「逼將」。下一方必須避開，或者虛手。一虛手棋局就結束，由點數決定勝負。',
				picture: '兩個將在 e2 和 e9，中間沒有棋子。黑將可以走到 d9、d10、f8、f9 或 f10。'
			},
			points: {
				title: '計算點數',
				text: '把雙方剩下的棋子加起來。後走的一方多得 1.5 分，所以不會平手。',
				picture: '車 13 分，包 7 分，馬 5 分，象 3 分，士 3 分，卒 2 分。'
			},
			checkmate: {
				title: '將死就贏',
				text: '將受到攻擊，而且無路可逃。這裡沒有困斃，因為沒棋可走時可以虛手。',
				picture: 'i10 的白車攻擊 e10 的黑將，a9 的車守住黑將前面那一排。'
			},
			noDraws: {
				title: '沒有和棋',
				text: '同樣的局面出現三次，雙方各走五十步都沒有吃子，或剩下的棋子不足以獲勝時，也由點數決定勝負。',
				picture: '雙方各有一個將和一個車。點數相同，所以多出的 1.5 分讓黑方獲勝。'
			},
			endlessChecks: {
				title: '不能長將',
				text: '一直重複將軍就算輸，不管點數多少。',
				picture: 'i10 的白車將 e10 的黑將。黑將只能走到 e9，白車又可以再將軍。'
			}
		}
	},

	shogi: {
		how: '日本將棋怎麼玩',
		play: '玩日本將棋',
		summary: '日本的象棋。吃掉的棋子歸你所有，還可以再放回棋盤上。',
		description: '用圖一步步說明日本將棋的規則。棋子用圖案表示，不必懂日文也能玩。',
		intro: '日本將棋最特別的地方：吃掉的棋子會加入你這一方，還可以再放回棋盤上。白方就是先手。',
		video: '影片：2 分鐘看懂日本將棋（簡體中文）',
		playIntro: '跟電腦下日本將棋。困住對方的玉將就贏。',
		friendTitle: '雙人日本將棋',
		friendIntro: '兩人共用一個螢幕下日本將棋。困住對方的玉將就贏。',
		steps: {
			setup: {
				title: '雙方各二十個棋子',
				text: '白方就是先手，先走。困住對方的玉將就贏。',
				picture: '開局位置。底線是：香車、桂馬、銀將、金將、玉將、金將、銀將、桂馬、香車。前面是角行和飛車，再前面是九個步兵。'
			},
			direction: {
				title: '看尖端的方向',
				text: '棋子的尖端指向對方。真正的棋具上，雙方棋子顏色相同，要看尖端才知道是誰的。',
				picture: '白方的棋子尖端朝上，黑方的尖端朝下。'
			},
			king: {
				title: '玉將',
				text: '往任何方向走一格。',
				picture: 'e3 的白方玉將可以走到周圍全部八個格子。'
			},
			rook: {
				title: '飛車',
				text: '橫走或直走，格數不限。每方只有一個。',
				picture: 'c4 的白方飛車可以沿著橫排和直行走，也可以吃 g4 的銀將。'
			},
			bishop: {
				title: '角行',
				text: '斜走，格數不限。每方只有一個。',
				picture: 'e4 的白方角行可以沿著兩條斜線走。'
			},
			gold: {
				title: '金將',
				text: '往任何方向走一格，但不能斜著後退。',
				picture: 'e4 的白方金將可以走到 d5、e5、f5、d4、f4 或 e3。'
			},
			silver: {
				title: '銀將',
				text: '斜走一格，或往正前方走一格。',
				picture: 'e4 的白方銀將可以走到 d5、e5、f5、d3 或 f3。'
			},
			knight: {
				title: '桂馬',
				text: '往前兩格，再橫走一格。它會跳，但不能後退。',
				picture: 'e3 的白方桂馬跳過前面的步兵，走到 d5 或 f5。'
			},
			lance: {
				title: '香車',
				text: '只能往正前方走，格數不限。',
				picture: 'e2 的白方香車可以走到同一行前方的任何格子。'
			},
			pawn: {
				title: '步兵',
				text: '往前走一格。吃子也是吃正前方。',
				picture: 'e4 的白方步兵可以吃 e5 的黑方步兵。'
			},
			zone: {
				title: '敵陣',
				text: '最遠的三排叫「敵陣」。棋子走進、走出敵陣，或在裡面移動時，都可以升變。',
				picture: '圖中框出最遠的三排。e6 的白方銀將可以走到 d7、e7 或 f7 並升變。'
			},
			forced: {
				title: '有時一定要升變',
				text: '如果棋子之後再也走不動，就必須升變。',
				picture: 'e8 的白方步兵走到最後一排的 e9，所以必須升變。'
			},
			becomesGold: {
				title: '四種棋子變得像金將',
				text: '銀將、桂馬、香車和步兵升變後，走法跟金將一樣。棋子上的橫條表示已經升變。',
				picture: 'e5 的白方升變銀將可以走到 d6、e6、f6、d5、f5 或 e4。'
			},
			dragon: {
				title: '龍王',
				text: '飛車升變後，還可以斜走一格。',
				picture: 'e5 的白方龍王可以沿著橫排和直行走，也可以斜走一格。'
			},
			dragonHorse: {
				title: '龍馬',
				text: '角行升變後，還可以橫走或直走一格。',
				picture: 'e5 的白方龍馬可以沿著兩條斜線走，也可以上下左右走一格。'
			},
			capture: {
				title: '吃掉就歸你',
				text: '吃掉的棋子由你使用，叫做「持駒」。它會變回升變前的樣子。',
				picture: 'g3 的白方飛車吃 g6 的銀將。白方的持駒裡已經有一個步兵。'
			},
			drop: {
				title: '打入',
				text: '輪到你時，可以不走棋，改把持駒放到幾乎任何空格上。這叫「打入」。',
				picture: '白方的持駒有步兵和銀將，可以把銀將打入 d7。'
			},
			twoPawns: {
				title: '二步',
				text: '同一行已經有自己的步兵，就不能再打入步兵。升變過的步兵不算。',
				picture: '白方在 c3 有一個步兵，所以不能在這一行再打入步兵。'
			},
			stuck: {
				title: '不能打入死路',
				text: '不能把棋子打入之後走不動的地方。所以步兵和香車不能打入最後一排，桂馬不能打入最後兩排。',
				picture: '白方的持駒有桂馬、香車和步兵，都不能打入最後一排。'
			},
			pawnMate: {
				title: '打步詰',
				text: '打入步兵可以將軍，但不能直接將死對方。其他棋子可以。',
				picture: '在 e8 打入步兵就會將死對方，所以白方不能這樣走。'
			},
			checkmate: {
				title: '將死就贏',
				text: '玉將受到攻擊，而且無路可逃。打入棋子也可以將死對方。',
				picture: 'e8 的白方金將有 e7 的步兵保護，正在攻擊 e9 的黑方玉將。'
			},
			noMoves: {
				title: '沒棋可走就輸',
				text: '這很少見。不過如果你不能走棋，也不能打入，就算輸。',
				picture: 'a9 的黑方玉將沒有被將軍，但 b7 和 c8 的白方金將守住了它周圍的每個格子。'
			},
			repetition: {
				title: '千日手',
				text: '同樣的局面出現四次就是和棋。但如果有一方一直將軍，那一方就輸。',
				picture: 'i9 的白方飛車將 e9 的黑方玉將。玉將可以閃開，飛車又可以再將軍。'
			}
		}
	}
};

const text: Text = {
	siteName: 'Mixed Chess Arts',

	nav: { skip: '跳到主要內容', label: '主選單', variants: '棋種', puzzle: '謎題', survival: '生存模式', friend: '挑戰朋友', analysis: '分析棋盤', discord: 'Discord', menu: '選單' },

	footer: {
		title: '加入 Discord',
		text: '在這裡問規則，找人下棋。',
		join: '開啟 Discord',
		source: '原始碼',
		qrAlt: '開啟 Discord 的 QR 碼',
		qrCaption: '用手機掃描',
		languages: '語言',
		unreviewed: '這份翻譯是新的。',
		tellUs: '發現問題請告訴我們。'
	},

	share: {
		home: '在瀏覽器裡學會七種棋。免費，不必註冊。',
		variantsTitle: '七大棋種',
		variants: '原子棋、有子必吃、西洋棋、恰圖蘭卡、象棋、韓國將棋和日本將棋。',
		puzzle: '每天一題，出自七個棋種之一。找出致勝的走法。'
	},

	legal: {
		privacy: { title: '隱私權政策', description: 'Mixed Chess Arts 在你的裝置上儲存什麼、從不收集什麼，以及用到了哪些其他服務。' },
		terms: { title: '使用條款', description: '使用 Mixed Chess Arts 網站的條款。' },
		englishOnly: '本頁內文只有英文版。'
	},

	licences: {
		title: '授權條款',
		description: 'Mixed Chess Arts 使用的自由軟體、謎題和字型，以及它們的授權條款。',
		ours: '本站的程式碼是自由軟體。你可以依照 GNU Affero 通用公共授權條款第 3 版使用、修改和分享。',
		name: 'Mixed Chess Arts 的名稱和標誌不在授權範圍內。如果你製作自己的版本，請換一個名稱和標誌。',
		read: '閱讀授權條款',
		others: '本站使用的作品',
		under: (licence) => `授權條款：${licence}`,
		uses: {
			rules: '判斷每個棋種的規則。',
			board: '顯示棋盤，移動棋子。',
			engine: '跟你對戰的電腦。',
			puzzles: '部分每日謎題所用的真實對局。',
			font: '本站的英文字型。',
			characters: '傳統棋子上的文字。',
			pages: '組成網頁。'
		}
	},

	notFound: { title: '找不到這個頁面', text: '這個網址沒有內容。' },
	broken: { title: '發生錯誤', text: '頁面沒有載入成功，請再試一次。' },

	home: {
		description: '在瀏覽器裡玩原子棋，免費，不必註冊。每次吃子都會爆炸。',
		headline: ['七大棋種，', '兩人對決。'],
		hint: '這是原子棋，你是白方。在黑國王旁邊吃子，把它炸掉。',
		mateHint: (name, moves) => `這是${name}，你是白方。${numbers[moves]}步殺棋。`,
		wrong: '不是這一步，再試試看。',
		shown: '這就是答案。',
		pitch: '這種棋你會。現在試試沒玩過的。',
		full: '下一整局',
		about: '挑出你最拿手的棋種，再撐過對手的。Mixed Chess Arts 讓不同棋類的高手在同一場比賽裡較量。',
		discord: '加入 Discord',
		features: {
			survival: { teaser: '接連對戰電腦，看看你能撐多久。', go: '開始挑戰' },
			friend: { teaser: '傳個連結，和朋友各用自己的裝置對戰。', go: '產生連結' },
			analysis: { teaser: '一步步回顧對局，看看還有什麼別的走法。', go: '開啟分析棋盤' }
		}
	},

	puzzle: {
		title: '每日謎題',
		description: '每天一道謎題，出自七個棋種之一。找出致勝的走法。',
		teaser: '一到三步就能獲勝。每天都有新題目，七個棋種都會出現。',
		solveToday: '挑戰今天的謎題',
		goal: (solver, moves, mate) => `${sideName[solver]}先走，${mate ? `${numbers[moves]}步殺棋。` : `${numbers[moves]}步獲勝。`}`,
		watch: (solver) => `看${sideName[other[solver]]}怎麼走。`,
		start: (solver) => `先點${sideName[solver]}的棋子，再點要去的格子。`,
		wrong: (moves, mate) => `不是這一步。${mate ? `找找看${numbers[moves]}步殺棋。` : `找找看${numbers[moves]}步獲勝的走法。`}`,
		right: '答對了，繼續。',
		next: (solver) => `${sideName[other[solver]]}回了一步。接下來呢？`,
		hinted: (piece, square) => (square ? `走 ${square} 的${piece}。` : `打入持駒${piece}。`),
		showing: '答案是這樣。',
		solved: (wrong, hinted, mate) => {
			const how = wrong ? `走錯 ${wrong} 次後解開了` : hinted ? '看了提示後解開了' : '一次就解開了';
			return `${mate ? '將死。' : '你贏了。'}${how}。明天再來挑戰新題目。`;
		},
		shown: (mate) => `${mate ? '將死。' : '你贏了。'}這就是答案。明天再來挑戰新題目。`,
		hint: '提示',
		answer: '看答案',
		again: '再試一次',
		source: '來自真實對局',
		selfPlay: '來自電腦自我對弈的一局棋',
		quiet: '這一題並非每步都是將軍。'
	},

	variantsPage: {
		title: '棋種',
		description: '在瀏覽器裡玩原子棋、有子必吃、西洋棋、恰圖蘭卡、象棋、韓國將棋和日本將棋，免費，不必註冊。',
		intro: '七個棋種都可以玩。一律由白方先走。',
		teaser: '把棋子送光來獲勝，或隔著河界開炮。七個棋種都可以玩。',
		see: '看看這些棋種'
	},

	rulesPage: {
		playComputer: '跟電腦對戰',
		playFriend: '跟朋友同螢幕對戰',
		groups: {
			board: '棋盤',
			pieces: '棋子',
			special: '特殊走法',
			limits: '兩條特殊規則',
			points: '虛手和點數',
			promotion: '升變',
			drops: '持駒',
			endings: '怎麼結束'
		}
	},

	rules,

	variants: {
		chess: '西洋棋',
		antichess: '有子必吃',
		atomic: '原子棋',
		chaturanga: '恰圖蘭卡',
		xiangqi: '象棋',
		janggi: '韓國將棋',
		shogi: '日本將棋'
	},

	// A capital letter is White's piece, where the two sides use different names.
	pieces: {
		chess: western,
		antichess: western,
		atomic: western,
		chaturanga: { p: '兵', n: '馬', b: '象', r: '車', q: '士', k: '王' },
		xiangqi: {
			p: '卒', a: '士', b: '象', c: '包', n: '馬', r: '車', k: '將',
			P: '兵', A: '仕', B: '相', C: '炮', N: '傌', R: '俥', K: '帥'
		},
		janggi: { p: '兵', a: '士', b: '象', c: '包', n: '馬', r: '車', k: '漢將', P: '卒', K: '楚將' },
		shogi: {
			p: '步兵', l: '香車', n: '桂馬', s: '銀將', g: '金將', b: '角行', r: '飛車', k: '玉將',
			'+p': '升變步兵', '+l': '升變香車', '+n': '升變桂馬', '+s': '升變銀將', '+b': '龍馬', '+r': '龍王'
		}
	},

	board: {
		style: { title: '棋子樣式', symbols: '圖案', traditional: '文字' },
		label: (variant) => `${variant}棋盤`,
		square: (square, side, piece, canMoveHere, note) =>
			[
				square,
				side ? sideName[side] + piece : '空格',
				...(note ? [{ from: '從這裡走開', to: '剛走到這裡', check: '被將軍' }[note]] : []),
				...(canMoveHere ? ['可以走到這裡'] : [])
			].join('，'),
		keys: (hands) =>
			'用方向鍵在棋盤上移動。按 Enter 鍵拿起或放下棋子。按 Esc 鍵取消。' + (hands ? '棋盤上方和下方的按鈕是持駒。' : ''),
		held: (piece, square, places) =>
			`拿起了${square ? ` ${square} 的${piece}` : `持駒${piece}`}。可以走到${places.length > 10 ? ` ${places.length} 個地方` : ` ${places.join('、')}`}。`,
		putDown: '放下了。',
		cannotGo: '不能走到那裡。放下了。',
		cannotMove: '這個棋子現在不能走。',
		noPiece: '這裡沒有棋子。',
		promote: '選擇棋子',
		promoteOr: { title: '要升變嗎？', yes: '升變', no: '不升變' },
		hand: (side) => `${sideName[side]}的持駒`,
		emptyHand: (side) => `${sideName[side]}沒有持駒。`,
		inHand: (piece, count) => `${piece}，可打入 ${count} 個`,
		handLabel: '持駒',
		cancel: '取消'
	},

	moves: {
		piece: (side, piece, square) => `${square} 的${sideName[side]}${piece}`,
		move: (side, piece, from, to) => `${sideName[side]}${piece}，${from} 到 ${to}。`,
		take: (side, piece, from, taken, to) => `${sideName[side]}${piece}從 ${from} 吃 ${to} 的${taken}。`,
		drop: (side, piece, to) => `${sideName[side]}在 ${to} 打入${piece}。`,
		castle: (side, to) => `${sideName[side]}王車易位，國王到 ${to}。`,
		pass: (side) => `${sideName[side]}虛手。`,
		becomes: (piece) => `變成${piece}。`,
		explode: (others) => (others.length ? `它們爆炸了，一起炸掉的還有${others.join('、')}。` : '它們爆炸了。'),
		takenBack: '已悔棋。',
		newGame: '新的一局。'
	},

	play: {
		loading: '正在擺棋盤。',
		failed: '棋盤沒有載入成功。請檢查網路，再試一次。',
		retry: '再試一次',
		undo: '悔棋',
		flip: '翻轉棋盤',
		newGame: '新的一局',
		confirmNewGame: '要開始新的一局嗎？這一局不會保留。',
		toMove: (side) => `輪到${sideName[side]}走。`,
		check: () => '將軍。',
		mustCapture: '一定要吃子。',
		pass: '虛手',
		passed: (side) => `${sideName[side]}虛手了。如果你也虛手，棋局就結束，由點數決定勝負。`,
		facing: '兩將相對。請避開，或者虛手，由點數決定勝負。',
		points: ({ white, black }) => `點數：白方 ${white}，黑方 ${black}。`,
		pointsDecide: '由點數決定勝負。',
		setup: '走棋之前：可以對調馬和象',
		swap: (side, end) => (side ? sideName[side] : '') + (end === 'left' ? '左邊' : '右邊'),
		wins: (side) => `${sideName[side]}獲勝。`,
		draw: '和棋。',
		yourMove: '輪到你走。',
		thinking: (side) => `${sideName[side]}正在思考。`,
		preparing: '正在準備電腦對手。',
		stuck: '電腦沒有回應。請檢查網路，再試一次。',
		playAs: (side) => `執${side === 'white' ? '白' : '黑'}`,
		experience: { ask: '第一次玩，還是以前玩過？', new: '第一次玩', played: '以前玩過' },
		level: '難度',
		levels: {
			mostlyRandom: '大多是隨便走的。從這裡開始。',
			manyRandom: '還是有很多隨便走的棋。',
			mixed: '好棋和隨便走的棋都有。',
			someRandom: '大多是好棋，偶爾隨便走。',
			shallow: '不會隨便走，但看得不遠。',
			full: '全力以赴，很難贏。'
		},
		youWin: '你贏了。',
		youLose: '你輸了。'
	},

	endReason: (reason, winner, turn, pawn, onPoints, times) => {
		switch (reason) {
			case 'checkmate':
				return '將死。';
			case 'king-exploded':
				return `${sideName[winner ? other[winner] : turn]}的國王被炸掉了。`;
			case 'no-pieces':
				return `${sideName[winner ?? turn]}的棋子送光了。`;
			case 'stalemate':
				return `${sideName[turn]}沒有棋可走。`;
			case 'insufficient-material':
				return '雙方剩下的棋子都不足以獲勝。';
			case 'move-limit':
				return pawn ? `太多步沒有吃子，也沒有走${pawn}。` : '太多步沒有吃子。';
			case 'repetition':
				if (winner && !onPoints) return `同樣的局面出現了${numbers[times]}次，是${sideName[other[winner]]}強迫重複。`;
				return `同樣的局面出現了${numbers[times]}次。`;
			case 'facing-kings':
				return '兩將相對。';
			case 'both-passed':
				return '雙方都虛手了。';
			case 'time':
				return `${sideName[winner ? other[winner] : turn]}超時了。`;
			case 'resigned':
				return `${sideName[winner ? other[winner] : turn]}認輸了。`;
			case 'too-long':
				return '對局達到了 500 手的上限。';
		}
	}
};

export default text;
