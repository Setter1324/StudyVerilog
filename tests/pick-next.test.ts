import { describe, expect, it } from 'vitest';
import { pickNext, type StageMeta, type Zone } from '../src/state/content';

// stages.json 내용에 기대지 않는다: 구역과 스테이지를 여기서 만든다 (최종계획서 5.2)
const zone = (id: Zone['id'], ready: boolean): Zone => ({ id, name: `구역 ${id}`, weeks: '', topics: '', ready });
const stage = (z: StageMeta['zone'], n: number): StageMeta => ({ id: `v${z}-0${n}`, zone: z, no: `${z}-${n}`, title: '', types: [] });

const ZONES = [zone(1, true), zone(2, false), zone(3, false), zone(7, true), zone(8, true), zone(9, true)];
// 구역 8은 준비됐지만 스테이지가 아직 없다
const STAGES = [stage(1, 1), stage(1, 2), stage(7, 1), stage(7, 2), stage(9, 1)];
const done = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, true as const]));

describe('pickNext', () => {
  it('처음이면 첫 스테이지', () => {
    expect(pickNext(null, {}, {}, STAGES, ZONES)).toEqual({ stage: STAGES[0], firstVisit: true, allDone: false });
  });

  it('구역을 다 끝내지 않았으면 마지막으로 연 스테이지', () => {
    expect(pickNext('v1-02', done('v1-01'), {}, STAGES, ZONES).stage.id).toBe('v1-02');
  });

  it('구역 1을 끝내면 준비 중인 2·3을 건너뛰어 7의 첫 스테이지', () => {
    expect(pickNext('v1-02', done('v1-01', 'v1-02'), {}, STAGES, ZONES)).toEqual({ stage: STAGES[2], firstVisit: false, allDone: false });
  });

  it('준비됐지만 스테이지가 없는 구역(8)도 건너뛴다', () => {
    expect(pickNext('v7-01', done('v7-01', 'v7-02'), {}, STAGES, ZONES).stage.id).toBe('v9-01');
  });

  it('뒤에 열 수 있는 구역이 없으면 다시 풀기: 정답을 본 스테이지부터', () => {
    const r = pickNext('v1-02', done('v1-01', 'v1-02'), done('v1-01'), [stage(1, 1), stage(1, 2)], ZONES);
    expect(r).toEqual({ stage: expect.objectContaining({ id: 'v1-01' }) as StageMeta, firstVisit: false, allDone: true });
  });
});
