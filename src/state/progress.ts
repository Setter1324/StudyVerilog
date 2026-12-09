// 진행도: 브라우저에만 저장한다. 로그인과 서버는 없다. (최종계획서 2장 결정 7, 5.2)
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** 저장이 되는 브라우저인가 (사생활 보호 모드 등에서는 안 될 수 있다) */
export const storageAvailable = (() => {
  try {
    if (typeof window === 'undefined') return false;
    const k = '__kwss_probe__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
})();

interface ProgressState {
  /** 마지막으로 연 스테이지 id */
  last: string | null;
  /** 통과한 스테이지 id */
  done: Record<string, true>;
  /** 정답을 본 스테이지 id. 감점이나 잠금은 없고, 목록과 징검다리에 표시하고 다시 풀기에 넣는다 (게이트 입구 계획 7장) */
  peeked: Record<string, true>;
  sound: boolean;
  /** 스테이지별 작성 중인 빈칸 값 (6.3 자동 저장) */
  drafts: Record<string, Record<string, string>>;
  /** 데이터 구조 과목: 마지막으로 연 단원 id와 끝낸 단원 id. 과목마다 따로 적는다 (최종계획서 17.2) */
  dsLast: string | null;
  dsDone: Record<string, true>;
  /** 마지막으로 공부한 과목. 과목 고르기에서 그 과목의 "이어서 하기"가 주 행동이 된다 */
  subject: 'verilog' | 'ds' | 'mj' | null;
  openUnit: (id: string) => void;
  /** 미디어일본어를 공부했다. 그 과목의 진행은 따로 저장한다(src/state/mjProgress.ts, 최종계획서 19장) */
  openMj: () => void;
  finishUnit: (id: string) => void;
  setDraft: (stage: string, values: Record<string, string>) => void;
  open: (id: string) => void;
  pass: (id: string) => void;
  peek: (id: string) => void;
  setSound: (on: boolean) => void;
  reset: () => void;
}

export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      last: null,
      done: {},
      peeked: {},
      sound: false,
      drafts: {},
      dsLast: null,
      dsDone: {},
      subject: null,
      openUnit: (id) => set((s) => (s.dsLast === id && s.subject === 'ds' ? s : { dsLast: id, subject: 'ds' })),
      openMj: () => set((s) => (s.subject === 'mj' ? s : { subject: 'mj' })),
      finishUnit: (id) => set((s) => (s.dsDone[id] ? s : { dsDone: { ...s.dsDone, [id]: true } })),
      setDraft: (stage, values) => set((s) => ({ drafts: { ...s.drafts, [stage]: values } })),
      open: (id) => set({ last: id, subject: 'verilog' }),
      pass: (id) => set((s) => ({ done: { ...s.done, [id]: true } })),
      peek: (id) => set((s) => (s.peeked[id] ? s : { peeked: { ...s.peeked, [id]: true } })),
      setSound: (on) => set({ sound: on }),
      reset: () => set({ last: null, done: {}, peeked: {}, drafts: {}, dsLast: null, dsDone: {}, subject: null }),
    }),
    {
      name: 'kwss-progress',
      version: 1,
      storage: createJSONStorage(() => (storageAvailable ? window.localStorage : memoryStorage())),
    },
  ),
);

function memoryStorage(): Storage {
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
