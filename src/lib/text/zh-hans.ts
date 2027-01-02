import type { Side } from '#lib/rules/index.ts';
import type { Text } from './en.ts';

// Simplified Chinese. The game terms come from docs/glossary.md.

const western = { p: '兵', n: '马', b: '象', r: '车', q: '后', k: '王' };
const sideName: Record<Side, string> = { white: '白方', black: '黑方' };
const other: Record<Side, Side> = { white: 'black', black: 'white' };
const numbers = ['零', '一', '两', '三', '四'];

const rules: Text['rules'] = {
	atomic: {
		how: '原子棋怎么玩',
		play: '下原子棋',
		summary: '每次吃子都会爆炸。图中白马吃掉 f7 的兵，把黑王一起炸飞了。',
		description: '七个小步骤，配图讲清原子棋的规则。',
		intro: '棋盘、棋子和走法都和国际象棋一样，但是一吃子就会爆炸。炸掉对方的王就赢。',
		video: '视频：1 分钟看懂原子棋',
		playIntro: '和电脑下。在对方的王旁边吃子，就能把它炸掉。',
		friendTitle: '双人原子棋',
		friendIntro: '两人同屏对战。每次吃子都会爆炸。',
		steps: {
			blast: {
				title: '爆炸',
				text: '吃子和被吃的棋子都会消失，周围一格内的棋子也一起消失。',
				picture: '白车吃 d5 的马。这两个棋子，以及旁边的马、象和车，全部消失。'
			},
			pawns: {
				title: '兵炸不掉',
				text: '爆炸不影响兵。兵只有在吃子或被吃时才会消失。',
				picture: '爆炸后的同一个棋盘。c5 和 e4 的兵还在。'
			},
			kingCapture: {
				title: '王不能吃子',
				text: '否则王会把自己炸掉。',
				picture: 'e3 的白王不能吃 f4 的马。'
			},
			win: {
				title: '炸掉王就赢',
				text: '不用直接吃到王，在它旁边吃子就行。',
				picture: '白马吃 f7 的兵。e8 的黑王被炸到，白方获胜。'
			},
			ownKing: {
				title: '小心自己的王',
				text: '不能走会炸掉自己王的吃子。',
				picture: 'a3 的白车不能吃 e3 的马，因为白王就在旁边的 e2。'
			},
			touching: {
				title: '两个王可以挨在一起',
				text: '两王相邻时，将军无效。因为炸掉一个王，另一个也会没命。',
				picture: '两个王在 e4 和 e5。a4 的黑车没有构成将军。'
			},
			checkmate: {
				title: '将杀也能赢',
				text: '王无路可逃，也没有爆炸能救它。',
				picture: 'd8 的白车将杀了 g8 的黑王，黑王被自己的兵挡住了。'
			}
		}
	},

	antichess: {
		how: '弃子棋怎么玩',
		play: '下弃子棋',
		summary: '把棋子送光就赢。能吃子就必须吃。图中白象必须吃掉那个兵。',
		description: '七个小步骤，配图讲清弃子棋的规则。',
		intro: '棋盘、棋子和走法都和国际象棋一样，但是目标反过来了：把自己的棋子全部送光就赢。',
		video: '视频：1 分钟看懂弃子棋',
		playIntro: '和电脑下。把棋子送光就赢。能吃子就必须吃。',
		friendTitle: '双人弃子棋',
		friendIntro: '两人同屏对战。把棋子送光就赢。能吃子就必须吃。',
		steps: {
			mustCapture: {
				title: '有子必吃',
				text: '只要能吃子，就必须吃。图中白方只有一步棋可走。',
				picture: 'f1 的白象必须吃 b5 的兵。'
			},
			choose: {
				title: '能吃好几个？',
				text: '那就由你选择吃哪一个。',
				picture: 'd4 的白车可以吃 d7 的马，也可以吃 g4 的象。'
			},
			offer: {
				title: '以送为攻',
				text: '把棋子送到嘴边，对方就必须吃。每次强制吃子，都能把对方引到你想要的地方。',
				picture: 'b5 的黑兵必须吃 a4 的白车。'
			},
			king: {
				title: '王只是普通棋子',
				text: '王可以被吃掉。没有将军，没有将杀，也没有王车易位。',
				picture: 'e7 的黑车必须吃 e3 的白王。棋局继续。'
			},
			promotion: {
				title: '走到底线',
				text: '兵会变成别的棋子，甚至可以变成王。',
				picture: 'b7 的白兵再走一步就到底线。'
			},
			win: {
				title: '送光就赢',
				text: '谁先没有棋子，谁就赢。',
				picture: 'e7 的黑车必须吃 e4 的兵，这是白方最后一个棋子。白方获胜。'
			},
			stuck: {
				title: '无棋可走也算赢',
				text: '轮到白方走，但是没有合法的走法，所以白方获胜。',
				picture: 'c4 的白兵被 c5 的黑兵挡住了。'
			}
		}
	},

	chess: {
		how: '国际象棋怎么玩',
		play: '下国际象棋',
		summary: '世界上最流行的棋。后能远程出击，残局考验耐心。将杀对方就赢。',
		description: '分步配图，讲清国际象棋的规则：棋子走法、王车易位、吃过路兵和将杀。',
		intro: '世界上最流行的棋。两军对垒，攻击对方的王，让它无路可逃。',
		video: '视频：2 分钟看懂国际象棋',
		playIntro: '和电脑下。困住对方的王就赢。',
		friendTitle: '双人国际象棋',
		friendIntro: '两人同屏对战。困住对方的王就赢。',
		steps: {
			setup: {
				title: '每方十六个棋子',
				text: '白方先走。困住对方的王就赢。后要放在和自己同色的格子上。',
				picture: '开局位置。底线从左到右是：车、马、象、后、王、象、马、车。前面是八个兵。'
			},
			rook: {
				title: '车',
				text: '横走或直走，格数不限。',
				picture: 'c3 的白车可以沿横线和直线走，也可以吃 g3 的马。'
			},
			bishop: {
				title: '象',
				text: '斜走，格数不限。所以它整盘棋都待在同一种颜色的格子上。',
				picture: 'd3 的白象可以沿两条斜线走。'
			},
			queen: {
				title: '后',
				text: '车和象的走法合在一起。最强的棋子。',
				picture: 'd4 的白后可以往八个方向走。'
			},
			knight: {
				title: '马',
				text: '先直走两格，再横走一格。只有马能跳过别的棋子。',
				picture: 'd4 的白马被围住了，但还是能跳到八个格子。'
			},
			king: {
				title: '王',
				text: '往任何方向走一格，但不能走到会被攻击的格子。',
				picture: 'e2 的白王可以走到五个格子。d7 的黑车守着 d 线上的三个格子。'
			},
			pawn: {
				title: '兵',
				text: '往前走一格，第一步可以走两格。不能后退。',
				picture: 'e2 的白兵可以走到 e3 或 e4。'
			},
			pawnCapture: {
				title: '兵要斜着吃',
				text: '吃斜前方一格的棋子。正前方的棋子不能吃。',
				picture: 'e4 的白兵可以吃 f5 的兵，但不能吃 e5 的马。'
			},
			promotion: {
				title: '走到底线',
				text: '兵必须变成后、车、象或马。几乎总是变成后。',
				picture: 'f7 的白兵再走一步就到底线。'
			},
			castling: {
				title: '王车易位',
				text: '王向车走两格，车跳到王的另一边。王和车都没走过，中间也没有棋子，才可以这样走。',
				picture: 'e1 的白王可以易位到 g1 或 c1。两个角上各有一个白车。'
			},
			noCastling: {
				title: '什么时候不能易位',
				text: '王正被将军时不能易位。王经过或到达的格子被攻击时，也不能。',
				picture: 'f7 的黑车攻击 f1，所以 e1 的白王不能从那里经过。'
			},
			enPassant: {
				title: '吃过路兵',
				text: '对方的兵走两格，停在你的兵旁边时，你可以当它只走了一格来吃掉它。但只能在紧接着的一步吃。',
				picture: '黑兵刚从 d7 走到 d5，停在 e5 的白兵旁边。白兵可以走到 d6 吃掉它。'
			},
			check: {
				title: '将军',
				text: '你的王正被攻击，必须马上解除：走开、挡住，或者吃掉攻击的棋子。',
				picture: 'e7 的黑车攻击 e1 的白王。王可以躲开，象可以挡在 e5，h7 的车也可以吃掉黑车。'
			},
			checkmate: {
				title: '将杀就赢',
				text: '王被攻击，而且无路可逃。',
				picture: 'd8 的白车将杀了 g8 的黑王，黑王被自己的兵挡住了。'
			},
			stalemate: {
				title: '逼和是和棋',
				text: '黑方没有被将军，但是没有合法的走法。双方打平。',
				picture: 'h8 的黑王没有被攻击，但是 g6 的白后守住了它周围所有的格子。'
			},
			draws: {
				title: '其他和棋',
				text: '同一局面出现三次。双方各走五十步，没有吃子也没有走兵。或者剩下的棋子不够将杀。',
				picture: '只剩白王、白象和黑王，谁也赢不了。'
			}
		}
	},

	chaturanga: {
		how: '恰图兰卡怎么玩',
		play: '下恰图兰卡',
		summary: '来自印度，是国际象棋的祖先。士斜走一格，象斜跳两格。',
		description: '分步配图，讲清恰图兰卡的规则。它是古印度的棋，也是国际象棋的祖先。',
		intro: '古印度的棋，国际象棋的祖先。象会跳，后的位置上站的是士。',
		video: '视频：90 秒看懂恰图兰卡',
		playIntro: '和电脑下古印度的棋。困住对方的王就赢。',
		friendTitle: '双人恰图兰卡',
		friendIntro: '两人同屏下古印度的棋。困住对方的王就赢。',
		steps: {
			setup: {
				title: '每方十六个棋子',
				text: '白方先走。困住对方的王就赢。棋盘上的叉号来自更古老的棋，对走棋没有影响。',
				picture: '开局位置。底线从左到右是：车、马、象、士、王、象、马、车。前面是八个兵。'
			},
			king: {
				title: '王',
				text: '往任何方向走一格。没有王车易位。',
				picture: 'e3 的白王可以走到周围全部八个格子。'
			},
			rook: {
				title: '车',
				text: '横走或直走，格数不限。远比其他棋子强。',
				picture: 'c3 的白车可以沿横线和直线走，也可以吃 g3 的马。'
			},
			horse: {
				title: '马',
				text: '先直走两格，再横走一格。它会跳，和国际象棋的马一样。',
				picture: 'd4 的白马被围住了，但还是能跳到八个格子。'
			},
			elephant: {
				title: '象',
				text: '斜走，正好两格。它会跳，所以挡不住。每个象整盘棋只能到八个格子。',
				picture: 'e3 的白象可以跳到 c1、c5、g1 和 g5，旁边的兵也挡不住它。'
			},
			minister: {
				title: '士',
				text: '斜走一格。它后来变成了今天的后。',
				picture: 'd3 的白士可以走到 c2、c4、e2 和 e4。'
			},
			soldier: {
				title: '兵',
				text: '往前走一格，第一步也不能走两格。吃子时吃斜前方一格。',
				picture: 'e3 的白兵可以走到 e4，也可以吃 f4 的兵。'
			},
			promotion: {
				title: '走到底线',
				text: '兵会变成士，没有别的选择。',
				picture: 'c7 的白兵再走一步就到底线。'
			},
			checkmate: {
				title: '将死就赢',
				text: '王被攻击，而且无路可逃。',
				picture: 'h8 的白车攻击 e8 的黑王，a7 的车守住了黑王前面的一排。'
			},
			stalemate: {
				title: '对方无棋可走也赢',
				text: '黑方没有被将军，但是没有合法的走法，所以黑方输。',
				picture: 'a8 的黑王没有被攻击，但是白王和白士守住了它周围所有的格子。'
			},
			loneKing: {
				title: '只剩王也能继续',
				text: '其他棋子全没了，棋局也不会结束。',
				picture: 'f7 的黑王没有别的棋子了，仍在对抗白方的王和车。'
			},
			draws: {
				title: '两种和棋',
				text: '同一局面出现三次。或者双方各走七十步，没有吃子也没有走兵。',
				picture: '双方各有一个王和一个车。'
			}
		}
	},

	xiangqi: {
		how: '象棋怎么玩',
		play: '下象棋',
		summary: '楚河汉界，两军对垒。炮要隔一个子才能吃，将帅不出九宫。',
		description: '分步配图，讲清象棋的规则。棋子可以用文字，也可以用图案，不认识棋子上的字也能下。',
		intro: '两军隔着楚河汉界对阵，炮隔子吃子。这里白方就是红方，棋子可以用文字，也可以换成图案。',
		video: '视频：2 分钟看懂象棋',
		playIntro: '和电脑下象棋。白方就是红方。困住对方的将就赢。',
		friendTitle: '双人象棋',
		friendIntro: '两人同屏下象棋。白方就是红方。困住对方的将帅就赢。',
		steps: {
			setup: {
				title: '每方十六个棋子',
				text: '棋子放在线的交叉点上，不放在格子里。白方就是红方，先走。困住对方的将帅就赢。',
				picture: '开局位置。底线从左到右是：车、马、相、仕、帅、仕、相、马、车。前面有两个炮和五个兵。'
			},
			palace: {
				title: '九宫和河界',
				text: '将帅和士不能离开九宫，也就是画着斜线的方框。中间的空隙是河界。',
				picture: '图中框出了两个九宫。每个九宫宽三个点，深三个点，在各方底线的正中。'
			},
			king: {
				title: '将、帅',
				text: '上下左右走一步。不能斜走，也不能出九宫。',
				picture: 'e2 的白帅可以走到 d2、e1、e3 和 f2。'
			},
			guard: {
				title: '士、仕',
				text: '在九宫里斜走一步。',
				picture: 'e2 的白仕在九宫正中，可以走到四个角。'
			},
			elephant: {
				title: '象、相',
				text: '走“田”字，也就是斜走两步。不能过河。',
				picture: 'e3 的白相可以走到 c1、c5、g1 和 g5。'
			},
			elephantBlocked: {
				title: '塞象眼',
				text: '“田”字中间有棋子，就不能往那边走。',
				picture: 'f4 的黑卒塞住了象眼，e3 的白相走不到 g5。'
			},
			horse: {
				title: '马',
				text: '走“日”字：先直走一步，再向外斜走一步。',
				picture: 'e4 的白马可以走到八个点。'
			},
			horseBlocked: {
				title: '蹩马腿',
				text: '它不像国际象棋的马那样会跳。第一步被挡住，那个方向就不能走。',
				picture: 'e5 的白兵蹩住了 e4 的白马，它走不到 d6 和 f6。其他六个点还能走。'
			},
			rook: {
				title: '车',
				text: '横走或直走，步数不限。最强的棋子。',
				picture: 'c4 的白车可以沿横线和直线走，也可以吃 h4 的马。'
			},
			cannon: {
				title: '炮',
				text: '不吃子时，走法和车一样。',
				picture: 'h3 的白炮可以沿横线和直线走。'
			},
			cannonCapture: {
				title: '炮隔子才能吃',
				text: '中间必须正好隔一个棋子，哪一方的都行。但要看清楚：图中的炮吃了马，马上会被车吃掉。',
				picture: 'h3 的白炮隔着 h8 的黑炮，吃 h10 的马。旁边 i10 有一个黑车。'
			},
			soldier: {
				title: '兵、卒',
				text: '每次往前走一步。怎么走就怎么吃。',
				picture: 'e4 的白兵还没过河，只能走到 e5。'
			},
			soldierCrossed: {
				title: '过河以后',
				text: '还可以横走一步。永远不能后退，走到底线也不会变成别的棋子。',
				picture: 'e6 的白兵已经过河，可以走到 d6、e7 或 f6。'
			},
			facingKings: {
				title: '将帅不能对面',
				text: '将和帅在同一条直线上时，中间不能没有棋子。所以图中的马动不了，一走就对面了。',
				picture: 'e5 的白马挡在 e1 的帅和 e10 的将之间。它的八个走法都打了叉。'
			},
			endlessChecks: {
				title: '不能长将、长捉',
				text: '一直重复将军，或者一直追着同一个棋子捉，就算输。',
				picture: 'i10 的白车将 e10 的黑将。黑将只能走到 e9，白车又可以接着将军。'
			},
			checkmate: {
				title: '将死就赢',
				text: '将帅被攻击，而且无路可逃。',
				picture: 'i10 的白车攻击 e10 的黑将，a9 的车守住了黑将前面的一排。'
			},
			stalemate: {
				title: '困毙也赢',
				text: '黑方没有被将军，但是没有合法的走法，所以黑方输。',
				picture: 'd10 的黑将没有被攻击。但是白兵守着 d9，走到 e10 又会和白帅对面。'
			},
			draws: {
				title: '和棋',
				text: '没有一方强行重复，而同一局面出现三次。双方各走五十步，没有吃子。或者剩下的棋子不够取胜。',
				picture: '双方各有一个将帅和一个车。'
			}
		}
	},

	janggi: {
		how: '韩国将棋怎么玩',
		play: '下韩国将棋',
		summary: '韩国的象棋。没有河界，包走棋也要隔子。可以虚手，还可以靠点数取胜。',
		description: '分步配图，讲清韩国将棋的规则。棋子用图案表示，不用认字也能下。',
		intro: '韩国将棋看起来像象棋，但是没有河界，包走棋也要隔子，还可以跳过一步。白方是楚，黑方是汉。',
		video: '视频：2 分钟看懂韩国将棋',
		playIntro: '和电脑下韩国将棋。困住对方的将，或者靠点数取胜。',
		friendTitle: '双人韩国将棋',
		friendIntro: '两人同屏下韩国将棋。困住对方的将，或者靠点数取胜。',
		steps: {
			setup: {
				title: '每方十六个棋子',
				text: '棋子放在线的交叉点上。白方是楚，先走。困住对方的将就赢。',
				picture: '开局位置。底线从左到右是：车、马、象、士、空位、士、象、马、车。将在空位前面，再往前是两个包和五个卒。'
			},
			palace: {
				title: '九宫',
				text: '将从九宫正中出发。将和士都不能离开这个画着斜线的方框。',
				picture: '图中框出了两个九宫。每个九宫宽三个点，深三个点，将在正中，两个士在后面。'
			},
			chooseSetup: {
				title: '选择摆法',
				text: '走第一步之前，左右两边的马和象都可以对调。',
				picture: '开局位置，但是白方对调了左边的马和象。现在象在 b1，马在 c1。'
			},
			king: {
				title: '将',
				text: '在九宫里沿着线走一步，斜线也可以。',
				picture: 'e2 的白将在九宫正中，可以走到周围全部八个点。'
			},
			guard: {
				title: '士',
				text: '走法和将一样。斜线只连着四个角和中心。',
				picture: 'd3 的白士在九宫的一个角上，可以走到 d2、e2 和 e3。'
			},
			rook: {
				title: '车',
				text: '横走或直走，步数不限。最强的棋子。',
				picture: 'c4 的白车可以沿横线和直线走，也可以吃 h4 的马。'
			},
			rookPalace: {
				title: '九宫里的斜线',
				text: '在九宫里，车和包也可以沿斜线走。',
				picture: 'd8 的白车在黑方九宫的一个角上，可以穿过中心，吃 f10 的士。'
			},
			horse: {
				title: '马',
				text: '先直走一步，再向外斜走一步。',
				picture: 'e4 的白马可以走到八个点。'
			},
			horseBlocked: {
				title: '蹩马腿',
				text: '它不像国际象棋的马那样会跳。第一步被挡住，那个方向就不能走。',
				picture: 'e5 的白卒蹩住了 e4 的白马，它走不到 d6 和 f6。其他六个点还能走。'
			},
			elephant: {
				title: '象',
				text: '先直走一步，再向外斜走两步。没有河界，所以哪里都能去。',
				picture: 'e4 的白象可以走到八个点，每个点都隔着三排或三列。'
			},
			elephantBlocked: {
				title: '象也会被挡住',
				text: '经过的路上有任何棋子，就不能走。',
				picture: 'f6 的黑兵挡住了 e4 的白象，它走不到 g7。其他七个点还能走。'
			},
			cannon: {
				title: '包',
				text: '必须正好隔一个棋子。不只是吃子，走棋也一样。',
				picture: 'c1 的白包跳过 c4 的卒，可以落在 c5、c6 或 c7，也可以吃 c8 的马。'
			},
			cannonLimits: {
				title: '包不能碰包',
				text: '包不能跳过另一个包，也不能吃包。',
				picture: 'g2 的白包不能跳过 g5 的黑包去吃 g8 的兵。它可以跳过 e2 的卒，但是不能吃 b2 的包。'
			},
			soldier: {
				title: '卒、兵',
				text: '一开始就可以往前走一步，或者横走一步。不能后退。',
				picture: 'e4 的白卒可以走到 d4、e5 或 f4。'
			},
			soldierPalace: {
				title: '卒进九宫',
				text: '在对方的九宫里，卒也可以沿斜线往前走。',
				picture: 'd8 的白卒在黑方九宫的一个角上，可以走到 c8、d9、e8 或 e9。'
			},
			pass: {
				title: '可以虚手',
				text: '没有被将军时，你可以跳过这一步，这叫“虚手”。双方接连虚手，棋局就结束，由点数决定胜负。',
				picture: '白方有将和一个卒，黑方有将和一个车。白将没有被将军，所以白方可以虚手。'
			},
			facingKings: {
				title: '两将对面',
				text: '这叫“逼将”。下一方必须避开，或者虚手。一虚手棋局就结束，由点数决定胜负。',
				picture: '两个将在 e2 和 e9，中间没有棋子。黑将可以走到 d9、d10、f8、f9 或 f10。'
			},
			points: {
				title: '计算点数',
				text: '把各方剩下的棋子加起来。后走的一方多得 1.5 分，所以不会打平。',
				picture: '车 13 分，包 7 分，马 5 分，象 3 分，士 3 分，卒 2 分。'
			},
			checkmate: {
				title: '将死就赢',
				text: '将被攻击，而且无路可逃。这里没有困毙，因为无棋可走时可以虚手。',
				picture: 'i10 的白车攻击 e10 的黑将，a9 的车守住了黑将前面的一排。'
			},
			noDraws: {
				title: '没有和棋',
				text: '同一局面出现三次，双方各走五十步没有吃子，或者剩下的棋子不够取胜，也都由点数决定胜负。',
				picture: '双方各有一个将和一个车。点数相同，所以多出的 1.5 分让黑方获胜。'
			},
			endlessChecks: {
				title: '不能长将',
				text: '一直重复将军就算输，不管点数是多少。',
				picture: 'i10 的白车将 e10 的黑将。黑将只能走到 e9，白车又可以接着将军。'
			}
		}
	},

	shogi: {
		how: '日本将棋怎么玩',
		play: '下日本将棋',
		summary: '日本的象棋。吃掉的棋子归你所有，还可以再放回棋盘上。',
		description: '分步配图，讲清日本将棋的规则。棋子用图案表示，不用认日文也能下。',
		intro: '日本将棋最特别的地方：吃掉的棋子会加入你这一方，还可以再放回棋盘上。白方就是先手。',
		video: '视频：2 分钟看懂日本将棋',
		playIntro: '和电脑下日本将棋。困住对方的玉将就赢。',
		friendTitle: '双人日本将棋',
		friendIntro: '两人同屏下日本将棋。困住对方的玉将就赢。',
		steps: {
			setup: {
				title: '每方二十个棋子',
				text: '白方就是先手，先走。困住对方的玉将就赢。',
				picture: '开局位置。底线是：香车、桂马、银将、金将、玉将、金将、银将、桂马、香车。前面是角行和飞车，再前面是九个步兵。'
			},
			direction: {
				title: '看尖头的方向',
				text: '棋子的尖头指向对方。真正的棋具上，双方棋子颜色相同，要靠尖头分清是谁的。',
				picture: '白方的棋子尖头朝上，黑方的尖头朝下。'
			},
			king: {
				title: '玉将',
				text: '往任何方向走一格。',
				picture: 'e3 的白方玉将可以走到周围全部八个格子。'
			},
			rook: {
				title: '飞车',
				text: '横走或直走，格数不限。每方只有一个。',
				picture: 'c4 的白方飞车可以沿横线和直线走，也可以吃 g4 的银将。'
			},
			bishop: {
				title: '角行',
				text: '斜走，格数不限。每方只有一个。',
				picture: 'e4 的白方角行可以沿两条斜线走。'
			},
			gold: {
				title: '金将',
				text: '往任何方向走一格，但不能斜着后退。',
				picture: 'e4 的白方金将可以走到 d5、e5、f5、d4、f4 或 e3。'
			},
			silver: {
				title: '银将',
				text: '斜走一格，或者往正前方走一格。',
				picture: 'e4 的白方银将可以走到 d5、e5、f5、d3 或 f3。'
			},
			knight: {
				title: '桂马',
				text: '往前两格，再横走一格。它会跳，但不能后退。',
				picture: 'e3 的白方桂马跳过前面的步兵，走到 d5 或 f5。'
			},
			lance: {
				title: '香车',
				text: '只能往正前方走，格数不限。',
				picture: 'e2 的白方香车可以走到同一列前方的任何格子。'
			},
			pawn: {
				title: '步兵',
				text: '往前走一格。吃子也是吃正前方。',
				picture: 'e4 的白方步兵可以吃 e5 的黑方步兵。'
			},
			zone: {
				title: '敌阵',
				text: '最远的三排叫“敌阵”。棋子走进、走出敌阵，或者在里面走动时，都可以升变。',
				picture: '图中框出了最远的三排。e6 的白方银将可以走到 d7、e7 或 f7 并升变。'
			},
			forced: {
				title: '有时必须升变',
				text: '如果棋子以后再也走不动，就必须升变。',
				picture: 'e8 的白方步兵走到最后一排的 e9，所以必须升变。'
			},
			becomesGold: {
				title: '四种棋子变得像金将',
				text: '银将、桂马、香车和步兵升变后，走法和金将一样。棋子上的横条表示已经升变。',
				picture: 'e5 的白方升变银将可以走到 d6、e6、f6、d5、f5 或 e4。'
			},
			dragon: {
				title: '龙王',
				text: '飞车升变后，还可以斜走一格。',
				picture: 'e5 的白方龙王可以沿横线和直线走，也可以斜走一格。'
			},
			dragonHorse: {
				title: '龙马',
				text: '角行升变后，还可以横走或直走一格。',
				picture: 'e5 的白方龙马可以沿两条斜线走，也可以上下左右走一格。'
			},
			capture: {
				title: '吃掉就归你',
				text: '吃掉的棋子由你使用，叫“持驹”。它会变回升变前的样子。',
				picture: 'g3 的白方飞车吃 g6 的银将。白方已经有一个步兵作为持驹。'
			},
			drop: {
				title: '打入',
				text: '轮到你时，可以不走棋，而是把持驹放到几乎任何空格上。这叫“打入”。',
				picture: '白方的持驹有步兵和银将，可以把银将打入 d7。'
			},
			twoPawns: {
				title: '二步',
				text: '同一列里已经有自己的步兵，就不能再打入步兵。升变过的步兵不算。',
				picture: '白方在 c3 有一个步兵，所以不能在这一列再打入步兵。'
			},
			stuck: {
				title: '不能打入死路',
				text: '不能把棋子打入以后走不动的地方。所以步兵和香车不能打入最后一排，桂马不能打入最后两排。',
				picture: '白方的持驹有桂马、香车和步兵，都不能打入最后一排。'
			},
			pawnMate: {
				title: '打步诘',
				text: '打入步兵可以将军，但不能直接将死对方。其他棋子可以。',
				picture: '在 e8 打入步兵就会将死对方，所以白方不能这样走。'
			},
			checkmate: {
				title: '将死就赢',
				text: '玉将被攻击，而且无路可逃。打入棋子也可以将死对方。',
				picture: 'e8 的白方金将有 e7 的步兵保护，攻击着 e9 的黑方玉将。'
			},
			noMoves: {
				title: '无棋可走就输',
				text: '这很少见。但是如果你既不能走棋，也不能打入，就算输。',
				picture: 'a9 的黑方玉将没有被将军，但是 b7 和 c8 的白方金将守住了它周围所有的格子。'
			},
			repetition: {
				title: '千日手',
				text: '同一局面出现四次就是和棋。但如果有一方一直在将军，那一方就输。',
				picture: 'i9 的白方飞车将 e9 的黑方玉将。玉将可以躲开，飞车又可以接着将军。'
			}
		}
	}
};

