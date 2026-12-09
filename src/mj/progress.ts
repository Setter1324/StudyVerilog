// 미디어일본어의 진행도 계산: 얼마나 맞혔나, 별은 몇 개인가, 며칠 이어서 했나, 어디서 이어서 하나. (최종계획서 19장)
// 순수 계산이다. 목록(index.json)과 저장된 기록을 받아 답만 돌려준다.
import type { MjIndex, MjLectureMeta } from './types.ts';

/** 문제 하나의 기록. 한 번 풀 때(세션)의 첫 답만 센다 */
export interface QStat {
  /** 첫 답이 맞은 횟수 */
  ok: number;
  /** 첫 답이 틀린 횟수 */
  no: number;
  /** 가장 최근의 첫 답. 'no'면 오답 노트에 있다 */
  last: 'ok' | 'no';
  /** 간격 복습: 다음에 물을 날('YYYY-MM-DD'). 이 칸이 생기기 전의 기록에는 없다 */
  due?: string;
  /** 간격 복습: 이어 맞힌 단계(0~4). 틀리면 0으로 돌아간다 */
  box?: number;
}

export type QStats = Record<string, QStat | undefined>;
export type Stars = Record<string, number | undefined>;

export interface Count {
  done: number;
  total: number;
}

/** 문제의 이름: 파트 id와 그 안의 순서(0부터). 'm13-1:4' */
export const qKey = (part: string, index: number): string => `${part}:${index}`;
/** 낱말의 이름. 'm13:終身雇用' */
export const termKey = (lecture: string, ja: string): string => `${lecture}:${ja}`;

/** 간격 복습: 단계(box)마다 다음에 물을 때까지의 날 수. 틀리면 단계 0(내일), 맞힐 때마다 한 단계씩 멀어진다 */
export const INTERVALS = [1, 3, 7, 14, 30];

/** 첫 답 하나를 기록에 더한다. today('YYYY-MM-DD')를 주면 다음에 물을 날도 정한다 */
export function addStat(stat: QStat | undefined, ok: boolean, today?: string): QStat {
  const next: QStat = { ok: (stat?.ok ?? 0) + (ok ? 1 : 0), no: (stat?.no ?? 0) + (ok ? 0 : 1), last: ok ? 'ok' : 'no' };
  if (today === undefined) return next;
  const box = ok ? Math.min((stat?.box ?? 0) + 1, INTERVALS.length - 1) : 0;
  return { ...next, box, due: addDays(today, INTERVALS[box]!) };
}

/** 오늘 다시 물을 문제(다음에 물을 날이 오늘이거나 지났다). 오래 밀린 것부터. 목록에 없는 문제는 뺀다 */
export function dueKeys(lectures: Pick<MjLectureMeta, 'parts'>[], stats: QStats, today: string): string[] {
  const out: string[] = [];
  for (const l of lectures) for (const p of l.parts) for (let i = 0; i < p.quiz; i++) {
    const due = stats[qKey(p.id, i)]?.due;
    if (due !== undefined && due <= today) out.push(qKey(p.id, i));
  }
  return out.sort((a, b) => stats[a]!.due!.localeCompare(stats[b]!.due!));
}

/** 한 번이라도 맞힌 문제인가 */
const solved = (stats: QStats, key: string) => (stats[key]?.ok ?? 0) > 0;

/** 파트 하나에서 맞힌 문제 수 */
export function partCount(part: { id: string; quiz: number }, stats: QStats): Count {
  let done = 0;
  for (let i = 0; i < part.quiz; i++) if (solved(stats, qKey(part.id, i))) done++;
  return { done, total: part.quiz };
}

/** 강의 하나에서 맞힌 문제 수 */
export function lectureCount(lecture: MjLectureMeta, stats: QStats): Count {
  return lecture.parts.reduce<Count>(
    (sum, p) => {
      const c = partCount(p, stats);
      return { done: sum.done + c.done, total: sum.total + c.total };
    },
    { done: 0, total: 0 },
  );
}

/** 과목 전체에서 맞힌 문제 수 */
export function subjectCount(lectures: MjLectureMeta[], stats: QStats): Count {
  return lectures.reduce<Count>(
    (sum, l) => {
      const c = lectureCount(l, stats);
      return { done: sum.done + c.done, total: sum.total + c.total };
    },
    { done: 0, total: 0 },
  );
}

/** 강의 하나의 별: 받은 별과 받을 수 있는 별(파트마다 3개) */
export function lectureStars(lecture: MjLectureMeta, stars: Stars): Count {
  return { done: lecture.parts.reduce((n, p) => n + (stars[p.id] ?? 0), 0), total: lecture.parts.length * 3 };
}

