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
});
