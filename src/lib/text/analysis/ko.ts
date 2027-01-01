import type { Side } from '#lib/rules/index.ts';
import type { AnalysisText } from './en.ts';

const sideName: Record<Side, string> = { white: '백', black: '흑' };

const text: AnalysisText = {
	title: '분석 보드',
	description: '대국을 한 수씩 되짚으며 다른 수도 살펴보세요.',
	analyse: '이 대국 되짚어 보기',

	steps: { first: '첫 국면', back: '한 수 뒤로', forward: '한 수 앞으로', last: '마지막 국면' },
	keys: '왼쪽과 오른쪽 화살표 키로 한 수씩 움직입니다. Home 키는 처음으로, End 키는 끝으로 갑니다.',
	moves: { title: '수순', none: '아직 둔 수가 없습니다. 판에서 한 수 두어 보세요.', other: '직접 둬 본 수', back: '원래 대국으로', turning: '승부처' },
	ended: (how) => `대국 결과: ${how}`,
	leftOut: (count) => `이 사이트의 규칙으로는 대국이 여기서 끝나므로, 그 뒤의 ${count}수는 넣지 않았습니다.`,

	engine: {
		title: '엔진',
		intro: '어느 쪽이 좋은지, 어떤 수가 가장 좋은지 보여 줍니다. 사용 중인 기기에서 돌아갑니다.',
		on: '엔진 켜기',
		off: '엔진 끄기',
		loading: '엔진을 준비하고 있습니다.',
		working: '엔진이 계산하고 있습니다.',
		done: (depth) => `끝났습니다. ${depth}수 앞까지 내다봤습니다.`,
		failed: '엔진이 멈췄습니다. 연결을 확인하고 다시 시도해 주세요.',
		retry: '다시 시도',
		over: '대국이 끝나서 계산할 것이 없습니다.',
		paused: '승부처를 찾는 동안 기다려 주세요.',
		chance: (percent) => `백이 이길 가능성: ${percent}%`,
		even: '거의 비슷합니다.',
		slightly: (side) => `${sideName[side]}이 조금 좋습니다.`,
		clearly: (side) => `${sideName[side]}이 좋습니다.`,
		winning: (side) => `${sideName[side]}이 이기고 있습니다.`,
		forced: (side, moves) => `${sideName[side]}이 ${moves}수 안에 이깁니다.`,
		lines: '가장 좋은 수순',
		follow: '수순을 누르면 한 수씩 따라가 볼 수 있습니다.'
	},

	turning: {
		title: '승부처',
		intro: '대국을 한 번 훑어보고, 형세를 가장 크게 바꾼 세 수를 표시합니다.',
		find: '승부처 찾기',
		cancel: '취소',
		progress: (done, all) => `국면 ${all}개 중 ${done}번째입니다.`,
		none: '이 대국에는 큰 변화가 없습니다.',
		change: (before, after) => `백이 이길 가능성이 ${before}%에서 ${after}%로 바뀌었습니다.`
	},

	share: {
		title: '공유',
		link: '링크 복사',
		linkNote: '링크에 대국 전체가 들어 있습니다. 저희는 아무것도 저장하지 않습니다.',
		position: '국면 복사',
		copied: '복사했습니다.',
		failed: '브라우저가 복사를 허용하지 않았습니다.'
	},

	video: {
		title: '영상용',
		wide: '가로 그림',
		tall: '세로 그림',
		saved: '그림을 저장했습니다.',
		failed: '그림을 만들지 못했습니다.',
		clean: '판만 보기',
		copy: '퍼즐 영상용으로 복사',
		copyNote: '이 국면과 그 뒤의 수를 복사합니다. 영상 도구에는 반드시 이기는 수순이 필요합니다.'
	},

	clean: { label: '판만 보기', leave: '닫기' },

	open: {
		title: '다른 대국 열기',
		variant: '첫 국면에서 시작하기',
		paste: '또는 대국, 수순, 국면 붙여 넣기',
		pasteNote: (variant) => `Lichess나 PyChess에서 복사한 대국에는 종목이 적혀 있습니다. 그 밖의 것은 ${variant}로 읽습니다.`,
		button: '열기',
		confirm: '첫 국면을 열까요? 지금 수순은 사라집니다.'
	},

	problem: {
		empty: '열 것이 없습니다. 먼저 붙여 넣어 주세요.',
		unreadable: '이 링크나 대국은 손상되어 열 수 없습니다.',
		variant: (name) => `없는 종목입니다: ${name}.`,
		position: (variant) => `${variant} 국면으로 읽을 수 없습니다. 다른 종목인가요?`,
		move: (number, side, move) => `${sideName[side]}의 ${number}번째 수가 잘못되었습니다. 거기서는 “${move}”를 둘 수 없습니다.`,
		playing: '아직 두고 있는 대국입니다. 끝난 뒤에 되짚어 볼 수 있습니다.',
		failed: '판을 불러오지 못했습니다. 연결을 확인하고 다시 시도해 주세요.'
	}
};

export default text;