/** 과목 전체의 별 */
export function subjectStars(lectures: MjLectureMeta[], stars: Stars): Count {
  return lectures.reduce<Count>(
    (sum, l) => {
      const c = lectureStars(l, stars);
      return { done: sum.done + c.done, total: sum.total + c.total };
    },
    { done: 0, total: 0 },
  );
}

/**
 * 한 번 푼 결과의 별. 첫 답으로 모두 맞히면 3, 70% 이상이면 2, 끝까지 풀었으면 1, 문제가 없으면 0.
 */
export function starsFor(first: number, total: number): 0 | 1 | 2 | 3 {
  if (total <= 0) return 0;
  if (first >= total) return 3;
  return first / total >= 0.7 ? 2 : 1;
}

/** 오답 노트에 있는 문제(가장 최근의 첫 답이 틀린 것). 목록에 없는 문제는 뺀다 */
export function reviewKeys(lectures: MjLectureMeta[], stats: QStats): string[] {
  const out: string[] = [];
  for (const l of lectures) for (const p of l.parts) for (let i = 0; i < p.quiz; i++) if (stats[qKey(p.id, i)]?.last === 'no') out.push(qKey(p.id, i));
  return out;
}

/** 그 날의 이름. 사용자의 시계(지역 시간)로 'YYYY-MM-DD' */
export function dayOf(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** 공부한 날 목록에 오늘을 더한다(이미 있으면 그대로). 최근 400일만 둔다 */
export function addDay(days: string[], today: string): string[] {
  if (days.includes(today)) return days;
  return [...days, today].sort().slice(-400);
}

/** 'YYYY-MM-DD'에서 n일 뒤(음수면 앞) */
export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return dayOf(new Date(y ?? 1970, (m ?? 1) - 1, (d ?? 1) + n));
}

const dayBefore = (day: string): string => addDays(day, -1);

/**
 * 며칠 이어서 공부했나. 오늘 했으면 오늘부터, 오늘은 아직이고 어제 했으면 어제부터 거슬러 센다.
 * 어제도 오늘도 하지 않았으면 0.
 */
export function streak(days: string[], today: string): number {
  const have = new Set(days);
  let at = have.has(today) ? today : dayBefore(today);
  let n = 0;
  while (have.has(at)) {
    n++;
    at = dayBefore(at);
  }
  return n;
}

export interface Resume {
  /** 이어서 풀 파트 id. 파트가 하나도 없으면 undefined */
  part: string | undefined;
  /** 그 파트가 든 강의 */
  lecture: MjLectureMeta | undefined;
  /** 아직 한 파트도 끝내지 않았다 */
  firstVisit: boolean;
  /** 모든 파트에 별이 있다 */
  allDone: boolean;
}

/**
 * 이어서 풀 파트. 마지막으로 연 강의에서 별이 없는 첫 파트, 그 강의를 다 했으면 그 뒤의 강의에서,
 * 뒤에 없으면 앞에서 찾는다. 모두 끝냈으면 별이 가장 적은 파트(같으면 앞의 것)를 다시 권한다.
 */
export function pickResume(index: Pick<MjIndex, 'lectures'>, stars: Stars, last: string | null): Resume {
  const all = index.lectures.flatMap((l) => l.parts.map((p) => ({ part: p.id, lecture: l })));
  const first = all[0];
  if (!first) return { part: undefined, lecture: undefined, firstVisit: true, allDone: false };
  const firstVisit = all.every((x) => !stars[x.part]);
  const from = Math.max(
    0,
    all.findIndex((x) => x.lecture.id === last),
  );
  const todo = all.slice(from).find((x) => !stars[x.part]) ?? all.find((x) => !stars[x.part]);
  if (todo) return { ...todo, firstVisit, allDone: false };
  const weakest = all.reduce((best, x) => ((stars[x.part] ?? 0) < (stars[best.part] ?? 0) ? x : best), first);
  return { ...weakest, firstVisit: false, allDone: true };
}

/**
 * 다루마의 눈. 목표를 세우면 한쪽 눈을, 이루면 나머지 눈을 그린다:
 * 아직 맞힌 문제가 없으면 0, 하나라도 맞혔으면 1, 모두 맞혔으면 2.
 */
export function darumaEyes(count: Count): 0 | 1 | 2 {
  if (count.total > 0 && count.done >= count.total) return 2;
  return count.done > 0 ? 1 : 0;
}

/** 'm13-2' → 'm13'. 파트 id에서 강의 id */
export const lectureIdOf = (part: string): string => part.replace(/-\d+$/, '');
