import { describe, expect, it } from 'vitest';
import lecturesJson from '../content/ds/lectures.json';
import { checkIndex, checkUnit } from '../src/ds/check';
import type { DsLecture, DsUnit } from '../src/ds/types';

// 데이터 구조 콘텐츠의 형식 (최종계획서 17.3)
const units = Object.values(import.meta.glob<DsUnit>('../content/ds/units/*.json', { eager: true, import: 'default' }));

describe('데이터 구조 콘텐츠', () => {
  it('목록과 단원 파일이 서로 맞는다', () => {
    expect(checkIndex(lecturesJson.lectures as DsLecture[], units, lecturesJson.unitTitles)).toEqual([]);
  });

  for (const u of units) {
    it(`${u.id}: 형식이 맞다`, () => {
      expect(checkUnit(u)).toEqual([]);
    });
  }

  it('검사기는 틀린 단원을 잡는다', () => {
    const bad = {
      id: 'd99-01',
      title: 't',
      concept: ['c'],
      viz: { title: 'v', frames: [{ say: 's', nodes: [{ id: 'a', at: [0, 0], text: 'A' }], edges: [{ from: 'a', to: 'zz' }] }] },
      quiz: [{ kind: 'choice', prompt: 'p', why: 'w', choices: ['O', 'X'], answer: 2 }],
    } as unknown as DsUnit;
    expect(checkUnit(bad).length).toBe(3); // 단계가 하나, 간선 끝이 없음, 답이 보기 밖
  });
});
