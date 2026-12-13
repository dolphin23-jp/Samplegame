/**
 * フィールドの 天気の 見た目（粒と 画面全体の 色）。どの 天気かは FieldScene.weather
 * （イベントの setWeather → マップの weather → エリアの 日ごとの 天気。overworld/fieldTime.ts）が きめる。
 *
 * - drawWeather: 時間帯の 色（fieldLight.ts）の 前に 描く もの（あめ・ゆき・すな・くもりの 影・きり・ふぶきの もや）。
 *   夜は この上から 暗くなる。
 * - drawWeatherAfter: 時間帯の 色の あとに 描く もの（夜の オーロラ・あらしの いなびかり）。
 * 体験版の あめ・ゆき・すなあらし・ひざしの 見た目は かえない。
 */
import { H, W } from '../engine/screen';
import type { WeatherKind } from '../game/weather';

export type FieldWeather = Exclude<WeatherKind, 'clear'>;

/** 天気の 粒（画面の ドット。v は 速さ、s は 粒ごとの ばらつき 0〜1） */
export interface WeatherParticle { x: number; y: number; v: number; s: number }

/** いなびかり（あらし）の ようす。flash は 1 → 0 へ へる、next は つぎの いなびかりまでの フレーム */
export interface WeatherFx { flash: number; next: number }

export function newWeatherFx(): WeatherFx {
  return { flash: 0, next: 300 };
}

/** 天気ごとの 粒の 数 */
const COUNT: Partial<Record<FieldWeather, number>> = { rain: 90, snow: 70, sand: 60, storm: 170, blizzard: 220 };

/** 毎フレーム: 粒を 足して 動かす（粒の ない 天気なら 空にする）。fx は あらしの いなびかり */
export function updateWeather(particles: WeatherParticle[], w: FieldWeather | null, frame: number, fx?: WeatherFx): void {
  if (fx) updateFx(fx, w);
  const want = w ? COUNT[w] ?? 0 : 0;
  if (!want) { particles.length = 0; return; }
  if (particles.length > want) particles.length = want;
  while (particles.length < want) {
    particles.push({ x: Math.random() * (W + 80), y: Math.random() * H, v: 0.6 + Math.random() * 0.8, s: Math.random() });
  }
  for (const pt of particles) {
    if (w === 'rain') { pt.x -= 2 * pt.v; pt.y += 9 * pt.v; }
    else if (w === 'storm') { pt.x -= 4.5 * pt.v; pt.y += 12 * pt.v; }
    else if (w === 'snow') { pt.x += Math.sin((frame + pt.s * 100) / 30) * 0.5 - 0.2; pt.y += 0.9 * pt.v; }
    else if (w === 'blizzard') { pt.x -= 4 + 3 * pt.v + Math.sin((frame + pt.s * 80) / 14); pt.y += 1.6 * pt.v; }
    else { pt.x -= 6 * pt.v; pt.y += 1.2 * pt.v; }
    if (pt.y > H + 4 || pt.x < -10) {
      // ふぶきは 横から ふきこむので 右の はしからも 出す
      if (w === 'blizzard' && pt.s < 0.6) { pt.x = W + Math.random() * 40; pt.y = Math.random() * H; }
      else { pt.x = Math.random() * (W + 80); pt.y = -8; }
    }
  }
}

function updateFx(fx: WeatherFx, w: FieldWeather | null): void {
  if (fx.flash > 0) fx.flash = Math.max(0, fx.flash - 0.06);
  if (w !== 'storm') { fx.flash = 0; return; }
  if (--fx.next > 0) return;
  fx.flash = 1;
  fx.next = 240 + Math.floor(Math.random() * 420);
}

