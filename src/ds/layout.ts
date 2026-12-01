// 데이터 구조 그림의 자리 계산: 격자 자리 → 화면 좌표, 그림 크기, 단계 사이에 옮겨 가는 중간 그림. (최종계획서 17.2)
// 순수 계산이다. 자료구조가 무엇인지 모르고 노드, 간선, 띠, 이름표만 안다.
// Node가 바로 불러올 수 있게 import에 .ts를 붙이고 런타임 TS 문법을 쓰지 않는다.
import type { DsMark, DsScene } from './types.ts';

/** 격자 한 칸의 폭과 높이(SVG 단위). 그림은 폭에 맞춰 통째로 줄어든다 */
export const CELL_W = 52;
export const CELL_H = 48;
/** 노드 상자: 칸보다 조금 작다 */
export const NODE_H = 32;
export const NODE_GAP = 6;
/** 가로 띠의 칸 높이. 세로 띠의 칸은 격자 한 칸(CELL_H)을 다 쓴다 */
export const STRIP_H = 34;
/** 그림 둘레의 여백 */
export const PAD = 10;

/** 글자 크기(SVG 단위) */
export const FONT = { box: 16, min: 9, sub: 11, idx: 11, tag: 12, label: 12 };
/** 이름표: 알약 높이와 가리키는 세모의 길이 */
export const TAG_H = 17;
export const TAG_TIP = 5;
/** 표시 딱지와 순서 번호가 상자 모서리 밖으로 나가는 만큼 */
const BADGE_OUT = 8;
/** 노드 아래 작은 글씨(sub)가 상자 아래로 나가는 만큼 */
export const SUB_DROP = 10;
/** 칸 위에 적는 번호가 차지하는 높이 */
export const IDX_ABOVE = FONT.idx + 5;
/** 간선 끝과 상자 사이의 틈 */
const EDGE_GAP = 2;
/** 자기 자신으로 돌아오는 간선(고리)의 반지름. 상자의 오른쪽 위 모서리를 중심으로 돈다 */
export const LOOP_R = 11;
/** 서로 마주 보는 화살표 둘을 옆으로 떼어 놓는 거리 */
const TWIN_SHIFT = 9;

