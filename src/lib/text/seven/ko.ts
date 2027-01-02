import type { SevenText } from './en.ts';

const text: SevenText = {
	title: '나의 칠각 배지',
	description: '배지에는 일곱 변이 있고, 한 변이 한 종목입니다. 한 판을 끝내면 한 변이 채워집니다.',
	intro: '일곱 변, 일곱 종목. 종목마다 한 판을 끝내면 배지가 채워집니다. 이겨도 져도 인정됩니다.',

	progress: (done) => `7개 중 ${done}개.`,
	next: (variant) => `다음: ${variant}.`,
	all: '일곱 종목을 모두 끝냈습니다. 진정한 만능 기사입니다.',
	states: { solid: '여기서 끝낸 종목', outline: '다른 곳에서 둔 종목', empty: '아직 안 둔 종목' },
	sides: '일곱 변',
	see: '내 배지 보기',

	filled: (variant) => `새로 채운 변: ${variant}.`,
	cheer: (done) => ['첫 번째 변!', '더블!', '트리플!', '일곱 중 넷!', '일곱 중 다섯!', '일곱 중 여섯!', '일곱 개 모두!'][done - 1],

	share: '그림 공유',
	saved: '그림을 저장했습니다.',
	notShared: '잘 되지 않았습니다. 다시 시도해 주세요.',
	kept: '배지는 이 브라우저에만 저장됩니다. 브라우저 데이터를 지우면 배지도 사라집니다.',
	clear: '내 배지 비우기',
	confirmClear: '배지를 비울까요? 되돌릴 수 없습니다.',
	cleared: '배지를 비웠습니다.',

	passport: {
		title: '여권',
		description: 'Lichess 사용자 이름을 입력하면 그 사람이 일곱 종목 중 몇 개를 둬 봤는지 알려 줍니다.',
		intro: 'Lichess에서 이미 두고 있나요? 일곱 종목 중 몇 개를 둬 봤는지 확인하세요.',
		name: 'Lichess 사용자 이름',
		look: '확인',
		looking: 'Lichess에 묻는 중…',
		privacy: '브라우저가 Lichess에 직접 묻습니다. 우리는 이름을 볼 수 없습니다.',
		anyone: '누구나 아무 이름이나 입력할 수 있으니 증명이 되지는 않습니다. 재미로 보세요.',

		played: (list, rest) => `지금까지 둔 판은 ${list}이고, 나머지 ${rest}개 종목은 아직입니다.`,
		part: (games, variant) => `${variant} ${games}판`,
		total: (tried) => `7개 중 ${tried}개를 둬 봤습니다.`,
		withHere: '여기서 끝낸 종목도 포함한 수입니다.',
		only: 'Lichess에는 일곱 종목 중 체스, 안티체스, 아토믹 체스 세 개가 있습니다.',
		level: (variant, level) => `${variant}: 컴퓨터 레벨 ${level} 정도가 알맞겠습니다.`,

		badName: 'Lichess 사용자 이름이 아닙니다. 영문자, 숫자, _, -로 된 2~30자여야 합니다.',
		missing: 'Lichess에 그런 이름이 없습니다. 철자를 확인하세요.',
		closed: '닫힌 Lichess 계정입니다.',
		none: '이 계정에는 아직 우리 종목을 둔 판이 없습니다. 일곱 종목이 모두 기다리고 있습니다.',
		wait: 'Lichess가 천천히 해 달라고 합니다. 1분 뒤에 다시 시도하세요.',
		failed: 'Lichess에 연결할 수 없습니다. 연결을 확인하고 다시 시도하세요.',

		save: '내 배지에 저장',
		savedToBadge: '저장했습니다. 이 변들은 이제 윤곽선으로 보입니다. 여기서 한 판을 끝내면 채워집니다.',
		nothingKept: '“내 배지에 저장”을 누르지 않으면 아무것도 남지 않습니다. 저장하는 것은 종목뿐이며, 이름과 판 수는 남기지 않습니다.'
	}
};

export default text;
