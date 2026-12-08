import { lazy, Suspense, type ReactNode } from 'react';
import { pickResume, subjectCount } from '../ds/progress';
import { pickNext, STAGES, SUBJECT, zoneById } from '../state/content';
import { lectureOf, LECTURES, unitTitle } from '../state/dsContent';
import { useProgress } from '../state/progress';
import { Button, Card, Chip, ProgressBar } from '../ui';
import { buildValueSprite } from '../world/island';
import { IsoSvg } from '../world/IsoSvg';
import { Footer } from './Footer';
import { LoadBoundary } from './LoadBoundary';
import s from './Subjects.module.css';
import { TopBar } from './TopBar';

// 카드의 그림은 한 번만 계산한다
const ALPACA = buildValueSprite('1');
// 데이터 구조의 그림 코드는 따로 받는다. 자리(.art)의 크기가 정해져 있어 늦게 떠도 화면이 밀리지 않는다
const TreeArt = lazy(() => import('./ds/CardArt'));

function go(hash: string) {
  window.location.hash = hash;
}

interface SubjectCardProps {
  id: string;
  chip: string;
  title: string;
  /** 과목 첫 화면의 주소와 단추 글. 없으면 단추가 하나다 */
  home?: string;
  homeLabel?: string;
  text: string;
  /** 이어서 할 곳을 한 줄로 */
  next: string;
  /** 이어서 할 곳의 주소. 없으면 과목 첫 화면으로 간다 */
  nextHref: string;
  action: string;
  /** 없으면 진행 막대를 그리지 않는다(진행을 저장하지 않는 과목) */
  progress?: { value: number; max: number };
  /** 마지막으로 공부한 과목이면 강조하고 주 단추를 준다. 처음 온 사람에게는 두 카드 모두 주 단추다 */
  emphasis: 'main' | 'other' | 'first';
  art: ReactNode;
}

function SubjectCard({ id, chip, title, home, homeLabel, text, next, nextHref, action, progress, emphasis, art }: SubjectCardProps) {
  return (
    <Card as="li" variant={emphasis === 'main' ? 'highlight' : 'default'} className={s.card}>
      <section className={s.cardBody} aria-labelledby={`subject-${id}`}>
        <div className={s.art} aria-hidden="true">
          {art}
        </div>
        <Chip variant="subject">{chip}</Chip>
        <h2 id={`subject-${id}`} className={s.cardTitle}>
          {title}
        </h2>
        <p className={s.cardText}>{text}</p>
        <p className={s.next}>{next}</p>
        {progress && (
          <div className={s.bar}>
            <ProgressBar value={progress.value} max={progress.max} label={`${title} 진행`} />
          </div>
        )}
        <div className={s.actions}>
          <Button variant={emphasis === 'other' ? 'secondary' : 'primary'} onClick={() => go(nextHref)} aria-label={`${title} ${action}`}>
            {action}
          </Button>
          {home && homeLabel && (
            <Button variant="secondary" onClick={() => go(home)}>
              {homeLabel}
            </Button>
          )}
        </div>
      </section>
    </Card>
  );
}