export interface Rect {
  /** 가운데 */
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 상자 하나: 노드 또는 띠의 칸 */
export interface PBox extends Rect {
  /** 노드 id 또는 '띠id:칸번호' */
  key: string;
  kind: 'node' | 'cell';
  text: string;
  font: number;
  /** 노드 아래 작은 글씨 */
  sub?: string;
  /** 칸 밖에 적는 번호. 가로 띠는 아래, 세로 띠는 왼쪽. 바로 아래에 다른 띠가 쌓여 있으면 위(행렬의 열 번호) */
  idx?: string;
  idxAt?: 'below' | 'left' | 'above';
  mark?: DsMark;
  order?: number;
  opacity: number;
}

export interface EdgeSpec {
  key: string;
  from: string;
  to: string;
  arrow: boolean;
  text?: string;
  mark?: DsMark;
  /** 마주 보는 화살표가 있으면 진행 방향의 왼쪽으로 이만큼 민다 */
  shift: number;
}

export interface PEdge extends EdgeSpec {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** 자기 자신으로 돌아오는 간선 */
  loop: boolean;
  opacity: number;
}

/** 이름표. (x, y)는 가리키는 점(상자의 위 가장자리, 세로 띠의 칸은 오른쪽 가장자리) */
export interface PTag {
  key: string;
  x: number;
  y: number;
  /** 알약의 폭 */
  w: number;
  side: 'top' | 'right';
  text: string;
  opacity: number;
}

/** 띠의 이름. 가로 띠는 첫 칸의 왼쪽, 세로 띠는 첫 칸의 위 */
export interface PLabel {
  key: string;
  x: number;
  y: number;
  anchor: 'end' | 'middle';
  text: string;
  opacity: number;
}

export interface Extent {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** 자리를 다 정한 그림 한 장 */
export interface Placed {
  boxes: PBox[];
  edges: PEdge[];
  tags: PTag[];
  labels: PLabel[];
  /** 가리킬 수 있는 것의 자리: 노드, 칸, 띠 전체 */
  rects: Record<string, Rect>;
  /** 이 그림이 차지하는 범위(여백 제외) */
  extent: Extent;
}

export interface ViewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 글자 폭 어림(em). 한글처럼 넓은 글자는 1, 영문 대문자와 숫자는 0.68, 나머지는 0.58 */
export function textEm(text: string): number {
  let em = 0;
  for (const ch of text) {
    if (ch.codePointAt(0)! >= 0x1100) em += 1;
    else if (ch === ' ') em += 0.3;
    else if (/[A-Z0-9+\-−=<>]/.test(ch)) em += 0.68;
    else em += 0.58;
  }
  return em;
}

/** 폭 maxW 안에 들어가는 글자 크기. base보다 크지 않고 FONT.min보다 작지 않다 */
export function fitFont(text: string, maxW: number, base: number): number {
  const em = textEm(text);
  if (em === 0) return base;
  return Math.max(FONT.min, Math.min(base, Math.floor((maxW / em) * 10) / 10));
}

const tagWidth = (text: string) => Math.ceil(textEm(text) * FONT.tag) + 12;
const subWidth = (text: string) => Math.ceil(textEm(text) * FONT.sub) + 12;

/** 간선의 이름. 방향이 없는 간선은 양 끝을 바꿔 적어도 같은 간선이다(회전으로 부모와 자식이 바뀌어도 선은 이어진다) */
function edgeKey(from: string, to: string, arrow: boolean): string {
  if (arrow) return `${from}>${to}`;
  return from < to ? `${from}|${to}` : `${to}|${from}`;
}

/** 같은 이름이 또 나오면 #2, #3을 붙인다 */
function unique(seen: Map<string, number>, key: string): string {
  const n = (seen.get(key) ?? 0) + 1;
  seen.set(key, n);
  return n === 1 ? key : `${key}#${n}`;
}

/** 상자 r의 가운데에서 (tx, ty) 쪽으로 나가 가장자리(와 틈)에 닿는 점 */
export function edgePoint(r: Rect, tx: number, ty: number, gap = EDGE_GAP): [number, number] {
  const dx = tx - r.x;
  const dy = ty - r.y;
  if (dx === 0 && dy === 0) return [r.x, r.y];
  const kx = dx === 0 ? Infinity : (r.w / 2 + gap) / Math.abs(dx);
  const ky = dy === 0 ? Infinity : (r.h / 2 + gap) / Math.abs(dy);
  // 두 상자가 겹칠 만큼 가까우면 가운데(절반)를 넘지 않는다
  const k = Math.min(kx, ky, 0.5);
  return [r.x + dx * k, r.y + dy * k];
}

/** 간선의 양 끝을 상자 가장자리에 맞춘다. 끝이 그림에 없으면 null */
export function routeEdge(e: EdgeSpec, rects: Record<string, Rect>): Omit<PEdge, 'opacity'> | null {
  const a = rects[e.from];
  const b = rects[e.to];
  if (!a || !b) return null;
  if (e.from === e.to) {
    // 자기 자신으로: 오른쪽 위 모서리를 돌아, 위 가장자리에서 나와 오른쪽 가장자리로 돌아온다
    const right = a.x + a.w / 2;
    const top = a.y - a.h / 2;
    return { ...e, loop: true, x1: right - LOOP_R - 1, y1: top, x2: right, y2: top + LOOP_R + 1 };
  }
  let [x1, y1] = edgePoint(a, b.x, b.y);
  let [x2, y2] = edgePoint(b, a.x, a.y);
  if (e.shift) {
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const nx = ((y2 - y1) / len) * e.shift;
    const ny = (-(x2 - x1) / len) * e.shift;
    x1 += nx;
    y1 += ny;
    x2 += nx;
    y2 += ny;
  }
  return { ...e, loop: false, x1, y1, x2, y2 };
}

/**
 * 화살촉. 끝점 (x2, y2)에 뾰족한 끝이 닿는 세모와, 세모의 밑변에서 멈추는 선의 끝을 돌려준다.
 * 선이 화살촉보다 짧으면 화살촉만 그린다(선의 끝 = 시작).
 */
export function arrowHead(x1: number, y1: number, x2: number, y2: number, size = 8): { points: [number, number][]; end: [number, number] } {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len === 0) return { points: [], end: [x2, y2] };
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const back = Math.min(size, len);
  const bx = x2 - ux * back;
  const by = y2 - uy * back;
  const half = size * 0.5;
  return {
    points: [
      [x2, y2],
      [bx - uy * half, by + ux * half],
      [bx + uy * half, by - ux * half],
    ],
    end: [bx, by],
  };
}

/** 그림 한 장의 자리를 정한다. 격자 [x, y]의 칸은 화면의 [x × CELL_W, (x + 1) × CELL_W) × [y × CELL_H, (y + 1) × CELL_H)이다 */
export function placeScene(scene: DsScene): Placed {
  const boxes: PBox[] = [];
  const labels: PLabel[] = [];
  const rects: Record<string, Rect> = {};
  const vertical = new Set<string>();
  const ext: Extent = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  const grow = (x0: number, y0: number, x1: number, y1: number) => {
    ext.x0 = Math.min(ext.x0, x0);
    ext.y0 = Math.min(ext.y0, y0);
    ext.x1 = Math.max(ext.x1, x1);
    ext.y1 = Math.max(ext.y1, y1);
  };
  const growBox = (b: PBox) => {
    const out = b.mark || b.order !== undefined ? BADGE_OUT : 0;
    grow(b.x - b.w / 2 - out, b.y - b.h / 2 - out, b.x + b.w / 2 + out, b.y + b.h / 2);
    if (b.sub) {
      const half = subWidth(b.sub) / 2;
      grow(b.x - half, b.y, b.x + half, b.y + b.h / 2 + SUB_DROP);
    }
  };

  // 가로 띠가 위아래로 쌓여 있으면(행렬, 나란한 표) 윗줄의 번호가 아랫줄과 겹친다.
  // 바로 아래에 다른 가로 띠가 붙어 있고 위는 비어 있는 띠는 번호를 칸 위에 적는다
  const flat = (scene.strips ?? []).filter((t) => !t.vertical);
  const stacked = (a: (typeof flat)[number], b: (typeof flat)[number]) => {
    const dy = b.at[1] - a.at[1];
    return dy > 0 && dy <= 1.001 && a.at[0] < b.at[0] + b.cells.length && b.at[0] < a.at[0] + a.cells.length;
  };
  const idxAbove = new Set(flat.filter((t) => flat.some((u) => stacked(t, u)) && !flat.some((u) => stacked(u, t))).map((t) => t.id));

  for (const t of scene.strips ?? []) {
    const cells: PBox[] = t.cells.map((c, i) => {
      const gx = t.at[0] + (t.vertical ? 0 : i);
      const gy = t.at[1] + (t.vertical ? i : 0);
      const b: PBox = {
        key: `${t.id}:${i}`,
        kind: 'cell',
        x: (gx + 0.5) * CELL_W,
        y: (gy + 0.5) * CELL_H,
        w: CELL_W,
        h: t.vertical ? CELL_H : STRIP_H,
        text: c.text,
        font: fitFont(c.text, CELL_W - 8, FONT.box),
        opacity: 1,
      };
      if (c.idx !== undefined) {
        b.idx = c.idx;
        b.idxAt = t.vertical ? 'left' : idxAbove.has(t.id) ? 'above' : 'below';
      }
      if (c.mark) b.mark = c.mark;
      if (c.order !== undefined) b.order = c.order;
      return b;
    });
    if (t.vertical) cells.forEach((b) => vertical.add(b.key));
    for (const b of cells) {
      boxes.push(b);
      rects[b.key] = { x: b.x, y: b.y, w: b.w, h: b.h };
      growBox(b);
      if (b.idx !== undefined) {
        const w = textEm(b.idx) * FONT.idx;
        if (t.vertical) grow(b.x - b.w / 2 - 6 - w, b.y, b.x, b.y);
        else if (b.idxAt === 'above') grow(b.x - w / 2, b.y - b.h / 2 - IDX_ABOVE, b.x + w / 2, b.y);
        else grow(b.x - w / 2, b.y, b.x + w / 2, b.y + b.h / 2 + FONT.idx + 5);
      }
    }
    const first = cells[0];
    const last = cells[cells.length - 1];
    if (!first || !last) continue;
    const x0 = first.x - first.w / 2;
    const y0 = first.y - first.h / 2;
    const x1 = last.x + last.w / 2;
    const y1 = last.y + last.h / 2;
    rects[t.id] = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
    if (t.label) {
      const w = textEm(t.label) * FONT.label;
      if (t.vertical) {
        labels.push({ key: t.id, x: first.x, y: y0 - 7, anchor: 'middle', text: t.label, opacity: 1 });
        grow(first.x - w / 2, y0 - 7 - FONT.label, first.x + w / 2, y0);
      } else {
        labels.push({ key: t.id, x: x0 - 8, y: first.y, anchor: 'end', text: t.label, opacity: 1 });
        grow(x0 - 8 - w, first.y, x0, first.y);
      }
    }
  }

  for (const n of scene.nodes ?? []) {
    const cols = n.w ?? 1;
    const w = cols * CELL_W - NODE_GAP;
    const b: PBox = {
      key: n.id,
      kind: 'node',
      // w칸짜리 노드는 at에서 오른쪽으로 w칸을 차지한다(띠의 첫 칸과 같은 규칙)
      x: (n.at[0] + cols / 2) * CELL_W,
      y: (n.at[1] + 0.5) * CELL_H,
      w,
      h: NODE_H,
      text: n.text,
      font: fitFont(n.text, w - 8, FONT.box),
      opacity: 1,
    };
    if (n.sub) b.sub = n.sub;
    if (n.mark) b.mark = n.mark;
    if (n.order !== undefined) b.order = n.order;
    boxes.push(b);
    rects[b.key] = { x: b.x, y: b.y, w: b.w, h: b.h };
    growBox(b);
  }

  // 간선: 마주 보는 화살표가 있으면 서로 떼어 놓는다
  const arrows = new Set((scene.edges ?? []).filter((e) => e.arrow).map((e) => `${e.from}>${e.to}`));
  const seenEdges = new Map<string, number>();
  const edges: PEdge[] = [];
  for (const e of scene.edges ?? []) {
    const arrow = !!e.arrow;
    const spec: EdgeSpec = {
      key: unique(seenEdges, edgeKey(e.from, e.to, arrow)),
      from: e.from,
      to: e.to,
      arrow,
      shift: arrow && e.from !== e.to && arrows.has(`${e.to}>${e.from}`) ? TWIN_SHIFT : 0,
    };
    if (e.text !== undefined) spec.text = e.text;
    if (e.mark) spec.mark = e.mark;
    const routed = routeEdge(spec, rects);
    if (!routed) continue;
    edges.push({ ...routed, opacity: 1 });
    if (routed.loop) grow(routed.x1, routed.y1 - LOOP_R - 2, routed.x2 + LOOP_R + 2, routed.y2);
  }

  // 이름표: 같은 곳을 가리키는 이름표는 옆으로 나란히 놓는다
  const groups = new Map<string, { text: string; key: string }[]>();
  const seenTags = new Map<string, number>();
  for (const t of scene.tags ?? []) {
    const list = groups.get(t.to) ?? [];
    list.push({ text: t.text, key: unique(seenTags, t.text) });
    groups.set(t.to, list);
  }
  const tags: PTag[] = [];
  const idxOver = new Set(boxes.filter((b) => b.idxAt === 'above').map((b) => b.key));
  for (const [to, list] of groups) {
    const r = rects[to];
    if (!r) continue;
    const widths = list.map((t) => tagWidth(t.text));
    const gap = 3;
    const total = widths.reduce((a, w) => a + w, 0) + gap * (list.length - 1);
    if (vertical.has(to)) {
      // 세로 띠의 칸: 오른쪽에 붙이고 왼쪽을 가리킨다
      let x = r.x + r.w / 2;
      list.forEach((t, i) => {
        const w = widths[i]!;
        tags.push({ key: t.key, x, y: r.y, w, side: 'right', text: t.text, opacity: 1 });
        x += TAG_TIP + w + gap;
      });
      grow(r.x, r.y - TAG_H / 2, x, r.y + TAG_H / 2);
    } else {
      // 번호를 칸 위에 적은 칸은 그 번호 위에 이름표를 단다
      const top = r.y - r.h / 2 - (idxOver.has(to) ? IDX_ABOVE : 0);
      let x = r.x - total / 2;
      list.forEach((t, i) => {
        const w = widths[i]!;
        tags.push({ key: t.key, x: x + w / 2, y: top, w, side: 'top', text: t.text, opacity: 1 });
        x += w + gap;
      });
      grow(r.x - total / 2, top - TAG_TIP - TAG_H, r.x + total / 2, top);
    }
  }

  if (!Number.isFinite(ext.x0)) return { boxes, edges, tags, labels, rects, extent: { x0: 0, y0: 0, x1: CELL_W, y1: CELL_H } };
  return { boxes, edges, tags, labels, rects, extent: ext };
}

/**
 * 그림 틀. 모든 단계에서 가장 큰 범위로 정해서 단계가 바뀌어도 틀이 흔들리지 않는다.
 * 격자 눈금(칸의 경계)에 맞춰 넓혀 두어 그림마다 여백이 고르다.
 */
export function viewBoxOf(placed: Placed[]): ViewBox {
  const ext: Extent = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const p of placed) {
    ext.x0 = Math.min(ext.x0, p.extent.x0);
    ext.y0 = Math.min(ext.y0, p.extent.y0);
    ext.x1 = Math.max(ext.x1, p.extent.x1);
    ext.y1 = Math.max(ext.y1, p.extent.y1);
  }
  if (!Number.isFinite(ext.x0)) return { x: -PAD, y: -PAD, w: CELL_W + PAD * 2, h: CELL_H + PAD * 2 };
  const x = Math.floor(ext.x0) - PAD;
  const y = Math.floor(ext.y0) - PAD;
  return { x, y, w: Math.ceil(ext.x1) + PAD - x, h: Math.ceil(ext.y1) + PAD - y };
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** 천천히 출발해서 천천히 멈춘다 */
export const ease = (p: number) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);

