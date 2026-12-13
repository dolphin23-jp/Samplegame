/**
 * ずっと続く 演出: 状態異常の ループ（モンスターの そば）、天気の 画面効果、フィールドの 地面。
 * どれも 手続きで描く（毎フレームの new は しない。位置は 時間と番号の ハッシュで決める）。
 */
import type { MajorStatus, Terrain, Weather } from '../../data/schema';
import { H, W } from '../../engine/screen';
import { fxDef, fxImage } from './assets';
import { rgbOf, TERRAIN_COLORS } from './colors';
import type { Rect } from './player';

/** 0〜1 の 決まった乱数（n から） */
function hash(n: number): number {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ------------------------------------------------------------ 状態異常
/** まひの 火花が 出ているか（そのあいだ 絵が ぴくっと ゆれる） */
export function parJolt(t: number): boolean {
  return t % 84 < 12;
}

/**
 * 状態異常の ループを描く（どく: あわ、やけど: 火の粉、まひ: 火花、ねむり: Z、こおり: きらめき、こんらん: 星）。
 * r はモンスターの見える四角、side 1 は 右の あいて（頭の向きの目安）。
 */
export function drawStatusLoop(ctx: CanvasRenderingContext2D, st: MajorStatus | null, confused: boolean, r: Rect, t: number, side: number): void {
  if (st === 'psn' || st === 'tox') drawBubbles(ctx, r, t, st === 'tox');
  else if (st === 'brn') drawEmbers(ctx, r, t);
  else if (st === 'par') drawJolt(ctx, r, t);
  else if (st === 'slp') drawZs(ctx, r, t, side);
  else if (st === 'frz') drawGlints(ctx, r, t);
  if (confused) drawStars(ctx, r, t);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

function drawBubbles(ctx: CanvasRenderingContext2D, r: Rect, t: number, tox: boolean): void {
  const n = tox ? 6 : 4;
  const period = 72;
  for (let k = 0; k < n; k++) {
    const ph = t + k * Math.floor(period / n) * 1.7;
    const cyc = Math.floor(ph / period);
    const p = (ph % period) / period;
    const hx = hash(k * 131 + cyc * 17);
    const x = Math.round(r.x + r.w * (0.2 + 0.6 * hx) + Math.sin(ph / 9) * 2);
    const y = Math.round(r.y + r.h * (0.62 - 0.5 * p));
    const s = 2 + Math.floor(hash(k * 7 + cyc) * 3);
    if (p > 0.88) {
      // はじける
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = tox ? '#c070f0' : '#e0a0ff';
      ctx.fillRect(x - s - 1, y, 2, 1); ctx.fillRect(x + s, y, 2, 1);
      ctx.fillRect(x, y - s - 1, 1, 2); ctx.fillRect(x, y + s, 1, 2);
      continue;
    }
    ctx.globalAlpha = Math.min(1, p * 6) * 0.9;
    ctx.fillStyle = tox ? '#6a1c90' : '#9848c0';
    ctx.fillRect(x - s, y - s + 1, s * 2, s * 2 - 2);
    ctx.fillRect(x - s + 1, y - s, s * 2 - 2, s * 2);
    ctx.fillStyle = tox ? '#b050e0' : '#d088f0';
    ctx.fillRect(x - s + 1, y - s + 1, s * 2 - 2, s * 2 - 2);
    ctx.fillStyle = '#f8e0ff';
    ctx.fillRect(x - s + 1, y - s + 1, 1, 1);
  }
}

function drawEmbers(ctx: CanvasRenderingContext2D, r: Rect, t: number): void {
  const period = 54;
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 9; k++) {
    const ph = t + k * 11;
    const cyc = Math.floor(ph / period);
    const p = (ph % period) / period;
    const hx = hash(k * 53 + cyc * 29);
    const x = Math.round(r.x + r.w * (0.15 + 0.7 * hx) + Math.sin(ph / 6 + k) * 3);
    const y = Math.round(r.y + r.h * (0.85 - 0.7 * p));
    const flick = (t + k) % 6 < 3;
    ctx.globalAlpha = (1 - p) * 0.95;
    ctx.fillStyle = p < 0.3 ? '#fff0a0' : flick ? '#ffa040' : '#ff6020';
    const s = p < 0.4 ? 3 : p < 0.7 ? 2 : 1;
    ctx.fillRect(x, y, s, s + 1);
  }
  // 足元の ほのかな 赤み
  ctx.globalAlpha = 0.14 + Math.sin(t / 9) * 0.04;
  ctx.fillStyle = '#ff5020';
  ctx.beginPath();
  ctx.ellipse(r.x + r.w / 2, r.y + r.h * 0.9, r.w * 0.36, 8, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawJolt(ctx: CanvasRenderingContext2D, r: Rect, t: number): void {
  const ph = t % 84;
  if (ph >= 12) return;
  const img = fxImage('sparks');
  const def = fxDef('sparks');
  if (!img || !def) return;
  const fw = def.frame;
  const f = Math.min(def.frames - 1, 1 + Math.floor(ph / 3));
  const cyc = Math.floor(t / 84);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.85;
  const x = Math.round(r.x + r.w / 2 - fw / 2 + (hash(cyc) - 0.5) * r.w * 0.3);
  const y = Math.round(r.y + r.h * 0.5 - fw / 2 + (hash(cyc + 7) - 0.5) * r.h * 0.3);
  ctx.drawImage(img, f * fw, 0, fw, fw, x, y, fw, fw);
}

/** ドットの Z（大きさ s） */
function drawZ(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.fillRect(x, y, s, 2);
  ctx.fillRect(x, y + s - 2, s, 2);
  for (let i = 1; i < s - 2; i += 1) ctx.fillRect(x + s - 1 - Math.round((i * (s - 1)) / (s - 2)), y + i, 2, 1);
}

function drawZs(ctx: CanvasRenderingContext2D, r: Rect, t: number, side: number): void {
  const period = 96;
  const hx = side === 1 ? r.x + r.w * 0.3 : r.x + r.w * 0.7;
  for (let k = 0; k < 3; k++) {
    const ph = (t + k * 32) % period;
    const p = ph / period;
    const s = 6 + Math.round(p * 6);
    const x = Math.round(hx + (side === 1 ? -1 : 1) * (p * 26) + Math.sin(p * 7) * 3);
    const y = Math.round(r.y + 6 - p * 34);
    ctx.globalAlpha = p < 0.15 ? p / 0.15 : p > 0.75 ? (1 - p) / 0.25 : 1;
    ctx.fillStyle = '#303050';
    drawZ(ctx, x + 1, y + 1, s);
    ctx.fillStyle = '#f0f0ff';
    drawZ(ctx, x, y, s);
  }
}

function drawGlints(ctx: CanvasRenderingContext2D, r: Rect, t: number): void {
  for (let k = 0; k < 2; k++) {
    const ph = (t + k * 31) % 62;
    if (ph > 16) continue;
    const cyc = Math.floor((t + k * 31) / 62);
    const x = Math.round(r.x + r.w * (0.2 + 0.6 * hash(cyc * 11 + k)));
    const y = Math.round(r.y + r.h * (0.15 + 0.6 * hash(cyc * 23 + k)));
    const s = ph < 8 ? Math.round(ph / 2) + 1 : Math.round((16 - ph) / 2) + 1;
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - s, y, s * 2 + 1, 1);
    ctx.fillRect(x, y - s, 1, s * 2 + 1);
    ctx.fillStyle = '#c8f4ff';
    ctx.fillRect(x - 1, y - 1, 3, 3);
  }
}

function drawStars(ctx: CanvasRenderingContext2D, r: Rect, t: number): void {
  const cx = r.x + r.w / 2;
  const rx = Math.min(46, Math.max(24, r.w * 0.34));
  for (let k = 0; k < 3; k++) {
    const a = t * 0.07 + (k * Math.PI * 2) / 3;
    const x = Math.round(cx + Math.cos(a) * rx);
    const y = Math.round(r.y - 4 + Math.sin(a) * 7);
    ctx.globalAlpha = Math.sin(a) < 0 ? 0.7 : 1;
    // ふちどり → 黄色 → 白い しん
    ctx.fillStyle = '#7a5208';
    ctx.fillRect(x - 5, y - 1, 11, 4); ctx.fillRect(x - 1, y - 5, 4, 11);
    ctx.fillStyle = '#ffe050';
    ctx.fillRect(x - 4, y, 9, 2); ctx.fillRect(x, y - 4, 2, 9);
    ctx.fillRect(x - 1, y - 1, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, 2, 2);
  }
}

// ------------------------------------------------------------ 天気
/** 天気の 画面効果（はじまると だんだん 濃く、おわると だんだん うすく） */
export class WeatherFx {
  cur: Weather | null = null;
  k = 0;
  private shown: Weather | null = null;
  private glow: HTMLCanvasElement | null = null;
  private sandHaze: HTMLCanvasElement | null = null;
  private fogHaze: HTMLCanvasElement | null = null;
  private t = 0;

  set(w: Weather | null, instant = false): void {
    this.cur = w;
    if (w) this.shown = w;
    if (instant) this.k = w ? 1 : 0;
  }

  tick(): void {
    this.t++;
    if (this.cur && this.shown === this.cur) this.k = Math.min(1, this.k + 1 / 40);
    else {
      this.k = Math.max(0, this.k - 1 / 30);
      if (this.k === 0) this.shown = this.cur;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const w = this.shown;
    const k = this.k;
    if (!w || k <= 0.01) return;
    const t = this.t;
    if (w === 'rain') this.rain(ctx, t, k);
    else if (w === 'snow') this.snow(ctx, t, k);
    else if (w === 'sand') this.sand(ctx, t, k);
    else if (w === 'fog') this.fog(ctx, t, k);
    else this.sun(ctx, t, k);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  private rain(ctx: CanvasRenderingContext2D, t: number, k: number): void {
    // 空を くもらせる（明るい背景でも すじが 見えるように）
    ctx.globalAlpha = 0.3 * k;
    ctx.fillStyle = '#18264e';
    ctx.fillRect(-8, -8, W + 16, H + 16);
    // 遠くの すじ（細く みじかい）と 近くの すじ（太く ながい）。ななめに 段を つけて描く
    for (let layer = 0; layer < 2; layer++) {
      const n = layer ? 46 : 90;
      const len = layer ? 22 : 12;
      const vy = layer ? 15 : 10;
      ctx.globalAlpha = (layer ? 0.75 : 0.5) * k;
      ctx.fillStyle = layer ? '#e8f0ff' : '#b8ccf0';
      for (let i = 0; i < n; i++) {
        const sx = hash(i * 3 + layer * 999) * (W + 80);
        const sy = hash(i * 7 + layer * 555) * H;
        const x = Math.round((((sx - t * vy * 0.25) % (W + 80)) + W + 80) % (W + 80)) - 40;
        const y = Math.round((sy + t * vy) % (H + 40)) - 20;
        const q = len >> 2;
        for (let s = 0; s < 4; s++) ctx.fillRect(x - s, y + s * q, layer + 1, q);
      }
    }
    // 地面の しぶき
    ctx.globalAlpha = 0.8 * k;
    ctx.fillStyle = '#f0f6ff';
    for (let i = 0; i < 22; i++) {
      const ph = (t + i * 7) % 24;
      if (ph > 6) continue;
      const cyc = Math.floor((t + i * 7) / 24);
      const x = Math.round(hash(i * 13 + cyc * 3) * W);
      const y = Math.round(196 + hash(i * 17 + cyc * 5) * 150);
      const s = 1 + (ph >> 1);
      ctx.fillRect(x - s - 1, y - s, 1, 2);
      ctx.fillRect(x + s + 1, y - s, 1, 2);
      ctx.fillRect(x - 1, y - s - 1, 1, 1);
      ctx.fillRect(x + 1, y - s - 1, 1, 1);
    }
  }

  private snow(ctx: CanvasRenderingContext2D, t: number, k: number): void {
    // 空を すこし 灰色に（白い つぶが 見えるように）
    ctx.globalAlpha = 0.22 * k;
    ctx.fillStyle = '#5a6a88';
    ctx.fillRect(-8, -8, W + 16, H + 16);
    for (let layer = 0; layer < 3; layer++) {
      const n = [70, 44, 22][layer];
      const size = layer + 2;
      const vy = [0.6, 1.1, 1.8][layer];
      const a = [0.6, 0.85, 1][layer] * k;
      for (let i = 0; i < n; i++) {
        const sx = hash(i * 5 + layer * 777) * W;
        const sy = hash(i * 11 + layer * 333) * H;
        const x = Math.round((((sx + Math.sin((t + i * 37) / (30 + layer * 8)) * (10 + layer * 6) + t * 0.4) % W) + W) % W);
        const y = Math.round((sy + t * vy) % (H + 10)) - 5;
        // うすい かげ（右下）＋ 白い つぶ
        ctx.globalAlpha = a * 0.45;
        ctx.fillStyle = '#6878a0';
        ctx.fillRect(x + 1, y + 1, size, size);
        ctx.globalAlpha = a;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x, y, size, size);
      }
    }
  }

  private sand(ctx: CanvasRenderingContext2D, t: number, k: number): void {
    if (!this.sandHaze) this.sandHaze = makeSandHaze();
    // 砂の もや（よこに 流れる）
    const off = Math.round((t * 3) % W);
    ctx.globalAlpha = k;
    ctx.drawImage(this.sandHaze, -off, 0);
    ctx.drawImage(this.sandHaze, W - off, 0);
    // 砂つぶ
    for (let layer = 0; layer < 2; layer++) {
      const n = layer ? 60 : 110;
      const vx = layer ? 12 : 7;
      ctx.globalAlpha = (layer ? 0.9 : 0.7) * k;
      ctx.fillStyle = layer ? '#e8c888' : '#b08850';
      for (let i = 0; i < n; i++) {
        const sx = hash(i * 9 + layer * 444) * W;
        const sy = hash(i * 13 + layer * 222) * H;
        const x = Math.round((sx + t * vx) % (W + 20)) - 10;
        const y = Math.round((sy + t * (0.8 + layer) + Math.sin((t + i * 13) / 12) * 4) % H);
        ctx.fillRect(x, y, layer ? 6 : 3, layer ? 2 : 1);
      }
    }
  }

  /** 霧（本編）: 白い もやを 2 枚 ゆっくり 逆に ながして かさねる */
  private fog(ctx: CanvasRenderingContext2D, t: number, k: number): void {
    if (!this.fogHaze) this.fogHaze = makeFogHaze();
    ctx.globalAlpha = 0.18 * k;
    ctx.fillStyle = '#e8eef4';
    ctx.fillRect(-8, -8, W + 16, H + 16);
    const a = Math.round((t * 0.5) % W);
    const b = Math.round((t * 0.3) % W);
    ctx.globalAlpha = 0.85 * k;
    ctx.drawImage(this.fogHaze, -a, 0);
    ctx.drawImage(this.fogHaze, W - a, 0);
    ctx.globalAlpha = 0.5 * k;
    ctx.drawImage(this.fogHaze, b - W, 40);
    ctx.drawImage(this.fogHaze, b, 40);
  }

  private sun(ctx: CanvasRenderingContext2D, t: number, k: number): void {
    if (!this.glow) this.glow = makeSunGlow();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = (0.55 + Math.sin(t / 40) * 0.08) * k;
    ctx.drawImage(this.glow, 0, 0);
    // 左上から さしこむ 光の すじ（ゆっくり まわる）
    ctx.fillStyle = '#fff0c0';
    for (let i = 0; i < 5; i++) {
      const a = 0.25 + i * 0.22 + Math.sin(t / 90 + i * 1.7) * 0.05;
      const wdt = 0.035 + hash(i) * 0.03;
      ctx.globalAlpha = (0.05 + 0.035 * Math.sin(t / 26 + i * 2)) * k;
      ctx.beginPath();
      ctx.moveTo(-20, -20);
      ctx.lineTo(-20 + Math.cos(a - wdt) * 900, -20 + Math.sin(a - wdt) * 900);
      ctx.lineTo(-20 + Math.cos(a + wdt) * 900, -20 + Math.sin(a + wdt) * 900);
      ctx.closePath();
      ctx.fill();
    }
    // レンズの 光の 玉
    for (let i = 0; i < 3; i++) {
      const p = 0.35 + i * 0.18;
      ctx.globalAlpha = 0.07 * k;
      ctx.beginPath();
      ctx.arc(W * p, H * p * 0.9, 10 + i * 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function makeSunGlow(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(0, 0, 10, 0, 0, W * 0.9);
  grd.addColorStop(0, 'rgba(255,236,170,0.75)');
  grd.addColorStop(0.35, 'rgba(255,200,110,0.28)');
  grd.addColorStop(1, 'rgba(255,170,80,0.04)');
  g.fillStyle = grd;
  g.fillRect(0, 0, W, H);
  return c;
}

function makeSandHaze(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = 'rgba(190,140,74,0.3)';
  g.fillRect(0, 0, W, H);
  // よこに のびた 濃いすじ（左右が つながるように）
  for (let i = 0; i < 9; i++) {
    const y = hash(i * 41) * H;
    const h = 18 + hash(i * 43) * 40;
    const x = hash(i * 47) * W;
    const w = 160 + hash(i * 53) * 240;
    g.fillStyle = `rgba(200,150,80,${(0.12 + hash(i * 59) * 0.14).toFixed(3)})`;
    for (const dx of [-W, 0, W]) {
      g.beginPath();
      g.ellipse(x + dx, y, w / 2, h / 2, 0, 0, Math.PI * 2);
      g.fill();
    }
  }
  return c;
}

function makeFogHaze(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  // よこに 長い 白い もやの かたまり（左右が つながるように）
  for (let i = 0; i < 12; i++) {
    const y = H * 0.15 + hash(i * 61) * H * 0.8;
    const h = 24 + hash(i * 67) * 46;
    const x = hash(i * 71) * W;
    const w = 180 + hash(i * 73) * 260;
    g.fillStyle = `rgba(236,242,248,${(0.14 + hash(i * 79) * 0.16).toFixed(3)})`;
    for (const dx of [-W, 0, W]) {
      g.beginPath();
      g.ellipse(x + dx, y, w / 2, h / 2, 0, 0, Math.PI * 2);
      g.fill();
    }
  }
  return c;
}

// ------------------------------------------------------------ フィールド（地面）
/** 地面の上の 帯（地平線 HORIZON=186 の すこし上から 画面の下まで） */
const GROUND_Y = 176;

/** フィールドの 地面（はった側の 足元から ひろがる） */
export class TerrainFx {
  cur: Terrain | null = null;
  private shown: Terrain | null = null;
  private k = 0;
  private fade = 1;
  private ox = W / 2;
  private oy = 280;
  private t = 0;
  private base = new Map<Terrain, HTMLCanvasElement>();
  private mist: HTMLCanvasElement | null = null;

  /** x, y は ひろがりはじめる所（はった モンスターの 足元） */
  set(tr: Terrain | null, x = W / 2, y = 280, instant = false): void {
    if (tr) {
      this.shown = tr;
      this.ox = x;
      this.oy = y;
      this.k = instant ? 1 : 0;
      this.fade = 1;
    }
    this.cur = tr;
  }

  tick(): void {
    this.t++;
    if (this.cur) this.k = Math.min(1, this.k + 1 / 45);
    else if (this.shown) {
      this.fade = Math.max(0, this.fade - 1 / 30);
      if (this.fade === 0) this.shown = null;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const tr = this.shown;
    if (!tr) return;
    let base = this.base.get(tr);
    if (!base) { base = makeTerrainBase(tr); this.base.set(tr, base); }
    const k = this.k;
    const t = this.t;
    ctx.save();
    if (k < 1) {
      // はった 足元から だ円に ひろがる
      ctx.beginPath();
      ctx.ellipse(this.ox, this.oy, 40 + k * 760, 12 + k * 260, 0, 0, Math.PI * 2);
      ctx.clip();
    }
    ctx.globalAlpha = this.fade * (0.88 + Math.sin(t / 30) * 0.12);
    ctx.drawImage(base, 0, GROUND_Y);
    ctx.globalAlpha = this.fade;
    if (tr === 'electric') this.electric(ctx, t);
    else if (tr === 'grassy') this.grassy(ctx, t);
    else if (tr === 'psychic') this.psychic(ctx, t);
    else this.misty(ctx, t);
    ctx.restore();
  }

  private electric(ctx: CanvasRenderingContext2D, t: number): void {
    // 地面を はしる 光の線
    const y = GROUND_Y + ((t * 2) % (H - GROUND_Y));
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#ffe860';
    ctx.globalAlpha = 0.18 * this.fade;
    ctx.fillRect(0, y, W, 2);
    // ぱちぱち はぜる 火花
    ctx.globalAlpha = 0.9 * this.fade;
    for (let i = 0; i < 14; i++) {
      const ph = (t + i * 11) % 40;
      if (ph > 7) continue;
      const cyc = Math.floor((t + i * 11) / 40);
      let x = Math.round(hash(i * 19 + cyc * 7) * W);
      let yy = Math.round(GROUND_Y + 14 + hash(i * 23 + cyc * 3) * 100);
      ctx.fillStyle = ph < 3 ? '#ffffff' : '#ffe050';
      for (let s = 0; s < 4; s++) {
        const dx = (s % 2 ? 1 : -1) * (2 + (hash(i + s + cyc) * 3 | 0));
        ctx.fillRect(Math.min(x, x + dx), yy, Math.abs(dx) + 1, 1);
        x += dx;
        yy -= 2;
        ctx.fillRect(x, yy, 1, 2);
      }
    }
  }

  private grassy(ctx: CanvasRenderingContext2D, t: number): void {
    // 花粉と 若葉が ふわりと のぼる
    for (let i = 0; i < 14; i++) {
      const ph = (t + i * 17) % 120;
      const cyc = Math.floor((t + i * 17) / 120);
      const p = ph / 120;
      const x = Math.round(hash(i * 7 + cyc * 13) * W + Math.sin((t + i * 20) / 18) * 6);
      const y = Math.round(GROUND_Y + 110 - p * 120);
      ctx.globalAlpha = Math.sin(Math.PI * p) * 0.8 * this.fade;
      ctx.fillStyle = i % 3 ? '#a8f080' : '#f8f0a0';
      ctx.fillRect(x, y, 2, i % 3 ? 1 : 2);
    }
  }

  private psychic(ctx: CanvasRenderingContext2D, t: number): void {
    ctx.strokeStyle = '#ff90d8';
    ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      const p = ((t + i * 60) % 120) / 120;
      ctx.globalAlpha = (1 - p) * 0.35 * this.fade;
      ctx.beginPath();
      ctx.ellipse(W / 2, 252, 40 + p * 360, 10 + p * 80, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const ph = (t + i * 23) % 70;
      if (ph > 20) continue;
      const cyc = Math.floor((t + i * 23) / 70);
      const x = Math.round(hash(i * 3 + cyc * 7) * W);
      const y = Math.round(GROUND_Y + 10 + hash(i * 5 + cyc * 11) * 100);
      ctx.globalAlpha = Math.sin((Math.PI * ph) / 20) * 0.8 * this.fade;
      ctx.fillStyle = '#ffd0f0';
      ctx.fillRect(x - 2, y, 5, 1);
      ctx.fillRect(x, y - 2, 1, 5);
    }
  }

  private misty(ctx: CanvasRenderingContext2D, t: number): void {
    if (!this.mist) this.mist = makeMistPuff();
    const m = this.mist;
    for (let i = 0; i < 7; i++) {
      const x = ((hash(i * 31) * (W + m.width) + t * (0.3 + hash(i) * 0.4)) % (W + m.width)) - m.width;
      const y = GROUND_Y + 4 + hash(i * 37) * 90;
      ctx.globalAlpha = (0.35 + Math.sin((t + i * 40) / 50) * 0.12) * this.fade;
      ctx.drawImage(m, Math.round(x), Math.round(y));
    }
  }
}

function makeTerrainBase(tr: Terrain): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H - GROUND_Y;
  const g = c.getContext('2d')!;
  const ch = c.height;
  const [r, gg, b] = rgbOf(TERRAIN_COLORS[tr]);
  // 地面ぜんたいに 色（奥は うすく、手前は こく）
  const grd = g.createLinearGradient(0, 0, 0, ch);
  // 見えるのは メッセージ枠より上（VIS まで）なので そこで 十分 こくする
  grd.addColorStop(0, `rgba(${r},${gg},${b},0)`);
  grd.addColorStop(0.05, `rgba(${r},${gg},${b},0.4)`);
  grd.addColorStop(0.5, `rgba(${r},${gg},${b},0.5)`);
  grd.addColorStop(1, `rgba(${r},${gg},${b},0.52)`);
  g.fillStyle = grd;
  g.fillRect(0, 0, W, ch);
  // 地平線の きわを 光らせて「場が はられた」ことを はっきり
  g.fillStyle = `rgba(${Math.min(255, r + 60)},${Math.min(255, gg + 60)},${Math.min(255, b + 60)},0.55)`;
  g.fillRect(0, 2, W, 1);
  g.fillStyle = `rgba(${r},${gg},${b},0.35)`;
  g.fillRect(0, 3, W, 2);
  /** 模様は 見える帯（地平線〜メッセージ枠）に あつめる */
  const VIS = 118;
  /** 奥ほど 小さく（0.35〜1） */
  const depth = (y: number): number => 0.35 + 0.65 * Math.min(1, y / VIS);
  if (tr === 'grassy') {
    // 草の房と 小さな花（こい かげ＋明るい 葉先で 草原の上でも 見える）
    for (let i = 0; i < 240; i++) {
      const y = Math.round(8 + hash(i * 5 + 2) ** 0.7 * VIS);
      const x = Math.round(hash(i * 3 + 1) * W);
      const k = depth(y);
      const h = Math.max(3, Math.round(11 * k));
      const sp = Math.max(1, Math.round(3 * k));
      g.fillStyle = 'rgba(24,96,40,0.85)';
      g.fillRect(x, y - h, Math.max(1, Math.round(2 * k)), h);
      g.fillRect(x - sp, y - h + 2, 1, h - 2);
      g.fillRect(x + sp, y - h + 1, 1, h - 1);
      g.fillStyle = 'rgba(176,255,110,0.95)';
      g.fillRect(x, y - h, 1, Math.max(1, h >> 1));
      g.fillRect(x - sp, y - h + 2, 1, Math.max(1, h >> 2));
      g.fillRect(x + sp, y - h + 1, 1, Math.max(1, h >> 2));
      if (i % 6 === 0) {
        const s2 = Math.max(2, Math.round(5 * k));
        g.fillStyle = i % 12 ? 'rgba(255,246,150,1)' : 'rgba(255,160,210,1)';
        g.fillRect(x - (s2 >> 1), y - h - s2, s2, s2);
        g.fillStyle = 'rgba(255,255,255,0.9)';
        g.fillRect(x - (s2 >> 1), y - h - s2, Math.max(1, s2 >> 1), 1);
      }
    }
  } else if (tr === 'electric') {
    // 地面を はしる 回路のような 光の線（こはく色の ふち → 光 → 白い しん）
    const fills = ['rgba(150,90,0,0.55)', 'rgba(255,200,30,0.7)', 'rgba(255,252,210,1)'];
    for (let pass = 0; pass < 3; pass++) {
      g.fillStyle = fills[pass];
      for (let i = 0; i < 18; i++) {
        let y = Math.round(10 + hash(i * 11) ** 0.8 * VIS);
        let x = Math.round(hash(i * 7) * W) - 40;
        const k = depth(y);
        const core = Math.max(1, Math.round(2 * k));
        const t = pass === 2 ? core : pass === 1 ? core + 2 * Math.max(1, Math.round(2 * k)) : core + 2 * Math.max(2, Math.round(3 * k));
        const o = (t - core) >> 1;
        for (let sgm = 0; sgm < 6; sgm++) {
          const len = Math.round((18 + hash(i * 13 + sgm) * 50) * k);
          g.fillRect(x - o, y - o, len + o * 2, t);
          x += len;
          const d = Math.round((hash(i * 17 + sgm) < 0.5 ? -8 : 8) * k);
          g.fillRect(x - o, Math.min(y, y + d) - o, t, Math.abs(d) + t);
          y += d;
        }
        if (pass === 2) {
          // はしの 光の点
          g.fillRect(x - 2, y - 2, 4 + core, 4 + core);
        }
      }
    }
  } else if (tr === 'psychic') {
    // 足元から ひろがる 輪（奥行きの ある だ円）
    for (let i = 1; i <= 6; i++) {
      g.strokeStyle = `rgba(255,${120 + i * 12},230,${(0.75 - i * 0.07).toFixed(2)})`;
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(W / 2, VIS * 0.62, i * 70, i * 17, 0, 0, Math.PI * 2);
      g.stroke();
    }
  } else {
    // うすい もやの かたまり
    for (let i = 0; i < 46; i++) {
      const y = 8 + hash(i * 5) * (VIS + 30);
      const k = depth(y);
      g.fillStyle = 'rgba(255,236,248,0.3)';
      g.beginPath();
      g.ellipse(hash(i * 3) * W, y, (30 + hash(i * 7) * 60) * k, (6 + hash(i * 9) * 8) * k, 0, 0, Math.PI * 2);
      g.fill();
    }
  }
  return c;
}

function makeMistPuff(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 180;
  c.height = 50;
  const g = c.getContext('2d')!;
  g.translate(90, 25);
  g.scale(1, 50 / 180);
  const grd = g.createRadialGradient(0, 0, 4, 0, 0, 90);
  grd.addColorStop(0, 'rgba(255,236,248,0.9)');
  grd.addColorStop(1, 'rgba(255,236,248,0)');
  g.fillStyle = grd;
  g.beginPath();
  g.arc(0, 0, 90, 0, Math.PI * 2);
  g.fill();
  return c;
}
