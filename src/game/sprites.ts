/**
 * モンスターの絵（正面・背面）。public/sprites/monsters/<id>_front.png と <id>_back.png。
 * 絵の大きさは種族のサイズクラスで変わる（src/data/sizes.ts。どれも 1 ドット = 2 px）。
 * フィールドに姿の見える強い個体と伝説には、一段大きい正面の絵 <id>_front_big.png もある（その戦闘で使う）。
 * まだ絵が無い種族は、タイプの色で描いた仮の姿を出す。色違いは色相をずらして作る。
 * オフラインで まだ 取っていない 絵も 仮の姿（つながりなおしたら 読みなおす）。
 */
import { isOfflineError, loadImage, retryWhenOnline } from '../engine/assets';
import { EGG_SPRITE } from '../data/forms';
import { MONSTER_SIZES, spriteFrame } from '../data/sizes';
import { SPECIES } from '../data/species';
import { TYPE_COLORS } from '../data/types';

export type Img = HTMLImageElement | HTMLCanvasElement;
export type View = 'front' | 'back' | 'front_big';

const cache = new Map<string, Img>();
const loading = new Map<string, Promise<Img>>();

function key(id: string, view: View, shiny: boolean): string {
  return `${id}_${view}${shiny ? '_s' : ''}`;
}

/** 絵を読み込む（無ければ仮の絵）。読み込み済みなら同じ Promise を返す */
export function loadMonster(id: string, view: View, shiny = false): Promise<Img> {
  if (id === EGG_SPRITE) return Promise.resolve(eggSprite());
  const k = key(id, view, shiny);
  let p = loading.get(k);
  if (!p) {
    p = (async () => {
      let img: Img;
      if (view === 'front_big' && !MONSTER_SIZES[id]?.big) {
        img = await loadMonster(id, 'front');  // 大きい絵の無い種族は ふつうの正面
      } else {
        try {
          img = await loadImage(`sprites/monsters/${id}_${view}.png`);
        } catch (e) {
          if (isOfflineError(e)) retryWhenOnline(() => { loading.delete(k); cache.delete(k); });
          img = view === 'front_big' ? await loadMonster(id, 'front') : placeholder(id, view);
        }
      }
      if (shiny) img = shinyOf(img, id);
      cache.set(k, img);
      return img;
    })();
    loading.set(k, p);
  }
  return p;
}

/** すぐ使える絵（読み込み中は仮の絵を返し、裏で読み込む） */
export function monsterSprite(id: string, view: View, shiny = false): Img {
  if (id === EGG_SPRITE) return eggSprite();
  const k = key(id, view, shiny);
  const hit = cache.get(k);
  if (hit) return hit;
  void loadMonster(id, view, shiny);
  return placeholder(id, view);
}

/** 絵の中の、透明でない部分の四角（絵の左上が 0,0。絵ごとに一度だけ調べる） */
export interface SpriteBounds { x: number; y: number; w: number; h: number }
const boundsCache = new WeakMap<Img, SpriteBounds>();

