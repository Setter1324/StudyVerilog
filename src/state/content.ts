// 콘텐츠 JSON을 읽는 곳. 화면 코드는 여기서만 콘텐츠를 가져온다. (최종계획서 9.4, 14.3)
import stagesJson from '../../content/verilog/stages.json';
import zonesJson from '../../content/verilog/zones.json';
import type { StageData as StageDataBase } from '../sim/stage';
import type { ZoneId } from '../ui';
import type { SceneSpec } from '../world/circuit';

export interface Zone {
  id: ZoneId;
  name: string;
  weeks: string;
  topics: string;
  ready: boolean;
}

export interface StageMeta {
  id: string;
  zone: ZoneId;
  no: string;
  title: string;
  types: string[];
  preview?: string[];
}

export const SUBJECT = { name: zonesJson.subject, weeks: zonesJson.weeks };
export const ZONES = zonesJson.zones as Zone[];
export const STAGES = stagesJson.stages as StageMeta[];
export const TYPE_NAMES = stagesJson.types as Record<string, string>;

export const stagesOf = (zone: number) => STAGES.filter((s) => s.zone === zone);
export const stageById = (id: string) => STAGES.find((s) => s.id === id);
export const zoneById = (id: number) => ZONES.find((z) => z.id === id);
/** 열 수 있는 구역: 준비됐고 스테이지가 하나라도 있다. 아니면 화면은 "준비 중"으로 다룬다 */
export const zoneOpen = (z: Zone) => z.ready && stagesOf(z.id).length > 0;

/**
 * 이어서 할 스테이지: 마지막으로 연 것, 그 구역을 다 끝냈으면 그 뒤의 열 수 있는 첫 구역의 첫 스테이지 (5.2).
 * stages, zones는 테스트용이다
 */
export function pickNext(
  last: string | null,
  done: Record<string, true>,
  peeked: Record<string, true> = {},
  stages: StageMeta[] = STAGES,
  zones: Zone[] = ZONES,
): { stage: StageMeta; firstVisit: boolean; allDone: boolean } {
  const first = stages[0]!;
  if (!last) return { stage: first, firstVisit: true, allDone: false };
  const cur = stages.find((st) => st.id === last) ?? first;
  const zoneStages = stages.filter((st) => st.zone === cur.zone);
  if (zoneStages.every((st) => done[st.id])) {
    // 사이의 준비 중인 구역(구역 1 다음의 2~6)은 건너뛴다
    const nextFirst = zones
      .filter((z) => z.ready && z.id > cur.zone)
      .map((z) => stages.find((st) => st.zone === z.id))
      .find((st) => st !== undefined);
    if (nextFirst) return { stage: nextFirst, firstVisit: false, allDone: false };
    // 다시 풀기: 정답을 보고 통과한 스테이지가 있으면 그것부터 (게이트 입구 계획 7장)
    const retry = zoneStages.find((st) => peeked[st.id]) ?? cur;
    return { stage: retry, firstVisit: false, allDone: true };
  }
  return { stage: cur, firstVisit: false, allDone: false };
}

/** 스테이지 본문 (최종계획서 9.4). content/verilog/stages/<id>.json */
export type StageData = StageDataBase<SceneSpec>;

const bodies = import.meta.glob<StageData>('../../content/verilog/stages/*.json', { eager: true, import: 'default' });
export const stageData = (id: string): StageData | undefined =>
  Object.entries(bodies).find(([path]) => path.endsWith(`/${id}.json`))?.[1];
