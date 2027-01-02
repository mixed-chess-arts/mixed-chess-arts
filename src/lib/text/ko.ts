import type { Side, VariantId } from '#lib/rules/index.ts';
import type { Text } from './en.ts';

// Korean. The game terms come from docs/glossary.md.

const western = { p: '폰', n: '나이트', b: '비숍', r: '룩', q: '퀸', k: '킹' };
const sideName: Record<Side, string> = { white: '백', black: '흑' };
const other: Record<Side, Side> = { white: 'black', black: 'white' };

/** Adds the particle that fits the word's last sound: `josa('폰', '을', '를')` gives 폰을, and 나이트 gives 나이트를. */
const josa = (word: string, afterConsonant: string, afterVowel: string) =>
	word + ((word.charCodeAt(word.length - 1) - 0xac00) % 28 ? afterConsonant : afterVowel);

/** Janggi players say 장군 and 외통. Chess has its own words, and they suit the other variants. */
const check = (variant: VariantId) => (variant === 'janggi' ? '장군' : '체크');
const checkmate = (variant: VariantId) => (variant === 'janggi' ? '외통' : '체크메이트');

const rules: Text['rules'] = {
	atomic: {
		how: '아토믹 체스 규칙',
		play: '아토믹 체스 두기',
		summary: '기물을 잡을 때마다 폭발합니다. 그림에서는 백 나이트가 f7을 잡았고, 폭발로 흑 킹도 사라졌습니다.',
		description: '아토믹 체스 규칙을 그림과 함께 짧은 일곱 단계로 알려 드립니다.',
		intro: '판도 기물도 움직임도 체스와 같습니다. 하지만 기물을 잡으면 폭발합니다. 상대 킹을 폭발시키면 이깁니다.',
		video: '영상: 1분 만에 보는 아토믹 체스 규칙',
		playIntro: '컴퓨터와 대결합니다. 상대 킹 옆에서 기물을 잡아 폭발시키세요.',
		friendTitle: '둘이서 아토믹 체스',
		friendIntro: '한 화면에서 둘이 둡니다. 기물을 잡을 때마다 폭발합니다.',
		steps: {
			blast: {
				title: '폭발',
				text: '잡은 기물과 잡힌 기물이 모두 사라집니다. 주변 한 칸 안의 기물도 함께 사라집니다.',
				picture: '백 룩이 d5의 나이트를 잡습니다. 두 기물과 옆에 있던 나이트, 비숍, 룩이 모두 사라집니다.'
			},
			pawns: {
				title: '폰은 살아남습니다',
				text: '폭발은 폰에 영향을 주지 않습니다. 폰은 잡거나 잡힐 때만 사라집니다.',
				picture: '폭발이 끝난 같은 판입니다. c5와 e4의 폰은 그대로 있습니다.'
			},
			kingCapture: {
				title: '킹은 잡을 수 없습니다',
				text: '잡으면 킹도 함께 폭발하기 때문입니다.',
				picture: 'e3의 백 킹은 f4의 나이트를 잡을 수 없습니다.'
			},
			win: {
				title: '폭발시키면 승리',
				text: '킹을 직접 잡을 필요는 없습니다. 바로 옆에서 기물을 잡으면 됩니다.',
				picture: '백 나이트가 f7의 폰을 잡습니다. e8의 흑 킹이 폭발에 휘말려 백이 이깁니다.'
			},
			ownKing: {
				title: '내 킹을 조심하세요',
				text: '내 킹이 폭발하게 되는 잡기는 할 수 없습니다.',
				picture: 'a3의 백 룩은 e3의 나이트를 잡을 수 없습니다. 백 킹이 바로 옆 e2에 있기 때문입니다.'
			},
			touching: {
				title: '킹끼리 붙을 수 있습니다',
				text: '두 킹이 붙어 있으면 체크가 통하지 않습니다. 한 킹을 폭발시키면 다른 킹도 사라지기 때문입니다.',
				picture: '두 킹이 e4와 e5에 있습니다. a4의 흑 룩은 체크가 아닙니다.'
			},
			checkmate: {
				title: '체크메이트로도 승리',
				text: '도망갈 곳이 없고, 폭발로 구할 수도 없는 상태입니다.',
				picture: 'd8의 백 룩이 g8의 흑 킹을 체크메이트했습니다. 흑 킹은 자기 폰에 막혀 있습니다.'
			}
		}
	},

	antichess: {
		how: '안티체스 규칙',
		play: '안티체스 두기',
		summary: '기물을 모두 잃으면 이깁니다. 잡을 수 있으면 꼭 잡아야 합니다. 그림에서는 백 비숍이 폰을 잡아야 합니다.',
		description: '안티체스 규칙을 그림과 함께 짧은 일곱 단계로 알려 드립니다.',
		intro: '판도 기물도 움직임도 체스와 같습니다. 하지만 목표는 지는 것입니다. 내 기물을 모두 없애면 이깁니다.',
		video: '영상: 1분 만에 보는 안티체스 규칙',
		playIntro: '컴퓨터와 대결합니다. 기물을 모두 잃으면 이깁니다. 잡을 수 있으면 꼭 잡아야 합니다.',
		friendTitle: '둘이서 안티체스',
		friendIntro: '한 화면에서 둘이 둡니다. 기물을 모두 잃으면 이깁니다. 잡을 수 있으면 꼭 잡아야 합니다.',
		steps: {
			mustCapture: {
				title: '꼭 잡아야 합니다',
				text: '기물을 잡을 수 있으면 반드시 잡아야 합니다. 그림에서 백이 둘 수 있는 수는 하나뿐입니다.',
				picture: 'f1의 백 비숍은 b5의 폰을 잡아야 합니다.'
			},
			choose: {
				title: '잡을 기물이 여럿이라면?',
				text: '어느 것을 잡을지 직접 고릅니다.',
				picture: 'd4의 백 룩은 d7의 나이트나 g4의 비숍을 잡을 수 있습니다.'
			},
			offer: {
				title: '내주면서 공격하기',
				text: '기물을 내주면 상대는 잡아야만 합니다. 그때마다 상대를 원하는 곳으로 끌어낼 수 있습니다.',
				picture: 'b5의 흑 폰은 a4의 백 룩을 잡아야 합니다.'
			},
			king: {
				title: '킹도 보통 기물입니다',
				text: '킹도 잡힐 수 있습니다. 체크도, 체크메이트도, 캐슬링도 없습니다.',
				picture: 'e7의 흑 룩은 e3의 백 킹을 잡아야 합니다. 그래도 게임은 계속됩니다.'
			},
			promotion: {
				title: '맨 끝 줄에 닿으면',
				text: '폰이 다른 기물로 바뀝니다. 킹이 될 수도 있습니다.',
				picture: 'b7의 백 폰은 한 칸만 더 가면 맨 끝 줄입니다.'
			},
			win: {
				title: '모두 잃으면 승리',
				text: '먼저 기물이 없어진 쪽이 이깁니다.',
				picture: 'e7의 흑 룩은 백의 마지막 기물인 e4의 폰을 잡아야 합니다. 백이 이깁니다.'
			},
			stuck: {
				title: '둘 수가 없어도 승리',
				text: '백의 차례인데 둘 수 있는 수가 없습니다. 그래서 백이 이깁니다.',
				picture: 'c4의 백 폰이 c5의 흑 폰에 막혀 있습니다.'
			}
		}
	},

	chess: {
		how: '체스 규칙',
		play: '체스 두기',
		summary: '세계에서 가장 널리 알려진 게임입니다. 멀리 움직이는 퀸과 끈기가 필요한 종반. 체크메이트로 이깁니다.',
		description: '체스 규칙을 그림과 함께 짧게 알려 드립니다. 기물의 움직임, 캐슬링, 앙파상, 체크메이트.',
		intro: '세계에서 가장 널리 알려진 게임입니다. 두 군대가 한 판에서 싸웁니다. 상대 킹을 공격해 도망갈 곳을 없애세요.',
		video: '영상: 2분 만에 보는 체스 규칙',
		playIntro: '컴퓨터와 대결합니다. 상대 킹을 꼼짝 못 하게 하면 이깁니다.',
		friendTitle: '둘이서 체스',
		friendIntro: '한 화면에서 둘이 둡니다. 상대 킹을 꼼짝 못 하게 하면 이깁니다.',
		steps: {
			setup: {
				title: '기물은 열여섯 개씩',
				text: '백이 먼저 둡니다. 상대 킹을 꼼짝 못 하게 하면 이깁니다. 퀸은 자기와 같은 색 칸에 놓습니다.',
				picture: '시작 배치입니다. 맨 뒷줄은 왼쪽부터 룩, 나이트, 비숍, 퀸, 킹, 비숍, 나이트, 룩입니다. 그 앞에 폰 여덟 개가 있습니다.'
			},
			rook: {
				title: '룩',
				text: '가로나 세로로 몇 칸이든 움직입니다.',
				picture: 'c3의 백 룩은 가로와 세로로 움직일 수 있고, g3의 나이트를 잡을 수 있습니다.'
			},
			bishop: {
				title: '비숍',
				text: '대각선으로 몇 칸이든 움직입니다. 그래서 끝까지 같은 색 칸에만 머뭅니다.',
				picture: 'd3의 백 비숍은 양쪽 대각선으로 움직일 수 있습니다.'
			},
			queen: {
				title: '퀸',
				text: '룩과 비숍의 움직임을 합쳤습니다. 가장 강한 기물입니다.',
				picture: 'd4의 백 퀸은 여덟 방향으로 모두 움직일 수 있습니다.'
			},
			knight: {
				title: '나이트',
				text: '곧게 두 칸, 그다음 옆으로 한 칸 갑니다. 다른 기물을 뛰어넘는 유일한 기물입니다.',
				picture: 'd4의 백 나이트는 둘러싸여 있지만 여덟 칸으로 뛸 수 있습니다.'
			},
			king: {
				title: '킹',
				text: '어느 방향으로든 한 칸 움직입니다. 단, 공격받는 칸으로는 갈 수 없습니다.',
				picture: 'e2의 백 킹은 다섯 칸으로 갈 수 있습니다. d열의 세 칸은 d7의 흑 룩이 지키고 있습니다.'
			},
			pawn: {
				title: '폰',
				text: '앞으로 한 칸, 처음에는 두 칸도 갈 수 있습니다. 뒤로는 못 갑니다.',
				picture: 'e2의 백 폰은 e3이나 e4로 갈 수 있습니다.'
			},
			pawnCapture: {
				title: '폰은 대각선으로 잡습니다',
				text: '대각선 앞 한 칸의 기물을 잡습니다. 바로 앞의 기물은 잡을 수 없습니다.',
				picture: 'e4의 백 폰은 f5의 폰을 잡을 수 있지만, e5의 나이트는 잡을 수 없습니다.'
			},
			promotion: {
				title: '맨 끝 줄에 닿으면',
				text: '폰은 퀸, 룩, 비숍, 나이트 가운데 하나로 바뀌어야 합니다. 거의 언제나 퀸을 고릅니다.',
				picture: 'f7의 백 폰은 한 칸만 더 가면 맨 끝 줄입니다.'
			},
			castling: {
				title: '캐슬링',
				text: '킹이 룩 쪽으로 두 칸 가고, 룩이 킹을 뛰어넘습니다. 둘 다 움직인 적이 없고 사이가 비어 있어야 합니다.',
				picture: 'e1의 백 킹은 g1이나 c1로 캐슬링할 수 있습니다. 양쪽 구석에 백 룩이 있습니다.'
			},
			noCastling: {
				title: '캐슬링할 수 없을 때',
				text: '체크를 받고 있거나, 지나가는 칸이나 도착하는 칸이 공격받으면 할 수 없습니다.',
				picture: 'f7의 흑 룩이 f1을 공격하므로, e1의 백 킹은 그 칸을 지나갈 수 없습니다.'
			},
			enPassant: {
				title: '앙파상',
				text: '상대 폰이 두 칸 나아가 내 폰 옆에 서면, 한 칸만 간 것처럼 잡을 수 있습니다. 단, 바로 다음 수에만 됩니다.',
				picture: '흑 폰이 방금 d7에서 d5로 와서 e5의 백 폰 옆에 섰습니다. 백 폰은 d6으로 가면서 잡을 수 있습니다.'
			},
			check: {
				title: '체크',
				text: '내 킹이 공격받고 있습니다. 바로 피하거나, 막거나, 공격하는 기물을 잡아야 합니다.',
				picture: 'e7의 흑 룩이 e1의 백 킹을 공격합니다. 킹이 피하거나, 비숍이 e5에서 막거나, h7의 룩이 잡을 수 있습니다.'
			},
			checkmate: {
				title: '체크메이트로 승리',
				text: '킹이 공격받고 있고 벗어날 방법이 없는 상태입니다.',
				picture: 'd8의 백 룩이 g8의 흑 킹을 체크메이트했습니다. 흑 킹은 자기 폰에 막혀 있습니다.'
			},
			stalemate: {
				title: '스테일메이트는 무승부',
				text: '흑은 체크를 받지 않았지만 둘 수 있는 수가 없습니다. 아무도 이기지 못합니다.',
				picture: 'h8의 흑 킹은 공격받지 않지만, g6의 백 퀸이 주변 칸을 모두 지키고 있습니다.'
			},
			draws: {
				title: '그 밖의 무승부',
				text: '같은 배치가 세 번 나올 때. 서로 50수씩 두는 동안 잡은 기물도 움직인 폰도 없을 때. 체크메이트할 기물이 부족할 때.',
				picture: '백 킹과 비숍, 흑 킹만 남아 아무도 이길 수 없습니다.'
			}
		}
	},

	chaturanga: {
		how: '차투랑가 규칙',
		play: '차투랑가 두기',
		summary: '인도에서 태어난 체스의 조상입니다. 장관은 대각선으로 한 칸, 코끼리는 대각선으로 두 칸 뜁니다.',
		description: '체스의 조상인 고대 인도 게임, 차투랑가의 규칙을 그림과 함께 짧게 알려 드립니다.',
		intro: '체스의 조상인 고대 인도 게임입니다. 코끼리는 뛰어넘고, 퀸 자리에는 장관이 서 있습니다.',
		video: '영상: 90초 만에 보는 차투랑가 규칙',
		playIntro: '고대 인도 게임으로 컴퓨터와 대결합니다. 상대 왕을 꼼짝 못 하게 하면 이깁니다.',
		friendTitle: '둘이서 차투랑가',
		friendIntro: '고대 인도 게임을 한 화면에서 둘이 둡니다. 상대 왕을 꼼짝 못 하게 하면 이깁니다.',
		steps: {
			setup: {
				title: '기물은 열여섯 개씩',
				text: '백이 먼저 둡니다. 상대 왕을 꼼짝 못 하게 하면 이깁니다. 판의 X 표시는 더 오래된 게임의 흔적이고, 아무 효과도 없습니다.',
				picture: '시작 배치입니다. 맨 뒷줄은 왼쪽부터 전차, 말, 코끼리, 장관, 왕, 코끼리, 말, 전차입니다. 그 앞에 보병 여덟 개가 있습니다.'
			},
			king: {
				title: '왕',
				text: '어느 방향으로든 한 칸 움직입니다. 캐슬링은 없습니다.',
				picture: 'e3의 백 왕은 주변 여덟 칸으로 모두 갈 수 있습니다.'
			},
			rook: {
				title: '전차',
				text: '가로나 세로로 몇 칸이든 움직입니다. 단연 가장 강한 기물입니다.',
				picture: 'c3의 백 전차는 가로와 세로로 움직일 수 있고, g3의 말을 잡을 수 있습니다.'
			},
			horse: {
				title: '말',
				text: '곧게 두 칸, 그다음 옆으로 한 칸 갑니다. 체스의 나이트처럼 뛰어넘습니다.',
				picture: 'd4의 백 말은 둘러싸여 있지만 여덟 칸으로 뛸 수 있습니다.'
			},
			elephant: {
				title: '코끼리',
				text: '대각선으로 정확히 두 칸 갑니다. 뛰어넘기 때문에 막을 수 없습니다. 코끼리 하나가 갈 수 있는 칸은 여덟 칸뿐입니다.',
				picture: 'e3의 백 코끼리는 옆의 보병을 넘어 c1, c5, g1, g5로 뛸 수 있습니다.'
			},
			minister: {
				title: '장관',
				text: '대각선으로 한 칸 갑니다. 훗날 지금의 퀸이 되었습니다.',
				picture: 'd3의 백 장관은 c2, c4, e2, e4로 갈 수 있습니다.'
			},
			soldier: {
				title: '보병',
				text: '앞으로 한 칸 갑니다. 처음에도 두 칸은 갈 수 없습니다. 잡을 때는 대각선 앞으로 한 칸 갑니다.',
				picture: 'e3의 백 보병은 e4로 가거나 f4의 보병을 잡을 수 있습니다.'
			},
			promotion: {
				title: '맨 끝 줄에 닿으면',
				text: '보병은 장관이 됩니다. 다른 선택은 없습니다.',
				picture: 'c7의 백 보병은 한 칸만 더 가면 맨 끝 줄입니다.'
			},
			checkmate: {
				title: '체크메이트로 승리',
				text: '왕이 공격받고 있고 벗어날 방법이 없는 상태입니다.',
				picture: 'h8의 백 전차가 e8의 흑 왕을 공격하고, a7의 전차가 왕 앞줄을 지키고 있습니다.'
			},
			stalemate: {
				title: '상대가 둘 수 없어도 승리',
				text: '체크는 아니지만 흑이 둘 수 있는 수가 없습니다. 그래서 흑이 집니다.',
				picture: 'a8의 흑 왕은 공격받지 않지만, 백 왕과 장관이 주변 칸을 모두 지키고 있습니다.'
			},
			loneKing: {
				title: '왕 혼자서도 싸웁니다',
				text: '다른 기물을 모두 잃어도 게임은 끝나지 않습니다.',
				picture: 'f7의 흑 왕은 다른 기물이 없지만, 백의 왕과 전차에 맞서 계속 싸웁니다.'
			},
			draws: {
				title: '무승부 두 가지',
				text: '같은 배치가 세 번 나올 때. 서로 70수씩 두는 동안 잡은 기물도 움직인 보병도 없을 때.',
				picture: '양쪽에 왕과 전차가 하나씩 있습니다.'
			}
		}
	},

	xiangqi: {
		how: '샹치 규칙',
		play: '샹치 두기',
		summary: '중국 장기입니다. 포는 기물 하나를 넘어야만 잡을 수 있습니다. 장은 궁을 떠나지 못합니다.',
		description: '중국 장기, 샹치의 규칙을 그림과 함께 짧게 알려 드립니다. 한자를 몰라도 둘 수 있습니다.',
		intro: '샹치는 중국 장기입니다. 두 군대가 강을 사이에 두고 맞서며, 포는 뛰어넘어 잡습니다.',
		video: '영상: 2분 만에 보는 샹치 규칙',
		playIntro: '중국 장기로 컴퓨터와 대결합니다. 상대 장을 꼼짝 못 하게 하면 이깁니다.',
		friendTitle: '둘이서 샹치',
		friendIntro: '중국 장기를 한 화면에서 둘이 둡니다. 상대 장을 꼼짝 못 하게 하면 이깁니다.',
		steps: {
			setup: {
				title: '기물은 열여섯 개씩',
				text: '기물은 칸이 아니라 선이 만나는 점에 놓습니다. 원래의 홍이 여기서는 백이고, 먼저 둡니다. 상대 장을 꼼짝 못 하게 하면 이깁니다.',
				picture: '시작 배치입니다. 맨 뒷줄은 왼쪽부터 차, 마, 상, 사, 장, 사, 상, 마, 차입니다. 그 앞에 포 두 개와 병 다섯 개가 있습니다.'
			},
			palace: {
				title: '궁과 강',
				text: '장과 두 사는 대각선이 그려진 궁을 떠나지 못합니다. 가운데 빈 띠가 강입니다.',
				picture: '두 궁을 테두리로 표시했습니다. 각각 가로 세 점, 세로 세 점이고, 뒷줄 가운데에 있습니다.'
			},
			king: {
				title: '장',
				text: '가로나 세로로 한 점 움직입니다. 대각선으로는 못 가고, 궁 밖으로도 못 나갑니다.',
				picture: 'e2의 백 장은 d2, e1, e3, f2로 갈 수 있습니다.'
			},
			guard: {
				title: '사',
				text: '궁 안에서 대각선으로 한 점 움직입니다.',
				picture: '궁 가운데인 e2의 백 사는 네 구석으로 갈 수 있습니다.'
			},
			elephant: {
				title: '상',
				text: '대각선으로 정확히 두 점 움직입니다. 강은 건널 수 없습니다.',
				picture: 'e3의 백 상은 c1, c5, g1, g5로 갈 수 있습니다.'
			},
			elephantBlocked: {
				title: '상은 막힐 수 있습니다',
				text: '사이의 점에 기물이 있으면 그쪽으로는 못 갑니다.',
				picture: 'f4의 흑 졸이 막고 있어서 e3의 백 상은 g5로 갈 수 없습니다.'
			},
			horse: {
				title: '마',
				text: '곧게 한 점, 그다음 바깥쪽 대각선으로 한 점 갑니다.',
				picture: 'e4의 백 마는 여덟 점으로 갈 수 있습니다.'
			},
			horseBlocked: {
				title: '마는 막힐 수 있습니다',
				text: '체스의 나이트처럼 뛰어넘지 못합니다. 첫걸음이 막히면 그쪽으로는 못 갑니다.',
				picture: 'e5의 백 병이 막고 있어서 e4의 백 마는 d6과 f6으로 갈 수 없습니다. 나머지 여섯 점으로는 갈 수 있습니다.'
			},
			rook: {
				title: '차',
				text: '가로나 세로로 얼마든지 움직입니다. 가장 강한 기물입니다.',
				picture: 'c4의 백 차는 가로와 세로로 움직일 수 있고, h4의 마를 잡을 수 있습니다.'
			},
			cannon: {
				title: '포',
				text: '잡지 않을 때는 차와 똑같이 움직입니다.',
				picture: 'h3의 백 포는 가로와 세로로 움직일 수 있습니다.'
			},
			cannonCapture: {
				title: '잡으려면 넘어야 합니다',
				text: '사이에 기물이 정확히 하나 있어야 합니다. 누구의 것이든 됩니다. 하지만 잘 보세요. 그림에서는 차가 바로 되잡습니다.',
				picture: 'h3의 백 포가 h8의 흑 포를 넘어 h10의 마를 잡습니다. 바로 옆 i10에는 흑 차가 있습니다.'
			},
			soldier: {
				title: '병과 졸',
				text: '앞으로 한 점씩 갑니다. 잡을 때도 똑같이 움직입니다.',
				picture: 'e4의 백 병은 아직 강을 건너지 않아서 e5로만 갈 수 있습니다.'
			},
			soldierCrossed: {
				title: '강을 건너면',
				text: '이제 옆으로도 한 점 갈 수 있습니다. 뒤로는 못 가고, 다른 기물로 바뀌지도 않습니다.',
				picture: 'e6의 백 병은 강을 건넜습니다. d6, e7, f6으로 갈 수 있습니다.'
			},
			facingKings: {
				title: '두 장은 마주 볼 수 없습니다',
				text: '같은 줄에서 사이가 비어 있으면 안 됩니다. 그래서 그림의 마는 움직일 수 없습니다. 움직이면 두 장이 마주 봅니다.',
				picture: 'e5의 백 마가 e1과 e10에 있는 두 장 사이에 서 있습니다. 여덟 가지 움직임에 모두 X 표시가 있습니다.'
			},
			endlessChecks: {
				title: '끝없는 체크는 안 됩니다',
				text: '같은 체크를 되풀이하거나 같은 기물을 계속 쫓으면 집니다.',
				picture: 'i10의 백 차가 e10의 흑 장을 체크합니다. 장은 e9로만 갈 수 있고, 차는 다시 체크할 수 있습니다.'
			},
			checkmate: {
				title: '체크메이트로 승리',
				text: '장이 공격받고 있고 벗어날 방법이 없는 상태입니다.',
				picture: 'i10의 백 차가 e10의 흑 장을 공격하고, a9의 차가 장 앞줄을 지키고 있습니다.'
			},
			stalemate: {
				title: '상대가 둘 수 없어도 승리',
				text: '체크는 아니지만 흑이 둘 수 있는 수가 없습니다. 그래서 흑이 집니다.',
				picture: 'd10의 흑 장은 공격받지 않습니다. 하지만 d9는 백 병이 지키고, e10으로 가면 백 장과 마주 봅니다.'
			},
			draws: {
				title: '무승부',
				text: '아무도 강요하지 않았는데 같은 배치가 세 번 나올 때. 서로 50수씩 두는 동안 잡은 기물이 없을 때. 이길 기물이 부족할 때.',
				picture: '양쪽에 장과 차가 하나씩 있습니다.'
			}
		}
	},

	janggi: {
		how: '장기 규칙',
		play: '장기 두기',
		summary: '강이 없고, 포는 언제나 넘어 다닙니다. 한 수 쉴 수도 있고, 점수로 승부가 나기도 합니다.',
		description: '장기 규칙을 그림과 함께 짧게 알려 드립니다. 기물은 글자와 그림 가운데 고를 수 있어서 한자를 몰라도 둘 수 있습니다.',
		intro: '초와 한이 맞서는 우리 장기입니다. 여기서는 백이 초, 흑이 한이고, 기물은 글자와 그림 가운데 고를 수 있습니다.',
		video: '영상: 2분 만에 보는 장기 규칙',
		playIntro: '컴퓨터와 장기를 둡니다. 외통으로 이기거나 점수로 이기세요.',
		friendTitle: '둘이서 장기',
		friendIntro: '한 화면에서 둘이 장기를 둡니다. 외통으로 이기거나 점수로 이기세요.',
		steps: {
			setup: {
				title: '기물은 열여섯 개씩',
				text: '기물은 선이 만나는 점에 놓습니다. 백이 초이고, 먼저 둡니다. 상대 왕을 외통으로 몰면 이깁니다.',
				picture: '시작 배치입니다. 맨 뒷줄은 왼쪽부터 차, 마, 상, 사, 빈자리, 사, 상, 마, 차입니다. 왕은 빈자리 앞에 있고, 그 앞에 포 두 개와 졸 다섯 개가 있습니다.'
			},
			palace: {
				title: '궁성',
				text: '왕은 가운데에서 시작합니다. 왕과 사는 대각선이 그려진 궁성을 떠나지 못합니다.',
				picture: '두 궁성을 테두리로 표시했습니다. 각각 가로 세 점, 세로 세 점이고, 가운데에 왕, 그 뒤에 사가 둘 있습니다.'
			},
			chooseSetup: {
				title: '차림 고르기',
				text: '첫수를 두기 전에 양쪽의 마와 상을 각각 바꿀 수 있습니다.',
				picture: '시작 배치에서 백이 왼쪽의 마와 상을 바꿨습니다. 이제 상이 b1, 마가 c1에 있습니다.'
			},
			king: {
				title: '왕 (궁)',
				text: '궁성 안에서 선을 따라 한 점 움직입니다. 대각선도 됩니다.',
				picture: '궁성 가운데인 e2의 백 왕은 주변 여덟 점으로 모두 갈 수 있습니다.'
			},
			guard: {
				title: '사',
				text: '왕과 똑같이 움직입니다. 대각선은 네 구석과 가운데만 잇습니다.',
				picture: '궁성 구석인 d3의 백 사는 d2, e2, e3으로 갈 수 있습니다.'
			},
			rook: {
				title: '차',
				text: '가로나 세로로 얼마든지 움직입니다. 가장 강한 기물입니다.',
				picture: 'c4의 백 차는 가로와 세로로 움직일 수 있고, h4의 마를 잡을 수 있습니다.'
			},
			rookPalace: {
				title: '궁성의 대각선',
				text: '궁성 안에서는 차와 포도 대각선을 따라 움직일 수 있습니다.',
				picture: '흑 궁성의 구석인 d8의 백 차는 가운데를 지나 f10의 사를 잡을 수 있습니다.'
			},
			horse: {
				title: '마',
				text: '곧게 한 점, 그다음 바깥쪽 대각선으로 한 점 갑니다.',
				picture: 'e4의 백 마는 여덟 점으로 갈 수 있습니다.'
			},
			horseBlocked: {
				title: '마의 멱',
				text: '체스의 나이트처럼 뛰어넘지 못합니다. 첫걸음인 멱이 막히면 그쪽으로는 못 갑니다.',
				picture: 'e5의 백 졸이 막고 있어서 e4의 백 마는 d6과 f6으로 갈 수 없습니다. 나머지 여섯 점으로는 갈 수 있습니다.'
			},
			elephant: {
				title: '상',
				text: '곧게 한 점, 그다음 바깥쪽 대각선으로 두 점 갑니다. 강이 없어서 어디든 갈 수 있습니다.',
				picture: 'e4의 백 상은 여덟 점으로 갈 수 있습니다. 모두 가로나 세로로 세 줄 떨어져 있습니다.'
			},
			elephantBlocked: {
				title: '상의 멱',
				text: '지나가는 길에 기물이 있으면 막힙니다.',
				picture: 'f6의 흑 병이 막고 있어서 e4의 백 상은 g7로 갈 수 없습니다. 나머지 일곱 점으로는 갈 수 있습니다.'
			},
			cannon: {
				title: '포',
				text: '기물을 정확히 하나 넘어야 합니다. 잡을 때뿐 아니라 움직일 때도 그렇습니다.',
				picture: 'c1의 백 포가 c4의 졸을 넘습니다. c5, c6, c7로 가거나 c8의 마를 잡을 수 있습니다.'
			},
			cannonLimits: {
				title: '포는 포를 못 넘습니다',
				text: '포는 다른 포를 넘을 수도, 잡을 수도 없습니다.',
				picture: 'g2의 백 포는 g5의 흑 포를 넘어 g8의 병을 잡을 수 없습니다. e2의 졸은 넘을 수 있지만 b2의 포는 잡을 수 없습니다.'
			},
			soldier: {
				title: '졸과 병',
				text: '처음부터 앞이나 옆으로 한 점 갈 수 있습니다. 뒤로는 못 갑니다.',
				picture: 'e4의 백 졸은 d4, e5, f4로 갈 수 있습니다.'
			},
			soldierPalace: {
				title: '궁성에 들어간 졸',
				text: '상대 궁성 안에서는 대각선을 따라 앞으로도 갈 수 있습니다.',
				picture: '흑 궁성의 구석인 d8의 백 졸은 c8, d9, e8, e9로 갈 수 있습니다.'
			},
			pass: {
				title: '한수쉼',
				text: '장군을 받지 않았다면 언제든 한 수 쉴 수 있습니다. 양쪽이 잇달아 쉬면 게임이 끝나고 점수로 승부를 가립니다.',
				picture: '백은 왕과 졸, 흑은 왕과 차가 있습니다. 백 왕이 장군을 받지 않아서 백은 쉴 수 있습니다.'
			},
			facingKings: {
				title: '빅장',
				text: '두 왕이 마주 보면 빅장입니다. 다음 사람은 빅장을 풀거나 쉬어야 합니다. 쉬면 바로 끝나고 점수로 승부를 가립니다.',
				picture: '두 왕이 e2와 e9에 있고 사이가 비어 있습니다. 흑 왕은 d9, d10, f8, f9, f10으로 갈 수 있습니다.'
			},
			points: {
				title: '점수 세기',
				text: '남은 기물의 점수를 더합니다. 나중에 두는 쪽은 덤 1.5점을 받아서 동점이 없습니다.',
				picture: '차 13점, 포 7점, 마 5점, 상 3점, 사 3점, 졸 2점.'
			},
			checkmate: {
				title: '외통으로 승리',
				text: '왕이 장군을 받고 벗어날 방법이 없는 상태입니다. 둘 수가 없을 때는 쉬면 되므로 스테일메이트는 없습니다.',
				picture: 'i10의 백 차가 e10의 흑 왕을 공격하고, a9의 차가 왕 앞줄을 지키고 있습니다.'
			},
			noDraws: {
				title: '무승부는 없습니다',
				text: '같은 배치가 세 번 나오거나, 서로 50수씩 두는 동안 잡은 기물이 없거나, 이길 기물이 부족해도 점수로 승부를 가립니다.',
				picture: '양쪽에 왕과 차가 하나씩 있습니다. 점수가 같으므로 덤 1.5점으로 흑이 이깁니다.'
			},
			endlessChecks: {
				title: '계속 장군은 안 됩니다',
				text: '같은 장군을 되풀이하면 점수와 상관없이 집니다.',
				picture: 'i10의 백 차가 e10의 흑 왕에게 장군을 부릅니다. 왕은 e9로만 갈 수 있고, 차는 다시 장군을 부를 수 있습니다.'
			}
		}
	},

	shogi: {
		how: '쇼기 규칙',
		play: '쇼기 두기',
		summary: '일본 장기입니다. 잡은 말은 내 편이 되고, 판에 다시 놓을 수 있습니다.',
		description: '일본 장기, 쇼기의 규칙을 그림과 함께 짧게 알려 드립니다. 일본 글자를 몰라도 둘 수 있습니다.',
		intro: '쇼기는 일본 장기입니다. 잡은 말이 내 편이 되고, 판에 다시 놓을 수 있습니다.',
		video: '영상: 2분 만에 보는 쇼기 규칙',
		playIntro: '일본 장기로 컴퓨터와 대결합니다. 상대 옥장을 꼼짝 못 하게 하면 이깁니다.',
		friendTitle: '둘이서 쇼기',
		friendIntro: '일본 장기를 한 화면에서 둘이 둡니다. 상대 옥장을 꼼짝 못 하게 하면 이깁니다.',
		steps: {
			setup: {
				title: '말은 스무 개씩',
				text: '백이 선수이고, 먼저 둡니다. 상대 옥장을 꼼짝 못 하게 하면 이깁니다.',
				picture: '시작 배치입니다. 맨 뒷줄은 향차, 계마, 은장, 금장, 옥장, 금장, 은장, 계마, 향차입니다. 그 앞에 각행과 비차, 다시 그 앞에 보병 아홉 개가 있습니다.'
			},
			direction: {
				title: '뾰족한 쪽이 앞입니다',
				text: '말의 뾰족한 쪽이 상대를 향합니다. 실제 말은 양쪽 색이 같아서 방향으로 누구의 말인지 구별합니다.',
				picture: '백의 말은 위쪽을, 흑의 말은 아래쪽을 가리킵니다.'
			},
			king: {
				title: '옥장',
				text: '어느 방향으로든 한 칸 움직입니다.',
				picture: 'e3의 백 옥장은 주변 여덟 칸으로 모두 갈 수 있습니다.'
			},
			rook: {
				title: '비차',
				text: '가로나 세로로 몇 칸이든 움직입니다. 하나뿐입니다.',
				picture: 'c4의 백 비차는 가로와 세로로 움직일 수 있고, g4의 은장을 잡을 수 있습니다.'
			},
			bishop: {
				title: '각행',
				text: '대각선으로 몇 칸이든 움직입니다. 하나뿐입니다.',
				picture: 'e4의 백 각행은 양쪽 대각선으로 움직일 수 있습니다.'
			},
			gold: {
				title: '금장',
				text: '대각선 뒤를 빼고 어느 방향으로든 한 칸 움직입니다.',
				picture: 'e4의 백 금장은 d5, e5, f5, d4, f4, e3으로 갈 수 있습니다.'
			},
			silver: {
				title: '은장',
				text: '대각선이나 바로 앞으로 한 칸 움직입니다.',
				picture: 'e4의 백 은장은 d5, e5, f5, d3, f3으로 갈 수 있습니다.'
			},
			knight: {
				title: '계마',
				text: '앞으로 두 칸, 옆으로 한 칸 갑니다. 뛰어넘지만 뒤로는 못 갑니다.',
				picture: 'e3의 백 계마가 앞의 보병을 넘어 d5나 f5로 갑니다.'
			},
			lance: {
				title: '향차',
				text: '바로 앞으로만 몇 칸이든 움직입니다.',
				picture: 'e2의 백 향차는 같은 줄의 앞쪽 칸이면 어디든 갈 수 있습니다.'
			},
			pawn: {
				title: '보병',
				text: '앞으로 한 칸 갑니다. 잡을 때도 바로 앞입니다.',
				picture: 'e4의 백 보병은 e5의 흑 보병을 잡을 수 있습니다.'
			},
			zone: {
				title: '적진',
				text: '맨 끝 세 줄이 적진입니다. 적진에 들어가거나, 안에서 움직이거나, 나올 때 말을 승격할 수 있습니다.',
				picture: '맨 끝 세 줄을 테두리로 표시했습니다. e6의 백 은장은 d7, e7, f7로 들어가 승격할 수 있습니다.'
			},
			forced: {
				title: '꼭 승격해야 할 때',
				text: '다시는 움직일 수 없게 되는 말은 반드시 승격해야 합니다.',
				picture: 'e8의 백 보병이 마지막 줄인 e9로 가므로 반드시 승격해야 합니다.'
			},
			becomesGold: {
				title: '네 가지는 금장처럼',
				text: '은장, 계마, 향차, 보병은 승격하면 금장처럼 움직입니다. 가로줄이 있으면 승격한 말입니다.',
				picture: 'e5의 승격한 백 은장은 d6, e6, f6, d5, f5, e4로 갈 수 있습니다.'
			},
			dragon: {
				title: '용왕',
				text: '승격한 비차는 대각선으로도 한 칸 움직입니다.',
				picture: 'e5의 백 용왕은 가로와 세로로 얼마든지, 대각선으로 한 칸 갈 수 있습니다.'
			},
			dragonHorse: {
				title: '용마',
				text: '승격한 각행은 가로와 세로로도 한 칸 움직입니다.',
				picture: 'e5의 백 용마는 양쪽 대각선으로 얼마든지, 가로와 세로로 한 칸 갈 수 있습니다.'
			},
			capture: {
				title: '잡은 말은 내 편',
				text: '잡은 말은 내가 쓸 수 있습니다. 승격한 말도 원래대로 돌아갑니다.',
				picture: 'g3의 백 비차가 g6의 은장을 잡습니다. 백에게는 이미 잡은 보병이 하나 있습니다.'
			},
			drop: {
				title: '다시 놓기',
				text: '말을 움직이는 대신, 잡은 말을 거의 모든 빈칸에 놓을 수 있습니다.',
				picture: '백에게는 잡은 보병과 은장이 있고, 은장을 d7에 놓을 수 있습니다.'
			},
			twoPawns: {
				title: '이보',
				text: '내 보병이 이미 있는 세로줄에는 보병을 또 놓을 수 없습니다. 승격한 보병은 세지 않습니다.',
				picture: '백 보병이 c3에 있으므로, 잡은 보병을 같은 세로줄에 놓을 수 없습니다.'
			},
			stuck: {
				title: '갈 곳 없는 자리',
				text: '다시는 움직일 수 없는 곳에는 놓을 수 없습니다. 보병과 향차는 마지막 줄에, 계마는 마지막 두 줄에 놓지 못합니다.',
				picture: '백에게는 잡은 계마, 향차, 보병이 있습니다. 모두 마지막 줄에는 놓을 수 없습니다.'
			},
			pawnMate: {
				title: '보병을 놓아 끝낼 수 없습니다',
				text: '보병을 놓아 체크할 수는 있지만, 바로 체크메이트할 수는 없습니다. 다른 말은 됩니다.',
				picture: 'e8에 보병을 놓으면 체크메이트가 되므로, 백은 그곳에 놓을 수 없습니다.'
			},
			checkmate: {
				title: '체크메이트로 승리',
				text: '옥장이 공격받고 있고 벗어날 방법이 없는 상태입니다. 말을 놓아서 끝낼 수도 있습니다.',
				picture: 'e7의 보병이 지켜 주는 e8의 백 금장이 e9의 흑 옥장을 공격합니다.'
			},
			noMoves: {
				title: '둘 수가 없으면 패배',
				text: '드문 일이지만, 움직일 수도 놓을 수도 없으면 집니다.',
				picture: 'a9의 흑 옥장은 체크를 받지 않았지만, b7과 c8의 백 금장이 주변 칸을 모두 지키고 있습니다.'
			},
			repetition: {
				title: '끝없는 반복은 안 됩니다',
				text: '같은 배치가 네 번 나오면 무승부입니다. 하지만 한쪽이 계속 체크했다면 그쪽이 집니다.',
				picture: 'i9의 백 비차가 e9의 흑 옥장을 체크합니다. 옥장이 피해도 비차는 다시 체크할 수 있습니다.'
			}
		}
	}
};

