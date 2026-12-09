// 해시 라우팅: GitHub Pages와 COM's 하위 경로 어디서나 새로고침이 깨지지 않는다. (최종계획서 4장, 17.2)

/** 미디어일본어 안의 화면(최종계획서 19.3) */
export type MjView =
  /** 첫 화면(#/mj): 진행도, 푸는 방법, 강의 목록 */
  | { page: 'home' }
  /** 강의(#/mj/m13): 정리, 사진, 연표, 낱말, 서술형 */
  | { page: 'lecture'; id: string }
  /**
   * 퀴즈(#/mj/quiz/m13-1). scope: 파트 id, 강의 id, mix(무작위), exam(모의고사), review(오답 노트), review:m13(그 강의의 오답),
   * due(오늘 복습), lv1~lv3(난이도).
   * 배우며 풀기(#/mj/learn/m13, #/mj/learn/m13-2)는 scope 'learn:m13'이다
   */
  | { page: 'quiz'; scope: string }
  /** 틀린 문제 모음(#/mj/wrong) */
  | { page: 'wrong' }
  /** 기록 옮기기(#/mj/sync): 진행도를 코드로 복사하고 붙여 넣는다 */
  | { page: 'sync' }
  /** 낱말 카드(#/mj/cards, #/mj/cards/m13) */
  | { page: 'cards'; lecture?: string }
  /** 짝 맞추기(#/mj/match, #/mj/match/m13) */
  | { page: 'match'; lecture?: string }
  /** 사진 출처(#/mj/photos) */
  | { page: 'photos' };

export type Route =
  /** 과목 고르기(#/) */
  | { name: 'subjects' }
  /** Verilog 첫 화면(#/verilog). v1.5까지의 #/ */
  | { name: 'verilog' }
  /** 스테이지 목록. zone: 그 구역만 본다(#/stages/7). 없는 구역이면 화면이 전체를 보여 준다 */
  | { name: 'stages'; zone?: number }
  /** ms: 개발용. 실행한 뒤 대본의 그 위치(ms)를 그리고 멈춘다(#/play/v1-04?ms=5400, 순차 재생 계획 10장) */
  | { name: 'play'; id: string; ms?: number }
  /** 자유 Verilog(연습장, 순차 재생과 게이트 입구 계획 8.1) */
  | { name: 'free' }
  | { name: 'guide' }
  /** 데이터 구조 강의 목록(#/ds) */
  | { name: 'ds' }
  /** 데이터 구조 단원(#/ds/d09-04). step: 개발용. 그 단계(화면의 "3 / 18 단계"처럼 1부터 센다)를 그리고 멈춘다 */
  | { name: 'dsUnit'; id: string; step?: number }
  /** 운동과 건강 퀴즈(#/health) */
  | { name: 'health' }
  /** 미디어일본어(#/mj …). fx: 개발용. 축하 효과의 그 위치(ms)를 그리고 멈춘다(#/mj/quiz/m13-1?fx=900) */
  | { name: 'mj'; view: MjView; fx?: number }
  | { name: 'ui' }
  | { name: 'notFound' };

/** ? 뒤에서 key=숫자를 읽는다. 없거나 숫자가 아니면 undefined */
function queryNumber(query: string, key: string, pattern: string): number | undefined {
  const v = new RegExp(`(?:^|&)${key}=(${pattern})(?:&|$)`).exec(query)?.[1];
  return v === undefined ? undefined : Number(v);
}

/** #/mj 아래의 주소. 모르는 모양이면 undefined */
function parseMj(path: string): MjView | undefined {
  if (path === 'mj') return { page: 'home' };
  if (path === 'mj/photos') return { page: 'photos' };
  const lecture = /^mj\/(m\d\d)$/.exec(path);
  if (lecture?.[1]) return { page: 'lecture', id: lecture[1] };
  const learn = /^mj\/learn\/(m\d\d(?:-\d+)?)$/.exec(path);
  if (learn) return { page: 'quiz', scope: `learn:${learn[1]}` };
  if (path === 'mj/wrong') return { page: 'wrong' };
  if (path === 'mj/sync') return { page: 'sync' };
  const quiz = /^mj\/quiz\/(m\d\d(?:-\d+)?|mix|exam|review(?::m\d\d)?|due|lv[123])$/.exec(path);
  if (quiz?.[1]) return { page: 'quiz', scope: quiz[1] };
  const game = /^mj\/(cards|match)(?:\/(m\d\d))?$/.exec(path);
  if (game?.[1]) {
    const page = game[1] === 'cards' ? 'cards' : 'match';
    return game[2] ? { page, lecture: game[2] } : { page };
  }
  return undefined;
}

export function parseHash(hash: string): Route {
  const [rawPath = '', query = ''] = hash.split('?');
  const path = rawPath.replace(/^#\/?/, '').replace(/\/+$/, '');
  if (path === '') return { name: 'subjects' };
  if (path === 'verilog') return { name: 'verilog' };
  if (path === 'stages') return { name: 'stages' };
  if (path === 'free') return { name: 'free' };
  if (path === 'guide') return { name: 'guide' };
  if (path === 'ds') return { name: 'ds' };
  if (path === 'health') return { name: 'health' };
  if (path === 'ui') return { name: 'ui' }; // 컴포넌트 보기 (개발용, 메뉴에 없다)
  const mj = parseMj(path);
  if (mj) {
    const fx = queryNumber(query, 'fx', '\\d+');
    return fx === undefined ? { name: 'mj', view: mj } : { name: 'mj', view: mj, fx };
  }
  const zone = /^stages\/(\d+)$/.exec(path);
  if (zone?.[1]) return { name: 'stages', zone: Number(zone[1]) };
  const play = /^play\/([A-Za-z0-9_-]+)$/.exec(path);
  if (play?.[1]) {
    const ms = queryNumber(query, 'ms', '\\d+(?:\\.\\d+)?');
    return ms === undefined ? { name: 'play', id: play[1] } : { name: 'play', id: play[1], ms };
  }
  const unit = /^ds\/([A-Za-z0-9_-]+)$/.exec(path);
  if (unit?.[1]) {
    const step = queryNumber(query, 'step', '\\d+');
    return step === undefined || step < 1 ? { name: 'dsUnit', id: unit[1] } : { name: 'dsUnit', id: unit[1], step };
  }
  return { name: 'notFound' };
}
