// Node에서 C++ 한 파일을 컴파일하고 돌린다. 골든 비교(golden.mjs)와 2부 단원 검증(units.mjs)이 쓴다.
// 브라우저와 같은 컴파일 옵션(src/cxx/compile.ts)과 같은 WASI(src/cxx/wasi.ts)를 쓴다.
import { Worker } from 'node:worker_threads';
import { runClang } from '@yowasp/clang';
import { compileCxx } from '../../src/cxx/compile.ts';

/** 실행 시간 상한. 브라우저(5초)보다 넉넉하게 둔다. 넘으면 끝나지 않는 프로그램으로 본다 */
const RUN_MS = 10_000;

/** 워커 스레드에서 돌리고, 시간 안에 끝나지 않으면 스레드를 끝낸다 */
function runInThread(wasm, stdin) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./run-thread.mjs', import.meta.url), { workerData: { wasm, stdin } });
    const timer = setTimeout(() => {
      void worker.terminate();
      resolve({ stdout: '', stderr: '', exitCode: null, stopped: 'timeout' });
    }, RUN_MS);
    worker.once('message', (r) => {
      clearTimeout(timer);
      void worker.terminate();
      resolve(r);
    });
    worker.once('error', (e) => {
      clearTimeout(timer);
      reject(e);
    });
  });
}

let loaded = false;
/** 컴파일러를 한 번 불러 둔다(진행 표시 없이) */
async function load() {
  if (!loaded) await runClang(null, {}, { fetchProgress: () => {} });
  loaded = true;
}

/** @returns {Promise<{ ok: false, log: string } | { ok: true, log: string, stdout: string, stderr: string, exitCode: number | null, stopped?: string, trap?: string }>} */
export async function compileAndRun(source, stdin = '') {
  await load();
  const c = await compileCxx(runClang, source);
  if (!c.ok) return c;
  const r = await runInThread(c.wasm, stdin);
  return { ok: true, log: c.log, ...r };
}
