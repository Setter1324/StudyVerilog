import { useEffect, useState } from 'react';
import { lectureCount, unitNo } from '../../ds/progress';
import { lectureOf, nextUnit, unitById } from '../../state/dsContent';
import { useProgress } from '../../state/progress';
import { Button, Chip, StageStones } from '../../ui';
import { TopBar } from '../TopBar';
import { Player } from './Player';
import { Quiz } from './Quiz';
import { Rich } from './Rich';
import s from './Unit.module.css';

function go(hash: string) {
  window.location.hash = hash;
}

/**
 * 데이터 구조 단원: 개념 글 → 그림과 재생 바, 메모리 칸 → 퀴즈. (최종계획서 17.2)
 * 단원의 퀴즈를 모두 맞히면 완료로 저장하고, 다음 단원으로 가는 단추가 주 행동이 된다.
 * @param devStep 개발용: 그림의 그 단계(1부터)를 그리고 멈춘다
 */
export function Unit({ id, devStep }: { id: string; devStep?: number }) {
  const unit = unitById(id);
  const lecture = lectureOf(id);
  const done = useProgress((p) => p.dsDone);
  const openUnit = useProgress((p) => p.openUnit);
  const finishUnit = useProgress((p) => p.finishUnit);
  /** 이번에 맞힌 문제 번호(0부터) */
  const [solved, setSolved] = useState<number[]>([]);

  useEffect(() => {
    if (unit && lecture) openUnit(unit.id);
  }, [unit, lecture, openUnit]);

  if (!unit || !lecture) {
    return (
      <>
        <TopBar current="dsUnit" />
        <main className={s.missing}>
          <h1>찾을 수 없는 단원이에요</h1>
          <a href="#/ds">강의 목록으로</a>
        </main>
      </>
    );
  }

  const index = lecture.units.indexOf(unit.id);
  const next = nextUnit(unit.id);
  const nextLecture = next ? lectureOf(next.id) : undefined;
  const count = lectureCount(lecture, done);
  const total = unit.quiz.length;
  const allSolved = solved.length >= total;
  const finished = allSolved || !!done[unit.id];
  const stones = lecture.units.map((u) => ({ id: u, no: unitNo(u), title: unitById(u)?.title ?? u }));

  const onSolved = (i: number) => {
    if (solved.includes(i)) return;
    const now = [...solved, i];
    setSolved(now);
    if (now.length >= total) finishUnit(unit.id);
  };

  return (
    <div className={s.page}>
      <TopBar current="dsUnit" />
      <main className={s.main}>
        <header className={s.head}>
          <div className={s.crumbRow}>
            <a href="#/ds" className={s.crumb} aria-label={`강의 목록으로 (${lecture.no}강 ${lecture.title})`}>
              <span aria-hidden="true">‹</span> {lecture.no}강 {lecture.title}
            </a>
            <span className={s.count}>
              단원 {index + 1} / {lecture.units.length}
            </span>
            {done[unit.id] && <Chip variant="status">✓ 완료</Chip>}
          </div>
          <h1 className={s.title}>{unit.title}</h1>
          <StageStones
            stages={stones}
            current={unit.id}
            done={done}
            label="이 강의의 단원"
            doneText="완료"
            color="var(--accent)"
            href={(u) => `#/ds/${u}`}
          />
          {unit.draft && <p className={s.draft}>초안: {unit.draft}</p>}
        </header>

        <section className={s.section} aria-labelledby="concept-title">
          <h2 id="concept-title" className={s.h2}>
            개념
          </h2>
          <div className={s.concept}>
            {unit.concept.map((p, i) => (
              <p key={i}>
                <Rich text={p} />
              </p>
            ))}
          </div>
        </section>

        {unit.viz && unit.viz.frames.length > 0 && (
          <section className={s.section} aria-labelledby="viz-title">
            <h2 id="viz-title" className={s.h2}>
              그림 <span className={s.h2sub}>{unit.viz.title}</span>
            </h2>
            <Player viz={unit.viz} devStep={devStep} />
          </section>
        )}

        <section className={s.section} aria-labelledby="quiz-title">
          <h2 id="quiz-title" className={s.h2}>
            퀴즈{' '}
            <span className={s.h2sub} data-solved={solved.length}>
              {solved.length} / {total}
            </span>
          </h2>
          <div className={s.quizzes}>
            {unit.quiz.map((q, i) => (
              <Quiz key={i} q={q} no={i + 1} onSolved={() => onSolved(i)} />
            ))}
          </div>
        </section>

        {/* 끝: 퀴즈를 모두 맞히면 다음 단원으로 가는 단추가 주 행동이다 */}
        <section className={finished ? `${s.finish} ${s.finished}` : s.finish} aria-labelledby="finish-title">
          <div aria-live="polite">
            <h2 id="finish-title" className={s.finishTitle}>
              {allSolved ? '단원을 끝냈어요' : done[unit.id] ? '전에 끝낸 단원이에요' : '퀴즈를 모두 맞히면 단원이 끝나요'}
            </h2>
            <p className={s.finishNote}>
              {lecture.no}강 {lecture.title} · 단원 {count.done} / {count.total} 완료
            </p>
          </div>
          <div className={s.finishActions}>
            {next ? (
              <Button variant={finished ? 'primary' : 'secondary'} onClick={() => go(`#/ds/${next.id}`)}>
                다음 단원: {nextLecture && nextLecture.id !== lecture.id ? `${nextLecture.no}강 ` : ''}
                {next.title}
              </Button>
            ) : (
              <Button variant={finished ? 'primary' : 'secondary'} onClick={() => go('#/ds')}>
                강의 목록으로
              </Button>
            )}
            {next && (
              <Button variant="secondary" onClick={() => go('#/ds')}>
                강의 목록
              </Button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
