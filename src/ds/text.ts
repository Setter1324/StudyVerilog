// 개념 글의 표기. **굵게**와 `코드체`만 해석한다(최종계획서 17.3). 그 밖의 글자는 그대로 둔다.
import type { DsMark, DsScene } from './types.ts';

export interface Span {
  kind: 'text' | 'bold' | 'code';
  text: string;
}

/** 한 문단을 조각으로 나눈다. 짝이 맞지 않는 **와 `는 글자 그대로 둔다 */
export function parseInline(text: string): Span[] {
  const out: Span[] = [];
  const push = (kind: Span['kind'], s: string) => {
    if (s === '') return;
    const last = out[out.length - 1];
    if (kind === 'text' && last?.kind === 'text') last.text += s;
    else out.push({ kind, text: s });
  };
  const re = /\*\*([^*]+?)\*\*|`([^`]+?)`/g;
  let at = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    push('text', text.slice(at, m.index));
    if (m[1] !== undefined) push('bold', m[1]);
    else push('code', m[2]!);
    at = m.index + m[0].length;
  }
  push('text', text.slice(at));
  return out;
}

/** 표시 여섯 가지의 이름. 그림 옆의 범례와 화면 읽기 프로그램용 설명에 쓴다 */
export const MARK_NAMES: Record<DsMark, string> = {
  now: '지금 보는 것',
  done: '끝난 것',
  new: '방금 생긴 것',
  gone: '없어진 것',
  warn: '규칙이 깨진 곳',
  dim: '이번 단계와 상관없는 것',
};

export const MARKS: DsMark[] = ['now', 'done', 'new', 'gone', 'warn', 'dim'];

/** 그림들에 쓰인 표시(범례에 보일 것). 순서는 MARKS를 따른다 */
export function marksUsed(scenes: DsScene[]): DsMark[] {
  const used = new Set<DsMark>();
  for (const s of scenes) {
    for (const n of s.nodes ?? []) if (n.mark) used.add(n.mark);
    for (const e of s.edges ?? []) if (e.mark) used.add(e.mark);
    for (const t of s.strips ?? []) for (const c of t.cells) if (c.mark) used.add(c.mark);
  }
  return MARKS.filter((m) => used.has(m));
}

/**
 * 그림을 글로 옮긴다(화면 읽기 프로그램용).
 * 예: "노드 MAR(BF -2, 규칙이 깨진 곳), MAY(BF -1). 간선 MAR–MAY. 이름표 A는 MAR."
 */
export function describeScene(s: DsScene): string {
  const parts: string[] = [];
  const item = (text: string, extra: (string | undefined)[]) => {
    const more = extra.filter((x): x is string => !!x);
    return more.length ? `${text}(${more.join(', ')})` : text;
  };
  const nodes = (s.nodes ?? []).map((n) => item(n.text, [n.sub, n.order !== undefined ? `${n.order}번째` : undefined, n.mark && MARK_NAMES[n.mark]]));
  if (nodes.length) parts.push(`노드 ${nodes.join(', ')}`);
  for (const t of s.strips ?? []) {
    const cells = t.cells.map((c) => item(c.text === '' ? '빈칸' : c.text, [c.order !== undefined ? `${c.order}번째` : undefined, c.mark && MARK_NAMES[c.mark]]));
    parts.push(`${t.label ?? '띠'} ${cells.join(', ')}`);
  }
  const names = new Map<string, string>((s.nodes ?? []).map((n) => [n.id, n.text]));
  for (const t of s.strips ?? []) {
    names.set(t.id, t.label ?? t.id);
    t.cells.forEach((c, i) => names.set(`${t.id}:${i}`, `${t.label ?? t.id}의 ${c.idx ?? i}번 칸`));
  }
  const name = (id: string) => names.get(id) ?? id;
  const edges = (s.edges ?? []).map((e) => item(`${name(e.from)}${e.arrow ? '→' : '–'}${name(e.to)}`, [e.text, e.mark && MARK_NAMES[e.mark]]));
  if (edges.length) parts.push(`간선 ${edges.join(', ')}`);
  const tags = (s.tags ?? []).map((t) => `${t.text}는 ${name(t.to)}`);
  if (tags.length) parts.push(`이름표 ${tags.join(', ')}`);
  return parts.length ? `${parts.join('. ')}.` : '빈 그림.';
}
