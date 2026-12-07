import { describe, expect, it } from 'vitest';
import { lead } from '../src/world/circuit';

describe('길의 대표 값 lead', () => {
  it('한 비트는 그대로, 값이 없으면 x', () => {
    expect(['1', '0', 'x', 'z', '', undefined].map((v) => lead(v))).toEqual(['1', '0', 'x', 'z', 'x', 'x']);
  });

  it('벡터는 모두 z면 z, 모르는 비트가 있으면 x, 1이 하나라도 있으면 1, 아니면 0', () => {
    expect(['zzzz', '1x00', 'z100', '0100', '0000'].map((v) => lead(v))).toEqual(['z', 'x', 'x', '1', '0']);
  });
});
