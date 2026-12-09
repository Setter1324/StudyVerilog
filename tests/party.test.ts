import { describe, expect, it, vi } from 'vitest';
import { burst, duration, fade, fireParty, onParty, PALETTE, place, stopParty, type Particle, type PartyKind } from '../src/fx/party';
import { rng, shuffle } from '../src/fx/random';

const W = 390;
const H = 844;
const at = (p: Particle, ms: number) => {
  const out = { x: 0, y: 0 };
  return place(p, ms, out) ? out : null;
};
const of = (kind: PartyKind, seed = 1) => burst(kind, W, H, rng(seed));

describe('씨앗으로 만드는 난수', () => {
  it('같은 씨앗이면 같은 수가 나온다', () => {
    const a = rng(42);
    const b = rng(42);
    const c = rng(43);
    const xs = Array.from({ length: 20 }, () => a());
    expect(Array.from({ length: 20 }, () => b())).toEqual(xs);
    expect(Array.from({ length: 20 }, () => c())).not.toEqual(xs);
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
  });

  it('섞어도 들어 있는 것은 그대로다', () => {
    const list = [1, 2, 3, 4, 5, 6, 7, 8];
    const mixed = shuffle(list, rng(3));
    expect([...mixed].sort((a, b) => a - b)).toEqual(list);
    expect(mixed).not.toEqual(list);
    expect(list).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(shuffle(list, rng(3))).toEqual(mixed);
    expect(shuffle([], rng(1))).toEqual([]);
  });
});

