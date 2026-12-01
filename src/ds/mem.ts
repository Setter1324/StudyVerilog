// 메모리 칸: 단계마다 구조가 쓰는 칸과 더 쓰는 칸, 그리고 앞 단계에서 달라진 만큼. (최종계획서 17.1, 17.2)
import type { DsFrame } from './types.ts';

export interface MemView {
  struct: number;
  extra: number;
  /** 앞 단계에서 달라진 칸 수. 첫 단계는 0 */
  dStruct: number;
  dExtra: number;
  note?: string;
  /** 이 그림의 모든 단계에서 가장 큰 합. 막대의 눈금이라 단계가 바뀌어도 그대로다 */
  max: number;
}

/** 그 단계의 메모리. 그 단계에 mem이 없으면 null */
export function memAt(frames: Pick<DsFrame, 'mem'>[], step: number): MemView | null {
  const mem = frames[step]?.mem;
  if (!mem) return null;
  // 앞 단계 가운데 mem이 적힌 가장 가까운 것과 견준다
  let prev: DsFrame['mem'];
  for (let i = step - 1; i >= 0 && !prev; i--) prev = frames[i]?.mem;
  const max = Math.max(1, ...frames.map((f) => (f.mem ? f.mem.struct + f.mem.extra : 0)));
  const out: MemView = {
    struct: mem.struct,
    extra: mem.extra,
    dStruct: prev ? mem.struct - prev.struct : 0,
    dExtra: prev ? mem.extra - prev.extra : 0,
    max,
  };
  if (mem.note) out.note = mem.note;
  return out;
}

/** 달라진 만큼을 글로: +4, -2, 0이면 빈 글 */
export const deltaText = (d: number) => (d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '');
