// 데이터 구조 과목의 콘텐츠 JSON을 읽는 곳. 화면 코드는 여기서만 콘텐츠를 가져온다. (최종계획서 17.3)
// 형식은 src/ds/types.ts이고 PC 세션이 정한다. content.ts가 Verilog 콘텐츠를 읽는 방식과 같다.
import lecturesJson from '../../content/ds/lectures.json';
import { lectureOf as lectureOfIn, nextUnit as nextUnitIn } from '../ds/progress';
import type { DsLecture, DsUnit } from '../ds/types';

export const DS_SUBJECT = { name: lecturesJson.subject };
export const LECTURES = lecturesJson.lectures as DsLecture[];

/** 단원 본문. content/ds/units/<id>.json */
const bodies = import.meta.glob<DsUnit>('../../content/ds/units/*.json', { eager: true, import: 'default' });
const UNITS = new Map(Object.values(bodies).map((u) => [u.id, u]));

export const unitById = (id: string): DsUnit | undefined => UNITS.get(id);
/** 단원이 든 강의 */
export const lectureOf = (unit: string): DsLecture | undefined => lectureOfIn(LECTURES, unit);
/** 푸는 순서에서 다음 단원 */
export const nextUnit = (unit: string): DsUnit | undefined => {
  const id = nextUnitIn(LECTURES, unit);
  return id === undefined ? undefined : unitById(id);
};
