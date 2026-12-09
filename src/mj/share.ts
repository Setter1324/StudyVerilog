// 미디어일본어의 기록 옮기기: 진행도와 오답 노트를 짧은 글(코드)로 만들어 다른 기기(아이패드, 휴대폰)에 붙여 넣는다. (최종계획서 19.3)
// 서버가 없으므로 글 자체가 기록이다. JSON을 deflate로 줄이고 base64url로 적는다. 붙여 넣은 글은 믿지 않고 하나하나 확인한다.
// Node가 바로 불러올 수 있게 import에 .ts를 붙인다.
import type { QStat, QStats, Stars } from './progress.ts';

/** 옮기는 기록 */
export interface ShareData {
  q: QStats;
  stars: Stars;
  known: Record<string, true | undefined>;
  days: string[];
  bestCombo: number;
  matchBest: Record<string, number | undefined>;
  examBest: { ok: number; total: number } | null;
  xp: number;
}

/** 코드의 머리. 줄인 것(Z)과 줄이지 않은 것(J, 줄이는 기능이 없는 브라우저) */
const HEAD_Z = 'MJ1Z.';
const HEAD_J = 'MJ1J.';

const Q_KEY = /^m\d\d-\d+:\d+$/;
const PART_KEY = /^m\d\d-\d+$/;
const TERM_KEY = /^m\d\d:.{1,60}$/u;
const DAY = /^\d{4}-\d\d-\d\d$/;
const MATCH_KEY = /^(all|m\d\d)$/;

const count = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < 1e7;

// ── 작게 적기: 문제 기록은 파트마다 "순서.맞힌.틀린.최근(.단계.다음 날)" 묶음으로 ──

/** 문제 하나: [순서, 맞힌 수, 틀린 수, 최근이 맞았으면 1] 뒤에, 간격 복습이 있으면 [단계, 다음에 물을 날 YYYYMMDD] */
type Row = [number, number, number, number] | [number, number, number, number, number, number];

interface Packed {
  /** 판. 2부터 간격 복습(단계, 다음 날)을 적는다. 1도 읽는다 */
  v: 1 | 2;
  q: Record<string, Row[]>;
  s: Record<string, number>;
  k: string[];
  d: string[];
  c: number;
  m: Record<string, number>;
  e: [number, number] | null;
  x: number;
}

function pack(data: ShareData): Packed {
  const q: Packed['q'] = {};
  for (const [key, st] of Object.entries(data.q)) {
    if (!st || !Q_KEY.test(key)) continue;
    const [part, i] = key.split(':') as [string, string];
    const row: Row = [Number(i), st.ok, st.no, st.last === 'ok' ? 1 : 0];
    (q[part] ??= []).push(st.due !== undefined ? [...row, st.box ?? 0, Number(st.due.replace(/-/g, ''))] : row);
  }
  const s: Packed['s'] = {};
  for (const [k, v] of Object.entries(data.stars)) if (v) s[k] = v;
  const m: Packed['m'] = {};
  for (const [k, v] of Object.entries(data.matchBest)) if (v !== undefined) m[k] = Math.round(v);
  return {
    v: 2,
    q,
    s,
    k: Object.keys(data.known).filter((k) => data.known[k]),
    d: data.days,
    c: data.bestCombo,
    m,
    e: data.examBest ? [data.examBest.ok, data.examBest.total] : null,
    x: data.xp,
  };
}

/** 붙여 넣은 기록을 확인하며 푼다. 모양이 틀리면 Error */
function unpack(raw: unknown): ShareData {
  const bad = (what: string) => new Error(`기록의 모양이 맞지 않아요(${what}).`);
  if (!raw || typeof raw !== 'object') throw bad('전체');
  const p = raw as Partial<Packed>;
  if (p.v !== 1 && p.v !== 2) throw bad('판');
  const q: QStats = {};
  for (const [part, rows] of Object.entries(p.q ?? {})) {
    if (!PART_KEY.test(part) || !Array.isArray(rows)) throw bad('문제');
    for (const row of rows) {
      if (!Array.isArray(row) || !(row.length === 4 || (p.v === 2 && row.length === 6)) || !row.every((n, k) => (k === 5 ? Number.isInteger(n) : count(n)))) throw bad('문제');
      const [i, ok, no, last, box, due] = row as number[];
      if (ok! + no! === 0 || last! > 1) throw bad('문제');
      const st: QStat = { ok: ok!, no: no!, last: last === 1 ? 'ok' : 'no' };
      if (due !== undefined) {
        const day = String(due).replace(/^(\d{4})(\d\d)(\d\d)$/, '$1-$2-$3');
        if (!DAY.test(day) || box! > 4) throw bad('복습 날짜');
        st.box = box!;
        st.due = day;
      }
      q[`${part}:${i}`] = st;
    }
  }
  const stars: Stars = {};
  for (const [k, v] of Object.entries(p.s ?? {})) {
    if (!PART_KEY.test(k) || !count(v) || v < 1 || v > 3) throw bad('별');
    stars[k] = v;
  }
  const known: ShareData['known'] = {};
  if (!Array.isArray(p.k ?? [])) throw bad('낱말');
  for (const k of p.k ?? []) {
    if (typeof k !== 'string' || !TERM_KEY.test(k)) throw bad('낱말');
    known[k] = true;
  }
  const days = p.d ?? [];
  if (!Array.isArray(days) || !days.every((d) => typeof d === 'string' && DAY.test(d))) throw bad('날짜');
  const matchBest: ShareData['matchBest'] = {};
  for (const [k, v] of Object.entries(p.m ?? {})) {
    if (!MATCH_KEY.test(k) || !count(v)) throw bad('짝 맞추기');
    matchBest[k] = v;
  }
  let examBest: ShareData['examBest'] = null;
  if (p.e != null) {
    if (!Array.isArray(p.e) || p.e.length !== 2 || !p.e.every(count) || p.e[0]! > p.e[1]!) throw bad('모의고사');
    examBest = { ok: p.e[0]!, total: p.e[1]! };
  }
  const bestCombo = p.c ?? 0;
  const xp = p.x ?? 0;
  if (!count(bestCombo) || !count(xp)) throw bad('점수');
  return { q, stars, known, days: [...new Set(days)].sort().slice(-400), bestCombo, matchBest, examBest, xp };
}

