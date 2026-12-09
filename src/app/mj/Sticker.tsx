import type { CSSProperties, ReactElement } from 'react';
import s from './Sticker.module.css';

export type StickerName =
  | 'neko'
  | 'daruma'
  | 'tv'
  | 'wave'
  | 'cart'
  | 'palm'
  | 'bubble'
  | 'grass'
  | 'heisei'
  | 'hanabi';

export const STICKERS: StickerName[] = [
  'neko',
  'daruma',
  'tv',
  'wave',
  'cart',
  'palm',
  'bubble',
  'grass',
  'heisei',
  'hanabi',
];

export interface StickerProps {
  name: StickerName;
  /** 정사각형 한 변(px). 기본 120 */
  size?: number;
  /** 있으면 그림으로 읽어 주고(role="img"), 없으면 꾸밈으로 보고 숨긴다(aria-hidden) */
  label?: string;
  /** daruma 전용: 그려진 눈의 수. 기본 2 */
  eyes?: 0 | 1 | 2;
  className?: string;
}

/** 콘텐츠 JSON의 글자가 스티커 이름인지 본다. 아니면 부르는 쪽이 neko를 쓴다(Sticker도 모르는 이름은 neko로 그린다) */
export function isSticker(name: string): name is StickerName {
  return (STICKERS as string[]).includes(name);
}

/**
 * 미디어일본어의 움직이는 그림(움짤 대신 직접 그린 SVG). 모두 120칸 정사각형 안의 둥근 딱지다.
 * 색은 tokens.css의 변수만 쓰고 움직임은 Sticker.module.css의 @keyframes로만 만든다(타이머를 두지 않는다).
 * 움직임을 줄인 환경에서는 애니메이션 없는 기본 모습이 그대로 완성된 그림이다.
 */
export function Sticker({ name, size = 120, label, eyes = 2, className }: StickerProps): ReactElement {
  const a11y = label ? ({ role: 'img', 'aria-label': label } as const) : ({ 'aria-hidden': true } as const);
  return (
    <svg
      {...a11y}
      className={className ? `${s.sticker} ${className}` : s.sticker}
      viewBox="0 0 120 120"
      width={size}
      height={size}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {art(name, eyes)}
    </svg>
  );
}

function art(name: StickerName, eyes: 0 | 1 | 2): ReactElement {
  switch (name) {
    case 'daruma':
      return <Daruma eyes={eyes} />;
    case 'tv':
      return <Tv />;
    case 'wave':
      return <Wave />;
    case 'cart':
      return <Cart />;
    case 'palm':
      return <Palm />;
    case 'bubble':
      return <Bubble />;
    case 'grass':
      return <Grass />;
    case 'heisei':
      return <Heisei />;
    case 'hanabi':
      return <Hanabi />;
    default:
      return <Neko />;
  }
}

/* 색: 토큰 이름만 적는다. 값은 tokens.css에 있다 */

const v = (token: string) => `var(--${token})`;
/** 칠만 */
const fill = (token: string): CSSProperties => ({ fill: v(token) });
/** 선만 */
const line = (token: string, width = 2): CSSProperties => ({ fill: 'none', stroke: v(token), strokeWidth: width });
/** 칠과 테두리 */
const edged = (token: string, stroke = 'mj-ink', width = 2.2): CSSProperties => ({
  fill: v(token),
  stroke: v(stroke),
  strokeWidth: width,
});

const round1 = (n: number) => Math.round(n * 10) / 10;

interface Ray {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** (cx, cy)에서 n갈래로 뻗는 선. 안쪽 r0에서 바깥 r1까지 가고, 홀수 번째는 r1Odd까지만 간다 */
function rays(cx: number, cy: number, n: number, r0: number, r1: number, r1Odd = r1): Ray[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const far = i % 2 === 0 ? r1 : r1Odd;
    return {
      x1: round1(cx + Math.cos(a) * r0),
      y1: round1(cy + Math.sin(a) * r0),
      x2: round1(cx + Math.cos(a) * far),
      y2: round1(cy + Math.sin(a) * far),
    };
  });
}

