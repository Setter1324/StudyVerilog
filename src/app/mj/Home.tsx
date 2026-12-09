import { useState } from 'react';
import { rankOf } from '../../mj/learn';
import { darumaEyes, dayOf, dueKeys, lectureCount, lectureStars, pickResume, reviewKeys, streak, subjectCount, subjectStars } from '../../mj/progress';
import type { MjLectureMeta } from '../../mj/types';
import { photoById } from '../../state/mjContent';
import { MJ_INDEX, MJ_LECTURES, MJ_RANGE } from '../../state/mjIndex';
import { useMj } from '../../state/mjProgress';
import { storageAvailable } from '../../state/progress';
import { Button, Chip, ProgressBar } from '../../ui';
import { TopBar } from '../TopBar';
import s from './Home.module.css';
import { StarOne } from './parts';
import { isSticker, Sticker } from './Sticker';

function go(hash: string) {
  window.location.hash = hash;
}

/** 초를 "1분 05초"나 "42.3초"로 */
export function formatTime(ms: number): string {
  const sec = ms / 1000;
  if (sec < 60) return `${sec.toFixed(1)}초`;
  return `${Math.floor(sec / 60)}분 ${String(Math.floor(sec % 60)).padStart(2, '0')}초`;
}

interface ModeProps {
  href: string;
  title: string;
  text: string;
  /** 오른쪽 위의 작은 글(기록, 남은 수) */
  badge?: string;
  disabled?: boolean;
  icon: 'dice' | 'exam' | 'cards' | 'match' | 'review' | 'due' | 'learn' | 'sync';
}

function ModeIcon({ name }: { name: ModeProps['icon'] }) {
  return (
    <svg className={s.modeIcon} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {name === 'dice' && (
        <>
          <rect x="3.5" y="3.5" width="17" height="17" rx="3.5" />
          <circle cx="8.5" cy="8.5" r="1" fill="currentColor" />
          <circle cx="15.5" cy="8.5" r="1" fill="currentColor" />
          <circle cx="12" cy="12" r="1" fill="currentColor" />
          <circle cx="8.5" cy="15.5" r="1" fill="currentColor" />
          <circle cx="15.5" cy="15.5" r="1" fill="currentColor" />
        </>
      )}
      {name === 'exam' && (
        <>
          <path d="M7 3.5h8l4 4v13H7Z" />
          <path d="M15 3.5v4h4M10 12h6M10 16h4" />
        </>
      )}
      {name === 'cards' && (
        <>
          <rect x="3.5" y="7" width="12" height="14" rx="2.5" />
          <path d="M8.5 4.5 18 3.5a2 2 0 0 1 2.2 1.8l1 10.5" />
        </>
      )}
      {name === 'match' && (
        <>
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.8" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1.8" />
          <path d="M13.5 7h3.5a2 2 0 0 1 2 2v1.5M10.5 17H7a2 2 0 0 1-2-2v-1.5" />
        </>
      )}
      {name === 'learn' && (
        <>
          <path d="M4 5.5h6a2 2 0 0 1 2 2V20a2 2 0 0 0-2-2H4Z" />
          <path d="M20 5.5h-6a2 2 0 0 0-2 2V20a2 2 0 0 1 2-2h6Z" />
        </>
      )}
      {name === 'sync' && (
        <>
          <rect x="3.5" y="5" width="8" height="14" rx="2" />
          <rect x="14" y="3.5" width="6.5" height="11" rx="1.8" />
          <path d="M11.5 16.5h5.5m-2-2 2 2-2 2" />
        </>
      )}
      {name === 'due' && (
        <>
          <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
          <path d="M3.5 9.5h17M8 3v4M16 3v4m-7.5 7.5 2.5 2.5 4.5-4.5" />
        </>
      )}
      {name === 'review' && (
        <>
          <path d="M5 4.5h11a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3Z" />
          <path d="m9.5 9.5 5 5m0-5-5 5" />
        </>
      )}
    </svg>
  );
}

function Mode({ href, title, text, badge, disabled, icon }: ModeProps) {
  const body = (
    <>
      <ModeIcon name={icon} />
      <span className={s.modeText}>
        <b>{title}</b>
        <span>{text}</span>
      </span>
      {badge && <span className={s.modeBadge}>{badge}</span>}
    </>
  );
  return (
    <li>
      {disabled ? (
        <span className={`${s.mode} ${s.modeOff}`} aria-disabled="true">
          {body}
        </span>
      ) : (
        <a className={s.mode} href={href}>
          {body}
        </a>
      )}
    </li>
  );
}

