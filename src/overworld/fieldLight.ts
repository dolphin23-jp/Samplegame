/**
 * 時間帯の 色と 夜の 灯り（docs/v2/FEATURES.md §2 見た目）。fieldRender.ts から よぶ。
 *
 * - 屋外の マップは 時間帯の 色を 世界の 上から かける（地面は 描きなおさない。UI・会話の 窓より 下）。
 *   あさ: すこし ひんやり ももいろ、ゆうがた: あたたかい だいだい、よる: 暗い あお。境目の 1 時間で なめらかに うつる
 *   （game/clock.ts の timeBlend）。屋内（indoor）・天井の ある 所（roofed）・暗い 洞窟（dark）・洞窟の テーマは かけない
 *   （洞窟の 暗さは そのまま）。
 * - かけかた: 画面と おなじ 大きさの「光の 絵」に 時間帯の 色を ぬり、灯りの まるい 光を 足して（lighter）、
 *   それを 世界に かける（multiply）。灯りの まわりは 暗くならず、手前の 人も 照らされる。そのあと 灯りの にじみを すこし 足す。
 * - 灯り: 置き物（街灯・灯ろう・祭壇の ろうそく・ルーンの いし）は 絵の 名前の 表 DECOR_LIGHTS、建物は 窓の 表
 *   BUILDING_WINDOWS（窓の ガラスを あたたかい 色に して 建物の すぐ あとに 描く）。DecorObj・BuildingObj の light で 上書き。
 */
import { H, W } from '../engine/screen';
import { timeBlend, type TimeOfDay, TIMES_OF_DAY } from '../game/clock';
import { BUILDINGS } from '../world/assets';
import type { BuildingObj, DecorObj, LightDef, MapDef } from '../world/types';
import { buildingImage, pixels, propImage, type FieldArt, type Img } from './art';
import type { FieldScene } from './field';
import type { Drawable } from './fieldSprites';
import { drawWeather, drawWeatherAfter } from './fieldWeather';
import { drawSandVeil } from './fieldDesert';
import { lookSprite } from './look';
import { present } from './map';
import { TILE } from './tiles';

/** 時間帯ごとの 色: mul は かける 色（255 で そのまま）、lights は 灯りの つよさ、lift は 夜の 暗い 所を すこし もちあげる */
interface Grade { mul: [number, number, number]; lights: number; lift: number }
const GRADE: Record<TimeOfDay, Grade> = {
  morning: { mul: [236, 226, 244], lights: 0, lift: 0 },
  day: { mul: [255, 255, 255], lights: 0, lift: 0 },
  evening: { mul: [255, 206, 168], lights: 0.5, lift: 0 },
  night: { mul: [88, 106, 172], lights: 1, lift: 0.08 },
};

/** その 時刻の 色（となりの 時間帯と まぜる）。night は よるの 濃さ（オーロラ用） */
export function gradeAt(minute: number): Grade & { night: number } {
  const w = timeBlend(minute);
  const g = { mul: [0, 0, 0] as [number, number, number], lights: 0, lift: 0, night: w.night };
  for (const t of TIMES_OF_DAY) {
    const k = w[t];
    if (!k) continue;
    const src = GRADE[t];
    for (let i = 0; i < 3; i++) g.mul[i] += src.mul[i] * k;
    g.lights += src.lights * k;
    g.lift += src.lift * k;
  }
  return g;
}

/** 時間帯の 色を かける マップか（屋外。屋内・天井の ある 所（roofed）・暗い 洞窟・洞窟の テーマは かけない） */
export function tintedMap(def: MapDef): boolean {
  return !def.indoor && !def.roofed && !def.dark && !def.darkness && def.theme !== 'cave';
}

// ------------------------------------------------------------ 灯りの 表
/** 置き物の 灯り（x: 絵の 左からの ドット（省略は まんなか）、dx: まんなかからの ずれ、y: 絵の 上からの ドット、k: つよさ） */
interface LampSpot { x?: number; dx?: number; y: number; r: number; color: string; k: number }
const DECOR_LIGHTS: Record<string, LampSpot[]> = {
  lamp: [{ y: 11, r: 84, color: '#ffc070', k: 1 }],
  lantern: [{ y: 17, r: 56, color: '#ffb060', k: 0.8 }],
  altar: [{ dx: -19, y: 27, r: 34, color: '#ffa850', k: 0.7 }, { dx: 19, y: 27, r: 34, color: '#ffa850', k: 0.7 }],
  rune_stone: [{ y: 14, r: 40, color: '#70b8ff', k: 0.45 }],
  campfire: [{ y: 14, r: 96, color: '#ff9a40', k: 1 }],
  harbor_lamp: [{ y: 10, r: 84, color: '#ffc878', k: 1 }],
};

