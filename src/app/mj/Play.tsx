import { useEffect, useState } from 'react';
import { sfx } from '../../audio/sfx';
import { answerText, gradeQuiz, type QuizAnswer } from '../../ds/quiz';
import { fireParty, stopParty } from '../../fx/party';
import { rng } from '../../fx/random';
import { LEVEL_NAME, levelOf, pointsFor, type Lesson } from '../../mj/learn';
import { lectureIdOf, starsFor } from '../../mj/progress';
import { buildSession, nextPart, retrySession, type Session } from '../../mj/session';
import { plainMj } from '../../mj/text';
import type { MjLecture, MjPart } from '../../mj/types';
import { LECTURES } from '../../state/mjContent';
import { useMj } from '../../state/mjProgress';
import { Button, Chip } from '../../ui';
import l from './Lecture.module.css';
import { Combo, GameBar, Photo, Plain, Rich, Stars } from './parts';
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
  /** 배우며 풀기: 지금 문제 앞의 정리를 읽는 중 */
  reading: boolean;
  /** 이번에 모은 점수와 방금 받은 점수 */
  points: number;
  gained: number;
}

const fresh = (session: Session): Run => ({
  session,
  index: 0,
  shown: null,
  first: 0,
  missed: [],
  combo: 0,
  best: 0,
  before: useMj.getState().stars[starPart(session) ?? ''] ?? 0,
  at: 0,
  reading: Boolean(session.items[0]?.lesson),
  points: 0,
  gained: 0,
});

/** 범위에서 강의나 파트 id만 꺼낸다('learn:m13-2' → 'm13-2'). 없으면 null */
const unitOf = (scope: string): string | null => {
  const id = scope.replace(/^learn:/, '');
  return /^m\d\d/.test(id) ? id : null;
};

/** 별을 주는 한 번 풀기(파트 퀴즈, 파트 하나의 배우며 풀기)면 그 파트 id */
const starPart = (session: Session): string | null =>
  session.mode === 'part' ? session.scope : session.mode === 'learn' && /^learn:m\d\d-\d+$/.test(session.scope) ? unitOf(session.scope) : null;

/** 답을 낸 뒤 이만큼(ms)은 "다음"을 받지 않는다. 보기를 두 번 눌렀을 때 설명을 건너뛰지 않게 한다 */
const HOLD = 350;

/** 범위에 맞는 한 번 풀기를 시작한다. 모르는 범위면 null */
function start(scope: string): Run | null {
  const session = buildSession(scope, LECTURES, useMj.getState().q, rng(newSeed()));
  return session ? fresh(session) : null;
}

const PRAISE = ['정답이에요!', '딱 맞았어요!', '바로 그거예요!', '좋아요, 맞았어요!', '잘했어요!'];

/** 나갈 곳: 파트와 강의는 그 강의로, 나머지는 첫 화면으로 */
/** 문제가 없을 때의 제목과 설명 */
const EMPTY: Partial<Record<Session['mode'], [string, string]>> = {
  review: ['오답 노트가 비었어요', '틀린 문제가 생기면 여기에 모여요. 다시 맞히면 빠져요.'],
  due: ['오늘 복습할 문제가 없어요', '푼 문제는 하루, 사흘, 일주일, 2주, 한 달 뒤에 다시 나와요. 틀린 문제는 다음 날 나와요.'],
};

const backOf = (session: Session): string => {
  const id = unitOf(session.scope);
  return id ? `#/mj/${lectureIdOf(id)}` : '#/mj';
};

/**
 * 퀴즈 풀기(#/mj/quiz/<범위>): 한 문제씩 묻고, 답하면 바로 맞았는지와 이유를 보여 준다. (최종계획서 19.3)
 * 맞히면 폭죽이 터지고, 이어 맞히면 더 크게 터진다. 끝나면 별과 점수, 틀린 문제를 보여 준다.
 */
