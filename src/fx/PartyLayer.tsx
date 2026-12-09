import { useEffect, useRef } from 'react';
import { burst, duration, fade, onParty, PALETTE, place, type Particle, type PartyKind, type Point } from './party';
import s from './PartyLayer.module.css';
import { rng } from './random';

interface Live {
  /** 시작한 때(performance.now) */
  start: number;
  end: number;
  particles: Particle[];
}

/** 한꺼번에 그리는 효과의 수. 빠르게 이어 맞혀도 조각이 끝없이 쌓이지 않게 한다 */
const MAX_LIVE = 4;

function drawParticle(ctx: CanvasRenderingContext2D, p: Particle, ms: number, colors: string[], at: Point, before: Point) {
  if (!place(p, ms, at)) return;
  const color = colors[p.color] ?? colors[0] ?? '';
  ctx.globalAlpha = fade(p, ms);
  if (p.shape === 'dot' || p.shape === 'streak') {
    // 불꽃과 불줄기는 조금 전의 자리에서 지금 자리까지 꼬리를 긋는다
    const tail = p.shape === 'streak' ? 70 : 45;
    if (!place(p, Math.max(p.born, ms - tail), before)) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = p.size;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(before.x, before.y);
    ctx.lineTo(at.x, at.y);
    ctx.stroke();
    return;
  }
  const t = (ms - p.born) / 1000;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(p.spin + p.spinV * t);
  ctx.fillStyle = color;
  if (p.shape === 'rect') {
    // 종이가 뒤집히는 것처럼 세로로 납작해졌다 펴진다
    ctx.scale(1, Math.cos(p.spin + t * 7));
    ctx.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6);
  } else if (p.shape === 'petal') {
    const r = p.size / 2;
    ctx.scale(1, 0.6 + 0.4 * Math.cos(p.spin + t * 3));
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r, -r * 0.9, r * 0.9, r * 0.6, 0, r);
    ctx.bezierCurveTo(-r * 0.9, r * 0.6, -r, -r * 0.9, 0, -r);
    ctx.fill();
  } else {
    const r = p.size / 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const d = i % 2 === 0 ? r : r * 0.45;
      if (i === 0) ctx.moveTo(Math.cos(a) * d, Math.sin(a) * d);
      else ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * 축하 효과를 그리는 판. 화면 전체를 덮는 캔버스 하나이고 누르는 것을 막지 않는다. (최종계획서 19.4)
 * fireParty()가 부르면 조각을 만들고, 조각이 살아 있는 동안만 한 개의 시계(requestAnimationFrame)로 그린다.
 * "움직임 줄이기"를 켠 기기에서는 그리지 않는다.
 * @param still 개발용. 이 값(ms)의 장면 하나를 그리고 멈춘다(#/mj/quiz/m13-1?fx=900)
 */
export function PartyLayer({ still }: { still?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const style = getComputedStyle(document.documentElement);
    const colors = PALETTE.map((name) => style.getPropertyValue(name).trim());
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const at: Point = { x: 0, y: 0 };
    const before: Point = { x: 0, y: 0 };
    let live: Live[] = [];
    let raf = 0;
    let w = 0;
    let h = 0;

    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const one of live) for (const p of one.particles) drawParticle(ctx, p, now - one.start, colors, at, before);
      ctx.globalAlpha = 1;
    };

    if (still !== undefined) {
      fit();
      live = [{ start: 0, end: Infinity, particles: burst('combo', w, h, rng(7)) }];
      draw(still);
      return;
    }

    const frame = (now: number) => {
      live = live.filter((one) => now < one.end);
      draw(now);
      raf = live.length > 0 ? requestAnimationFrame(frame) : 0;
    };

    const off = onParty((kind: PartyKind | 'stop', where?: Point) => {
      if (kind === 'stop') {
        // 다음 장면에서 판을 지우고 시계가 멈춘다
        live = [];
        return;
      }
      if (calm.matches) return;
      if (live.length === 0) fit();
      const particles = burst(kind, w, h, rng((Math.random() * 0x100000000) >>> 0), where);
      const start = performance.now();
      live = [...live.slice(-(MAX_LIVE - 1)), { start, end: start + duration(particles), particles }];
      if (!raf) raf = requestAnimationFrame(frame);
    });
    window.addEventListener('resize', fit);
    return () => {
      off();
      window.removeEventListener('resize', fit);
      cancelAnimationFrame(raf);
    };
  }, [still]);

  return <canvas ref={ref} className={s.layer} aria-hidden="true" data-party={still === undefined ? 'live' : 'still'} />;
}
