// 데이터 구조 콘텐츠 검사. 틀린 곳을 글로 돌려준다(빈 목록이면 통과). tests/ds-content.test.ts가 쓴다.
// Node가 바로 불러올 수 있게 import에 .ts를 붙이고 런타임 TS 문법을 쓰지 않는다.
import type { DsLecture, DsScene, DsUnit } from './types.ts';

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
  const marks = [...(s.nodes ?? []), ...(s.edges ?? []), ...(s.strips ?? []).flatMap((t) => t.cells)].map((x) => x.mark);
  for (const m of marks) if (m !== undefined && !MARKS.includes(m)) out.push(`${where}: 모르는 표시 "${m}"`);
}

export function checkUnit(u: DsUnit): string[] {
  const out: string[] = [];
  if (!/^d\d\d-\d\d$/.test(u.id)) out.push(`id "${u.id}"`);
  if (blank(u.title)) out.push('title이 비었다');
  if (!u.concept?.length || u.concept.some(blank)) out.push('concept에 빈 문단이 있거나 문단이 없다');

  if (u.viz) {
    if (blank(u.viz.title)) out.push('viz.title이 비었다');
    if (u.viz.frames.length < 2) out.push('viz.frames는 둘 이상이어야 한다');
    u.viz.frames.forEach((f, i) => {
      if (blank(f.say)) out.push(`frame ${i}: say가 비었다`);
      if (f.mem && !(f.mem.struct >= 0 && f.mem.extra >= 0)) out.push(`frame ${i}: mem`);
      checkScene(f, `frame ${i}`, out);
    });
  }

  if (!u.quiz?.length) out.push('quiz가 없다');
  (u.quiz ?? []).forEach((q, i) => {
    const where = `quiz ${i}`;
    if (blank(q.prompt) || blank(q.why)) out.push(`${where}: prompt나 why가 비었다`);
    if (q.show) checkScene(q.show, `${where} show`, out);
    if (q.kind === 'choice') {
      if (q.choices.length < 2 || new Set(q.choices).size !== q.choices.length) out.push(`${where}: choices`);
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.choices.length) out.push(`${where}: answer가 choices 밖이다`);
    } else if (q.kind === 'number') {
      if (!Number.isFinite(q.answer)) out.push(`${where}: answer`);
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
