import type { Side } from '#lib/rules/types.ts';
import type { ChallengeText } from './en.ts';

const sideName: Record<Side, string> = { white: '백', black: '흑' };

const text: ChallengeText = {
	title: '친구에게 도전',
	description: '링크를 보내 각자의 기기에서 대국하세요.',
	loading: '대국을 찾고 있습니다.',

	make: {
		intro: '게임을 고르고 친구에게 링크를 보내세요. 두 사람 모두 계정이 필요 없습니다.',
		variant: '게임',
		side: '내 색',
		random: '무작위',
		time: '제한 시간',
		timeNote: '한 수를 둘 때마다 초가 더해집니다. 두 사람이 모두 첫 수를 두면 시계가 움직입니다.',
		getLink: '링크 만들기',
		making: '링크를 만들고 있습니다.'
	},
	sides: sideName,
	time: (minutes, seconds) => `${minutes}분 + ${seconds}초`,
	noClock: '시간 제한 없음',
	failed: '대국 서버가 응답하지 않습니다. 연결을 확인하고 다시 시도해 주세요.',
	tooMany: '대국을 많이 만들었습니다. 1분 뒤에 다시 시도해 주세요.',
	retry: '다시 시도',

	link: {
		title: '이 링크를 친구에게 보내세요',
		label: '대국 링크',
		copy: '링크 복사',
		copied: '복사했습니다.',
		notCopied: '브라우저가 복사를 허용하지 않았습니다.',
		share: '공유',
		message: (variant) => `같이 둬요: ${variant}`,
		waiting: '친구가 ‘두기’를 누르면 시작합니다. 이 페이지를 닫아도 이 기기에서 같은 링크를 열면 돌아올 수 있습니다.'
	},

	invite: {
		title: (variant) => `친구의 도전: ${variant}`,
		youPlay: (side) => `당신은 ${sideName[side]}입니다.`,
		rules: '2분 규칙 읽기',
		play: '두기'
	},
	full: { title: '이 대국은 자리가 찼습니다', text: '이미 두 사람이 두고 있습니다. 직접 새 대국을 만들 수 있습니다.' },
	gone: { title: '이 대국은 이제 없습니다', text: '대국은 마지막 수에서 14일 뒤에, 끝난 대국은 7일 뒤에 지워집니다. 링크가 잘렸을 수도 있습니다.' },
	elsewhere: { title: '이 대국이 너무 많은 곳에 열려 있습니다', text: '다른 탭을 닫고 이 페이지를 새로 고치세요.' },
	startOwn: '새 대국 만들기',

	you: '나',
	opponent: '상대',
	theirMove: '상대 차례입니다.',
	offline: '연결이 끊겼습니다. 다시 연결하고 있습니다.',
	lost: '상대의 연결이 끊겼습니다.',
	lostClock: '시계는 계속 움직입니다.',
	lostNoClock: '상대는 언제든 돌아올 수 있습니다.',
	setup: {
		yours: '차림을 고르세요.',
		theirs: '상대가 차림을 고르고 있습니다.',
		swap: '마와 상 바꾸기',
		left: '왼쪽',
		right: '오른쪽',
		ready: '결정'
	},
	resign: '기권',
	confirmResign: '기권할까요?',

	again: {
		rematch: '다시 두기',
		different: '다른 게임 해 보기',
		offered: (variant, side) => `상대가 두고 싶어 하는 게임: ${variant}. 당신은 ${sideName[side]}입니다.`,
		accept: '두기',
		asked: (variant) => `신청한 게임: ${variant}. 상대의 답을 기다리고 있습니다.`
	}
};

export default text;