/** 마루와 골이 40칸마다 되풀이되는 물결. x0에서 20칸짜리 굽이를 n개 그리고 아래를 채운다 */
function swell(x0: number, y: number, height: number, n: number): string {
  return `M${x0} ${y} q10 ${-height} 20 0${' t20 0'.repeat(n - 1)} V130 H${x0} Z`;
}

/** 네 갈래 반짝임. 엇갈림 delay초(음수) */
function Spark({ x, y, r, token, delay }: { x: number; y: number; r: number; token: string; delay: number }) {
  return (
    <path
      className={s.spark}
      d={`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`}
      style={{ ...edged(token, 'mj-gold', 0.9), animationDelay: `${delay}s` }}
    />
  );
}

/** 1. 마네키네코: 든 앞발을 까딱이고 가끔 눈을 깜빡인다 */
function Neko() {
  return (
    <>
      <rect width="120" height="120" style={fill('party-petal')} />
      {/* 든 앞발: 어깨(78, 84)에서 바깥으로 16도 기울여 그리고, 그 어깨를 축으로 까딱인다. 아래 끝은 몸 뒤에 숨는다 */}
      <g className={s.nekoPaw}>
        <g transform="rotate(16 78 84)">
          <rect x="69.5" y="30" width="17" height="60" rx="8.5" style={edged('world-white')} />
          <ellipse cx="78" cy="43.5" rx="4.2" ry="4.8" style={fill('party-petal')} />
          <circle cx="73.7" cy="36.4" r="1.7" style={fill('party-petal')} />
          <circle cx="78" cy="34.8" r="1.7" style={fill('party-petal')} />
          <circle cx="82.3" cy="36.4" r="1.7" style={fill('party-petal')} />
        </g>
      </g>
      <ellipse cx="56" cy="88" rx="27" ry="25" style={edged('world-white')} />
      <ellipse cx="58" cy="98.5" rx="8" ry="10.5" style={edged('mj-gold', 'mj-ink', 2)} />
      <path d="M54.8 94.5 h6.4 M54.8 98.5 h6.4 M54.8 102.5 h6.4" style={line('mj-red-dark', 1.6)} />
      <ellipse cx="46.5" cy="94" rx="5.6" ry="6.6" style={edged('world-white')} />
      <ellipse cx="44" cy="109.5" rx="9" ry="5.2" style={edged('world-white')} />
      <ellipse cx="69" cy="109.5" rx="9" ry="5.2" style={edged('world-white')} />
      <path d="M38.5 71 Q56 86 73.5 71" style={line('mj-red', 7)} />
      <path d="M30 46 L32 19 L55 33 Z" style={edged('world-white')} />
      <path d="M82 46 L80 19 L57 33 Z" style={edged('world-white')} />
      <path d="M35.5 38 L36.5 26 L47 33 Z" style={fill('mj-red')} />
      <path d="M76.5 38 L75.5 26 L65 33 Z" style={fill('mj-red')} />
      <ellipse cx="56" cy="52" rx="28" ry="24" style={edged('world-white')} />
      {[45, 67].map((x) => (
        <g key={x} className={s.nekoEye}>
          <ellipse cx={x} cy="51" rx="3.4" ry="4.8" style={fill('mj-ink')} />
          <circle cx={x - 1} cy="49.2" r="1.1" style={fill('world-white')} />
        </g>
      ))}
      <circle cx="37.5" cy="59.5" r="4.2" style={fill('party-petal')} />
      <circle cx="74.5" cy="59.5" r="4.2" style={fill('party-petal')} />
      <path d="M53.4 57 h5.2 l-2.6 3.2 Z" style={edged('mj-red', 'mj-red', 1)} />
      <path d="M49.5 62.5 q3.2 3.6 6.5 0 q3.2 3.6 6.5 0" style={line('mj-ink', 2)} />
      <path d="M33 54 l-8 -2 M33 58.5 l-8 1 M79 54 l8 -2 M79 58.5 l8 1" style={line('mj-ink', 1.5)} />
      <circle cx="56" cy="81.5" r="5" style={edged('mj-gold', 'mj-ink', 2)} />
      <path d="M56 82 v3" style={line('mj-ink', 1.6)} />
    </>
  );
}

