import { describe, expect, it } from 'vitest';
import {
  arrowHead,
  CELL_H,
  CELL_W,
  edgePoint,
  fitFont,
  FONT,
  NODE_GAP,
  NODE_H,
  PAD,
  placeScene,
  STRIP_H,
  textEm,
  tween,
  viewBoxOf,
} from '../src/ds/layout';
import { SAMPLE_SCENE } from '../src/ds/sample';
import type { DsScene, DsUnit } from '../src/ds/types';

// 데이터 구조 그림의 자리 계산 (최종계획서 17.2)
const units = Object.values(import.meta.glob<DsUnit>('../content/ds/units/*.json', { eager: true, import: 'default' }));
const box = (scene: DsScene, key: string) => placeScene(scene).boxes.find((b) => b.key === key)!;

describe('격자 자리 → 화면 좌표', () => {
  it('노드는 격자 칸의 가운데에 놓인다', () => {
    const b = box({ nodes: [{ id: 'a', at: [2, 1], text: 'A' }] }, 'a');
    expect([b.x, b.y]).toEqual([2.5 * CELL_W, 1.5 * CELL_H]);
    expect([b.w, b.h]).toEqual([CELL_W - NODE_GAP, NODE_H]);
    expect(b.kind).toBe('node');
  });

  it('소수 자리도 그대로 옮긴다', () => {
    const b = box({ nodes: [{ id: 'a', at: [1, 0.6], text: 'A' }] }, 'a');
    expect(b.y).toBeCloseTo(1.1 * CELL_H);
  });

  it('w칸짜리 노드는 at에서 오른쪽으로 w칸을 차지한다', () => {
    const b = box({ nodes: [{ id: 'a', at: [3, 0], text: '10 | 20', w: 2 }] }, 'a');
    expect(b.w).toBe(2 * CELL_W - NODE_GAP);
    expect(b.x).toBe(4 * CELL_W);
  });

  it('가로 띠의 칸은 한 칸씩 오른쪽으로 붙는다', () => {
    const scene: DsScene = { strips: [{ id: 'q', at: [1, 2], cells: [{ text: 'A', idx: '0' }, { text: 'B' }, { text: '' }] }] };
    const p = placeScene(scene);
    expect(p.boxes.map((b) => b.key)).toEqual(['q:0', 'q:1', 'q:2']);
    expect(p.boxes.map((b) => b.x)).toEqual([1.5 * CELL_W, 2.5 * CELL_W, 3.5 * CELL_W]);
    expect(p.boxes.every((b) => b.w === CELL_W && b.h === STRIP_H && b.kind === 'cell')).toBe(true);
    expect(p.boxes[0]!.idxAt).toBe('below');
    // 띠 전체도 가리킬 수 있다
    expect(p.rects.q).toEqual({ x: 2.5 * CELL_W, y: 2.5 * CELL_H, w: 3 * CELL_W, h: STRIP_H });
  });

  it('세로 띠의 칸은 한 칸씩 아래로 붙고 격자 한 칸을 다 쓴다', () => {
    const scene: DsScene = { strips: [{ id: 'h', at: [0, 0], vertical: true, label: '표', cells: [{ text: '', idx: '0' }, { text: '' }] }] };
    const p = placeScene(scene);
    expect(p.boxes.map((b) => b.y)).toEqual([0.5 * CELL_H, 1.5 * CELL_H]);
    expect(p.boxes.every((b) => b.h === CELL_H)).toBe(true);
    expect(p.boxes[0]!.idxAt).toBe('left');
    expect(p.labels[0]).toMatchObject({ text: '표', anchor: 'middle' });
  });

  it('위아래로 쌓은 가로 띠(행렬): 윗줄의 번호는 칸 위에 적어 아랫줄과 겹치지 않는다', () => {
    const row = (id: string, y: number, idx: boolean) => ({ id, at: [1, y] as [number, number], cells: ['0', '1', '0'].map((text, i) => (idx ? { text, idx: String(i) } : { text })) });
    const p = placeScene({ strips: [row('r0', 0, true), row('r1', 1, false), row('r2', 2, false)], tags: [{ text: 'j', to: 'r0:1' }] });
    const cell = (key: string) => p.boxes.find((b) => b.key === key)!;
    expect(cell('r0:0').idxAt).toBe('above');
    // 이름표는 그 번호 위를 가리킨다
    expect(p.tags[0]!.y).toBeLessThan(cell('r0:1').y - STRIP_H / 2);
    // 번호 자리만큼 그림 틀이 위로 넓어진다
    const plain = placeScene({ strips: [row('r0', 0, false), row('r1', 1, false)] });
    expect(placeScene({ strips: [row('r0', 0, true), row('r1', 1, false)] }).extent.y0).toBeLessThan(plain.extent.y0);
    // 혼자 있는 띠, 맨 아랫줄, 옆으로 비켜 있는 띠는 그대로 아래에 적는다
    expect(box({ strips: [row('a', 0, true)] }, 'a:0').idxAt).toBe('below');
    expect(placeScene({ strips: [row('r0', 0, false), row('r1', 1, true)] }).boxes.find((b) => b.key === 'r1:0')!.idxAt).toBe('below');
    const apart = placeScene({ strips: [row('a', 0, true), { ...row('b', 1, false), at: [6, 1] }] });
    expect(apart.boxes.find((b) => b.key === 'a:0')!.idxAt).toBe('below');
    // 위에도 아래에도 띠가 있는 가운데 줄은 아래에 둔다(위로 올려도 겹친다)
    const mid = placeScene({ strips: [row('r0', 0, false), row('r1', 1, true), row('r2', 2, false)] });
    expect(mid.boxes.find((b) => b.key === 'r1:0')!.idxAt).toBe('below');
  });

  it('긴 글자는 상자에 맞게 줄인다', () => {
    expect(fitFont('A', 40, FONT.box)).toBe(FONT.box);
    expect(fitFont('SEPTEMBER', 40, FONT.box)).toBeLessThan(FONT.box);
    expect(fitFont('아주아주아주아주아주 긴 글자', 40, FONT.box)).toBe(FONT.min);
    expect(textEm('가나')).toBe(2);
    expect(textEm('AB')).toBeLessThan(2);
  });
});