function LectureCard({ lecture, sticker }: { lecture: MjLectureMeta; sticker: string }) {
  const q = useMj((m) => m.q);
  const stars = useMj((m) => m.stars);
  const count = lectureCount(lecture, q);
  const star = lectureStars(lecture, stars);
  const cover = photoById(lecture.cover);
  const art = lecture.sticker ?? sticker;
  return (
    <li>
      <a className={s.lecture} href={`#/mj/${lecture.id}`} aria-label={`${lecture.no}강 ${lecture.title}. 맞힌 문제 ${count.done}개(${count.total}개 중)`}>
        <span className={s.thumb} aria-hidden="true">
          {cover ? <img src={cover.url} alt="" width={cover.w} height={cover.h} loading="lazy" decoding="async" /> : isSticker(art) && <Sticker name={art} size={72} />}
        </span>
        <span className={s.lectureBody}>
          <span className={s.lectureNo}>
            {lecture.no}강
            {count.total > 0 && count.done >= count.total && <span className={s.doneTag}>완료</span>}
          </span>
          <b className={s.lectureTitle}>{lecture.title}</b>
          <span className={s.topics}>{lecture.topics}</span>
          <span className={s.lectureMeter}>
            <ProgressBar value={count.done} max={count.total} label={`${lecture.no}강 진행`} />
            <span className={s.starCount} aria-label={`별 ${star.done}개(${star.total}개 중)`}>
              <StarOne on={star.done > 0} size={14} /> {star.done}/{star.total}
            </span>
          </span>
        </span>
      </a>
    </li>
  );
}

/**
 * 미디어일본어 첫 화면(#/mj): 진행도와 "이어서 풀기", 푸는 방법 다섯 가지, 주제별 강의 목록. (최종계획서 19.3)
 */