/** 時間帯の 色の 前に 描く 天気（frame は くもりの 影・きりの ながれ に つかう） */
export function drawWeather(ctx: CanvasRenderingContext2D, w: FieldWeather | null, particles: readonly WeatherParticle[], frame = 0): void {
  if (w === 'rain') {
    ctx.fillStyle = 'rgba(40,60,90,0.18)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(200,220,255,0.55)';
    for (const p of particles) ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 7);
  } else if (w === 'snow') {
    ctx.fillStyle = 'rgba(220,230,255,0.08)';
    ctx.fillRect(0, 0, W, H);
    for (const p of particles) {
      ctx.fillStyle = '#ffffff';
      const s = p.s > 0.7 ? 2 : 1;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), s, s);
    }
  } else if (w === 'sand') {
    ctx.fillStyle = 'rgba(200,160,90,0.2)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(230,200,140,0.6)';
    for (const p of particles) ctx.fillRect(Math.round(p.x), Math.round(p.y), 3, 1);
  } else if (w === 'sun') {
    ctx.fillStyle = 'rgba(255,220,140,0.08)';
    ctx.fillRect(0, 0, W, H);
  } else if (w === 'cloudy') {
    ctx.fillStyle = 'rgba(40,48,64,0.16)';
    ctx.fillRect(0, 0, W, H);
    drawDrift(ctx, cloudShadows(), frame * 0.25, frame * 0.08, 1);
  } else if (w === 'storm') {
    ctx.fillStyle = 'rgba(20,28,48,0.36)';
    ctx.fillRect(0, 0, W, H);
    drawDrift(ctx, cloudShadows(), frame * 0.7, frame * 0.2, 1);
    ctx.fillStyle = 'rgba(190,210,240,0.6)';
    for (const p of particles) ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s > 0.8 ? 2 : 1, p.s > 0.5 ? 12 : 9);
    // 地面で はねる しぶき（すこしだけ）
    ctx.fillStyle = 'rgba(210,225,250,0.45)';
    for (let i = 0; i < particles.length; i += 6) {
      const p = particles[i];
      if (p.y > H * 0.3 && (frame + i) % 9 < 2) ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) + 10, 3, 1);
    }
  } else if (w === 'blizzard') {
    ctx.fillStyle = 'rgba(225,232,248,0.22)';
    ctx.fillRect(0, 0, W, H);
    drawDrift(ctx, fogLayer(), frame * 2.2, 0, 0.35);
    for (const p of particles) {
      // 横に ながれる ので すこし 横長（大きい 粒は 3×2）
      ctx.fillStyle = p.s > 0.5 ? '#ffffff' : 'rgba(255,255,255,0.8)';
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s > 0.75 ? 3 : 2, p.s > 0.4 ? 2 : 1);
    }
    // 視界が すこし せまい（はしが しろい）
    ctx.globalAlpha = 0.55;
    ctx.drawImage(edgeVeil(), 0, 0);
    ctx.globalAlpha = 1;
  } else if (w === 'fog') {
    ctx.fillStyle = 'rgba(220,226,232,0.16)';
    ctx.fillRect(0, 0, W, H);
    drawDrift(ctx, fogLayer(), frame * 0.3, frame * 0.05, 0.55);
    drawDrift(ctx, fogLayer(), -frame * 0.18 + 300, 140, 0.4);
    ctx.drawImage(edgeVeil(), 0, 0);
  }
}

