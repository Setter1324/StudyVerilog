import { describe, expect, it } from 'vitest';
import {
  addDay,
  addDays,
  addStat,
  darumaEyes,
  dayOf,
  dueKeys,
  lectureCount,
  lectureIdOf,
  lectureStars,
  partCount,
  pickResume,
  qKey,
  reviewKeys,
  starsFor,
  streak,
  subjectCount,
  subjectStars,
  termKey,
  type QStats,
} from '../src/mj/progress';
import type { MjLectureMeta } from '../src/mj/types';

const lecture = (no: number, quiz: number[]): MjLectureMeta => ({
  id: `m${no}`,
  no,
  title: `${no}강`,
  topics: '',
  parts: quiz.map((n, i) => ({ id: `m${no}-${i + 1}`, title: `파트 ${i + 1}`, quiz: n })),
  terms: 0,
  essays: 0,
});

const L13 = lecture(13, [3, 2]);
const L14 = lecture(14, [2]);
const ALL = [L13, L14];

describe('미디어일본어 진행도', () => {
  it('문제와 낱말의 이름', () => {
    expect(qKey('m13-1', 4)).toBe('m13-1:4');
    expect(termKey('m13', '終身雇用')).toBe('m13:終身雇用');
    expect(lectureIdOf('m13-2')).toBe('m13');
    expect(lectureIdOf('m13')).toBe('m13');
  });

  it('첫 답을 기록에 더한다', () => {
    expect(addStat(undefined, true)).toEqual({ ok: 1, no: 0, last: 'ok' });
    expect(addStat(undefined, false)).toEqual({ ok: 0, no: 1, last: 'no' });
    expect(addStat({ ok: 1, no: 2, last: 'no' }, true)).toEqual({ ok: 2, no: 2, last: 'ok' });
    expect(addStat({ ok: 2, no: 0, last: 'ok' }, false)).toEqual({ ok: 2, no: 1, last: 'no' });
  });

  it('간격 복습: 틀리면 내일, 맞힐 때마다 3일, 7일, 14일, 30일 뒤에 다시 묻는다', () => {
    const today = '2026-12-30';
    expect(addStat(undefined, false, today)).toEqual({ ok: 0, no: 1, last: 'no', box: 0, due: '2026-12-31' });
    expect(addStat(undefined, true, today)).toMatchObject({ box: 1, due: '2027-01-02' });
    expect(addStat({ ok: 1, no: 0, last: 'ok', box: 1, due: today }, true, today)).toMatchObject({ box: 2, due: '2027-01-06' });
    expect(addStat({ ok: 3, no: 0, last: 'ok', box: 4, due: today }, true, today)).toMatchObject({ box: 4, due: '2027-01-29' });
    expect(addStat({ ok: 3, no: 0, last: 'ok', box: 3, due: today }, false, today)).toMatchObject({ box: 0, due: '2026-12-31' });
    // 간격 복습 전의 기록(due가 없다)도 이어서 센다
    expect(addStat({ ok: 2, no: 1, last: 'ok' }, true, today)).toMatchObject({ ok: 3, box: 1 });
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('오늘 복습은 물을 날이 된 문제를 오래 밀린 것부터 낸다', () => {
    const stats: QStats = {
      'm13-1:0': { ok: 1, no: 0, last: 'ok', box: 1, due: '2026-12-10' },
      'm13-1:1': { ok: 0, no: 1, last: 'no', box: 0, due: '2026-12-08' },
      'm13-2:0': { ok: 1, no: 0, last: 'ok', box: 1, due: '2026-12-11' },
      // 간격 복습 전의 기록과 목록에 없는 문제는 빠진다
      'm14-1:0': { ok: 0, no: 1, last: 'no' },
      'm14-1:9': { ok: 0, no: 1, last: 'no', box: 0, due: '2026-12-01' },
    };
    expect(dueKeys(ALL, stats, '2026-12-10')).toEqual(['m13-1:1', 'm13-1:0']);
    expect(dueKeys(ALL, stats, '2026-12-07')).toEqual([]);
  });

  it('한 번이라도 맞힌 문제를 센다', () => {
    const stats: QStats = {
      'm13-1:0': { ok: 1, no: 0, last: 'ok' },
      'm13-1:1': { ok: 0, no: 2, last: 'no' },
      // 맞힌 적이 있으면 마지막에 틀렸어도 맞힌 문제다
      'm13-2:1': { ok: 1, no: 1, last: 'no' },
      'm14-1:0': { ok: 3, no: 0, last: 'ok' },
      // 목록에 없는 문제는 세지 않는다
      'm13-1:9': { ok: 1, no: 0, last: 'ok' },
      'm99-1:0': { ok: 1, no: 0, last: 'ok' },
    };
    expect(partCount(L13.parts[0]!, stats)).toEqual({ done: 1, total: 3 });
    expect(lectureCount(L13, stats)).toEqual({ done: 2, total: 5 });
    expect(subjectCount(ALL, stats)).toEqual({ done: 3, total: 7 });
    expect(subjectCount(ALL, {})).toEqual({ done: 0, total: 7 });
    expect(subjectCount([], stats)).toEqual({ done: 0, total: 0 });
  });

  it('별은 파트마다 3개까지다', () => {
    const stars = { 'm13-1': 3, 'm13-2': 1, 'm99-1': 3 };
    expect(lectureStars(L13, stars)).toEqual({ done: 4, total: 6 });
    expect(lectureStars(L14, stars)).toEqual({ done: 0, total: 3 });
    expect(subjectStars(ALL, stars)).toEqual({ done: 4, total: 9 });
  });

  it('한 번에 모두 맞히면 별 3개, 70% 이상이면 2개, 끝까지 풀면 1개', () => {
    expect(starsFor(10, 10)).toBe(3);
    expect(starsFor(9, 10)).toBe(2);
    expect(starsFor(7, 10)).toBe(2);
    expect(starsFor(6, 10)).toBe(1);
    expect(starsFor(0, 10)).toBe(1);
    expect(starsFor(0, 0)).toBe(0);
    expect(starsFor(1, 1)).toBe(3);
  });

  it('오답 노트는 가장 최근의 첫 답이 틀린 문제다', () => {
    const stats: QStats = {
      'm13-1:0': { ok: 1, no: 0, last: 'ok' },
      'm13-1:2': { ok: 0, no: 1, last: 'no' },
      'm14-1:1': { ok: 2, no: 1, last: 'no' },
      // 틀렸다가 다시 맞히면 빠진다
      'm13-2:0': { ok: 1, no: 1, last: 'ok' },
      // 목록에 없는 문제(문제 수가 줄었다)
      'm14-1:7': { ok: 0, no: 1, last: 'no' },
    };
    expect(reviewKeys(ALL, stats)).toEqual(['m13-1:2', 'm14-1:1']);
    expect(reviewKeys(ALL, {})).toEqual([]);
  });

  it('날짜는 사용자의 시계로 적는다', () => {
    expect(dayOf(new Date(2026, 11, 9, 23, 59))).toBe('2026-12-09');
    expect(dayOf(new Date(2027, 0, 1, 0, 0))).toBe('2027-01-01');
  });

  it('공부한 날을 더한다', () => {
    expect(addDay([], '2026-12-09')).toEqual(['2026-12-09']);
    const days = ['2026-12-08', '2026-12-09'];
    expect(addDay(days, '2026-12-09')).toBe(days);
    expect(addDay(['2026-12-09'], '2026-12-07')).toEqual(['2026-12-07', '2026-12-09']);
    const many = Array.from({ length: 400 }, (_, i) => dayOf(new Date(2025, 0, 1 + i)));
    const next = addDay(many, '2026-12-09');
    expect(next).toHaveLength(400);
    expect(next[399]).toBe('2026-12-09');
    expect(next[0]).toBe(many[1]);
  });

  it('며칠 이어서 공부했는지 센다', () => {
    expect(streak([], '2026-12-09')).toBe(0);
    expect(streak(['2026-12-09'], '2026-12-09')).toBe(1);
    expect(streak(['2026-12-07', '2026-12-08', '2026-12-09'], '2026-12-09')).toBe(3);
    // 오늘은 아직 안 했어도 어제까지 이어졌으면 끊기지 않았다
    expect(streak(['2026-12-07', '2026-12-08'], '2026-12-09')).toBe(2);
    // 하루를 건너뛰면 끊긴다
    expect(streak(['2026-12-06', '2026-12-07'], '2026-12-09')).toBe(0);
    expect(streak(['2026-12-05', '2026-12-07', '2026-12-08'], '2026-12-08')).toBe(2);
    // 달과 해를 넘어간다
    expect(streak(['2026-11-30', '2026-12-01'], '2026-12-01')).toBe(2);
    expect(streak(['2026-12-31', '2027-01-01'], '2027-01-01')).toBe(2);
  });

  it('이어서 풀 파트를 고른다', () => {
    const index = { lectures: ALL };
    // 처음: 첫 강의의 첫 파트
    expect(pickResume(index, {}, null)).toMatchObject({ part: 'm13-1', lecture: L13, firstVisit: true, allDone: false });
    // 마지막으로 연 강의에서 별이 없는 첫 파트
    expect(pickResume(index, { 'm13-1': 2 }, 'm13')).toMatchObject({ part: 'm13-2', firstVisit: false, allDone: false });
    expect(pickResume(index, {}, 'm14')).toMatchObject({ part: 'm14-1', lecture: L14, firstVisit: true });
    // 그 강의를 다 했으면 뒤의 강의로
    expect(pickResume(index, { 'm13-1': 1, 'm13-2': 1 }, 'm13')).toMatchObject({ part: 'm14-1', allDone: false });
    // 뒤에 없으면 앞에서 찾는다
    expect(pickResume(index, { 'm14-1': 3 }, 'm14')).toMatchObject({ part: 'm13-1', allDone: false });
    // 모두 끝냈으면 별이 가장 적은 파트(같으면 앞의 것)
    expect(pickResume(index, { 'm13-1': 3, 'm13-2': 2, 'm14-1': 2 }, 'm14')).toMatchObject({ part: 'm13-2', allDone: true, firstVisit: false });
    // 없는 강의를 마지막으로 열었다고 적혀 있어도 된다
    expect(pickResume(index, {}, 'm99')).toMatchObject({ part: 'm13-1' });
    expect(pickResume({ lectures: [] }, {}, null)).toEqual({ part: undefined, lecture: undefined, firstVisit: true, allDone: false });
  });

  it('다루마의 눈은 시작하면 하나, 다 맞히면 둘', () => {
    expect(darumaEyes({ done: 0, total: 7 })).toBe(0);
    expect(darumaEyes({ done: 1, total: 7 })).toBe(1);
    expect(darumaEyes({ done: 7, total: 7 })).toBe(2);
    expect(darumaEyes({ done: 0, total: 0 })).toBe(0);
  });
});
