import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { sfx } from '../../audio/sfx';
import { fireParty } from '../../fx/party';
import { rng } from '../../fx/random';
import { termKey } from '../../mj/progress';
import { buildDeck, deckAnswer, findTerm, type Deck } from '../../mj/session';
import type { MjLecture } from '../../mj/types';
import { LECTURES } from '../../state/mjContent';
import { useMj } from '../../state/mjProgress';
import { Button } from '../../ui';
import s from './Cards.module.css';
import { GameBar, Plain, SpeakButton } from './parts';
import { newSeed } from './seed';
import { Sticker } from './Sticker';

/** 이만큼(px) 밀면 답으로 친다 */
const SWIPE = 72;

const freshDeck = (scope: MjLecture[]): Deck => buildDeck(scope, useMj.getState().known, rng(newSeed()));

/** 범위를 고르는 줄: 전체와 강의마다. 낱말 카드와 짝 맞추기가 함께 쓴다 */
export function ScopeChips({ base, current }: { base: string; current: string | undefined }) {
  return (
    <nav className={s.scopes} aria-label="범위">
      <a href={base} aria-current={current === undefined ? 'page' : undefined}>
        전체
      </a>
      {LECTURES.filter((l) => l.terms.length > 0).map((l) => (
        <a key={l.id} href={`${base}/${l.id}`} aria-current={current === l.id ? 'page' : undefined}>
          {l.no}강
        </a>
      ))}
    </nav>
  );
}

/**
 * 낱말 카드(#/mj/cards, #/mj/cards/m13): 카드를 눌러 뒤집고, 오른쪽으로 밀면 "알아요", 왼쪽으로 밀면 "다시 볼래요". (최종계획서 19.3)
 * 아는 낱말은 저장해 두고 다음에는 모르는 것만 나온다. 자판은 Space로 뒤집고 ←/→로 답한다.
 */
