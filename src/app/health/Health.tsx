import { useState } from 'react';
import data from '../../../content/health/quiz.json';
import type { DsQuiz } from '../../ds/types';
import { Quiz } from '../ds/Quiz';
import s from '../ds/Unit.module.css';
import { TopBar } from '../TopBar';

interface Section {
  id: string;
  week: string;
  title: string;
  quiz: DsQuiz[];
}

const SECTIONS = data.sections as Section[];
const TOTAL = SECTIONS.reduce((n, sec) => n + sec.quiz.length, 0);

/**
 * 운동과 건강(#/health): 주제별 퀴즈를 한 쪽에 늘어놓는다.
 * 퀴즈 형식(DsQuiz)과 화면(Quiz)은 데이터 구조 과목의 것을 그대로 쓴다. 문제는 content/health/quiz.json으로만 더한다.
 */
export function Health() {
  // shortcut: 맞힌 문제를 저장하지 않는다(새로 고치면 0). 과목 카드에 진행도를 보이려면 state/progress에 넣는다
  const [solved, setSolved] = useState<string[]>([]);
  const onSolved = (key: string) => setSolved((now) => (now.includes(key) ? now : [...now, key]));

  return (
    <div className={s.page}>
      <TopBar current="health" />
      <main className={s.main}>
        <header className={s.head}>
          <h1 className={s.title}>운동과 건강 퀴즈</h1>
          <span className={s.count} aria-live="polite">
            맞힌 문제 {solved.length} / {TOTAL}
          </span>
          <p className={s.draft}>{data.draft}</p>
        </header>
        {SECTIONS.map((sec) => (
          <section key={sec.id} className={s.section} aria-labelledby={`${sec.id}-title`}>
            <h2 id={`${sec.id}-title`} className={s.h2}>
              {sec.title}
              <span className={s.h2sub}>
                {sec.week} · {solved.filter((k) => k.startsWith(`${sec.id}:`)).length} / {sec.quiz.length}
              </span>
            </h2>
            <div className={s.quizzes}>
              {sec.quiz.map((q, i) => (
                <Quiz key={i} q={q} no={i + 1} onSolved={() => onSolved(`${sec.id}:${i}`)} />
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