/**
 * 建物の 窓（絵の 左上からの ドットの 四角 [x, y, w, h]。この 中の ガラスの 色の 所が 夜に 光る）。
 * size は 窓を はかった 絵の 大きさ（仮の 絵など 大きさの ちがう 絵では 光らせない）。extra は 窓の ほかの 灯り
 */
interface WindowSet { size: [number, number]; rects: [number, number, number, number][]; extra?: LampSpot[] }
const HOUSE: WindowSet = { size: [162, 178], rects: [[30, 115, 19, 18], [114, 115, 19, 18]] };
const BUILDING_WINDOWS: Record<string, WindowSet> = {
  house_red: HOUSE,
  house_blue: { ...HOUSE, size: [163, 178] },
  house_green: HOUSE,
  house_yellow: HOUSE,
  heal: { size: [189, 216], rects: [[32, 138, 25, 24], [135, 138, 22, 24], [70, 149, 47, 49]] },
  shop: { size: [160, 174], rects: [[34, 108, 28, 30], [116, 108, 30, 30], [70, 110, 24, 42]] },
  trial: { size: [256, 186], rects: [[40, 106, 34, 36], [186, 106, 34, 36]] },
  cabin: { size: [123, 184], rects: [[24, 122, 14, 18], [86, 122, 13, 18]] },
  hut_snow: { size: [151, 184], rects: [[20, 122, 34, 25], [98, 122, 35, 25]] },
  gate: { size: [128, 109], rects: [[20, 67, 14, 15], [95, 67, 14, 15]] },
  lab: { size: [224, 185], rects: [[28, 94, 172, 20], [28, 128, 50, 20], [158, 128, 40, 20], [86, 129, 52, 41]] },
  harbor: { size: [256, 141], rects: [[93, 88, 20, 19], [178, 88, 20, 19], [125, 90, 38, 37]] },
  shrine: { size: [192, 198], rects: [[36, 123, 18, 20], [139, 123, 18, 20]] },
  lighthouse: { size: [96, 272], rects: [[42, 102, 12, 15], [42, 136, 12, 16], [42, 171, 13, 16]], extra: [{ y: 44, r: 130, color: '#ffe0a0', k: 1 }] },
  city_a: {
    size: [192, 228],
    rects: [[30, 79, 23, 17], [86, 79, 23, 17], [142, 79, 23, 17], [30, 121, 23, 16], [86, 121, 23, 16], [142, 121, 23, 16], [30, 165, 23, 9], [142, 165, 23, 9]],
  },
  // ノロシの ぜんせんじょ（tools/pixelize/noroshi_buildings.py）: 2 かいの まど 3・1 かいの まど 2・みはり台の まど 3
  survey_post: { size: [224, 280], rects: [[52, 148, 16, 20], [108, 148, 16, 20], [172, 148, 16, 20], [62, 210, 16, 18], [168, 210, 16, 18], [156, 42, 13, 13], [174, 42, 13, 13], [192, 42, 13, 13]] },
  city_b: { size: [192, 245], rects: [[20, 85, 64, 24], [108, 85, 65, 24], [42, 126, 66, 26], [130, 126, 43, 26], [20, 169, 42, 27], [131, 169, 42, 27], [67, 198, 61, 30]] },
  tower: { size: [192, 285], rects: [[58, 88, 18, 26], [124, 88, 18, 26], [82, 80, 36, 50], [38, 198, 22, 42], [146, 198, 22, 42]] },
  kazashirube: { size: [247, 248], rects: [[30, 168, 32, 42], [196, 168, 32, 42], [98, 84, 62, 24]] },
};

/** 灯り 1 つ（画面の ドット） */
interface Light { x: number; y: number; r: number; color: string; k: number }

// ------------------------------------------------------------ 描く
/** 時間帯の 色・灯り・天気（fieldRender の 天気の 所で よぶ。世界の 上・UI の 下） */
export function drawSky(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number): void {
  const frame = s.game.frame;
  const w = s.weather;
  drawWeather(ctx, w, s.particles, frame);
  // すなあらしの せまい 視界（エリアの 表 NARROW_VIEW。fieldDesert.ts）
  drawSandVeil(s, ctx, ox, oy, frame);
  const def = s.map.def;
  let night = 0;
  if (tintedMap(def)) {
    const g = gradeAt(s.time.minute);
    night = g.night;
    drawGrade(s, ctx, g, ox, oy);
  }
  drawWeatherAfter(ctx, w, frame, s.time.fx, night);
}

/** 光の 絵（画面と おなじ 大きさ。毎フレーム ぬりなおす） */
let lightCanvas: HTMLCanvasElement | null = null;

