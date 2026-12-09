import { describe, expect, it } from 'vitest';
import { rng } from '../src/fx/random';
import { lessonPlan, LEVEL_POINTS, levelOf, neededUnit, pointsFor, rankOf, RANKS } from '../src/mj/learn';
import { decodeShare, encodeShare, mergeShare, shareSummary, type ShareData } from '../src/mj/share';
import { buildSession } from '../src/mj/session';
import type { MjLecture, MjQuiz } from '../src/mj/types';

const files = import.meta.glob<MjLecture>('../content/mj/lectures/*.json', { eager: true, import: 'default' });
const REAL = Object.values(files).sort((a, b) => a.no - b.no);

const choice = (prompt: string, answer: string): MjQuiz => ({ kind: 'choice', prompt, choices: [answer, '다른 것', '또 다른 것', '아무것'], answer: 0, why: '이유' });

describe('난이도와 점수', () => {
  it('level이 있으면 그것을, 없으면 유형으로 정한다', () => {
    expect(levelOf(choice('물음', '답'))).toBe(1);
    expect(levelOf({ kind: 'number', prompt: '몇', answer: 3, why: '' })).toBe(2);
    expect(levelOf({ kind: 'text', prompt: '무엇', answer: ['답'], why: '' })).toBe(3);
    expect(levelOf({ kind: 'order', prompt: '순서', items: ['a', 'b', 'c'], answer: ['a', 'b', 'c'], why: '' })).toBe(2);
    expect(levelOf({ kind: 'order', prompt: '순서', items: ['a', 'b', 'c', 'd', 'e'], answer: ['a', 'b', 'c', 'd', 'e'], why: '' })).toBe(3);
    expect(levelOf({ ...choice('물음', '답'), level: 3 })).toBe(3);
  });

  it('맞히면 난이도 점수, 세 문제 넘게 이어 맞히면 5점을 더 받는다', () => {
    expect(pointsFor(choice('a', 'b'), 1)).toBe(LEVEL_POINTS[1]);
    expect(pointsFor(choice('a', 'b'), 3)).toBe(LEVEL_POINTS[1] + 5);
  });

  it('칭호는 점수를 따라 오르고 다음 칭호까지 남은 점수를 알려 준다', () => {
    expect(rankOf(0)).toEqual({ name: RANKS[0]!.name, next: { name: RANKS[1]!.name, need: RANKS[1]!.at } });
    expect(rankOf(RANKS[1]!.at).name).toBe(RANKS[1]!.name);
    expect(rankOf(1e6).next).toBeUndefined();
  });

  it('실제 문제는 세 난이도에 고루 있다', () => {
    const all = REAL.flatMap((l) => l.parts.flatMap((p) => p.quiz));
    for (const lv of [1, 2, 3] as const) expect(all.filter((q) => levelOf(q) === lv).length).toBeGreaterThan(40);
  });
});

describe('배우며 풀기', () => {
  const part = {
    notes: ['고도성장의 상징은 **3C**였어요.', '오키나와는 1972년에 복귀했어요.', '판다 붐이 일었어요.'],
    timeline: [{ when: '1973', what: '오일 쇼크' }],
    quiz: [choice('오키나와가 복귀한 해는?', '1972년'), choice('고도성장의 상징은?', '3C'), choice('1973년의 사건은?', '오일 쇼크')],
  };

  it('답이 적힌 줄을 찾는다', () => {
    const units = [...part.notes.map((text) => ({ kind: 'note' as const, text })), { kind: 'event' as const, event: part.timeline[0]! }];
    expect(neededUnit(part.quiz[0]!, units)).toBe(1);
    expect(neededUnit(part.quiz[2]!, units)).toBe(3);
  });

  it('필요한 줄까지 읽고 풀며, 모든 줄을 한 번씩 보여 준다', () => {
    const plan = lessonPlan(part);
    expect(plan[0]?.units.length).toBe(2);
    expect(plan[0]?.first).toBe(true);
    expect(plan[1]).toBeUndefined();
    expect(plan[2]?.units.length).toBe(2);
    const shown = plan.flatMap((l) => l?.units ?? []);
    expect(shown.length).toBe(part.notes.length + part.timeline.length);
  });

  it('note가 있으면 찾지 않고 그 줄까지 읽는다', () => {
    // 첫 문제는 답이 적힌 줄(1)이 아니라 적어 둔 줄(2)까지 읽는다
    const plan = lessonPlan({ ...part, quiz: [{ ...part.quiz[0]!, note: 2 }, ...part.quiz.slice(1)] });
    expect(plan[0]?.units.length).toBe(3);
    expect(plan[2]?.units.length).toBe(1);
  });

  it('실제 강의의 모든 파트: 첫 문제 앞에 읽을 것이 있고 정리를 빠짐없이 보여 준다', () => {
    for (const l of REAL)
      for (const p of l.parts) {
        const plan = lessonPlan(p);
        expect(plan[0]?.first, p.id).toBe(true);
        expect(plan.flatMap((x) => x?.units ?? []).length, p.id).toBe(p.notes.length + (p.timeline?.length ?? 0));
      }
  });

  it('learn:<강의>는 파트 순서대로 모든 문제를 내고 읽을 거리를 끼운다', () => {
    const s = buildSession('learn:m13', REAL, {}, rng(1))!;
    const l13 = REAL.find((l) => l.id === 'm13')!;
    expect(s.mode).toBe('learn');
    expect(s.items.map((i) => i.key)).toEqual(l13.parts.flatMap((p) => p.quiz.map((_, i) => `${p.id}:${i}`)));
    expect(s.items.filter((i) => i.lesson?.first).length).toBe(l13.parts.length);
    expect(buildSession('learn:m13-2', REAL, {}, rng(1))!.items.every((i) => i.part.id === 'm13-2')).toBe(true);
    expect(buildSession('learn:m99', REAL, {}, rng(1))).toBeNull();
  });

  it('lv1~lv3은 그 난이도의 문제만 10개 낸다', () => {
    for (const lv of [1, 2, 3] as const) {
      const s = buildSession(`lv${lv}`, REAL, {}, rng(lv))!;
      expect(s.items.length).toBe(10);
      expect(s.items.every((i) => levelOf(i.q) === lv)).toBe(true);
    }
  });
});