export function Cards({ lecture }: { lecture?: string }) {
  const scope = lecture ? LECTURES.filter((l) => l.id === lecture) : LECTURES;
  const all = scope.reduce((n, l) => n + l.terms.length, 0);
  const [deck, setDeck] = useState<Deck>(() => freshDeck(scope));
  /** 앞면에 보일 것: 일본어(ja)나 우리말 뜻(ko) */
  const [front, setFront] = useState<'ja' | 'ko'>('ja');
  const [flipped, setFlipped] = useState(false);
  const [drag, setDrag] = useState(0);
  const startX = useRef<number | null>(null);
  const moved = useRef(false);
  const card = useRef<HTMLDivElement>(null);

  const key = deck.queue[0];
  const found = key ? findTerm(scope, key) : undefined;
  const back = lecture ? `#/mj/${lecture}` : '#/mj';

  const flip = () => {
    if (!found) return;
    sfx.flip();
    setFlipped((f) => !f);
  };

  const answer = (knew: boolean) => {
    if (!key) return;
    const next = deckAnswer(deck, knew);
    if (knew) {
      useMj.getState().setKnown(key, true);
      if (next.queue.length === 0) {
        sfx.fanfare();
        fireParty('finish');
      } else {
        const r = card.current?.getBoundingClientRect();
        sfx.match();
        fireParty('match', r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined);
      }
    }
    setDeck(next);
    setFlipped(false);
    setDrag(0);
  };

  /** 이 범위의 낱말을 모두 "모르는 것"으로 돌리고 처음부터 본다 */
  const restart = () => {
    const { setKnown } = useMj.getState();
    for (const l of scope) for (const t of l.terms) setKnown(termKey(l.id, t.ja), false);
    setDeck(freshDeck(scope));
    setFlipped(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target instanceof HTMLElement ? e.target : null;
      if (el?.closest('input, textarea, select, button, a')) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        flip();
      } else if (e.key === 'ArrowRight') answer(true);
      else if (e.key === 'ArrowLeft') answer(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    startX.current = e.clientX;
    moved.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    if (Math.abs(dx) > 6) moved.current = true;
    setDrag(dx);
  };
  const onUp = () => {
    if (startX.current === null) return;
    startX.current = null;
    if (Math.abs(drag) >= SWIPE) answer(drag > 0);
    else {
      setDrag(0);
      if (!moved.current) flip();
    }
  };
  const onCancel = () => {
    startX.current = null;
    setDrag(0);
  };

  return (
    <div className={s.page}>
      <GameBar back={back} backLabel="나가기">
        <span className={s.barTitle}>낱말 카드</span>
        {deck.total > 0 && (
          <span className={s.count} aria-label={`${deck.total}장 중 ${deck.known}장을 알아요`}>
            {deck.known} / {deck.total}
          </span>
        )}
      </GameBar>
      <main className={s.main}>
        <ScopeChips base="#/mj/cards" current={lecture} />

        {all === 0 ? (
          <div className={s.done}>
            <Sticker name="neko" size={132} />
            <h1 className={s.h1}>이 범위에는 낱말이 없어요</h1>
            <Button onClick={() => (window.location.hash = '#/mj/cards')}>전체 낱말 보기</Button>
          </div>
        ) : !found ? (
          <div className={s.done} data-cards-done>
            <Sticker name={deck.total > 0 ? 'hanabi' : 'daruma'} size={148} eyes={2} />
            <h1 className={s.h1}>{deck.total > 0 ? `${deck.total}장을 모두 외웠어요!` : '이 범위의 낱말은 모두 아는 낱말이에요'}</h1>
            <p className={s.lede}>{deck.again > 0 ? `다시 본 횟수 ${deck.again}번. 짝 맞추기로 한 번 더 확인해 봐요.` : '짝 맞추기로 한 번 더 확인해 봐요.'}</p>
            <div className={s.doneActions}>
              <Button onClick={() => (window.location.hash = lecture ? `#/mj/match/${lecture}` : '#/mj/match')}>짝 맞추기 하기</Button>
              <Button variant="secondary" onClick={restart}>
                처음부터 다시 보기
              </Button>
              <Button variant="secondary" onClick={() => (window.location.hash = back)}>
                {lecture ? '강의 정리 보기' : '첫 화면으로'}
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className={s.sides} role="group" aria-label="앞면에 보일 것">
              <button type="button" aria-pressed={front === 'ja'} onClick={() => setFront('ja')}>
                일본어 → 뜻
              </button>
              <button type="button" aria-pressed={front === 'ko'} onClick={() => setFront('ko')}>
                뜻 → 일본어
              </button>
            </div>

            <div className={s.stage}>
              <span className={[s.swipeTag, s.swipeNo].join(' ')} style={{ opacity: Math.min(1, Math.max(0, -drag / SWIPE)) }} aria-hidden="true">
                다시 볼래요
              </span>
              <span className={[s.swipeTag, s.swipeOk].join(' ')} style={{ opacity: Math.min(1, Math.max(0, drag / SWIPE)) }} aria-hidden="true">
                알아요
              </span>
              {/* key: 카드가 바뀌면 뒤집힌 채로 넘어가는 움직임이 보이지 않게 새로 그린다 */}
              <div
                key={key}
                ref={card}
                className={[s.card, drag !== 0 ? s.dragging : ''].filter(Boolean).join(' ')}
                style={{ transform: `translateX(${drag}px) rotate(${drag / 22}deg)` }}
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onCancel}
                data-card={key}
                data-flipped={flipped}
              >
                <div className={[s.inner, flipped ? s.flipped : ''].filter(Boolean).join(' ')} aria-live="polite">
                  <div className={s.face} aria-hidden={flipped}>
                    <span className={s.where}>{found.lecture.no}강</span>
                    {front === 'ja' ? <Ja ja={found.term.ja} yomi={found.term.yomi} /> : <p className={s.ko}><Plain text={found.term.ko} /></p>}
                    <span className={s.tap}>눌러서 뒤집기</span>
                  </div>
                  <div className={[s.face, s.back].join(' ')} aria-hidden={!flipped}>
                    <span className={s.where}>{found.lecture.no}강</span>
                    {front === 'ja' ? <p className={s.ko}><Plain text={found.term.ko} /></p> : <Ja ja={found.term.ja} yomi={found.term.yomi} />}
                    {found.term.note && (
                      <p className={s.note}>
                        <Plain text={found.term.note} />
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className={s.actions}>
              <Button variant="secondary" onClick={() => answer(false)} data-card-again>
                다시 볼래요
              </Button>
              <Button variant="secondary" onClick={flip} data-card-flip>
                뒤집기
              </Button>
              <Button onClick={() => answer(true)} data-card-known>
                알아요
              </Button>
            </div>
            <p className={s.help}>카드를 오른쪽으로 밀면 "알아요", 왼쪽으로 밀면 "다시 볼래요"예요. 남은 카드 {deck.queue.length}장.</p>
          </>
        )}
      </main>
    </div>
  );
}

function Ja({ ja, yomi }: { ja: string; yomi?: string }) {
  return (
    <p className={s.ja} lang="ja">
      {yomi && <span className={s.yomi}>{yomi}</span>}
      {ja}
      <SpeakButton text={yomi ?? ja} className={s.speak} />
    </p>
  );
}
