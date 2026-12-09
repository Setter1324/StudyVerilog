// 미디어일본어의 목록(content/mj/index.json). 과목 고르기와 상단 바가 쓰는 가벼운 것만 싣는다. (최종계획서 19.2)
// 강의 본문과 사진은 src/state/mjContent.ts가 싣고, 그 과목의 화면을 열 때 받는다.
import indexJson from '../../content/mj/index.json';
import type { MjIndex, MjLectureMeta } from '../mj/types';

export const MJ_INDEX = indexJson as MjIndex;
export const MJ_LECTURES: MjLectureMeta[] = MJ_INDEX.lectures;
/** 강의의 번호 범위. "13~23강" */
export const MJ_RANGE = MJ_LECTURES.length > 0 ? `${MJ_LECTURES[0]!.no}~${MJ_LECTURES[MJ_LECTURES.length - 1]!.no}강` : '';
