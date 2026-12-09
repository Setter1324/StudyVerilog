// 축하 효과의 계산: 왼쪽·오른쪽·아래에서 터지는 폭죽과 위에서 아래로 떨어지는 종이 꽃가루. (최종계획서 19.4)
// 순수 계산이다. 조각마다 처음 자리와 속도만 정해 두고, 어느 때의 자리든 식 하나로 구한다.
// 그래서 같은 씨앗이면 같은 그림이고, 멈춘 장면(개발용 주소 ?fx=900)도 그대로 그릴 수 있다.

/**
 * correct 문제를 맞혔다 · combo 여러 문제를 이어 맞혔다 · finish 한 번 풀기를 끝냈다 ·
 * match 짝 하나를 맞췄다(그 자리에서 작게 터진다)
 */
export type PartyKind = 'correct' | 'combo' | 'finish' | 'match';

/** rect 종이 조각 · dot 불꽃 · streak 올라가는 불줄기 · petal 꽃잎 · star 별 */
export type Shape = 'rect' | 'dot' | 'streak' | 'petal' | 'star';

/** 조각이 태어난 곳. 테스트와 설명에 쓴다 */
export type Source = 'left' | 'right' | 'bottom' | 'rain' | 'rocket' | 'spark' | 'spot';

export interface Particle {
  from: Source;
  shape: Shape;
  /** 효과가 시작한 뒤 태어나는 때(ms) */
  born: number;
  /** 사는 시간(ms) */
  life: number;
  /** 태어난 자리(px). 화면 왼쪽 위가 (0, 0)이고 y는 아래로 커진다 */
  x: number;
  y: number;
  /** 처음 속도(px/s) */
  vx: number;
  vy: number;
  /** 중력(px/s²) */
  g: number;
  /** 공기 저항(1/s). 클수록 빨리 느려지고, 떨어지는 속도는 g / drag에서 멈춘다 */
  drag: number;
  size: number;
  /** 팔레트의 번호 */
  color: number;
  /** 처음 각도(rad)와 도는 빠르기(rad/s) */
  spin: number;
  spinV: number;
  /** 좌우로 흔들리는 폭(px)과 빠르기(rad/s) */
  sway: number;
  swayV: number;
}

/** 팔레트: tokens.css의 --party-1 … --party-6, 그다음이 꽃잎 색(--party-petal) */
export const PALETTE = ['--party-1', '--party-2', '--party-3', '--party-4', '--party-5', '--party-6', '--party-petal'] as const;
const PETAL = 6;
const GOLD = 1;

export interface Point {
  x: number;
  y: number;
}

/**
 * 조각의 자리. 아직 태어나지 않았거나 수명이 끝났으면 false.
 * 공기 저항이 속도에 비례할 때의 식이다: v(t) = g/k + (v0 − g/k)·e^(−kt)
 */
export function place(p: Particle, ms: number, out: Point): boolean {
  const age = ms - p.born;
  if (age < 0 || age > p.life) return false;
  const t = age / 1000;
  const k = p.drag;
  if (k > 0) {
    const e = (1 - Math.exp(-k * t)) / k;
    const term = p.g / k;
    out.x = p.x + p.vx * e;
    out.y = p.y + term * t + (p.vy - term) * e;
  } else {
    out.x = p.x + p.vx * t;
    out.y = p.y + p.vy * t + 0.5 * p.g * t * t;
  }
  if (p.sway) out.x += p.sway * Math.sin(p.swayV * t + p.spin);
  return true;
}

/** 조각의 불투명도. 수명의 마지막 4분의 1 동안 흐려진다 */
export function fade(p: Particle, ms: number): number {
  const left = p.life - (ms - p.born);
  return Math.max(0, Math.min(1, left / (p.life * 0.25)));
}

/** 효과가 끝나는 때(ms): 마지막 조각의 수명이 다하는 때 */
export function duration(particles: Particle[]): number {
  return particles.reduce((end, p) => Math.max(end, p.born + p.life), 0);
}

interface Maker {
  w: number;
  h: number;
  /** 세로 기준 배율. 화면이 커도 조각이 같은 비율만큼 올라가고 떨어진다 */
  u: number;
  rand: () => number;
  out: Particle[];
}

const between = (rand: () => number, a: number, b: number) => a + (b - a) * rand();
const pick = (rand: () => number, n: number) => Math.floor(rand() * n);

/** 종이 조각의 떨어지는 성질: 빨리 느려지고 팔랑팔랑 천천히 내려온다 */
const PAPER = { g: 900, drag: 3.2 };

