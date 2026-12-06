import { describe, expect, it } from 'vitest';
import lecturesJson from '../content/ds/lectures.json';
import { deltaText, memAt, memRows } from '../src/ds/mem';
import { codeCount, codeNo, isCodeId, lectureCount, lectureOf, lectureOfCode, nextCode, nextUnit, pickResume, subjectCount, unitNo, unitOrder } from '../src/ds/progress';
import type { DsLecture } from '../src/ds/types';

// 데이터 구조 과목의 진행도와 메모리 칸 (최종계획서 17.2)
const L = (no: number, units: string[]): DsLecture => ({ id: `d0${no}`, no, title: `강의 ${no}`, topics: 't', exam: 'final', units });
const lectures = [L(1, []), L(2, ['d02-01', 'd02-02']), L(3, []), L(4, ['d04-01'])];

describe('진행도', () => {
  it('강의와 과목의 끝낸 단원 수', () => {
    const done = { 'd02-01': true, 'd04-01': true, 'd99-01': true } as const;
    expect(lectureCount(lectures[1]!, done)).toEqual({ done: 1, total: 2 });
    expect(lectureCount(lectures[0]!, done)).toEqual({ done: 0, total: 0 });
    // 목록에 없는 단원은 세지 않는다
    expect(subjectCount(lectures, done)).toEqual({ done: 2, total: 3 });
    expect(subjectCount(lectures, {})).toEqual({ done: 0, total: 3 });
  });

  it('푸는 순서와 다음 단원: 단원이 없는 강의는 건너뛴다', () => {
    expect(unitOrder(lectures)).toEqual(['d02-01', 'd02-02', 'd04-01']);
    expect(nextUnit(lectures, 'd02-01')).toBe('d02-02');
    expect(nextUnit(lectures, 'd02-02')).toBe('d04-01');
    expect(nextUnit(lectures, 'd04-01')).toBeUndefined();
    expect(nextUnit(lectures, 'nope')).toBeUndefined();
    expect(lectureOf(lectures, 'd04-01')?.no).toBe(4);
    expect(lectureOf(lectures, 'nope')).toBeUndefined();
  });

  it('단원 번호', () => {
    expect(unitNo('d09-04')).toBe('9-4');
    expect(unitNo('d17-12')).toBe('17-12');
    expect(unitNo('x')).toBe('x');
  });
});

describe('이어서 할 단원', () => {
  it('처음이면 첫 단원', () => {
    expect(pickResume(lectures, null, {})).toEqual({ unit: 'd02-01', firstVisit: true, allDone: false });
  });

  it('마지막으로 연 단원을 못 끝냈으면 그 단원', () => {
    expect(pickResume(lectures, 'd02-02', { 'd02-01': true })).toEqual({ unit: 'd02-02', firstVisit: false, allDone: false });
  });

  it('끝냈으면 그 뒤의 안 끝낸 단원, 뒤에 없으면 앞의 안 끝낸 단원', () => {
    expect(pickResume(lectures, 'd02-01', { 'd02-01': true }).unit).toBe('d02-02');
    expect(pickResume(lectures, 'd02-02', { 'd02-01': true, 'd02-02': true }).unit).toBe('d04-01');
    expect(pickResume(lectures, 'd04-01', { 'd04-01': true }).unit).toBe('d02-01');
  });

  it('모두 끝냈으면 마지막으로 연 단원을 다시 본다', () => {
    const all = { 'd02-01': true, 'd02-02': true, 'd04-01': true } as const;
    expect(pickResume(lectures, 'd02-02', all)).toEqual({ unit: 'd02-02', firstVisit: false, allDone: true });
  });

  it('열었던 단원이 목록에서 빠졌으면 안 끝낸 첫 단원', () => {
    expect(pickResume(lectures, 'd09-99', { 'd02-01': true })).toEqual({ unit: 'd02-02', firstVisit: false, allDone: false });
  });

  it('단원이 하나도 없으면 갈 곳이 없다', () => {
    expect(pickResume([L(1, [])], null, {}).unit).toBeUndefined();
  });

  it('실제 목록: 처음이면 단원이 있는 첫 강의의 첫 단원', () => {
    const real = lecturesJson.lectures as DsLecture[];
    const first = real.find((l) => l.units.length > 0)!.units[0];
    expect(pickResume(real, null, {}).unit).toBe(first);
  });
});