/** 과목 고르기(#/): 과목 카드. Verilog와 데이터 구조는 진행도와 "이어서 하기", 운동과 건강은 퀴즈로 가는 단추 하나. (최종계획서 17.2) */
export function Subjects() {
  const last = useProgress((p) => p.last);
  const done = useProgress((p) => p.done);
  const peeked = useProgress((p) => p.peeked);
  const dsLast = useProgress((p) => p.dsLast);
  const dsDone = useProgress((p) => p.dsDone);
  const saved = useProgress((p) => p.subject);
  // v1.5까지의 저장에는 과목이 없다. 스테이지를 연 적이 있으면 Verilog다
  const recent = saved ?? (last ? 'verilog' : dsLast ? 'ds' : null);
  const emphasis = (subject: 'verilog' | 'ds') => (recent === null ? 'first' : recent === subject ? 'main' : 'other');

  const v = pickNext(last, done, peeked);
  const vZone = zoneById(v.stage.zone);
  const vDone = STAGES.filter((st) => done[st.id]).length;

  const d = pickResume(LECTURES, dsLast, dsDone);
  const unit = d.unit;
  const lecture = unit ? lectureOf(unit) : undefined;
  const dCount = subjectCount(LECTURES, dsDone);
  const readyLectures = LECTURES.filter((l) => l.units.length > 0).length;

  return (
    <div className={s.page}>
      <TopBar current="subjects" />
      <main className={s.main}>
        <div className={s.titleBlock}>
          <h1 className={s.title}>
            <span className={s.kw}>KW</span> STUDY SITE
          </h1>
          <p className={s.tagline}>수업에서 배운 것을 눈으로 보며 다시 풀어요.</p>
          <p className={s.lede}>과목을 골라요. 설치도 로그인도 필요 없어요.</p>
        </div>
        <ul className={s.cards}>
          <SubjectCard
            id="verilog"
            chip={`${SUBJECT.name} · ${SUBJECT.weeks}`}
            title="Verilog"
            home="#/verilog"
            homeLabel="Verilog 홈"
            text="코드를 채우면, 회로가 걷기 시작해요. 블록 마을에서 신호가 걷는 것을 보며 풀어요."
            next={`${v.firstVisit ? '처음' : v.allDone ? '다시 풀기' : '이어서'}: ${v.stage.no} ${v.stage.title}${vZone ? ` · ${vZone.name}` : ''}`}
            nextHref={`#/play/${v.stage.id}`}
            action={v.firstVisit ? '시작하기' : '이어서 하기'}
            progress={{ value: vDone, max: STAGES.length }}
            emphasis={emphasis('verilog')}
            art={<IsoSvg scene={ALPACA} className={s.alpaca} />}
          />
          <SubjectCard
            id="ds"
            chip={`DATA STRUCTURE · 1~${LECTURES.length}강`}
            title="데이터 구조"
            home="#/ds"
            homeLabel="강의 목록"
            text={`그림을 한 단계씩 넘기며 개념을 보고, 퀴즈로 확인해요. 지금은 ${LECTURES.length}강 가운데 ${readyLectures}강이 준비됐어요.`}
            next={
              unit && lecture
                ? `${d.firstVisit ? '처음' : d.allDone ? '다시 보기' : '이어서'}: ${lecture.no}강 ${lecture.title} · ${unitTitle(unit)}`
                : '단원을 준비하고 있어요.'
            }
            nextHref={unit ? `#/ds/${unit}` : '#/ds'}
            action={d.firstVisit ? '시작하기' : d.allDone ? '다시 보기' : '이어서 하기'}
            progress={{ value: dCount.done, max: dCount.total }}
            emphasis={emphasis('ds')}
            art={
              <LoadBoundary fallback={null}>
                <Suspense fallback={null}>
                  <TreeArt className={s.tree} />
                </Suspense>
              </LoadBoundary>
            }
          />
          <SubjectCard
            id="health"
            chip="EXERCISE & HEALTH · 퀴즈"
            title="운동과 건강"
            text="운동 참여 동기부터 몰입, 사회적 자본, 웰빙, 지속가능성까지 강의 내용을 퀴즈로 확인해요."
            next="고르기 · O/X · 순서 · 숫자 · 단답형 · 괄호 넣기 · 서술형"
            nextHref="#/health"
            action="퀴즈 풀기"
            emphasis={recent === null ? 'first' : 'other'}
            art={
              <svg viewBox="0 0 120 80" width={150} fill="none" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--accent)' }}>
                <path d="M60 70 28 40a17 17 0 0 1 32-14 17 17 0 0 1 32 14Z" />
                <path d="M8 44h30l8-14 12 26 8-12h46" style={{ stroke: 'var(--text)' }} />
              </svg>
            }
          />
        </ul>
      </main>
      <Footer />
    </div>
  );
}
