import { useEffect } from 'react';
import { lectureCount, lectureStars, partCount } from '../../mj/progress';
import { LECTURES, lectureById } from '../../state/mjContent';
import { MJ_INDEX, MJ_LECTURES } from '../../state/mjIndex';
import { useMj } from '../../state/mjProgress';
import { Button, Chip, ProgressBar } from '../../ui';
import { TopBar } from '../TopBar';
import s from './Lecture.module.css';
import { Photo, Plain, Rich, StarOne, Stars } from './parts';
import { isSticker, Sticker } from './Sticker';

function go(hash: string) {
  window.location.hash = hash;
}

/**
 * 강의 하나(#/mj/m13): 파트마다 정리와 사진, 연표, 그 파트의 퀴즈로 가는 단추. 아래에 낱말과 서술형 연습. (최종계획서 19.3)
 * 내용은 content/mj/lectures/<id>.json을 그리기만 한다.
 */
export function Lecture({ id }: { id: string }) {
  const lecture = lectureById(id);
  // 문제 수는 목록(index.json)의 것을 쓴다. 본문과 같은지는 테스트가 본다
  const meta = MJ_LECTURES.find((l) => l.id === id);
  const q = useMj((m) => m.q);
  const stars = useMj((m) => m.stars);
  const known = useMj((m) => m.known);

  useEffect(() => {
    if (lecture) useMj.getState().open(lecture.id);
  }, [lecture]);

  if (!lecture || !meta) {
    return (
      <div className={s.page}>
        <TopBar current="mjLecture" />
        <main className={s.main}>
          <h1 className={s.title}>그런 강의는 없어요</h1>
          <a href="#/mj">강의 목록으로</a>
        </main>
      </div>
    );
  }

  const count = lectureCount(meta, q);
  const star = lectureStars(meta, stars);
  const at = LECTURES.indexOf(lecture);
  const prev = LECTURES[at - 1];
  const next = LECTURES[at + 1];
  const theme = MJ_INDEX.themes.find((t) => t.lectures.includes(lecture.id));
  const art = lecture.sticker ?? theme?.sticker ?? '';
  const knownCount = lecture.terms.filter((t) => known[`${lecture.id}:${t.ja}`]).length;

  return (
    <div className={s.page}>
      <TopBar current="mjLecture" />
      <main className={s.main}>
        <a className={s.back} href="#/mj">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M12 4 6 10l6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          강의 목록
        </a>

        <header className={s.head}>
          <div className={s.headText}>
            <Chip variant="subject">
              {lecture.no}강{theme ? ` · ${theme.title}` : ''}
            </Chip>
            <h1 className={s.title}>{lecture.title}</h1>
            <p className={s.topics}>{lecture.topics}</p>
            <div className={s.meter}>
              <ProgressBar value={count.done} max={count.total} label={`${lecture.no}강 진행`} />
              <span className={s.starCount} aria-label={`별 ${star.done}개(${star.total}개 중)`}>
                <StarOne on={star.done > 0} /> {star.done}/{star.total}
              </span>
            </div>
          </div>
          {isSticker(art) && (
            <div className={s.headArt} aria-hidden="true">
              <Sticker name={art} size={112} />
            </div>
          )}
        </header>

        {lecture.cover && <Photo id={lecture.cover} eager className={s.cover} />}

        <div className={s.quick}>
          <Button onClick={() => go(`#/mj/quiz/${lecture.id}`)}>전체 문제 풀기 · {count.total}문제</Button>
          <Button variant="secondary" onClick={() => go(`#/mj/cards/${lecture.id}`)}>
            낱말 카드 · {lecture.terms.length}장
          </Button>
          <Button variant="secondary" onClick={() => go(`#/mj/match/${lecture.id}`)}>
            짝 맞추기
          </Button>
        </div>

        {lecture.parts.map((part, i) => {
          const pc = partCount({ id: part.id, quiz: part.quiz.length }, q);
          const got = stars[part.id] ?? 0;
          return (
            <section key={part.id} className={s.part} aria-labelledby={`${part.id}-title`}>
              <div className={s.partHead}>
                <span className={s.partNo}>파트 {i + 1}</span>
                <h2 id={`${part.id}-title`} className={s.h2}>
                  {part.title}
                </h2>
                <Stars count={got} />
              </div>
              {part.photo && <Photo id={part.photo} className={s.partPhoto} />}
              <ul className={s.notes}>
                {part.notes.map((n, k) => (
                  <li key={k}>
                    <Rich text={n} />
                  </li>
                ))}
              </ul>
              {part.timeline && part.timeline.length > 0 && (
                <ol className={s.timeline} aria-label={`${part.title} 연표`}>
                  {part.timeline.map((e, k) => (
                    <li key={k}>
                      <span className={s.when}>{e.when}</span>
                      <span className={s.what}>
                        <Rich text={e.what} />
                      </span>
                    </li>
                  ))}
                </ol>
              )}
              <Button className={s.partGo} variant={got > 0 ? 'secondary' : 'primary'} onClick={() => go(`#/mj/quiz/${part.id}`)} data-mj-part={part.id}>
                {got > 0 ? '다시 풀기' : '퀴즈 풀기'} · {part.quiz.length}문제
                <span className={s.partDone}>
                  맞힌 문제 {pc.done}/{pc.total}
                </span>
              </Button>
            </section>
          );
        })}

        {lecture.terms.length > 0 && (
          <section className={s.part} aria-labelledby={`${lecture.id}-terms`}>
            <div className={s.partHead}>
              <h2 id={`${lecture.id}-terms`} className={s.h2}>
                낱말
              </h2>
              <span className={s.partNote}>
                아는 낱말 {knownCount}/{lecture.terms.length}
              </span>
            </div>
            <ul className={s.terms}>
              {lecture.terms.map((t) => (
                <li key={t.ja}>
                  <span className={s.ja} lang="ja">
                    {t.yomi && <small>{t.yomi}</small>}
                    {t.ja}
                  </span>
                  <span className={s.ko}>
                    <b>
                      <Plain text={t.ko} />
                    </b>
                    {t.note && (
                      <span>
                        <Plain text={t.note} />
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
            <Button className={s.partGo} variant="secondary" onClick={() => go(`#/mj/cards/${lecture.id}`)}>
              낱말 카드로 외우기
            </Button>
          </section>
        )}

        {lecture.essays && lecture.essays.length > 0 && (
          <section className={s.part} aria-labelledby={`${lecture.id}-essays`}>
            <div className={s.partHead}>
              <h2 id={`${lecture.id}-essays`} className={s.h2}>
                서술형 연습
              </h2>
              <span className={s.partNote}>먼저 써 보고 예시 답안과 견줘요</span>
            </div>
            <ol className={s.essays}>
              {lecture.essays.map((e, k) => (
                <li key={k}>
                  <p className={s.essayPrompt}>
                    <Rich text={e.prompt} />
                  </p>
                  <details>
                    <summary>예시 답안 보기</summary>
                    <p>
                      <Rich text={e.answer} />
                    </p>
                  </details>
                </li>
              ))}
            </ol>
          </section>
        )}

        <nav className={s.pager} aria-label="다른 강의">
          {prev ? (
            <a href={`#/mj/${prev.id}`}>
              <small>이전 강의</small>
              {prev.no}강 {prev.title}
            </a>
          ) : (
            <span />
          )}
          {next ? (
            <a className={s.pagerNext} href={`#/mj/${next.id}`}>
              <small>다음 강의</small>
              {next.no}강 {next.title}
            </a>
          ) : (
            <span />
          )}
        </nav>
      </main>
    </div>
  );
}
