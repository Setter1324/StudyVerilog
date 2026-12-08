// 데이터 구조 콘텐츠 검사. 틀린 곳을 글로 돌려준다(빈 목록이면 통과). tests/ds-content.test.ts가 쓴다.
// Node가 바로 불러올 수 있게 import에 .ts를 붙이고 런타임 TS 문법을 쓰지 않는다.
import type { DsCodeUnit, DsLecture, DsQuiz, DsScene, DsUnit, DsViz } from './types.ts';

const MARKS = ['now', 'done', 'new', 'gone', 'warn', 'dim'];
const isAt = (at: unknown) => Array.isArray(at) && at.length === 2 && at.every((n) => Number.isFinite(n));
const blank = (s: unknown) => typeof s !== 'string' || s.trim() === '';

/** 그림에서 가리킬 수 있는 이름: 노드 id, 띠 id, '띠id:칸번호' */
function sceneIds(s: DsScene): string[] {
  return [
    ...(s.nodes ?? []).map((n) => n.id),
    ...(s.strips ?? []).flatMap((t) => [t.id, ...t.cells.map((_, i) => `${t.id}:${i}`)]),
  ];
}

/**
 * 화면에 그려지는 상자(격자 칸 단위). 노드는 칸보다 조금 작고(가로 6/52, 세로 16/48을 덜어 낸다),
 * 가로 띠의 칸은 세로로 34/48만 쓴다. src/ds/layout.ts의 크기와 같게 둔다.
 */
function boxes(s: DsScene) {
  const out: { name: string; x0: number; y0: number; x1: number; y1: number }[] = [];
  for (const n of s.nodes ?? []) {
    if (!isAt(n.at)) continue;
    const w = n.w ?? 1;
    out.push({ name: `노드 ${n.id}`, x0: n.at[0] + 3 / 52, y0: n.at[1] + 8 / 48, x1: n.at[0] + w - 3 / 52, y1: n.at[1] + 1 - 8 / 48 });
  }
  for (const t of s.strips ?? []) {
    if (!isAt(t.at)) continue;
    const h = t.vertical ? 1 : 34 / 48;
    t.cells.forEach((_, i) => {
      const x = t.at[0] + (t.vertical ? 0 : i);
      const y = t.at[1] + (t.vertical ? i : 0) + (1 - h) / 2;
      out.push({ name: `칸 ${t.id}:${i}`, x0: x, y0: y, x1: x + 1, y1: y + h });
    });
  }
  return out;
}

/** 상자끼리 겹치는 곳. 맞닿는 것(띠의 이웃 칸)은 겹침이 아니다 */
function overlaps(s: DsScene): string[] {
  const b = boxes(s);
  const out: string[] = [];
  const e = 1e-6;
  for (let i = 0; i < b.length; i++)
    for (let j = i + 1; j < b.length; j++) {
      const p = b[i]!;
      const q = b[j]!;
      if (p.x0 < q.x1 - e && q.x0 < p.x1 - e && p.y0 < q.y1 - e && q.y0 < p.y1 - e) out.push(`${p.name}와 ${q.name}가 겹친다`);
    }
  return out;
}

function checkScene(s: DsScene, where: string, out: string[]) {
  const ids = sceneIds(s);
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) out.push(`${where}: id "${id}"가 두 번 나온다`);
    seen.add(id);
  }
  const spots = new Set<string>();
  for (const n of s.nodes ?? []) {
    if (blank(n.id) || n.id.includes(':')) out.push(`${where}: 노드 id "${n.id}"`);
    if (!isAt(n.at)) out.push(`${where}: 노드 ${n.id}의 at`);
    if (blank(n.text)) out.push(`${where}: 노드 ${n.id}의 text가 비었다`);
    const spot = String(n.at);
    if (spots.has(spot)) out.push(`${where}: 자리 [${spot}]에 노드가 겹친다`);
    spots.add(spot);
  }
  for (const t of s.strips ?? []) {
    if (blank(t.id) || t.id.includes(':')) out.push(`${where}: 띠 id "${t.id}"`);
    if (!isAt(t.at)) out.push(`${where}: 띠 ${t.id}의 at`);
    if (t.cells.length === 0) out.push(`${where}: 띠 ${t.id}에 칸이 없다`);
  }
  for (const e of s.edges ?? []) {
    if (!seen.has(e.from) || !seen.has(e.to)) out.push(`${where}: 간선 ${e.from} → ${e.to}의 끝이 그림에 없다`);
  }
  for (const t of s.tags ?? []) {
    if (blank(t.text) || !seen.has(t.to)) out.push(`${where}: 이름표 ${t.text} → ${t.to}`);
  }
  for (const o of overlaps(s)) out.push(`${where}: ${o}`);
  const marks = [...(s.nodes ?? []), ...(s.edges ?? []), ...(s.strips ?? []).flatMap((t) => t.cells)].map((x) => x.mark);
  for (const m of marks) if (m !== undefined && !MARKS.includes(m)) out.push(`${where}: 모르는 표시 "${m}"`);
}