const text: Text = {
	siteName: 'Mixed Chess Arts',

	nav: { skip: '跳到主要内容', label: '主菜单', variants: '棋种', puzzle: '谜题', survival: '生存模式', friend: '挑战朋友', analysis: '分析棋盘', discord: 'Discord', menu: '菜单' },

	footer: {
		title: '加入 Discord',
		text: '在这里问规则，找人下棋。',
		join: '打开 Discord',
		source: '源代码',
		qrAlt: '打开 Discord 的二维码',
		qrCaption: '用手机扫码',
		languages: '语言',
		unreviewed: '这份翻译是新的。',
		tellUs: '发现问题请告诉我们。'
	},

	share: {
		home: '在浏览器里学下七种棋。免费，不用注册。',
		variantsTitle: '七大棋种',
		variants: '原子棋、弃子棋、国际象棋、恰图兰卡、象棋、韩国将棋和日本将棋。',
		puzzle: '每天一题，出自七个棋种之一。找出制胜的走法。'
	},

	legal: {
		privacy: { title: '隐私政策', description: 'Mixed Chess Arts 在你的设备上保存什么、从不收集什么，以及用到了哪些其他服务。' },
		terms: { title: '使用条款', description: '使用 Mixed Chess Arts 网站的条款。' },
		englishOnly: '本页正文只有英文版。'
	},

	licences: {
		title: '许可证',
		description: 'Mixed Chess Arts 使用的自由软件、谜题和字体，以及它们的许可证。',
		ours: '本站的代码是自由软件。你可以按照 GNU Affero 通用公共许可证第 3 版使用、修改和分享。',
		name: 'Mixed Chess Arts 的名称和标志不在许可范围内。如果你制作自己的版本，请换一个名称和标志。',
		read: '阅读许可证',
		others: '本站用到的作品',
		under: (licence) => `许可证：${licence}`,
		uses: {
			rules: '判断每个棋种的规则。',
			board: '显示棋盘，移动棋子。',
			engine: '和你下棋的电脑。',
			puzzles: '部分每日谜题所用的真实对局。',
			font: '本站的西文字体。',
			characters: '传统棋子上的文字。',
			pages: '搭建网页。'
		}
	},

	notFound: { title: '找不到这个页面', text: '这个网址没有内容。' },
	broken: { title: '出错了', text: '页面没有加载成功，请再试一次。' },

	home: {
		description: '在浏览器里下原子棋，免费，不用注册。每次吃子都会爆炸。',
		headline: ['七大棋种，', '两人对决。'],
		hint: '这是原子棋，你是白方。在黑王旁边吃子，把它炸掉。',
		mateHint: (name, moves) => `这是${name}，你是白方。${numbers[moves]}步杀。`,
		wrong: '不是这一步，再试试。',
		shown: '这就是答案。',
		pitch: '这种棋你会。现在试试没下过的。',
		full: '下一整局',
		about: '选出你最拿手的棋种，再闯过对手的。Mixed Chess Arts 让不同棋类的高手在同一场比赛里较量。',
		discord: '加入 Discord',
		features: {
			survival: { teaser: '接连对战电脑，看看你能坚持多久。', go: '开始挑战' },
			friend: { teaser: '发个链接，和朋友各用自己的设备对战。', go: '生成链接' },
			analysis: { teaser: '一步步回看对局，看看还有什么别的走法。', go: '打开分析棋盘' }
		}
	},

	puzzle: {
		title: '每日谜题',
		description: '每天一道谜题，出自七个棋种之一。找出制胜的走法。',
		teaser: '一到三步就能取胜。每天一道新题，七个棋种都会出现。',
		solveToday: '挑战今天的谜题',
		goal: (solver, moves, mate) => `${sideName[solver]}先走，${mate ? `${numbers[moves]}步杀。` : `${numbers[moves]}步取胜。`}`,
		watch: (solver) => `看${sideName[other[solver]]}怎么走。`,
		start: (solver) => `先点${sideName[solver]}的棋子，再点要去的格子。`,
		wrong: (moves, mate) => `不是这一步。${mate ? `找找${numbers[moves]}步杀。` : `找找${numbers[moves]}步取胜的走法。`}`,
		right: '对了，继续。',
		next: (solver) => `${sideName[other[solver]]}应了一步。接下来呢？`,
		hinted: (piece, square) => (square ? `走 ${square} 的${piece}。` : `打入持驹${piece}。`),
		showing: '答案是这样的。',
		solved: (wrong, hinted, mate) => {
			const how = wrong ? `走错 ${wrong} 次后解开了` : hinted ? '看了提示，解开了' : '一次就解开了';
			return `${mate === 'xiangqi' ? '将死。' : mate ? '将杀。' : '你赢了。'}${how}。明天再来看新题。`;
		},
		shown: (mate) => `${mate === 'xiangqi' ? '将死。' : mate ? '将杀。' : '你赢了。'}这就是答案。明天再来看新题。`,
		hint: '提示',
		answer: '看答案',
		again: '再试一次',
		source: '来自真实对局',
		selfPlay: '来自电脑自我对弈的一局棋',
		quiet: '这道题并非每步都是将军。'
	},

	variantsPage: {
		title: '棋种',
		description: '在浏览器里下原子棋、弃子棋、国际象棋、恰图兰卡、象棋、韩国将棋和日本将棋，免费，不用注册。',
		intro: '七个棋种都可以下。总是白方先走。',
		teaser: '把棋子送光来取胜，或者隔着河界开炮。七个棋种都可以下。',
		see: '看看这些棋种'
	},

	rulesPage: {
		playComputer: '和电脑下',
		playFriend: '和朋友同屏下',
		groups: {
			board: '棋盘',
			pieces: '棋子',
			special: '特殊走法',
			limits: '两条特殊规则',
			points: '虚手和点数',
			promotion: '升变',
			drops: '持驹',
			endings: '怎样结束'
		}
	},

	rules,

	variants: {
		chess: '国际象棋',
		antichess: '弃子棋',
		atomic: '原子棋',
		chaturanga: '恰图兰卡',
		xiangqi: '象棋',
		janggi: '韩国将棋',
		shogi: '日本将棋'
	},

	// A capital letter is White's piece, where the two sides use different names.
	pieces: {
		chess: western,
		antichess: western,
		atomic: western,
		chaturanga: { p: '兵', n: '马', b: '象', r: '车', q: '士', k: '王' },
		xiangqi: { p: '卒', a: '士', b: '象', c: '炮', n: '马', r: '车', k: '将', P: '兵', A: '仕', B: '相', K: '帅' },
		janggi: { p: '兵', a: '士', b: '象', c: '包', n: '马', r: '车', k: '汉将', P: '卒', K: '楚将' },
		shogi: {
			p: '步兵', l: '香车', n: '桂马', s: '银将', g: '金将', b: '角行', r: '飞车', k: '玉将',
			'+p': '升变步兵', '+l': '升变香车', '+n': '升变桂马', '+s': '升变银将', '+b': '龙马', '+r': '龙王'
		}
	},

	board: {
		style: { title: '棋子样式', symbols: '图案', traditional: '文字' },
		label: (variant) => `${variant}棋盘`,
		square: (square, side, piece, canMoveHere, note) =>
			[
				square,
				side ? sideName[side] + piece : '空',
				...(note ? [{ from: '从这里走开', to: '刚走到这里', check: '被将军' }[note]] : []),
				...(canMoveHere ? ['可以走到这里'] : [])
			].join('，'),
		keys: (hands) =>
			'用方向键在棋盘上移动。按回车键拿起或放下棋子。按 Esc 键取消。' + (hands ? '棋盘上方和下方的按钮是持驹。' : ''),
		held: (piece, square, places) =>
			`拿起了${square ? ` ${square} 的${piece}` : `持驹${piece}`}。可以走到${places.length > 10 ? ` ${places.length} 个地方` : ` ${places.join('、')}`}。`,
		putDown: '放下了。',
		cannotGo: '不能走到那里。放下了。',
		cannotMove: '这个棋子现在不能走。',
		noPiece: '这里没有棋子。',
		promote: '选择棋子',
		promoteOr: { title: '要升变吗？', yes: '升变', no: '不升变' },
		hand: (side) => `${sideName[side]}的持驹`,
		emptyHand: (side) => `${sideName[side]}没有持驹。`,
		inHand: (piece, count) => `${piece}，可打入 ${count} 个`,
		handLabel: '持驹',
		cancel: '取消'
	},

	moves: {
		piece: (side, piece, square) => `${square} 的${sideName[side]}${piece}`,
		move: (side, piece, from, to) => `${sideName[side]}${piece}，${from} 到 ${to}。`,
		take: (side, piece, from, taken, to) => `${sideName[side]}${piece}从 ${from} 吃 ${to} 的${taken}。`,
		drop: (side, piece, to) => `${sideName[side]}在 ${to} 打入${piece}。`,
		castle: (side, to) => `${sideName[side]}王车易位，王到 ${to}。`,
		pass: (side) => `${sideName[side]}虚手。`,
		becomes: (piece) => `变成${piece}。`,
		explode: (others) => (others.length ? `它们爆炸了，一起炸掉的还有${others.join('、')}。` : '它们爆炸了。'),
		takenBack: '已悔棋。',
		newGame: '新的一局。'
	},

	play: {
		loading: '正在摆棋盘。',
		failed: '棋盘没有加载成功。请检查网络，再试一次。',
		retry: '再试一次',
		undo: '悔棋',
		flip: '翻转棋盘',
		newGame: '新的一局',
		confirmNewGame: '要开始新的一局吗？这一局不会保留。',
		toMove: (side) => `轮到${sideName[side]}走。`,
		check: () => '将军。',
		mustCapture: '必须吃子。',
		pass: '虚手',
		passed: (side) => `${sideName[side]}虚手了。如果你也虚手，棋局就结束，由点数决定胜负。`,
		facing: '两将对面。请避开，或者虚手，由点数决定胜负。',
		points: ({ white, black }) => `点数：白方 ${white}，黑方 ${black}。`,
		pointsDecide: '由点数决定胜负。',
		setup: '走棋之前：可以对调马和象',
		swap: (side, end) => (side ? sideName[side] : '') + (end === 'left' ? '左边' : '右边'),
		wins: (side) => `${sideName[side]}获胜。`,
		draw: '和棋。',
		yourMove: '轮到你走。',
		thinking: (side) => `${sideName[side]}正在思考。`,
		preparing: '正在准备电脑对手。',
		stuck: '电脑没有应棋。请检查网络，再试一次。',
		playAs: (side) => `执${side === 'white' ? '白' : '黑'}`,
		experience: { ask: '第一次下，还是以前下过？', new: '第一次下', played: '以前下过' },
		level: '级别',
		levels: {
			mostlyRandom: '大多是随便走的。从这里开始。',
			manyRandom: '还是有很多随便走的棋。',
			mixed: '好棋和随便走的棋混在一起。',
			someRandom: '大多是好棋，偶尔随便走。',
			shallow: '不会随便走，但是看得不远。',
			full: '全力以赴，很难赢。'
		},
		youWin: '你赢了。',
		youLose: '你输了。'
	},

	endReason: (reason, winner, turn, pawn, onPoints, times) => {
		switch (reason) {
			case 'checkmate':
				return '将死。';
			case 'king-exploded':
				return `${sideName[winner ? other[winner] : turn]}的王被炸掉了。`;
			case 'no-pieces':
				return `${sideName[winner ?? turn]}的棋子送光了。`;
			case 'stalemate':
				return `${sideName[turn]}无棋可走。`;
			case 'insufficient-material':
				return '双方剩下的棋子都不够取胜。';
			case 'move-limit':
				return pawn ? `太多步没有吃子，也没有走${pawn}。` : '太多步没有吃子。';
			case 'repetition':
				if (winner && !onPoints) return `同一局面出现了${numbers[times]}次，是${sideName[other[winner]]}强行重复。`;
				return `同一局面出现了${numbers[times]}次。`;
			case 'facing-kings':
				return '两将对面。';
			case 'both-passed':
				return '双方都虚手了。';
			case 'time':
				return `${sideName[winner ? other[winner] : turn]}超时了。`;
			case 'resigned':
				return `${sideName[winner ? other[winner] : turn]}认输了。`;
			case 'too-long':
				return '对局达到了 500 手的上限。';
		}
	}
};

export default text;