// ── base64url ──

function toB64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64(text: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) throw new Error('코드에 쓸 수 없는 글자가 있어요.');
  const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function through(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

const canZip = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';

/** 기록을 코드로 만든다 */
export async function encodeShare(data: ShareData): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(pack(data)));
  if (!canZip()) return HEAD_J + toB64(json);
  return HEAD_Z + toB64(await through(json, new CompressionStream('deflate-raw')));
}

/** 코드를 기록으로 푼다. 앞뒤의 빈칸과 줄바꿈은 무시한다. 잘못된 코드면 Error(우리말 설명) */
export async function decodeShare(code: string): Promise<ShareData> {
  const text = code.replace(/\s+/g, '');
  if (text.length > 200_000) throw new Error('코드가 너무 길어요.');
  let json: Uint8Array;
  if (text.startsWith(HEAD_Z)) {
    if (!canZip()) throw new Error('이 브라우저는 줄인 코드를 풀 수 없어요. 브라우저를 업데이트해 주세요.');
    try {
      json = await through(fromB64(text.slice(HEAD_Z.length)), new DecompressionStream('deflate-raw'));
    } catch (e) {
      throw new Error('코드가 잘렸거나 바뀌었어요. 처음부터 끝까지 다시 복사해 주세요.', { cause: e });
    }
  } else if (text.startsWith(HEAD_J)) {
    json = fromB64(text.slice(HEAD_J.length));
  } else {
    throw new Error("미디어일본어 기록 코드가 아니에요. 'MJ1'로 시작하는 글을 붙여 넣어 주세요.");
  }
  let raw: unknown;
  try {
    raw = JSON.parse(new TextDecoder().decode(json));
  } catch (e) {
    throw new Error('코드가 잘렸거나 바뀌었어요. 처음부터 끝까지 다시 복사해 주세요.', { cause: e });
  }
  return unpack(raw);
}

/** 두 기록의 문제 하나를 합친다. 횟수는 큰 쪽을, 최근 답과 간격 복습은 더 많이 푼 쪽(그쪽에 복습이 없으면 다른 쪽)을 따른다 */
function mergeStat(a: QStat | undefined, b: QStat | undefined): QStat | undefined {
  if (!a || !b) return a ?? b;
  const [more, less] = b.ok + b.no > a.ok + a.no ? [b, a] : [a, b];
  const plan = more.due !== undefined ? more : less;
  const out: QStat = { ok: Math.max(a.ok, b.ok), no: Math.max(a.no, b.no), last: more.last };
  if (plan.due !== undefined) {
    out.box = plan.box ?? 0;
    out.due = plan.due;
  }
  return out;
}

/**
 * 이 기기의 기록에 다른 기기의 기록을 합친다(어느 쪽도 잃지 않는다):
 * 별·점수·연속 정답은 큰 쪽, 짝 맞추기는 빠른 쪽, 모의고사는 비율이 높은 쪽, 낱말과 날짜는 모두.
 */
export function mergeShare(local: ShareData, other: ShareData): ShareData {
  const q: QStats = { ...local.q };
  for (const [k, st] of Object.entries(other.q)) q[k] = mergeStat(q[k], st);
  const stars: Stars = { ...local.stars };
  for (const [k, v] of Object.entries(other.stars)) stars[k] = Math.max(stars[k] ?? 0, v ?? 0);
  const matchBest = { ...local.matchBest };
  for (const [k, v] of Object.entries(other.matchBest)) if (v !== undefined) matchBest[k] = Math.min(matchBest[k] ?? Infinity, v);
  const a = local.examBest;
  const b = other.examBest;
  const examBest = !a ? b : !b ? a : b.ok * a.total > a.ok * b.total ? b : a;
  return {
    q,
    stars,
    known: { ...local.known, ...other.known },
    days: [...new Set([...local.days, ...other.days])].sort().slice(-400),
    bestCombo: Math.max(local.bestCombo, other.bestCombo),
    matchBest,
    examBest,
    xp: Math.max(local.xp, other.xp),
  };
}

/** 기록 요약(붙여 넣기 전에 보여 준다) */
export function shareSummary(data: ShareData): { solved: number; wrong: number; stars: number; known: number; xp: number } {
  const stats = Object.values(data.q);
  return {
    solved: stats.filter((s) => (s?.ok ?? 0) > 0).length,
    wrong: stats.filter((s) => s?.last === 'no').length,
    stars: Object.values(data.stars).reduce<number>((n, v) => n + (v ?? 0), 0),
    known: Object.keys(data.known).length,
    xp: data.xp,
  };
}
