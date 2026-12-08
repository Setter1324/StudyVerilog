import { useState } from 'react';
import data from '../../../content/health/quiz.json';
import type { DsQuiz } from '../../ds/types';
import { Button } from '../../ui';
import { Quiz } from '../ds/Quiz';
import { Rich } from '../ds/Rich';
import s from '../ds/Unit.module.css';
import { TopBar } from '../TopBar';
import h from './Health.module.css';

interface Section {
  id: string;
  week: string;
  title: string;
  quiz: DsQuiz[];
  /** 서술형 연습. 채점하지 않는다. 예시 답안을 펼쳐 스스로 견준다 */
  essays?: { prompt: string; answer: string }[];
}

const SECTIONS = data.sections as Section[];

/**
 * 운동과 건강(#/health): 주제별 퀴즈를 한 쪽에 늘어놓는다.
 * 퀴즈 형식(DsQuiz)과 화면(Quiz)은 데이터 구조 과목의 것을 그대로 쓴다. 문제는 content/health/quiz.json으로만 더한다.
 */
export function Health() {
  // shortcut: 맞힌 문제를 저장하지 않는다(새로 고치면 0). 과목 카드에 진행도를 보이려면 state/progress에 넣는다
  const [solved, setSolved] = useState<string[]>([]);
  /** 글로 적는 문제(단답형, 괄호 넣기, 서술형)만 본다. 고르기 문제의 보기에 답이 보여서 따로 볼 수 있게 했다 */
  const [onlyText, setOnlyText] = useState(false);
  const onSolved = (key: string) => setSolved((now) => (now.includes(key) ? now : [...now, key]));

  const shown = (q: DsQuiz) => !onlyText || q.kind === 'text';
  const counts = SECTIONS.map((sec) => ({
    total: sec.quiz.filter(shown).length,
    done: sec.quiz.filter((q, i) => shown(q) && solved.includes(`${sec.id}:${i}`)).length,
  }));

  return (
    <div className={s.page}>
      <TopBar current="health" />
      <main className={s.main}>
        <header className={s.head}>
          <h1 className={s.title}>운동과 건강 퀴즈</h1>
          <span className={s.count} aria-live="polite">
            맞힌 문제 {counts.reduce((n, c) => n + c.done, 0)} / {counts.reduce((n, c) => n + c.total, 0)}
          </span>
          <p className={s.draft}>{data.draft}</p>
          <div className={h.filter} role="group" aria-label="보는 문제">
            <Button variant={onlyText ? 'secondary' : 'primary'} aria-pressed={!onlyText} onClick={() => setOnlyText(false)}>
              전체
            </Button>
            <Button variant={onlyText ? 'primary' : 'secondary'} aria-pressed={onlyText} onClick={() => setOnlyText(true)}>
              글로 적는 문제만
            </Button>
          </div>
        </header>
        {SECTIONS.map((sec, n) => (
          <section key={sec.id} className={s.section} aria-labelledby={`${sec.id}-title`}>
            <h2 id={`${sec.id}-title`} className={s.h2}>
              {sec.title}
              <span className={s.h2sub}>
                {sec.week} · {counts[n]?.done} / {counts[n]?.total}
              </span>
            </h2>
            <div className={s.quizzes}>
              {/* 가린 문제도 그대로 둔다. 다시 전체를 볼 때 적어 둔 답과 맞힌 표시가 남는다 */}
              {sec.quiz.map((q, i) => (
                <div key={i} hidden={!shown(q)}>
                  <Quiz q={q} no={i + 1} onSolved={() => onSolved(`${sec.id}:${i}`)} />
                </div>
              ))}
              {sec.essays?.map((e, i) => (
                <div key={`essay-${i}`} className={h.essay}>
                  <p className={h.essayPrompt}>
                    <span className={h.essayNo}>서술형 {i + 1}</span>
                    <Rich text={e.prompt} />
                  </p>
                  <details>
                    <summary>예시 답안 보기</summary>
                    <p>
                      <Rich text={e.answer} />
                    </p>
                  </details>
                </div>
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
