// 화면이 쓰는 C++ 실행기. 컴파일은 오래 사는 컴파일 워커가, 실행은 한 번 쓰고 버리는 실행 워커가 한다. (최종계획서 17.5)
import { parseDiagnostics, type CompileResult, type Diagnostic } from './compile';
import type { RunRequest, RunResponse } from './runWorker';
import type { CompileRequest, CompileResponse } from './worker';

export type CxxPhase = 'load' | 'compile' | 'run';

export type CxxOutcome =
  | { kind: 'compile-error'; log: string; diagnostics: Diagnostic[] }
  | {
      kind: 'ran';
      stdout: string;
      stderr: string;
      exitCode: number | null;
      /** output: 출력이 너무 많다. trap: 실행 중 멈췄다. timeout: 시간 안에 끝나지 않았다 */
      stopped?: 'output' | 'trap' | 'timeout';
      trap?: string;
      /** 컴파일 경고 */
      log: string;
      ms: number;
    }
  | { kind: 'failed'; message: string };

export interface CxxRunOptions {
  stdin?: string;
  /** 단계가 바뀔 때. load의 p는 받은 비율(0~1) */
  onPhase?: (phase: CxxPhase, p?: number) => void;
  runMs?: number;
  maxOutput?: number;
}

/** 첫 컴파일은 컴파일러(27MB)를 받고 준비하는 시간까지 든다 */
const COMPILE_MS = 180_000;

export class CxxRunner {
  private compiler: Worker | null = null;
  private seq = 0;

  private spawn(): Worker {
    this.compiler ??= new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    return this.compiler;
  }

  private ask(source: string | undefined, onProgress?: (p: number) => void): Promise<CompileResult | 'ready'> {
    const worker = this.spawn();
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => fail(new Error('컴파일러가 답하지 않아요')), COMPILE_MS);
      const onMessage = (e: MessageEvent<CompileResponse>) => {
        const m = e.data;
        if (m.id !== id) return;
        if ('progress' in m) return onProgress?.(m.progress);
        cleanup();
        if ('result' in m) resolve(m.result);
        else if ('ready' in m) resolve('ready');
        else reject(new Error(m.error));
      };
      const onError = (e: ErrorEvent) => fail(new Error(e.message || '컴파일러를 불러오지 못했어요'));
      const fail = (err: Error) => {
        cleanup();
        worker.terminate();
        if (this.compiler === worker) this.compiler = null;
        reject(err);
      };
      const cleanup = () => {
        clearTimeout(timer);
        worker.removeEventListener('message', onMessage);
        worker.removeEventListener('error', onError);
      };
      worker.addEventListener('message', onMessage);
      worker.addEventListener('error', onError);
      worker.postMessage({ id, base: import.meta.env.BASE_URL, source } satisfies CompileRequest);
    });
  }

  /** 컴파일러를 미리 받아 둔다(2부 단원에 들어올 때) */
  warmUp(onProgress?: (p: number) => void): Promise<void> {
    return this.ask(undefined, onProgress).then(
      () => undefined,
      () => undefined,
    );
  }

  async run(source: string, { stdin = '', onPhase, runMs = 5000, maxOutput = 64 * 1024 }: CxxRunOptions = {}): Promise<CxxOutcome> {
    let compiled: CompileResult | 'ready';
    try {
      let loading = true;
      onPhase?.('load', 0);
      compiled = await this.ask(source, (p) => {
        if (p >= 1 && loading) {
          loading = false;
          onPhase?.('compile');
        } else if (loading) onPhase?.('load', p);
      });
      if (loading) onPhase?.('compile');
    } catch (err) {
      return { kind: 'failed', message: err instanceof Error ? err.message : String(err) };
    }
    if (compiled === 'ready') return { kind: 'failed', message: '컴파일 결과가 없어요' };
    if (!compiled.ok) return { kind: 'compile-error', log: compiled.log, diagnostics: parseDiagnostics(compiled.log) };
    onPhase?.('run');
    const log = compiled.log;
    const runner = new Worker(new URL('./runWorker.ts', import.meta.url), { type: 'module' });
    return new Promise<CxxOutcome>((resolve) => {
      const done = (o: CxxOutcome) => {
        clearTimeout(timer);
        runner.terminate();
        resolve(o);
      };
      const timer = setTimeout(() => done({ kind: 'ran', stdout: '', stderr: '', exitCode: null, stopped: 'timeout', log, ms: runMs }), runMs);
      runner.onmessage = (e: MessageEvent<RunResponse>) => {
        const m = e.data;
        if ('error' in m) done({ kind: 'failed', message: m.error });
        else done({ kind: 'ran', ...m.result, log });
      };
      runner.onerror = (e) => done({ kind: 'failed', message: e.message || '프로그램을 돌리지 못했어요' });
      const wasm = compiled.wasm;
      runner.postMessage({ wasm, stdin, maxOutput } satisfies RunRequest, [wasm.buffer]);
    });
  }
}

export const cxxRunner = new CxxRunner();
