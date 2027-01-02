import type { Side } from '#lib/rules/types.ts';
import type { MatchText } from './en.ts';

const sideName: Record<Side, string> = { white: '백', black: '흑' };

// A particle depends on the last letter of the word before it, so no name or variant has one straight after it.
const text: MatchText = {
	title: 'MCA 매치',
	description: '두 사람이 최대 세 라운드, 매번 다른 종목으로 겨룹니다.',
	intro: '두 사람이 최대 세 라운드, 매번 다른 종목으로 겨룹니다. 먼저 두 번 이기면 승리합니다.',
	loading: '매치를 찾고 있습니다.',
	failed: '대국 서버가 응답하지 않습니다. 연결을 확인하고 다시 시도해 주세요.',
	round: (round) => `${round}라운드`,

	how: {
		title: '매치 진행 방식',
		steps: [
			{ title: '금지', text: '동전 던지기로 순서를 정하고, 한 사람이 종목 하나씩 뺍니다.' },
			{ title: '비밀 선택', text: '종목 하나와 예비 종목 하나를 고릅니다. 두 사람의 선택은 동시에 공개됩니다.' },
			{ title: '대결', text: '각자 고른 종목으로 한 라운드씩 둡니다. 그 종목을 고르지 않은 사람이 백과 흑을 정합니다.' },
			{ title: '결판', text: '1 대 1이면 차투랑가 한 판으로 승부를 냅니다. 차투랑가가 금지되었으면 다른 종목을 무작위로 고릅니다.' }
		],
		time: '제한 시간은 각자 10분이고, 한 수마다 5초가 더해집니다. 무승부는 더 짧은 시간으로 다시 두므로 라운드마다 승자가 나옵니다.'
	},

	practice: {
		title: '매치 연습',
		text: '컴퓨터와 매치를 끝까지 둡니다. 컴퓨터는 무작위로 금지하고 고릅니다.',
		go: '컴퓨터와 두기',
		level: '컴퓨터 레벨',
		levelNote: '1이 가장 쉽습니다. 매치가 끝날 때까지 바뀌지 않습니다.',
		start: '매치 시작',
		you: '나',
		computer: '컴퓨터',
		leave: '이 매치 끝내기',
		confirmLeave: '이 매치를 끝낼까요? 나중에 이어서 둘 수 없습니다.',
		notSaved: '이 브라우저에서는 저장할 수 없습니다. 페이지를 닫으면 매치가 사라집니다.'
	},

	friend: {
		title: '아는 사람과 두기',
		text: '상대에게 링크를 보내세요. 두 사람 모두 계정이 필요 없습니다.',
		name: '이름',
		nameNote: '2~20자. 상대에게 보입니다.',
		badName: '이름은 2~20자로 입력해 주세요.',
		make: '링크 만들기',
		making: '링크를 만들고 있습니다.'
	},
	link: {
		title: '이 링크를 상대에게 보내세요',
		label: '매치 링크',
		message: 'MCA 매치 한번 둬요.',
		waiting: '상대가 “두기”를 누르면 시작합니다. 이 페이지를 닫아도 이 기기에서 같은 링크를 열면 돌아올 수 있습니다.'
	},
	invite: { title: (name) => `${name} 님의 MCA 매치 도전`, play: '두기' },
	full: { title: '이 매치는 자리가 없습니다', text: '이미 두 사람이 두고 있습니다. 직접 새 매치를 만들 수 있습니다.' },
	gone: { title: '이 매치는 이제 없습니다', text: '매치는 끝난 지 7일 뒤, 아무도 오지 않으면 14일 뒤에 삭제됩니다. 링크가 잘렸을 수도 있습니다.' },
	elsewhere: { title: '이 매치를 너무 많이 열었습니다', text: '다른 탭을 닫고 이 페이지를 새로 고치세요.' },
	startOwn: '새 매치 만들기',

	ban: {
		toss: (who) => (who === null ? '동전 던지기에서 이겼습니다. 먼저 금지하세요.' : `동전 던지기 승자: ${who}. 먼저 금지합니다.`),
		title: '종목 하나 금지하기',
		note: '이 매치에서는 두지 않게 됩니다.',
		button: (variant) => `${variant} 금지`,
		choose: '종목을 고르세요',
		waiting: (name) => `${name}: 금지할 종목을 고르는 중`
	},

	pick: {
		title: '비밀 선택',
		note: (name) => `두 사람이 모두 고를 때까지 상대(${name})에게는 아무것도 보이지 않습니다.`,
		pick: '내 선택',
		reserve: '내 예비 종목',
		reserveNote: '두 사람이 같은 종목을 고르고 그 라운드에서 졌을 때만 둡니다.',
		lock: '확정',
		locked: '선택을 확정했습니다',
		has: (name) => `${name}: 선택을 마쳤습니다.`,
		hasNot: (name) => `${name}: 아직 고르는 중입니다.`
	},

	corner: {
		side: '백이나 흑 고르기',
		sideNote: '백이 먼저 둡니다. 시간 안에 고르지 않으면 동전 던지기로 정합니다.',
		theyChoose: (name) => `${name}: 백이나 흑을 고르는 중입니다.`,
		youPlay: (side) => `당신은 ${sideName[side]}입니다.`,
		random: (decider) => `금지된 종목: ${decider}. 그래서 이 종목을 무작위로 골랐습니다.`,
		tossed: (side) => `동전 던지기 결과, 당신은 ${sideName[side]}입니다.`,
		replay: '무승부였습니다. 백과 흑을 바꿔 더 짧은 시간으로 다시 둡니다.',
		last: '또 무승부이므로 마지막 한 판으로 이 라운드를 정합니다. 백은 반드시 이겨야 하고, 무승부는 흑의 승리입니다.',
		lastTime: (white, black, seconds) => `백은 ${white}분, 흑은 ${black}분이고, 한 수마다 ${seconds}초가 더해집니다.`,
		startsIn: (time) => `${time} 뒤에 시작합니다. 둘 다 준비되면 바로 시작합니다.`,
		ready: '준비 완료',
		waiting: (name) => `준비되었습니다. 기다리는 상대: ${name}.`,
		isReady: (name) => `${name}: 준비되었습니다.`
	},

	game: {
		replay: '다시 두기',
		last: '마지막 한 판입니다. 백은 반드시 이겨야 하고, 무승부는 흑의 승리입니다.',
		confirmResign: '이 판을 기권할까요? 이 라운드는 지게 됩니다.',
		theirMove: (name) => `${name} 차례입니다.`,
		drawCounts: (side) => `무승부이므로 이 라운드는 ${sideName[side]}의 승리입니다.`,
		onward: '계속'
	},

	card: {
		against: (one, two) => `${one} 대 ${two}`,
		score: (one, a, two, b) => `${one} ${a}, ${two} ${b}`,
		firstTo: (wins) => `${wins}선승`,
		picks: (pick, reserve) => `${pick}, 예비: ${reserve}`,
		pick: (who) => (who === null ? '내 선택' : `${who}의 선택`),
		reserve: (who) => (who === null ? '내 예비 종목' : `${who}의 예비 종목`),
		both: '둘 다 선택',
		decider: '결판 종목',
		banned: (who) => (who === null ? '내가 금지' : `금지: ${who}`),
		open: '선택 가능',
		next: '다음 판',
		playing: '대국 중',
		won: (who) => (who === null ? '나의 승리' : `${who} 승리`),
		byReplay: '다시 두어 승리',
		byLast: '마지막 판으로 승리',
		seven: '일곱 종목',
		look: '이 판 다시 보기',
		lookAt: (game) => `${game}번째 판 다시 보기`
	},

	over: {
		won: (who) => (who === null ? '매치에서 이겼습니다' : `매치 승자: ${who}`),
		claimed: (who) => (who === null ? '상대가 떠나서 당신이 이겼습니다.' : `오래 자리를 비워 상대(${who})의 승리로 끝났습니다.`),
		abandoned: '결과 없음',
		abandonedNote: '하루 동안 아무도 돌아오지 않아 매치가 끝났습니다.',
		rematch: '다시 겨루기',
		offered: (name) => `${name} 님의 재대결 신청입니다. 금지부터 다시 시작합니다.`,
		asked: (name) => `재대결을 신청했습니다. 기다리는 상대: ${name}.`,
		picture: '그림 저장',
		noPicture: '브라우저가 그림을 만들지 못했습니다.'
	},

	away: {
		lost: (name) => `${name}: 연결이 끊겼습니다.`,
		clock: '시계는 계속 갑니다.',
		claimIn: (time) => `${time} 안에 돌아오지 않으면 승리를 선언할 수 있습니다.`,
		claim: '승리 선언',
		confirmClaim: '승리를 선언할까요? 매치가 바로 끝나고 당신이 이깁니다.'
	}
};

export default text;
