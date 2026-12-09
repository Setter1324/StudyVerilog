import { describe, expect, it } from 'vitest';
import { answerText, gradeQuiz } from '../src/ds/quiz';
import { rng } from '../src/fx/random';
import { levelOf } from '../src/mj/learn';
import { termKey, type QStats } from '../src/mj/progress';
import {
  allItems,
  buildDeck,
  buildMatch,
  buildSession,
  deckAnswer,
  EXAM_SIZE,
  findTerm,
  MATCH_PAIRS,
  matchDone,
  MIX_SIZE,
  nextPart,
  pickTile,
  retrySession,
  shuffleChoices,
} from '../src/mj/session';
import type { MjLecture, MjQuiz } from '../src/mj/types';

const files = import.meta.glob<MjLecture>('../content/mj/lectures/*.json', { eager: true, import: 'default' });
const REAL = Object.values(files).sort((a, b) => a.no - b.no);

const choice = (prompt: string, answer = 0): MjQuiz => ({ kind: 'choice', prompt, choices: ['가', '나', '다', '라'], answer, why: '이유' });

/** 작은 강의 둘: m13(파트 둘, 문제 3+2), m14(파트 하나, 문제 4) */
const L13: MjLecture = {
  id: 'm13',
  no: 13,
  title: '십삼',
  topics: '',
  parts: [
    { id: 'm13-1', title: '하나', notes: ['a'], quiz: [choice('q1'), choice('q2', 2), { kind: 'choice', prompt: 'q3', choices: ['O', 'X'], answer: 1, why: '' }] },
    { id: 'm13-2', title: '둘', notes: ['a'], quiz: [{ kind: 'number', prompt: 'q4', answer: 57, why: '' }, { kind: 'text', prompt: 'q5', answer: ['답'], hint: 'ㄷ', why: '' }] },
  ],
  terms: [
    { ja: '終身雇用', yomi: 'しゅうしんこよう', ko: '종신고용' },
    { ja: 'サラリーマン', ko: '샐러리맨' },
    { ja: '核家族', yomi: 'かくかぞく', ko: '핵가족', note: '부부와 아이' },
  ],
};
const L14: MjLecture = {
  id: 'm14',
  no: 14,
  title: '십사',
  topics: '',
  parts: [{ id: 'm14-1', title: '셋', notes: ['a'], quiz: [choice('q6', 1), choice('q7', 3), choice('q8'), choice('q9', 2)] }],
  terms: [
    { ja: '琉球', yomi: 'りゅうきゅう', ko: '류큐' },
    // 다른 강의에 같은 표기가 또 나온다
    { ja: 'サラリーマン', ko: '봉급 생활자' },
  ],
};
const ALL = [L13, L14];

