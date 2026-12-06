// 데이터 구조 과목의 콘텐츠 JSON을 읽는 곳. 화면 코드는 여기서만 콘텐츠를 가져온다. (최종계획서 17.2, 17.3)
// 형식은 src/ds/types.ts이고 PC 세션이 정한다.
// 목록(lectures.json)은 처음부터 싣는다. 단원 본문은 합쳐서 2MB가 넘으므로 단원을 열 때 그 파일만 불러온다.
import { useEffect, useState } from 'react';
import lecturesJson from '../../content/ds/lectures.json';
import { lectureOf as lectureOfIn, lectureOfCode as lectureOfCodeIn, nextCode as nextCodeIn, nextUnit as nextUnitIn } from '../ds/progress';
import type { DsCodeUnit, DsIndex, DsLecture, DsUnit } from '../ds/types';

const INDEX = lecturesJson as DsIndex;

export const LECTURES: DsLecture[] = INDEX.lectures;
/** 단원 제목. 목록 화면은 본문을 읽지 않고 이것만 쓴다 */
export const unitTitle = (id: string): string => INDEX.unitTitles[id] ?? id;
/** 단원이 든 강의 */
export const lectureOf = (unit: string): DsLecture | undefined => lectureOfIn(LECTURES, unit);
/** 푸는 순서에서 다음 단원의 id */
export const nextUnit = (unit: string): string | undefined => nextUnitIn(LECTURES, unit);

/** 2부 단원 제목 */
export const codeTitle = (id: string): string => INDEX.codeTitles?.[id] ?? id;
/** 2부 단원이 든 강의 */
export const lectureOfCode = (id: string): DsLecture | undefined => lectureOfCodeIn(LECTURES, id);
/** 푸는 순서에서 다음 2부 단원의 id */
export const nextCode = (id: string): string | undefined => nextCodeIn(LECTURES, id);

/** 단원 본문 content/ds/units/<id>.json. eager 없이 걸어서 파일마다 따로 받는다 */
const files = import.meta.glob<DsUnit>('../../content/ds/units/*.json', { import: 'default' });
const LOADERS = new Map(Object.entries(files).map(([path, load]) => [path.slice(path.lastIndexOf('/') + 1, -'.json'.length), load]));
const cache = new Map<string, DsUnit>();

/** 본문 파일이 있는 단원인가 */
export const hasUnit = (id: string): boolean => LOADERS.has(id);

/** 단원 본문을 불러온다. 한 번 받은 것은 다시 받지 않는다. 없는 단원이면 undefined */
export async function loadUnit(id: string): Promise<DsUnit | undefined> {
  const hit = cache.get(id);
  if (hit) return hit;
  const load = LOADERS.get(id);
  if (!load) return undefined;
  const unit = await load();
  cache.set(id, unit);
  return unit;
}

export type UnitState =
  | { status: 'loading' }
  | { status: 'ready'; unit: DsUnit }
  /** 그런 단원이 없다 */
  | { status: 'missing' }
  /** 받지 못했다(연결이 끊겼다). retry로 다시 받는다 */
  | { status: 'error'; retry: () => void };

/** 단원 본문을 불러오는 중인지, 다 받았는지 */
export function useUnit(id: string): UnitState {
  const [got, setGot] = useState<{ id: string; unit: DsUnit | null } | null>(() => {
    const unit = cache.get(id);
    return unit ? { id, unit } : null;
  });
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!LOADERS.has(id)) return;
    let alive = true;
    loadUnit(id).then(
      (unit) => {
        if (alive) setGot({ id, unit: unit ?? null });
      },
      () => {
        if (alive) setGot({ id, unit: null });
      },
    );
    return () => {
      alive = false;
    };
  }, [id, tries]);

  if (!LOADERS.has(id)) return { status: 'missing' };
  if (!got || got.id !== id) return { status: 'loading' };
  if (!got.unit) {
    return {
      status: 'error',
      retry: () => {
        setGot(null);
        setTries((n) => n + 1);
      },
    };
  }
  return { status: 'ready', unit: got.unit };
}

// ── 2부(코드) 단원 본문 content/ds/code/<id>.json. 1부와 같이 열 때 불러온다 ──
const codeFiles = import.meta.glob<DsCodeUnit>('../../content/ds/code/*.json', { import: 'default' });
const CODE_LOADERS = new Map(Object.entries(codeFiles).map(([path, load]) => [path.slice(path.lastIndexOf('/') + 1, -'.json'.length), load]));
const codeCache = new Map<string, DsCodeUnit>();

export const hasCode = (id: string): boolean => CODE_LOADERS.has(id);

export async function loadCode(id: string): Promise<DsCodeUnit | undefined> {
  const hit = codeCache.get(id);
  if (hit) return hit;
  const load = CODE_LOADERS.get(id);
  if (!load) return undefined;
  const unit = await load();
  codeCache.set(id, unit);
  return unit;
}

export type CodeState =
  | { status: 'loading' }
  | { status: 'ready'; unit: DsCodeUnit }
  | { status: 'missing' }
  | { status: 'error'; retry: () => void };

/** 2부 단원 본문을 불러오는 중인지, 다 받았는지 */
export function useCode(id: string): CodeState {
  const [got, setGot] = useState<{ id: string; unit: DsCodeUnit | null } | null>(() => {
    const unit = codeCache.get(id);
    return unit ? { id, unit } : null;
  });
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!CODE_LOADERS.has(id)) return;
    let alive = true;
    loadCode(id).then(
      (unit) => {
        if (alive) setGot({ id, unit: unit ?? null });
      },
      () => {
        if (alive) setGot({ id, unit: null });
      },
    );
    return () => {
      alive = false;
    };
  }, [id, tries]);

  if (!CODE_LOADERS.has(id)) return { status: 'missing' };
  if (!got || got.id !== id) return { status: 'loading' };
  if (!got.unit) {
    return {
      status: 'error',
      retry: () => {
        setGot(null);
        setTries((n) => n + 1);
      },
    };
  }
  return { status: 'ready', unit: got.unit };
}
