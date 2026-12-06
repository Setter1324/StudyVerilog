// C++ 한 파일을 Clang(wasm)으로 wasm32-wasi 프로그램으로 만든다. 브라우저 컴파일 워커와 Node 검증 스크립트가 같이 쓴다.
// Node가 바로 불러오므로 import에 .ts를 붙이고 런타임 TS 문법(enum 등)을 쓰지 않는다. (최종계획서 17.5)

/** @yowasp/clang의 runClang. 실패하면 code가 있는 Exit를 던진다 */
export type RunClang = (
  args: string[] | null,
  files?: Record<string, string | Uint8Array>,
  options?: { stdout?: ((b: Uint8Array | null) => void) | null; stderr?: ((b: Uint8Array | null) => void) | null; fetchProgress?: (e: { totalLength: number; doneLength: number }) => void },
) => Promise<Record<string, unknown> | undefined>;

export const SOURCE = 'main.cpp';

/**
 * 컴파일 옵션.
 * - 예외는 쓰지 않는다: 들어 있는 libc++가 예외 없이 빌드되어 throw가 있으면 링크가 실패한다.
 * - --stack-first: 스택을 메모리 맨 앞에 둬서, 재귀가 끝나지 않으면 다른 데이터를 덮지 않고 바로 멈춘다(trap).
 * - 스택 1MB, 메모리 64MB까지.
 */
export const CXX_FLAGS = ['-std=c++17', '-O1', '-fno-exceptions', '-Wl,--stack-first', '-Wl,-z,stack-size=1048576', '-Wl,--max-memory=67108864'];

export interface Diagnostic {
  line: number;
  col: number;
  severity: 'error' | 'warning';
  message: string;
}

export type CompileResult = { ok: true; wasm: Uint8Array; log: string } | { ok: false; log: string };

export async function compileCxx(runClang: RunClang, source: string): Promise<CompileResult> {
  let log = '';
  const dec = new TextDecoder();
  const collect = (b: Uint8Array | null) => {
    if (b) log += dec.decode(b, { stream: true });
  };
  let tree: Record<string, unknown> | undefined;
  try {
    tree = await runClang(['clang++', ...CXX_FLAGS, SOURCE, '-o', 'main.wasm'], { [SOURCE]: source }, { stdout: collect, stderr: collect });
  } catch (e) {
    if (e && typeof e === 'object' && 'code' in e) return { ok: false, log: cleanLog(log) };
    throw e;
  }
  const wasm = tree?.['main.wasm'];
  if (!(wasm instanceof Uint8Array)) return { ok: false, log: cleanLog(log) || '컴파일 결과가 없어요' };
  return { ok: true, wasm, log: cleanLog(log) };
}

/** 링커가 쓰는 임시 파일 이름(/tmp/main-62bf3f.o)을 main.o로 줄인다 */
export function cleanLog(log: string): string {
  return log.replace(/\/tmp\/[\w.-]+?-[0-9a-f]{6}\.o/g, 'main.o').trimEnd();
}

/** clang의 "main.cpp:12:5: error: ..." 줄을 읽는다 */
export function parseDiagnostics(log: string): Diagnostic[] {
  const out: Diagnostic[] = [];
  for (const m of log.matchAll(/^main\.cpp:(\d+):(\d+): (error|warning): (.*)$/gm)) {
    out.push({ line: Number(m[1]), col: Number(m[2]), severity: m[3] as Diagnostic['severity'], message: m[4]! });
  }
  return out;
}