describe('한 번 풀기 만들기', () => {
  it('모든 문제에 이름을 붙인다', () => {
    const items = allItems(ALL);
    expect(items.map((it) => it.key)).toEqual(['m13-1:0', 'm13-1:1', 'm13-1:2', 'm13-2:0', 'm13-2:1', 'm14-1:0', 'm14-1:1', 'm14-1:2', 'm14-1:3']);
    expect(items[3]).toMatchObject({ lecture: L13, part: L13.parts[1] });
    expect(items[3]!.q).toBe(L13.parts[1]!.quiz[0]);
  });

  it('보기를 섞어도 정답은 그대로다', () => {
    const q = choice('q', 2);
    for (let seed = 1; seed <= 20; seed++) {
      const mixed = shuffleChoices(q, rng(seed));
      if (mixed.kind !== 'choice' || q.kind !== 'choice') throw new Error('choice여야 한다');
      expect([...mixed.choices].sort()).toEqual([...q.choices].sort());
      expect(mixed.choices[mixed.answer]).toBe(q.choices[q.answer]);
      expect(gradeQuiz(mixed, mixed.answer)).toBe(true);
    }
    // 스무 번 가운데 적어도 한 번은 자리가 바뀐다
    expect(Array.from({ length: 20 }, (_, i) => shuffleChoices(q, rng(i + 1))).some((m) => m.kind === 'choice' && m.answer !== 2)).toBe(true);
    // 원래 문제는 바뀌지 않는다
    expect(q).toEqual(choice('q', 2));
  });

  it('O/X와 다른 유형은 섞지 않는다', () => {
    const ox = L13.parts[0]!.quiz[2]!;
    const num = L13.parts[1]!.quiz[0]!;
    for (let seed = 1; seed <= 10; seed++) {
      expect(shuffleChoices(ox, rng(seed))).toBe(ox);
      expect(shuffleChoices(num, rng(seed))).toBe(num);
    }
  });

  it('파트는 문제를 적힌 순서 그대로 내고 보기만 섞는다', () => {
    const s = buildSession('m13-1', ALL, {}, rng(1))!;
    expect(s).toMatchObject({ mode: 'part', scope: 'm13-1', title: '하나', sub: '13강 · 파트 1' });
    expect(s.items.map((it) => it.key)).toEqual(['m13-1:0', 'm13-1:1', 'm13-1:2']);
    // 문제 글과 정답의 글은 그대로다
    s.items.forEach((it, i) => {
      const from = L13.parts[0]!.quiz[i]!;
      expect(it.q.prompt).toBe(from.prompt);
      expect(answerText(it.q)).toBe(answerText(from));
    });
    // 씨앗에 따라 고르기 문제의 보기 자리가 바뀐다
    const first = L13.parts[0]!.quiz[0]!;
    if (first.kind !== 'choice') throw new Error('첫 문제는 choice여야 한다');
    const seats = new Set(
      Array.from({ length: 20 }, (_, i) => {
        const q = buildSession('m13-1', ALL, {}, rng(i + 1))!.items[0]!.q;
        return q.kind === 'choice' ? q.answer : -1;
      }),
    );
    expect(seats.size).toBeGreaterThan(1);
    expect(buildSession('m13-2', ALL, {}, rng(1))!.sub).toBe('13강 · 파트 2');
  });

  it('강의 전체는 그 강의의 문제를 모두 섞어서 낸다', () => {
    const s = buildSession('m13', ALL, {}, rng(4))!;
    expect(s.mode).toBe('lecture');
    expect(s.title).toBe('13강 전체 5문제');
    expect(s.items.map((it) => it.key).sort()).toEqual(['m13-1:0', 'm13-1:1', 'm13-1:2', 'm13-2:0', 'm13-2:1']);
    expect(buildSession('m13', ALL, {}, rng(4))!.items.map((it) => it.key)).toEqual(s.items.map((it) => it.key));
  });

  it('무작위는 아직 못 맞힌 문제를 먼저 낸다', () => {
    const stats: QStats = {};
    // 아홉 문제 가운데 여섯을 맞혔다
    for (const key of ['m13-1:0', 'm13-1:1', 'm13-2:0', 'm14-1:0', 'm14-1:1', 'm14-1:2']) stats[key] = { ok: 1, no: 0, last: 'ok' };
    stats['m13-1:2'] = { ok: 0, no: 2, last: 'no' };
    for (let seed = 1; seed <= 10; seed++) {
      const s = buildSession('mix', ALL, stats, rng(seed))!;
      expect(s.mode).toBe('mix');
      expect(s.items).toHaveLength(9);
      expect(new Set(s.items.map((it) => it.key)).size).toBe(9);
      expect(s.items.slice(0, 3).map((it) => it.key).sort()).toEqual(['m13-1:2', 'm13-2:1', 'm14-1:3']);
    }
    expect(buildSession('mix', ALL, {}, rng(1))!.title).toBe('무작위 9문제');
  });

  it('오답 노트는 마지막에 틀린 문제만 낸다', () => {
    const stats: QStats = {
      'm13-1:1': { ok: 0, no: 1, last: 'no' },
      'm14-1:2': { ok: 1, no: 1, last: 'no' },
      'm13-2:0': { ok: 1, no: 1, last: 'ok' },
    };
    const s = buildSession('review', ALL, stats, rng(1))!;
    expect(s.mode).toBe('review');
    expect(s.items.map((it) => it.key).sort()).toEqual(['m13-1:1', 'm14-1:2']);
    expect(s.sub).toBe('틀린 문제 2개');
    expect(buildSession('review', ALL, {}, rng(1))!.items).toEqual([]);
  });

  it('모르는 범위면 null이다', () => {
    expect(buildSession('m99', ALL, {}, rng(1))).toBeNull();
    expect(buildSession('m13-9', ALL, {}, rng(1))).toBeNull();
    expect(buildSession('', ALL, {}, rng(1))).toBeNull();
  });

  it('오답 노트는 강의 하나로 좁힐 수 있다', () => {
    const stats: QStats = { 'm13-1:0': { ok: 0, no: 1, last: 'no' }, 'm13-2:1': { ok: 0, no: 1, last: 'no' }, 'm14-1:2': { ok: 0, no: 1, last: 'no' } };
    expect(buildSession('review', ALL, stats, rng(1))!.items).toHaveLength(3);
    const one = buildSession('review:m13', ALL, stats, rng(1))!;
    expect(one).toMatchObject({ mode: 'review', title: '13강 오답 노트' });
    expect(one.items.map((it) => it.key).sort()).toEqual(['m13-1:0', 'm13-2:1']);
    expect(buildSession('review:m99', ALL, stats, rng(1))).toBeNull();
  });

  it('오늘 복습은 물을 날이 된 문제만 낸다', () => {
    const stats: QStats = {
      'm13-1:0': { ok: 1, no: 0, last: 'ok', box: 1, due: '2026-12-10' },
      'm14-1:3': { ok: 0, no: 1, last: 'no', box: 0, due: '2026-12-09' },
      'm13-2:0': { ok: 1, no: 0, last: 'ok', box: 2, due: '2026-12-17' },
    };
    const s = buildSession('due', ALL, stats, rng(1), '2026-12-10')!;
    expect(s.mode).toBe('due');
    expect(s.items.map((it) => it.key).sort()).toEqual(['m13-1:0', 'm14-1:3']);
    expect(buildSession('due', ALL, stats, rng(1), '2026-12-01')!.items).toEqual([]);
  });

  it('틀린 문제만 다시 푼다', () => {
    const from = buildSession('m13-1', ALL, {}, rng(1))!;
    const again = retrySession(from, ['m13-1:2', 'm13-1:0'], rng(2));
    expect(again).toMatchObject({ mode: 'retry', scope: 'm13-1', sub: '하나' });
    expect(again.items.map((it) => it.key).sort()).toEqual(['m13-1:0', 'm13-1:2']);
    expect(retrySession(from, [], rng(2)).items).toEqual([]);
  });

  it('다음 파트는 강의를 넘어간다', () => {
    expect(nextPart(ALL, 'm13-1')).toBe('m13-2');
    expect(nextPart(ALL, 'm13-2')).toBe('m14-1');
    expect(nextPart(ALL, 'm14-1')).toBeUndefined();
    expect(nextPart(ALL, 'm99-1')).toBeUndefined();
  });
});

