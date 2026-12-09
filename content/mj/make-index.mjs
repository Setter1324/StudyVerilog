// content/mj/index.json의 lectures를 강의 파일(content/mj/lectures/*.json)에서 다시 만든다. (최종계획서 19장)
// 강의 파일을 고친 뒤에 돌린다: node content/mj/make-index.mjs
// subject, draft, themes는 손으로 적은 것을 그대로 둔다. tests/mj-content.test.ts가 목록과 강의 파일이 같은지 본다.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { metaOf } from '../../src/mj/check.ts';

const here = dirname(fileURLToPath(import.meta.url));
const dir = join(here, 'lectures');
const lectures = readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')))
  .sort((a, b) => a.no - b.no);

const file = join(here, 'index.json');
const index = JSON.parse(readFileSync(file, 'utf8'));
index.lectures = lectures.map(metaOf);
writeFileSync(file, `${JSON.stringify(index, null, 2)}\n`);
console.log(`index.json: 강의 ${lectures.length}개, 문제 ${lectures.reduce((n, l) => n + l.parts.reduce((m, p) => m + p.quiz.length, 0), 0)}개, 낱말 ${lectures.reduce((n, l) => n + l.terms.length, 0)}개`);