/** 2. 다루마: 오뚝이처럼 좌우로 흔들린다. 눈은 진행도만큼 그린다 */
function Daruma({ eyes }: { eyes: 0 | 1 | 2 }) {
  return (
    <>
      <rect width="120" height="120" style={fill('mj-sand')} />
      <ellipse cx="60" cy="107" rx="30" ry="5" opacity="0.16" style={fill('mj-ink')} />
      <g className={s.daruma}>
        <path
          d="M60 16 C82 16 96 35 96 62 C96 89 81 106 60 106 C39 106 24 89 24 62 C24 35 38 16 60 16 Z"
          style={edged('mj-red', 'mj-red-dark', 2.5)}
        />
        <path d="M34 40 Q39 27 51 22" opacity="0.4" style={line('world-white', 3)} />
        <path d="M35 74 Q39 89 50 99 M43 74 Q46 87 55 95" style={line('mj-gold', 2.5)} />
        <path d="M85 74 Q81 89 70 99 M77 74 Q74 87 65 95" style={line('mj-gold', 2.5)} />
        <path d="M60 77 v17" style={line('mj-gold', 2.5)} />
        <ellipse cx="60" cy="47" rx="27" ry="21" style={edged('mj-paper', 'mj-gold', 2.5)} />
        <path d="M38 37 Q46 28 55 35.5" style={line('mj-ink', 4)} />
        <path d="M82 37 Q74 28 65 35.5" style={line('mj-ink', 4)} />
        <circle cx="48" cy="47.5" r="8" style={edged('world-white', 'mj-ink', 2)} />
        <circle cx="72" cy="47.5" r="8" style={edged('world-white', 'mj-ink', 2)} />
        {eyes >= 1 && <circle cx="48" cy="47.5" r="4.8" style={fill('mj-ink')} />}
        {eyes >= 2 && <circle cx="72" cy="47.5" r="4.8" style={fill('mj-ink')} />}
        <path d="M58 55.5 Q60 57.5 62 55.5" style={line('mj-ink', 2)} />
        <path d="M57.5 60 Q51 58.5 46 62" style={line('mj-ink', 3.2)} />
        <path d="M62.5 60 Q69 58.5 74 62" style={line('mj-ink', 3.2)} />
        <path d="M56.5 64.5 Q60 66.5 63.5 64.5" style={line('mj-red-dark', 2)} />
      </g>
    </>
  );
}

/** 색 막대 일곱(흰, 노랑, 청록, 초록, 분홍, 빨강, 파랑) */
const TV_BARS = ['mj-paper', 'party-2', 'world-crystal', 'party-4', 'party-1', 'mj-red', 'party-3'];

/** 3. 옛날 TV: 색 막대가 번갈아 깜빡이고 안테나가 가끔 떨린다 */
function Tv() {
  return (
    <>
      <rect width="120" height="120" style={fill('mj-sky')} />
      <ellipse cx="60" cy="105" rx="36" ry="4" opacity="0.14" style={fill('mj-ink')} />
      <g className={s.tvAntenna}>
        <path d="M60 37 L43 14 M60 37 L77 14" style={line('mj-ink', 2.5)} />
        <circle cx="43" cy="14" r="3.2" style={fill('mj-red')} />
        <circle cx="77" cy="14" r="3.2" style={fill('mj-red')} />
      </g>
      <path d="M52 38 a8 6 0 0 1 16 0 Z" style={fill('mj-ink')} />
      <path d="M36 90 L30 104 M84 90 L90 104" style={line('world-door', 4.5)} />
      <rect x="20" y="37" width="80" height="56" rx="9" style={edged('world-trunk', 'mj-ink', 2.5)} />
      <rect x="26" y="43" width="52" height="44" rx="9" style={fill('mj-ink')} />
      {TV_BARS.map((token, i) => (
        <rect
          key={token}
          className={i % 2 === 0 ? s.tvBar : s.tvBarAlt}
          x={31 + i * 6}
          y="48"
          width="6"
          height="34"
          style={fill(token)}
        />
      ))}
      <rect x="31" y="48" width="42" height="34" rx="4" style={line('mj-ink', 3)} />
      <circle cx="89" cy="54" r="5" style={edged('mj-gold', 'mj-ink', 2)} />
      <path d="M89 54 v-3.2" style={line('mj-ink', 1.6)} />
      <circle cx="89" cy="68" r="5" style={edged('mj-gold', 'mj-ink', 2)} />
      <path d="M89 68 h3.2" style={line('mj-ink', 1.6)} />
      <path d="M84 78.5 h10 M84 82 h10 M84 85.5 h10" style={line('world-door', 1.6)} />
    </>
  );
}