/** 時間帯の 色の あとに 描く 天気（night は よるの 濃さ 0〜1。オーロラは 夜だけ） */
export function drawWeatherAfter(ctx: CanvasRenderingContext2D, w: FieldWeather | null, frame: number, fx: WeatherFx | undefined, night: number): void {
  if (w === 'aurora' && night > 0.01) drawAurora(ctx, frame, night);
  if (fx && fx.flash > 0) {
    // 2 回 ちらつく いなびかり
    const f = fx.flash;
    const a = f > 0.8 ? 0.55 : f > 0.68 ? 0.1 : f > 0.5 ? 0.42 * (f - 0.5) / 0.18 + 0.1 : 0.12 * f;
    ctx.fillStyle = `rgba(235,240,255,${a.toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
}

// ------------------------------------------------------------ 絵（はじめて つかう ときに 作って とっておく）
/** 0〜1 の きまった 乱数（絵を つくる とき 用。毎回 おなじ 形） */
function seeded(seed: number): () => number {
  let x = seed >>> 0;
  return () => {
    x = (x + 0x6d2b79f5) >>> 0;
    let t = Math.imul(x ^ (x >>> 15), 1 | x);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

/** 画面と おなじ 大きさの 絵を、ずらしながら しきつめて 描く（右・下へ ながれる） */
function drawDrift(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, dx: number, dy: number, alpha: number): void {
  const w = img.width;
  const h = img.height;
  const x0 = ((Math.round(dx) % w) + w) % w;
  const y0 = ((Math.round(dy) % h) + h) % h;
  ctx.globalAlpha = alpha;
  for (let y = y0 - h; y < H; y += h) for (let x = x0 - w; x < W; x += w) ctx.drawImage(img, x, y);
  ctx.globalAlpha = 1;
}

/** やわらかい まるい かたまりを ちらす（つなぎ目が 見えないように 上下左右に まわりこませる） */
function blobs(g: CanvasRenderingContext2D, w: number, h: number, n: number, rMin: number, rMax: number, color: string, seed: number, squash = 1): void {
  const rnd = seeded(seed);
  for (let i = 0; i < n; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = rMin + rnd() * (rMax - rMin);
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
      const cx = x + ox;
      const cy = y + oy;
      if (cx + r < 0 || cx - r > w || cy + r * squash < 0 || cy - r * squash > h) continue;
      g.save();
      g.translate(cx, cy);
      g.scale(1, squash);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
      gr.addColorStop(0, color);
      gr.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
      g.fillStyle = gr;
      g.fillRect(-r, -r, r * 2, r * 2);
      g.restore();
    }
  }
}

let clouds: HTMLCanvasElement | null = null;
/** 雲の 影（くもり・あらし）。地面に おちる 暗い かたまり */
function cloudShadows(): HTMLCanvasElement {
  if (clouds) return clouds;
  const [c, g] = canvas(W, H);
  blobs(g, W, H, 7, 70, 130, 'rgba(10,16,30,0.3)', 11, 0.6);
  blobs(g, W, H, 10, 30, 60, 'rgba(10,16,30,0.16)', 23, 0.7);
  clouds = c;
  return c;
}

let fog: HTMLCanvasElement | null = null;
/** きりの 層（しろい かたまり。ふぶきの もやにも つかう） */
function fogLayer(): HTMLCanvasElement {
  if (fog) return fog;
  const [c, g] = canvas(W, H);
  blobs(g, W, H, 9, 90, 160, 'rgba(236,240,244,0.5)', 37, 0.45);
  blobs(g, W, H, 14, 40, 80, 'rgba(240,244,248,0.35)', 53, 0.5);
  fog = c;
  return c;
}

let veil: HTMLCanvasElement | null = null;
/** 画面の はしほど しろい（きり・ふぶきの 遠く） */
function edgeVeil(): HTMLCanvasElement {
  if (veil) return veil;
  const [c, g] = canvas(W, H);
  const gr = g.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, W * 0.62);
  gr.addColorStop(0, 'rgba(232,236,242,0)');
  gr.addColorStop(0.55, 'rgba(232,236,242,0.28)');
  gr.addColorStop(1, 'rgba(232,236,242,0.72)');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  veil = c;
  return c;
}

let aurora: HTMLCanvasElement | null = null;
/**
 * オーロラの 幕（画面の 上。うねる 下の はしから 上へ のびる 光の すじ）。
 * すじ（数ドットごとの 明るさの むら）を 横に ならべ、下の はしが いちばん 明るい みどり、上ほど あおむらさきで きえる
 */
function auroraBand(): HTMLCanvasElement {
  if (aurora) return aurora;
  const bh = 130;
  const [c, g] = canvas(W, bh);
  const rnd = seeded(71);
  // すじの むら（となりと すこし まぜて、2〜5 ドットの 太さに する）
  const ray: number[] = [];
  let v = 0.5;
  for (let x = 0; x < W; x++) {
    if (x % 2 === 0) v = v * 0.45 + rnd() * 0.55;
    ray.push(v);
  }
  for (let x = 0; x < W; x++) {
    const t = (x / W) * Math.PI * 2;
    // 幕の 下の はし（うねり）・のびる 高さ・幕の こさ（ところどころ うすい）
    const bottom = 78 + 16 * Math.sin(t * 2 + 0.6) + 7 * Math.sin(t * 5 + 1.3);
    const height = 44 + 18 * Math.sin(t * 3 + 2.0) + 8 * Math.sin(t * 7 + 0.5);
    const env = Math.max(0, 0.6 + 0.4 * Math.sin(t * 2 + 2.4) + 0.25 * Math.sin(t * 6 + 0.9));
    const k = Math.min(1, env * (0.35 + 0.65 * ray[x]));
    if (k < 0.03) continue;
    const top = bottom - height;
    const gr = g.createLinearGradient(0, top, 0, bottom + 6);
    gr.addColorStop(0, 'rgba(140,90,220,0)');
    gr.addColorStop(0.4, `rgba(90,150,230,${(0.22 * k).toFixed(3)})`);
    gr.addColorStop(0.8, `rgba(80,235,160,${(0.55 * k).toFixed(3)})`);
    gr.addColorStop(0.93, `rgba(180,255,215,${(0.8 * k).toFixed(3)})`);
    gr.addColorStop(1, 'rgba(80,235,160,0)');
    g.fillStyle = gr;
    g.fillRect(x, Math.max(0, Math.floor(top)), 1, Math.ceil(bottom + 6 - Math.max(0, top)));
  }
  aurora = c;
  return c;
}

/** 夜の オーロラ（2 まいを ちがう はやさで ずらし、光を 足す） */
function drawAurora(ctx: CanvasRenderingContext2D, frame: number, night: number): void {
  const img = auroraBand();
  const shimmer = 0.75 + 0.25 * Math.sin(frame / 90);
  // 空の 光が 町を うすく みどりに てらす
  ctx.fillStyle = `rgba(40,90,80,${(0.08 * night).toFixed(3)})`;
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillRect(0, 0, W, H);
  drawStrip(ctx, img, frame * 0.15, -6, 0.7 * night * shimmer);
  drawStrip(ctx, img, -frame * 0.09 + 200, 8 + 4 * Math.sin(frame / 120), 0.42 * night * (1.25 - shimmer * 0.5));
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

function drawStrip(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, dx: number, y: number, alpha: number): void {
  const w = img.width;
  const x0 = ((Math.round(dx) % w) + w) % w;
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  for (let x = x0 - w; x < W; x += w) ctx.drawImage(img, x, Math.round(y));
}