function checkViz(viz: DsViz, out: string[]) {
  if (blank(viz.title)) out.push('viz.title이 비었다');
  if (viz.frames.length < 2) out.push('viz.frames는 둘 이상이어야 한다');
  viz.frames.forEach((f, i) => {
    if (blank(f.say)) out.push(`frame ${i}: say가 비었다`);
    if (f.mem && !(f.mem.struct >= 0 && f.mem.extra >= 0)) out.push(`frame ${i}: mem`);
    checkScene(f, `frame ${i}`, out);
  });
}

/** 2부 단원. 정답 예시가 expect를 내는지는 엔진이 필요해서 engine/cxx/units.mjs가 본다 */
export function checkCodeUnit(u: DsCodeUnit): string[] {
  const out: string[] = [];
  if (!/^d\d\d-c\d+$/.test(u.id)) out.push(`id "${u.id}"`);
  if (blank(u.title)) out.push('title이 비었다');
  if (!u.recap?.length || u.recap.some(blank)) out.push('recap에 빈 문단이 있거나 문단이 없다');
  if (blank(u.code)) out.push('code가 비었다');
  const used: string[] = [];
  for (const line of (u.code ?? '').split('\n')) {
    for (const m of line.matchAll(/\{\{(\w+)\}\}/g)) {
      if (used.includes(m[1]!)) out.push(`빈칸 ${m[1]}가 두 번 나온다`);
      used.push(m[1]!);
    }
  }
  if (used.length === 0) out.push('빈칸이 없다');
  const declared = Object.keys(u.blanks ?? {});
  for (const id of used) if (!declared.includes(id)) out.push(`빈칸 ${id}가 blanks에 없다`);
  for (const id of declared) {
    if (!used.includes(id)) out.push(`blanks의 ${id}가 코드에 없다`);
    if (blank(u.blanks[id]!.label)) out.push(`빈칸 ${id}의 label이 비었다`);
  }
  const sol = Object.keys(u.solution ?? {});
  if (sol.sort().join() !== [...used].sort().join()) out.push('solution의 빈칸이 코드의 빈칸과 다르다');
  for (const id of sol) if (blank(u.solution[id])) out.push(`solution의 ${id}가 비었다`);
  if (typeof u.expect !== 'string' || u.expect.trim() === '') out.push('expect가 비었다');
  if (!u.hints?.length || u.hints.some(blank)) out.push('hints');
  if (blank(u.explain)) out.push('explain이 비었다');
  if (u.see?.some((id) => !/^d\d\d-\d\d$/.test(id))) out.push('see에 1부 단원 id가 아닌 것이 있다');
  if (u.viz) checkViz(u.viz, out);
  return out;
}

export function checkUnit(u: DsUnit): string[] {
  const out: string[] = [];
  if (!/^d\d\d-\d\d$/.test(u.id)) out.push(`id "${u.id}"`);
  if (blank(u.title)) out.push('title이 비었다');
  if (!u.concept?.length || u.concept.some(blank)) out.push('concept에 빈 문단이 있거나 문단이 없다');

  if (u.viz) checkViz(u.viz, out);

  if (!u.quiz?.length) out.push('quiz가 없다');
  out.push(...checkQuizzes(u.quiz ?? []));
  return out;
}