/** 4. 오키나와: 붉은 기와지붕의 문(슈레이몬을 단순하게) 뒤로 해가 뜨고 앞에서 파도가 친다 */
function Wave() {
  return (
    <>
      <rect width="120" height="120" style={fill('mj-sky')} />
      <g className={s.waveSun}>
        <circle cx="60" cy="50" r="31" opacity="0.55" style={fill('mj-paper')} />
        <circle cx="60" cy="50" r="24" style={fill('mj-sun')} />
      </g>
      <rect x="18" y="92" width="84" height="8" rx="2" style={fill('world-rock')} />
      {[25, 43, 70, 88].map((x) => (
        <rect key={x} x={x} y="62" width="7" height="32" style={fill('mj-red-dark')} />
      ))}
      <rect x="25" y="62" width="70" height="6.5" style={fill('mj-red-dark')} />
      <rect x="25" y="75" width="25" height="4.5" style={fill('mj-red-dark')} />
      <rect x="70" y="75" width="25" height="4.5" style={fill('mj-red-dark')} />
      <rect x="45" y="42" width="30" height="13" style={fill('mj-red-dark')} />
      <rect x="52.5" y="44.5" width="15" height="8" rx="1" style={edged('mj-paper', 'mj-gold', 1.4)} />
      <path d="M56 48.5 h8" style={line('mj-ink', 1.4)} />
      <path d="M40 38 Q60 30 80 38 L86 46 Q60 37 34 46 Z" style={edged('mj-red', 'mj-red-dark', 1.6)} />
      <path d="M22 56 Q60 45 98 56 L105 65 Q60 53 15 65 Z" style={edged('mj-red', 'mj-red-dark', 1.6)} />
      <path className={s.slideRight} d={swell(-60, 94, 7, 12)} style={edged('mj-sea', 'world-water-hi', 1.6)} />
      <path className={s.slideLeft} d={swell(-20, 104, 8, 12)} style={edged('mj-sea-deep', 'world-water-hi', 1.6)} />
    </>
  );
}

/** 5. 탄차: 레일 위를 좌우로 오가고 바퀴가 구른다. 석탄(검은 다이아몬드)이 반짝인다 */
function Cart() {
  return (
    <>
      <rect width="120" height="120" style={fill('mj-sand')} />
      <rect y="100" width="120" height="20" style={fill('world-dirt')} />
      <path d="M14 106 v5 M32 106 v5 M50 106 v5 M68 106 v5 M86 106 v5 M104 106 v5" style={line('world-door', 5)} />
      <path d="M-4 103.5 H124" style={line('world-iron', 3)} />
      <g className={s.cart}>
        <path d="M33 62 L41 49 L50 54 L58 42 L68 51 L77 45 L87 62 Z" style={edged('mj-coal', 'mj-ink', 2.2)} />
        <path d="M44 55 l4 4 M60 48 l5 6 M76 51 l3 5" opacity="0.7" style={line('world-steel', 1.8)} />
        <Spark x={47} y={47} r={5} token="world-white" delay={0} />
        <Spark x={67} y={41} r={6} token="world-white" delay={-0.8} />
        <Spark x={82} y={51} r={4.5} token="world-white" delay={-1.5} />
        <path d="M29 63 H91 L85 89 H35 Z" style={edged('world-steel', 'mj-ink', 2.4)} />
        <path d="M49 67 L50.5 87 M71 67 L69.5 87" style={line('mj-ink', 1.6)} />
        <rect x="26" y="59" width="68" height="7" rx="3.5" style={edged('world-rock', 'mj-ink', 2.2)} />
        <rect x="38" y="88" width="44" height="4.5" rx="2" style={fill('mj-ink')} />
        {[46, 74].map((x) => (
          <g key={x} className={s.cartWheel}>
            <circle cx={x} cy="94" r="8" style={edged('world-iron', 'mj-ink', 2.2)} />
            <path d={`M${x - 5.5} 94 h11 M${x} 88.5 v11`} style={line('world-rock', 1.8)} />
            <circle cx={x} cy="94" r="2.4" style={fill('world-rock')} />
          </g>
        ))}
      </g>
    </>
  );
}

