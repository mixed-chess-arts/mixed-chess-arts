import type { Side } from '#lib/rules/types.ts';
import type { MatchText } from './en.ts';

const sideName: Record<Side, string> = { white: '백', black: '흑' };

// A particle depends on the last letter of the word before it, so no name or variant has one straight after it.
const text: MatchText = {
	title: 'MCA 매치',
	description: '두 사람이 매번 다른 종목으로 겨룹니다.',
	intro: '두 사람이 번갈아 종목을 금지하고, 남은 종목으로 겨룹니다.',
	tie: '타이브레이크',
	formats: {
		title: '매치 종류',
		normal: { name: '일반', note: '한 사람이 종목 두 개씩 금지합니다. 최대 세 라운드이고, 먼저 두 번 이기면 승리합니다.' },
		championship: { name: '챔피언십', note: '한 사람이 종목 하나씩 금지합니다. 최대 다섯 라운드이고, 먼저 세 번 이기면 승리합니다.' }
	},
	loading: '매치를 찾고 있습니다.',
	failed: '대국 서버가 응답하지 않습니다. 연결을 확인하고 다시 시도해 주세요.',
	round: (round) => `${round}라운드`,

	how: {
		title: '매치 진행 방식',
		steps: [
			{ title: '금지', text: '동전 던지기로 순서를 정하고 번갈아 금지합니다.' },
			{ title: '선택', text: '나중에 금지한 사람이 1라운드 종목을 고르고, 다른 사람이 먼저 둡니다.' },
			{ title: '계속', text: '진 사람이 다음 종목을 고르고 먼저 둡니다. 무승부면 같은 사람이 다시 고릅니다.' },
			{ title: '승리', text: '먼저 두 번, 챔피언십에서는 세 번 이기면 승리합니다. 끝까지 동점이면 더 짧은 대국으로 승부를 냅니다.' }
		],
		time: '제한 시간은 각자 10분이고, 한 수마다 5초가 더해집니다.'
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
		title: '다음 종목 고르기',
		first: (name) => `나중에 금지했으므로 당신이 고릅니다. 먼저 두는 사람: ${name}.`,
		lost: '지난 라운드에서 졌으므로 당신이 고르고 먼저 둡니다.',
		again: '무승부였으므로 당신이 다시 고르고 먼저 둡니다.',
		button: (variant) => `${variant} 두기`,
		waiting: (name) => `${name}: 다음 종목을 고르는 중`
	},

	corner: {
		youPlay: (side) => `당신은 ${sideName[side]}입니다.`,
		only: '남은 종목은 이것뿐입니다.',
		tossed: (side) => `동전 던지기 결과, 당신은 ${sideName[side]}입니다.`,
		replay: '동점이므로 마지막 종목을 백과 흑을 바꿔 더 짧은 시간으로 다시 둡니다.',
		last: '또 무승부이므로 마지막 한 판으로 매치를 정합니다. 백은 반드시 이겨야 하고, 무승부는 흑의 승리입니다.',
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
		drawCounts: (side) => `무승부이므로 매치는 ${sideName[side]}의 승리입니다.`,
		onward: '계속'
	},

	card: {
		against: (one, two) => `${one} 대 ${two}`,
		score: (one, a, two, b) => `${one} ${a}, ${two} ${b}`,
		firstTo: (wins) => `${wins}선승`,
		bans: (one, two) => (two ? `금지: ${one}, ${two}` : `금지: ${one}`),
		pick: (who) => (who === null ? '내 선택' : `${who}의 선택`),
		banned: (who) => (who === null ? '내가 금지' : `금지: ${who}`),
		open: '선택 가능',
		next: '다음 판',
		playing: '대국 중',
		won: (who) => (who === null ? '나의 승리' : `${who} 승리`),
		drawn: '무승부',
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
