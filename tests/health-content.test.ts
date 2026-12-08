import { describe, expect, it } from 'vitest';
import data from '../content/health/quiz.json';
import { checkQuizzes } from '../src/ds/check';
import type { DsQuiz } from '../src/ds/types';

describe('운동과 건강 퀴즈(content/health/quiz.json)', () => {
  it('주제마다 id, 제목, 주차가 있고 id가 겹치지 않는다', () => {
    const ids = data.sections.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of data.sections) expect([s.id, s.title, s.week].every((t) => t.trim() !== '')).toBe(true);
  });

  it.each(data.sections.map((s) => [s.id, s.quiz as DsQuiz[]] as const))('%s: 퀴즈가 형식에 맞다', (_id, quiz) => {
    expect(quiz.length).toBeGreaterThan(0);
    expect(checkQuizzes(quiz)).toEqual([]);
  });
});