export function Home() {
  const q = useMj((m) => m.q);
  const stars = useMj((m) => m.stars);
  const days = useMj((m) => m.days);
  const known = useMj((m) => m.known);
  const bestCombo = useMj((m) => m.bestCombo);
  const matchBest = useMj((m) => m.matchBest);
  const examBest = useMj((m) => m.examBest);
  const last = useMj((m) => m.last);
  const xp = useMj((m) => m.xp);
  const reset = useMj((m) => m.reset);
  // 오늘 날짜는 화면을 열 때 한 번만 읽는다
  const [today] = useState(() => dayOf(new Date()));

  const count = subjectCount(MJ_LECTURES, q);
  const star = subjectStars(MJ_LECTURES, stars);
  const resume = pickResume(MJ_INDEX, stars, last);
  const resumePart = resume.lecture?.parts.find((p) => p.id === resume.part);
  const wrong = reviewKeys(MJ_LECTURES, q).length;
  const due = dueKeys(MJ_LECTURES, q, today).length;
  const termTotal = MJ_LECTURES.reduce((n, l) => n + l.terms, 0);
  const knownCount = Math.min(termTotal, Object.keys(known).length);
  const run = streak(days, today);
  const pct = count.total > 0 ? Math.round((count.done / count.total) * 100) : 0;
  const best = matchBest.all;
  const rank = rankOf(xp);

  return (
    <div className={s.page}>
      <TopBar current="mj" />
      <main className={s.main}>
        <section className={s.hero} aria-labelledby="mj-title">
          <div className={s.heroArt}>
            <Sticker name="daruma" size={132} eyes={darumaEyes(count)} label={['다루마: 아직 눈이 없어요', '다루마: 한쪽 눈을 그렸어요', '다루마: 두 눈을 다 그렸어요'][darumaEyes(count)]} />
          </div>
          <div className={s.heroBody}>
            <Chip variant="subject">MEDIA JAPANESE · {MJ_RANGE}</Chip>
            <h1 id="mj-title" className={s.title}>
              {MJ_INDEX.subject}
            </h1>
            <p className={s.lede}>사진과 연표로 훑고, 퀴즈로 굳혀요. 맞히면 폭죽이 터져요.</p>
            <div className={s.meter}>
              <ProgressBar value={count.done} max={count.total} label="미디어일본어 진행" />
              <span className={s.pct}>{pct}%</span>
            </div>
            <p className={s.rank} data-mj-rank>
              <span className={s.rankName}>{rank.name}</span>
              <b>{xp.toLocaleString('ko-KR')}점</b>
              {rank.next && (
                <span className={s.rankNext}>
                  {rank.next.name}까지 {rank.next.need.toLocaleString('ko-KR')}점
                </span>
              )}
            </p>
            <ul className={s.stats} aria-label="내 기록">
              <li>
                <b>
                  {star.done}
                  <small>/{star.total}</small>
                </b>
                <span>별</span>
              </li>
              <li>
                <b>
                  {run}
                  <small>일</small>
                </b>
                <span>이어서 공부</span>
              </li>
              <li>
                <b>
                  {bestCombo}
                  <small>문제</small>
                </b>
                <span>최고 연속 정답</span>
              </li>
              <li>
                <b>
                  {knownCount}
                  <small>/{termTotal}</small>
                </b>
                <span>아는 낱말</span>
              </li>
            </ul>
            {resume.part && resume.lecture && resumePart && (
              <Button className={s.resume} onClick={() => go(`#/mj/learn/${resume.part}`)} data-mj-resume>
                <span className={s.resumeLabel}>{resume.firstVisit ? '시작하기' : resume.allDone ? '별 더 모으기' : '이어서 풀기'}</span>
                <span className={s.resumeWhere}>
                  {resume.lecture.no}강 · {resumePart.title}
                </span>
              </Button>
            )}
          </div>
        </section>

        <section aria-labelledby="mj-modes">
          <h2 id="mj-modes" className={s.h2}>
            골라서 풀기
          </h2>
          <ul className={s.modes}>
            {resume.lecture && <Mode href={`#/mj/learn/${resume.lecture.id}`} icon="learn" title="배우며 풀기" text={`${resume.lecture.no}강 정리를 몇 줄 읽고 바로 풀어요`} />}
            <Mode
              href="#/mj/quiz/due"
              icon="due"
              title="오늘 복습"
              text={due > 0 ? '다시 볼 날이 된 문제를 풀어요' : '푼 문제가 며칠 뒤에 다시 나와요'}
              badge={due > 0 ? `${due}문제` : undefined}
              disabled={due === 0}
            />
            <Mode href="#/mj/quiz/mix" icon="dice" title="무작위 10문제" text="아직 못 맞힌 문제부터 나와요" />
            <Mode href="#/mj/quiz/exam" icon="exam" title="모의고사 20문제" text="모든 강의에서 고르게 나와요" badge={examBest ? `최고 ${examBest.ok}/${examBest.total}` : undefined} />
            <Mode href="#/mj/cards" icon="cards" title="낱말 카드" text="뒤집고 밀어서 외워요" badge={`${knownCount}/${termTotal}`} />
            <Mode href="#/mj/match" icon="match" title="짝 맞추기" text="일본어와 뜻을 짝지어요" badge={best === undefined ? undefined : `최고 ${formatTime(best)}`} />
            <Mode
              href="#/mj/wrong"
              icon="review"
              title="오답 노트"
              text={wrong > 0 ? '틀린 문제만 모아 보고 다시 풀어요' : '틀린 문제가 없어요'}
              badge={wrong > 0 ? `${wrong}문제` : undefined}
              disabled={wrong === 0}
            />
            <Mode href="#/mj/sync" icon="sync" title="기록 옮기기" text="휴대폰↔아이패드로 진행도를 코드로 옮겨요" />
          </ul>
          <div className={s.levels} role="group" aria-label="난이도 골라 10문제 풀기">
            <span className={s.levelsLabel}>난이도 골라 풀기</span>
            <a href="#/mj/quiz/lv1" className={s.lv1}>
              ● 쉬움
            </a>
            <a href="#/mj/quiz/lv2" className={s.lv2}>
              ●● 보통
            </a>
            <a href="#/mj/quiz/lv3" className={s.lv3}>
              ●●● 어려움
            </a>
          </div>
        </section>

        <nav className={s.toc} aria-label="주제 목차">
          {MJ_INDEX.themes.map((theme) => (
            <button key={theme.id} type="button" onClick={() => document.getElementById(`mj-${theme.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
              {theme.title}
            </button>
          ))}
        </nav>

        {MJ_INDEX.themes.map((theme) => {
          const lectures = theme.lectures.flatMap((id) => MJ_LECTURES.filter((l) => l.id === id));
          if (lectures.length === 0) return null;
          return (
            <section key={theme.id} className={s.theme} aria-labelledby={`mj-${theme.id}`}>
              <h2 id={`mj-${theme.id}`} className={s.h2}>
                {isSticker(theme.sticker) && <Sticker name={theme.sticker} size={44} />}
                {theme.title}
              </h2>
              <ul className={s.lectures}>
                {lectures.map((l) => (
                  <LectureCard key={l.id} lecture={l} sticker={theme.sticker} />
                ))}
              </ul>
            </section>
          );
        })}

        <footer className={s.foot}>
          <p>{MJ_INDEX.draft}</p>
          <p>{storageAvailable ? '진행도는 이 브라우저에만 저장돼요.' : '이 브라우저에서는 진행도가 저장되지 않아요.'}</p>
          <div className={s.footLinks}>
            <a href="#/mj/photos">사진 출처</a>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('미디어일본어의 기록(맞힌 문제, 별, 아는 낱말)을 모두 지울까요?')) reset();
              }}
            >
              기록 지우기
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
}