/** 퀴즈 목록의 형식. 데이터 구조 단원과 운동과 건강(content/health)이 함께 쓴다 */
export function checkQuizzes(quiz: DsQuiz[]): string[] {
  const out: string[] = [];
  quiz.forEach((q, i) => {
    const where = `quiz ${i}`;
    if (blank(q.prompt) || blank(q.why)) out.push(`${where}: prompt나 why가 비었다`);
    if (q.hint !== undefined && blank(q.hint)) out.push(`${where}: hint가 비었다`);
    if (q.show) checkScene(q.show, `${where} show`, out);
    if (q.kind === 'choice') {
      if (q.choices.length < 2 || new Set(q.choices).size !== q.choices.length) out.push(`${where}: choices`);
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.choices.length) out.push(`${where}: answer가 choices 밖이다`);
    } else if (q.kind === 'number') {
      if (!Number.isFinite(q.answer)) out.push(`${where}: answer`);
    } else if (q.kind === 'text') {
      if (!q.answer?.length || q.answer.some(blank)) out.push(`${where}: answer가 비었다`);
    } else if (q.kind === 'order') {
      if (q.answer.length < 2) out.push(`${where}: answer는 둘 이상이어야 한다`);
      if (new Set(q.answer).size !== q.answer.length) out.push(`${where}: answer에 같은 것이 두 번 나온다`);
      if (q.items) {
        if ([...q.items].sort().join('\n') !== [...q.answer].sort().join('\n')) out.push(`${where}: answer는 items를 늘어놓은 것이어야 한다`);
        // 화면은 items를 적힌 순서대로 보여 준다. 답과 같은 순서면 문제가 되지 않는다
        else if (q.items.join('\n') === q.answer.join('\n')) out.push(`${where}: items가 answer와 같은 순서다(섞어서 적는다)`);
      } else {
        const ids = q.show ? sceneIds(q.show) : [];
        if (q.answer.some((id) => !ids.includes(id))) out.push(`${where}: answer의 id가 show에 없다`);
      }
    } else {
      out.push(`${where}: 모르는 kind`);
    }
  });
  return out;
}

/** 2부 목록과 파일이 서로 맞는가 */
export function checkCodeIndex(lectures: DsLecture[], code: DsCodeUnit[], titles: Record<string, string> = {}): string[] {
  const out: string[] = [];
  const have = new Map(code.map((u) => [u.id, u.title]));
  const listed = new Set<string>();
  for (const l of lectures) {
    for (const id of l.code ?? []) {
      if (!id.startsWith(`${l.id}-c`)) out.push(`${l.id}: 2부 단원 ${id}는 이 강의 것이 아니다`);
      if (!have.has(id)) out.push(`${l.id}: 2부 단원 ${id}의 파일이 없다`);
      if (listed.has(id)) out.push(`2부 단원 ${id}가 목록에 두 번 있다`);
      listed.add(id);
    }
  }
  for (const [id, title] of have) {
    if (!listed.has(id)) out.push(`2부 단원 ${id}가 목록에 없다`);
    if (titles[id] !== title) out.push(`codeTitles의 ${id} 제목이 파일과 다르다`);
  }
  for (const id of Object.keys(titles)) if (!have.has(id)) out.push(`codeTitles에 없는 2부 단원 ${id}가 있다`);
  return out;
}

/** 목록과 단원 파일이 서로 맞는가. titles(단원 id → 제목)를 주면 파일의 제목과 같은지도 본다 */
export function checkIndex(lectures: DsLecture[], units: DsUnit[], titles?: Record<string, string>): string[] {
  const out: string[] = [];
  const have = new Map(units.map((u) => [u.id, u.title]));
  const listed = new Set<string>();
  for (const l of lectures) {
    if (l.id !== `d${String(l.no).padStart(2, '0')}`) out.push(`강의 id "${l.id}"와 no ${l.no}가 다르다`);
    if (blank(l.title) || blank(l.topics)) out.push(`${l.id}: title이나 topics가 비었다`);
    if (l.exam !== 'mid' && l.exam !== 'final') out.push(`${l.id}: exam`);
    for (const id of l.units) {
      if (!id.startsWith(`${l.id}-`)) out.push(`${l.id}: 단원 ${id}는 이 강의 것이 아니다`);
      if (!have.has(id)) out.push(`${l.id}: 단원 ${id}의 파일이 없다`);
      if (listed.has(id)) out.push(`단원 ${id}가 목록에 두 번 있다`);
      listed.add(id);
    }
  }
  for (const [id, title] of have) {
    if (!listed.has(id)) out.push(`단원 ${id}가 목록에 없다`);
    if (titles && titles[id] !== title) out.push(`unitTitles의 ${id} 제목이 파일과 다르다`);
  }
  for (const id of Object.keys(titles ?? {})) if (!have.has(id)) out.push(`unitTitles에 없는 단원 ${id}가 있다`);
  return out;
}
