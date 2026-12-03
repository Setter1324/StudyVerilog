import { useEffect, useMemo, useRef, useState } from 'react';
import { layoutSteps, settledMs, stepAt, type StepView, type Timing } from '../../ds/clock';
import { placeScene, tween, viewBoxOf } from '../../ds/layout';
import { deltaText, memAt, memRows, type MemView } from '../../ds/mem';
import { describeScene, marksUsed } from '../../ds/text';
import type { DsViz } from '../../ds/types';
import { TransportIcon } from '../../ui';
import { posAt, type PlayBase } from '../../world/beat';
// 재생 바는 플레이 화면의 것과 같은 모양을 쓴다 (최종계획서 17.2)
import pt from '../play/Play.module.css';
import { Figure, Legend } from './Figure';
import s from './Player.module.css';
import { Rich } from './Rich';

const SPEEDS = [0.5, 1, 2] as const;

function Delta({ d, step }: { d: number; step: number }) {
  if (d === 0) return null;
  // 단계가 바뀔 때마다 다시 붙여서 달라진 숫자가 한 번 튄다
  return (
    <span key={step} className={d > 0 ? `${s.delta} ${s.up}` : `${s.delta} ${s.down}`}>
      <span aria-hidden="true">{d > 0 ? '▲' : '▼'}</span> {deltaText(d)}
    </span>
  );
}

/**
 * 메모리 칸: 구조가 쓰는 칸과 연산 중에 더 쓰는 칸을 단계마다 숫자로 보여 준다 (최종계획서 17.1)
 * @param rows 이 그림이 보일 줄(src/ds/mem.ts의 memRows). 그림 전체로 정해서 단계마다 줄이 바뀌지 않는다
 */
function MemPanel({ mem, rows, unit, space, step }: { mem: MemView | null; rows: { any: boolean; struct: boolean }; unit?: string; space?: string; step: number }) {
  // 숫자도, 세는 법도, 공간 복잡도도 없는 그림은 메모리 칸이 없다
  if (!rows.any && !unit && !space) return null;
  return (
    <aside className={s.mem} aria-label="메모리">
      <h3 className={s.memTitle}>
        메모리 <span>칸 수</span>
      </h3>
      {rows.any &&
        (mem ? (
          <>
            <dl className={s.counts} aria-live="polite">
              {rows.struct && (
                <div className={mem.dStruct !== 0 ? `${s.count} ${s.changed}` : s.count}>
                  <dt>
                    <i className={s.keyStruct} aria-hidden="true" />
                    구조가 쓰는 칸
                  </dt>
                  <dd>
                    <b>{mem.struct}</b>칸 <Delta d={mem.dStruct} step={step} />
                  </dd>
                </div>
              )}
              <div className={mem.dExtra !== 0 ? `${s.count} ${s.changed}` : s.count}>
                <dt>
                  <i className={s.keyExtra} aria-hidden="true" />더 쓰는 칸
                </dt>
                <dd>
                  <b>{mem.extra}</b>칸 <Delta d={mem.dExtra} step={step} />
                </dd>
              </div>
            </dl>
            {/* 막대의 눈금은 이 그림에서 가장 많이 쓸 때의 칸 수다 */}
            <div className={s.memBar} aria-hidden="true">
              {rows.struct && <span className={s.barStruct} style={{ width: `${(mem.struct / mem.max) * 100}%` }} />}
              <span className={s.barExtra} style={{ width: `${(mem.extra / mem.max) * 100}%` }} />
            </div>
            <p className={s.memNote}>{mem.note ? <Rich text={mem.note} /> : '\u00a0'}</p>
          </>
        ) : (
          <p className={s.memNote}>이 단계에는 메모리 숫자가 없어요.</p>
        ))}
      {(unit || space) && (
        <dl className={rows.any ? s.facts : `${s.facts} ${s.factsOnly}`}>
          {unit && (
            <div>
              <dt>칸 세는 법</dt>
              <dd>
                <Rich text={unit} />
              </dd>
            </div>
          )}
          {space && (
            <div>
              <dt>공간 복잡도</dt>
              <dd>
                <Rich text={space} />
              </dd>
            </div>
          )}
        </dl>
      )}
    </aside>
  );
}

