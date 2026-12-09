import { answerText } from '../../ds/quiz';
import { LEVEL_NAME, levelOf } from '../../mj/learn';
import { allItems } from '../../mj/session';
import { LECTURES } from '../../state/mjContent';
import { useMj } from '../../state/mjProgress';
import { Button } from '../../ui';
import { TopBar } from '../TopBar';
import { Plain, Rich } from './parts';
import p from './Photos.module.css';
import s from './Wrong.module.css';
import { Sticker } from './Sticker';

/**
 * 틀린 문제 모음(#/mj/wrong): 가장 최근의 첫 답이 틀린 문제를 강의별로 모아 정답과 해설을 함께 보여 준다.
 * 다시 맞히면 빠진다. 다시 풀기는 오답 노트 퀴즈(#/mj/quiz/review)다. (최종계획서 19.3)
 */
export function Wrong() {
  const q = useMj((m) => m.q);
  const wrong = allItems(LECTURES).filter((it) => q[it.key]?.last === 'no');
  const groups = LECTURES.map((lecture) => ({ lecture, items: wrong.filter((it) => it.lecture.id === lecture.id) })).filter((g) => g.items.length > 0);

  return (
    <div className={p.page}>
      <TopBar current="mjWrong" />
      <main className={p.main}>
        <a className={p.back} href="#/mj">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M12 4 6 10l6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          강의 목록
        </a>
        <h1 className={p.title}>오답 노트</h1>
        {wrong.length === 0 ? (
          <div className={s.empty}>
            <Sticker name="neko" size={120} />
            <p className={p.lede}>틀린 문제가 없어요. 틀린 문제가 생기면 여기에 모이고, 다시 맞히면 빠져요.</p>
            <Button onClick={() => (window.location.hash = '#/mj/quiz/mix')}>무작위 10문제 풀기</Button>
          </div>
        ) : (
          <>
            <p className={p.lede}>
              틀린 문제 <b data-wrong-count={wrong.length}>{wrong.length}개</b>를 강의별로 모았어요. 정답과 해설을 훑어본 뒤 다시 풀어 봐요. 다시 맞히면 빠져요.
            </p>
            <div className={s.actions}>
              <Button onClick={() => (window.location.hash = '#/mj/quiz/review')} data-wrong-retry>
                틀린 문제 다시 풀기 ({Math.min(wrong.length, 20)}문제)
              </Button>
            </div>
            <nav className={s.toc} aria-label="강의로 가기">
              {groups.map((g) => (
                <button key={g.lecture.id} type="button" onClick={() => document.getElementById(`wrong-${g.lecture.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
                  {g.lecture.no}강 <b>{g.items.length}</b>
                </button>
              ))}
            </nav>
            {groups.map((g) => (
              <section key={g.lecture.id} id={`wrong-${g.lecture.id}`} className={s.group} aria-labelledby={`wrong-${g.lecture.id}-h`}>
                <h2 id={`wrong-${g.lecture.id}-h`} className={s.h2}>
                  {g.lecture.no}강 · {g.lecture.title}
                </h2>
                <ol className={s.list}>
                  {g.items.map((it) => (
                    <li key={it.key} data-wrong-key={it.key}>
                      <p className={s.meta}>
                        {it.part.title} · 난이도 {LEVEL_NAME[levelOf(it.q)]} · 틀린 횟수 {q[it.key]?.no ?? 0}
                      </p>
                      <p className={s.prompt}>
                        <Rich text={it.q.prompt} />
                      </p>
                      <p className={s.answer}>
                        <span>정답</span> <Plain text={answerText(it.q)} />
                      </p>
                      <p className={s.why}>
                        <Rich text={it.q.why} />
                      </p>
                    </li>
                  ))}
                </ol>
                <p className={s.links}>
                  <a className={s.more} href={`#/mj/quiz/review:${g.lecture.id}`} data-wrong-lecture={g.lecture.id}>
                    {g.lecture.no}강 틀린 문제만 다시 풀기
                  </a>
                  <a className={s.more} href={`#/mj/learn/${g.lecture.id}`}>
                    {g.lecture.no}강 처음부터 배우며 풀기
                  </a>
                </p>
              </section>
            ))}
          </>
        )}
      </main>
    </div>
  );
}
