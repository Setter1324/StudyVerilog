import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WasmRunner } from '../../runner/wasmRunner';
import type { RunResult } from '../../runner/types';
import { delaysBySignal, passingAt, type Passing } from '../../sim/delays';
import type { Grade } from '../../sim/grade';
import { ANSWER, editable, fileKey, gradeStage, stageSources, visibleSource } from '../../sim/stage';
import type { Timeline } from '../../sim/types';
import { buildScript } from '../../sim/script';
import { buildTimeline, valueAt } from '../../sim/vcd';
import { STAGES, stageById, stageData, stagesOf, TYPE_NAMES, zoneById, type StageData } from '../../state/content';
import { useProgress } from '../../state/progress';
import { Button, Chip, CodeBlank, IconButton, LockedLine, Sheet, StageStones, SunTrack, Tabs, TransportIcon, ZonePin } from '../../ui';
import { sfx } from '../../audio/sfx';
import {
  changedSoFar,
  frameAt,
  layoutScript,
  msAtTime,
  pendingChanges,
  posAt,
  scriptView,
  walkingWave,
  type Frame,
  type Layout,
  type PlayBase,
  type ScriptView,
} from '../../world/beat';
import { captionAt } from '../../world/caption';
import { buildCircuit, circuitWalkers, passingText } from '../../world/circuit';
import { gateOuts, topologyOf } from '../../world/doors';
import { Trail } from '../../world/Trail';
import { WalkerTags, Walkers, type ViewClock } from '../../world/Walkers.tsx';
import { IsoSvg } from '../../world/IsoSvg';
import { TopBar } from '../TopBar';
import s from './Play.module.css';
import { CodeEditor } from './CodeEditor';
import { Help } from './Help';
import { Question } from './Question';
import { Waveform } from './Waveform';

// 화면 코드는 Runner와 Timeline만 안다 (14.3)
const runner = new WasmRunner();
const SPEEDS = [0.5, 1, 2] as const;

function go(hash: string) {
  window.location.hash = hash;
}

/** 빈칸이 있는 줄은 입력 칸으로, 없는 줄은 잠금 줄로 그린다 (6.3) */
function FillEditor({
  template,
  values,
  onChange,
  wrong,
  errorLines,
  labels,
}: {
  labels: Record<string, string>;
  template: string;
  values: Record<string, string>;
  onChange: (id: string, v: string) => void;
  wrong: boolean;
  errorLines: Set<number>;
}) {
  const lines = template.replace(/\n$/, '').split('\n');
  return (
    <div className={s.editor}>
      {lines.map((line, k) => {
        const no = k + 1;
        const parts = line.split(/(\{\{\w+\}\})/);
        if (parts.length === 1) {
          return (
            <div key={k} className={errorLines.has(no) ? s.errLine : undefined}>
              <LockedLine line={no}>{line || ' '}</LockedLine>
            </div>
          );
        }
        return (
          <div key={k} className={`${s.line} ${errorLines.has(no) ? s.errLine : ''}`}>
            <span className={s.no}>{no}</span>
            <code className={s.code}>
              {parts.map((p, i) => {
                const m = /^\{\{(\w+)\}\}$/.exec(p);
                if (!m) return <Fragment key={i}>{p}</Fragment>;
                const id = m[1]!;
                return (
                  <CodeBlank
                    key={i}
                    label={labels[id] ?? id}
                    placeholder="?"
                    value={values[id] ?? ''}
                    wrong={wrong && (values[id] ?? '') !== ''}
                    onChange={(e) => onChange(id, e.target.value)}
                  />
                );
              })}
            </code>
          </div>
        );
      })}
    </div>
  );
}

