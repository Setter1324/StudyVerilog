// 골든 C++ 프로그램을 wasm(브라우저와 같은 경로)으로 돌려 출력과 종료 코드를 적고,
// 네이티브 g++가 있으면 그 결과와 견준다. (최종계획서 17.5)
// 사용: node engine/cxx/golden.mjs [골든 폴더]   (CI는 ubuntu의 g++로 비교한다)
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileAndRun } from './clang-node.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.resolve(process.argv[2] ?? path.join(here, 'golden'));
let gxx = null;
try {
  execFileSync('g++', ['--version'], { stdio: 'ignore' });
  gxx = 'g++';
} catch {
  console.log('g++가 없어 네이티브 비교는 건너뛴다(wasm 결과만 본다)');
}
const tmp = mkdtempSync(path.join(tmpdir(), 'cxx-golden-'));
let bad = 0;
for (const f of readdirSync(dir).filter((x) => x.endsWith('.cpp')).sort()) {
  const src = readFileSync(path.join(dir, f), 'utf8');
  const inFile = path.join(dir, f.replace(/\.cpp$/, '.in'));
  const stdin = existsSync(inFile) ? readFileSync(inFile, 'utf8') : '';
  const t = performance.now();
  const w = await compileAndRun(src, stdin);
  const ms = Math.round(performance.now() - t);
  if (!w.ok) {
    console.log(`✗ ${f}: wasm 컴파일 실패\n${w.log}`);
    bad++;
    continue;
  }
  let line = `${f}: wasm ${ms}ms, 종료 ${w.exitCode}${w.stopped ? `, 멈춤 ${w.stopped}` : ''}`;
  if (gxx) {
    const exe = path.join(tmp, f.replace(/\.cpp$/, ''));
    execFileSync(gxx, ['-std=c++17', '-O1', '-o', exe, path.join(dir, f)]);
    let stdout;
    let code = 0;
    try {
      stdout = execFileSync(exe, { input: stdin, encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] });
    } catch (e) {
      stdout = e.stdout ?? '';
      code = e.status ?? -1;
    }
    const same = stdout === w.stdout && code === w.exitCode;
    if (!same) {
      bad++;
      console.log(`✗ ${line}\n--- g++ (종료 ${code})\n${stdout}--- wasm\n${w.stdout}`);
      continue;
    }
    line += ', g++와 같다';
  }
  console.log(`✓ ${line}`);
}
process.exit(bad ? 1 : 0);