describe('간선', () => {
  it('상자의 가장자리에서 가장자리로 잇는다', () => {
    const p = placeScene({
      nodes: [
        { id: 'a', at: [0, 0], text: 'A' },
        { id: 'b', at: [3, 0], text: 'B' },
      ],
      edges: [{ from: 'a', to: 'b' }],
    });
    const e = p.edges[0]!;
    const a = p.rects.a!;
    const b = p.rects.b!;
    expect(e.y1).toBe(a.y);
    expect(e.x1).toBeGreaterThan(a.x + a.w / 2);
    expect(e.x2).toBeLessThan(b.x - b.w / 2);
    expect(e.loop).toBe(false);
  });

  it('edgePoint는 가까운 변에서 멈춘다', () => {
    const r = { x: 0, y: 0, w: 40, h: 20 };
    expect(edgePoint(r, 100, 0, 0)).toEqual([20, 0]);
    expect(edgePoint(r, 0, 100, 0)).toEqual([0, 10]);
    const [x, y] = edgePoint(r, 100, 100, 0);
    expect([x, y]).toEqual([10, 10]);
    // 겹칠 만큼 가까우면 절반을 넘지 않는다
    expect(edgePoint(r, 10, 0, 0)).toEqual([5, 0]);
    expect(edgePoint(r, 0, 0, 0)).toEqual([0, 0]);
  });

  it('방향이 없는 간선은 끝을 바꿔 적어도 같은 간선이다', () => {
    const nodes = [
      { id: 'MAR', at: [0, 0] as [number, number], text: 'MAR' },
      { id: 'MAY', at: [1, 1] as [number, number], text: 'MAY' },
    ];
    const a = placeScene({ nodes, edges: [{ from: 'MAR', to: 'MAY' }] });
    const b = placeScene({ nodes, edges: [{ from: 'MAY', to: 'MAR' }] });
    expect(a.edges[0]!.key).toBe(b.edges[0]!.key);
    // 화살표는 방향이 다르면 다른 간선이다
    const c = placeScene({ nodes, edges: [{ from: 'MAR', to: 'MAY', arrow: true }] });
    const d = placeScene({ nodes, edges: [{ from: 'MAY', to: 'MAR', arrow: true }] });
    expect(c.edges[0]!.key).not.toBe(d.edges[0]!.key);
  });

  it('마주 보는 화살표 둘은 서로 떨어진다', () => {
    const p = placeScene({
      nodes: [
        { id: 'a', at: [0, 0], text: 'A' },
        { id: 'b', at: [3, 0], text: 'B' },
      ],
      edges: [
        { from: 'a', to: 'b', arrow: true },
        { from: 'b', to: 'a', arrow: true },
      ],
    });
    const [ab, ba] = p.edges;
    expect(ab!.y1).not.toBe(ba!.y1);
    expect(ab!.y1 + ba!.y1).toBeCloseTo(2 * p.rects.a!.y);
  });

  it('띠의 칸과 띠 전체, 자기 자신에게도 잇는다', () => {
    const p = placeScene({
      nodes: [{ id: 'n', at: [3, 0], text: 'N' }],
      strips: [{ id: 't', at: [0, 2], cells: [{ text: '1' }, { text: '2' }] }],
      edges: [
        { from: 't:1', to: 'n', arrow: true },
        { from: 'n', to: 't', arrow: true },
        { from: 'n', to: 'n', arrow: true },
      ],
    });
    expect(p.edges).toHaveLength(3);
    expect(p.edges[2]!.loop).toBe(true);
  });

  it('화살촉은 끝점에 닿고 선은 화살촉의 밑변에서 멈춘다', () => {
    const { points, end } = arrowHead(0, 0, 100, 0, 8);
    expect(points[0]).toEqual([100, 0]);
    expect(end).toEqual([92, 0]);
    expect(points[1]![0]).toBe(92);
    expect(points[1]![1]).toBe(-points[2]![1]);
    // 화살촉보다 짧은 선
    expect(arrowHead(0, 0, 4, 0, 8).end).toEqual([0, 0]);
    expect(arrowHead(1, 1, 1, 1).points).toEqual([]);
  });
});