describe('실제 강의로 만든 한 번 풀기', () => {
  const total = allItems(REAL).length;

  it('무작위는 10문제, 모의고사는 20문제다', () => {
    expect(total).toBeGreaterThanOrEqual(EXAM_SIZE);
    for (let seed = 1; seed <= 5; seed++) {
      const mix = buildSession('mix', REAL, {}, rng(seed))!;
      expect(mix.items).toHaveLength(MIX_SIZE);
      expect(new Set(mix.items.map((it) => it.key)).size).toBe(MIX_SIZE);
      const exam = buildSession('exam', REAL, {}, rng(seed))!;
      expect(exam.items).toHaveLength(EXAM_SIZE);
      expect(new Set(exam.items.map((it) => it.key)).size).toBe(EXAM_SIZE);
      expect(exam.title).toBe(`모의고사 ${EXAM_SIZE}문제`);
    }
  });

  it('모의고사는 모든 강의에서 고르게 낸다', () => {
    const each = Math.floor(EXAM_SIZE / REAL.length);
    for (let seed = 1; seed <= 5; seed++) {
      const exam = buildSession('exam', REAL, {}, rng(seed))!;
      for (const l of REAL) {
        const n = exam.items.filter((it) => it.lecture.id === l.id).length;
        expect(n).toBeGreaterThanOrEqual(Math.min(each, l.parts.reduce((m, p) => m + p.quiz.length, 0)));
        expect(n).toBeLessThanOrEqual(each + 1);
      }
    }
  });

  it('모의고사의 난이도는 쉬움:보통:어려움이 2:1:1이다', () => {
    for (let seed = 1; seed <= 5; seed++) {
      const exam = buildSession('exam', REAL, {}, rng(seed))!;
      const n = (lv: number) => exam.items.filter((it) => levelOf(it.q) === lv).length;
      expect([n(1), n(2), n(3)]).toEqual([EXAM_SIZE / 2, EXAM_SIZE / 4, EXAM_SIZE / 4]);
    }
    // 어떤 난이도가 모자라면 다른 난이도로 채운다
    const easyOnly = buildSession('exam', ALL, {}, rng(1))!;
    expect(easyOnly.items.length).toBe(allItems(ALL).length);
  });

  it('섞은 보기로도 정답이 맞는다', () => {
    const exam = buildSession('exam', REAL, {}, rng(9))!;
    for (const it of exam.items) {
      if (it.q.kind === 'choice') expect(gradeQuiz(it.q, it.q.answer)).toBe(true);
    }
  });

  it('모든 파트와 강의로 한 번 풀기를 만들 수 있다', () => {
    for (const l of REAL) {
      expect(buildSession(l.id, REAL, {}, rng(1))!.items.length).toBe(l.parts.reduce((n, p) => n + p.quiz.length, 0));
      for (const p of l.parts) expect(buildSession(p.id, REAL, {}, rng(1))!.items.length).toBe(p.quiz.length);
    }
  });

  it('강의마다 짝 맞추기 한 판(여섯 쌍)을 만들 수 있다', () => {
    for (const l of REAL) {
      const game = buildMatch(l.terms, rng(1));
      expect(game.tiles).toHaveLength(MATCH_PAIRS * 2);
    }
  });
});