export function spriteBounds(img: Img): SpriteBounds {
  const hit = boundsCache.get(img);
  if (hit) return hit;
  let b: SpriteBounds = { x: 0, y: 0, w: img.width, h: img.height };
  try {
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++) {
      for (let x = 0; x < c.width; x++) {
        if (d[(y * c.width + x) * 4 + 3] < 128) continue;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
    if (x1 >= x0) b = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  } catch { /* 読めない絵は全体 */ }
  if (img.width > 0) boundsCache.set(img, b);  // 読み込み前（大きさ 0）は覚えない
  return b;
}

/**
 * 絵を maxW × maxH の枠に収まる倍率（見える部分で測る）。原寸より大きくはしない（ドットがくずれるので）。
 * 大きさの順は保たれる（小さい種族は小さく、枠に入らない大きい種族だけ縮める）。
 */
export function fitScale(img: Img, maxW: number, maxH: number): number {
  const b = spriteBounds(img);
  return Math.min(1, maxW / Math.max(1, b.w), maxH / Math.max(1, b.h));
}

/** 見える部分の足元（下の中央）を (cx, bottom) に合わせて、scale 倍で描く */
export function drawSpriteAt(ctx: CanvasRenderingContext2D, img: Img, cx: number, bottom: number, scale = 1): void {
  const b = spriteBounds(img);
  const w = Math.max(1, Math.round(b.w * scale));
  const h = Math.max(1, Math.round(b.h * scale));
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, b.x, b.y, b.w, b.h, Math.round(cx - w / 2), Math.round(bottom - h), w, h);
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

const phCache = new Map<string, HTMLCanvasElement>();

/** 仮の姿: タイプの色の丸いからだ・目・足（種族ごとに形を少し変える） */
function placeholder(id: string, view: View): HTMLCanvasElement {
  const k = `${id}_${view}`;
  const hit = phCache.get(k);
  if (hit) return hit;
  const s = SPECIES[id];
  const h = hashStr(id);
  // 本物の絵と同じ大きさの台紙（読み込みが終わっても配置が動かないように）
  const frame = spriteFrame(id, view);
  const size = Math.min(frame.w, frame.h) * 0.7;
  const c = document.createElement('canvas');
  c.width = frame.w;
  c.height = frame.h;
  const g = c.getContext('2d')!;
  const main = TYPE_COLORS[s?.types[0] ?? 'normal'] ?? '#a8a878';
  const sub = TYPE_COLORS[s?.types[1] ?? s?.types[0] ?? 'normal'] ?? main;
  const cx = frame.w / 2;
  const bottom = frame.h - 4;
  const bw = size * (0.38 + ((h >> 3) % 10) / 60);
  const bh = size * (0.42 + ((h >> 7) % 10) / 70);
  const cy = bottom - bh - 6;
  // 影
  g.fillStyle = 'rgba(0,0,0,0.18)';
  g.beginPath(); g.ellipse(cx, bottom - 3, bw * 0.9, 5, 0, 0, Math.PI * 2); g.fill();
  // 耳・とげ
  g.fillStyle = sub;
  const ears = (h >> 11) % 3;
  for (const sx of [-1, 1]) {
    g.beginPath();
    if (ears === 0) { g.moveTo(cx + sx * bw * 0.5, cy - bh * 0.6); g.lineTo(cx + sx * bw * 0.85, cy - bh * 1.25); g.lineTo(cx + sx * bw * 0.15, cy - bh * 0.8); }
    else if (ears === 1) g.ellipse(cx + sx * bw * 0.6, cy - bh * 0.85, bw * 0.22, bh * 0.35, sx * 0.4, 0, Math.PI * 2);
    else { g.moveTo(cx + sx * bw * 0.9, cy); g.lineTo(cx + sx * bw * 1.35, cy - bh * 0.2); g.lineTo(cx + sx * bw * 0.85, cy + bh * 0.3); }
    g.fill();
  }
  // からだ
  g.fillStyle = '#28202a';
  g.beginPath(); g.ellipse(cx, cy, bw + 2, bh + 2, 0, 0, Math.PI * 2); g.fill();
  const grd = g.createLinearGradient(0, cy - bh, 0, cy + bh);
  grd.addColorStop(0, main);
  grd.addColorStop(1, sub);
  g.fillStyle = grd;
  g.beginPath(); g.ellipse(cx, cy, bw, bh, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.28)';
  g.beginPath(); g.ellipse(cx - bw * 0.3, cy - bh * 0.4, bw * 0.35, bh * 0.25, -0.4, 0, Math.PI * 2); g.fill();
  // 足
  g.fillStyle = '#28202a';
  g.fillRect(cx - bw * 0.55, cy + bh * 0.75, bw * 0.35, bh * 0.3);
  g.fillRect(cx + bw * 0.2, cy + bh * 0.75, bw * 0.35, bh * 0.3);
  if (view !== 'back') {
    // 目
    const ey = cy - bh * 0.15;
    for (const sx of [-1, 1]) {
      g.fillStyle = '#ffffff';
      g.beginPath(); g.ellipse(cx + sx * bw * 0.32, ey, bw * 0.15, bh * 0.18, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#202030';
      g.beginPath(); g.ellipse(cx + sx * bw * 0.32, ey + 1, bw * 0.08, bh * 0.11, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff';
      g.fillRect(cx + sx * bw * 0.32 - 2, ey - 3, 2, 2);
    }
    g.fillStyle = '#402830';
    g.fillRect(cx - 3, cy + bh * 0.25, 6, 2);
  } else {
    // 背中の模様
    g.fillStyle = 'rgba(0,0,0,0.15)';
    g.beginPath(); g.ellipse(cx, cy + bh * 0.1, bw * 0.5, bh * 0.5, 0, 0, Math.PI * 2); g.fill();
  }
  phCache.set(k, c);
  return c;
}

/** 色違い（色相を種族ごとに決まった量だけずらす） */
function shinyOf(img: Img, id: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height);
  const shift = 0.25 + (hashStr(id) % 50) / 100;
  for (let i = 0; i < d.data.length; i += 4) {
    if (!d.data[i + 3]) continue;
    const r = d.data[i] / 255, gg = d.data[i + 1] / 255, b = d.data[i + 2] / 255;
    const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
    const l = (mx + mn) / 2;
    if (mx - mn < 0.08) continue;
    const dd = mx - mn;
    const s = l > 0.5 ? dd / (2 - mx - mn) : dd / (mx + mn);
    let hh = mx === r ? (gg - b) / dd + (gg < b ? 6 : 0) : mx === gg ? (b - r) / dd + 2 : (r - gg) / dd + 4;
    hh = (hh / 6 + shift) % 1;
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const f = (t: number) => {
      t = ((t % 1) + 1) % 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    d.data[i] = f(hh + 1 / 3) * 255;
    d.data[i + 1] = f(hh) * 255;
    d.data[i + 2] = f(hh - 1 / 3) * 255;
  }
  g.putImageData(d, 0, 0);
  return c;
}

// ------------------------------------------------------------ タマゴ（docs/v2/FEATURES.md §7）
const eggCache = new Map<number, HTMLCanvasElement>();

/**
 * タマゴの 絵（コードで 描く ドット絵。1 ドット = 2px、20×24 ドットを 64×64 の 台紙の 下に）。
 * crack 0〜3 で ひびが ふえる（かえる 演出）。色ちがいでも 同じ 絵（うまれるまで わからない）
 */
export function eggSprite(crack = 0): HTMLCanvasElement {
  const hit = eggCache.get(crack);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d')!;
  const DW = 20;
  const DH = 24;
  const ox = (64 - DW * 2) / 2;
  const oy = 64 - DH * 2 - 2;
  const px = (x: number, y: number, col: string) => { g.fillStyle = col; g.fillRect(ox + x * 2, oy + y * 2, 2, 2); };
  // 上が すこし ほそい たまご形
  const inside = (x: number, y: number, pad = 0): boolean => {
    const cy = 13.5;
    const ry = (y < cy ? 13 : 10.5) - pad;
    const rx = 9.6 - pad;
    const dx = (x + 0.5 - DW / 2) / rx;
    const dy = (y + 0.5 - cy) / ry;
    return dx * dx + dy * dy <= 1;
  };
  for (let y = 0; y < DH; y++) {
    for (let x = 0; x < DW; x++) {
      if (!inside(x, y)) continue;
      if (!inside(x, y, 1)) { px(x, y, '#3a3040'); continue; }
      // 右下を かげに・左上に ひかり
      const shade = x + y > 30 || (y > 19 && x > 12);
      let col = shade ? '#e2d6b4' : '#fbf4dc';
      if (x >= 5 && x <= 7 && y >= 5 && y <= 8 && !(x === 7 && y === 8)) col = '#ffffff';
      px(x, y, col);
    }
  }
  // みどりの もよう
  const spots: [number, number, number][] = [[12, 6, 2], [6, 13, 2], [13, 15, 3], [9, 20, 1], [15, 10, 1]];
  for (const [sx, sy, r] of spots) {
    for (let y = sy - r; y <= sy + r; y++) {
      for (let x = sx - r; x <= sx + r; x++) {
        if ((x - sx) ** 2 + (y - sy) ** 2 > r * r + 0.5 || !inside(x, y, 1)) continue;
        px(x, y, (x - sx) + (y - sy) > 0 ? '#5a9a50' : '#7cc068');
      }
    }
  }
  // ひび
  const CRACKS: [number, number][][] = [
    [[9, 3], [10, 4], [9, 5], [10, 6], [11, 7]],
    [[11, 7], [12, 8], [13, 8], [14, 9], [6, 9], [7, 10], [8, 10]],
    [[3, 12], [4, 12], [5, 13], [6, 12], [7, 13], [8, 12], [13, 12], [14, 13], [15, 12], [16, 13]],
  ];
  for (let k = 0; k < Math.min(crack, CRACKS.length); k++) for (const [x, y] of CRACKS[k]) px(x, y, '#3a3040');
  eggCache.set(crack, c);
  return c;
}
