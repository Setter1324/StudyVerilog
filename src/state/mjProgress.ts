// 미디어일본어의 진행도: 브라우저에만 저장한다. 다른 과목의 저장(kwss-progress)과 따로 둔다. (최종계획서 19장)
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { addDay, addStat, dayOf, type QStats, type Stars } from '../mj/progress';
import { mergeShare, type ShareData } from '../mj/share';
import { storageAvailable, useProgress } from './progress';

interface MjState {
  /** 문제별 기록. 한 번 풀 때의 첫 답만 센다 */
  q: QStats;
  /** 파트별 별(1~3). 가장 잘한 것만 남긴다 */
  stars: Stars;
  /** "알아요"로 표시한 낱말 */
  known: Record<string, true | undefined>;
  /** 공부한 날('YYYY-MM-DD') */
  days: string[];
  /** 가장 길게 이어 맞힌 수 */
  bestCombo: number;
  /** 짝 맞추기의 가장 빠른 기록(ms). 범위('all', 'm13')마다 */
  matchBest: Record<string, number | undefined>;
  /** 모의고사에서 가장 많이 맞힌 수와 그때의 문제 수 */
  examBest: { ok: number; total: number } | null;
  /** 마지막으로 연 강의 */
  last: string | null;
  /** 모은 점수. 맞힐 때마다 난이도만큼 오른다 */
  xp: number;
  /** 강의를 열었다 */
  open: (lecture: string) => void;
  /** 문제의 첫 답을 적는다. combo는 이번 답까지 이어 맞힌 수, points는 맞혔을 때 받는 점수 */
  answer: (key: string, ok: boolean, combo: number, points?: number) => void;
  /** 파트를 끝까지 풀었다 */
  finishPart: (part: string, stars: number) => void;
  /** 모의고사를 끝까지 풀었다 */
  finishExam: (ok: number, total: number) => void;
  setKnown: (key: string, known: boolean) => void;
  /** 짝 맞추기를 끝냈다. 새 기록이면 true */
  finishMatch: (scope: string, ms: number) => boolean;
  reset: () => void;
  /** 옮길 기록 */
  shareData: () => ShareData;
  /** 다른 기기의 기록을 이 기기의 기록에 합친다 */
  importShare: (other: ShareData) => void;
}

const EMPTY = { q: {}, stars: {}, known: {}, days: [], bestCombo: 0, matchBest: {}, examBest: null, last: null, xp: 0 };

/** 이 과목을 마지막으로 공부했다고 적는다(과목 고르기의 강조) */
const touch = () => useProgress.getState().openMj();

export const useMj = create<MjState>()(
  persist(
    (set, get) => ({
      ...EMPTY,
      open: (lecture) => {
        touch();
        set((s) => (s.last === lecture ? s : { last: lecture }));
      },
      answer: (key, ok, combo, points = 0) => {
        touch();
        const today = dayOf(new Date());
        set((s) => ({
          q: { ...s.q, [key]: addStat(s.q[key], ok, today) },
          xp: s.xp + (ok ? points : 0),
          days: addDay(s.days, today),
          bestCombo: Math.max(s.bestCombo, combo),
        }));
      },
      finishPart: (part, stars) => set((s) => ((s.stars[part] ?? 0) >= stars ? s : { stars: { ...s.stars, [part]: stars } })),
      finishExam: (ok, total) =>
        set((s) => {
          const best = s.examBest;
          // 맞힌 비율이 더 높을 때만 바꾼다
          return best && best.ok * total >= ok * best.total ? s : { examBest: { ok, total } };
        }),
      setKnown: (key, known) => {
        if (known) touch();
        set((s) => {
          if (Boolean(s.known[key]) === known) return s;
          const next = { ...s.known };
          if (known) next[key] = true;
          else delete next[key];
          // 아는 낱말을 지우는 것(처음부터 다시 보기)은 공부한 날로 세지 않는다
          return known ? { known: next, days: addDay(s.days, dayOf(new Date())) } : { known: next };
        });
      },
      finishMatch: (scope, ms) => {
        touch();
        const best = get().matchBest[scope];
        const record = best === undefined || ms < best;
        set((s) => ({
          matchBest: record ? { ...s.matchBest, [scope]: ms } : s.matchBest,
          days: addDay(s.days, dayOf(new Date())),
        }));
        return record;
      },
      reset: () => set({ ...EMPTY }),
      shareData: () => {
        const s = get();
        return { q: s.q, stars: s.stars, known: s.known, days: s.days, bestCombo: s.bestCombo, matchBest: s.matchBest, examBest: s.examBest, xp: s.xp };
      },
      importShare: (other) => {
        touch();
        set(mergeShare(get().shareData(), other));
      },
    }),
    {
      name: 'kwss-mj',
      version: 1,
      storage: createJSONStorage(() => (storageAvailable ? window.localStorage : memory())),
    },
  ),
);

function memory(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, v),
  };
}
