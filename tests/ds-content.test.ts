import { describe, expect, it } from 'vitest';
import lecturesJson from '../content/ds/lectures.json';
import { checkCodeIndex, checkCodeUnit, checkIndex, checkUnit } from '../src/ds/check';
import type { DsCodeUnit, DsLecture, DsUnit } from '../src/ds/types';

// 데이터 구조 콘텐츠의 형식 (최종계획서 17.3)
const units = Object.values(import.meta.glob<DsUnit>('../content/ds/units/*.json', { eager: true, import: 'default' }));
// 2부 단원. 정답 예시가 expect를 내는지는 엔진이 필요해서 CI의 golden 작업(engine/cxx/units.mjs)이 본다
const code = Object.values(import.meta.glob<DsCodeUnit>('../content/ds/code/*.json', { eager: true, import: 'default' }));

describe('데이터 구조 콘텐츠', () => {
  it('목록과 단원 파일이 서로 맞는다', () => {
    expect(checkIndex(lecturesJson.lectures as DsLecture[], units, lecturesJson.unitTitles)).toEqual([]);
  });

  for (const u of units) {
    it(`${u.id}: 형식이 맞다`, () => {
      expect(checkUnit(u)).toEqual([]);
    });
  }

  it('2부 목록과 단원 파일이 서로 맞는다', () => {
    expect(checkCodeIndex(lecturesJson.lectures as DsLecture[], code, lecturesJson.codeTitles)).toEqual([]);
  });

  for (const u of code) {
    it(`${u.id}: 2부 형식이 맞다`, () => {
      expect(checkCodeUnit(u)).toEqual([]);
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

  it('검사기는 겹친 상자를 잡고, 맞닿은 띠의 칸은 겹침으로 보지 않는다', () => {
    const unit = (nodes: unknown[], strips: unknown[] = []) =>
      ({
        id: 'd99-01',
        title: 't',
        concept: ['c'],
        viz: { title: 'v', frames: [0, 1].map(() => ({ say: 's', nodes, strips })) },
        quiz: [{ kind: 'number', prompt: 'p', why: 'w', answer: 1 }],
      }) as unknown as DsUnit;
    const wide = { id: 'a', at: [0, 0], text: '10 | 20', w: 2 };
    expect(checkUnit(unit([wide, { id: 'b', at: [1, 0], text: 'B' }])).length).toBe(2); // 단계 둘 다
    expect(checkUnit(unit([wide, { id: 'b', at: [2, 0], text: 'B' }]))).toEqual([]);
    expect(checkUnit(unit([{ id: 'b', at: [1, 1], text: 'B' }], [{ id: 's', at: [0, 1], cells: [{ text: '1' }, { text: '2' }] }])).length).toBe(2);
    expect(checkUnit(unit([], [{ id: 's', at: [0, 0], cells: [{ text: '1' }, { text: '2' }] }, { id: 't', at: [0, 1], cells: [{ text: '3' }] }]))).toEqual([]);
  });
});
