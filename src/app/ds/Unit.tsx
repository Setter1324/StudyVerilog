import { useEffect, useState, type ReactNode } from 'react';
import { lectureCount, unitNo } from '../../ds/progress';
import type { DsLecture, DsUnit } from '../../ds/types';
import { hasUnit, lectureOf, loadUnit, nextUnit, unitTitle, useUnit } from '../../state/dsContent';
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

/** 단원의 머리: 강의로 돌아가는 길, 몇 번째 단원인지, 제목, 이 강의의 단원 줄. 본문을 받기 전에도 그린다 */
function Head({ id, lecture, draft }: { id: string; lecture: DsLecture; draft?: string }) {
  const done = useProgress((p) => p.dsDone);
  const stones = lecture.units.map((u) => ({ id: u, no: unitNo(u), title: unitTitle(u) }));
  return (
    <header className={s.head}>
      <div className={s.crumbRow}>
        <a href="#/ds" className={s.crumb} aria-label={`강의 목록으로 (${lecture.no}강 ${lecture.title})`}>
          <span aria-hidden="true">‹</span> {lecture.no}강 {lecture.title}
        </a>
        <span className={s.count}>
          단원 {lecture.units.indexOf(id) + 1} / {lecture.units.length}
        </span>
        {done[id] && <Chip variant="status">✓ 완료</Chip>}
      </div>
      <h1 className={s.title}>{unitTitle(id)}</h1>
      <StageStones stages={stones} current={id} done={done} label="이 강의의 단원" doneText="완료" color="var(--accent)" href={(u) => `#/ds/${u}`} />
      {draft && <p className={s.draft}>초안: {draft}</p>}
    </header>
  );
}

function Page({ children }: { children: ReactNode }) {
  return (
    <div className={s.page}>
      <TopBar current="dsUnit" />
      <main className={s.main}>{children}</main>
    </div>
  );
}

/** 본문: 개념 글 → 그림과 재생 바, 메모리 칸 → 퀴즈 → 다음 단원 */
function Body({ unit, lecture, devStep }: { unit: DsUnit; lecture: DsLecture; devStep?: number }) {
  const done = useProgress((p) => p.dsDone);
  const finishUnit = useProgress((p) => p.finishUnit);
  /** 이번에 맞힌 문제 번호(0부터) */
  const [solved, setSolved] = useState<number[]>([]);

  const next = nextUnit(unit.id);
  const nextLecture = next ? lectureOf(next) : undefined;
  // 다음 단원의 본문을 미리 받아 둔다. 못 받아도 그 단원을 열 때 다시 받는다
  useEffect(() => {
    if (next) loadUnit(next).catch(() => undefined);
  }, [next]);

  const count = lectureCount(lecture, done);
  const total = unit.quiz.length;
  const allSolved = solved.length >= total;
  const finished = allSolved || !!done[unit.id];

  const onSolved = (i: number) => {
    if (solved.includes(i)) return;
    const now = [...solved, i];
    setSolved(now);
    if (now.length >= total) finishUnit(unit.id);
  };

  return (
    <>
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
            <Button variant={finished ? 'primary' : 'secondary'} onClick={() => go(`#/ds/${next}`)}>
              다음 단원: {nextLecture && nextLecture.id !== lecture.id ? `${nextLecture.no}강 ` : ''}
              {unitTitle(next)}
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
    </>
  );
}

/**
 * 데이터 구조 단원: 개념 글 → 그림과 재생 바, 메모리 칸 → 퀴즈. (최종계획서 17.2)
 * 단원의 퀴즈를 모두 맞히면 완료로 저장하고, 다음 단원으로 가는 단추가 주 행동이 된다.
 * 본문은 단원을 열 때 불러온다. 받는 동안에는 머리(제목, 단원 줄)만 보인다.
 * @param devStep 개발용: 그림의 그 단계(1부터)를 그리고 멈춘다
 */
export function Unit({ id, devStep }: { id: string; devStep?: number }) {
  const state = useUnit(id);
  const lecture = lectureOf(id);
  const openUnit = useProgress((p) => p.openUnit);
  const known = !!lecture && hasUnit(id);

  useEffect(() => {
    if (known) openUnit(id);
  }, [known, id, openUnit]);

  if (!lecture || state.status === 'missing') {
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

  return (
    <Page>
      <Head id={id} lecture={lecture} draft={state.status === 'ready' ? state.unit.draft : undefined} />
      {state.status === 'ready' && <Body unit={state.unit} lecture={lecture} devStep={devStep} />}
      {state.status === 'loading' && (
        <p className={s.loading} role="status">
          단원을 불러오는 중이에요.
        </p>
      )}
      {state.status === 'error' && (
        <div className={s.loading} role="alert">
          <p>단원을 불러오지 못했어요. 연결을 확인하고 다시 받아 봐요. 계속 안 되면 새로 고침해요(사이트가 새 판으로 바뀌었을 수 있어요).</p>
          <div className={s.retry}>
            <Button onClick={state.retry}>다시 받기</Button>
            <Button variant="secondary" onClick={() => window.location.reload()}>
              새로 고침
            </Button>
          </div>
        </div>
      )}
    </Page>
  );
}