describe('이름표', () => {
  it('노드의 위 가장자리를 가리키고, 같은 곳을 가리키면 옆으로 나란히 놓인다', () => {
    const p = placeScene({
      nodes: [{ id: 'a', at: [1, 1], text: 'A' }],
      tags: [
        { text: 'a', to: 'a' },
        { text: 'f', to: 'a' },
      ],
    });
    const [t1, t2] = p.tags;
    expect(t1!.y).toBe(p.rects.a!.y - NODE_H / 2);
    expect(t1!.side).toBe('top');
    expect(t1!.x).toBeLessThan(p.rects.a!.x);
    expect(t2!.x).toBeGreaterThan(p.rects.a!.x);
    expect(t1!.x + t1!.w / 2).toBeLessThan(t2!.x - t2!.w / 2);
  });

  it('세로 띠의 칸은 오른쪽에서 가리킨다', () => {
    const p = placeScene({
      strips: [{ id: 's', at: [0, 0], vertical: true, cells: [{ text: '1' }, { text: '2' }] }],
      tags: [{ text: 'top', to: 's:1' }],
    });
    expect(p.tags[0]).toMatchObject({ side: 'right', x: CELL_W, y: 1.5 * CELL_H });
  });
});

describe('그림 크기', () => {
  it('모든 단계에서 가장 큰 범위로 정한다', () => {
    const a = placeScene({ nodes: [{ id: 'a', at: [0, 0], text: 'A' }] });
    const b = placeScene({ nodes: [{ id: 'b', at: [5, 3], text: 'B' }] });
    const v = viewBoxOf([a, b]);
    expect(v.x).toBe(NODE_GAP / 2 - PAD);
    expect(v.y).toBe((CELL_H - NODE_H) / 2 - PAD);
    expect(v.x + v.w).toBe(6 * CELL_W - NODE_GAP / 2 + PAD);
    expect(v.y + v.h).toBe(3 * CELL_H + (CELL_H + NODE_H) / 2 + PAD);
    // 한 단계만 봐도, 순서를 바꿔도 틀은 같다
    expect(viewBoxOf([b, a])).toEqual(v);
  });

  it('이름표, 아래 작은 글씨, 띠의 이름과 번호가 틀 안에 들어온다', () => {
    const plain = viewBoxOf([placeScene({ nodes: [{ id: 'a', at: [0, 0], text: 'A' }] })]);
    const tagged = viewBoxOf([placeScene({ nodes: [{ id: 'a', at: [0, 0], text: 'A', sub: 'BF 0' }], tags: [{ text: 'cur', to: 'a' }] })]);
    expect(tagged.y).toBeLessThan(plain.y);
    expect(tagged.y + tagged.h).toBeGreaterThan(plain.y + plain.h);
    const strip = viewBoxOf([placeScene({ strips: [{ id: 'q', at: [2, 0], label: '큐', cells: [{ text: 'A', idx: '0' }] }] })]);
    expect(strip.x).toBeLessThan(2 * CELL_W - PAD);
    expect(strip.y + strip.h).toBeGreaterThan(CELL_H / 2 + STRIP_H / 2 + PAD);
  });

  it('빈 그림도 틀이 있다', () => {
    const v = viewBoxOf([placeScene({})]);
    expect(v.w).toBeGreaterThan(0);
    expect(v.h).toBeGreaterThan(0);
    expect(viewBoxOf([]).w).toBeGreaterThan(0);
  });

  for (const u of units) {
    it(`${u.id}: 모든 단계의 상자가 틀 안에 있고 간선은 모두 이어진다`, () => {
      const frames = u.viz?.frames ?? [];
      const placed = frames.map(placeScene);
      const v = viewBoxOf(placed);
      placed.forEach((p, i) => {
        expect(p.edges).toHaveLength(frames[i]!.edges?.length ?? 0);
        for (const b of p.boxes) {
          expect(b.x - b.w / 2).toBeGreaterThanOrEqual(v.x);
          expect(b.x + b.w / 2).toBeLessThanOrEqual(v.x + v.w);
          expect(b.y - b.h / 2).toBeGreaterThanOrEqual(v.y);
          expect(b.y + b.h / 2).toBeLessThanOrEqual(v.y + v.h);
        }
      });
    });
  }

  it('견본 그림: 형식에 있는 것(띠, 이름표, 화살표, 넓은 노드)을 모두 놓는다', () => {
    const p = placeScene(SAMPLE_SCENE);
    expect(p.edges).toHaveLength(SAMPLE_SCENE.edges!.length);
    expect(p.tags).toHaveLength(SAMPLE_SCENE.tags!.length);
    expect(p.labels).toHaveLength(2);
    expect(new Set(p.boxes.map((b) => b.key)).size).toBe(p.boxes.length);
    expect(new Set(p.edges.map((e) => e.key)).size).toBe(p.edges.length);
  });
});

