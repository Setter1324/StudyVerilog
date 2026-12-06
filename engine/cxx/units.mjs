// 2부 단원 검증: 정답 예시를 채운 코드는 expect를 내고, 빈칸을 비운 코드는 통과하지 못한다. (최종계획서 17.5)
// g++가 있으면(CI) 정답 예시를 네이티브로도 돌려 같은 출력인지 본다.
// 사용: node engine/cxx/units.mjs [content/ds/code] [id 앞부분, 예: d09]
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { compareOutput, fillCode } from '../../src/cxx/grade.ts';
import { compileAndRun } from './clang-node.mjs';

const dir = path.resolve(process.argv[2] ?? 'content/ds/code');
let files = [];
try {
  files = readdirSync(dir).filter((f) => f.endsWith('.json') && f.startsWith(process.argv[3] ?? '')).sort();
} catch {
  // 2부 단원이 아직 없다
}
let gxx = false;
try {
  execFileSync('g++', ['--version'], { stdio: 'ignore' });
  gxx = true;
} catch {
  // 로컬(Windows)에는 없을 수 있다
}
const tmp = mkdtempSync(path.join(tmpdir(), 'cxx-units-'));
let bad = 0;
for (const f of files) {
  const u = JSON.parse(readFileSync(path.join(dir, f), 'utf8'));
  const errs = [];
  const good = await compileAndRun(fillCode(u.code, u.solution), u.stdin ?? '');
  if (!good.ok) errs.push(`정답 예시가 컴파일되지 않는다\n${good.log}`);
  else if (!compareOutput(u.expect, good.stdout).same) errs.push(`정답 예시의 출력이 expect와 다르다\n${good.stdout}`);
  const empty = await compileAndRun(fillCode(u.code, {}), u.stdin ?? '');
  if (empty.ok && empty.exitCode === 0 && !empty.stopped && compareOutput(u.expect, empty.stdout).same) errs.push('빈칸을 비워도 통과한다');
  if (gxx && good.ok) {
    const src = path.join(tmp, `${u.id}.cpp`);
    writeFileSync(src, fillCode(u.code, u.solution));
    execFileSync('g++', ['-std=c++17', '-O1', '-fno-exceptions', '-o', `${src}.exe`, src]);
    const native = execFileSync(`${src}.exe`, { input: u.stdin ?? '', encoding: 'utf8' });
    if (!compareOutput(u.expect, native).same) errs.push(`g++로 돌린 출력이 다르다\n${native}`);
  }
  console.log(`${errs.length ? '✗' : '✓'} ${u.id} ${u.title}${gxx ? ' (g++와 같다)' : ''}`);
  for (const e of errs) console.log(`    ${e}`);
  bad += errs.length;
}
console.log(`2부 단원 ${files.length}개${bad ? `, 문제 ${bad}개` : ''}`);
process.exit(bad ? 1 : 0);