describe('메모리 칸', () => {
  const frames = [{ mem: { struct: 8, extra: 0 } }, { mem: { struct: 12, extra: 2, note: '임시 포인터' } }, {}, { mem: { struct: 12, extra: 0 } }];

  it('그 단계의 칸 수와 앞 단계에서 달라진 만큼', () => {
    expect(memAt(frames, 0)).toEqual({ struct: 8, extra: 0, dStruct: 0, dExtra: 0, max: 14 });
    expect(memAt(frames, 1)).toEqual({ struct: 12, extra: 2, dStruct: 4, dExtra: 2, note: '임시 포인터', max: 14 });
  });

  it('mem이 없는 단계는 null이고, 그다음 단계는 mem이 적힌 가장 가까운 앞 단계와 견준다', () => {
    expect(memAt(frames, 2)).toBeNull();
    expect(memAt(frames, 3)).toMatchObject({ dStruct: 0, dExtra: -2 });
    expect(memAt(frames, 9)).toBeNull();
  });

  it('보일 줄은 그림 전체로 정한다: mem이 없으면 숫자가 없고, 구조가 늘 0이면 그 줄이 없다', () => {
    expect(memRows(frames)).toEqual({ any: true, struct: true });
    expect(memRows([{}, {}])).toEqual({ any: false, struct: false });
    // 탐색처럼 구조가 따로 없는 그림
    expect(memRows([{ mem: { struct: 0, extra: 1 } }, {}, { mem: { struct: 0, extra: 3 } }])).toEqual({ any: true, struct: false });
    // 빈 구조에서 시작해 자라는 그림은 0인 단계에도 줄이 있다
    expect(memRows([{ mem: { struct: 0, extra: 0 } }, { mem: { struct: 4, extra: 0 } }])).toEqual({ any: true, struct: true });
  });

  it('달라진 만큼을 글로', () => {
    expect(deltaText(4)).toBe('+4');
    expect(deltaText(-2)).toBe('−2');
    expect(deltaText(0)).toBe('');
  });
});

describe('2부(코드) 단원', () => {
  const lectures = [
    { id: 'd01', no: 1, title: 'a', topics: 't', exam: 'mid', units: ['d01-01'], code: ['d01-c1', 'd01-c2'] },
    { id: 'd02', no: 2, title: 'b', topics: 't', exam: 'mid', units: ['d02-01'] },
    { id: 'd03', no: 3, title: 'c', topics: 't', exam: 'mid', units: [], code: ['d03-c1'] },
  ] as DsLecture[];

  it('번호와 id를 가린다', () => {
    expect(codeNo('d09-c1')).toBe('9-C1');
    expect(isCodeId('d09-c12')).toBe(true);
    expect(isCodeId('d09-01')).toBe(false);
  });

  it('다음 2부 단원은 강의를 건너 이어지고, 1부 순서와 섞이지 않는다', () => {
    expect(nextCode(lectures, 'd01-c1')).toBe('d01-c2');
    expect(nextCode(lectures, 'd01-c2')).toBe('d03-c1');
    expect(nextCode(lectures, 'd03-c1')).toBeUndefined();
    expect(lectureOfCode(lectures, 'd03-c1')?.id).toBe('d03');
    expect(unitOrder(lectures)).toEqual(['d01-01', 'd02-01']);
  });

  it('2부는 따로 센다', () => {
    const done = { 'd01-c2': true, 'd01-01': true } as const;
    expect(codeCount(lectures[0]!, done)).toEqual({ done: 1, total: 2 });
    expect(codeCount(lectures[1]!, done)).toEqual({ done: 0, total: 0 });
    expect(lectureCount(lectures[0]!, done)).toEqual({ done: 1, total: 1 });
  });
});
