// 실행 워커: 컴파일한 프로그램 하나를 돌린다. 끝나지 않으면 화면 쪽(runner.ts)이 이 워커를 끝낸다.
import { runWasi, type WasiResult } from './wasi';

declare const self: DedicatedWorkerGlobalScope;

export interface RunRequest {
  wasm: Uint8Array;
  stdin: string;
  maxOutput: number;
}

export type RunResponse = { result: WasiResult & { ms: number } } | { error: string };

self.onmessage = (e: MessageEvent<RunRequest>) => {
  const { wasm, stdin, maxOutput } = e.data;
  try {
    const t = performance.now();
    const r = runWasi(new WebAssembly.Module(wasm as Uint8Array<ArrayBuffer>), { stdin, maxOutput });
    self.postMessage({ result: { ...r, ms: Math.round(performance.now() - t) } } satisfies RunResponse);
  } catch (err) {
    self.postMessage({ error: err instanceof Error ? err.message : String(err) } satisfies RunResponse);
  }
};
