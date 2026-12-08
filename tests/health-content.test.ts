import { describe, expect, it } from 'vitest';
import data from '../content/health/quiz.json';
import { checkQuizzes } from '../src/ds/check';
import { gradeQuiz, normalizeText } from '../src/ds/quiz';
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

  it('서술형 연습에는 문제와 예시 답안이 있다', () => {
    const essays = (data.sections as { essays?: { prompt: string; answer: string }[] }[]).flatMap((s) => s.essays ?? []);
    expect(essays.length).toBeGreaterThan(0);
    for (const e of essays) expect([e.prompt, e.answer].every((t) => t.trim() !== '')).toBe(true);
  });

  it('글로 적는 문제에는 힌트가 있고, 정답 예시는 스스로 채점을 통과한다', () => {
    const texts = data.sections.flatMap((s) => s.quiz as DsQuiz[]).filter((q) => q.kind === 'text');
    expect(texts.length).toBeGreaterThan(0);
    for (const q of texts) {
      expect(q.hint?.trim(), q.prompt).toBeTruthy();
      // 문제 글에 정답이 그대로 들어 있으면 문제가 되지 않는다
      if (q.kind === 'text') expect(normalizeText(q.prompt), q.prompt).not.toContain(normalizeText(q.answer[0] ?? ''));
      if (q.kind === 'text') for (const a of q.answer) expect(gradeQuiz(q, a), `${q.prompt}: ${a}`).toBe(true);
    }
  });
});