/** 6. 야자수 둘이 흔들리는 바닷가와 히비스커스 한 송이(조반 하와이안 센터) */
function Palm() {
  return (
    <>
      <rect width="120" height="120" style={fill('mj-sky')} />
      <g className={s.palmSun}>
        <circle cx="86" cy="38" r="21" opacity="0.55" style={fill('mj-paper')} />
        <circle cx="86" cy="38" r="15" style={fill('mj-sun')} />
      </g>
      <path className={s.slideRight} d={swell(-60, 80, 6, 12)} style={edged('mj-sea', 'world-water-hi', 1.6)} />
      <path d="M-10 100 Q44 82 130 98 V130 H-10 Z" style={fill('mj-sand')} />
      <g className={s.palmSmall}>
        <path d="M20 106 Q15 88 24 72" style={line('world-trunk', 4.5)} />
        <path
          d="M24 72 Q34 61 45 67 M24 72 Q36 72 41 83 M24 72 Q13 61 3 67 M24 72 Q12 72 8 83 M24 72 Q24 60 31 53"
          style={line('world-leaf-top', 4.2)}
        />
      </g>
      <g className={s.palmBig}>
        <path d="M41 106 Q34 76 48 50" style={line('world-trunk', 6)} />
        <path d="M38.6 92 l5 -1.2 M38.8 80 l5 -0.4 M40.6 68 l5 1 M43.6 58 l4.6 2" style={line('world-door', 1.6)} />
        <path
          d="M48 50 Q63 35 80 43 M48 50 Q65 49 75 64 M48 50 Q33 35 16 43 M48 50 Q31 49 21 64 M48 50 Q48 35 57 25"
          style={line('mj-leaf', 5.4)}
        />
        <circle cx="45.5" cy="54" r="3.2" style={fill('world-door')} />
        <circle cx="51.5" cy="54.5" r="3.2" style={fill('world-door')} />
      </g>
      <g className={s.palmFlower}>
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={deg}
            cx="88"
            cy="90"
            rx="5.6"
            ry="7.6"
            transform={`rotate(${deg} 88 97)`}
            style={edged('mj-red', 'mj-red-dark', 1.4)}
          />
        ))}
        <circle cx="88" cy="97" r="3" style={fill('mj-red-dark')} />
        <path d="M88 97 L95 88" style={line('mj-gold', 2)} />
        <circle cx="95.5" cy="87.4" r="2.2" style={fill('mj-gold')} />
      </g>
    </>
  );
}

/** 방울: 그려 둔 자리(x, y)와 크기 r, 떠오르기 시작하는 깊이 from, 한 바퀴 dur초, 엇갈림 delay초 */
const BUBBLES = [
  { x: 33, y: 64, r: 14, from: 50, dur: 3.6, delay: 0 },
  { x: 66, y: 44, r: 18, from: 66, dur: 4, delay: -1.7 },
  { x: 93, y: 70, r: 11, from: 46, dur: 3.2, delay: -2.5 },
  { x: 52, y: 91, r: 9, from: 28, dur: 3.4, delay: -0.9 },
  { x: 90, y: 31, r: 8, from: 80, dur: 3.8, delay: -3.1 },
];

