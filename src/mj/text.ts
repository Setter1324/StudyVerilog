// 미디어일본어 글의 표기: **굵게**와 {漢字|よみ}(후리가나)를 조각으로 나누고, 일본어가 이어진 곳을 찾는다. (최종계획서 19장)
// 순수 계산이다. Node가 바로 불러올 수 있게 import에 .ts를 붙인다.
import { parseInline } from '../ds/text.ts';

export interface MjSpan {
  /** text: 보통 글, ruby: 후리가나가 붙은 글 */
  kind: 'text' | 'ruby';
  text: string;
  /** ruby일 때 위에 적는 읽는 법 */
  rt?: string;
  bold?: boolean;
}

const RUBY = /\{([^{}|]+)\|([^{}|]+)\}/g;

/** 한 줄을 조각으로 나눈다. 짝이 맞지 않는 표기는 글자 그대로 둔다 */
export function parseMj(text: string): MjSpan[] {
  const out: MjSpan[] = [];
  for (const sp of parseInline(text)) {
    // 코드체는 이 과목에서 쓰지 않는다. 적혀 있으면 보통 글로 보인다
    const bold = sp.kind === 'bold';
    let at = 0;
    for (const m of sp.text.matchAll(RUBY)) {
      if (m.index > at) out.push(bold ? { kind: 'text', text: sp.text.slice(at, m.index), bold } : { kind: 'text', text: sp.text.slice(at, m.index) });
      out.push(bold ? { kind: 'ruby', text: m[1]!, rt: m[2]!, bold } : { kind: 'ruby', text: m[1]!, rt: m[2]! });
      at = m.index + m[0].length;
    }
    if (at < sp.text.length) out.push(bold ? { kind: 'text', text: sp.text.slice(at), bold } : { kind: 'text', text: sp.text.slice(at) });
  }
  return out;
}

/** 일본어로 볼 글자가 이어진 곳: 가나, 한자, 일본어 문장 부호(、。「」), 전각 기호 */
const JA_RUN = /[\u3000-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uff00-\uffef]+/g;
/** 가나나 한자. 문장 부호만 있는 곳(『GO』의 낫표)은 일본어로 보지 않는다 */
const KANA_OR_KANJI = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/;

export interface JaPiece {
  /** 일본어가 이어진 곳인가 */
  ja: boolean;
  text: string;
}

/**
 * 글을 일본어가 이어진 곳과 나머지로 나눈다.
 * 본문은 낱말 가운데서 줄을 바꾸지 않는데(keep-all), 띄어 쓰지 않는 일본어 문장은 그러면 휴대폰에서 화면 밖으로 넘친다.
 * 화면이 일본어인 곳만 글자 사이에서 줄을 바꾸게 하려고 쓴다.
 */
export function jaPieces(text: string): JaPiece[] {
  const out: JaPiece[] = [];
  let at = 0;
  for (const m of text.matchAll(JA_RUN)) {
    if (!KANA_OR_KANJI.test(m[0])) continue;
    if (m.index > at) out.push({ ja: false, text: text.slice(at, m.index) });
    out.push({ ja: true, text: m[0] });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ ja: false, text: text.slice(at) });
  return out;
}

export interface MjGroup {
  /** 일본어가 이어진 곳인가. 후리가나가 붙은 글은 언제나 일본어다 */
  ja: boolean;
  spans: MjSpan[];
}

/** 한 줄을 조각으로 나눈 뒤 일본어가 이어진 조각끼리 묶는다(후리가나와 그 앞뒤의 가나가 한 묶음이 된다) */
export function groupMj(text: string): MjGroup[] {
  const out: MjGroup[] = [];
  const push = (ja: boolean, sp: MjSpan) => {
    const last = out[out.length - 1];
    if (last && last.ja === ja) last.spans.push(sp);
    else out.push({ ja, spans: [sp] });
  };
  for (const sp of parseMj(text)) {
    if (sp.kind === 'ruby') push(true, sp);
    else for (const piece of jaPieces(sp.text)) push(piece.ja, { ...sp, text: piece.text });
  }
  return out;
}

/** 꾸밈을 뺀 글(화면 읽기 프로그램용 이름, 검색). 후리가나는 본문만 남긴다 */
export function plainMj(text: string): string {
  return parseMj(text)
    .map((sp) => sp.text)
    .join('');
}

/** 소리 내어 읽을 일본어: 일본어가 이어진 곳만 모으고, 후리가나는 읽는 법으로 바꾼다. 일본어가 없으면 빈 글 */
export function jaSpeech(text: string): string {
  return groupMj(text)
    .filter((g) => g.ja)
    .map((g) => g.spans.map((sp) => sp.rt ?? sp.text).join(''))
    .join('、');
}

/** 표기가 깨진 곳을 글로 돌려준다. 없으면 null. 후리가나를 지운 뒤에도 { | }가 남아 있으면 깨진 것이다 */
export function rubyError(text: string): string | null {
  const rest = text.replace(RUBY, '');
  if (/[{}]/.test(rest)) return `후리가나 표기가 깨졌다: ${text}`;
  for (const m of text.matchAll(RUBY)) {
    if (m[1]!.trim() === '' || m[2]!.trim() === '') return `후리가나의 본문이나 읽는 법이 비었다: ${m[0]}`;
  }
  return null;
}
