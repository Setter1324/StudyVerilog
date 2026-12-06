// 컴파일한 C++ 프로그램(wasm32-wasi)을 돌리는 작은 WASI. 브라우저 실행 워커와 Node 검증 스크립트가 같이 쓴다.
// Node가 바로 불러오므로 import에 .ts를 붙이고 런타임 TS 문법(enum 등)을 쓰지 않는다.
// 표준 입력은 문자열 하나, 표준 출력·오류는 문자열로 모은다. 파일 시스템은 없다.

export interface WasiResult {
  stdout: string;
  stderr: string;
  /** 정상 종료면 종료 코드. 멈췄으면 null */
  exitCode: number | null;
  /** output: 출력이 상한을 넘었다. trap: 실행 중 오류(abort, 스택 넘침, 0으로 나누기 등) */
  stopped?: 'output' | 'trap';
  /** trap의 원문(WebAssembly RuntimeError의 메시지) */
  trap?: string;
}

export interface WasiOptions {
  stdin?: string;
  /** 표준 출력과 오류를 합친 글자 상한(바이트). 넘으면 멈춘다 */
  maxOutput?: number;
}

const ESUCCESS = 0;
const EBADF = 8;
const ENOSYS = 52;
const ESPIPE = 70;

class Exit {
  code: number;
  constructor(code: number) {
    this.code = code;
  }
}
class OutputLimit {}

/** module을 인스턴스로 만들어 _start를 부르고 결과를 돌려준다 */
export function runWasi(module: WebAssembly.Module, { stdin = '', maxOutput = 256 * 1024 }: WasiOptions = {}): WasiResult {
  // 메모리는 인스턴스를 만든 뒤에 생긴다. 아래 함수들은 그 뒤에만 불린다
  const mem: { memory?: WebAssembly.Memory } = {};
  const view = () => new DataView(mem.memory!.buffer);
  const bytes = () => new Uint8Array(mem.memory!.buffer);
  const input = new TextEncoder().encode(stdin);
  let inputAt = 0;
  const out: Uint8Array[] = [];
  const err: Uint8Array[] = [];
  let written = 0;

  const impl: Record<string, (...a: number[]) => number> = {
    fd_write(fd, iovs, n, nwritten) {
      if (fd !== 1 && fd !== 2) return EBADF;
      const dv = view();
      let total = 0;
      for (let k = 0; k < n; k++) {
        const ptr = dv.getUint32(iovs + 8 * k, true);
        const len = dv.getUint32(iovs + 8 * k + 4, true);
        (fd === 1 ? out : err).push(bytes().slice(ptr, ptr + len));
        total += len;
      }
      written += total;
      if (written > maxOutput) throw new OutputLimit();
      dv.setUint32(nwritten, total, true);
      return ESUCCESS;
    },
    fd_read(fd, iovs, n, nread) {
      if (fd !== 0) return EBADF;
      const dv = view();
      let total = 0;
      for (let k = 0; k < n && inputAt < input.length; k++) {
        const ptr = dv.getUint32(iovs + 8 * k, true);
        const len = dv.getUint32(iovs + 8 * k + 4, true);
        const chunk = input.subarray(inputAt, inputAt + len);
        bytes().set(chunk, ptr);
        inputAt += chunk.length;
        total += chunk.length;
      }
      dv.setUint32(nread, total, true);
      return ESUCCESS;
    },
    fd_fdstat_get(fd, buf) {
      if (fd > 2) return EBADF;
      const dv = view();
      dv.setUint8(buf, 2); // 문자 장치: stdout은 줄 단위로 내보낸다
      dv.setUint16(buf + 2, 0, true);
      dv.setBigUint64(buf + 8, 0xffffffffn, true);
      dv.setBigUint64(buf + 16, 0xffffffffn, true);
      return ESUCCESS;
    },
    fd_close: () => ESUCCESS,
    fd_seek: () => ESPIPE,
    fd_prestat_get: () => EBADF, // 미리 연 폴더가 없다
    fd_prestat_dir_name: () => EBADF,
    environ_sizes_get(count, size) {
      view().setUint32(count, 0, true);
      view().setUint32(size, 0, true);
      return ESUCCESS;
    },
    environ_get: () => ESUCCESS,
    args_sizes_get(count, size) {
      view().setUint32(count, 1, true);
      view().setUint32(size, 5, true);
      return ESUCCESS;
    },
    args_get(argv, buf) {
      view().setUint32(argv, buf, true);
      bytes().set(new TextEncoder().encode('main\0'), buf);
      return ESUCCESS;
    },
    clock_time_get(_id, _precision, at) {
      view().setBigUint64(at, BigInt(Math.round(performance.now() * 1e6)), true);
      return ESUCCESS;
    },
    random_get(buf, len) {
      // 같은 프로그램은 늘 같은 결과를 내도록 정해진 값을 준다(채점이 결과로 하기 때문)
      for (let i = 0; i < len; i++) bytes()[buf + i] = (i * 73 + 41) & 0xff;
      return ESUCCESS;
    },
    sched_yield: () => ESUCCESS,
    proc_exit(code) {
      throw new Exit(code);
    },
  };

  const wasi: Record<string, (...a: number[]) => number> = {};
  for (const imp of WebAssembly.Module.imports(module)) {
    if (imp.module === 'wasi_snapshot_preview1' && imp.kind === 'function') wasi[imp.name] = impl[imp.name] ?? (() => ENOSYS);
  }
  const instance = new WebAssembly.Instance(module, { wasi_snapshot_preview1: wasi });
  mem.memory = instance.exports.memory as WebAssembly.Memory;

  const text = (parts: Uint8Array[]) => new TextDecoder().decode(concat(parts));
  const result = (exitCode: number | null, extra: Partial<WasiResult> = {}): WasiResult => ({ stdout: text(out), stderr: text(err), exitCode, ...extra });
  try {
    (instance.exports._start as () => void)();
    return result(0);
  } catch (e) {
    if (e instanceof Exit) return result(e.code);
    if (e instanceof OutputLimit) return result(null, { stopped: 'output' });
    if (e instanceof WebAssembly.RuntimeError) return result(null, { stopped: 'trap', trap: e.message });
    // 재귀가 깊으면 wasm 스택보다 브라우저(엔진)의 호출 스택이 먼저 넘칠 수 있다
    if (e instanceof RangeError) return result(null, { stopped: 'trap', trap: 'call stack exhausted' });
    throw e;
  }
}

function concat(parts: Uint8Array[]): Uint8Array {
  const all = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let at = 0;
  for (const p of parts) {
    all.set(p, at);
    at += p.length;
  }
  return all;
}
