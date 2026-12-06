// 데이터 구조 과목의 진행도 계산: 얼마나 했나, 어디서 이어서 하나, 다음 단원은 무엇인가. (최종계획서 17.2)
// 순수 계산이다. 강의 목록과 저장된 진행도를 받아서 답만 돌려준다.
import type { DsLecture } from './types.ts';

export type Done = Record<string, true | undefined>;

export interface Count {
  done: number;
  total: number;
}

/** 강의 하나에서 끝낸 단원 수 */
export function lectureCount(lecture: DsLecture, done: Done): Count {
  return { done: lecture.units.filter((id) => done[id]).length, total: lecture.units.length };
}

/** 과목 전체에서 끝낸 단원 수. 목록에 없는 id는 세지 않는다 */
export function subjectCount(lectures: DsLecture[], done: Done): Count {
  return lectures.reduce<Count>(
    (sum, l) => {
      const c = lectureCount(l, done);
      return { done: sum.done + c.done, total: sum.total + c.total };
    },
    { done: 0, total: 0 },
  );
}

/** 푸는 순서대로 늘어놓은 단원 id: 강의 순서, 그 안에서 units 순서 */
export const unitOrder = (lectures: DsLecture[]): string[] => lectures.flatMap((l) => l.units);

/** 단원이 든 강의 */
export const lectureOf = (lectures: DsLecture[], unit: string): DsLecture | undefined => lectures.find((l) => l.units.includes(unit));

/** 푸는 순서에서 이 단원의 다음 단원. 강의가 끝나면 단원이 있는 다음 강의의 첫 단원으로 넘어간다 */
export function nextUnit(lectures: DsLecture[], unit: string): string | undefined {
  const order = unitOrder(lectures);
  const i = order.indexOf(unit);
  return i < 0 ? undefined : order[i + 1];
}

export interface Resume {
  /** 이어서 할 단원. 단원이 하나도 없으면 undefined */
  unit: string | undefined;
  /** 처음 왔다(연 단원이 없다) */
  firstVisit: boolean;
  /** 있는 단원을 모두 끝냈다 */
  allDone: boolean;
}

/**
 * 이어서 할 단원.
 * 처음이면 첫 단원, 마지막으로 연 단원을 아직 못 끝냈으면 그 단원, 끝냈으면 그 뒤로 가장 가까운 안 끝낸 단원,
 * 뒤에 없으면 앞에서 안 끝낸 단원, 모두 끝냈으면 마지막으로 연 단원(다시 보기).
 */
export function pickResume(lectures: DsLecture[], last: string | null, done: Done): Resume {
  const order = unitOrder(lectures);
  const first = order[0];
  if (first === undefined) return { unit: undefined, firstVisit: true, allDone: false };
  const at = last === null ? -1 : order.indexOf(last);
  if (at < 0) {
    // 연 적이 없거나, 열었던 단원이 목록에서 빠졌다
    const todo = order.find((id) => !done[id]);
    return { unit: todo ?? first, firstVisit: last === null, allDone: todo === undefined };
  }
  if (!done[order[at]!]) return { unit: order[at], firstVisit: false, allDone: false };
  const todo = order.slice(at + 1).find((id) => !done[id]) ?? order.find((id) => !done[id]);
  return { unit: todo ?? order[at], firstVisit: false, allDone: todo === undefined };
}

/** 'd09-04' → '9-4'. 목록과 상단 바에 적는 단원 번호 */
export function unitNo(id: string): string {
  const m = /^d(\d+)-(\d+)$/.exec(id);
  return m ? `${Number(m[1])}-${Number(m[2])}` : id;
}

// ── 2부(코드) 단원. 1부와 따로 센다 ──

/** 강의 하나에서 끝낸 2부 단원 수 */
export function codeCount(lecture: DsLecture, done: Done): Count {
  const code = lecture.code ?? [];
  return { done: code.filter((id) => done[id]).length, total: code.length };
}

/** 2부 단원이 든 강의 */
export const lectureOfCode = (lectures: DsLecture[], id: string): DsLecture | undefined => lectures.find((l) => (l.code ?? []).includes(id));

/** 푸는 순서에서 이 2부 단원의 다음 2부 단원(강의 순서, 그 안에서 code 순서) */
export function nextCode(lectures: DsLecture[], id: string): string | undefined {
  const order = lectures.flatMap((l) => l.code ?? []);
  const i = order.indexOf(id);
  return i < 0 ? undefined : order[i + 1];
}

/** 2부 단원 id인가('d09-c1') */
export const isCodeId = (id: string): boolean => /^d\d\d-c\d+$/.test(id);

/** 'd09-c1' → '9-C1'. 목록과 단원 줄에 적는 번호 */
export function codeNo(id: string): string {
  const m = /^d(\d+)-c(\d+)$/.exec(id);
  return m ? `${Number(m[1])}-C${Number(m[2])}` : id;
}
