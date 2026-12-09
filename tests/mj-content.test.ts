import { describe, expect, it } from 'vitest';
import indexJson from '../content/mj/index.json';
import photosJson from '../content/mj/photos.json';
import { gradeQuiz } from '../src/ds/quiz';
import { checkLecture, checkMjIndex, checkPhotos, essayHits, metaOf } from '../src/mj/check';
import { groupMj, jaPieces, jaSpeech, parseMj, plainMj, rubyError } from '../src/mj/text';
import type { MjIndex, MjLecture, MjPhotos } from '../src/mj/types';

const files = import.meta.glob<MjLecture>('../content/mj/lectures/*.json', { eager: true, import: 'default' });
const LECTURES = Object.values(files).sort((a, b) => a.no - b.no);
const INDEX = indexJson as MjIndex;
const PHOTOS = (photosJson as MjPhotos).photos;
const photoIds = PHOTOS.map((p) => p.id);
/** 실제로 있는 사진 파일 이름 */
const photoFiles = Object.keys(import.meta.glob('../content/mj/photos/*.{jpg,webp,png}', { eager: true, query: '?url', import: 'default' })).map((path) => path.slice(path.lastIndexOf('/') + 1));

describe('미디어일본어 글 표기(src/mj/text.ts)', () => {
  it('굵게와 후리가나를 조각으로 나눈다', () => {
    expect(parseMj('**{終身雇用|しゅうしんこよう}**(종신고용)이에요')).toEqual([
      { kind: 'ruby', text: '終身雇用', rt: 'しゅうしんこよう', bold: true },
      { kind: 'text', text: '(종신고용)이에요' },
    ]);
    expect(parseMj('キーセン{観光|かんこう} 반대')).toEqual([
      { kind: 'text', text: 'キーセン' },
      { kind: 'ruby', text: '観光', rt: 'かんこう' },
      { kind: 'text', text: ' 반대' },
    ]);
    expect(parseMj('그냥 글')).toEqual([{ kind: 'text', text: '그냥 글' }]);
  });

  it('꾸밈을 빼면 본문만 남는다', () => {
    expect(plainMj('**{首里城|しゅりじょう}**을 중심으로')).toBe('首里城을 중심으로');
  });

  it('일본어가 이어진 곳을 나눈다(그곳만 글자 사이에서 줄을 바꾼다)', () => {
    expect(jaPieces('대사 「いつまでたっても、女は」가 향하는 상대는?')).toEqual([
      { ja: false, text: '대사 ' },
      { ja: true, text: '「いつまでたっても、女は」' },
      { ja: false, text: '가 향하는 상대는?' },
    ]);
    // 낫표만 있는 곳은 일본어가 아니다
    expect(jaPieces('영화 『GO』(2001)')).toEqual([{ ja: false, text: '영화 『GO』(2001)' }]);
    expect(jaPieces('한국어만')).toEqual([{ ja: false, text: '한국어만' }]);
    expect(jaPieces('')).toEqual([]);
    expect(jaPieces('フラガール').map((p) => p.ja)).toEqual([true]);
  });

  it('후리가나와 앞뒤의 가나를 한 묶음으로 묶는다', () => {
    const groups = groupMj('대사 「いつまでも{女|おんな}は**{男|おとこ}**より」의 뜻');
    expect(groups.map((g) => g.ja)).toEqual([false, true, false]);
    expect(groups[1]!.spans).toEqual([
      { kind: 'text', text: '「いつまでも' },
      { kind: 'ruby', text: '女', rt: 'おんな' },
      { kind: 'text', text: 'は' },
      { kind: 'ruby', text: '男', rt: 'おとこ', bold: true },
      { kind: 'text', text: 'より」' },
    ]);
    // 묶어도 글은 그대로다
    const text = '**{終身雇用|しゅうしんこよう}**(종신고용)과 年功序列, キーセン{観光|かんこう} 반대';
    expect(groupMj(text).flatMap((g) => g.spans).map((sp) => sp.text).join('')).toBe(plainMj(text));
  });

  it('깨진 후리가나 표기를 잡는다', () => {
    expect(rubyError('{首里城|しゅりじょう}')).toBeNull();
    expect(rubyError('괄호 ( )와 | 는 괜찮다')).toBeNull();
    expect(rubyError('{首里城|しゅりじょう')).not.toBeNull();
    expect(rubyError('{首里城}')).not.toBeNull();
    expect(rubyError('{ |よみ}')).not.toBeNull();
  });
});

