// 2부 단원의 채점: 빈칸을 채운 코드를 돌린 표준 출력이 정답 예시의 출력과 같으면 맞다. (최종계획서 8.5, 17.5)
// 같은 출력을 내는 다른 코드도 정답이다. Node가 바로 불러오므로 import에 .ts를 붙이고 런타임 TS 문법을 쓰지 않는다.

/** {{b1}} 빈칸을 값으로 바꾼다. 값이 없는 빈칸은 비운다 */
export function fillCode(code: string, values: Record<string, string>): string {
  return code.replace(/\{\{(\w+)\}\}/g, (_, id: string) => values[id] ?? '');
}

/** 코드에 나오는 빈칸 id(나오는 순서, 한 번씩) */
export function blankIds(code: string): string[] {
  return [...new Set([...code.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]!))];
}

/** 줄 끝 공백과 끝의 빈 줄은 보지 않는다. 줄바꿈은 \n으로 맞춘다 */
export function outputLines(text: string): string[] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n').map((l) => l.replace(/[ \t]+$/, ''));
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  return lines;
}

export interface OutputDiff {
  same: boolean;
  /** 줄마다 기대한 것과 나온 것. 처음 다른 줄의 번호(0부터)는 firstDiff */
  rows: { expect?: string; actual?: string; same: boolean }[];
  firstDiff: number;
}

export function compareOutput(expect: string, actual: string): OutputDiff {
  const e = outputLines(expect);
  const a = outputLines(actual);
  const rows: OutputDiff['rows'] = [];
  for (let i = 0; i < Math.max(e.length, a.length); i++) rows.push({ expect: e[i], actual: a[i], same: e[i] === a[i] });
  const firstDiff = rows.findIndex((r) => !r.same);
  return { same: firstDiff < 0, rows, firstDiff };
}
