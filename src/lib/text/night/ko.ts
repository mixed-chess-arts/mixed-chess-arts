import type { Side } from '#lib/rules/types.ts';
import type { NightText } from './en.ts';

const sideName: Record<Side, string> = { white: '백', black: '흑' };

// "님" after a name keeps the word that follows it the same for every name.
const text: NightText = {
	title: '파이트 나이트',
	description: '하룻밤, 일곱 종목으로 왕좌를 겨룹니다. 코드를 찍고 이름만 넣으면 둘 수 있습니다.',
	intro: '하룻밤, 왕좌 하나, 일곱 종목. 현장에서도 온라인으로도 참가할 수 있습니다. 계정은 필요 없습니다.',
	loading: '행사를 찾고 있습니다.',
	failed: '대국 서버가 응답하지 않습니다. 연결을 확인하고 다시 시도해 주세요.',
	tooMany: '한꺼번에 많은 사람이 시도했습니다. 1분 뒤에 다시 시도해 주세요.',
	retry: '다시 시도',
	offline: '연결이 끊겼습니다. 다시 연결하고 있습니다.',
	guest: '손님',
	sides: sideName,
	time: (minutes, seconds) => `${minutes}분 + ${seconds}초`,

	rules: {
		title: '왕좌',
		list: ['이긴 사람이 왕좌에 남습니다.', '도전자가 종목을 고릅니다.', '챔피언이 백이나 흑을 고릅니다.', '무승부면 챔피언이 왕좌에 남습니다.', '다섯 번 방어한 챔피언은 무패로 물러나 줄 맨 뒤에 섭니다.']
	},

	past: {
		title: '지난 행사',
		loading: '지난 행사를 찾고 있습니다.',
		none: '아직 행사가 없습니다.',
		line: (people, games) => `참가자: ${people}. 대국: ${games}.`
	},
	hostLink: '행사 열기',

	join: {
		name: '내 이름',
		help: '2~20자. 행사에 있는 모두에게 보입니다.',
		go: '줄 서기',
		here: (people) => `참가자: ${people}`,
		featured: (variant) => `오늘 밤의 종목: ${variant}`,
		badName: '이름을 2~20자로 입력하세요.',
		taken: '이미 같은 이름이 있습니다. 글자를 더하거나 성을 붙여 주세요.',
		full: '이 행사는 자리가 찼습니다.',
		ended: '이 행사는 끝났습니다.',
		removed: '진행자가 당신을 이 행사에서 뺐습니다. 실수라면 진행자에게 말해 주세요.'
	},
	gone: { title: '이 행사를 찾을 수 없습니다', text: '링크가 잘렸을 수 있습니다. 진행자에게 다시 물어보세요.' },
	elsewhere: { title: '이 행사가 너무 많은 곳에 열려 있습니다', text: '다른 탭을 닫고 이 페이지를 새로 고치세요.' },
	removed: { title: '이제 이 행사에 없습니다', text: '진행자가 당신을 뺐습니다. 실수라면 진행자에게 말해 주세요.' },
	allNights: '모든 행사',

	you: {
		next: '다음 차례입니다. 가까이 계세요.',
		place: (place) => `내 순서: ${place}`,
		out: '쉬는 중입니다. 순서는 그대로입니다.',
		sitOut: '쉬기',
		back: '돌아왔어요',
		champion: '왕좌에 있습니다.',
		up: (name) => `나갈 차례입니다. 상대는 ${name} 님입니다.`,
		pick: '종목 고르기',
		play: (variant) => `${variant} 두기`,
		theyPick: (name) => `${name} 님이 종목을 고르고 있습니다.`,
		picked: (name, variant) => `${name} 님의 선택: ${variant}.`,
		side: '백이나 흑 고르기',
		theySide: (name) => `${name} 님이 백이나 흑을 고르고 있습니다.`,
		soon: '곧 판이 나옵니다.',
		real: '실제 판에서 두세요. 결과는 진행자가 입력합니다.',
		yourSide: (side) => `당신은 ${sideName[side]}입니다.`,
		return: '행사로 돌아가기',
		asGuest: '저장된 결과에 ‘손님’으로 표시',
		tab: '나갈 차례입니다!',
		bye: '이번 라운드는 쉬고 1점을 받습니다.',
		titleWait: '곧 다음 라운드가 시작됩니다.'
	},

	throne: (number) => `왕좌 ${number}`,
	onNow: '지금 진행 중',
	empty: '왕좌가 비어 있습니다.',
	defences: (count) => `방어: ${count}`,
	waiting: '도전자를 기다리는 중',
	versus: (champion, challenger) => `${champion} 대 ${challenger}`,
	picking: '종목을 고르는 중',
	queue: '대기 줄',
	nobody: '기다리는 사람이 없습니다.',
	out: '쉬는 중',
	longest: '오늘 밤 최다 방어',
	reign: (name, count) => `${name}, ${count}`,
	won: (name) => `${name} 승`,
	draw: '무승부',

	titles: {
		name: (variant) => `오늘 밤 ${variant} 우승자`,
		round: (round, rounds) => `${rounds}라운드 중 ${round}라운드`,
		table: '점수',
		bye: (name) => `${name} 님은 이번 라운드를 쉽니다.`,
		level: (names) => `공동 선두: ${names}. 빠른 대국 한 판으로 정합니다.`,
		decider: '결정전. 무승부면 흑이 이깁니다.'
	},

	results: {
		players: '참가자',
		player: '이름',
		games: '대국',
		wins: '승',
		variants: '종목',
		reign: '최다 방어',
		beat: (winner, loser) => `${winner} 승, ${loser} 패`,
		drew: (a, b) => `${a}, ${b} 무승부`,
		open: '대국 살펴보기',
		real: '진행자가 입력',
		none: '둔 대국이 없습니다.',
		makeGuest: (name) => `${name} 님을 ‘손님’으로 표시`
	},

	host: {
		title: '행사 열기',
		key: '진행자 키',
		keyHelp: '진행자만 가지고 있습니다. 이 기기가 기억합니다.',
		signIn: '계속',
		wrongKey: '키가 맞지 않습니다.',
		forgetKey: '이 기기에서 키 지우기',
		open: '끝나지 않은 행사',
		create: '새 행사',
		name: '이름',
		when: '시작',
		place: '장소 또는 ‘온라인’',
		featured: '주요 종목',
		none: '없음',
		speed: '제한 시간',
		where: '두는 곳',
		phones: '휴대폰',
		real: '실제 판',
		make: '행사 만들기',
		incomplete: '2~60자 이름과 시작 시간을 입력하세요.',
		save: '저장',

		link: '참가자용 링크',
		qr: '이 행사를 여는 QR 코드',
		copy: '링크 복사',
		copied: '복사했습니다.',
		notCopied: '브라우저가 복사를 허용하지 않았습니다.',
		screen: '큰 화면 열기',

		undo: '취소',
		redo: '되살리기',
		last: '마지막으로 한 일',
		earlier: '그 전',
		undone: '취소한 일',
		notYet: '그 뒤에 한 일을 먼저 취소하세요.',
		nothing: '아직 취소할 일이 없습니다.',
		deed: {
			details: '설정을 바꿈',
			thrones: '왕좌 수를 바꿈',
			add: (name) => `${name} 님을 추가함`,
			rename: (name) => `이름을 바꿈: ${name}`,
			hide: (name) => `이름을 숨김: ${name}`,
			show: (name) => `이름을 표시함: ${name}`,
			guest: (name) => `결과에서 ${name} 님을 손님으로 바꿈`,
			notGuest: (name) => `결과에 ${name} 님의 이름을 표시함`,
			remove: (name) => `${name} 님을 뺌`,
			call: (names, throne) => `${names} 님을 왕좌 ${throne}에 부름`,
			vacate: (name) => `${name} 님을 왕좌에서 내림`,
			out: (name) => `${name} 님을 건너뜀`,
			back: (name) => `${name} 님을 줄에 다시 세움`,
			pick: (variant) => `종목을 고름: ${variant}`,
			side: '백이나 흑을 고름',
			title: (variant) => `우승전을 시작함: ${variant}`,
			pair: '라운드를 시작함',
			decider: '결정전을 시작함',
			stop: '우승전을 멈춤',
			end: '행사를 끝냄'
		},

		refused: {
			'not-now': '방금 상황이 바뀌었습니다. 확인하고 다시 시도해 주세요.',
			name: '이름은 2~20자여야 합니다.',
			taken: '이미 같은 이름이 있습니다.',
			full: '이 행사는 자리가 찼습니다.',
			playing: '먼저 대국을 끝내거나 결과를 입력하세요.',
			offline: '연결이 끊겨 보내지 못했습니다.'
		},

		thrones: '왕좌',
		suggest: (people, thrones) => `둘 수 있는 사람: ${people}. 줄이 길어지지 않는 왕좌 수: ${thrones}.`,
		call: (names) => `${names} 님 부르기`,
		and: (a, b) => `${a} 님, ${b}`,
		skip: (name) => `${name} 님 건너뛰기`,
		leave: (name) => `${name} 님이 왕좌를 떠남`,
		pickFor: (name) => `${name} 님 대신 고르기`,
		sideFor: (name) => `${name} 님의 색`,
		making: '곧 판이 나옵니다.',
		playing: '휴대폰으로 두고 있습니다.',
		onBoard: '실제 판에서 두고 있습니다. 누가 이겼나요?',
		byHand: '결과 직접 입력',

		away: (name, minutes) => `${name} 님이 ${minutes}분째 자리를 비웠습니다. 어떻게 할까요?`,
		wait: '더 기다리기',
		give: (name) => `${name} 님에게 왕좌 주기`,

		people: '참가자',
		add: '휴대폰 없는 사람 추가',
		addGo: '추가',
		noPhone: '휴대폰 없음',
		isAway: '자리 비움',
		hidden: '이름 숨김',
		isGuest: '결과에는 손님',
		change: (name) => `${name} 님 변경`,
		rename: '이름 바꾸기',
		newName: (name) => `${name} 님의 새 이름`,
		hide: '이름 숨기기',
		show: '이름 표시',
		makeGuest: '결과에 손님으로 표시',
		makeNamed: '결과에 이름 표시',
		remove: '빼기',

		titleHead: '한 종목 우승전',
		titleHelp: '모두가 한 종목으로 3~5라운드를 두고, 점수가 같은 사람과 만납니다. 그동안 왕좌는 쉽니다.',
		variant: '종목',
		rounds: '라운드 수',
		begin: '우승전 시작',
		tooFew: '우승전에는 둘 수 있는 사람이 세 명 이상 필요합니다.',
		busy: '먼저 왕좌의 대국을 끝내세요.',
		beginRound: (round) => `${round}라운드 시작`,
		beginDecider: '결정전 시작',
		missing: '둬야 할 사람이 쉬고 있습니다. 다시 부르거나, 빼거나, 우승전을 멈추세요.',
		stop: '우승전 멈추기',

		settings: '설정',
		end: '행사 끝내기',
		endHelp: '결과는 계속 저장됩니다. 취소할 수 있습니다.',
		over: '행사가 끝났습니다.',
		seeResults: '결과 보기'
	},

	screen: {
		title: '큰 화면',
		join: '찍고 참가하기',
		more: (count) => `외 ${count}명`
	}
};

export default text;
