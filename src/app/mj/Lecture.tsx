import { useEffect, useState } from 'react';
import { essayHits } from '../../mj/check';
import { lectureCount, lectureStars, partCount } from '../../mj/progress';
import type { MjEssay } from '../../mj/types';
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

/** 서술형 하나: 써 보고, 핵심어가 몇 개 들었는지 본 뒤 예시 답안과 견준다. 점수와 기록에는 넣지 않는다 */
function Essay({ essay }: { essay: MjEssay }) {
  const [text, setText] = useState('');
  const [hits, setHits] = useState<boolean[] | null>(null);
  return (
    <li>
      <p className={s.essayPrompt}>
        <Rich text={essay.prompt} />
      </p>
      <textarea
        className={s.essayInput}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setHits(null);
        }}
        rows={4}
        placeholder="여기에 먼저 써 봐요"
        aria-label="내 답"
        data-essay-input
      />
      <Button variant="secondary" onClick={() => setHits(essayHits(essay.keys, text))} disabled={text.trim() === ''} data-essay-check>
        핵심어 확인
      </Button>
      {hits && (
        <div className={s.essayKeys} role="status" data-essay-hits={hits.filter(Boolean).length}>
          <p>
            핵심어 {essay.keys.length}개 중 <b>{hits.filter(Boolean).length}개</b>가 들어 있어요.
          </p>
          {(['들어 있어요', '빠졌어요'] as const).map((label, miss) => {
            const keys = essay.keys.filter((_, i) => hits[i] === !miss).map((k) => k.split('/').join(' 또는 '));
            return (
              keys.length > 0 && (
                <p key={label} className={miss ? s.keyOff : s.keyOn}>
                  <b>{label}</b> {keys.join(', ')}
                </p>
              )
            );
          })}
        </div>
      )}
      <details>
        <summary>예시 답안 보기</summary>
        <p>
          <Rich text={essay.answer} />
        </p>
      </details>
    </li>
  );
}

/** 같은 화면의 부분으로 간다. 해시 주소를 쓰므로 #id 대신 스크롤한다 */
function jump(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  el.focus({ preventScroll: true });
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
          <Button onClick={() => go(`#/mj/learn/${lecture.id}`)} data-mj-learn={lecture.id}>
            배우며 풀기 · 정리를 읽고 바로 풀어요
          </Button>
          <Button variant="secondary" onClick={() => go(`#/mj/quiz/${lecture.id}`)}>
            전체 문제 섞어 풀기 · {count.total}문제
          </Button>
          <Button variant="secondary" onClick={() => go(`#/mj/cards/${lecture.id}`)}>
            낱말 카드 · {lecture.terms.length}장
          </Button>
          <Button variant="secondary" onClick={() => go(`#/mj/match/${lecture.id}`)}>
            짝 맞추기
          </Button>
        </div>

        <nav className={s.toc} id="mj-toc" aria-labelledby="mj-toc-title">
          <h2 id="mj-toc-title" className={s.tocTitle}>
            목차
          </h2>
          <ol>
            {lecture.parts.map((part, i) => {
              const pc = partCount({ id: part.id, quiz: part.quiz.length }, q);
              return (
                <li key={part.id}>
                  <button type="button" onClick={() => jump(`sec-${part.id}`)} data-toc={part.id}>
                    <span className={s.tocNo}>{i + 1}</span>
                    <span className={s.tocName}>{part.title}</span>
                    <span className={s.tocMeta}>
                      <Stars count={stars[part.id] ?? 0} size={14} /> {pc.done}/{pc.total}
                    </span>
                  </button>
                </li>
              );
            })}
            {lecture.terms.length > 0 && (
              <li>
                <button type="button" onClick={() => jump(`sec-${lecture.id}-terms`)}>
                  <span className={s.tocNo}>語</span>
                  <span className={s.tocName}>낱말 {lecture.terms.length}개</span>
                </button>
              </li>
            )}
            {lecture.essays && lecture.essays.length > 0 && (
              <li>
                <button type="button" onClick={() => jump(`sec-${lecture.id}-essays`)}>
                  <span className={s.tocNo}>✎</span>
                  <span className={s.tocName}>서술형 연습 {lecture.essays.length}개</span>
                </button>
              </li>
            )}
          </ol>
        </nav>

        {lecture.parts.map((part, i) => {
          const pc = partCount({ id: part.id, quiz: part.quiz.length }, q);
          const got = stars[part.id] ?? 0;
          return (
            <section key={part.id} id={`sec-${part.id}`} tabIndex={-1} className={s.part} aria-labelledby={`${part.id}-title`}>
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
              <div className={s.partLinks}>
                <button type="button" onClick={() => go(`#/mj/learn/${part.id}`)} data-mj-learn={part.id}>
                  이 파트 배우며 풀기
                </button>
                <button type="button" onClick={() => jump('mj-toc')}>
                  ↑ 목차
                </button>
              </div>
            </section>
          );
        })}

        {lecture.terms.length > 0 && (
          <section id={`sec-${lecture.id}-terms`} tabIndex={-1} className={s.part} aria-labelledby={`${lecture.id}-terms`}>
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
          <section id={`sec-${lecture.id}-essays`} tabIndex={-1} className={s.part} aria-labelledby={`${lecture.id}-essays`}>
            <div className={s.partHead}>
              <h2 id={`${lecture.id}-essays`} className={s.h2}>
                서술형 연습
              </h2>
              <span className={s.partNote}>먼저 써 보고 핵심어와 예시 답안으로 견줘요</span>
            </div>
            <ol className={s.essays}>
              {lecture.essays.map((e, k) => (
                <Essay key={`${lecture.id}-${k}`} essay={e} />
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