describe('읽어 주기와 서술형 핵심어', () => {
  it('일본어만 모아 읽고, 후리가나는 읽는 법으로 읽는다', () => {
    expect(jaSpeech('**{終身雇用|しゅうしんこよう}**은 무엇이에요?')).toBe('しゅうしんこよう');
    expect(jaSpeech('「{一山一家|いちざんいっか}」와 サラリーマン')).toBe('いちざんいっか、サラリーマン');
    expect(jaSpeech('일본어가 없는 문제')).toBe('');
  });

  it('핵심어는 꾸밈과 띄어쓰기를 보지 않고, /로 이은 표기는 하나만 있으면 된다', () => {
    expect(essayHits(['종신 고용/終身雇用', '핵가족', 'Japan as No.1'], '**종신고용**과 japan as no1')).toEqual([true, false, true]);
    expect(essayHits(['핵가족'], '')).toEqual([false]);
  });
});

describe('미디어일본어 콘텐츠(content/mj)', () => {
  it('강의 파일이 있다', () => {
    expect(LECTURES.length).toBeGreaterThan(0);
  });

  it.each(LECTURES.map((l) => [l.id, l] as const))('%s: 강의가 형식에 맞다', (_id, lecture) => {
    expect(checkLecture(lecture, photoIds)).toEqual([]);
  });

  it('퀴즈는 연도·수치를 묻지 않는다', () => {
    const base = LECTURES[0]!;
    const part = base.parts[0]!;
    const year = { kind: 'choice' as const, prompt: '언제?', choices: ['1972년', '1973년', '1974년', '1975년'], answer: 0, why: '이유' };
    const errs = checkLecture({ ...base, parts: [{ ...part, quiz: [...part.quiz, { kind: 'number', prompt: '몇 년?', answer: 1972, why: '이유' }, year] }, ...base.parts.slice(1)] }, photoIds);
    expect(errs.some((e) => e.includes('number를 쓰지 않는다'))).toBe(true);
    expect(errs.some((e) => e.includes('정답이 연도다'))).toBe(true);
  });

  it('목록(index.json)이 강의 파일과 같다', () => {
    expect(checkMjIndex(INDEX, LECTURES)).toEqual([]);
    expect(INDEX.lectures).toEqual(LECTURES.map(metaOf));
  });

  it('사진 목록이 형식에 맞고, 파일이 있고, 한 번 이상 쓰인다', () => {
    expect(checkPhotos(PHOTOS)).toEqual([]);
    const used = new Set(LECTURES.flatMap((l) => [l.cover, ...l.parts.flatMap((p) => [p.photo, ...p.quiz.map((q) => q.photo)])]));
    for (const p of PHOTOS) {
      expect(photoFiles, p.file).toContain(p.file);
      expect(used.has(p.id), `${p.id}는 쓰이지 않는다`).toBe(true);
    }
    // 목록에 없는 파일을 싣지 않는다
    expect([...photoFiles].sort()).toEqual(PHOTOS.map((p) => p.file).sort());
  });

  it('글로 적는 문제의 받아 주는 답은 모두 스스로 채점을 통과한다', () => {
    const texts = LECTURES.flatMap((l) => l.parts.flatMap((p) => p.quiz)).filter((q) => q.kind === 'text');
    expect(texts.length).toBeGreaterThan(0);
    for (const q of texts) if (q.kind === 'text') for (const a of q.answer) expect(gradeQuiz(q, a), `${q.prompt}: ${a}`).toBe(true);
  });

  it('파트마다 문제가 다섯 개 이상이고, 유형이 세 가지 이상 섞여 있다', () => {
    for (const l of LECTURES)
      for (const p of l.parts) {
        expect(p.quiz.length, p.id).toBeGreaterThanOrEqual(5);
        expect(new Set(p.quiz.map((q) => q.kind)).size, p.id).toBeGreaterThanOrEqual(3);
      }
  });
});