describe('축하 효과', () => {
  it('같은 씨앗이면 같은 조각이 나온다', () => {
    expect(of('correct', 7)).toEqual(of('correct', 7));
    expect(of('correct', 7)).not.toEqual(of('correct', 8));
  });

  it('맞히면 왼쪽, 오른쪽, 아래에서 터지고 위에서 내린다', () => {
    const ps = of('correct');
    const from = (source: Particle['from']) => ps.filter((p) => p.from === source);
    expect(from('left').length).toBeGreaterThanOrEqual(20);
    expect(from('right').length).toBeGreaterThanOrEqual(20);
    expect(from('bottom').length).toBeGreaterThanOrEqual(12);
    expect(from('rain').length).toBeGreaterThanOrEqual(12);

    // 왼쪽 폭죽: 화면 왼쪽 아래 구석에서 오른쪽 위로
    for (const p of from('left')) {
      expect(p.x).toBeLessThan(0);
      expect(p.y).toBeGreaterThan(H * 0.8);
      expect(p.vx).toBeGreaterThan(0);
      expect(p.vy).toBeLessThan(0);
    }
    // 오른쪽 폭죽: 오른쪽 아래 구석에서 왼쪽 위로
    for (const p of from('right')) {
      expect(p.x).toBeGreaterThan(W);
      expect(p.y).toBeGreaterThan(H * 0.8);
      expect(p.vx).toBeLessThan(0);
      expect(p.vy).toBeLessThan(0);
    }
    // 아래 폭죽: 화면 아래 가운데에서 위로
    for (const p of from('bottom')) {
      expect(p.y).toBeGreaterThan(H);
      expect(Math.abs(p.x - W / 2)).toBeLessThan(W * 0.1);
      expect(p.vy).toBeLessThan(0);
    }
  });

  it('비는 화면 위 밖에서 태어나 아래 밖까지 떨어진다', () => {
    const rain = of('correct').filter((p) => p.from === 'rain');
    for (const p of rain) {
      expect(p.y).toBeLessThan(0);
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(W);
      // 시간이 갈수록 내려간다
      const ys = [0.1, 0.3, 0.5, 0.7, 0.9].map((f) => at(p, p.born + p.life * f)!.y);
      for (let i = 1; i < ys.length; i++) expect(ys[i]!).toBeGreaterThan(ys[i - 1]!);
      // 수명이 다하기 전에 화면 아래를 지난다
      expect(at(p, p.born + p.life * 0.999)!.y).toBeGreaterThan(H);
    }
  });

  it('폭죽 조각은 솟았다가 떨어진다', () => {
    for (const p of of('correct').filter((q) => q.from === 'left' || q.from === 'right' || q.from === 'bottom')) {
      const top = Math.min(...[0.05, 0.1, 0.2, 0.3, 0.4].map((f) => at(p, p.born + p.life * f)!.y));
      // 태어난 곳보다 위로 올라갔다가
      expect(top).toBeLessThan(p.y - H * 0.15);
      // 마지막에는 꼭대기보다 아래에 있다
      expect(at(p, p.born + p.life * 0.999)!.y).toBeGreaterThan(top);
    }
  });

  it('태어나기 전과 수명이 끝난 뒤에는 그리지 않는다', () => {
    const ps = of('combo');
    for (const p of ps) {
      expect(at(p, p.born - 1)).toBeNull();
      expect(at(p, p.born + p.life + 1)).toBeNull();
      expect(at(p, p.born)).toEqual({ x: p.x + (p.sway ? p.sway * Math.sin(p.spin) : 0), y: p.y });
      expect(fade(p, p.born)).toBe(1);
      expect(fade(p, p.born + p.life)).toBeCloseTo(0, 9);
      expect(fade(p, p.born + p.life + 50)).toBe(0);
      const mid = fade(p, p.born + p.life * 0.9);
      expect(mid).toBeGreaterThan(0);
      expect(mid).toBeLessThan(1);
    }
    const end = duration(ps);
    expect(end).toBeGreaterThan(1500);
    expect(ps.every((p) => at(p, end + 1) === null)).toBe(true);
    expect(duration([])).toBe(0);
  });

  it('불꽃은 올라간 자리에서 터진다', () => {
    const ps = of('combo');
    const rockets = ps.filter((p) => p.from === 'rocket');
    const sparks = ps.filter((p) => p.from === 'spark');
    expect(rockets).toHaveLength(2);
    expect(sparks.length).toBeGreaterThanOrEqual(40);
    for (const r of rockets) {
      const top = at(r, r.born + r.life * 0.999999)!;
      expect(top.y).toBeLessThan(H * 0.4);
      const mine = sparks.filter((s) => Math.abs(s.born - (r.born + r.life)) < 1e-6);
      expect(mine.length).toBeGreaterThanOrEqual(20);
      for (const s of mine) {
        expect(s.x).toBeCloseTo(top.x, 1);
        expect(s.y).toBeCloseTo(top.y, 1);
      }
    }
  });

  it('이어 맞히면 더 크게, 끝내면 가장 크게 터진다', () => {
    const correct = of('correct');
    const combo = of('combo');
    const finish = of('finish');
    expect(combo.length).toBeGreaterThan(correct.length);
    expect(finish.length).toBeGreaterThan(combo.length * 2);
    expect(duration(finish)).toBeGreaterThan(duration(correct));
    // 휴대폰에서도 조각이 너무 많지 않다
    expect(finish.length).toBeLessThan(700);
    expect(correct.length).toBeLessThan(140);
  });

  it('넓은 화면에서는 조각을 더 뿌리고 크기에 맞춰 멀리 간다', () => {
    const phone = burst('correct', 390, 844, rng(5));
    const ipad = burst('correct', 1180, 820, rng(5));
    expect(ipad.length).toBeGreaterThan(phone.length);
    const reach = (ps: Particle[], w: number) => Math.max(...ps.filter((p) => p.from === 'left').map((p) => at(p, p.born + p.life * 0.999)!.x)) / w;
    // 왼쪽 폭죽이 화면 폭의 절반쯤까지 간다(화면이 넓어도 같은 비율)
    expect(reach(phone, 390)).toBeGreaterThan(0.4);
    expect(reach(ipad, 1180)).toBeGreaterThan(0.4);
    expect(reach(ipad, 1180)).toBeLessThan(0.75);
  });

  it('짝을 맞추면 그 자리에서 작게 터진다', () => {
    const ps = burst('match', W, H, rng(2), { x: 120, y: 300 });
    expect(ps.length).toBeGreaterThanOrEqual(12);
    expect(ps.length).toBeLessThan(40);
    expect(ps.every((p) => p.from === 'spot' && p.x === 120 && p.y === 300 && p.born === 0)).toBe(true);
    expect(duration(ps)).toBeLessThan(1200);
    // 자리를 주지 않으면 화면 가운데
    expect(burst('match', W, H, rng(2)).every((p) => p.x === W / 2 && p.y === H / 2)).toBe(true);
  });

  it('조각의 색은 팔레트 안에 있다', () => {
    for (const kind of ['correct', 'combo', 'finish', 'match'] as const) {
      for (const p of of(kind)) {
        expect(Number.isInteger(p.color)).toBe(true);
        expect(p.color).toBeGreaterThanOrEqual(0);
        expect(p.color).toBeLessThan(PALETTE.length);
        expect(p.size).toBeGreaterThan(0);
        expect(p.life).toBeGreaterThan(0);
      }
    }
  });

  it('축하를 알리면 듣는 곳이 받고, 그만 들으면 받지 않는다', () => {
    const heard = vi.fn();
    const off = onParty(heard);
    fireParty('correct');
    fireParty('match', { x: 1, y: 2 });
    stopParty();
    expect(heard.mock.calls).toEqual([['correct', undefined], ['match', { x: 1, y: 2 }], ['stop']]);
    off();
    fireParty('finish');
    expect(heard).toHaveBeenCalledTimes(3);
    // 듣는 곳이 없어도 탈이 없다
    expect(() => fireParty('combo')).not.toThrow();
  });
});
