/**
 * モンスターの絵（正面・背面）。public/sprites/monsters/<id>_front.png と <id>_back.png。
 * まだ絵が無い種族は、タイプの色で描いた仮の姿を出す。色違いは色相をずらして作る。
 */
import { loadImage } from '../engine/assets';
import { SPECIES } from '../data/species';
import { TYPE_COLORS } from '../data/types';

export type Img = HTMLImageElement | HTMLCanvasElement;
type View = 'front' | 'back';

const cache = new Map<string, Img>();
const loading = new Map<string, Promise<Img>>();

function key(id: string, view: View, shiny: boolean): string {
  return `${id}_${view}${shiny ? '_s' : ''}`;
}

/** 絵を読み込む（無ければ仮の絵）。読み込み済みなら同じ Promise を返す */
export function loadMonster(id: string, view: View, shiny = false): Promise<Img> {
  const k = key(id, view, shiny);
  let p = loading.get(k);
  if (!p) {
    p = (async () => {
      let img: Img;
      try {
        img = await loadImage(`sprites/monsters/${id}_${view}.png`);
      } catch {
        img = placeholder(id, view);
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
  const k = key(id, view, shiny);
  const hit = cache.get(k);
  if (hit) return hit;
  void loadMonster(id, view, shiny);
  return placeholder(id, view);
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
  const size = s ? Math.max(56, Math.min(120, 56 + (s.dex?.height ?? 1) * 22)) : 72;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  const main = TYPE_COLORS[s?.types[0] ?? 'normal'] ?? '#a8a878';
  const sub = TYPE_COLORS[s?.types[1] ?? s?.types[0] ?? 'normal'] ?? main;
  const cx = 64;
  const bottom = 124;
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
  if (view === 'front') {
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