function World({
  data,
  values,
  t,
  dusk,
  highlight,
  passing,
  view,
  tagText,
}: {
  data: StageData;
  /** 신호마다 지금 보여 줄 값. 아직 걷지 않은 물결의 신호는 옛 값이다 */
  values: Record<string, string>;
  t: number;
  dusk: boolean;
  highlight?: string;
  passing: Record<string, Passing>;
  view: ViewClock;
  /** 길마다 꼬리표 글(#3) 또는 null */
  tagText: (string | null)[];
}) {
  const scene = buildCircuit(data.scene, values, highlight, passing);
  const walkers = circuitWalkers(data.scene, values);
  const busy = passingText(data.scene, passing);
  // 층: 땅 → 건물과 알파카(칸 순서대로 섞는다) → 이름표. 걷거나 문 앞에 선 알파카가 이름표와 지연 칸을 가리지 않고,
  // 건물 뒤 칸에 선 알파카는 건물에 가려진다 (순차 재생 계획 5.5)
  return (
    <div className={dusk ? `${s.world} ${s.dusk}` : s.world}>
      <IsoSvg
        scene={{ ...scene, prims: scene.ground }}
        top={scene.top}
        overlay={<WalkerTags paths={walkers} view={view} text={tagText} />}
        className={s.worldSvg}
        title={`t=${t}의 마을. ${Object.entries(values)
          .map(([k, v]) => `${k}=${v}`)
          .join(', ')}${busy.length ? `. ${busy.join(', ')}` : ''}`}
      >
        <Trail scene={data.scene} paths={walkers} view={view} />
        <Walkers paths={walkers} view={view} props={scene.props} />
      </IsoSvg>
    </div>
  );
}

/** 물결이 걷기 시작할 때의 소리: 안개가 끼면 fog, 아니면 1이 하나라도 있으면 올라가는 소리 */
function cueWave(changes: { to: string }[]) {
  if (changes.some((c) => c.to.includes('x'))) sfx.fog();
  else sfx.step(changes.some((c) => c.to.includes('1')));
}

