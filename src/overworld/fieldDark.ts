/**
 * 暗さを 描く（fieldRender.ts から よぶ。UI の 下・タッチの 道の 上）。
 *  - MapDef.darkness（game/darkness.ts）: 暗さの 絵（画面と おなじ 大きさ）を こさ depth で ぬり、主人公と ともった 灯りの
 *    まわりを まるく けずって（destination-out）世界に かさねる。そのあと 灯りの にじみ・かべの 星・光の すじを 足す
 *  - MapDef.dark（体験版の 洞窟の 奥）: 主人公の まわりだけ 見える
 *  - 洞窟の テーマ: うすく 暗く
 */
import { H, W } from '../engine/screen';
import { traceBeam } from '../game/beam';
import { darkDepth, litLamps, viewRadius, DARK_DEFAULTS } from '../game/darkness';
import { timeBlend } from '../game/clock';
import type { DarkDef, MapDef } from '../world/types';
import type { FieldScene } from './field';
import { present, staticBlocked, tileAt } from './map';
import { hash, T, TILE } from './tiles';

let darkCanvas: HTMLCanvasElement | null = null;

/** px・py は 主人公の 画面の 位置（マスの 左上） */
export function drawDarkness(s: FieldScene, ctx: CanvasRenderingContext2D, def: MapDef, ox: number, oy: number, px: number, py: number, frame: number): void {
  const d = def.darkness;
  if (d) { drawDarkDef(s, ctx, d, ox, oy, px, py, frame); return; }
  if (def.dark) {
    const g = ctx.createRadialGradient(px + 16, py + 16, 40, px + 16, py + 16, 150);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.88)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  } else if (def.theme === 'cave') {
    ctx.fillStyle = 'rgba(10,6,20,0.18)';
    ctx.fillRect(0, 0, W, H);
  }
}

function drawDarkDef(s: FieldScene, ctx: CanvasRenderingContext2D, d: DarkDef, ox: number, oy: number, px: number, py: number, frame: number): void {
  const flags = s.game.save.flags;
  const k = darkDepth(d, s.time.minute, flags);
  const lamps = litLamps(d, flags);
  if (k > 0.01) {
    if (!darkCanvas) {
      darkCanvas = document.createElement('canvas');
      darkCanvas.width = W;
      darkCanvas.height = H;
    }
    const g = darkCanvas.getContext('2d')!;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, W, H);
    g.fillStyle = `rgba(4,6,18,${k.toFixed(3)})`;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'destination-out';
    const hole = (x: number, y: number, r: number, inner = 0.45) => {
      if (x + r < 0 || x - r > W || y + r < 0 || y - r > H) return;
      const gr = g.createRadialGradient(x, y, r * inner, x, y, r);
      gr.addColorStop(0, 'rgba(0,0,0,1)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    };
    // 主人公（すこし ゆらぐ 手もとの 灯り）
    const pr = viewRadius(d, flags) + Math.sin(frame / 23) * 1.5;
    hole(px + 16, py + 14, pr, 0.5);
    for (const l of lamps) hole(l.x * TILE + ox + 16, l.y * TILE + oy + 12, (l.r ?? DARK_DEFAULTS.lampR) + Math.sin(frame / 31 + l.x) * 2, 0.35);
    ctx.drawImage(darkCanvas, 0, 0);
  }
  // 灯りの にじみ（ともった 結晶の 色）
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const l of lamps) {
    const x = l.x * TILE + ox + 16;
    const y = l.y * TILE + oy + 8;
    const r = Math.round((l.small ? 14 : 26) + Math.sin(frame / 19 + l.y) * 2);
    if (x + r < 0 || x - r > W || y + r < 0 || y - r > H) continue;
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, hexA(l.color ?? '#a8e0ff', 0.45 * (0.4 + k)));
    gr.addColorStop(1, hexA(l.color ?? '#a8e0ff', 0));
    ctx.fillStyle = gr;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
  if (d.stars) drawStars(s, ctx, ox, oy, frame, k);
  for (const b of d.beams ?? []) {
    if (!present({ kind: 'trigger', x: 0, y: 0, script: async () => undefined, showIf: b.showIf, hideIf: b.hideIf }, flags)) continue;
    drawBeam(s, ctx, b, ox, oy, frame);
  }
}

