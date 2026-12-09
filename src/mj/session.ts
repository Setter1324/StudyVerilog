// 미디어일본어의 "한 번 풀기"를 만든다: 어떤 문제를 어떤 순서로 낼지, 짝 맞추기 판, 낱말 카드 더미. (최종계획서 19장)
// 순수 계산이다. 난수는 밖에서 받는다(같은 씨앗이면 같은 결과라서 테스트와 개발용 주소가 쓴다).
import { shuffle } from '../fx/random.ts';
import { lessonPlan, levelOf, LEVEL_NAME, type Lesson, type Level } from './learn.ts';
import { dayOf, qKey, termKey, type QStats } from './progress.ts';
import type { MjLecture, MjPart, MjQuiz, MjTerm } from './types.ts';

/** 낼 문제 하나 */
export interface Item {
  /** 기록에 쓰는 이름('m13-1:4') */
  key: string;
  q: MjQuiz;
  lecture: MjLecture;
  part: MjPart;
  /** 배우며 풀기: 이 문제 앞에 읽을 정리 */
  lesson?: Lesson;
}

/**
 * part 파트 하나(문제는 적힌 순서 그대로, 별을 준다) · lecture 강의 전체(섞어서) · mix 무작위 · exam 모의고사 ·
 * review 오답 노트 · due 오늘 복습(간격 복습) · retry 방금 틀린 문제 다시 · learn 배우며 풀기(정리를 읽고 바로 푼다) · level 난이도 골라 풀기
 */
export type Mode = 'part' | 'lecture' | 'mix' | 'exam' | 'review' | 'due' | 'retry' | 'learn' | 'level';

export interface Session {
  mode: Mode;
  /** 주소의 범위: 파트 id, 강의 id, 'mix', 'exam', 'review', 'review:<강의 id>', 'due', 'lv1'~'lv3', 'learn:<강의나 파트 id>' */
  scope: string;
  title: string;
  /** 제목 위의 작은 글("13강") */
  sub: string;
  items: Item[];
}

export const MIX_SIZE = 10;
export const EXAM_SIZE = 20;
export const REVIEW_SIZE = 20;

const isOX = (q: MjQuiz) => q.kind === 'choice' && q.choices.length === 2 && q.choices[0] === 'O' && q.choices[1] === 'X';

/** 모든 문제를 강의, 파트, 적힌 순서대로 */
export function allItems(lectures: MjLecture[]): Item[] {
  return lectures.flatMap((lecture) => lecture.parts.flatMap((part) => part.quiz.map((q, i) => ({ key: qKey(part.id, i), q, lecture, part }))));
}

/** 고르기 문제의 보기를 섞는다(자리로 외우지 못하게). O/X와 다른 유형은 그대로 둔다 */
export function shuffleChoices(q: MjQuiz, rand: () => number): MjQuiz {
  if (q.kind !== 'choice' || isOX(q)) return q;
  const order = shuffle(
    q.choices.map((_, i) => i),
    rand,
  );
  return { ...q, choices: order.map((i) => q.choices[i]!), answer: order.indexOf(q.answer) };
}

/** 모의고사의 난이도 몫(쉬움:보통:어려움 = 2:1:1) */
const EXAM_SHARE: Record<Level, number> = { 1: EXAM_SIZE / 2, 2: EXAM_SIZE / 4, 3: EXAM_SIZE / 4 };

/**
 * 범위에 맞는 한 번 풀기를 만든다. 모르는 범위면 null.
 * 오답 노트가 비었을 때처럼 문제가 없으면 items가 빈 목록이다. today('YYYY-MM-DD')는 오늘 복습(due)이 쓴다.
 */
