import { useEffect, useRef, useState } from 'react';
import { sfx } from '../../audio/sfx';
import { fireParty } from '../../fx/party';
import { rng } from '../../fx/random';
import { buildMatch, matchDone, pickTile, type MatchState, type Tile } from '../../mj/session';
import type { MjTerm } from '../../mj/types';
import { LECTURES } from '../../state/mjContent';
import { useMj } from '../../state/mjProgress';
import { Button } from '../../ui';
import { ScopeChips } from './Cards';
import { formatTime } from './Home';
import s from './Match.module.css';
import { GameBar } from './parts';
import { newSeed, nowMs } from './seed';
import { Sticker } from './Sticker';

const freshGame = (terms: MjTerm[]): MatchState => buildMatch(terms, rng(newSeed()));

/**
 * 짝 맞추기(#/mj/match, #/mj/match/m13): 일본어 낱말과 우리말 뜻 여섯 쌍을 짝짓는다. (최종계획서 19.3)
 * 첫 조각을 누를 때부터 시간을 재고, 가장 빠른 기록을 저장한다. 짝을 맞출 때마다 그 자리에서 작게 터진다.
 */
export function Match({ lecture }: { lecture?: string }) {
  const terms = (lecture ? LECTURES.filter((l) => l.id === lecture) : LECTURES).flatMap((l) => l.terms);
  const scope = lecture ?? 'all';
  const best = useMj((m) => m.matchBest[scope]);
  const [game, setGame] = useState<MatchState>(() => freshGame(terms));
  /** 첫 조각을 누른 때(ms). 아직이면 null */
  const [began, setBegan] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [result, setResult] = useState<{ ms: number; record: boolean } | null>(null);
  const back = lecture ? `#/mj/${lecture}` : '#/mj';
  const resultBox = useRef<HTMLDivElement>(null);

  // 끝나면 결과가 보이게 내려간다(휴대폰에서는 판 아래에 있다)
  useEffect(() => {
    if (result) resultBox.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [result]);

  // 시계: 시작한 뒤 끝날 때까지 0.1초마다 지금 시각을 읽는다
  useEffect(() => {
    if (began === null || result) return;
    const id = window.setInterval(() => setNow(nowMs()), 100);
    return () => window.clearInterval(id);
  }, [began, result]);

  const elapsed = result ? result.ms : began === null ? 0 : Math.max(0, now - began);

  const pick = (tile: Tile, el: HTMLElement) => {
    if (result) return;
    const t = nowMs();
    const from = began ?? t;
    if (began === null) {
      setBegan(t);
      setNow(t);
    }
    const next = pickTile(game, tile.id);
    if (next.matched.length > game.matched.length) {
      const r = el.getBoundingClientRect();
      sfx.match();
      fireParty('match', { x: r.left + r.width / 2, y: r.top + r.height / 2 });
      if (matchDone(next)) {
        const ms = t - from;
        setResult({ ms, record: useMj.getState().finishMatch(scope, ms) });
        sfx.fanfare();
        fireParty('finish');
      }
    } else if (next.misses > game.misses) {
      sfx.fail();
    }
    setGame(next);
  };

  const again = () => {
    setGame(freshGame(terms));
    setBegan(null);
    setNow(0);
    setResult(null);
  };

  return (
    <div className={s.page}>
      <GameBar back={back} backLabel="나가기">
        <span className={s.barTitle}>짝 맞추기</span>
        <span className={s.clock} role="timer" aria-label="걸린 시간">
          {formatTime(elapsed)}
        </span>
      </GameBar>
      <main className={s.main}>
        <ScopeChips base="#/mj/match" current={lecture} />

        {game.tiles.length < 4 ? (
          <div className={s.done}>
            <Sticker name="neko" size={132} />
            <h1 className={s.h1}>짝을 지을 낱말이 모자라요</h1>
            <Button onClick={() => (window.location.hash = '#/mj/match')}>전체 낱말로 하기</Button>
          </div>
        ) : (
          <>
            <p className={s.status}>
              <span>
                맞춘 짝 <b>{game.matched.length}</b> / {game.tiles.length / 2}
              </span>
              <span>
                틀린 횟수 <b>{game.misses}</b>
              </span>
              <span>최고 기록 {best === undefined ? '없음' : formatTime(best)}</span>
            </p>

            <div className={s.board} data-match-board>
              {game.tiles.map((tile) => {
                const matched = game.matched.includes(tile.pair);
                const picked = game.picked === tile.id;
                const wrong = game.wrong?.includes(tile.id) ?? false;
                const cls = [s.tile, tile.side === 'ja' ? s.ja : s.ko, matched ? s.matched : '', picked ? s.picked : '', wrong ? s.wrong : ''].filter(Boolean).join(' ');
                return (
                  <button
                    key={tile.id}
                    type="button"
                    className={cls}
                    disabled={matched}
                    aria-pressed={picked}
                    data-pair={tile.pair}
                    data-side={tile.side}
                    onClick={(e) => pick(tile, e.currentTarget)}
                  >
                    <span className={s.side} aria-hidden="true">
                      {tile.side === 'ja' ? '日' : '한'}
                    </span>
                    {tile.side === 'ja' ? (
                      <span className={s.text} lang="ja">
                        {tile.yomi && <small>{tile.yomi}</small>}
                        {tile.text}
                      </span>
                    ) : (
                      <span className={s.text}>{tile.text}</span>
                    )}
                    {matched && (
                      <svg className={s.check} viewBox="0 0 20 20" aria-label="맞춘 짝">
                        <path d="m4.5 10.5 3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>

            {result ? (
              <div ref={resultBox} className={s.result} role="status" data-match-done>
                <Sticker name="hanabi" size={120} />
                <h1 className={s.h1}>
                  다 맞췄어요! {formatTime(result.ms)}
                  {result.record && <span className={s.record}>새 기록</span>}
                </h1>
                <p className={s.lede}>틀린 횟수 {game.misses}번</p>
                <div className={s.actions}>
                  <Button onClick={again} data-match-again>
                    한 판 더
                  </Button>
                  <Button variant="secondary" onClick={() => (window.location.hash = back)}>
                    {lecture ? '강의 정리 보기' : '첫 화면으로'}
                  </Button>
                </div>
              </div>
            ) : (
              <p className={s.help}>일본어(日) 조각과 뜻(한) 조각을 하나씩 눌러 짝을 지어요. 첫 조각을 누르면 시간이 가요.</p>
            )}
          </>
        )}
      </main>
    </div>
  );
}