/** 모서리 폭죽: 아래 구석에서 안쪽 위로 부채꼴로 쏜다. side가 1이면 왼쪽, -1이면 오른쪽 */
function popper(m: Maker, side: 1 | -1, count: number, born: number) {
  const { w, h, u, rand } = m;
  const x0 = side === 1 ? -8 : w + 8;
  for (let i = 0; i < count; i++) {
    // 가로로 가는 거리(화면 폭의 6~58%)와 솟는 힘
    const reach = between(rand, 0.06, 0.58) * w;
    const up = between(rand, 1.5, 3.1) * 800 * u;
    const star = rand() < 0.12;
    m.out.push({
      from: side === 1 ? 'left' : 'right',
      shape: star ? 'star' : 'rect',
      born: born + between(rand, 0, 90),
      life: between(rand, 2100, 3200),
      x: x0,
      y: h * between(rand, 0.86, 0.96),
      vx: side * reach * PAPER.drag,
      vy: -up,
      g: PAPER.g * u,
      drag: PAPER.drag,
      size: between(rand, 8, 14) * Math.max(1, u * 0.9),
      color: star ? GOLD : pick(rand, 6),
      spin: between(rand, 0, Math.PI * 2),
      spinV: between(rand, -9, 9),
      sway: between(rand, 0, 10),
      swayV: between(rand, 3, 7),
    });
  }
}

/** 아래 가운데에서 위로 뿜는 폭죽 */
function fountain(m: Maker, count: number, born: number) {
  const { w, h, u, rand } = m;
  for (let i = 0; i < count; i++) {
    const reach = between(rand, -0.22, 0.22) * w;
    m.out.push({
      from: 'bottom',
      shape: 'rect',
      born: born + between(rand, 0, 140),
      life: between(rand, 1900, 2900),
      x: w / 2 + between(rand, -14, 14),
      y: h + 6,
      vx: reach * PAPER.drag,
      vy: -between(rand, 1.9, 3.3) * 800 * u,
      g: PAPER.g * u,
      drag: PAPER.drag,
      size: between(rand, 8, 13) * Math.max(1, u * 0.9),
      color: pick(rand, 6),
      spin: between(rand, 0, Math.PI * 2),
      spinV: between(rand, -9, 9),
      sway: between(rand, 0, 8),
      swayV: between(rand, 3, 7),
    });
  }
}

/** 아래에서 올라가 하늘에서 둥글게 터지는 불꽃 하나. at은 터지는 자리(화면 비율) */
function rocket(m: Maker, at: Point, born: number, sparks: number) {
  const { w, h, u, rand } = m;
  const x = at.x * w;
  const top = at.y * h;
  const rise = between(rand, 0.42, 0.56); // 올라가는 시간(초)
  const dist = h + 10 - top;
  // 일정하게 느려져서 꼭대기에서 멈춘다
  m.out.push({
    from: 'rocket',
    shape: 'streak',
    born,
    life: rise * 1000,
    x,
    y: h + 10,
    vx: 0,
    vy: (-2 * dist) / rise,
    g: (2 * dist) / (rise * rise),
    drag: 0,
    size: 3.5 * Math.max(1, u),
    color: GOLD,
    spin: 0,
    spinV: 0,
    sway: 0,
    swayV: 0,
  });
  const a = pick(rand, 6);
  const b = (a + 1 + pick(rand, 5)) % 6;
  for (let i = 0; i < sparks; i++) {
    const angle = (i / sparks) * Math.PI * 2 + between(rand, -0.12, 0.12);
    const speed = between(rand, 300, 620) * u;
    m.out.push({
      from: 'spark',
      shape: 'dot',
      born: born + rise * 1000,
      life: between(rand, 850, 1350),
      x,
      y: top,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      g: 380 * u,
      drag: 2.4,
      size: between(rand, 3, 5) * Math.max(1, u * 0.9),
      color: i % 2 === 0 ? a : b,
      spin: 0,
      spinV: 0,
      sway: 0,
      swayV: 0,
    });
  }
}

/** 위에서 아래로 내리는 비: 종이 조각이나 꽃잎이 화면 위 밖에서 태어나 아래 밖까지 떨어진다 */
function rain(m: Maker, count: number, born: number, spread: number, petals: number) {
  const { w, h, u, rand } = m;
  for (let i = 0; i < count; i++) {
    const petal = rand() < petals;
    const fall = between(rand, petal ? 190 : 260, petal ? 300 : 430) * u; // 떨어지는 속도
    const drag = 3;
    const y = -between(rand, 16, 60);
    m.out.push({
      from: 'rain',
      shape: petal ? 'petal' : 'rect',
      born: born + between(rand, 0, spread),
      // 바닥을 지나갈 때까지 산다
      life: ((h - y + 40) / fall) * 1000 + 400,
      x: between(rand, 0.02, 0.98) * w,
      y,
      vx: between(rand, -24, 24),
      vy: fall * 0.7,
      g: fall * drag,
      drag,
      size: between(rand, 9, 15) * Math.max(1, u * 0.9),
      color: petal ? PETAL : pick(rand, 6),
      spin: between(rand, 0, Math.PI * 2),
      spinV: between(rand, -5, 5),
      sway: between(rand, 8, 26),
      swayV: between(rand, 1.6, 3.6),
    });
  }
}