/** @param devMs 개발용: 실행한 뒤 대본의 이 위치(ms)를 그리고 멈춘다 */
export function Play({ id, devMs }: { id: string; devMs?: number }) {
  const meta = stageById(id);
  const data = stageData(id);
  const open = useProgress((p) => p.open);
  const pass = useProgress((p) => p.pass);
  const peek = useProgress((p) => p.peek);
  const peeked = useProgress((p) => p.peeked);
  const done = useProgress((p) => p.done);
  const drafts = useProgress((p) => p.drafts);
  const setDraft = useProgress((p) => p.setDraft);
  const sound = useProgress((p) => p.sound);
  const setSound = useProgress((p) => p.setSound);

  const fileNames = data ? Object.keys(data.files) : [];
  const [tab, setTab] = useState(fileNames[0] ?? '');
  const values = useMemo(() => drafts[id] ?? {}, [drafts, id]);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [timeline, setTimeline] = useState<Timeline | null>(null);
  const [verdict, setVerdict] = useState<Grade | null>(null);
  /** 대본 위의 위치(ms). 재생 중에는 화면의 시각이나 조각이 바뀔 때만 갱신한다. 끝은 Infinity */
  const [pos, setPos] = useState(0);
  const [playing, setPlaying] = useState(false);
  /** 개발용 위치(?ms=)에 멈춘 장면: 알파카가 그 순간의 자세로 선다 */
  const [frozen, setFrozen] = useState(false);
  const [reduced] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [hints, setHints] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [hover, setHover] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  /** 실행한 코드의 지연(#N), 출력 신호 이름 → 틱 수. 건물에서 지연을 셀 때 쓴다 (걷기 박자 계획 5.3) */
  const [delays, setDelays] = useState<Record<string, number>>({});
  /** 실행 횟수. 틀릴 때마다 징검다리의 지금 칸을 다시 흔든다 (걷기 박자와 상단 바 계획 6.3) */
  const [runs, setRuns] = useState(0);
  /** 이번 실행으로 처음 통과했는지. 징검다리 칸은 해가 진 뒤에 채운다 */
  const [freshPass, setFreshPass] = useState(false);

  useEffect(() => {
    if (meta) open(meta.id);
    runner.warmUp();
  }, [meta, open]);

  // 재생: 대본 시계 하나로 움직인다. 바뀐 값만, 차례대로, 한 번씩 걷고, 걷는 동안 시각은 멈춘다.
  // 끝에 해가 지고 결과 판이 뜬다 (순차 재생 계획 3장, 5.4)
  const end = timeline?.end ?? 0;
  /** 짧은 이름 → 코드의 지연. delaysBySignal은 코드의 이름으로 적으므로 bind의 끝 이름으로도 찾는다 */
  const shortDelays = useMemo(() => {
    const out: Record<string, number> = {};
    if (!data) return out;
    for (const [short, full] of Object.entries(data.bind)) {
      const d = delays[short] ?? delays[full.slice(full.lastIndexOf('.') + 1)];
      if (d) out[short] = d;
    }
    return out;
  }, [data, delays]);
  const layout = useMemo<Layout | null>(() => {
    if (!timeline || !data) return null;
    return layoutScript(buildScript(timeline, data.bind, topologyOf(data.scene), shortDelays), timeline.end, { reduced });
  }, [timeline, data, shortDelays, reduced]);
  const frame: Frame | null = layout ? frameAt(layout, pos) : null;
  const t = frame?.t ?? 0;
  const ended = timeline !== null && frame?.kind === 'end';
  const isPlaying = playing && layout !== null && !ended;
  /** 신호마다 지금 보여 줄 값: 그 시각의 값이되, 아직 걷지 않은 물결의 신호는 옛 값 */
  const shown: Record<string, string> = {};
  if (data) {
    for (const [short, full] of Object.entries(data.bind)) shown[short] = timeline ? valueAt(timeline.signals[full], t) : 'x';
    if (layout && frame) for (const c of pendingChanges(layout, frame)) shown[c.signal] = c.from;
  }
  // 대본에서 읽는 것은 여기서 다 읽는다(React Compiler가 아래 useMemo의 의존값을 지킬 수 있게)
  const captionLine =
    data && layout && frame
      ? captionAt(
          layout,
          frame,
          data.scene.gates.map((g) => ({ id: g.id, label: g.label, outs: gateOuts(g) })),
        )
      : '실행하면 바뀐 값만 차례대로 걸어요.';
  // 파형의 줄 이름: 재생 중에만 이번 구간에 바뀐 신호를 네온으로 (멈춰서 볼 때는 없다)
  const litSignals = (isPlaying || frozen) && layout && frame ? changedSoFar(layout, frame) : undefined;
  /**
   * 건물마다 지금 출력을 바꾸는 중인지: 코드의 지연(#N)과 타임라인의 변화로 센다. 표시용이다 (걷기 박자 계획 5.3)
   * 건물 조각에 있는 건물만 센다. 앞 물결이 걷는 동안에는 다음 건물이 아직 문 앞의 값을 읽지 않았다
   */
  const counting = frame?.kind === 'gate' ? (layout?.steps[frame.step]?.waves[frame.wave]?.gates.map((g) => g.id).join(' ') ?? '') : '';
  const passing = useMemo(() => {
    const out: Record<string, Passing> = {};
    if (!timeline || !data) return out;
    const active = new Set(counting.split(' '));
    for (const g of data.scene.gates) {
      if (!active.has(g.id)) continue;
      // 출력이 여럿이면 가장 늦게 끝나는 출력의 지연 칸을 그린다 (게이트 입구 계획 4.5)
      for (const sig of gateOuts(g)) {
        const full = data.bind[sig];
        const p = passingAt(full ? timeline.signals[full]?.changes : undefined, shortDelays[sig] ?? 0, t);
        const had = out[g.id];
        if (p && (!had || p.left > had.left)) out[g.id] = p;
      }
    }
    return out;
  }, [timeline, data, shortDelays, t, counting]);

  // 재생 시계: 기준점(재생을 시작하거나 속도를 바꾼 순간의 대본 위치와 시각)에서 지금 위치를 계산한다.
  // 프레임마다 타이머를 다시 걸지 않으니 늦어진 시간이 쌓이지 않는다. 화면의 시각이나 조각이 바뀔 때만 setPos를 부른다.
  // 월드의 걷기도 같은 기준점에서 위치를 얻는다. 시계는 하나다 (순차 재생 계획 3장 규칙 8)
  const base = useRef<PlayBase | null>(null);
  const posRef = useRef(pos);
  useEffect(() => {
    posRef.current = pos;
  }, [pos]);
  const passed = verdict?.pass ?? false;
  useEffect(() => {
    if (!isPlaying || !layout) return;
    base.current = { ms: Math.min(posRef.current, layout.total), at: performance.now(), speed };
    let last = frameAt(layout, base.current.ms);
    let raf = 0;
    const tick = (now: number) => {
      const b = base.current;
      if (!b) return;
      const x = Math.min(layout.total, posAt(b, now));
      posRef.current = x;
      const f = frameAt(layout, x);
      if (f.piece !== last.piece || f.t !== last.t) {
        // 물결이 걷기 시작할 때 한 번 소리를 낸다. 한 프레임에 여러 조각을 건너뛰면 마지막 하나만
        if (f.piece !== last.piece) {
          if (f.kind === 'end') {
            if (passed) sfx.pass();
            else sfx.fail();
          } else {
            const w = walkingWave(layout, f);
            if (w) cueWave(w.changes);
          }
        }
        last = f;
        setPos(x);
      }
      if (x < layout.total) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      base.current = null;
    };
  }, [isPlaying, speed, layout, passed]);
  // 탭이 가려지면 재생을 멈춘다
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);
  /**
   * 월드의 대본 시계: 재생 중이면 그 순간의 걷기, 네온, 꼬리표. 멈췄으면 null(모두 문 앞에 서고 네온이 없다).
   * 알파카, 네온 선, 꼬리표가 같은 프레임에 세 번 부르므로 프레임 시각으로 한 번만 계산한다
   */
  const viewCache = useRef<{ now: number; v: ScriptView | null } | null>(null);
  const view = useCallback(
    (now: number): ScriptView | null => {
      if (!layout || !data) return null;
      const c = viewCache.current;
      if (c && c.now === now) return c.v;
      const b = base.current;
      const x = b ? Math.min(layout.total, posAt(b, now)) : frozen ? posRef.current : null;
      const v =
        x === null
          ? null
          : scriptView(
              layout,
              x,
              data.scene.roads.map((r) => r.signal),
              data.scene.gates.map((g) => g.id),
              { reduced },
            );
      viewCache.current = { now, v };
      return v;
    },
    [layout, data, frozen, reduced],
  );
  // 개발용 위치(?ms=)가 바뀌면 그 자리에 멈춘다. 실행 전이면 실행한 뒤에 간다(run)
  const [devSeen, setDevSeen] = useState(devMs);
  if (devMs !== devSeen) {
    setDevSeen(devMs);
    if (devMs !== undefined) {
      setPlaying(false);
      setPos(devMs);
      setFrozen(true);
    }
  }
  /** 대본 위치로 건너뛴다. 멈추고, 모든 알파카가 문 앞에 선다 */
  const seekMs = (ms: number) => {
    setPlaying(false);
    setFrozen(false);
    setPos(ms);
    posRef.current = ms;
    if (layout && ms >= layout.total) {
      if (passed) sfx.pass();
      else sfx.fail();
    }
  };
  /** 시각 T까지의 변화가 모두 끝난 자리로 건너뛴다(슬라이더, 파형 클릭, 결과 판의 "그 시각으로 가기") */
  const seekTime = (T: number) => {
    if (layout) seekMs(msAtTime(layout, Math.max(0, Math.min(end, T))));
  };
  const stepNo = frame ? frame.step : 0;
  const stepCount = layout?.steps.length ?? 0;
  /** 이전 구간: 구간 가운데에서는 그 구간의 처음 */
  const prevStep = () => {
    if (!layout) return;
    const here = layout.stepStarts[stepNo] ?? 0;
    seekMs(pos > here + 1 ? here : (layout.stepStarts[stepNo - 1] ?? 0));
  };
  const nextStep = () => {
    if (layout) seekMs(layout.stepStarts[stepNo + 1] ?? layout.total);
  };
  const sheet = verdict !== null && timeline !== null && t >= end && !dismissed;

  const run = useCallback(async () => {
    if (!data || running) return;
    // 예측·타이밍형은 답을 먼저 고른다(6.2). afterRun 문제(보스)는 실행해서 파형을 본 뒤에 고른다
    if (data.question && !data.question.afterRun && !(values[ANSWER] ?? '').trim()) {
      setError(data.question.kind === 'number' ? '먼저 숫자를 적어요.' : '먼저 답을 골라요. 고른 뒤에 재생해서 확인해요.');
      return;
    }
    setRunning(true);
    setRuns((n) => n + 1);
    sfx.run();
    setError(null);
    setPlaying(false);
    setDismissed(true);
    try {
      const files = stageSources(data, values);
      const res = await runner.run({ files, top: data.top });
      setResult(res);
      setDelays(delaysBySignal(files.map((f) => f.text).join('\n')));
      if (!res.ok || !res.vcd) {
        setTimeline(null);
        setVerdict(null);
        setPos(0);
        sfx.error();
        return;
      }
      const tl = buildTimeline(res.vcd, res.log);
      const g = gradeStage(data, values, tl);
      setTimeline(tl);
      setVerdict(g);
      setFreshPass(g.pass && !!meta && !done[meta.id]);
      if (g.pass && meta) pass(meta.id);
      setDismissed(false);
      setFrozen(false);
      if (res.timedOut) {
        // 해가 지지 않은 코드는 상한(10,000틱)까지 재생하지 않고 바로 결과를 보여 준다 (6.3)
        setPos(Infinity);
        setPlaying(false);
        sfx.fail();
      } else if (devMs !== undefined) {
        // 개발용: 대본의 그 위치를 그리고 멈춘다
        setPos(devMs);
        setPlaying(false);
        setFrozen(true);
      } else {
        setPos(0);
        setPlaying(true);
      }
    } catch (e) {
      setError(`엔진을 불러오지 못했어요: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setRunning(false);
    }
  }, [data, running, values, meta, pass, done, devMs]);

  /** 도움 칸의 다음 단계를 연다. 정답까지 열면 정답을 본 스테이지로 적는다 */
  const openHelp = () => {
    if (!data || !meta) return;
    const next = Math.min(hints + 1, data.hints.length + 1);
    setHints(next);
    if (next > data.hints.length) peek(meta.id);
  };

  // Ctrl+Enter로 실행 (3장 원칙 8)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        void run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [run]);

  if (!meta) {
    return (
      <>
        <TopBar current="play" />
        <main className={s.missing}>
          <h1>찾을 수 없는 스테이지예요</h1>
          <a href="#/stages">스테이지 목록으로</a>
        </main>
      </>
    );
  }

  const zone = zoneById(meta.zone)!;
  const zoneStages = stagesOf(meta.zone);
  const index = zoneStages.findIndex((st) => st.id === meta.id) + 1;
  const next = STAGES[STAGES.findIndex((st) => st.id === meta.id) + 1];

  if (!data) {
    return (
      <>
        <TopBar current="play" />
        <main className={s.missing}>
          <p className={s.crumb}>
            구역 {zone.id} {zone.name} · {meta.no}
          </p>
          <h1>{meta.title}</h1>
          <p>이 스테이지는 준비 중이에요. 지금은 1-1을 풀 수 있어요.</p>
          <div className={s.missingActions}>
            <Button onClick={() => go('#/play/v1-01')}>1-1 풀기</Button>
            <Button variant="secondary" onClick={() => go(`#/stages/${zone.id}`)}>
              스테이지 목록
            </Button>
          </div>
        </main>
      </>
    );
  }

  const errorLines = new Set(result && !result.ok ? result.diagnostics.map((d) => d.line) : []);
  const consoleText = error
    ? error
    : result
      ? result.timedOut
        ? result.vcd
          ? `${result.log}\n해가 지지 않아요. $finish가 있는지 봐요.`
          : // 벽시계 상한으로 워커를 끝낸 경우(9.5): 파형도 로그도 없다
            '실행이 끝나지 않아 멈췄어요. 같은 시각에서 값이 끝없이 바뀌는 회로(지연 없이 자기에게 돌아오는 길)인지 봐요.'
        : result.log || '(출력 없음)'
      : '실행하면 $monitor와 $display 출력이 여기에 나와요.';
  const failure = verdict?.failures[0];
  const dusk = ended;
  const outs = new Set(data.scene.gates.flatMap(gateOuts));
  const tagText = data.scene.roads.map((r) => (outs.has(r.signal) && shortDelays[r.signal] ? `#${shortDelays[r.signal]}` : null));

  // 이번 실행으로 처음 통과했으면 해가 질 때까지 지금 칸을 채우지 않는다
  const stoneDone: Record<string, boolean | undefined> = freshPass && !ended ? { ...done, [meta.id]: false } : done;

  return (
    <div className={s.page}>
      <header className={dusk ? `${s.bar} ${s.barDusk}` : s.bar}>
        <a href={`#/stages/${zone.id}`} className={s.back} aria-label="스테이지 목록으로">
          ‹
        </a>
        <ZonePin zone={zone.id} size="sm" />
        <div className={s.titleBox}>
          <span className={s.crumb}>
            {zone.name} · {meta.no}
            <span className={s.count}>
              {' '}
              · {index} / {zoneStages.length}
            </span>
            {done[meta.id] ? ' · 통과' : ''}
            {meta.types.map((x) => (
              <span key={x} className={s.typeTag}>
                {TYPE_NAMES[x] ?? x}
              </span>
            ))}
          </span>
          <h1 className={s.title}>{meta.title}</h1>
        </div>
        {/* 징검다리: 이 구역의 스테이지. 좁은 화면에서는 숨기고 윗줄에 4 / 15를 되돌린다 (6.2, 6.4) */}
        <div className={s.stones}>
          <StageStones
            stages={zoneStages}
            current={meta.id}
            done={stoneDone}
            zone={zone.id}
            peeked={peeked}
            hop={ended && verdict?.pass}
            shake={ended && verdict && !verdict.pass ? runs : 0}
          />
        </div>
        <div className={s.barTools}>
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
          <IconButton
            label="힌트"
            pressed={hints > 0}
            onClick={() => {
              // 도움 칸으로 가서 다음 힌트를 연다. 좁은 화면에서는 에디터가 월드 아래에 있다 (게이트 입구 계획 7장)
              if (hints < data.hints.length) openHelp();
              const help = document.getElementById('help');
              help?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
              help?.querySelector<HTMLButtonElement>('button[aria-pressed="true"], button')?.focus({ preventScroll: true });
            }}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <circle cx="10" cy="8" r="5" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M8 15h4M8.5 17.5h3" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </IconButton>
          <Button onClick={() => void run()} disabled={running} className={s.run}>
            {running ? '실행 중' : '실행'}
          </Button>
        </div>
        {/* 해의 길: 바의 아래 선. 왼쪽 끝이 t=0, 오른쪽 끝이 $finish (6.2, 6.3) */}
        <div className={s.sunLine}>
          <SunTrack
            state={running ? 'loading' : !timeline ? 'idle' : ended ? 'dusk' : 'time'}
            value={running ? undefined : end > 0 ? t / end : 0}
            passed={verdict?.pass}
          />
        </div>
      </header>

      <main className={s.grid}>
        <section className={s.worldPane} aria-label="월드">
          <World data={data} values={shown} t={t} dusk={dusk} highlight={hover} passing={passing} view={view} tagText={tagText} />
          {/* 자막: 지금 무엇이 바뀌고 얼마나 걸리는지 한 줄로 (순차 재생 계획 6.3) */}
          <p className={layout ? s.caption : `${s.caption} ${s.captionIdle}`} aria-live="polite">
            {captionLine}
          </p>
          <div className={s.transport}>
            <div className={s.tbtns}>
              <button type="button" className={s.tbtn} onClick={() => seekMs(0)} disabled={!timeline} aria-label="처음으로" title="처음으로">
                <TransportIcon name="first" />
              </button>
              <button type="button" className={s.tbtn} onClick={prevStep} disabled={!timeline} aria-label="이전 구간" title="이전 구간">
                <TransportIcon name="prev" />
              </button>
              <button
                type="button"
                className={`${s.tbtn} ${s.tplay}`}
                onClick={() => {
                  if (ended) {
                    setPos(0);
                    posRef.current = 0;
                  }
                  setFrozen(false);
                  setPlaying(!isPlaying);
                }}
                disabled={!timeline}
                aria-label={isPlaying ? '정지' : '재생'}
              >
                <TransportIcon name={isPlaying ? 'pause' : 'play'} />
              </button>
              <button type="button" className={s.tbtn} onClick={nextStep} disabled={!timeline} aria-label="다음 구간" title="다음 구간">
                <TransportIcon name="next" />
              </button>
              <button type="button" className={s.tbtn} onClick={() => seekMs(Infinity)} disabled={!timeline} aria-label="끝으로" title="끝으로(결과 보기)">
                <TransportIcon name="last" />
              </button>
            </div>
            {/* 슬라이더는 시간 그대로다. 구간 경계에 눈금을 단다 */}
            <div className={s.sliderBox}>
              <input
                type="range"
                className={s.slider}
                min={0}
                max={timeline?.end ?? 0}
                value={t}
                disabled={!timeline}
                onChange={(e) => seekTime(Number(e.target.value))}
                aria-label="시간"
              />
              {layout && end > 0 && (
                <div className={s.marks} aria-hidden="true">
                  {layout.steps.slice(1).map((st) => (
                    <span key={st.start} style={{ left: `${(st.start / end) * 100}%` }} />
                  ))}
                </div>
              )}
            </div>
            <span className={s.time}>
              t={t}
              {stepCount > 0 && (
                <span className={s.stepNo}>
                  {' '}
                  · 구간 {Math.min(stepNo + 1, stepCount)}/{stepCount}
                </span>
              )}
            </span>
            <div className={s.speeds} role="group" aria-label="속도">
              {SPEEDS.map((v) => (
                <button key={v} type="button" className={v === speed ? s.speedOn : s.speed} aria-pressed={v === speed} onClick={() => setSpeed(v)}>
                  {v}×
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className={s.editorPane} aria-label="에디터">
          <details className={s.intro} open>
            <summary>
              문제 <Chip>{meta.types.map((x) => TYPE_NAMES[x] ?? x).join(' · ')}</Chip>
            </summary>
            <p>{data.intro}</p>
            {data.draft && <p className={s.draft}>초안: {data.draft}</p>}
          </details>
          <Help data={data} opened={hints} onOpen={openHelp} onFill={(v) => setDraft(id, { ...values, ...v })} />
          {fileNames.length > 1 && (
            <Tabs label="파일" idPrefix="file" items={fileNames.map((n) => ({ id: n, label: n }))} value={tab} onChange={setTab} />
          )}
          {fileNames.length === 1 && <div className={s.fileName}>{fileNames[0]}</div>}
          <div role={fileNames.length > 1 ? 'tabpanel' : undefined} id={`file-${tab}`}>
            {data.type === 'fill' ? (
              <FillEditor
                template={data.files[tab]?.template ?? ''}
                values={values}
                onChange={(bid, v) => setDraft(id, { ...values, [bid]: v })}
                wrong={verdict ? !verdict.pass : false}
                errorLines={errorLines}
                labels={Object.fromEntries(Object.entries(data.blanks ?? {}).map(([k, b]) => [k, b.label]))}
              />
            ) : (
              <CodeEditor
                label={tab}
                value={visibleSource(data, tab, values)}
                readOnly={!editable(data.type)}
                errorLines={errorLines}
                onChange={(v) => setDraft(id, { ...values, [fileKey(tab)]: v })}
              />
            )}
          </div>
          {data.question && (
            <Question
              q={data.question}
              value={values[ANSWER] ?? ''}
              onChange={(v) => setDraft(id, { ...values, [ANSWER]: v })}
              result={verdict && timeline && t >= timeline.end ? verdict.answer : undefined}
            />
          )}
          <div className={s.editorActions}>
            <Button variant="secondary" onClick={() => setDraft(id, {})}>
              처음 코드로
            </Button>
            <span className={s.kbd}>Ctrl+Enter로 실행</span>
          </div>
        </section>

        <section className={s.wavePane} aria-label="파형">
          <Waveform timeline={timeline} bind={data.bind} t={t} onSeek={seekTime} highlight={hover} onHover={setHover} lit={litSignals} />
        </section>

        <section className={s.consolePane} aria-label="콘솔">
          <pre className={result && !result.ok ? `${s.console} ${s.consoleErr}` : s.console}>
            {consoleText.split('\n').map((line, i) => {
              const m = /^\s*(\d+)\s*:/.exec(line);
              const on = timeline && m && Number(m[1]) <= t && !timeline.log.some((l) => l.t > Number(m[1]) && l.t <= t);
              return (
                <div key={i} className={on ? s.logOn : undefined}>
                  {line || ' '}
                </div>
              );
            })}
          </pre>
        </section>
      </main>

      {/* 좁은 화면: 실행 버튼을 화면 아래에 붙인다 (6.1) */}
      <div className={s.dock}>
        <Button block onClick={() => void run()} disabled={running}>
          {running ? '실행 중' : '실행'}
        </Button>
      </div>

      <Sheet
        open={sheet}
        title={verdict?.pass ? '맞았어요' : '아직이에요'}
        onClose={() => setDismissed(true)}
        actions={
          verdict?.pass ? (
            <>
              <Button variant="secondary" onClick={() => setDismissed(true)}>
                다시 보기
              </Button>
              {next && <Button onClick={() => go(`#/play/${next.id}`)}>다음 스테이지</Button>}
            </>
          ) : (
            <>
              <Button variant="secondary" onClick={() => setDismissed(true)}>
                고치러 가기
              </Button>
              {failure?.time !== undefined && (
                <Button
                  onClick={() => {
                    setDismissed(true);
                    seekTime(failure.time!);
                  }}
                >
                  그 시각으로 가기
                </Button>
              )}
            </>
          )
        }
      >
        <p>{verdict?.pass ? '해가 졌어요. 모든 시각에서 값이 맞아요.' : failure?.message}</p>
      </Sheet>
    </div>
  );
}