export function buildSession(scope: string, lectures: MjLecture[], stats: QStats, rand: () => number, today: string = dayOf(new Date())): Session | null {
  const items = allItems(lectures);
  const mixed = (list: Item[]) => list.map((it) => ({ ...it, q: shuffleChoices(it.q, rand) }));

  if (scope === 'mix') {
    // 아직 맞힌 적 없는 문제를 먼저 낸다
    const fresh = shuffle(
      items.filter((it) => (stats[it.key]?.ok ?? 0) === 0),
      rand,
    );
    const rest = shuffle(
      items.filter((it) => (stats[it.key]?.ok ?? 0) > 0),
      rand,
    );
    return { mode: 'mix', scope, title: `무작위 ${Math.min(MIX_SIZE, items.length)}문제`, sub: '전체 범위', items: mixed([...fresh, ...rest].slice(0, MIX_SIZE)) };
  }

  if (scope === 'exam') {
    // 강의마다 고르게: 강의별로 섞은 뒤 한 문제씩 돌아가며 뽑는다. 난이도는 몫(2:1:1)이 남은 것을 고르고, 모자라면 아무 난이도로 채운다
    const piles = lectures.map((l) =>
      shuffle(
        items.filter((it) => it.lecture.id === l.id),
        rand,
      ),
    );
    const share = { ...EXAM_SHARE };
    const picked: Item[] = [];
    const take = (fits: (it: Item) => boolean) => {
      for (let moved = true; moved && picked.length < EXAM_SIZE; ) {
        moved = false;
        for (const pile of piles) {
          const i = pile.findIndex(fits);
          if (i < 0 || picked.length >= EXAM_SIZE) continue;
          const it = pile.splice(i, 1)[0]!;
          share[levelOf(it.q)]--;
          picked.push(it);
          moved = true;
        }
      }
    };
    take((it) => share[levelOf(it.q)] > 0);
    take(() => true);
    return { mode: 'exam', scope, title: `모의고사 ${picked.length}문제`, sub: '전체 범위', items: mixed(shuffle(picked, rand)) };
  }

  const lv = /^lv([123])$/.exec(scope);
  if (lv) {
    // 그 난이도에서 아직 못 맞힌 문제를 먼저 낸다
    const level = Number(lv[1]) as Level;
    const pool = items.filter((it) => levelOf(it.q) === level);
    const fresh = shuffle(
      pool.filter((it) => (stats[it.key]?.ok ?? 0) === 0),
      rand,
    );
    const rest = shuffle(
      pool.filter((it) => (stats[it.key]?.ok ?? 0) > 0),
      rand,
    );
    const picked = [...fresh, ...rest].slice(0, MIX_SIZE);
    return { mode: 'level', scope, title: `${LEVEL_NAME[level]} ${picked.length}문제`, sub: `난이도 ${LEVEL_NAME[level]}`, items: mixed(picked) };
  }

  if (scope.startsWith('learn:')) {
    // 배우며 풀기: 파트 순서대로, 문제는 적힌 순서대로 두고 그 앞에 읽을 정리를 끼운다
    const id = scope.slice('learn:'.length);
    const lecture = lectures.find((l) => l.id === id || l.parts.some((p) => p.id === id));
    if (!lecture) return null;
    const parts = lecture.parts.filter((p) => p.id === id || lecture.id === id);
    const steps = parts.flatMap((part) => {
      const plan = lessonPlan(part);
      return part.quiz.map((q, i): Item => {
        const lesson = plan[i];
        const it: Item = { key: qKey(part.id, i), q: shuffleChoices(q, rand), lecture, part };
        return lesson ? { ...it, lesson } : it;
      });
    });
    const one = parts.length === 1 ? parts[0] : undefined;
    return {
      mode: 'learn',
      scope,
      title: one ? one.title : `${lecture.no}강 배우며 풀기`,
      sub: one ? `${lecture.no}강 · 파트 ${lecture.parts.indexOf(one) + 1} · 배우며 풀기` : lecture.title,
      items: steps,
    };
  }

  const review = /^review(?::(m\d\d))?$/.exec(scope);
  if (review) {
    // review:m13은 그 강의의 틀린 문제만
    const only = review[1];
    const lecture = only ? lectures.find((l) => l.id === only) : undefined;
    if (only && !lecture) return null;
    const wrong = shuffle(
      items.filter((it) => stats[it.key]?.last === 'no' && (!lecture || it.lecture === lecture)),
      rand,
    ).slice(0, REVIEW_SIZE);
    return { mode: 'review', scope, title: lecture ? `${lecture.no}강 오답 노트` : '오답 노트', sub: `틀린 문제 ${wrong.length}개`, items: mixed(wrong) };
  }

  if (scope === 'due') {
    // 간격 복습: 다시 물을 날이 된 문제를 오래 밀린 것부터 뽑아 섞는다
    const dueOf = (it: Item) => stats[it.key]?.due ?? '';
    const due = items
      .filter((it) => dueOf(it) !== '' && dueOf(it) <= today)
      .sort((a, b) => dueOf(a).localeCompare(dueOf(b)))
      .slice(0, REVIEW_SIZE);
    return { mode: 'due', scope, title: '오늘 복습', sub: `다시 볼 날이 된 문제 ${due.length}개`, items: mixed(shuffle(due, rand)) };
  }

  const lecture = lectures.find((l) => l.id === scope);
  if (lecture) {
    const own = items.filter((it) => it.lecture.id === lecture.id);
    return { mode: 'lecture', scope, title: `${lecture.no}강 전체 ${own.length}문제`, sub: lecture.title, items: mixed(shuffle(own, rand)) };
  }

  const part = lectures.flatMap((l) => l.parts.map((p) => ({ l, p }))).find((x) => x.p.id === scope);
  if (part) {
    return {
      mode: 'part',
      scope,
      title: part.p.title,
      sub: `${part.l.no}강 · 파트 ${part.l.parts.indexOf(part.p) + 1}`,
      // 문제는 적힌 순서 그대로 낸다(앞 문제가 뒤 문제의 답을 드러내지 않게 쓴 순서다). 보기만 섞는다
      items: mixed(items.filter((it) => it.part.id === scope)),
    };
  }
  return null;
}

