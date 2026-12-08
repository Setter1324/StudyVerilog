import { describe, expect, it } from 'vitest';
import { answerReady, answerText, flipSign, gradeQuiz, parseNumber, togglePick } from '../src/ds/quiz';
import type { DsQuiz, DsUnit } from '../src/ds/types';

// 퀴즈 채점 (최종계획서 17.2)
const units = Object.values(import.meta.glob<DsUnit>('../content/ds/units/*.json', { eager: true, import: 'default' }));
const base = { prompt: 'p', why: 'w' };
const choice: DsQuiz = { ...base, kind: 'choice', choices: ['O', 'X'], answer: 1 };
const number: DsQuiz = { ...base, kind: 'number', answer: -1 };
const items: DsQuiz = { ...base, kind: 'order', items: ['b', 'a', 'c'], answer: ['a', 'b', 'c'] };
const text: DsQuiz = { ...base, kind: 'text', answer: ['자기결정성 이론', 'Self-Determination Theory', '리그(팀)'] };
const picks: DsQuiz = { ...base, kind: 'order', answer: ['JAN', 'MAR'], show: { nodes: [] } };

describe('parseNumber', () => {
  it('음수, +, 공백, 유니코드 빼기 기호, 소수를 읽는다', () => {
    expect(parseNumber('12')).toBe(12);
    expect(parseNumber(' -1 ')).toBe(-1);
    expect(parseNumber('−1')).toBe(-1);
    expect(parseNumber('+2')).toBe(2);
    expect(parseNumber('0.75')).toBe(0.75);
    expect(parseNumber('.5')).toBe(0.5);
    expect(parseNumber('1,000')).toBe(1000);
  });

  it('수가 아니면 null', () => {
    for (const s of ['', ' ', '-', 'abc', '1e3', '1 2', '--1', '0x10', 'Infinity']) expect(parseNumber(s)).toBeNull();
  });

  it('flipSign은 부호를 바꾼다', () => {
    expect(flipSign('1')).toBe('-1');
    expect(flipSign('-1')).toBe('1');
    expect(flipSign('+3')).toBe('-3');
    expect(flipSign('')).toBe('-');
    expect(flipSign('−2')).toBe('2');
  });
});

describe('gradeQuiz', () => {
  it('choice는 보기 번호가 같아야 한다', () => {
    expect(gradeQuiz(choice, 1)).toBe(true);
    expect(gradeQuiz(choice, 0)).toBe(false);
    expect(gradeQuiz(choice, null)).toBe(false);
    expect(gradeQuiz(choice, '1')).toBe(false);
  });

  it('number는 적은 글을 수로 읽어 견준다', () => {
    expect(gradeQuiz(number, '-1')).toBe(true);
    expect(gradeQuiz(number, ' −1 ')).toBe(true);
    expect(gradeQuiz(number, '-1.0')).toBe(true);
    expect(gradeQuiz(number, '1')).toBe(false);
    expect(gradeQuiz(number, '')).toBe(false);
    expect(gradeQuiz({ ...base, kind: 'number', answer: 0.1 + 0.2 }, '0.3')).toBe(true);
  });

  it('text는 받아 주는 답 가운데 하나면 맞다. 띄어쓰기, 대소문자, 기호는 보지 않는다', () => {
    expect(gradeQuiz(text, '자기결정성 이론')).toBe(true);
    expect(gradeQuiz(text, ' 자기 결정성이론 ')).toBe(true);
    expect(gradeQuiz(text, 'self-determination theory')).toBe(true);
    expect(gradeQuiz(text, '리그 팀')).toBe(true);
    expect(gradeQuiz(text, '자기결정')).toBe(false);
    expect(gradeQuiz(text, '')).toBe(false);
    expect(gradeQuiz(text, ' ( ) ')).toBe(false);
    expect(gradeQuiz(text, 0)).toBe(false);
  });

  it('order는 순서까지 같아야 한다', () => {
    expect(gradeQuiz(items, ['a', 'b', 'c'])).toBe(true);
    expect(gradeQuiz(items, ['b', 'a', 'c'])).toBe(false);
    expect(gradeQuiz(items, ['a', 'b'])).toBe(false);
    expect(gradeQuiz(picks, ['JAN', 'MAR'])).toBe(true);
    expect(gradeQuiz(picks, ['JAN', 'MAR', 'NOV'])).toBe(false);
    expect(gradeQuiz(picks, 'JAN')).toBe(false);
  });

  for (const u of units) {
    it(`${u.id}: 정답은 맞고, 정답이 아닌 답은 틀린다`, () => {
      for (const q of u.quiz) {
        if (q.kind === 'choice') {
          q.choices.forEach((_, i) => expect(gradeQuiz(q, i)).toBe(i === q.answer));
        } else if (q.kind === 'number') {
          expect(gradeQuiz(q, String(q.answer))).toBe(true);
          expect(gradeQuiz(q, String(q.answer + 1))).toBe(false);
        } else {
          expect(gradeQuiz(q, q.answer)).toBe(true);
          expect(gradeQuiz(q, [...q.answer].reverse())).toBe(false);
          expect(gradeQuiz(q, q.answer.slice(1))).toBe(false);
        }
        expect(answerText(q)).not.toBe('');
      }
    });
  }
});

describe('answerReady', () => {
  it('고르거나 수를 적어야 낼 수 있다', () => {
    expect(answerReady(choice, null)).toBe(false);
    expect(answerReady(choice, 0)).toBe(true);
    expect(answerReady(choice, 5)).toBe(false);
    expect(answerReady(number, '')).toBe(false);
    expect(answerReady(number, '-')).toBe(false);
    expect(answerReady(number, '-1')).toBe(true);
  });

  it('글 답은 한 글자라도 적어야 낼 수 있다', () => {
    expect(answerReady(text, '')).toBe(false);
    expect(answerReady(text, '   ')).toBe(false);
    expect(answerReady(text, '몰입')).toBe(true);
  });

  it('글 조각은 모두 눌러야 하고, 그림은 하나라도 누르면 낼 수 있다', () => {
    expect(answerReady(items, ['a', 'b'])).toBe(false);
    expect(answerReady(items, ['c', 'b', 'a'])).toBe(true);
    expect(answerReady(picks, [])).toBe(false);
    expect(answerReady(picks, ['JAN'])).toBe(true);
  });
});

describe('togglePick', () => {
  it('안 누른 것은 맨 뒤에 붙이고 누른 것은 뺀다', () => {
    expect(togglePick([], 'a')).toEqual(['a']);
    expect(togglePick(['a'], 'b')).toEqual(['a', 'b']);
    expect(togglePick(['a', 'b', 'c'], 'b')).toEqual(['a', 'c']);
  });
});

describe('answerText', () => {
  it('화면에 적는 정답', () => {
    expect(answerText(choice)).toBe('X');
    expect(answerText(number)).toBe('-1');
    expect(answerText(text)).toBe('자기결정성 이론');
    expect(answerText(picks)).toBe('JAN → MAR');
  });
});