describe('짝 맞추기', () => {
  const terms = [...L13.terms, ...L14.terms];

  it('같은 표기나 같은 뜻이 한 판에 두 번 나오지 않는다', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const game = buildMatch(terms, rng(seed));
      // 낱말 다섯 가운데 サラリーマン이 두 번이라 네 쌍이 된다
      expect(game.tiles).toHaveLength(8);
      const ja = game.tiles.filter((t) => t.side === 'ja');
      const ko = game.tiles.filter((t) => t.side === 'ko');
      expect(new Set(ja.map((t) => t.text)).size).toBe(4);
      expect(new Set(ko.map((t) => t.text)).size).toBe(4);
      expect(game.tiles.map((t) => t.id)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
      for (const t of ja) expect(ko.filter((k) => k.pair === t.pair)).toHaveLength(1);
    }
  });

  it('읽는 법은 일본어 조각에만 붙는다', () => {
    const game = buildMatch(L13.terms, rng(1));
    const tile = (text: string) => game.tiles.find((t) => t.text === text)!;
    expect(tile('終身雇用').yomi).toBe('しゅうしんこよう');
    expect(tile('サラリーマン').yomi).toBeUndefined();
    expect(tile('종신고용').yomi).toBeUndefined();
  });

  it('짝을 맞추면 남고, 틀리면 틀린 횟수가 는다', () => {
    let game = buildMatch(L13.terms, rng(1), 3);
    const of = (side: 'ja' | 'ko', pair: number) => game.tiles.find((t) => t.side === side && t.pair === pair)!.id;

    game = pickTile(game, of('ja', 0));
    expect(game.picked).toBe(of('ja', 0));
    // 같은 조각을 다시 누르면 고른 것이 풀린다
    game = pickTile(game, of('ja', 0));
    expect(game.picked).toBeNull();
    // 같은 쪽을 누르면 고른 것이 바뀐다
    game = pickTile(pickTile(game, of('ja', 0)), of('ja', 1));
    expect(game.picked).toBe(of('ja', 1));
    expect(game.misses).toBe(0);
    // 틀린 짝
    game = pickTile(game, of('ko', 2));
    expect(game).toMatchObject({ picked: null, misses: 1, matched: [], wrong: [of('ja', 1), of('ko', 2)] });
    // 다음에 누르면 틀린 표시가 지워진다
    game = pickTile(game, of('ko', 2));
    expect(game.wrong).toBeNull();
    // 뜻을 먼저 눌러도 된다
    game = pickTile(game, of('ja', 2));
    expect(game).toMatchObject({ picked: null, misses: 1, matched: [2] });
    // 맞춘 조각은 눌러도 그대로다
    expect(pickTile(game, of('ja', 2))).toBe(game);
    expect(matchDone(game)).toBe(false);
    game = pickTile(pickTile(game, of('ja', 0)), of('ko', 0));
    game = pickTile(pickTile(game, of('ko', 1)), of('ja', 1));
    expect(game.matched).toEqual([2, 0, 1]);
    expect(matchDone(game)).toBe(true);
    // 없는 조각
    expect(pickTile(game, 99)).toBe(game);
  });

  it('낱말이 없으면 판이 비고 끝난 것으로 치지 않는다', () => {
    const game = buildMatch([], rng(1));
    expect(game.tiles).toEqual([]);
    expect(matchDone(game)).toBe(false);
  });
});

