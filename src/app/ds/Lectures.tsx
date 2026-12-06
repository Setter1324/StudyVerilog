import { codeCount, codeNo, lectureCount, pickResume, subjectCount, unitNo } from '../../ds/progress';
import type { DsLecture } from '../../ds/types';
import { codeTitle, lectureOf, LECTURES, unitTitle } from '../../state/dsContent';
import { useProgress } from '../../state/progress';
import { Button, Card, Chip, ProgressBar } from '../../ui';
import { Footer } from '../Footer';
import { TopBar } from '../TopBar';
import s from './Lectures.module.css';

function go(hash: string) {
  window.location.hash = hash;
}

const EXAM = { mid: '중간', final: '기말' } as const;

function LectureRow({ lecture, done, current }: { lecture: DsLecture; done: Record<string, true>; current: boolean }) {
  const ready = lecture.units.length > 0;
  const c = lectureCount(lecture, done);
  return (
    <Card as="li" variant={current ? 'highlight' : 'default'} className={ready ? s.lecture : `${s.lecture} ${s.off}`}>
      <div className={s.lectureHead}>
        <span className={s.no}>{lecture.no}강</span>
        <h3 className={s.name}>{lecture.title}</h3>
        <Chip variant={lecture.exam === 'final' ? 'type' : 'status'}>{EXAM[lecture.exam]}</Chip>
        {!ready && <Chip variant="status">준비 중</Chip>}
      </div>
      <p className={s.topics}>{lecture.topics}</p>
      {ready && (
        <>
          <ProgressBar value={c.done} max={c.total} label={`${lecture.no}강 ${lecture.title} 진행`} />
          <ol className={s.units}>
            {lecture.units.map((id) => (
              <li key={id}>
                <a className={s.unit} href={`#/ds/${id}`}>
                  <span className={s.unitNo}>{unitNo(id)}</span>
                  <span className={s.unitTitle}>{unitTitle(id)}</span>
                  <span className={s.state}>{done[id] ? '✓ 완료' : ''}</span>
                </a>
              </li>
            ))}
          </ol>
        </>
      )}
      {(lecture.code?.length ?? 0) > 0 && (
        <>
          <h4 className={s.partTitle}>
            2부 · 코드{' '}
            <span className={s.partCount}>
              {codeCount(lecture, done).done} / {lecture.code!.length}
            </span>
          </h4>
          <ol className={s.units}>
            {lecture.code!.map((id) => (
              <li key={id}>
                <a className={s.unit} href={`#/ds/${id}`}>
                  <span className={s.unitNo}>{codeNo(id)}</span>
                  <span className={s.unitTitle}>{codeTitle(id)}</span>
                  <span className={s.state}>{done[id] ? '✓ 완료' : ''}</span>
                </a>
              </li>
            ))}
          </ol>
        </>
      )}
    </Card>
  );
}

/** 데이터 구조 강의 목록: 강의 17개와 단원. 잠그지 않고 순서는 추천만 한다. (최종계획서 17.2) */
export function Lectures() {
  const last = useProgress((p) => p.dsLast);
  const done = useProgress((p) => p.dsDone);
  const resume = pickResume(LECTURES, last, done);
  const unit = resume.unit;
  const lecture = unit ? lectureOf(unit) : undefined;
  const total = subjectCount(LECTURES, done);
  const groups = (['mid', 'final'] as const).map((exam) => ({ exam, list: LECTURES.filter((l) => l.exam === exam) })).filter((g) => g.list.length > 0);
  const range = (list: DsLecture[]) => (list.length > 1 ? `${list[0]!.no}~${list[list.length - 1]!.no}강` : `${list[0]!.no}강`);

  return (
    <div className={s.page}>
      <TopBar current="ds" />
      <main className={s.main}>
        <div className={s.top}>
          <div className={s.titleBlock}>
            <Chip variant="subject">DATA STRUCTURE · 1~{LECTURES.length}강</Chip>
            <h1 className={s.title}>데이터 구조</h1>
            <p className={s.lede}>그림을 한 단계씩 넘기며 개념을 보고, 퀴즈로 확인해요. 어느 강의에서든 시작할 수 있어요.</p>
          </div>
          {unit && lecture && (
            <Card variant="hero" as="section" className={s.continue} aria-labelledby="continue-title">
              <span className={s.eyebrow}>
                {lecture.no}강 {lecture.title} · 단원 {lecture.units.indexOf(unit) + 1} / {lecture.units.length}
              </span>
              <h2 id="continue-title" className={s.continueTitle}>
                {unitTitle(unit)}
              </h2>
              {resume.firstVisit ? (
                <p className={s.count}>단원 {total.total}개</p>
              ) : (
                <ProgressBar value={total.done} max={total.total} label="데이터 구조 진행" />
              )}
              <Button onClick={() => go(`#/ds/${unit}`)}>{resume.firstVisit ? '시작하기' : resume.allDone ? '다시 보기' : '이어서 하기'}</Button>
            </Card>
          )}
        </div>

        {groups.map((g) => (
          <section key={g.exam} className={s.section} aria-labelledby={`exam-${g.exam}`}>
            <h2 id={`exam-${g.exam}`} className={s.sectionTitle}>
              {EXAM[g.exam]} 범위 <span className={s.range}>{range(g.list)}</span>
            </h2>
            <ul className={s.lectures}>
              {g.list.map((l) => (
                <LectureRow key={l.id} lecture={l} done={done} current={lecture?.id === l.id && !resume.firstVisit} />
              ))}
            </ul>
          </section>
        ))}
      </main>
      <Footer />
    </div>
  );
}
