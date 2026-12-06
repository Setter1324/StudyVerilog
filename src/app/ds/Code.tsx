import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { compareOutput, fillCode } from '../../cxx/grade';
import { cxxRunner, type CxxOutcome, type CxxPhase } from '../../cxx/runner';
import { codeCount, codeNo, unitNo } from '../../ds/progress';
import type { DsCodeUnit, DsLecture } from '../../ds/types';
import { codeTitle, hasCode, lectureOfCode, loadCode, nextCode, unitTitle, useCode } from '../../state/dsContent';
import { useProgress } from '../../state/progress';
import { Button, Chip, CodeBlank, ProgressBar, StageStones } from '../../ui';
import { TopBar } from '../TopBar';
import s from './Code.module.css';
import { Player } from './Player';
import { Rich } from './Rich';
import u from './Unit.module.css';

function go(hash: string) {
  window.location.hash = hash;
}

/** 저장해 둔 빈칸 값의 열쇠. Verilog 스테이지의 drafts와 같은 곳에 둔다 */
const draftKey = (id: string) => `ds:${id}`;

// ── 코드 글자 강조: 주석, 문자열, 예약어, 숫자. 뜻을 바꾸지 않는 꾸밈이라 대강 나눈다 ──
const TOKEN =
  /(\/\/.*$|^#\w+.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(int|long|bool|char|void|double|float|string|auto|const|struct|class|template|typename|return|if|else|for|while|do|new|delete|nullptr|true|false|using|namespace|public|private|static|break|continue|this)\b|(\b\d+\b)/g;

function Highlight({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let at = 0;
  for (const m of text.matchAll(TOKEN)) {
    if (m.index > at) out.push(text.slice(at, m.index));
    const cls = m[1] ? s.tComment : m[2] ? s.tString : m[3] ? s.tKeyword : s.tNumber;
    out.push(
      <span key={m.index} className={cls}>
        {m[0]}
      </span>,
    );
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push(text.slice(at));
  return <>{out}</>;
}

/** 코드: 빈칸이 있는 줄만 입력 칸이 있고 나머지 줄은 읽기만 한다. 줄 번호는 컴파일 오류의 줄 번호와 같다 */
function Listing({
  unit,
  values,
  onChange,
  errorLines,
  wrong,
}: {
  unit: DsCodeUnit;
  values: Record<string, string>;
  onChange: (id: string, v: string) => void;
  errorLines: Set<number>;
  wrong: boolean;
}) {
  const lines = unit.code.replace(/\n$/, '').split('\n');
  return (
    <div className={s.listing} role="group" aria-label="main.cpp. 빈칸이 있는 줄만 고칠 수 있어요">
      {lines.map((line, k) => {
        const no = k + 1;
        const parts = line.split(/(\{\{\w+\}\})/);
        const cls = [s.row, parts.length > 1 ? s.blankRow : '', errorLines.has(no) ? s.errRow : ''].filter(Boolean).join(' ');
        return (
          <div key={k} className={cls}>
            <span className={s.no} aria-hidden="true">
              {no}
            </span>
            <code className={s.code}>
              {parts.map((p, i) => {
                const m = /^\{\{(\w+)\}\}$/.exec(p);
                if (!m) return <Highlight key={i} text={p} />;
                const id = m[1]!;
                const spec = unit.blanks[id];
                return (
                  <CodeBlank
                    key={i}
                    label={spec?.label ?? id}
                    chars={spec?.chars}
                    placeholder="?"
                    value={values[id] ?? ''}
                    wrong={wrong && (values[id] ?? '') !== ''}
                    onChange={(e) => onChange(id, e.target.value)}
                  />
                );
              })}
              {line === '' && ' '}
            </code>
          </div>
        );
      })}
    </div>
  );
}

const TRAP: Record<string, string> = {
  'divide by zero': '0으로 나눴어요.',
  'integer divide by zero': '0으로 나눴어요.',
  unreachable: '프로그램이 abort로 멈췄어요. 메모리를 너무 많이 잡았거나(끝나지 않는 new), assert가 실패했을 수 있어요.',
  'call stack exhausted': '재귀가 너무 깊어요. 끝나지 않는 재귀가 아닌지 봐요.',
  'memory access out of bounds': '쓸 수 없는 메모리를 읽거나 썼어요. 배열 범위, 지운 노드, 널 포인터를 봐요.',
  'integer overflow': '정수 변환이 넘쳤어요.',
};
const trapText = (t?: string) => (t && TRAP[t.replace(/^RuntimeError: /, '')]) ?? `실행 중에 멈췄어요(${t ?? '알 수 없음'}).`;

/** 실행 결과: 컴파일 오류, 멈춤, 출력 비교 */
function Result({ unit, outcome }: { unit: DsCodeUnit; outcome: CxxOutcome }) {
  if (outcome.kind === 'failed') {
    return (
      <div className={`${s.result} ${s.bad}`} role="alert">
        <h3 className={s.resultTitle}>실행기를 불러오지 못했어요</h3>
        <p className={s.note}>{outcome.message}. 연결을 확인하고 다시 실행해 봐요. 계속 안 되면 새로 고침해요.</p>
      </div>
    );
  }
  if (outcome.kind === 'compile-error') {
    const n = outcome.diagnostics.filter((d) => d.severity === 'error').length;
    return (
      <div className={`${s.result} ${s.bad}`} role="alert">
        <h3 className={s.resultTitle}>컴파일 오류{n > 0 ? ` ${n}개` : ''}</h3>
        <p className={s.note}>빨간 줄을 봐요. 오류 글은 Clang이 낸 그대로예요.</p>
        <pre className={s.log}>{outcome.log}</pre>
      </div>
    );
  }
  const stopped =
    outcome.stopped === 'timeout'
      ? '5초 안에 끝나지 않았어요. 끝나지 않는 반복문이 아닌지 봐요.'
      : outcome.stopped === 'output'
        ? '출력이 너무 많아서 멈췄어요. 끝나지 않는 반복문이 아닌지 봐요.'
        : outcome.stopped === 'trap'
          ? trapText(outcome.trap)
          : null;
  const diff = compareOutput(unit.expect, outcome.stdout);
  const pass = !stopped && diff.same;
  return (
    <div className={`${s.result} ${pass ? s.good : s.bad}`} role={pass ? 'status' : 'alert'}>
      <h3 className={s.resultTitle}>{pass ? '맞았어요. 출력이 기대한 것과 같아요' : stopped ? '실행이 멈췄어요' : '출력이 달라요'}</h3>
      {stopped && <p className={s.note}>{stopped}</p>}
      {!pass && !stopped && <p className={s.note}>{diff.firstDiff + 1}번째 줄부터 달라요. 같은 출력을 내는 코드면 어떻게 써도 맞아요.</p>}
      {!pass && (
        <table className={s.diff}>
          <thead>
            <tr>
              <th scope="col">줄</th>
              <th scope="col">기대한 출력</th>
              <th scope="col">나온 출력</th>
            </tr>
          </thead>
          <tbody>
            {diff.rows.map((r, i) => (
              <tr key={i} className={r.same ? undefined : s.diffBad}>
                <td>{i + 1}</td>
                <td>{r.expect ?? <span className={s.none}>(없음)</span>}</td>
                <td>
                  {r.same ? '' : <span className={s.mark}>✗ </span>}
                  {r.actual ?? <span className={s.none}>(없음)</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {pass && <pre className={s.out}>{outcome.stdout}</pre>}
      {outcome.stderr && (
        <>
          <p className={s.note}>표준 오류(cerr):</p>
          <pre className={s.log}>{outcome.stderr}</pre>
        </>
      )}
      {outcome.exitCode !== null && outcome.exitCode !== 0 && <p className={s.note}>main이 {outcome.exitCode}을(를) 돌려주며 끝났어요.</p>}
      {outcome.log && <pre className={s.log}>{outcome.log}</pre>}
    </div>
  );
}

const PHASE: Record<CxxPhase, string> = { load: 'C++ 컴파일러를 받는 중이에요', compile: '컴파일하는 중이에요', run: '실행하는 중이에요' };

/** 도움 칸: 힌트를 하나씩 → 정답 보기 → 빈칸에 넣기 */
function Help({ unit, onFill }: { unit: DsCodeUnit; onFill: () => void }) {
  const [shown, setShown] = useState(0);
  const [answer, setAnswer] = useState(false);
  return (
    <section className={u.section} aria-labelledby="help-title">
      <h2 id="help-title" className={u.h2}>
        도움
      </h2>
      <div className={s.help}>
        {unit.hints.slice(0, shown).map((h, i) => (
          <p key={i} className={s.hint}>
            <span className={s.hintNo}>힌트 {i + 1}</span> <Rich text={h} />
          </p>
        ))}
        {answer && (
          <div className={s.answer}>
            <p className={s.hintNo}>정답 예시</p>
            <ul className={s.answerList}>
              {Object.entries(unit.blanks).map(([id, b]) => (
                <li key={id}>
                  <span className={s.answerLabel}>{b.label}</span> <code className={s.answerCode}>{unit.solution[id]}</code>
                </li>
              ))}
            </ul>
            <Button variant="secondary" onClick={onFill}>
              빈칸에 넣기
            </Button>
          </div>
        )}
        <div className={s.helpActions}>
          {shown < unit.hints.length ? (
            <Button variant="secondary" onClick={() => setShown(shown + 1)}>
              힌트 {shown + 1} 보기
            </Button>
          ) : (
            !answer && (
              <Button variant="secondary" onClick={() => setAnswer(true)}>
                정답 보기
              </Button>
            )
          )}
        </div>
      </div>
    </section>
  );
}

function Body({ unit, lecture }: { unit: DsCodeUnit; lecture: DsLecture }) {
  const done = useProgress((p) => p.dsDone);
  const finishUnit = useProgress((p) => p.finishUnit);
  const saved = useProgress((p) => p.drafts[draftKey(unit.id)]);
  const setDraft = useProgress((p) => p.setDraft);
  const [values, setValues] = useState<Record<string, string>>(() => saved ?? {});
  const [phase, setPhase] = useState<CxxPhase | null>(null);
  const [loaded, setLoaded] = useState(0);
  const [outcome, setOutcome] = useState<CxxOutcome | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const next = nextCode(unit.id);
  const nextLecture = next ? lectureOfCode(next) : undefined;
  useEffect(() => {
    if (next) loadCode(next).catch(() => undefined);
  }, [next]);

  const passed =
    outcome?.kind === 'ran' && !outcome.stopped && compareOutput(unit.expect, outcome.stdout).same;
  const finished = passed || !!done[unit.id];
  const count = codeCount(lecture, done);
  const errorLines = new Set(outcome?.kind === 'compile-error' ? outcome.diagnostics.filter((d) => d.severity === 'error').map((d) => d.line) : []);

  const change = (id: string, v: string) => {
    const nv = { ...values, [id]: v };
    setValues(nv);
    setDraft(draftKey(unit.id), nv);
  };

  const run = useCallback(async () => {
    if (phase) return;
    setOutcome(null);
    setPhase('compile');
    const o = await cxxRunner.run(fillCode(unit.code, values), {
      stdin: unit.stdin,
      onPhase: (ph, p) => {
        setPhase(ph);
        if (p !== undefined) setLoaded(p);
      },
    });
    setPhase(null);
    setOutcome(o);
    if (o.kind === 'ran' && !o.stopped && compareOutput(unit.expect, o.stdout).same) finishUnit(unit.id);
    requestAnimationFrame(() => resultRef.current?.focus());
  }, [phase, unit, values, finishUnit]);

  // Ctrl+Enter(맥은 ⌘+Enter)로 실행한다 (UX 원칙 8)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        void run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [run]);

  return (
    <>
      <section className={u.section} aria-labelledby="recap-title">
        <h2 id="recap-title" className={u.h2}>
          개념 다시 보기
        </h2>
        <div className={u.concept}>
          {unit.recap.map((p, i) => (
            <p key={i}>
              <Rich text={p} />
            </p>
          ))}
        </div>
        {unit.see && unit.see.length > 0 && (
          <p className={s.see}>
            1부에서 다시 보기:{' '}
            {unit.see.map((id, i) => (
              <Fragment key={id}>
                {i > 0 && ', '}
                <a href={`#/ds/${id}`}>
                  {unitNo(id)} {unitTitle(id)}
                </a>
              </Fragment>
            ))}
          </p>
        )}
      </section>

      <section className={u.section} aria-labelledby="code-title">
        <h2 id="code-title" className={u.h2}>
          코드 <span className={u.h2sub}>빈칸을 채우고 실행해요</span>
        </h2>
        <Listing unit={unit} values={values} onChange={change} errorLines={errorLines} wrong={outcome !== null && !passed} />
        <div className={s.actions}>
          <Button onClick={() => void run()} disabled={phase !== null}>
            {phase ? '실행 중…' : '실행'}
          </Button>
          <span className={s.kbd}>Ctrl + Enter</span>
          <span className={s.status} role="status" aria-live="polite">
            {phase ? PHASE[phase] : ''}
          </span>
        </div>
        {phase === 'load' && (
          <div className={s.loadBar}>
            <ProgressBar value={Math.round(loaded * 100)} max={100} label="C++ 컴파일러 받기" />
            <p className={s.note}>처음 한 번만 받아요(약 27MB). 다음부터는 브라우저에 남아 있어 바로 컴파일해요.</p>
          </div>
        )}
        {!outcome && !phase && (
          <div className={s.expect}>
            <p className={s.note}>이렇게 나오면 맞아요:</p>
            <pre className={s.out}>{unit.expect}</pre>
          </div>
        )}
        <div ref={resultRef} tabIndex={-1} className={s.resultWrap}>
          {outcome && <Result unit={unit} outcome={outcome} />}
        </div>
      </section>

      <Help
        unit={unit}
        onFill={() => {
          setValues(unit.solution);
          setDraft(draftKey(unit.id), unit.solution);
        }}
      />

      {finished && (
        <section className={u.section} aria-labelledby="explain-title">
          <h2 id="explain-title" className={u.h2}>
            해설
          </h2>
          <p className={u.concept}>
            <Rich text={unit.explain} />
          </p>
          {unit.viz && unit.viz.frames.length > 0 && <Player viz={unit.viz} />}
        </section>
      )}

      <section className={finished ? `${u.finish} ${u.finished}` : u.finish} aria-labelledby="finish-title">
        <div aria-live="polite">
          <h2 id="finish-title" className={u.finishTitle}>
            {passed ? '코드를 끝냈어요' : done[unit.id] ? '전에 끝낸 코드예요' : '출력이 기대한 것과 같으면 끝나요'}
          </h2>
          <p className={u.finishNote}>
            {lecture.no}강 {lecture.title} · 2부 {count.done} / {count.total} 완료
          </p>
        </div>
        <div className={u.finishActions}>
          {next ? (
            <Button variant={finished ? 'primary' : 'secondary'} onClick={() => go(`#/ds/${next}`)}>
              다음 코드: {nextLecture && nextLecture.id !== lecture.id ? `${nextLecture.no}강 ` : ''}
              {codeTitle(next)}
            </Button>
          ) : (
            <Button variant={finished ? 'primary' : 'secondary'} onClick={() => go('#/ds')}>
              강의 목록으로
            </Button>
          )}
          {next && (
            <Button variant="secondary" onClick={() => go('#/ds')}>
              강의 목록
            </Button>
          )}
        </div>
      </section>
    </>
  );
}

/**
 * 데이터 구조 2부 단원: 개념 다시 보기 → 코드의 빈칸 채우기 → 실행과 채점 → 해설. (최종계획서 17.5)
 * 채점은 결과로 한다: 브라우저 안의 Clang으로 컴파일해 돌린 출력이 정답 예시의 출력과 같으면 맞다.
 */
export function Code({ id }: { id: string }) {
  const state = useCode(id);
  const lecture = lectureOfCode(id);
  const done = useProgress((p) => p.dsDone);
  const openUnit = useProgress((p) => p.openUnit);
  const known = !!lecture && hasCode(id);

  useEffect(() => {
    if (known) openUnit(id);
  }, [known, id, openUnit]);

  if (!lecture || state.status === 'missing') {
    return (
      <>
        <TopBar current="dsUnit" />
        <main className={u.missing}>
          <h1>찾을 수 없는 단원이에요</h1>
          <a href="#/ds">강의 목록으로</a>
        </main>
      </>
    );
  }
  const code = lecture.code ?? [];
  const stones = code.map((c) => ({ id: c, no: codeNo(c), title: codeTitle(c) }));
  return (
    <div className={u.page}>
      <TopBar current="dsUnit" />
      <main className={u.main}>
        <header className={u.head}>
          <div className={u.crumbRow}>
            <a href="#/ds" className={u.crumb} aria-label={`강의 목록으로 (${lecture.no}강 ${lecture.title})`}>
              <span aria-hidden="true">‹</span> {lecture.no}강 {lecture.title}
            </a>
            <Chip variant="type">2부 · 코드</Chip>
            <span className={u.count}>
              {code.indexOf(id) + 1} / {code.length}
            </span>
            {done[id] && <Chip variant="status">✓ 완료</Chip>}
          </div>
          <h1 className={u.title}>{codeTitle(id)}</h1>
          <StageStones stages={stones} current={id} done={done} label="이 강의의 2부 단원" doneText="완료" color="var(--accent)" href={(c) => `#/ds/${c}`} />
          {state.status === 'ready' && state.unit.draft && <p className={u.draft}>초안: {state.unit.draft}</p>}
        </header>
        {state.status === 'ready' && <Body key={id} unit={state.unit} lecture={lecture} />}
        {state.status === 'loading' && (
          <p className={u.loading} role="status">
            단원을 불러오는 중이에요.
          </p>
        )}
        {state.status === 'error' && (
          <div className={u.loading} role="alert">
            <p>단원을 불러오지 못했어요. 연결을 확인하고 다시 받아 봐요.</p>
            <div className={u.retry}>
              <Button onClick={state.retry}>다시 받기</Button>
              <Button variant="secondary" onClick={() => window.location.reload()}>
                새로 고침
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
