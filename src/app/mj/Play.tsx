import { useEffect, useState } from 'react';
import { sfx } from '../../audio/sfx';
import { answerText, gradeQuiz, type QuizAnswer } from '../../ds/quiz';
import { fireParty, stopParty } from '../../fx/party';
import { rng } from '../../fx/random';
import { lectureIdOf, starsFor } from '../../mj/progress';
import { buildSession, nextPart, retrySession, type Session } from '../../mj/session';
import { plainMj } from '../../mj/text';
import { LECTURES } from '../../state/mjContent';
import { useMj } from '../../state/mjProgress';
import { Button, Chip } from '../../ui';
import { Combo, GameBar, Plain, Rich, Stars } from './parts';
import s from './Play.module.css';
import { kindLabel, Question, type Shown } from './Question';
import { newSeed, nowMs } from './seed';
import { Sticker } from './Sticker';

/** 한 번 풀기의 상태 */
interface Run {
  session: Session;
  /** 지금 문제의 순서(0부터). 문제 수와 같아지면 끝났다 */
  index: number;
  /** 지금 문제에 낸 답. 아직 내지 않았으면 null */
  shown: Shown | null;
  /** 맞힌 수 */
  first: number;
  /** 틀린 문제의 이름 */
  missed: string[];
  /** 지금 이어 맞힌 수와 이번에 가장 길었던 수 */
  combo: number;
  best: number;
  /** 시작할 때 이 파트에 있던 별 */
  before: number;
  /** 답을 낸 때(ms). 답하자마자 한 번 더 눌린 것으로 다음 문제로 넘어가지 않게 한다 */
  at: number;
}

const fresh = (session: Session): Run => ({
  session,
  index: 0,
  shown: null,
  first: 0,
  missed: [],
  combo: 0,
  best: 0,
  before: session.mode === 'part' ? (useMj.getState().stars[session.scope] ?? 0) : 0,
  at: 0,
});

/** 답을 낸 뒤 이만큼(ms)은 "다음"을 받지 않는다. 보기를 두 번 눌렀을 때 설명을 건너뛰지 않게 한다 */
const HOLD = 350;

/** 범위에 맞는 한 번 풀기를 시작한다. 모르는 범위면 null */
function start(scope: string): Run | null {
  const session = buildSession(scope, LECTURES, useMj.getState().q, rng(newSeed()));
  return session ? fresh(session) : null;
}

const PRAISE = ['정답이에요!', '딱 맞았어요!', '바로 그거예요!', '좋아요, 맞았어요!', '잘했어요!'];

/** 나갈 곳: 파트와 강의는 그 강의로, 나머지는 첫 화면으로 */
const backOf = (session: Session): string => (/^m\d\d/.test(session.scope) ? `#/mj/${lectureIdOf(session.scope)}` : '#/mj');

/**
 * 퀴즈 풀기(#/mj/quiz/<범위>): 한 문제씩 묻고, 답하면 바로 맞았는지와 이유를 보여 준다. (최종계획서 19.3)
 * 맞히면 폭죽이 터지고, 이어 맞히면 더 크게 터진다. 끝나면 별과 점수, 틀린 문제를 보여 준다.
 */