function drawGrade(s: FieldScene, ctx: CanvasRenderingContext2D, g: Grade, ox: number, oy: number): void {
  const [r, gg, b] = g.mul;
  if (r > 253.5 && gg > 253.5 && b > 253.5 && g.lights < 0.01) return;
  if (!lightCanvas) {
    lightCanvas = document.createElement('canvas');
    lightCanvas.width = W;
    lightCanvas.height = H;
  }
  const l = lightCanvas.getContext('2d')!;
  l.globalCompositeOperation = 'source-over';
  l.globalAlpha = 1;
  l.fillStyle = `rgb(${Math.round(r)},${Math.round(gg)},${Math.round(b)})`;
  l.fillRect(0, 0, W, H);
  const lights = g.lights > 0.01 ? collectLights(s, ox, oy) : [];
  if (lights.length) {
    l.globalCompositeOperation = 'lighter';
    for (const p of lights) {
      l.globalAlpha = Math.min(1, p.k * g.lights);
      l.drawImage(glow(p.color, p.r), Math.round(p.x - p.r), Math.round(p.y - p.r));
    }
    l.globalAlpha = 1;
    l.globalCompositeOperation = 'source-over';
  }
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(lightCanvas, 0, 0);
  if (g.lift > 0.005) {
    // 夜の いちばん 暗い 所を すこし もちあげる（iPad で 読めるように）
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = `rgba(52,64,104,${g.lift.toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (lights.length) {
    // 灯りの にじみ（光の 芯の まわりを すこし あかるく）
    ctx.globalCompositeOperation = 'lighter';
    for (const p of lights) {
      ctx.globalAlpha = Math.min(1, p.k * g.lights * 0.32);
      const rr = Math.max(8, Math.round(p.r * 0.32));
      ctx.drawImage(glow(p.color, rr), Math.round(p.x - rr), Math.round(p.y - rr));
    }
  }
  ctx.restore();
}

/** 画面に 入る 灯り（置き物と 建物の 窓） */
function collectLights(s: FieldScene, ox: number, oy: number): Light[] {
  const out: Light[] = [];
  const art = s.art;
  if (!art) return out;
  const flags = s.game.save.flags;
  const add = (x: number, y: number, r: number, color: string, k: number) => {
    if (r <= 0 || x + r < 0 || x - r > W || y + r < 0 || y - r > H) return;
    out.push({ x, y, r, color, k });
  };
  for (const o of s.map.def.objects ?? []) {
    if (o.kind !== 'decor' && o.kind !== 'building') continue;
    if (!present(o, flags)) continue;
    const sx = o.x * TILE + ox;
    const sy = o.y * TILE + oy;
    if (sx < -400 || sx > W + 200 || sy < -200 || sy > H + 400) continue;
    if (o.kind === 'decor') decorLights(art, o, lookSprite(s.map.def, o.sprite), sx, sy, add);
    else buildingLights(o, sx, sy, add);
  }
  return out;
}

type AddLight = (x: number, y: number, r: number, color: string, k: number) => void;

/** spr は この マップで 描く 絵の 名前（MapDef.look.props の さしかえ。灯りの 表は その 名前 → もとの 名前の 順に みる） */
function decorLights(art: FieldArt, o: DecorObj, spr: string, sx: number, sy: number, add: AddLight): void {
  const spots = o.light ? null : DECOR_LIGHTS[spr] ?? DECOR_LIGHTS[o.sprite];
  if (!o.light && !spots) return;
  const img = propImage(art, spr);
  const fw = o.w ?? 1;
  const fh = o.h ?? 1;
  const cx = sx + ((fw * TILE) >> 1);
  const top = sy + fh * TILE - 2 - img.height;
  if (o.light) { add(cx, top + img.height * 0.3, o.light.r, o.light.color, 1); return; }
  for (const p of spots!) add(p.x !== undefined ? cx - (img.width >> 1) + p.x : cx + (p.dx ?? 0), top + p.y, p.r, p.color, p.k);
}

/** 建物の 絵の 左上（画面の ドット）。fieldRender の 建物の 描きかたと おなじ */
function buildingOrigin(o: BuildingObj, img: Img, sx: number, sy: number): [number, number] {
  const b = BUILDINGS[o.sprite];
  return [sx + b.door[0] * TILE + (TILE >> 1) - (img.width >> 1), sy + b.h * TILE + 3 - img.height];
}

function windowSet(o: BuildingObj, img: Img): WindowSet | null {
  const set = BUILDING_WINDOWS[o.sprite];
  if (!set || Math.abs(img.width - set.size[0]) > 2 || Math.abs(img.height - set.size[1]) > 2) return null;
  return set;
}

function buildingLights(o: BuildingObj, sx: number, sy: number, add: AddLight): void {
  const light: LightDef | undefined = o.light;
  if (light && light.r <= 0) return;
  const b = BUILDINGS[o.sprite];
  const img = buildingImage(o.sprite, b.w, b.h);
  const set = windowSet(o, img);
  if (!set) return;
  const [ix, iy] = buildingOrigin(o, img, sx, sy);
  for (const [x, y, w, h] of set.rects) {
    const r = light ? light.r : Math.round(24 + Math.max(w, h) * 0.9);
    add(ix + x + w / 2, iy + y + h / 2, r, light?.color ?? '#ffc878', 0.85);
  }
  for (const p of set.extra ?? []) add(ix + (p.x ?? img.width / 2) + (p.dx ?? 0), iy + p.y, p.r, p.color, p.k);
}

/**
 * 夜に 光る 窓（建物の すぐ あとに 描く。時間帯の 色より 前なので 手前の 人や 木に かくれる）。
 * 光の 絵の 窓の 所は 灯りで あかるいので、色を かけても あたたかい 窓の まま 見える
 */
export function windowDrawables(s: FieldScene, ctx: CanvasRenderingContext2D, list: Drawable[], ox: number, oy: number): void {
  if (!s.map || !tintedMap(s.map.def)) return;
  const k = Math.min(1, gradeAt(s.time.minute).lights * 1.1);
  if (k < 0.02) return;
  const flags = s.game.save.flags;
  for (const o of s.map.def.objects ?? []) {
    if (o.kind !== 'building' || !BUILDING_WINDOWS[o.sprite] || (o.light && o.light.r <= 0) || !present(o, flags)) continue;
    const b = BUILDINGS[o.sprite];
    const sx = o.x * TILE + ox;
    const sy = o.y * TILE + oy;
    if (sx < -320 || sx > W + 64 || sy + b.h * TILE < -64 || sy > H + 320) continue;
    const img = buildingImage(o.sprite, b.w, b.h);
    const set = windowSet(o, img);
    if (!set) continue;
    const mask = litWindows(img, set);
    const [ix, iy] = buildingOrigin(o, img, sx, sy);
    list.push({
      y: (o.y + b.h) * TILE - 1 + 0.25,
      draw: () => {
        ctx.globalAlpha = k;
        ctx.drawImage(mask, ix, iy);
        ctx.globalAlpha = 1;
      },
    });
  }
}

const litCache = new WeakMap<object, HTMLCanvasElement>();
/** 窓の ガラス（あおい・あかるい 所）だけを あたたかい 色に した 絵（建物の 絵ごとに 1 回 作る） */
function litWindows(img: Img, set: WindowSet): HTMLCanvasElement {
  const hit = litCache.get(img);
  if (hit) return hit;
  const src = pixels(img);
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d')!;
  const out = g.createImageData(img.width, img.height);
  const d = src.data;
  for (const [rx, ry, rw, rh] of set.rects) {
    for (let y = Math.max(0, ry); y < Math.min(img.height, ry + rh); y++) {
      for (let x = Math.max(0, rx); x < Math.min(img.width, rx + rw); x++) {
        const i = (y * img.width + x) * 4;
        if (d[i + 3] < 128) continue;
        const r = d[i];
        const gg = d[i + 1];
        const b = d[i + 2];
        const lum = (r + gg + b) / 3;
        const glass = (b > r + 20 && b > 90) || lum > 175;
        if (!glass) continue;
        out.data[i] = 255;
        out.data[i + 1] = Math.min(255, Math.round(168 + lum * 0.34));
        out.data[i + 2] = Math.min(255, Math.round(70 + lum * 0.5));
        out.data[i + 3] = 255;
      }
    }
  }
  g.putImageData(out, 0, 0);
  litCache.set(img, c);
  return c;
}

const glowCache = new Map<string, HTMLCanvasElement>();
/** まるい 光（色と 半径ごとに 1 回 作る） */
function glow(color: string, radius: number): HTMLCanvasElement {
  const r = Math.max(1, Math.round(radius));
  const key = `${color}:${r}`;
  const hit = glowCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = r * 2;
  const g = c.getContext('2d')!;
  const [cr, cg, cb] = hexRgb(color);
  const gr = g.createRadialGradient(r, r, 0, r, r, r);
  gr.addColorStop(0, `rgba(${cr},${cg},${cb},1)`);
  gr.addColorStop(0.35, `rgba(${cr},${cg},${cb},0.6)`);
  gr.addColorStop(0.7, `rgba(${cr},${cg},${cb},0.18)`);
  gr.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, r * 2, r * 2);
  glowCache.set(key, c);
  return c;
}

function hexRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const v = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const n = parseInt(v, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
