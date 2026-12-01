// 단원 그림의 재생 시계. 그림의 모든 움직임은 "대본 위의 위치(ms)" 하나의 함수다(최종계획서 7.9의 방식, 17.2).
// 위치에서 "단계 번호와 단계 안의 진행"을 여기서만 계산한다. 컴포넌트마다 타이머를 두지 않는다.
// 위치를 흘려보내는 기준점 계산(posAt)은 플레이 화면의 대본 시계(src/world/beat.ts)와 같은 것을 쓴다.

/** 앞 단계의 그림에서 이 단계의 그림으로 옮겨 가는 시간 */
export const MOVE_MS = 650;
/** 자막을 읽는 시간: 기본 + 글자마다. 상한이 있다 */
export const READ_MS = 1400;
export const READ_CHAR_MS = 55;
export const READ_MAX_MS = 7000;

/** 단계마다 대본 위의 시작 위치. 단계 i는 [starts[i], starts[i + 1])이고 처음 move 동안 앞 단계에서 옮겨 온다 */
export interface Timing {
  starts: number[];
  /** 옮겨 가는 시간. 움직임 줄이기면 0 */
  move: number;
  /** 대본 전체 길이 */
  total: number;
}

/** 자막 한 줄을 읽는 시간(ms) */
export const readMs = (say: string) => Math.min(READ_MAX_MS, READ_MS + READ_CHAR_MS * [...say].length);

/**
 * 단계마다 시작 위치를 미리 계산한다.
 * @param says 단계의 자막. 읽는 시간이 단계의 길이를 정한다
 * @param reduced 움직임 줄이기: 옮겨 가는 시간 없이 바로 바뀐다
 */
export function layoutSteps(says: string[], { reduced = false } = {}): Timing {
  const move = reduced ? 0 : MOVE_MS;
  const starts: number[] = [];
  let at = 0;
  says.forEach((say, i) => {
    starts.push(at);
    at += (i > 0 ? move : 0) + readMs(say);
  });
  return { starts, move, total: at };
}

export interface StepView {
  /** 지금 단계(0부터) */
  step: number;
  /** 앞 단계의 그림에서 이 단계의 그림으로 옮겨 온 정도(0~1). 1이면 다 옮겨 왔다 */
  p: number;
  /** 대본이 끝났다 */
  end: boolean;
}

/** 대본 위의 위치 ms에서의 단계와 단계 안의 진행 */
export function stepAt(t: Timing, ms: number): StepView {
  const n = t.starts.length;
  if (n === 0) return { step: 0, p: 1, end: true };
  if (ms >= t.total) return { step: n - 1, p: 1, end: true };
  const x = Math.max(0, ms);
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (t.starts[mid]! <= x) lo = mid;
    else hi = mid - 1;
  }
  if (lo === 0 || t.move <= 0) return { step: lo, p: 1, end: false };
  return { step: lo, p: Math.min(1, (x - t.starts[lo]!) / t.move), end: false };
}

/** 단계 step의 그림이 다 옮겨 온 자리(ms). 건너뛰기(이전, 처음, 끝, 슬라이더)는 여기로 간다 */
export function settledMs(t: Timing, step: number): number {
  const i = Math.max(0, Math.min(t.starts.length - 1, step));
  return (t.starts[i] ?? 0) + (i > 0 ? t.move : 0);
}