describe('기록 옮기기(코드)', () => {
  const data: ShareData = {
    q: { 'm13-1:0': { ok: 2, no: 1, last: 'ok' }, 'm14-3:12': { ok: 0, no: 1, last: 'no' } },
    stars: { 'm13-1': 3 },
    known: { 'm13:終身雇用': true },
    days: ['2026-12-08', '2026-12-09'],
    bestCombo: 7,
    matchBest: { all: 42100 },
    examBest: { ok: 15, total: 20 },
    xp: 340,
  };

  it('코드로 만들고 그대로 되돌린다', async () => {
    const code = await encodeShare(data);
    expect(code.startsWith('MJ1')).toBe(true);
    expect(await decodeShare(`  ${code.slice(0, 20)}\n${code.slice(20)}  `)).toEqual(data);
  });

  /** 줄이지 않은 코드(base64url) */
  const plain = (o: unknown) => 'MJ1J.' + btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

  it('간격 복습(단계, 다음 날)도 옮기고, 그 전의 코드(판 1)도 읽는다', async () => {
    const q: ShareData['q'] = { ...data.q, 'm13-1:0': { ok: 2, no: 1, last: 'ok', box: 2, due: '2026-12-15' } };
    expect((await decodeShare(await encodeShare({ ...data, q }))).q).toEqual(q);
    const v1 = plain({ v: 1, q: { 'm13-1': [[0, 2, 1, 1]] } });
    expect((await decodeShare(v1)).q).toEqual({ 'm13-1:0': { ok: 2, no: 1, last: 'ok' } });
    const v1long = plain({ v: 1, q: { 'm13-1': [[0, 2, 1, 1, 2, 20261215]] } });
    await expect(decodeShare(v1long)).rejects.toThrow('모양');
    const badDay = plain({ v: 2, q: { 'm13-1': [[0, 2, 1, 1, 2, 2026121]] } });
    await expect(decodeShare(badDay)).rejects.toThrow('모양');
  });

  it('모든 문제를 푼 기록도 짧다', async () => {
    const q: ShareData['q'] = {};
    for (const l of REAL) for (const p of l.parts) p.quiz.forEach((_, i) => (q[`${p.id}:${i}`] = { ok: 1, no: i % 3, last: i % 4 ? 'ok' : 'no' }));
    const code = await encodeShare({ ...data, q });
    expect(code.length).toBeLessThan(4000);
    expect((await decodeShare(code)).q).toEqual(q);
  });

  it('잘못된 코드는 우리말로 거절한다', async () => {
    await expect(decodeShare('hello')).rejects.toThrow('미디어일본어 기록 코드가 아니에요');
    await expect(decodeShare('MJ1Z.AAAA')).rejects.toThrow();
    const bad = 'MJ1J.' + btoa(JSON.stringify({ v: 1, q: { 'm13-1': [[0, 1, 0, 5]] } }));
    await expect(decodeShare(bad)).rejects.toThrow('모양');
    const evil = 'MJ1J.' + btoa(JSON.stringify({ v: 1, q: { '__proto__': [[0, 1, 0, 1]] } }));
    await expect(decodeShare(evil)).rejects.toThrow();
  });

  it('합치면 어느 쪽도 잃지 않는다', () => {
    const other: ShareData = {
      q: { 'm13-1:0': { ok: 1, no: 3, last: 'no' }, 'm20-1:2': { ok: 1, no: 0, last: 'ok' } },
      stars: { 'm13-1': 2, 'm20-1': 1 },
      known: { 'm20:在日': true },
      days: ['2026-12-01'],
      bestCombo: 3,
      matchBest: { all: 30000 },
      examBest: { ok: 19, total: 20 },
      xp: 100,
    };
    const m = mergeShare(data, other);
    expect(m.q['m13-1:0']).toEqual({ ok: 2, no: 3, last: 'no' });
    // 간격 복습은 더 많이 푼 쪽을, 그쪽에 없으면 다른 쪽을 따른다
    const plan = { 'm13-1:0': { ok: 1, no: 0, last: 'ok' as const, box: 1, due: '2026-12-12' } };
    expect(mergeShare({ ...data, q: plan }, other).q['m13-1:0']).toEqual({ ok: 1, no: 3, last: 'no', box: 1, due: '2026-12-12' });
    expect(mergeShare(other, { ...data, q: plan }).q['m13-1:0']).toEqual({ ok: 1, no: 3, last: 'no', box: 1, due: '2026-12-12' });
    expect(m.q['m20-1:2']).toBeDefined();
    expect(m.q['m14-3:12']).toBeDefined();
    expect(m.stars).toEqual({ 'm13-1': 3, 'm20-1': 1 });
    expect(Object.keys(m.known).length).toBe(2);
    expect(m.days).toEqual(['2026-12-01', '2026-12-08', '2026-12-09']);
    expect(m.matchBest.all).toBe(30000);
    expect(m.examBest).toEqual({ ok: 19, total: 20 });
    expect(m.xp).toBe(340);
    expect(shareSummary(m)).toMatchObject({ solved: 2, wrong: 2 });
  });
});
