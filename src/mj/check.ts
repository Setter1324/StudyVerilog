// 미디어일본어 콘텐츠 검사. 틀린 곳을 글로 돌려준다(빈 목록이면 통과). tests/mj-content.test.ts가 쓴다.
// Node가 바로 불러올 수 있게 import에 .ts를 붙이고 런타임 TS 문법을 쓰지 않는다.
import { checkQuizzes } from '../ds/check.ts';
import { normalizeText } from '../ds/quiz.ts';
import { plainMj, rubyError } from './text.ts';
import type { MjIndex, MjLecture, MjLectureMeta, MjPhoto } from './types.ts';

const blank = (s: unknown) => typeof s !== 'string' || s.trim() === '';
/** 가나(히라가나, 가타카나, 장음, 가운뎃점)와 공백만 */
const KANA = /^[぀-ゟ゠-ヿ\s]+$/;
/** 싣는 사진의 라이선스. 저작권 표시 의무가 없는 것만 받는다(최종계획서 15.1) */
export const PHOTO_LICENSES = ['Public domain', 'CC0'];

/** 강의 파일에서 목록용 요약을 만든다. content/mj/make-index.mjs와 검사가 함께 쓴다 */
export function metaOf(l: MjLecture): MjLectureMeta {
  const meta: MjLectureMeta = {
    id: l.id,
    no: l.no,
    title: l.title,
    topics: l.topics,
    parts: l.parts.map((p) => ({ id: p.id, title: p.title, quiz: p.quiz.length })),
    terms: l.terms.length,
    essays: l.essays?.length ?? 0,
  };
  if (l.cover) meta.cover = l.cover;
  if (l.sticker) meta.sticker = l.sticker;
  return meta;
}

/** 서술형 답에 핵심어가 들었나(핵심어마다). 꾸밈, 띄어쓰기, 대소문자는 보지 않는다. /로 이은 표기는 하나만 있으면 된다 */
export function essayHits(keys: string[], text: string): boolean[] {
  const t = normalizeText(plainMj(text));
  return keys.map((k) => k.split('/').some((alt) => normalizeText(alt) !== '' && t.includes(normalizeText(alt))));
}

/** 강의 하나. photos는 쓸 수 있는 사진 id */
export function checkLecture(l: MjLecture, photos: string[]): string[] {
  const out: string[] = [];
  const ruby = (text: string, where: string) => {
    const e = rubyError(text);
    if (e) out.push(`${where}: ${e}`);
  };
  const photo = (id: string | undefined, where: string) => {
    if (id !== undefined && !photos.includes(id)) out.push(`${where}: 사진 "${id}"가 photos.json에 없다`);
  };

  if (!/^m\d\d$/.test(l.id) || l.id !== `m${String(l.no).padStart(2, '0')}`) out.push(`id "${l.id}"와 no ${l.no}가 다르다`);
  if (blank(l.title) || blank(l.topics)) out.push('title이나 topics가 비었다');
  photo(l.cover, 'cover');

  if (!l.parts?.length) out.push('parts가 없다');
  (l.parts ?? []).forEach((p, i) => {
    const where = `part ${i + 1}`;
    if (p.id !== `${l.id}-${i + 1}`) out.push(`${where}: id "${p.id}"는 "${l.id}-${i + 1}"이어야 한다`);
    if (blank(p.title)) out.push(`${where}: title이 비었다`);
    photo(p.photo, where);
    if (!p.notes?.length || p.notes.some(blank)) out.push(`${where}: notes에 빈 줄이 있거나 줄이 없다`);
    (p.notes ?? []).forEach((n) => ruby(n, `${where} notes`));
    for (const e of p.timeline ?? []) {
      if (blank(e.when) || blank(e.what)) out.push(`${where}: timeline에 빈 칸이 있다`);
      ruby(e.what, `${where} timeline`);
    }
    if (!p.quiz?.length) out.push(`${where}: quiz가 없다`);
    for (const e of checkQuizzes(p.quiz ?? [])) out.push(`${where}: ${e}`);
    (p.quiz ?? []).forEach((q, n) => {
      const at = `${where} quiz ${n}`;
      photo(q.photo, at);
      ruby(q.prompt, at);
      ruby(q.why, at);
      if (q.hint) ruby(q.hint, at);
      if (q.show) out.push(`${at}: 이 과목은 show(도식)를 쓰지 않는다`);
      // 시험은 연도나 수치를 묻지 않는다(주찬, 2026-12-10). 정리와 연표에는 적어도 된다
      if (q.kind === 'number') out.push(`${at}: 이 과목의 퀴즈는 연도·수치를 묻지 않는다(number를 쓰지 않는다)`);
      const right = q.kind === 'choice' ? [q.choices[q.answer] ?? ''] : q.kind === 'text' ? q.answer : [];
      if (right.some((a) => /(1[6-9]|20)\d\d년/.test(a))) out.push(`${at}: 정답이 연도다(이 과목의 퀴즈는 연도를 묻지 않는다)`);
      const units = (p.notes?.length ?? 0) + (p.timeline?.length ?? 0);
      if (q.note !== undefined && !(Number.isInteger(q.note) && q.note >= 0 && q.note < units)) out.push(`${at}: note ${q.note}는 0부터 ${units - 1}까지여야 한다`);
      if (q.kind === 'choice' && q.choices.some((c) => /[{}]|\*\*/.test(c))) out.push(`${at}: 보기에는 꾸밈을 쓸 수 없다`);
      if (q.kind === 'order') {
        if (!q.items) out.push(`${at}: 순서 문제에는 items가 있어야 한다`);
        else if (q.items.some((c) => /[{}]|\*\*/.test(c))) out.push(`${at}: 순서 조각에는 꾸밈을 쓸 수 없다`);
      }
      if (q.kind === 'text') {
        if (blank(q.hint)) out.push(`${at}: 글로 적는 문제에는 hint가 있어야 한다`);
        // 문제 글에 정답이 그대로 들어 있으면 문제가 되지 않는다
        const first = normalizeText(q.answer[0] ?? '');
        if (first !== '' && normalizeText(q.prompt.replace(/\{([^{}|]+)\|[^{}|]+\}/g, '$1')).includes(first)) out.push(`${at}: 문제 글에 정답 "${q.answer[0]}"가 들어 있다`);
      }
    });
  });

  if (!l.terms?.length) out.push('terms가 없다');
  const seen = new Set<string>();
  (l.terms ?? []).forEach((t, i) => {
    const where = `term ${i} "${t.ja}"`;
    if (blank(t.ja) || blank(t.ko)) out.push(`${where}: ja나 ko가 비었다`);
    if (/[{}|]/.test(`${t.ja}${t.yomi ?? ''}${t.ko}`)) out.push(`${where}: 낱말에는 꾸밈을 쓰지 않는다`);
    if (t.yomi !== undefined && !KANA.test(t.yomi)) out.push(`${where}: yomi는 가나로만 적는다`);
    if (t.yomi === undefined && !KANA.test(t.ja) && !/^[぀-ヿA-Za-z0-9\s.·・-]+$/.test(t.ja)) out.push(`${where}: 한자가 있는 낱말에는 yomi가 있어야 한다`);
    if (t.note !== undefined && blank(t.note)) out.push(`${where}: note가 비었다`);
    if (seen.has(t.ja)) out.push(`${where}: 같은 낱말이 두 번 나온다`);
    seen.add(t.ja);
  });

  (l.essays ?? []).forEach((e, i) => {
    if (blank(e.prompt) || blank(e.answer)) out.push(`essay ${i}: 빈 칸이 있다`);
    if (!Array.isArray(e.keys) || e.keys.length < 2 || e.keys.some((k) => k.split('/').some(blank))) out.push(`essay ${i}: keys(핵심어)가 둘 이상 있어야 하고 빈 것이 없어야 한다`);
    else essayHits(e.keys, e.answer ?? '').forEach((hit, k) => hit || out.push(`essay ${i}: 예시 답안에 핵심어 "${e.keys[k]}"가 없다`));
  });
  return out;
}