export function Play({ scope }: { scope: string }) {
  const [run, setRun] = useState<Run | null>(() => start(scope));
  const lecture = /^m\d\d/.test(scope) ? lectureIdOf(scope) : null;

  useEffect(() => {
    if (lecture) useMj.getState().open(lecture);
  }, [lecture]);

  const item = run?.session.items[run.index];

  const submit = (answer: QuizAnswer | null) => {
    if (!run || !item || run.shown) return;
    const ok = gradeQuiz(item.q, answer);
    const combo = ok ? run.combo + 1 : 0;
    useMj.getState().answer(item.key, ok, combo);
    if (ok) {
      sfx.cheer(combo);
      fireParty(combo >= 3 && combo % 3 === 0 ? 'combo' : 'correct');
    } else {
      sfx.fail();
      stopParty();
    }
    setRun({
      ...run,
      shown: { answer, ok },
      first: run.first + (ok ? 1 : 0),
      missed: ok ? run.missed : [...run.missed, item.key],
      combo,
      best: Math.max(run.best, combo),
      at: nowMs(),
    });
  };

  const next = () => {
    if (!run?.shown || nowMs() - run.at < HOLD) return;
    const index = run.index + 1;
    const total = run.session.items.length;
    if (index >= total) {
      // 끝났다: 별과 기록을 적고 크게 축하한다
      const { mode } = run.session;
      if (mode === 'part') useMj.getState().finishPart(run.session.scope, starsFor(run.first, total));
      if (mode === 'exam') useMj.getState().finishExam(run.first, total);
      if (run.first / total >= 0.7) {
        sfx.fanfare();
        fireParty('finish');
      } else {
        fireParty('correct');
      }
    }
    setRun({ ...run, index, shown: null });
    window.scrollTo(0, 0);
  };

  // 자판: 1~4로 보기를 고르고 O/X는 O와 X, Enter로 다음 문제. 글을 적는 중이거나 단추에 초점이 있으면 그쪽에 맡긴다
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || !item) return;
      const el = e.target instanceof HTMLElement ? e.target : null;
      if (el?.closest('input, textarea, select, button, a, summary')) return;
      if (run?.shown) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          next();
        }
        return;
      }
      if (item.q.kind !== 'choice') return;
      const ox = item.q.choices.length === 2 && item.q.choices[0] === 'O';
      const n = ox ? ['o', 'x'].indexOf(e.key.toLowerCase()) : Number(e.key) - 1;
      if (Number.isInteger(n) && n >= 0 && n < item.q.choices.length) submit(n);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!run) {
    return (
      <div className={s.page}>
        <GameBar back="#/mj" backLabel="미디어일본어 첫 화면으로">
          <span className={s.barTitle}>퀴즈</span>
        </GameBar>
        <main className={s.center}>
          <Sticker name="neko" size={132} />
          <h1 className={s.h1}>그런 퀴즈는 없어요</h1>
          <a className={s.textLink} href="#/mj">
            첫 화면으로
          </a>
        </main>
      </div>
    );
  }

  const total = run.session.items.length;
  const back = backOf(run.session);

  if (total === 0) {
    return (
      <div className={s.page}>
        <GameBar back={back} backLabel="나가기">
          <span className={s.barTitle}>{run.session.title}</span>
        </GameBar>
        <main className={s.center}>
          <Sticker name="neko" size={140} />
          <h1 className={s.h1}>{run.session.mode === 'review' ? '오답 노트가 비었어요' : '낼 문제가 없어요'}</h1>
          <p className={s.lede}>{run.session.mode === 'review' ? '틀린 문제가 생기면 여기에 모여요. 다시 맞히면 빠져요.' : '강의 목록에서 다른 것을 골라 봐요.'}</p>
          <div className={s.actions}>
            <Button onClick={() => (window.location.hash = '#/mj/quiz/mix')}>무작위 10문제 풀기</Button>
            <Button variant="secondary" onClick={() => (window.location.hash = '#/mj')}>
              첫 화면으로
            </Button>
          </div>
        </main>
      </div>
    );
  }

  if (!item) {
    return (
      <Result
        run={run}
        back={back}
        onRetry={() => setRun(fresh(retrySession(run.session, run.missed, rng(newSeed()))))}
        onAgain={() => setRun(start(run.session.scope))}
      />
    );
  }

  const mixed = run.session.mode !== 'part';
  return (
    <div className={s.page}>
      <GameBar back={back} backLabel="그만하고 나가기">
        <div
          className={s.track}
          role="progressbar"
          aria-label={`${run.session.title} 진행`}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={run.index + (run.shown ? 1 : 0)}
        >
          <div className={s.fill} style={{ width: `${((run.index + (run.shown ? 1 : 0)) / total) * 100}%` }} />
        </div>
        <span className={s.count}>
          {run.index + 1} / {total}
        </span>
        <Combo count={run.combo} />
      </GameBar>

      <main className={s.main}>
        <div className={s.meta}>
          <Chip>{kindLabel(item.q)}</Chip>
          <span className={s.from}>{mixed ? `${item.lecture.no}강 · ${item.part.title}` : `${run.session.sub} · ${run.session.title}`}</span>
        </div>
        {/* key: 문제가 바뀌면 적던 답과 힌트를 지운다 */}
        <section className={[s.card, run.shown ? (run.shown.ok ? s.cardOk : s.cardNo) : ''].filter(Boolean).join(' ')} data-quiz-key={item.key} aria-label={`문제 ${run.index + 1}`}>
          <Question key={`${run.session.mode}:${run.index}:${item.key}`} q={item.q} shown={run.shown} onAnswer={submit} />
        </section>
      </main>

      {run.shown && (
        <div className={[s.feedback, run.shown.ok ? s.ok : s.no].join(' ')} data-quiz-result={run.shown.ok ? 'ok' : 'no'}>
          <div className={s.feedbackIn} role="status">
            {/* 답할 때마다 판 위에 올라앉는 움직이는 그림: 맞히면 손 흔드는 고양이, 세 문제를 이어 맞히면 불꽃놀이, 틀리면 다시 일어나는 다루마 */}
            <span className={s.react} aria-hidden="true">
              <Sticker name={run.shown.ok ? (run.combo >= 3 && run.combo % 3 === 0 ? 'hanabi' : 'neko') : 'daruma'} size={72} eyes={1} />
            </span>
            <p className={s.verdict}>
              {run.shown.ok ? (
                <>
                  {PRAISE[(run.index + run.combo) % PRAISE.length]}
                  {run.combo >= 3 && <span className={s.streak}>{run.combo}문제 연속!</span>}
                </>
              ) : run.shown.answer === null ? (
                '괜찮아요, 이번에 알아 가요.'
              ) : (
                '아쉬워요.'
              )}
            </p>
            {!run.shown.ok && (
              <p className={s.answer}>
                <span className={s.answerLabel}>정답</span>{' '}
                <b>
                  <Plain text={answerText(item.q)} />
                </b>
              </p>
            )}
            <p className={s.why}>
              <Rich text={item.q.why} />
            </p>
            <Button block autoFocus onClick={next} data-quiz-next>
              {run.index + 1 >= total ? '결과 보기' : '다음 문제'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

interface ResultProps {
  run: Run;
  back: string;
  onRetry: () => void;
  onAgain: () => void;
}

/** 결과: 별(파트)이나 점수, 가장 길게 이어 맞힌 수, 틀린 문제와 정답, 다음에 할 일 */
function Result({ run, back, onRetry, onAgain }: ResultProps) {
  const { session } = run;
  const total = session.items.length;
  const stars = starsFor(run.first, total);
  const perfect = run.first === total;
  const good = run.first / total >= 0.7;
  const part = session.mode === 'part' || (session.mode === 'retry' && /^m\d\d-\d+$/.test(session.scope));
  const following = part ? nextPart(LECTURES, session.scope) : undefined;
  const followingPart = following ? LECTURES.flatMap((l) => l.parts).find((p) => p.id === following) : undefined;
  const missed = session.items.filter((it) => run.missed.includes(it.key));
  const go = (hash: string) => {
    window.location.hash = hash;
  };

  const title =
    session.mode === 'retry'
      ? perfect
        ? '틀린 문제를 모두 맞혔어요!'
        : '조금만 더 하면 돼요'
      : perfect
        ? '완벽해요! 한 번에 모두 맞혔어요'
        : good
          ? '잘했어요!'
          : '끝까지 풀었어요';

  return (
    <div className={s.page}>
      <GameBar back={back} backLabel="나가기">
        <span className={s.barTitle}>{session.title}</span>
      </GameBar>
      <main className={s.result} data-quiz-done>
        <Sticker name={perfect ? 'hanabi' : good ? 'neko' : 'daruma'} size={148} eyes={perfect ? 2 : 1} />
        <h1 className={s.h1}>{title}</h1>
        {session.mode === 'part' && (
          <p className={s.starRow}>
            <Stars count={stars} size={44} pop />
            {stars > run.before && run.before > 0 && <span className={s.record}>새 기록</span>}
          </p>
        )}
        <p className={s.score} data-quiz-score={`${run.first}/${total}`}>
          <b>{run.first}</b> / {total}
          <span className={s.scoreLabel}>문제를 맞혔어요</span>
        </p>
        <dl className={s.stats}>
          <div>
            <dt>가장 길게 이어 맞힌 수</dt>
            <dd>{run.best}문제</dd>
          </div>
          <div>
            <dt>틀린 문제</dt>
            <dd>{missed.length}개</dd>
          </div>
        </dl>

        <div className={s.actions}>
          {missed.length > 0 && (
            <Button onClick={onRetry} data-quiz-retry>
              틀린 문제 다시 풀기 ({missed.length})
            </Button>
          )}
          {following && followingPart && (
            <Button variant={missed.length > 0 ? 'secondary' : 'primary'} onClick={() => go(`#/mj/quiz/${following}`)}>
              다음 파트: {followingPart.title}
            </Button>
          )}
          {session.mode !== 'part' && session.mode !== 'retry' && (
            <Button variant={missed.length > 0 ? 'secondary' : 'primary'} onClick={onAgain}>
              한 번 더
            </Button>
          )}
          {session.mode === 'part' && (
            <Button variant="secondary" onClick={onAgain}>
              이 파트 다시 풀기
            </Button>
          )}
          <Button variant="secondary" onClick={() => go(back)}>
            {back === '#/mj' ? '첫 화면으로' : '강의 정리 보기'}
          </Button>
        </div>

        {missed.length > 0 && (
          <section className={s.missed} aria-labelledby="mj-missed">
            <h2 id="mj-missed" className={s.h2}>
              틀린 문제
            </h2>
            <ul>
              {missed.map((it) => (
                <li key={it.key}>
                  <p className={s.missedPrompt}>
                    <Plain text={plainMj(it.q.prompt)} />
                  </p>
                  <p className={s.missedAnswer}>
                    <span className={s.answerLabel}>정답</span>{' '}
                    <b>
                      <Plain text={answerText(it.q)} />
                    </b>
                  </p>
                </li>
              ))}
            </ul>
            <p className={s.note}>틀린 문제는 오답 노트에 모여요. 다시 맞히면 빠져요.</p>
          </section>
        )}
      </main>
    </div>
  );
}
