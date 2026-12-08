// 퀴즈 채점. 답은 결과로만 본다(최종계획서 17.2). 순수 계산이다.
import type { DsQuiz } from './types.ts';

/** 사용자가 낸 답. choice는 보기 번호, number와 text는 적은 글, order는 누른 순서 */
export type QuizAnswer = number | string | string[];

/**
 * 숫자 칸에 적은 글을 수로 읽는다. 앞뒤 공백, +, 유니코드 빼기 기호(−), 쉼표를 받아 준다. 수가 아니면 null.
 */
export function parseNumber(text: string): number | null {
  const s = text.trim().replace(/[−–]/g, '-').replace(/,/g, '');
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** 글 답을 견줄 모양으로: 띄어쓰기, 대소문자, 괄호·가운뎃점·쉼표 같은 기호는 보지 않는다 */
export function normalizeText(text: string): string {
  return text.normalize('NFC').toLowerCase().replace(/[\s()·.,'"&/-]/g, '');
}

/** 숫자 칸의 부호를 바꾼다(휴대폰 숫자 자판에는 빼기 기호가 없다) */
export function flipSign(text: string): string {
  const s = text.trim().replace(/[−–]/g, '-');
  if (s.startsWith('-')) return s.slice(1);
  return `-${s.replace(/^\+/, '')}`;
}

/** 답을 낼 수 있는가: 고르지 않았거나, 수가 아니거나, 순서를 다 누르지 않았으면 아직이다 */
export function answerReady(q: DsQuiz, a: QuizAnswer | null): boolean {
  if (a === null) return false;
  if (q.kind === 'choice') return typeof a === 'number' && a >= 0 && a < q.choices.length;
  if (q.kind === 'number') return typeof a === 'string' && parseNumber(a) !== null;
  if (q.kind === 'text') return typeof a === 'string' && normalizeText(a) !== '';
  if (!Array.isArray(a)) return false;
  // 글 조각은 모두 눌러야 한다. 그림은 일부만 누르는 문제가 있어서 하나라도 누르면 낼 수 있다
  return q.items ? a.length === q.items.length : a.length > 0;
}

/** 맞았는가 */
export function gradeQuiz(q: DsQuiz, a: QuizAnswer | null): boolean {
  if (a === null) return false;
  if (q.kind === 'choice') return a === q.answer;
  if (q.kind === 'number') {
    const n = typeof a === 'string' ? parseNumber(a) : null;
    return n !== null && Math.abs(n - q.answer) < 1e-9;
  }
  if (q.kind === 'text') {
    const mine = typeof a === 'string' ? normalizeText(a) : '';
    return mine !== '' && q.answer.some((x) => normalizeText(x) === mine);
  }
  return Array.isArray(a) && a.length === q.answer.length && a.every((x, i) => x === q.answer[i]);
}

/** 순서 퀴즈에서 하나를 누른다: 아직 안 누른 것은 맨 뒤에 붙이고, 이미 누른 것은 뺀다 */
export function togglePick(picked: string[], key: string): string[] {
  return picked.includes(key) ? picked.filter((k) => k !== key) : [...picked, key];
}

/** 화면에 적는 정답. 답을 맞힌 뒤에만 보여 준다 */
export function answerText(q: DsQuiz): string {
  if (q.kind === 'choice') return q.choices[q.answer] ?? '';
  if (q.kind === 'number') return String(q.answer);
  if (q.kind === 'text') return q.answer[0] ?? '';
  return q.answer.join(' → ');
}