describe('단계 사이에 옮겨 가기', () => {
  const a = placeScene({
    nodes: [
      { id: 'MAR', at: [0, 0], text: 'MAR' },
      { id: 'MAY', at: [1, 1], text: 'MAY' },
      { id: 'OLD', at: [3, 0], text: 'OLD' },
    ],
    edges: [
      { from: 'MAR', to: 'MAY' },
      { from: 'MAR', to: 'OLD' },
    ],
    tags: [{ text: 'A', to: 'MAR' }],
  });
  const b = placeScene({
    nodes: [
      { id: 'MAR', at: [0, 1], text: 'MAR', mark: 'now' },
      { id: 'MAY', at: [1, 0], text: 'MAY' },
      { id: 'NOV', at: [2, 1], text: 'NOV' },
    ],
    edges: [
      { from: 'MAY', to: 'MAR' },
      { from: 'MAY', to: 'NOV' },
    ],
    tags: [{ text: 'A', to: 'MAY' }],
  });
  const at = (p: number, key: string) => tween(a, b, p).boxes.find((x) => x.key === key)!;

  it('처음과 끝은 두 그림 그대로다', () => {
    expect(tween(a, b, 0)).toBe(a);
    expect(tween(a, b, 1)).toBe(b);
  });

  it('같은 id의 노드는 자리를 옮겨 간다', () => {
    const mid = at(0.5, 'MAR');
    expect(mid.y).toBeCloseTo((0.5 * CELL_H + 1.5 * CELL_H) / 2);
    expect(mid.opacity).toBe(1);
    expect(mid.mark).toBe('now');
    expect(at(0.1, 'MAR').y).toBeLessThan(at(0.9, 'MAR').y);
  });

  it('없어지는 것은 앞쪽에서 흐려지고 새로 생기는 것은 뒤쪽에서 나타난다', () => {
    expect(at(0.25, 'OLD').opacity).toBeCloseTo(0.5);
    expect(at(0.6, 'OLD').opacity).toBe(0);
    expect(at(0.4, 'NOV').opacity).toBe(0);
    expect(at(0.75, 'NOV').opacity).toBeCloseTo(0.5);
  });

  it('간선은 옮겨 가는 노드를 따라가고, 이어진 간선은 끊기지 않는다', () => {
    const mid = tween(a, b, 0.5);
    const kept = mid.edges.find((e) => e.key === 'MAR|MAY')!;
    expect(kept.opacity).toBe(1);
    const mar = mid.rects.MAR!;
    const may = mid.rects.MAY!;
    // 두 끝이 옮겨 가는 중간 자리의 상자 둘 사이에 있다
    expect(Math.min(mar.x, may.x)).toBeLessThanOrEqual(Math.min(kept.x1, kept.x2));
    expect(Math.max(mar.x, may.x)).toBeGreaterThanOrEqual(Math.max(kept.x1, kept.x2));
    expect(mid.edges.find((e) => e.key === 'MAR|OLD')!.opacity).toBe(0);
    expect(mid.edges.find((e) => e.key === 'MAY|NOV')!.opacity).toBe(0);
    expect(tween(a, b, 0.75).edges.find((e) => e.key === 'MAY|NOV')!.opacity).toBeCloseTo(0.5);
  });

  it('이름표는 옛 자리에서 새 자리로 옮겨 간다', () => {
    const t0 = a.tags[0]!;
    const t1 = b.tags[0]!;
    const mid = tween(a, b, 0.5).tags[0]!;
    expect(mid.x).toBeCloseTo((t0.x + t1.x) / 2);
    expect(mid.y).toBeCloseTo((t0.y + t1.y) / 2);
  });
});