/** 7. 버블 경제: ¥가 든 비눗방울이 떠오르며 커지다가 터진다 */
function Bubble() {
  return (
    <>
      <rect width="120" height="120" style={fill('mj-sky')} />
      <path
        d="M0 120 V98 h10 v-10 h10 v14 h8 V80 h12 v20 h8 v-12 h12 v10 h8 V74 h12 v26 h8 v-10 h10 v-8 h10 v12 h4 V120 Z"
        opacity="0.3"
        style={fill('mj-sea')}
      />
      {BUBBLES.map((b) => (
        <g
          key={b.x}
          className={s.bubbleRise}
          style={{ '--b-from': `${b.from}px`, '--b-dur': `${b.dur}s`, '--b-delay': `${b.delay}s` } as CSSProperties}
        >
          <g className={s.bubbleBody}>
            <circle cx={b.x} cy={b.y} r={b.r} fillOpacity="0.55" style={edged('world-white', 'mj-sea-deep', 2)} />
            <path
              d={`M${round1(b.x - b.r * 0.62)} ${round1(b.y - b.r * 0.2)} A${round1(b.r * 0.66)} ${round1(b.r * 0.66)} 0 0 1 ${round1(b.x - b.r * 0.2)} ${round1(b.y - b.r * 0.62)}`}
              style={line('world-white', round1(b.r * 0.16))}
            />
            <text
              className={s.bubbleYen}
              x={b.x}
              y={round1(b.y + b.r * 0.4)}
              fontSize={round1(b.r * 1.15)}
              textAnchor="middle"
              style={fill('mj-gold')}
            >
              ¥
            </text>
          </g>
          <g className={s.bubblePop}>
            {rays(b.x, b.y, 8, b.r + 1, b.r + 5).map((p, i) => (
              <line key={i} {...p} style={line('mj-sea-deep', 2)} />
            ))}
          </g>
        </g>
      ))}
    </>
  );
}

/** 8. 뿌리 없는 풀(根無し草): 물 위에 뜬 풀 한 포기가 천천히 좌우로 흘러간다 */
function Grass() {
  return (
    <>
      <rect width="120" height="120" style={fill('mj-sky')} />
      <circle cx="92" cy="30" r="11" opacity="0.8" style={fill('mj-paper')} />
      <path className={s.slideLeft} d={swell(-20, 72, 4, 12)} style={fill('mj-sea')} />
      <path
        d="M10 88 h14 M84 84 h18 M30 104 h20 M72 100 h12 M96 108 h10 M6 110 h10"
        opacity="0.75"
        style={line('world-water-hi', 2)}
      />
      <g className={s.grassDrift}>
        <ellipse className={s.grassRipple} cx="60" cy="75" rx="24" ry="4.5" style={line('world-water-hi', 1.8)} />
        <ellipse className={s.grassRippleLate} cx="60" cy="75" rx="24" ry="4.5" style={line('world-water-hi', 1.8)} />
        <g className={s.grassBob}>
          <path
            d="M54 76 q-3.5 6 -1.5 12 M58 76 q-1 8 1.5 14 M62.5 76 q2.5 6 0.5 13 M66.5 76 q3.5 5 1.5 10"
            opacity="0.85"
            style={line('mj-sand', 1.8)}
          />
          <path d="M52 75 Q38 68.5 23 69 Q40 64 57.5 74 Z" style={fill('world-leaf-top')} />
          <path d="M68 75 Q82 68.5 97 69 Q80 64 62.5 74 Z" style={fill('world-leaf-top')} />
          <path d="M53.5 74.5 Q42 60.5 29 52 Q46 58 59 74 Z" style={fill('mj-leaf')} />
          <path d="M66.5 74.5 Q78 61.5 92 54 Q74 59 61 74 Z" style={fill('mj-leaf')} />
          <path d="M55.6 74.5 Q50 54 42 37 Q55.5 53 60.4 74 Z" style={fill('world-leaf-top')} />
          <path d="M64.4 74.5 Q70 55 80 40 Q66.5 54 59.6 74 Z" style={fill('world-leaf-top')} />
          <path d="M57.4 75 Q56.5 50 61 27 Q64.5 50 62.6 75 Z" style={fill('mj-leaf')} />
          <ellipse cx="60" cy="75" rx="9.5" ry="3" style={fill('mj-leaf')} />
        </g>
      </g>
    </>
  );
}

