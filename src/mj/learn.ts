// 미디어일본어의 "배우며 풀기"와 난이도. (최종계획서 19.3)
// 순수 계산이다. Node가 바로 불러올 수 있게 import에 .ts를 붙인다.
import type { MjEvent, MjPart, MjQuiz } from './types.ts';

/** 난이도: 1 쉬움, 2 보통, 3 어려움 */
export type Level = 1 | 2 | 3;

export const LEVEL_NAME: Record<Level, string> = { 1: '쉬움', 2: '보통', 3: '어려움' };

/** 맞히면 받는 점수. 어려울수록 많다 */
export const LEVEL_POINTS: Record<Level, number> = { 1: 10, 2: 20, 3: 30 };

/**
 * 문제의 난이도. JSON에 level이 있으면 그것을 쓰고, 없으면 유형으로 정한다:
 * 고르기(O/X 포함)는 쉬움, 숫자와 짧은 순서는 보통, 글로 적기와 조각 5개 이상의 순서는 어려움.
 */
export function levelOf(q: MjQuiz): Level {
  if (q.level === 1 || q.level === 2 || q.level === 3) return q.level;
  if (q.kind === 'text') return 3;
  if (q.kind === 'order') return (q.items?.length ?? q.answer.length) >= 5 ? 3 : 2;
  if (q.kind === 'number') return 2;
  return 1;
}

/** 맞힌 답의 점수: 난이도 점수에, 세 문제 넘게 이어 맞히면 5점을 더한다 */
export const pointsFor = (q: MjQuiz, combo: number): number => LEVEL_POINTS[levelOf(q)] + (combo >= 3 ? 5 : 0);

/** 점수에 따른 칭호 */
export const RANKS: { at: number; name: string }[] = [
  { at: 0, name: '새싹' },
  { at: 300, name: '견습생' },
  { at: 1000, name: '탐험가' },
  { at: 2500, name: '연구생' },
  { at: 5000, name: '일본통' },
  { at: 9000, name: '미디어일본어 박사' },
];

/** 지금 칭호와 다음 칭호까지 남은 점수 */
export function rankOf(xp: number): { name: string; next?: { name: string; need: number } } {
  let i = 0;
  while (i + 1 < RANKS.length && xp >= RANKS[i + 1]!.at) i++;
  const nxt = RANKS[i + 1];
  return nxt ? { name: RANKS[i]!.name, next: { name: nxt.name, need: nxt.at - xp } } : { name: RANKS[i]!.name };
}

// ── 배우며 풀기: 정리 몇 줄을 읽고, 그 줄로 풀 수 있는 문제를 바로 푼다 ──

/** 읽을 거리 한 조각: 정리 한 줄이나 연표 한 줄 */
export type Unit = { kind: 'note'; text: string } | { kind: 'event'; event: MjEvent };

/** 문제 앞에 읽을 것. 파트의 첫 읽을 거리면 first가 참이다(사진과 파트 제목을 함께 보여 준다) */
export interface Lesson {
  units: Unit[];
  first: boolean;
}

const unitText = (u: Unit) => (u.kind === 'note' ? u.text : `${u.event.when} ${u.event.what}`);

/** 견주기 쉽게: 후리가나는 한자와 읽기를 모두 남기고, 꾸밈과 띄어쓰기, 기호를 지운다 */
export const flat = (text: string): string =>
  text
    .replace(/\{([^|}]+)\|([^}]+)\}/g, '$1$2')
    .replace(/\*\*/g, '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\s()·.,'"&/\-~!?「」『』<>《》[\]:;]/g, '');

/** 답의 글들. O/X는 글로 견줄 수 없어서 뺀다 */
function answerTexts(q: MjQuiz): string[] {
  if (q.kind === 'choice') {
    const a = q.choices[q.answer] ?? '';
    return a === 'O' || a === 'X' ? [] : [a];
  }
  if (q.kind === 'text') return q.answer;
  if (q.kind === 'number') return [String(q.answer), q.answer.toLocaleString('en-US')];
  return q.items ?? [];
}

/** 문제 글의 낱말(두 글자 이상). 흔한 말은 뺀다 */
const COMMON = new Set(['사진은', '사진의', '사진', '강의자료', '강의자료는', '무엇', '무엇이에요', '어떤', '이에요', '예요', '했어요', '있어요', '것은', '몇', '아닌', '것을', '이', '그']);
function words(text: string): string[] {
  return text
    .replace(/\{([^|}]+)\|([^}]+)\}/g, '$1 $2')
    .replace(/\*\*/g, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length >= 2 && !COMMON.has(w))
    .map((w) => (w.length >= 3 ? w.slice(0, -1) : w).toLowerCase());
}

/**
 * 문제를 푸는 데 필요한 읽을 거리의 자리. 답이 적힌 조각이 가장 강하고, 그다음은 문제 글과 겹치는 낱말이 많은 조각이다.
 * 아무것도 겹치지 않으면 -1.
 */
export function neededUnit(q: MjQuiz, units: Unit[]): number {
  const answers = answerTexts(q)
    .map(flat)
    .filter((a) => a.length >= 2);
  const ws = [...new Set(words(q.prompt))];
  let best = -1;
  let bestScore = 0;
  units.forEach((u, i) => {
    const t = flat(unitText(u));
    let score = 0;
    for (const a of answers) if (t.includes(a)) score += 10;
    for (const w of ws) if (t.includes(flat(w))) score += 1;
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
}

/**
 * 파트 하나의 배우며 풀기: 문제는 적힌 순서 그대로 두고, 문제마다 그 앞에 읽어야 할 정리를 끊어 넣는다.
 * 필요한 줄까지를 한 번에 보여 주고, 끝까지 남은 줄은 마지막 읽을 거리에 붙인다(정리를 하나도 빠뜨리지 않는다).
 * 돌려주는 목록의 i번째는 i번째 문제 앞에 읽을 것(없으면 undefined)이다.
 */
export function lessonPlan(part: Pick<MjPart, 'notes' | 'timeline' | 'quiz'>): (Lesson | undefined)[] {
  const units: Unit[] = [...part.notes.map((text): Unit => ({ kind: 'note', text })), ...(part.timeline ?? []).map((event): Unit => ({ kind: 'event', event }))];
  const plan: (Lesson | undefined)[] = part.quiz.map(() => undefined);
  let shown = 0;
  let lastAt = -1;
  part.quiz.forEach((q, i) => {
    // 적어 둔 줄(note)이 있으면 그것을, 없으면 찾는다. 첫 문제 앞에는 적어도 한 줄을 읽는다
    const need = q.note ?? Math.max(neededUnit(q, units), i === 0 ? 0 : -1);
    if (need >= shown) {
      plan[i] = { units: units.slice(shown, need + 1), first: shown === 0 };
      shown = need + 1;
      lastAt = i;
    }
  });
  if (shown < units.length) {
    const tail = units.slice(shown);
    const at = lastAt >= 0 ? lastAt : 0;
    const prev = plan[at];
    plan[at] = prev ? { ...prev, units: [...prev.units, ...tail] } : { units: tail, first: shown === 0 };
  }
  return plan;
}
