import type { CSSProperties } from 'react';
import { arrowHead, FONT, LOOP_R, SUB_DROP, TAG_H, TAG_TIP, textEm, type PBox, type PEdge, type Placed, type PTag, type ViewBox } from '../../ds/layout';
import { MARK_NAMES } from '../../ds/text';
import type { DsMark } from '../../ds/types';
import s from './Figure.module.css';

/** 화면에서 그림을 이 배율보다 크게 키우지 않는다(칸이 몇 개 없는 그림이 화면을 다 채우지 않게) */
const MAX_SCALE = 1.35;
/** 표시 딱지의 반지름 */
const BADGE_R = 7.5;

/**
 * 표시의 딱지: 모양과 글자로도 구분한다(색만으로 말하지 않는다, 최종계획서 3장 원칙 5).
 * now ▶ · done ✓ · new + · gone × · warn !(세모 딱지). dim은 딱지 없이 흐리게, 점선 테두리로 그린다.
 */
function MarkBadge({ mark, x, y, scale = 1 }: { mark: DsMark; x: number; y: number; scale?: number }) {
  if (mark === 'dim') return null;
  return (
    <g className={s.badge} transform={`translate(${x} ${y}) scale(${scale})`}>
      {mark === 'warn' ? <path className={s.badgeShape} d="M0 -9 9.5 7H-9.5Z" /> : <circle className={s.badgeShape} r={BADGE_R} />}
      {mark === 'now' && <path className={s.glyphFill} d="M-2.6 -4 4 0-2.6 4Z" />}
      {mark === 'done' && <path className={s.glyph} d="M-3.8 0.2-1.2 3 3.8-2.8" />}
      {mark === 'new' && <path className={s.glyph} d="M-4 0H4M0 -4V4" />}
      {mark === 'gone' && <path className={s.glyph} d="M-3 -3 3 3M3 -3-3 3" />}
      {mark === 'warn' && <path className={s.glyph} d="M0 -3.2V2M0 4.6v.2" />}
    </g>
  );
}

function Box({ b, pickNo }: { b: PBox; pickNo?: number }) {
  const x = b.x - b.w / 2;
  const y = b.y - b.h / 2;
  const rx = b.kind === 'node' ? 9 : 0;
  const order = pickNo ?? b.order;
  return (
    <g className={s.box} data-mark={b.mark} data-kind={b.kind} data-picked={pickNo !== undefined || undefined} opacity={b.opacity}>
      {/* 지금 보는 것: 바깥 테가 반짝인다 */}
      {b.mark === 'now' && <rect className={s.halo} x={x - 4} y={y - 4} width={b.w + 8} height={b.h + 8} rx={rx + 4} />}
      <rect className={s.shape} x={x} y={y} width={b.w} height={b.h} rx={rx} />
      <text className={s.text} x={b.x} y={b.y} dy="0.35em" fontSize={b.font} textAnchor="middle">
        {b.text}
      </text>
      {b.mark === 'gone' && <path className={s.strike} d={`M${x + 5} ${b.y}H${x + b.w - 5}`} />}
      {b.sub && <Sub b={b} />}
      {b.idx !== undefined &&
        (b.idxAt === 'left' ? (
          <text className={s.idx} x={x - 6} y={b.y} dy="0.35em" fontSize={FONT.idx} textAnchor="end">
            {b.idx}
          </text>
        ) : b.idxAt === 'above' ? (
          <text className={s.idx} x={b.x} y={y - 5} fontSize={FONT.idx} textAnchor="middle">
            {b.idx}
          </text>
        ) : (
          <text className={s.idx} x={b.x} y={y + b.h + FONT.idx + 2} fontSize={FONT.idx} textAnchor="middle">
            {b.idx}
          </text>
        ))}
      {order !== undefined && (
        <g className={s.order} transform={`translate(${x + 1} ${y + 1})`}>
          <circle r={BADGE_R} />
          <text dy="0.35em" fontSize={order > 9 ? 8.5 : 10} textAnchor="middle">
            {order}
          </text>
        </g>
      )}
      {b.mark && <MarkBadge mark={b.mark} x={x + b.w - 1} y={y + 1} />}
    </g>
  );
}