/** 9. 헤이세이: 새 연호를 알리는 액자를 두 손으로 들어 보인다. 액자가 살짝 기울었다 돌아온다 */
function Heisei() {
  return (
    <>
      <rect width="120" height="120" style={fill('mj-sea-deep')} />
      <g className={s.heisei}>
        <path d="M17 124 L22 86 L40 86 L46 124 Z" style={edged('mj-ink', 'mj-ink', 2)} />
        <path d="M103 124 L98 86 L80 86 L74 124 Z" style={edged('mj-ink', 'mj-ink', 2)} />
        <rect x="21" y="80" width="20" height="8" rx="2" style={edged('world-white', 'mj-ink', 2)} />
        <rect x="79" y="80" width="20" height="8" rx="2" style={edged('world-white', 'mj-ink', 2)} />
        <ellipse cx="31" cy="72" rx="8" ry="10" style={edged('mj-skin', 'mj-ink', 2)} />
        <ellipse cx="89" cy="72" rx="8" ry="10" style={edged('mj-skin', 'mj-ink', 2)} />
        <rect x="35" y="14" width="50" height="70" rx="3" style={edged('world-trunk', 'mj-ink', 2.4)} />
        <rect x="41" y="20" width="38" height="58" rx="1" style={edged('mj-paper', 'world-door', 1.2)} />
        <text className={s.heiseiText} x="60" y="45.5" textAnchor="middle" style={fill('mj-ink')}>
          平
        </text>
        <text className={s.heiseiText} x="60" y="72" textAnchor="middle" style={fill('mj-ink')}>
          成
        </text>
        <rect x="31" y="67" width="12" height="7" rx="3.5" style={edged('mj-skin', 'mj-ink', 2)} />
        <rect x="77" y="67" width="12" height="7" rx="3.5" style={edged('mj-skin', 'mj-ink', 2)} />
      </g>
    </>
  );
}

/** 불꽃 셋: 터지는 자리와 크기, 살 색과 끝 색, 엇갈림(초) */
const BURSTS = [
  { x: 36, y: 43, r: 25, token: 'party-1', tip: 'party-2', delay: 0 },
  { x: 86, y: 37, r: 21, token: 'party-2', tip: 'party-4', delay: -2.4 },
  { x: 62, y: 80, r: 24, token: 'party-3', tip: 'party-5', delay: -1.2 },
];

/** 밤하늘의 별 자리 */
const STARS = [
  [18, 24],
  [60, 13],
  [104, 62],
  [22, 78],
  [97, 92],
  [47, 99],
  [109, 33],
] as const;

/** 10. 밤하늘에 불꽃 셋이 차례로 터졌다가 사라진다 */
function Hanabi() {
  return (
    <>
      <rect width="120" height="120" style={fill('world-shade')} />
      {STARS.map(([x, y], i) => (
        <circle key={i} className={s.spark} cx={x} cy={y} r="1.1" style={{ ...fill('mj-paper'), animationDelay: `${-0.5 * i}s` }} />
      ))}
      <path d="M0 108 Q26 96 54 106 T120 102 V120 H0 Z" style={fill('mj-ink')} />
      {BURSTS.map((b) => (
        <g key={b.x}>
          <path
            className={s.hanabiTrail}
            d={`M${b.x} ${b.y + 4} v11`}
            style={{ ...line(b.tip, 1.6), animationDelay: `${b.delay}s` }}
          />
          <g className={s.hanabiBurst} style={{ animationDelay: `${b.delay}s` }}>
            {rays(b.x, b.y, 12, b.r * 0.3, b.r - 3, b.r * 0.62).map((p, i) => (
              <line key={i} {...p} style={line(i % 2 === 0 ? b.token : b.tip, 2.4)} />
            ))}
            {rays(b.x, b.y, 12, b.r, b.r, b.r * 0.8).map((p, i) => (
              <circle key={i} cx={p.x2} cy={p.y2} r={i % 2 === 0 ? 2 : 1.4} style={fill(i % 2 === 0 ? b.tip : b.token)} />
            ))}
            <circle cx={b.x} cy={b.y} r="2.2" style={fill('mj-paper')} />
          </g>
        </g>
      ))}
    </>
  );
}