/** 岩の かべ（X）の 結晶の 星。地上の 昼は 金いろに うすく、夜は あおく つよく またたく */
function drawStars(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number, k: number): void {
  const m = s.map;
  const w = timeBlend(s.time.minute);
  const nightK = w.night + w.evening * 0.5;
  const x0 = Math.max(0, Math.floor(-ox / TILE) - 1);
  const y0 = Math.max(0, Math.floor(-oy / TILE) - 1);
  const x1 = Math.min(m.w - 1, Math.ceil((W - ox) / TILE));
  const y1 = Math.min(m.h - 1, Math.ceil((H - oy) / TILE));
  const base = 0.35 + k * 0.6;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (tileAt(m, x, y) !== T.WALL) continue;
      for (let i = 0; i < 2; i++) {
        const h = hash(x, y, 71 + i);
        if (h > 0.55) continue;
        const sx = x * TILE + ox + Math.floor(hash(x, y, 91 + i) * 30) + 1;
        const sy = y * TILE + oy + Math.floor(hash(x, y, 111 + i) * 30) + 1;
        const tw = 0.5 + 0.5 * Math.sin(frame / (18 + h * 40) + h * 50);
        const a = Math.min(1, base * (0.35 + tw * 0.65));
        const big = h < 0.05;
        ctx.fillStyle = nightK > 0.5 ? `rgba(170,215,255,${a.toFixed(2)})` : `rgba(255,236,170,${(a * 0.8).toFixed(2)})`;
        ctx.fillRect(sx, sy, 1, 1);
        if (big && tw > 0.6) {
          ctx.fillRect(sx - 1, sy, 3, 1);
          ctx.fillRect(sx, sy - 1, 1, 3);
        }
      }
    }
  }
}

/** 光の すじ（まがる 所を つなぐ 線。ゆらめく 芯と にじみ） */
function drawBeam(s: FieldScene, ctx: CanvasRenderingContext2D, b: NonNullable<DarkDef['beams']>[number], ox: number, oy: number, frame: number): void {
  const flags = s.game.save.flags;
  const tr = traceBeam(b, flags, (x, y) => staticBlocked(s.map, x, y, flags));
  const pts = tr.points.map((p) => [p.x * TILE + ox + 16, p.y * TILE + oy + 12] as const);
  if (pts.length < 2) return;
  const color = b.color ?? '#bfefff';
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const path = () => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); };
  ctx.strokeStyle = hexA(color, 0.18);
  ctx.lineWidth = 12;
  path(); ctx.stroke();
  ctx.strokeStyle = hexA(color, 0.4 + 0.1 * Math.sin(frame / 7));
  ctx.lineWidth = 5;
  path(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  path(); ctx.stroke();
  // すじの 上を ながれる ひかりの つぶ
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const len = Math.hypot(bx - ax, by - ay);
    for (let t = (frame * 2) % 24; t < len; t += 24) {
      const f = t / len;
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillRect(Math.round(ax + (bx - ax) * f) - 1, Math.round(ay + (by - ay) * f) - 1, 2, 2);
    }
  }
  if (tr.hit) {
    const [tx, ty] = pts[pts.length - 1];
    const r = 22 + Math.sin(frame / 5) * 4;
    const gr = ctx.createRadialGradient(tx, ty, 0, tx, ty, r);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)');
    gr.addColorStop(1, hexA(color, 0));
    ctx.fillStyle = gr;
    ctx.fillRect(tx - r, ty - r, r * 2, r * 2);
  }
  ctx.restore();
}

function hexA(hex: string, a: number): string {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
}
