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

/** 이어서 할 스테이지: 마지막으로 연 것, 그 구역을 다 끝냈으면 다음 구역의 첫 스테이지 (5.2) */
export function pickNext(
  last: string | null,
  done: Record<string, true>,
  peeked: Record<string, true> = {},
): { stage: StageMeta; firstVisit: boolean; allDone: boolean } {
  const first = STAGES[0]!;
  if (!last) return { stage: first, firstVisit: true, allDone: false };
  const cur = stageById(last) ?? first;
  const zoneStages = stagesOf(cur.zone);
  if (zoneStages.every((st) => done[st.id])) {
    const nextZone = zoneById(cur.zone + 1);
    const nextFirst = nextZone?.ready ? stagesOf(nextZone.id)[0] : undefined;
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