/** 노드 아래 작은 글씨: 아래 가장자리에 걸친 알약. 바탕이 있어서 간선이 지나가도 읽힌다 */
function Sub({ b }: { b: PBox }) {
  const w = Math.ceil(textEm(b.sub!) * FONT.sub) + 10;
  const h = 14;
  const cy = b.y + b.h / 2 + SUB_DROP - h / 2;
  return (
    <g className={s.sub}>
      <rect x={b.x - w / 2} y={cy - h / 2} width={w} height={h} rx={h / 2} />
      <text x={b.x} y={cy} dy="0.35em" fontSize={FONT.sub} textAnchor="middle">
        {b.sub}
      </text>
    </g>
  );
}

function Edge({ e }: { e: PEdge }) {
  let d: string;
  let head: [number, number][] = [];
  let mx = (e.x1 + e.x2) / 2;
  let my = (e.y1 + e.y2) / 2;
  if (e.loop) {
    // 자기 자신으로 돌아오는 고리: 모서리를 도는 원호. 화살촉은 오른쪽 가장자리로 들어온다
    d = `M${e.x1} ${e.y1}A${LOOP_R} ${LOOP_R} 0 1 1 ${e.x2 + (e.arrow ? 6 : 0)} ${e.y2 - (e.arrow ? 2.5 : 0)}`;
    if (e.arrow) head = arrowHead(e.x2 + 12, e.y2 - 5, e.x2, e.y2).points;
    mx = e.x2 + LOOP_R - 2;
    my = e.y1 - LOOP_R + 2;
  } else if (e.arrow) {
    const a = arrowHead(e.x1, e.y1, e.x2, e.y2);
    head = a.points;
    d = `M${e.x1} ${e.y1}L${a.end[0]} ${a.end[1]}`;
  } else {
    d = `M${e.x1} ${e.y1}L${e.x2} ${e.y2}`;
  }
  const badge = e.mark && e.mark !== 'dim' ? e.mark : undefined;
  // 글자가 있는 간선은 딱지를 알약 안에 넣는다(마주 보는 화살표의 글자끼리 겹치지 않게)
  const inPill = badge && e.text !== undefined ? 13 : 0;
  const w = e.text !== undefined ? Math.ceil(textEm(e.text) * FONT.label) + 10 + inPill : 0;
  return (
    <g className={s.edge} data-mark={e.mark} opacity={e.opacity}>
      <path className={s.line} d={d} />
      {head.length > 0 && <polygon className={s.head} points={head.map((p) => p.join(',')).join(' ')} />}
      {e.text !== undefined && (
        <g className={s.weight}>
          <rect x={mx - w / 2} y={my - 8.5} width={w} height={17} rx={8.5} />
          <text x={mx + inPill / 2} y={my} dy="0.35em" fontSize={FONT.label} textAnchor="middle">
            {e.text}
          </text>
        </g>
      )}
      {badge && (e.text !== undefined ? <MarkBadge mark={badge} x={mx - w / 2 + 9} y={my} scale={0.72} /> : <MarkBadge mark={badge} x={mx} y={my} />)}
    </g>
  );
}

/** 이름표: 변수가 가리키는 곳. 알약과 가리키는 세모 */
function Tag({ t }: { t: PTag }) {
  const top = t.side === 'top';
  const cx = top ? t.x : t.x + TAG_TIP + t.w / 2;
  const cy = top ? t.y - TAG_TIP - TAG_H / 2 : t.y;
  const tip = top
    ? `M${t.x} ${t.y - 0.5}l-4 ${-TAG_TIP - 0.5}h8Z`
    : `M${t.x + 0.5} ${t.y}l${TAG_TIP + 0.5} -4v8Z`;
  return (
    <g className={s.tag} opacity={t.opacity}>
      <path d={tip} />
      <rect x={cx - t.w / 2} y={cy - TAG_H / 2} width={t.w} height={TAG_H} rx={4} />
      <text x={cx} y={cy} dy="0.35em" fontSize={FONT.tag} textAnchor="middle">
        {t.text}
      </text>
    </g>
  );
}

export interface FigurePick {
  /** 지금까지 누른 순서(상자의 이름) */
  picked: string[];
  onPick: (key: string) => void;
  disabled?: boolean;
}