export function Play({ scope }: { scope: string }) {
  const [run, setRun] = useState<Run | null>(() => start(scope));
  const unit = unitOf(scope);
  const lecture = unit ? lectureIdOf(unit) : null;

  useEffect(() => {
    if (lecture) useMj.getState().open(lecture);
  }, [lecture]);

  const item = run?.session.items[run.index];

  const submit = (answer: QuizAnswer | null) => {
    if (!run || !item || run.shown || run.reading) return;
    const ok = gradeQuiz(item.q, answer);
    const combo = ok ? run.combo + 1 : 0;
    const gained = ok ? pointsFor(item.q, combo) : 0;
    useMj.getState().answer(item.key, ok, combo, gained);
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
      points: run.points + gained,
      gained,
    });
  };

  /** 정리를 다 읽었다: 문제로 간다 */
  const read = () => {
    if (!run?.reading) return;
    setRun({ ...run, reading: false });
    window.scrollTo(0, 0);
  };

  const next = () => {
    if (!run?.shown || nowMs() - run.at < HOLD) return;
    const index = run.index + 1;
    const total = run.session.items.length;
    if (index >= total) {
      // 끝났다: 별과 기록을 적고 크게 축하한다
      const { mode } = run.session;
      // 배우며 풀기도 파트 하나를 적힌 순서대로 끝까지 풀었으면 별을 준다
      const starred = starPart(run.session);
      if (starred) useMj.getState().finishPart(starred, starsFor(run.first, total));
      if (mode === 'exam') useMj.getState().finishExam(run.first, total);
      if (run.first / total >= 0.7) {
        sfx.fanfare();
        fireParty('finish');
      } else {
        fireParty('correct');
      }
    }
    setRun({ ...run, index, shown: null, reading: Boolean(run.session.items[index]?.lesson) });
    window.scrollTo(0, 0);
  };

  // 자판: 1~4로 보기를 고르고 O/X는 O와 X, Enter로 다음 문제. 글을 적는 중이거나 단추에 초점이 있으면 그쪽에 맡긴다
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || !item) return;
      const el = e.target instanceof HTMLElement ? e.target : null;
      if (el?.closest('input, textarea, select, button, a, summary')) return;
      if (run?.shown || run?.reading) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (run.reading) read();
          else next();
          return;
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
          <h1 className={s.h1}>{EMPTY[run.session.mode]?.[0] ?? '낼 문제가 없어요'}</h1>
          <p className={s.lede}>{EMPTY[run.session.mode]?.[1] ?? '강의 목록에서 다른 것을 골라 봐요.'}</p>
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
  const answered = run.index + (run.shown ? 1 : 0);
  const bar = (
    <GameBar back={back} backLabel="그만하고 나가기">
      <div className={s.track} role="progressbar" aria-label={`${run.session.title} 진행`} aria-valuemin={0} aria-valuemax={total} aria-valuenow={answered}>
        <div className={s.fill} style={{ width: `${(answered / total) * 100}%` }} />
      </div>
      <span className={s.count}>
        {run.index + 1} / {total}
      </span>
      <Combo count={run.combo} />
    </GameBar>
  );

  if (run.reading && item.lesson) {
    return (
      <div className={s.page}>
        {bar}
        <main className={s.main}>
          <Reading lesson={item.lesson} part={item.part} lecture={item.lecture} onDone={read} />
        </main>
      </div>
    );
  }

  const level = levelOf(item.q);
  return (
    <div className={s.page}>
      {bar}

      <main className={s.main}>
        <div className={s.meta}>
          <Chip>{kindLabel(item.q)}</Chip>
          <span className={`${s.level} ${s['lv' + level]}`} data-level={level} aria-label={`난이도 ${LEVEL_NAME[level]}`}>
            {'●'.repeat(level)}
            <span className={s.levelOff}>{'●'.repeat(3 - level)}</span> {LEVEL_NAME[level]}
          </span>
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
                  <span className={s.gain} data-quiz-points={run.gained}>
                    +{run.gained}점
                  </span>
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
  const learn = session.mode === 'learn';
  const id = session.scope.replace(/^learn:/, '');
  const part = session.mode === 'part' || ((session.mode === 'retry' || learn) && /^m\d\d-\d+$/.test(id));
  const following = part ? nextPart(LECTURES, id) : undefined;
  // 다음 파트는 정리를 먼저 읽고 푼다(배우며 풀기). 파트 하나의 배우며 풀기도 별을 준다
  const nextHash = (p: string) => `#/mj/learn/${p}`;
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
        {starPart(session) && (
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
            <dt>모은 점수</dt>
            <dd data-quiz-total-points>{run.points}점</dd>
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
            <Button variant={missed.length > 0 ? 'secondary' : 'primary'} onClick={() => go(nextHash(following))}>
              다음 파트 읽고 풀기: {followingPart.title}
            </Button>
          )}
          {session.mode !== 'part' && session.mode !== 'retry' && !learn && (
            <Button variant={missed.length > 0 ? 'secondary' : 'primary'} onClick={onAgain}>
              한 번 더
            </Button>
          )}
          {(session.mode === 'part' || learn) && (
            <Button variant="secondary" onClick={onAgain}>
              {learn ? '처음부터 다시 배우기' : '이 파트 다시 풀기'}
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

/**
 * 배우며 풀기의 읽을 거리: 정리 몇 줄(과 연표)을 읽고 "문제 풀기"를 누른다.
 * 어디를 읽는지(몇 강의 무슨 강의, 몇 번째 파트) 먼저 알려 주고, 파트의 첫 읽을 거리면 파트 제목을 크게, 사진을 함께 보여 준다.
 */
function Reading({ lesson, part, lecture, onDone }: { lesson: Lesson; part: MjPart; lecture: MjLecture; onDone: () => void }) {
  const notes = lesson.units.flatMap((u) => (u.kind === 'note' ? [u.text] : []));
  const events = lesson.units.flatMap((u) => (u.kind === 'event' ? [u.event] : []));
  return (
    <section className={`${s.card} ${s.reading}`} data-learn-read={part.id} aria-labelledby="mj-reading">
      <p className={s.readKicker} data-learn-where>
        <span className={s.readTag}>{lesson.first ? '먼저 읽기' : '이어서 읽기'}</span>
        <span>
          {lecture.no}강 {lecture.title}
        </span>
        <span className={s.readPart}>
          파트 {lecture.parts.indexOf(part) + 1}/{lecture.parts.length}
        </span>
      </p>
      <h1 id="mj-reading" className={s.readTitle}>
        {part.title}
      </h1>
      {lesson.first && part.photo && <Photo id={part.photo} />}
      {notes.length > 0 && (
        <ul className={l.notes}>
          {notes.map((n, k) => (
            <li key={k}>
              <Rich text={n} />
            </li>
          ))}
        </ul>
      )}
      {events.length > 0 && (
        <ol className={l.timeline} aria-label={`${part.title} 연표`}>
          {events.map((e, k) => (
            <li key={k}>
              <span className={l.when}>{e.when}</span>
              <span className={l.what}>
                <Rich text={e.what} />
              </span>
            </li>
          ))}
        </ol>
      )}
      <Button block autoFocus onClick={onDone} data-learn-next>
        읽었어요, 문제 풀기
      </Button>
    </section>
  );
}
