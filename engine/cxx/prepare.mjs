// 데이터 구조 2부의 C++ 컴파일러(Clang/LLD를 wasm으로 빌드한 @yowasp/clang)를 사이트 폴더에 놓는다. (최종계획서 17.5)
// 사용: node engine/cxx/prepare.mjs <놓을 폴더, 보통 public/cxx>
// 버전은 package-lock.json이 고정한다. 큰 파일 둘(llvm.core.wasm 74MB, llvm-resources.tar 30MB)은 gzip으로 줄여
// .gz로만 둔다(받는 양 104MB → 27MB). 워커가 받아서 DecompressionStream으로 푼다(src/cxx/worker.ts).
import { createReadStream, createWriteStream } from 'node:fs';
import { copyFile, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { constants, createGzip } from 'node:zlib';

const dest = path.resolve(process.argv[2] ?? 'public/cxx');
// 패키지가 package.json을 exports에 두지 않아 진입 파일(gen/bundle.js)에서 두 단계 올라간다
const pkgDir = path.resolve(path.dirname(createRequire(import.meta.url).resolve('@yowasp/clang')), '..');
const { version } = JSON.parse(await readFile(path.join(pkgDir, 'package.json'), 'utf8'));
const gen = path.join(pkgDir, 'gen');
/** 이보다 큰 파일은 .gz로 둔다 */
const GZIP_OVER = 1 << 20;

const manifestPath = path.join(dest, 'manifest.json');
try {
  const old = JSON.parse(await readFile(manifestPath, 'utf8'));
  if (old.version === version) {
    console.log(`ok (cache) @yowasp/clang ${version} → ${dest}`);
    process.exit(0);
  }
} catch {
  // 처음이면 만든다
}

await rm(dest, { recursive: true, force: true });
await mkdir(dest, { recursive: true });
const files = {};
for (const name of await readdir(gen)) {
  const from = path.join(gen, name);
  const { size } = await stat(from);
  if (size > GZIP_OVER) {
    await pipeline(createReadStream(from), createGzip({ level: constants.Z_BEST_COMPRESSION }), createWriteStream(path.join(dest, `${name}.gz`)));
    const gz = (await stat(path.join(dest, `${name}.gz`))).size;
    files[name] = { size, gz };
    console.log(`gzip ${name} ${(size / 1e6).toFixed(1)}MB → ${(gz / 1e6).toFixed(1)}MB`);
  } else {
    await copyFile(from, path.join(dest, name));
    files[name] = { size };
  }
}
const download = Object.values(files).reduce((a, f) => a + (f.gz ?? f.size), 0);
await writeFile(manifestPath, JSON.stringify({ package: '@yowasp/clang', version, download, files }, null, 2) + '\n');
console.log(`@yowasp/clang ${version} → ${dest} (받는 양 ${(download / 1e6).toFixed(1)}MB)`);
