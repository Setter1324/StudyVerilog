// 미디어일본어의 화면들이 함께 쓰는 작은 조각: 글(후리가나), 사진, 별, 풀이 화면의 머리. (최종계획서 19.3)
import { Fragment, type CSSProperties, type ReactNode } from 'react';
import { speakJa, useCanSpeak } from '../../audio/speak';
import { groupMj, jaPieces } from '../../mj/text';
import { photoById } from '../../state/mjContent';
import { useProgress } from '../../state/progress';
import { IconButton } from '../../ui';
import s from './parts.module.css';

/** 일본어가 이어진 곳. 본문과 달리 글자 사이에서 줄을 바꾸고, 한자를 일본 글꼴 모양으로 그린다 */
function JaRun({ children }: { children: ReactNode }) {
  return (
    <span lang="ja" className={s.jp}>
      {children}
    </span>
  );
}

/** 글 한 줄: **굵게**와 {漢字|よみ}(후리가나). 일본어가 이어진 곳은 글자 사이에서 줄을 바꾼다 */
export function Rich({ text }: { text: string }) {
  return (
    <>
      {groupMj(text).map((group, g) => {
        const body = group.spans.map((sp, i) => {
          const one =
            sp.kind === 'ruby' ? (
              <ruby>
                {sp.text}
                <rp>(</rp>
                <rt>{sp.rt}</rt>
                <rp>)</rp>
              </ruby>
            ) : (
              sp.text
            );
          return sp.bold ? <b key={i}>{one}</b> : <Fragment key={i}>{one}</Fragment>;
        });
        return group.ja ? <JaRun key={g}>{body}</JaRun> : <Fragment key={g}>{body}</Fragment>;
      })}
    </>
  );
}

/** 꾸밈이 없는 글(보기, 순서 조각, 정답). 일본어가 이어진 곳만 글자 사이에서 줄을 바꾼다 */
export function Plain({ text }: { text: string }) {
  return <>{jaPieces(text).map((piece, i) => (piece.ja ? <JaRun key={i}>{piece.text}</JaRun> : <Fragment key={i}>{piece.text}</Fragment>))}</>;
}

/**
 * 사진 한 장과 설명, 출처. 없는 id면 아무것도 그리지 않는다.
 * 출처(찍은 곳과 라이선스)는 언제나 적는다.
 * @param caption 사진 아래의 설명을 보인다(기본). 퀴즈에서는 답이 보이지 않게 가린다
 */
export function Photo({ id, caption = true, eager, className }: { id: string | undefined; caption?: boolean; eager?: boolean; className?: string }) {
  const p = photoById(id);
  if (!p) return null;
  return (
    <figure className={[s.photo, className ?? ''].filter(Boolean).join(' ')}>
      <span className={s.frame}>
        <img
          src={p.url}
          width={p.w}
          height={p.h}
          alt={caption ? p.alt : '문제의 사진'}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          style={{ '--w': p.w, '--h': p.h } as CSSProperties}
        />
      </span>
      <figcaption>
        {caption && <span className={s.caption}>{p.caption}</span>}
        <a className={s.credit} href={p.source} target="_blank" rel="noreferrer">
          사진: {p.credit} · {p.license}
        </a>
      </figcaption>
    </figure>
  );
}

const STAR = 'm12 2.6 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9Z';

/** 별 세 개. count만큼 채운다 */
export function Stars({ count, size = 20, pop }: { count: number; size?: number; pop?: boolean }) {
  return (
    <span className={[s.stars, pop ? s.pop : ''].filter(Boolean).join(' ')} role="img" aria-label={`별 ${count}개(3개 중)`}>
      {[0, 1, 2].map((i) => (
        <svg key={i} viewBox="0 0 24 24" width={size} height={size} className={i < count ? s.starOn : s.starOff} aria-hidden="true">
          <path d={STAR} />
        </svg>
      ))}
    </span>
  );
}

/** 별 하나. "별 4/12"처럼 수 앞에 붙인다. 하나라도 받았으면 채운다 */
export function StarOne({ on, size = 16 }: { on: boolean; size?: number }) {
  return (
    <span className={s.starOne} aria-hidden="true">
      <svg viewBox="0 0 24 24" width={size} height={size} className={on ? s.starOn : s.starOff}>
        <path d={STAR} />
      </svg>
    </span>
  );
}

/** 소리 켜고 끄기. 기본은 꺼짐이다 */
export function SoundButton() {
  const sound = useProgress((p) => p.sound);
  const setSound = useProgress((p) => p.setSound);
  return (
    <IconButton label={sound ? '소리 끄기' : '소리 켜기'} pressed={sound} onClick={() => setSound(!sound)}>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M3 8h3l4-3v10l-4-3H3Z" fill="currentColor" />
        {sound ? (
          <path d="M13 7a4 4 0 0 1 0 6M15 5a7 7 0 0 1 0 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        ) : (
          <path d="m13 8 4 4m0-4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        )}
      </svg>
    </IconButton>
  );
}

/**
 * 일본어 읽어 주기. 소리가 꺼졌거나 일본어 목소리가 없는 기기에서는 그리지 않는다.
 * 낱말 카드 안에 둘 때 카드를 뒤집지 않게, 누름이 카드로 가지 않게 막는다.
 */
export function SpeakButton({ text, className }: { text: string; className?: string }) {
  const can = useCanSpeak();
  if (!can || text === '') return null;
  return (
    <IconButton
      label="일본어로 읽어 주기"
      className={className}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        speakJa(text);
      }}
      data-speak
    >
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M3 8h3l4-3v10l-4-3H3Z" fill="currentColor" />
        <path d="M13 7a4 4 0 0 1 0 6M15 5a7 7 0 0 1 0 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </IconButton>
  );
}

/**
 * 풀이 화면(퀴즈, 낱말 카드, 짝 맞추기)의 머리: 나가기, 가운데 내용, 소리.
 * 손이 닿기 쉽게 한 줄로 두고 화면 위에 붙어 있다.
 */
export function GameBar({ back, backLabel, children }: { back: string; backLabel: string; children: ReactNode }) {
  return (
    <header className={s.gameBar}>
      <a className={s.close} href={back} aria-label={backLabel} title={backLabel}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="m5 5 10 10M15 5 5 15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </a>
      <div className={s.gameMid}>{children}</div>
      <SoundButton />
    </header>
  );
}

/** 이어 맞힌 수. 3부터 불꽃 모양으로 보인다 */
export function Combo({ count }: { count: number }) {
  if (count < 2) return <span className={s.comboOff} aria-hidden="true" />;
  return (
    // key로 수가 바뀔 때마다 통통 튀는 움직임을 다시 튼다
    <span key={count} className={[s.combo, count >= 3 ? s.comboHot : ''].filter(Boolean).join(' ')} aria-label={`${count}문제 연속 정답`}>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M10 2c.8 2.8-1.4 4.2-2.6 6C6.5 9.4 6 10.7 6 12a4 4 0 0 0 8 0c0-1.3-.5-2.4-1.2-3.3-.3 1-.8 1.6-1.6 2 .5-3-.2-6.2-1.2-8.7Z" fill="currentColor" />
      </svg>
      {count}
    </span>
  );
}