/**
 * 그림 a에서 b로 옮겨 가는 중간 그림. p는 0~1.
 * 같은 이름의 상자는 자리를 옮겨 가고, 없어지는 것은 앞쪽에서 흐려지고, 새로 생기는 것은 뒤쪽에서 나타난다.
 * 간선은 옮겨 가는 상자를 따라 다시 잇는다.
 */
export function tween(a: Placed, b: Placed, p: number): Placed {
  if (p >= 1) return b;
  if (p <= 0) return a;
  const k = ease(p);
  const fadeOut = 1 - clamp01(p / 0.5);
  const fadeIn = clamp01((p - 0.5) / 0.5);

  const fromBox = new Map(a.boxes.map((x) => [x.key, x]));
  const toKeys = new Set(b.boxes.map((x) => x.key));
  const boxes: PBox[] = [
    ...a.boxes.filter((x) => !toKeys.has(x.key)).map((x) => ({ ...x, opacity: fadeOut })),
    ...b.boxes.map((x) => {
      const f = fromBox.get(x.key);
      return f ? { ...x, x: lerp(f.x, x.x, k), y: lerp(f.y, x.y, k), w: lerp(f.w, x.w, k), h: lerp(f.h, x.h, k) } : { ...x, opacity: fadeIn };
    }),
  ];

  // 가리킬 수 있는 자리: 둘 다 있으면 옮겨 가는 중간, 한쪽에만 있으면 그 자리
  const rects: Record<string, Rect> = { ...a.rects };
  for (const [key, r] of Object.entries(b.rects)) {
    const f = a.rects[key];
    rects[key] = f ? { x: lerp(f.x, r.x, k), y: lerp(f.y, r.y, k), w: lerp(f.w, r.w, k), h: lerp(f.h, r.h, k) } : r;
  }
  const toEdges = new Set(b.edges.map((e) => e.key));
  const fromEdges = new Set(a.edges.map((e) => e.key));
  const edges: PEdge[] = [];
  for (const e of a.edges) {
    if (toEdges.has(e.key)) continue;
    const r = routeEdge(e, rects);
    if (r) edges.push({ ...r, opacity: fadeOut });
  }
  for (const e of b.edges) {
    const r = routeEdge(e, rects);
    if (r) edges.push({ ...r, opacity: fromEdges.has(e.key) ? 1 : fadeIn });
  }

  const move = <T extends { key: string; x: number; y: number; opacity: number }>(from: T[], to: T[]): T[] => {
    const had = new Map(from.map((x) => [x.key, x]));
    const keep = new Set(to.map((x) => x.key));
    return [
      ...from.filter((x) => !keep.has(x.key)).map((x) => ({ ...x, opacity: fadeOut })),
      ...to.map((x) => {
        const f = had.get(x.key);
        return f ? { ...x, x: lerp(f.x, x.x, k), y: lerp(f.y, x.y, k) } : { ...x, opacity: fadeIn };
      }),
    ];
  };

  return { boxes, edges, tags: move(a.tags, b.tags), labels: move(a.labels, b.labels), rects, extent: b.extent };
}