describe('낱말 카드', () => {
  it('아는 낱말은 빼고 더미를 만든다', () => {
    const deck = buildDeck(ALL, { [termKey('m13', '核家族')]: true }, rng(1));
    expect(deck.total).toBe(4);
    expect([...deck.queue].sort()).toEqual(['m13:サラリーマン', 'm13:終身雇用', 'm14:サラリーマン', 'm14:琉球'].sort());
    expect(buildDeck([L13], {}, rng(1)).total).toBe(3);
    expect(buildDeck([], {}, rng(1))).toEqual({ queue: [], total: 0, known: 0, again: 0 });
  });

  it('알면 빼고 모르면 맨 뒤로 돌린다', () => {
    let deck = buildDeck([L13], {}, rng(1));
    const [a, b, c] = deck.queue;
    deck = deckAnswer(deck, false);
    expect(deck).toMatchObject({ queue: [b, c, a], known: 0, again: 1, total: 3 });
    deck = deckAnswer(deck, true);
    expect(deck).toMatchObject({ queue: [c, a], known: 1, again: 1 });
    deck = deckAnswer(deckAnswer(deck, true), true);
    expect(deck).toMatchObject({ queue: [], known: 3, again: 1, total: 3 });
    // 빈 더미에서는 아무 일도 없다
    expect(deckAnswer(deck, true)).toBe(deck);
  });

  it('이름으로 낱말과 강의를 찾는다', () => {
    expect(findTerm(ALL, 'm14:サラリーマン')).toEqual({ term: L14.terms[1], lecture: L14 });
    expect(findTerm(ALL, 'm13:サラリーマン')?.term.ko).toBe('샐러리맨');
    expect(findTerm(ALL, 'm13:없는말')).toBeUndefined();
  });
});