/** 목록(index.json)과 강의 파일이 서로 맞는가 */
export function checkMjIndex(index: MjIndex, lectures: MjLecture[]): string[] {
  const out: string[] = [];
  if (blank(index.subject) || blank(index.draft)) out.push('subject나 draft가 비었다');
  const want = [...lectures].sort((a, b) => a.no - b.no).map(metaOf);
  if (JSON.stringify(index.lectures) !== JSON.stringify(want)) out.push('index.json의 lectures가 강의 파일과 다르다. node content/mj/make-index.mjs로 다시 만든다');
  const ids = lectures.map((l) => l.id);
  const themed = index.themes.flatMap((t) => t.lectures);
  for (const t of index.themes) if (blank(t.id) || blank(t.title) || blank(t.sticker) || t.lectures.length === 0) out.push(`theme "${t.id}"에 빈 칸이 있다`);
  for (const id of themed) if (!ids.includes(id)) out.push(`themes의 강의 ${id}의 파일이 없다`);
  for (const id of ids) if (themed.filter((x) => x === id).length !== 1) out.push(`강의 ${id}는 themes에 한 번 나와야 한다`);
  return out;
}

/** 사진 목록. 파일이 실제로 있는지는 테스트가 본다 */
export function checkPhotos(photos: MjPhoto[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const p of photos) {
    const where = `photo "${p.id}"`;
    if (!/^[a-z0-9-]+$/.test(p.id ?? '')) out.push(`${where}: id는 소문자, 숫자, -만 쓴다`);
    if (seen.has(p.id)) out.push(`${where}: id가 두 번 나온다`);
    seen.add(p.id);
    if (!/^[a-z0-9-]+\.(jpg|webp|png)$/.test(p.file ?? '')) out.push(`${where}: file "${p.file}"`);
    if (!(p.w > 0 && p.h > 0)) out.push(`${where}: w, h`);
    if (blank(p.alt) || blank(p.caption) || blank(p.credit)) out.push(`${where}: alt, caption, credit 가운데 빈 것이 있다`);
    if (!PHOTO_LICENSES.includes(p.license)) out.push(`${where}: license "${p.license}"는 실을 수 없다(${PHOTO_LICENSES.join(', ')}만)`);
    if (!/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(p.source ?? '')) out.push(`${where}: source는 Wikimedia Commons 파일 쪽 주소여야 한다`);
  }
  return out;
}
