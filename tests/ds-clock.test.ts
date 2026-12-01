import { describe, expect, it } from 'vitest';
import { layoutSteps, MOVE_MS, READ_CHAR_MS, READ_MAX_MS, READ_MS, readMs, settledMs, stepAt } from '../src/ds/clock';

// 단원 그림의 재생 시계: 대본 위의 위치 → 단계 번호와 단계 안의 진행 (최종계획서 17.2, 7.9)
describe('layoutSteps', () => {
  it('단계의 길이는 옮겨 가는 시간과 자막을 읽는 시간이다', () => {
    const t = layoutSteps(['가나다', '가나다라마', '가']);
    const r = [3, 5, 1].map((n) => READ_MS + READ_CHAR_MS * n);
    expect(t.starts).toEqual([0, r[0]!, r[0]! + MOVE_MS + r[1]!]);
    expect(t.total).toBe(r[0]! + MOVE_MS + r[1]! + MOVE_MS + r[2]!);
    expect(t.move).toBe(MOVE_MS);
  });

  it('읽는 시간에는 상한이 있다', () => {
    expect(readMs('')).toBe(READ_MS);
    expect(readMs('가'.repeat(1000))).toBe(READ_MAX_MS);
  });

  it('움직임 줄이기면 옮겨 가는 시간이 없다', () => {
    const t = layoutSteps(['가', '나'], { reduced: true });
    expect(t.move).toBe(0);
    expect(t.starts[1]).toBe(readMs('가'));
    expect(stepAt(t, t.starts[1]!)).toEqual({ step: 1, p: 1, end: false });
  });
});

describe('stepAt', () => {
  const t = layoutSteps(['가', '나', '다']);
  const s1 = t.starts[1]!;

  it('첫 단계는 옮겨 올 앞 그림이 없다', () => {
    expect(stepAt(t, 0)).toEqual({ step: 0, p: 1, end: false });
    expect(stepAt(t, s1 - 1)).toEqual({ step: 0, p: 1, end: false });
    expect(stepAt(t, -50)).toEqual({ step: 0, p: 1, end: false });
  });

  it('단계의 처음 MOVE_MS 동안 앞 단계에서 옮겨 온다', () => {
    expect(stepAt(t, s1)).toEqual({ step: 1, p: 0, end: false });
    expect(stepAt(t, s1 + MOVE_MS / 2)).toEqual({ step: 1, p: 0.5, end: false });
    expect(stepAt(t, s1 + MOVE_MS)).toEqual({ step: 1, p: 1, end: false });
    expect(stepAt(t, s1 + MOVE_MS + 300)).toEqual({ step: 1, p: 1, end: false });
  });

  it('끝을 넘으면 마지막 단계에 머문다', () => {
    expect(stepAt(t, t.total)).toEqual({ step: 2, p: 1, end: true });
    expect(stepAt(t, Infinity)).toEqual({ step: 2, p: 1, end: true });
  });

  it('위치가 흐르면 단계는 뒤로 가지 않는다', () => {
    let last = 0;
    for (let ms = 0; ms <= t.total; ms += 37) {
      const v = stepAt(t, ms);
      expect(v.step).toBeGreaterThanOrEqual(last);
      expect(v.p).toBeGreaterThanOrEqual(0);
      expect(v.p).toBeLessThanOrEqual(1);
      last = v.step;
    }
    expect(last).toBe(2);
  });

  it('단계가 없으면 끝이다', () => {
    expect(stepAt(layoutSteps([]), 0)).toEqual({ step: 0, p: 1, end: true });
  });
});

describe('settledMs', () => {
  const t = layoutSteps(['가', '나', '다']);

  it('그 단계의 그림이 다 옮겨 온 자리다', () => {
    expect(settledMs(t, 0)).toBe(0);
    for (const step of [1, 2]) {
      expect(settledMs(t, step)).toBe(t.starts[step]! + MOVE_MS);
      expect(stepAt(t, settledMs(t, step))).toEqual({ step, p: 1, end: false });
    }
  });

  it('범위를 벗어난 단계는 처음과 끝으로 맞춘다', () => {
    expect(settledMs(t, -3)).toBe(0);
    expect(settledMs(t, 99)).toBe(settledMs(t, 2));
  });
});
