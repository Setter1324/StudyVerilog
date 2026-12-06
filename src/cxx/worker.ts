// 컴파일 워커: Clang/LLD(wasm, @yowasp/clang)를 한 번 불러 두고 C++ 소스를 wasm 프로그램으로 만든다. (최종계획서 17.5)
// 컴파일러 파일은 사이트의 cxx/ 폴더에 있다(engine/cxx/prepare.mjs). 큰 파일 둘은 .gz로만 있어서 받으면서 푼다.
// 만든 프로그램은 여기서 돌리지 않는다. 끝나지 않는 프로그램을 멈추려면 워커를 끝내야 하는데,
// 이 워커를 끝내면 컴파일러를 다시 받아야 하기 때문이다(실행은 runWorker.ts).
import { compileCxx, type CompileResult, type RunClang } from './compile';

declare const self: DedicatedWorkerGlobalScope;

export interface CompileRequest {
  id: number;
  base: string;
  /** 없으면 컴파일러만 불러 둔다 */
  source?: string;
}

export type CompileResponse =
  | { id: number; progress: number }
  | { id: number; result: CompileResult }
  | { id: number; ready: true }
  | { id: number; error: string };

const GZIPPED = /\/cxx\/(llvm\.core\.wasm|llvm-resources\.tar)$/;
const realFetch = self.fetch.bind(self);

/**
 * gzip이면 푼다. 서버에 따라 .gz 파일에 Content-Encoding: gzip을 붙여 브라우저가 이미 풀어 주기도 하고(Vite 개발 서버),
 * 그대로 주기도 한다. 그래서 헤더를 믿지 않고 첫 두 바이트(1f 8b)를 본다.
 */
async function gunzipIfNeeded(body: ReadableStream<Uint8Array>): Promise<ReadableStream<Uint8Array>> {
  const reader = body.getReader();
  const first = await reader.read();
  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      if (first.done) c.close();
      else c.enqueue(first.value);
    },
    async pull(c) {
      const r = await reader.read();
      if (r.done) c.close();
      else c.enqueue(r.value);
    },
    cancel: (reason) => reader.cancel(reason),
  });
  const gz = !first.done && first.value[0] === 0x1f && first.value[1] === 0x8b;
  return gz ? stream.pipeThrough(new DecompressionStream('gzip') as unknown as TransformStream<Uint8Array, Uint8Array>) : stream;
}
// 컴파일러 번들은 불러올 때의 fetch를 잡아 둔다. 그래서 번들을 불러오기 전에 바꿔 둔다
self.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = new URL(input instanceof Request ? input.url : String(input), self.location.href);
  if (!GZIPPED.test(url.pathname)) return realFetch(input, init);
  const res = await realFetch(`${url.href}.gz`, init);
  if (!res.ok || !res.body) return res;
  const type = url.pathname.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream';
  return new Response(await gunzipIfNeeded(res.body), { headers: { 'content-type': type } });
};

let clang: Promise<RunClang> | null = null;
let onProgress: ((p: number) => void) | null = null;

function load(base: string): Promise<RunClang> {
  clang ??= (async () => {
    const url = new URL(`${base}cxx/bundle.js`, self.location.href).href;
    const { runClang } = (await import(/* @vite-ignore */ url)) as { runClang: RunClang };
    await runClang(null, {}, { fetchProgress: ({ doneLength, totalLength }) => onProgress?.(totalLength ? doneLength / totalLength : 0) });
    return runClang;
  })();
  clang.catch(() => {
    clang = null; // 받지 못했으면 다음 요청에서 다시 받는다
  });
  return clang;
}

// 요청은 하나씩 처리한다(컴파일러 인스턴스 하나를 같이 쓴다)
let queue: Promise<unknown> = Promise.resolve();
self.onmessage = (e: MessageEvent<CompileRequest>) => {
  const { id, base, source } = e.data;
  const post = (m: CompileResponse, transfer: Transferable[] = []) => self.postMessage(m, transfer);
  queue = queue.then(async () => {
    try {
      onProgress = (p) => post({ id, progress: p });
      const runClang = await load(base);
      onProgress = null;
      if (source === undefined) return post({ id, ready: true });
      const result = await compileCxx(runClang, source);
      post({ id, result }, result.ok ? [result.wasm.buffer] : []);
    } catch (err) {
      post({ id, error: err instanceof Error ? err.message : String(err) });
    }
  });
};