/** 한 자리에서 작게 터진다(짝 맞추기) */
function spot(m: Maker, at: Point, count: number) {
  const { u, rand } = m;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + between(rand, -0.2, 0.2);
    const speed = between(rand, 180, 460) * u;
    const star = i % 4 === 0;
    m.out.push({
      from: 'spot',
      shape: star ? 'star' : 'dot',
      born: 0,
      life: between(rand, 600, 950),
      x: at.x,
      y: at.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 120 * u,
      g: 700 * u,
      drag: 2.6,
      size: (star ? between(rand, 9, 13) : between(rand, 3, 5)) * Math.max(1, u * 0.9),
      color: star ? GOLD : pick(rand, 6),
      spin: between(rand, 0, Math.PI * 2),
      spinV: between(rand, -8, 8),
      sway: 0,
      swayV: 0,
    });
  }
}

/**
 * 효과 하나의 조각들을 만든다.
 * @param w 화면의 폭(px)
 * @param h 화면의 높이(px)
 * @param rand 0 이상 1 미만의 난수
 * @param at match가 터지는 자리(px). 없으면 화면 가운데
 */
export function burst(kind: PartyKind, w: number, h: number, rand: () => number, at?: Point): Particle[] {
  const m: Maker = { w, h, u: Math.max(0.6, Math.min(1.8, h / 800)), rand, out: [] };
  // 넓은 화면(아이패드)에서는 조각을 조금 더 뿌린다
  const more = w >= 700 ? 1.35 : 1;
  const n = (count: number) => Math.round(count * more);

  if (kind === 'match') {
    spot(m, at ?? { x: w / 2, y: h / 2 }, 16);
    return m.out;
  }

  if (kind === 'correct') {
    popper(m, 1, n(24), 0);
    popper(m, -1, n(24), 0);
    fountain(m, n(18), 60);
    rain(m, n(18), 150, 700, 0.25);
    return m.out;
  }

  if (kind === 'combo') {
    popper(m, 1, n(30), 0);
    popper(m, -1, n(30), 0);
    fountain(m, n(22), 60);
    rocket(m, { x: between(rand, 0.2, 0.36), y: between(rand, 0.2, 0.34) }, 80, 26);
    rocket(m, { x: between(rand, 0.64, 0.8), y: between(rand, 0.18, 0.32) }, 260, 26);
    rain(m, n(34), 150, 1100, 0.5);
    return m.out;
  }

  // finish: 세 번 터지고, 불꽃 여섯 발이 차례로 올라가고, 비가 길게 내린다
  for (const born of [0, 650, 1300]) {
    popper(m, 1, n(28), born);
    popper(m, -1, n(28), born);
  }
  fountain(m, n(26), 60);
  fountain(m, n(22), 980);
  [0.5, 0.22, 0.78, 0.36, 0.64, 0.5].forEach((x, i) => {
    rocket(m, { x: x + between(rand, -0.05, 0.05), y: between(rand, 0.16, 0.36) }, 120 + i * 330, 30);
  });
  rain(m, n(96), 200, 2600, 0.45);
  return m.out;
}

// ── 알림: 화면이 "축하해요"를 부르면 그리는 곳(PartyLayer)이 듣는다 ──

/** 듣는 쪽이 받는 것: 효과 하나를 터뜨리라는 말이나 그만 그리라는 말('stop') */
type Listener = (kind: PartyKind | 'stop', at?: Point) => void;
const listeners = new Set<Listener>();

/** 축하를 듣는다. 돌려주는 함수로 그만 듣는다 */
export function onParty(listener: Listener): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** 축하한다. 그리는 곳이 없으면 아무 일도 없다 */
export function fireParty(kind: PartyKind, at?: Point): void {
  for (const l of listeners) l(kind, at);
}

/** 떠 있는 조각을 모두 거둔다. 틀렸을 때 앞 문제의 종이 꽃가루가 계속 내리지 않게 한다 */
export function stopParty(): void {
  for (const l of listeners) l('stop');
}