export interface FigureProps {
  placed: Placed;
  view: ViewBox;
  /** 화면 읽기 프로그램이 읽는 설명 */
  title: string;
  /** 반짝임을 멈춘다(개발용 ?step=, 퀴즈에 붙은 멈춘 그림) */
  still?: boolean;
  /** 순서 퀴즈: 노드와 칸을 누를 수 있게 한다 */
  pick?: FigurePick;
  /** 그림을 이 배율보다 크게 키우지 않는다 */
  maxScale?: number;
  className?: string;
}

/**
 * 데이터 구조 그림 한 장을 SVG로 그린다. 자리는 src/ds/layout.ts가 정하고 여기서는 그리기만 한다.
 * 노드, 간선, 띠, 이름표만 알고 자료구조가 무엇인지는 모른다. (최종계획서 17.2, 17.3)
 */
export function Figure({ placed, view, title, still, pick, maxScale = MAX_SCALE, className }: FigureProps) {
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    <div className={[s.wrap, still ? s.still : '', className ?? ''].filter(Boolean).join(' ')} style={{ maxWidth: Math.round(view.w * maxScale) }}>
      <svg className={s.svg} viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} role="img" aria-label={title}>
        <g>
          {placed.edges.map((e) => (
            <Edge key={e.key} e={e} />
          ))}
        </g>
        <g>
          {placed.labels.map((l) => (
            <text key={l.key} className={s.label} x={l.x} y={l.y} dy={l.anchor === 'end' ? '0.35em' : undefined} fontSize={FONT.label} textAnchor={l.anchor} opacity={l.opacity}>
              {l.text}
            </text>
          ))}
        </g>
        <g>
          {placed.boxes.map((b) => {
            const at = pick ? pick.picked.indexOf(b.key) : -1;
            return <Box key={b.key} b={b} pickNo={at >= 0 ? at + 1 : undefined} />;
          })}
        </g>
        <g>
          {placed.tags.map((t) => (
            <Tag key={t.key} t={t} />
          ))}
        </g>
      </svg>
      {/* 순서 퀴즈: 상자마다 투명한 단추를 겹친다. Tab으로 옮기고 Enter나 Space로 누른다 */}
      {pick &&
        placed.boxes.map((b) => {
          const at = pick.picked.indexOf(b.key);
          const style: CSSProperties = {
            left: pct(b.x - view.x, view.w),
            top: pct(b.y - view.y, view.h),
            width: pct(b.w, view.w),
            height: pct(b.h, view.h),
          };
          return (
            <button
              key={b.key}
              type="button"
              className={s.hit}
              style={style}
              disabled={pick.disabled}
              aria-pressed={at >= 0}
              aria-label={at >= 0 ? `${b.text}, ${at + 1}번째로 눌렀어요` : b.text}
              data-key={b.key}
              onClick={() => pick.onPick(b.key)}
            />
          );
        })}
    </div>
  );
}

const LEGEND_TEXT: Record<DsMark, string> = { now: '지금', done: '끝남', new: '새로 생김', gone: '없어짐', warn: '규칙 깨짐', dim: '상관없음' };

/** 범례: 그림에 쓰인 표시의 뜻. 상자 견본(색, 테두리 모양, 딱지)과 글자를 함께 보여 준다 */
export function Legend({ marks }: { marks: DsMark[] }) {
  if (marks.length === 0) return null;
  return (
    <ul className={s.legend} aria-label="표시 읽는 법">
      {marks.map((m) => (
        <li key={m} title={MARK_NAMES[m]}>
          <svg className={s.swatch} viewBox="-19 -15 38 28" aria-hidden="true">
            <g className={s.box} data-mark={m} data-kind="node">
              <rect className={s.shape} x={-14} y={-8} width={28} height={18} rx={6} />
              {m === 'gone' && <path className={s.strike} d="M-9 1H9" />}
              <MarkBadge mark={m} x={13} y={-7} />
            </g>
          </svg>
          {LEGEND_TEXT[m]}
          <span className={s.sr}> ({MARK_NAMES[m]})</span>
        </li>
      ))}
    </ul>
  );
}