const text: Text = {
	siteName: 'Mixed Chess Arts',

	nav: { skip: '본문으로 건너뛰기', label: '메뉴', variants: '종목', puzzle: '퍼즐', survival: '서바이벌', friend: '친구에게 도전', analysis: '분석 보드', discord: 'Discord', menu: '메뉴' },

	footer: {
		title: 'Discord 참여하기',
		text: '규칙을 물어보거나 함께 둘 사람을 찾아보세요.',
		join: 'Discord 열기',
		source: '소스 코드',
		qrAlt: 'Discord를 여는 QR 코드',
		qrCaption: '휴대폰으로 스캔하세요',
		languages: '언어',
		unreviewed: '새로 만든 번역입니다.',
		tellUs: '잘못된 곳이 있으면 알려 주세요.'
	},

	share: {
		home: '브라우저에서 일곱 가지 게임을 배우고 두어 보세요. 무료이고, 가입도 필요 없습니다.',
		variantsTitle: '일곱 가지 종목',
		variants: '아토믹 체스, 안티체스, 체스, 차투랑가, 샹치, 장기, 쇼기.',
		puzzle: '일곱 가지 종목 중 하나에서 날마다 하나씩. 이기는 수를 찾아보세요.'
	},

	legal: {
		privacy: { title: '개인정보 처리방침', description: 'Mixed Chess Arts가 기기에 저장하는 것, 수집하지 않는 것, 이용하는 다른 서비스.' },
		terms: { title: '이용 약관', description: 'Mixed Chess Arts 사이트 이용 약관.' },
		englishOnly: '이 페이지의 본문은 영어로만 제공됩니다.'
	},

	licences: {
		title: '라이선스',
		description: 'Mixed Chess Arts에 쓰인 자유 소프트웨어, 퍼즐, 글꼴과 그 라이선스.',
		ours: '이 사이트의 코드는 자유 소프트웨어입니다. GNU Affero 일반 공중 사용 허가서 제3판에 따라 사용하고, 고치고, 나눌 수 있습니다.',
		name: 'Mixed Chess Arts의 이름과 로고는 포함되지 않습니다. 직접 만든 버전에는 다른 이름과 로고를 써 주세요.',
		read: '라이선스 읽기',
		others: '이 사이트에 쓰인 작품',
		under: (licence) => `라이선스: ${licence}`,
		uses: {
			rules: '모든 종목의 규칙을 판정합니다.',
			board: '판을 그리고 기물을 움직입니다.',
			engine: '함께 두는 컴퓨터입니다.',
			puzzles: '오늘의 퍼즐 일부에 쓰인 실제 대국.',
			font: '영문과 숫자의 글꼴입니다.',
			characters: '전통 기물에 쓰인 글자입니다.',
			pages: '페이지를 만듭니다.'
		}
	},

	notFound: { title: '페이지를 찾을 수 없습니다', text: '이 주소에는 아무것도 없습니다.' },
	broken: { title: '문제가 생겼습니다', text: '페이지를 불러오지 못했습니다. 다시 시도해 주세요.' },

	home: {
		description: '브라우저에서 아토믹 체스를 두어 보세요. 무료이고, 가입도 필요 없습니다. 기물을 잡을 때마다 폭발합니다.',
		headline: ['일곱 가지 종목.', '두 사람의 승부.'],
		hint: '아토믹 체스입니다. 당신은 백입니다. 흑 킹 옆에서 기물을 잡아 폭발시키세요.',
		mateHint: (name, moves, variant) => `${name}입니다. 당신은 백입니다. ${moves}수 안에 ${josa(checkmate(variant), '으로', '로')} 이기세요.`,
		wrong: '그 수가 아닙니다. 다른 수를 찾아보세요.',
		shown: '이것이 정답입니다.',
		pitch: '이 게임은 이미 아시네요. 이제 모르는 게임에 도전해 보세요.',
		full: '처음부터 두기',
		about: '가장 자신 있는 종목을 고르고, 상대의 종목에서 살아남으세요. Mixed Chess Arts는 서로 다른 전통의 선수들이 한 경기에서 겨루는 곳입니다.',
		discord: 'Discord 참여하기',
		features: {
			survival: { teaser: '컴퓨터와 연달아 대국하며 얼마나 버티는지 확인하세요.', go: '서바이벌 시작하기' },
			friend: { teaser: '링크를 보내 각자의 기기에서 대국하세요.', go: '링크 만들기' },
			analysis: { teaser: '대국을 한 수씩 되짚으며 다른 수도 살펴보세요.', go: '분석 보드 열기' }
		}
	},

	puzzle: {
		title: '오늘의 퍼즐',
		description: '일곱 가지 종목 중 하나에서 날마다 새 퍼즐을. 이기는 수를 찾아보세요.',
		teaser: '한 수에서 세 수면 이깁니다. 날마다 일곱 가지 종목 중 하나에서 새 문제가 나옵니다.',
		solveToday: '오늘의 퍼즐 풀기',
		goal: (solver, moves, mate) => `${sideName[solver]} 차례. ${mate === 'janggi' ? `${moves}수 외통.` : mate ? `${moves}수 메이트.` : `${moves}수 안에 승리.`}`,
		watch: (solver) => `${sideName[other[solver]]}의 수를 보세요.`,
		start: (solver) => `${sideName[solver]} 기물을 누르고, 갈 곳을 누르세요.`,
		wrong: (moves, mate) => `그 수가 아닙니다. ${mate === 'janggi' ? `${moves}수 외통을 찾아보세요.` : mate ? `${moves}수 메이트를 찾아보세요.` : `${moves}수 안에 이기는 길을 찾아보세요.`}`,
		right: '맞습니다. 계속하세요.',
		next: (solver) => `${josa(sideName[other[solver]], '이', '가')} 응수했습니다. 다음 수는?`,
		hinted: (piece, square) => (square ? `${square}의 ${josa(piece, '을', '를')} 움직이세요.` : `잡은 ${josa(piece, '을', '를')} 놓으세요.`),
		showing: '정답은 이렇습니다.',
		solved: (wrong, hinted, mate) => {
			const how = wrong ? `${wrong}번 틀린 뒤 풀었습니다` : hinted ? '힌트를 보고 풀었습니다' : '한 번에 풀었습니다';
			return `${mate ? `${checkmate(mate)}.` : '당신이 이겼습니다.'} ${how}. 내일 새 문제로 만나요.`;
		},
		shown: (mate) => `${mate ? `${checkmate(mate)}.` : '당신이 이겼습니다.'} 이것이 정답입니다. 내일 새 문제로 만나요.`,
		hint: '힌트',
		answer: '정답 보기',
		again: '다시 하기',
		source: '실제 대국에서',
		selfPlay: '컴퓨터끼리 둔 대국에서',
		quiet: '이 문제에는 장군이 아닌 수도 있습니다.'
	},

	variantsPage: {
		title: '종목',
		description: '아토믹 체스, 안티체스, 체스, 차투랑가, 샹치, 장기, 쇼기를 브라우저에서. 무료이고, 가입도 필요 없습니다.',
		intro: '일곱 종목 모두 둘 수 있습니다. 언제나 백이 먼저 둡니다.',
		teaser: '기물을 모두 잃어서 이기고, 강 너머로 포를 쏘아 보세요. 일곱 종목 모두 둘 수 있습니다.',
		see: '종목 보기'
	},

	rulesPage: {
		playComputer: '컴퓨터와 두기',
		playFriend: '한 화면에서 둘이 두기',
		groups: {
			board: '판',
			pieces: '기물',
			special: '특별한 수',
			limits: '특별한 규칙 두 가지',
			points: '한수쉼과 점수',
			promotion: '승격',
			drops: '잡은 말',
			endings: '게임이 끝나는 방법'
		}
	},

	rules,

	variants: {
		chess: '체스',
		antichess: '안티체스',
		atomic: '아토믹 체스',
		chaturanga: '차투랑가',
		xiangqi: '샹치',
		janggi: '장기',
		shogi: '쇼기'
	},

	// A capital letter is White's piece, where the two sides use different names.
	pieces: {
		chess: western,
		antichess: western,
		atomic: western,
		chaturanga: { p: '보병', n: '말', b: '코끼리', r: '전차', q: '장관', k: '왕' },
		xiangqi: { p: '졸', a: '사', b: '상', c: '포', n: '마', r: '차', k: '장', P: '병' },
		janggi: { p: '병', a: '사', b: '상', c: '포', n: '마', r: '차', k: '한 왕', P: '졸', K: '초 왕' },
		shogi: {
			p: '보병', l: '향차', n: '계마', s: '은장', g: '금장', b: '각행', r: '비차', k: '옥장',
			'+p': '승격한 보병', '+l': '승격한 향차', '+n': '승격한 계마', '+s': '승격한 은장', '+b': '용마', '+r': '용왕'
		}
	},

	board: {
		style: { title: '기물 모양', symbols: '그림', traditional: '글자' },
		label: (variant) => `${variant} 판`,
		square: (square, side, piece, canMoveHere, note, variant) =>
			[
				square,
				side ? `${sideName[side]} ${piece}` : '비어 있음',
				...(note ? [{ from: '여기서 떠남', to: '방금 움직임', check: `${check(variant)} 받음` }[note]] : []),
				...(canMoveHere ? ['여기로 갈 수 있음'] : [])
			].join(', '),
		keys: (hands) =>
			'화살표 키로 판 위를 움직입니다. Enter 키로 기물을 들고 내려놓습니다. Esc 키로 취소합니다.' +
			(hands ? ' 잡은 말은 판 위와 아래에 있는 버튼입니다.' : ''),
		held: (piece, square, places) =>
			`${square ? `${square}의` : '잡은'} ${josa(piece, '을', '를')} 들었습니다. 갈 수 있는 곳: ${places.length > 10 ? `${places.length}곳` : places.join(', ')}.`,
		putDown: '내려놓았습니다.',
		cannotGo: '그곳으로는 갈 수 없습니다. 내려놓았습니다.',
		cannotMove: '그 기물은 지금 움직일 수 없습니다.',
		noPiece: '여기에는 기물이 없습니다.',
		promote: '기물 고르기',
		promoteOr: { title: '승격할까요?', yes: '승격', no: '그대로' },
		hand: (side) => `${sideName[side]}이 잡은 말`,
		emptyHand: (side) => `${sideName[side]}이 잡은 말이 없습니다.`,
		inHand: (piece, count) => `${piece}, ${count}개 놓을 수 있음`,
		handLabel: '잡은 말',
		cancel: '취소'
	},

	moves: {
		piece: (side, piece, square) => `${square}의 ${sideName[side]} ${piece}`,
		move: (side, piece, from, to) => `${sideName[side]} ${piece}, ${from}에서 ${to}까지.`,
		take: (side, piece, from, taken, to) => `${from}의 ${sideName[side]} ${josa(piece, '이', '가')} ${to}의 ${josa(taken, '을', '를')} 잡았습니다.`,
		drop: (side, piece, to) => `${sideName[side]}이 ${to}에 ${josa(piece, '을', '를')} 놓았습니다.`,
		castle: (side, to) => `${sideName[side]} 캐슬링. 킹은 ${to}에 있습니다.`,
		pass: (side) => `${sideName[side]}이 한 수 쉬었습니다.`,
		becomes: (piece) => `${josa(piece, '이', '가')} 되었습니다.`,
		explode: (others) => (others.length ? `폭발했습니다. 함께 사라진 기물: ${others.join(', ')}.` : '폭발했습니다.'),
		takenBack: '한 수 물렀습니다.',
		newGame: '새 게임입니다.'
	},

	play: {
		loading: '판을 준비하고 있습니다.',
		failed: '판을 불러오지 못했습니다. 연결을 확인하고 다시 시도해 주세요.',
		retry: '다시 시도',
		undo: '무르기',
		flip: '보드 돌리기',
		newGame: '새 게임',
		confirmNewGame: '새 게임을 시작할까요? 지금 게임은 사라집니다.',
		toMove: (side) => `${sideName[side]} 차례입니다.`,
		check: (variant) => `${check(variant)}.`,
		mustCapture: '꼭 잡아야 합니다.',
		pass: '한수쉼',
		passed: (side) => `${sideName[side]}이 한 수 쉬었습니다. 당신도 쉬면 게임이 끝나고 점수로 승부를 가립니다.`,
		facing: '빅장입니다. 빅장을 풀거나, 쉬어서 점수로 승부를 가리세요.',
		points: ({ white, black }) => `점수: 백 ${white}, 흑 ${black}.`,
		pointsDecide: '점수로 승부를 가렸습니다.',
		setup: '두기 전에: 마와 상 바꾸기',
		swap: (side, end) => (side ? `${sideName[side]} ` : '') + (end === 'left' ? '왼쪽' : '오른쪽'),
		wins: (side) => `${sideName[side]} 승리.`,
		draw: '무승부입니다.',
		yourMove: '내 차례입니다.',
		thinking: (side) => `${sideName[side]}이 생각하고 있습니다.`,
		preparing: '컴퓨터를 준비하고 있습니다.',
		stuck: '컴퓨터가 응답하지 못했습니다. 연결을 확인하고 다시 시도해 주세요.',
		playAs: (side) => `${sideName[side]}으로 두기`,
		experience: { ask: '처음인가요, 아니면 둬 본 적이 있나요?', new: '처음입니다', played: '둬 본 적 있음' },
		level: '레벨',
		levels: {
			mostlyRandom: '거의 아무렇게나 둡니다. 여기서 시작하세요.',
			manyRandom: '아직 아무렇게나 두는 수가 많습니다.',
			mixed: '좋은 수와 아무렇게나 두는 수가 섞여 있습니다.',
			someRandom: '대체로 좋은 수를 두고, 가끔 아무렇게나 둡니다.',
			shallow: '아무렇게나 두지는 않지만, 멀리 내다보지 않습니다.',
			full: '온 힘을 다합니다. 이기기 아주 어렵습니다.'
		},
		youWin: '당신이 이겼습니다.',
		youLose: '당신이 졌습니다.'
	},

	endReason: (reason, winner, turn, pawn, onPoints, times, variant) => {
		switch (reason) {
			case 'checkmate':
				return `${checkmate(variant)}입니다.`;
			case 'king-exploded':
				return `${sideName[winner ? other[winner] : turn]} 킹이 폭발했습니다.`;
			case 'no-pieces':
				return `${sideName[winner ?? turn]}의 기물이 모두 없어졌습니다.`;
			case 'stalemate':
				return `${sideName[turn]}이 둘 수 있는 수가 없습니다.`;
			case 'insufficient-material':
				return '어느 쪽도 이길 만큼 기물이 남지 않았습니다.';
			case 'move-limit':
				return pawn ? `기물을 잡지도 ${josa(pawn, '을', '를')} 움직이지도 않은 채 너무 많은 수를 두었습니다.` : '기물을 잡지 않은 채 너무 많은 수를 두었습니다.';
			case 'repetition':
				if (winner && !onPoints) return `같은 배치가 ${times}번 나왔고, ${sideName[other[winner]]}이 반복을 강요했습니다.`;
				return `같은 배치가 ${times}번 나왔습니다.`;
			case 'facing-kings':
				return '빅장으로 끝났습니다.';
			case 'both-passed':
				return '양쪽 모두 한 수 쉬었습니다.';
			case 'time':
				return `${sideName[winner ? other[winner] : turn]}의 시간이 다 되었습니다.`;
			case 'resigned':
				return `${sideName[winner ? other[winner] : turn]}이 기권했습니다.`;
			case 'too-long':
				return '500수 제한에 도달했습니다.';
		}
	}
};

export default text;
