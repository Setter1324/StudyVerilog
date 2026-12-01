import { describe, expect, it } from 'vitest';
import { unitOrder } from '../src/ds/progress';
import { hasUnit, lectureOf, LECTURES, loadUnit, nextUnit, unitTitle } from '../src/state/dsContent';

// 콘텐츠 읽기: 목록은 처음부터, 단원 본문은 열 때 불러온다 (최종계획서 17.2)
describe('데이터 구조 콘텐츠 읽기', () => {
  const ids = unitOrder(LECTURES);

  it('목록의 모든 단원에 본문 파일과 제목이 있다', () => {
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) {
      expect(hasUnit(id)).toBe(true);
      expect(unitTitle(id)).not.toBe(id);
      expect(lectureOf(id)?.units).toContain(id);
    }
  });

  it('본문을 불러오면 그 단원이고, 목록의 제목과 같다', async () => {
    for (const id of [ids[0]!, ids[ids.length - 1]!]) {
      const unit = await loadUnit(id);
      expect(unit?.id).toBe(id);
      expect(unit?.title).toBe(unitTitle(id));
      // 한 번 받은 것은 같은 것을 돌려준다
      expect(await loadUnit(id)).toBe(unit);
    }
  });

  it('없는 단원은 undefined이고 제목은 id 그대로다', async () => {
    expect(hasUnit('d99-99')).toBe(false);
    expect(await loadUnit('d99-99')).toBeUndefined();
    expect(unitTitle('d99-99')).toBe('d99-99');
    expect(lectureOf('d99-99')).toBeUndefined();
  });

  it('다음 단원은 강의를 넘어간다', () => {
    expect(nextUnit(ids[0]!)).toBe(ids[1]);
    expect(nextUnit(ids[ids.length - 1]!)).toBeUndefined();
    const first = LECTURES.find((l) => l.units.length > 0)!;
    const lastOfFirst = first.units[first.units.length - 1]!;
    const after = nextUnit(lastOfFirst);
    if (after !== undefined) expect(lectureOf(after)?.id).not.toBe(first.id);
  });
});