/**
 * 단원의 그림: 단계 그림, 자막, 재생 바, 메모리 칸. (최종계획서 17.2)
 * 움직임은 대본 시계 하나에서 나온다: 대본 위의 위치(ms) → 단계 번호와 단계 안의 진행(src/ds/clock.ts) → 중간 그림(tween).
 * @param devStep 개발용: 그 단계(1부터)를 그리고 멈춘다
 */
export function Player({ viz, devStep }: { viz: DsViz; devStep?: number }) {
  const frames = viz.frames;
  const n = frames.length;
  const [reduced] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const placed = useMemo(() => frames.map(placeScene), [frames]);
  const view = useMemo(() => viewBoxOf(placed), [placed]);
  const marks = useMemo(() => marksUsed(frames), [frames]);
  const rows = useMemo(() => memRows(frames), [frames]);
  const timing = useMemo<Timing>(() => layoutSteps(frames.map((f) => f.say), { reduced }), [frames, reduced]);

  /** 대본 위의 위치(ms). 재생 중에는 화면의 그림이 바뀔 때만 갱신한다 */
  const [pos, setPos] = useState(() => (devStep === undefined ? 0 : settledMs(timing, devStep - 1)));
  const [playing, setPlaying] = useState(false);
  /** 개발용 위치(?step=)에 멈춘 그림: 반짝임도 멈춘다 */
  const [frozen, setFrozen] = useState(devStep !== undefined);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  /** 재생 시계: 기준점과 멈출 위치. 프레임마다 타이머를 다시 걸지 않으니 늦어진 시간이 쌓이지 않는다 */
  const clock = useRef<{ base: PlayBase; until: number } | null>(null);
  /** 재생 중의 정확한 위치(멈출 때 쓴다) */
  const posRef = useRef(0);

  // 개발용 위치가 바뀌면 그 단계에 멈춘다
  const [devSeen, setDevSeen] = useState(devStep);
  if (devStep !== devSeen) {
    setDevSeen(devStep);
    if (devStep !== undefined) {
      setPlaying(false);
      setPos(settledMs(timing, devStep - 1));
      setFrozen(true);
    }
  }

  useEffect(() => {
    if (!playing) {
      clock.current = null;
      return;
    }
    // 재생 중에 속도를 바꾸면 지금 위치를 새 기준점으로 삼는다
    const c0 = clock.current;
    if (c0 && c0.base.speed !== speed) clock.current = { base: { ms: posRef.current, at: performance.now(), speed }, until: c0.until };
    let raf = 0;
    let last: StepView | null = null;
    const tick = (now: number) => {
      const c = clock.current;
      if (!c) return;
      const x = Math.min(c.until, posAt(c.base, now));
      posRef.current = x;
      const v = stepAt(timing, x);
      if (!last || v.step !== last.step || v.p !== last.p) {
        last = v;
        setPos(x);
      }
      if (x >= c.until) {
        clock.current = null;
        setPlaying(false);
      } else {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, timing, speed]);

  /** ms에서 until까지 흘려보낸다 */
  const run = (ms: number, until: number) => {
    clock.current = { base: { ms, at: performance.now(), speed }, until };
    posRef.current = ms;
    setPos(ms);
    setFrozen(false);
    setPlaying(true);
  };
  /** ms로 건너뛰고 멈춘다 */
  const seek = (ms: number) => {
    clock.current = null;
    setPos(ms);
    setFrozen(false);
    setPlaying(false);
  };

  // 탭이 가려지면 재생을 멈춘다
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && clock.current) {
        clock.current = null;
        setPos(posRef.current);
        setPlaying(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const v = stepAt(timing, pos);
  const frame = frames[v.step]!;
  const scene = v.p < 1 && v.step > 0 ? tween(placed[v.step - 1]!, placed[v.step]!, v.p) : placed[v.step]!;
  const atLast = v.step === n - 1 && v.p >= 1;
  const mem = memAt(frames, v.step);

  const toggle = () => {
    if (playing) seek(posRef.current);
    else run(atLast ? 0 : pos, timing.total);
  };
  const next = () => {
    if (v.step + 1 >= n) return;
    // 앞 단계의 그림에서 옮겨 가는 것을 보여 주고 멈춘다. 움직임 줄이기면 바로 바뀐다
    if (timing.move > 0) run(timing.starts[v.step + 1]!, settledMs(timing, v.step + 1));
    else seek(settledMs(timing, v.step + 1));
  };
  return (
    <div className={s.player}>
      <div className={s.main}>
        <div className={s.stage}>
          <Figure placed={scene} view={view} still={frozen} title={`${v.step + 1} / ${n} 단계. ${describeScene(frame)}`} />
          <Legend marks={marks} />
        </div>
        {/* 자막: 단계를 따라가는 한 줄. 가장 긴 자막의 자리를 늘 비워 두어 재생 바가 뛰지 않는다 */}
        <div className={s.captionBox}>
          {frames.map((f, i) =>
            i === v.step ? null : (
              <p key={i} className={`${s.caption} ${s.ghost}`} aria-hidden="true">
                <Rich text={f.say} />
              </p>
            ),
          )}
          <p className={s.caption} aria-live="polite" data-caption>
            <Rich text={frame.say} />
          </p>
        </div>
        <div className={`${pt.transport} ${s.transport}`}>
          <div className={pt.tbtns}>
            <button type="button" className={pt.tbtn} onClick={() => seek(0)} disabled={v.step === 0 && !playing} aria-label="처음으로" title="처음으로">
              <TransportIcon name="first" />
            </button>
            <button
              type="button"
              className={pt.tbtn}
              onClick={() => seek(settledMs(timing, v.step - 1))}
              disabled={v.step === 0}
              aria-label="이전 단계"
              title="이전 단계"
            >
              <TransportIcon name="prev" />
            </button>
            <button type="button" className={`${pt.tbtn} ${pt.tplay}`} onClick={toggle} aria-label={playing ? '정지' : '재생'}>
              <TransportIcon name={playing ? 'pause' : 'play'} />
            </button>
            <button type="button" className={pt.tbtn} onClick={next} disabled={v.step + 1 >= n} aria-label="다음 단계" title="다음 단계">
              <TransportIcon name="next" />
            </button>
            <button
              type="button"
              className={pt.tbtn}
              onClick={() => seek(settledMs(timing, n - 1))}
              disabled={atLast}
              aria-label="끝으로"
              title="끝으로"
            >
              <TransportIcon name="last" />
            </button>
          </div>
          <div className={pt.sliderBox}>
            <input
              type="range"
              className={pt.slider}
              min={1}
              max={n}
              step={1}
              value={v.step + 1}
              onChange={(e) => seek(settledMs(timing, Number(e.target.value) - 1))}
              aria-label="단계"
              aria-valuetext={`${v.step + 1} / ${n} 단계`}
            />
          </div>
          <span className={`${pt.time} ${s.stepNo}`} data-step={v.step + 1}>
            {v.step + 1} / {n} 단계
          </span>
          <div className={pt.speeds} role="group" aria-label="속도">
            {SPEEDS.map((x) => (
              <button key={x} type="button" className={x === speed ? pt.speedOn : pt.speed} aria-pressed={x === speed} onClick={() => setSpeed(x)}>
                {x}×
              </button>
            ))}
          </div>
        </div>
      </div>
      <MemPanel mem={mem} rows={rows} unit={viz.unit} space={viz.space} step={v.step} />
    </div>
  );
}
