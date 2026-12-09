import { describe, expect, it } from 'vitest';
import { parseHash } from '../src/app/route';

describe('parseHash', () => {
  it('빈 해시와 #/ 는 과목 고르기다', () => {
    expect(parseHash('')).toEqual({ name: 'subjects' });
    expect(parseHash('#/')).toEqual({ name: 'subjects' });
    expect(parseHash('#')).toEqual({ name: 'subjects' });
  });

  it('#/verilog 는 Verilog 첫 화면이다', () => {
    expect(parseHash('#/verilog')).toEqual({ name: 'verilog' });
    expect(parseHash('#/verilog/')).toEqual({ name: 'verilog' });
  });

  it('스테이지 목록과 도감은 주소가 그대로다', () => {
    expect(parseHash('#/stages')).toEqual({ name: 'stages' });
    expect(parseHash('#/guide')).toEqual({ name: 'guide' });
    expect(parseHash('#/free')).toEqual({ name: 'free' });
    expect(parseHash('#/ui')).toEqual({ name: 'ui' });
  });

  it('#/health 는 운동과 건강 퀴즈다', () => {
    expect(parseHash('#/health')).toEqual({ name: 'health' });
    expect(parseHash('#/health/x')).toEqual({ name: 'notFound' });
  });

  it('#/stages/<구역 번호> 는 그 구역의 스테이지 목록이다', () => {
    expect(parseHash('#/stages/1')).toEqual({ name: 'stages', zone: 1 });
    expect(parseHash('#/stages/10/')).toEqual({ name: 'stages', zone: 10 });
    // 없는 구역도 주소는 읽는다. 화면이 전체 목록을 보여 준다
    expect(parseHash('#/stages/99')).toEqual({ name: 'stages', zone: 99 });
    expect(parseHash('#/stages/7?ms=10')).toEqual({ name: 'stages', zone: 7 });
    expect(parseHash('#/stages/abc')).toEqual({ name: 'notFound' });
    expect(parseHash('#/stages/1/2')).toEqual({ name: 'notFound' });
  });

  it('플레이 화면은 스테이지 id를 읽는다', () => {
    expect(parseHash('#/play/v1-04')).toEqual({ name: 'play', id: 'v1-04' });
    expect(parseHash('#/play/v1-04/')).toEqual({ name: 'play', id: 'v1-04' });
  });

  it('?ms=는 대본 위치(개발용)이고 경로와 따로 읽는다', () => {
    expect(parseHash('#/play/v1-04?ms=5400')).toEqual({ name: 'play', id: 'v1-04', ms: 5400 });
    expect(parseHash('#/play/v1-04?x=1&ms=12.5')).toEqual({ name: 'play', id: 'v1-04', ms: 12.5 });
    expect(parseHash('#/play/v1-04?ms=abc')).toEqual({ name: 'play', id: 'v1-04' });
    expect(parseHash('#/stages?ms=10')).toEqual({ name: 'stages' });
  });

  it('#/ds 는 데이터 구조 강의 목록이다', () => {
    expect(parseHash('#/ds')).toEqual({ name: 'ds' });
    expect(parseHash('#/ds/')).toEqual({ name: 'ds' });
    expect(parseHash('#/ds?step=3')).toEqual({ name: 'ds' });
  });

  it('#/ds/<단원 id> 는 단원이다', () => {
    expect(parseHash('#/ds/d09-01')).toEqual({ name: 'dsUnit', id: 'd09-01' });
    expect(parseHash('#/ds/d09-01/')).toEqual({ name: 'dsUnit', id: 'd09-01' });
    expect(parseHash('#/ds/d09-01/extra')).toEqual({ name: 'notFound' });
  });

  it('?step=은 그 단계(1부터)를 그리고 멈추는 개발용 위치다', () => {
    expect(parseHash('#/ds/d09-04?step=2')).toEqual({ name: 'dsUnit', id: 'd09-04', step: 2 });
    expect(parseHash('#/ds/d09-06?x=1&step=12')).toEqual({ name: 'dsUnit', id: 'd09-06', step: 12 });
    expect(parseHash('#/ds/d09-04?step=0')).toEqual({ name: 'dsUnit', id: 'd09-04' });
    expect(parseHash('#/ds/d09-04?step=abc')).toEqual({ name: 'dsUnit', id: 'd09-04' });
    expect(parseHash('#/ds/d09-04?step=1.5')).toEqual({ name: 'dsUnit', id: 'd09-04' });
    // ?ms=는 플레이 화면의 것이다
    expect(parseHash('#/ds/d09-04?ms=100')).toEqual({ name: 'dsUnit', id: 'd09-04' });
  });

  it('모르는 주소는 notFound', () => {
    expect(parseHash('#/play')).toEqual({ name: 'notFound' });
    expect(parseHash('#/nope')).toEqual({ name: 'notFound' });
  });

  it('#/mj 는 미디어일본어 첫 화면이다', () => {
    expect(parseHash('#/mj')).toEqual({ name: 'mj', view: { page: 'home' } });
    expect(parseHash('#/mj/')).toEqual({ name: 'mj', view: { page: 'home' } });
    expect(parseHash('#/mj/photos')).toEqual({ name: 'mj', view: { page: 'photos' } });
  });

  it('#/mj/<강의 id> 는 강의다', () => {
    expect(parseHash('#/mj/m13')).toEqual({ name: 'mj', view: { page: 'lecture', id: 'm13' } });
    expect(parseHash('#/mj/m23/')).toEqual({ name: 'mj', view: { page: 'lecture', id: 'm23' } });
    expect(parseHash('#/mj/m1')).toEqual({ name: 'notFound' });
    expect(parseHash('#/mj/x13')).toEqual({ name: 'notFound' });
    expect(parseHash('#/mj/m13/extra')).toEqual({ name: 'notFound' });
  });

  it('#/mj/quiz/<범위> 는 퀴즈다', () => {
    expect(parseHash('#/mj/quiz/m13-1')).toEqual({ name: 'mj', view: { page: 'quiz', scope: 'm13-1' } });
    expect(parseHash('#/mj/quiz/m13')).toEqual({ name: 'mj', view: { page: 'quiz', scope: 'm13' } });
    for (const scope of ['mix', 'exam', 'review', 'review:m13', 'due', 'lv1', 'lv3']) expect(parseHash(`#/mj/quiz/${scope}`)).toEqual({ name: 'mj', view: { page: 'quiz', scope } });
    expect(parseHash('#/mj/quiz')).toEqual({ name: 'notFound' });
    expect(parseHash('#/mj/quiz/all')).toEqual({ name: 'notFound' });
    expect(parseHash('#/mj/quiz/m13-1-2')).toEqual({ name: 'notFound' });
    expect(parseHash('#/mj/quiz/lv4')).toEqual({ name: 'notFound' });
    expect(parseHash('#/mj/quiz/review:mix')).toEqual({ name: 'notFound' });
  });

  it('#/mj/learn/<강의나 파트> 는 배우며 풀기, wrong과 sync는 오답 모음과 기록 옮기기다', () => {
    expect(parseHash('#/mj/learn/m13')).toEqual({ name: 'mj', view: { page: 'quiz', scope: 'learn:m13' } });
    expect(parseHash('#/mj/learn/m13-2')).toEqual({ name: 'mj', view: { page: 'quiz', scope: 'learn:m13-2' } });
    expect(parseHash('#/mj/learn/mix')).toEqual({ name: 'notFound' });
    expect(parseHash('#/mj/wrong')).toEqual({ name: 'mj', view: { page: 'wrong' } });
    expect(parseHash('#/mj/sync')).toEqual({ name: 'mj', view: { page: 'sync' } });
  });

  it('낱말 카드와 짝 맞추기는 강의를 고를 수 있다', () => {
    expect(parseHash('#/mj/cards')).toEqual({ name: 'mj', view: { page: 'cards' } });
    expect(parseHash('#/mj/cards/m14')).toEqual({ name: 'mj', view: { page: 'cards', lecture: 'm14' } });
    expect(parseHash('#/mj/match')).toEqual({ name: 'mj', view: { page: 'match' } });
    expect(parseHash('#/mj/match/m19')).toEqual({ name: 'mj', view: { page: 'match', lecture: 'm19' } });
    expect(parseHash('#/mj/cards/mix')).toEqual({ name: 'notFound' });
  });

  it('?fx=는 축하 효과의 위치(개발용)다', () => {
    expect(parseHash('#/mj/quiz/m13-1?fx=900')).toEqual({ name: 'mj', view: { page: 'quiz', scope: 'm13-1' }, fx: 900 });
    expect(parseHash('#/mj?fx=0')).toEqual({ name: 'mj', view: { page: 'home' }, fx: 0 });
    expect(parseHash('#/mj?fx=abc')).toEqual({ name: 'mj', view: { page: 'home' } });
    expect(parseHash('#/health?fx=900')).toEqual({ name: 'health' });
  });
});