/** 방금 틀린 문제만 다시 푼다. 별과 점수에는 들어가지 않고, 맞히면 오답 노트에서 빠진다 */
export function retrySession(from: Session, missed: string[], rand: () => number): Session {
  const again = from.items.filter((it) => missed.includes(it.key));
  return { mode: 'retry', scope: from.scope, title: '틀린 문제 다시 풀기', sub: from.title, items: shuffle(again, rand) };
}

/** 파트 다음에 풀 파트(강의를 넘어간다). 마지막이면 undefined */
export function nextPart(lectures: MjLecture[], part: string): string | undefined {
  const order = lectures.flatMap((l) => l.parts.map((p) => p.id));
  const i = order.indexOf(part);
  return i < 0 ? undefined : order[i + 1];
}

// ── 짝 맞추기: 일본어 낱말과 우리말 뜻을 짝짓는다 ──

export interface Tile {
  /** 판에서의 번호(0부터) */
  id: number;
  /** 짝의 번호. 같은 짝의 두 조각은 같은 값이다 */
  pair: number;
  side: 'ja' | 'ko';
  text: string;
  /** 일본어 조각의 읽는 법 */
  yomi?: string;
}

export interface MatchState {
  tiles: Tile[];
  /** 먼저 고른 조각의 id */
  picked: number | null;
  /** 맞춘 짝 */
  matched: number[];
  /** 틀린 횟수 */
  misses: number;
  /** 방금 틀린 두 조각의 id. 화면이 흔든 뒤 다음에 누르면 지워진다 */
  wrong: [number, number] | null;
}

export const MATCH_PAIRS = 6;

/** 낱말에서 짝을 골라 판을 만든다. 같은 표기나 같은 뜻이 한 판에 두 번 나오지 않게 한다 */
export function buildMatch(terms: MjTerm[], rand: () => number, pairs: number = MATCH_PAIRS): MatchState {
  const chosen: MjTerm[] = [];
  for (const t of shuffle(terms, rand)) {
    if (chosen.length >= pairs) break;
    if (chosen.some((c) => c.ja === t.ja || c.ko === t.ko)) continue;
    chosen.push(t);
  }
  const tiles = shuffle(
    chosen.flatMap((t, pair): Omit<Tile, 'id'>[] => [t.yomi ? { pair, side: 'ja', text: t.ja, yomi: t.yomi } : { pair, side: 'ja', text: t.ja }, { pair, side: 'ko', text: t.ko }]),
    rand,
  ).map((t, id) => ({ ...t, id }));
  return { tiles, picked: null, matched: [], misses: 0, wrong: null };
}

/** 조각 하나를 누른다 */
export function pickTile(state: MatchState, id: number): MatchState {
  const tile = state.tiles.find((t) => t.id === id);
  if (!tile || state.matched.includes(tile.pair)) return state;
  const base = { ...state, wrong: null };
  if (state.picked === null) return { ...base, picked: id };
  if (state.picked === id) return { ...base, picked: null };
  const first = state.tiles.find((t) => t.id === state.picked)!;
  // 같은 쪽(일본어끼리, 뜻끼리)을 또 누르면 고른 것을 바꾼다
  if (first.side === tile.side) return { ...base, picked: id };
  if (first.pair === tile.pair) return { ...base, picked: null, matched: [...state.matched, tile.pair] };
  return { ...base, picked: null, misses: state.misses + 1, wrong: [first.id, id] };
}

export const matchDone = (state: MatchState): boolean => state.tiles.length > 0 && state.matched.length * 2 === state.tiles.length;

// ── 낱말 카드: 아는 것은 빼고 모르는 것은 뒤로 돌린다 ──

export interface Deck {
  /** 남은 카드(낱말의 이름). 맨 앞이 지금 보는 카드다 */
  queue: string[];
  /** 처음의 장수 */
  total: number;
  /** "알아요"로 뺀 장수 */
  known: number;
  /** "다시 볼래요"를 누른 횟수 */
  again: number;
}

/** 강의들의 낱말로 카드 더미를 만든다. skip에 든 낱말(이미 아는 것)은 뺀다 */
export function buildDeck(lectures: MjLecture[], skip: Record<string, true | undefined>, rand: () => number): Deck {
  const keys = lectures.flatMap((l) => l.terms.map((t) => termKey(l.id, t.ja))).filter((k) => !skip[k]);
  return { queue: shuffle(keys, rand), total: keys.length, known: 0, again: 0 };
}

/** 맨 앞 카드에 답한다. 알면 빼고, 모르면 맨 뒤로 돌린다 */
export function deckAnswer(deck: Deck, knew: boolean): Deck {
  const [head, ...rest] = deck.queue;
  if (head === undefined) return deck;
  return knew ? { ...deck, queue: rest, known: deck.known + 1 } : { ...deck, queue: [...rest, head], again: deck.again + 1 };
}

/** 낱말의 이름으로 낱말과 강의를 찾는다 */
export function findTerm(lectures: MjLecture[], key: string): { term: MjTerm; lecture: MjLecture } | undefined {
  for (const lecture of lectures) {
    const term = lecture.terms.find((t) => termKey(lecture.id, t.ja) === key);
    if (term) return { term, lecture };
  }
  return undefined;
}
