/**
 * まだ AI の絵が無いものを、コードで描いた仮の絵で代わりに出す。
 * - 地面のテクスチャ（256×256、継ぎ目なし）: ノイズ＋色の段階＋模様（石畳・板の間・タイルなど）
 * - 建物・置き物: 形と色だけの簡単なドット絵
 * - 色違い: 既存の絵の色相を変える（人・家）、雪をかぶせる、乾いた色・灰色にする
 */
import { TILE } from './tiles';
import { mihateProp } from './mihateArt';

type RGB = [number, number, number];

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })!];
}

function hashI(x: number, y: number, s: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** 継ぎ目なしの値ノイズ（256 の周期） */
function tnoise(x: number, y: number, cell: number, seed: number): number {
  const p = Math.max(1, Math.round(256 / cell));
  const fx = x / cell;
  const fy = y / cell;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const m = (v: number) => ((v % p) + p) % p;
  const a = hashI(m(x0), m(y0), seed);
  const b = hashI(m(x0 + 1), m(y0), seed);
  const c = hashI(m(x0), m(y0 + 1), seed);
  const d = hashI(m(x0 + 1), m(y0 + 1), seed);
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
}

function fbm(x: number, y: number, seed: number): number {
  return tnoise(x, y, 64, seed) * 0.5 + tnoise(x, y, 32, seed + 1) * 0.25 + tnoise(x, y, 16, seed + 2) * 0.15 + tnoise(x, y, 8, seed + 3) * 0.1;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bayer = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)];

/** 値（0〜1）を色の段階に（ディザつき） */
function ramp(pal: RGB[], v: number, x: number, y: number): RGB {
  const f = Math.max(0, Math.min(0.999, v)) * (pal.length - 1);
  const i = Math.floor(f);
  const t = f - i;
  return pal[Math.min(pal.length - 1, t > bayer(x, y) ? i + 1 : i)];
}

const PAL: Record<string, RGB[]> = {
  sand: [[196, 160, 112], [214, 180, 128], [228, 198, 146], [238, 214, 166], [246, 228, 186]],
  snow: [[178, 196, 222], [204, 218, 238], [224, 234, 248], [240, 246, 252], [252, 254, 255]],
  cave: [[52, 44, 44], [66, 56, 54], [80, 70, 66], [96, 84, 78], [112, 100, 92]],
  dirt: [[110, 84, 60], [132, 102, 74], [150, 120, 88], [170, 140, 104], [188, 160, 122]],
  ash: [[44, 40, 48], [58, 52, 60], [72, 64, 72], [88, 78, 84], [104, 94, 98]],
  rock: [[76, 70, 72], [96, 90, 90], [116, 110, 106], [136, 130, 124], [158, 152, 144]],
  ice: [[150, 196, 224], [176, 214, 236], [198, 228, 244], [220, 240, 250], [240, 250, 255]],
  lava: [[120, 20, 10], [186, 48, 14], [230, 96, 24], [250, 150, 40], [255, 214, 110]],
  cloud: [[170, 196, 236], [196, 214, 244], [218, 230, 250], [236, 242, 254], [250, 252, 255]],
  pave: [[120, 116, 112], [140, 136, 130], [160, 156, 148], [178, 172, 162], [196, 190, 178]],
  ruinfloor: [[96, 100, 92], [116, 120, 108], [136, 138, 124], [154, 156, 140], [172, 172, 154]],
  floor: [[120, 76, 44], [140, 92, 54], [160, 108, 64], [178, 124, 76], [196, 142, 90]],
  tilef: [[196, 204, 212], [212, 220, 226], [226, 232, 236], [236, 240, 244], [246, 248, 250]],
  iwall: [[206, 196, 168], [218, 208, 180], [228, 220, 194], [236, 230, 206], [244, 240, 220]],
  grass: [[60, 120, 52], [76, 140, 60], [92, 156, 68], [108, 170, 76], [126, 186, 88]],
  path: [[150, 116, 80], [170, 134, 94], [186, 150, 106], [200, 166, 120], [214, 182, 136]],
};

export function fallbackTexture(kind: string): ImageData {
  const S = 256;
  const pal = PAL[kind] ?? PAL.dirt;
  const out = new ImageData(S, S);
  const d = out.data;
  const seed = [...kind].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) & 0xffff;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let v = fbm(x, y, seed);
      let shade = 1;
      switch (kind) {
        case 'pave': case 'ruinfloor': {
          // 石畳（行ごとに半分ずらしたレンガ並び）
          const bw = kind === 'pave' ? 32 : 64;
          const bh = kind === 'pave' ? 16 : 32;
          const row = Math.floor(y / bh);
          const ox = (row % 2) * (bw / 2);
          const cx = Math.floor((x + ox) / bw);
          const lx = (x + ox) % bw;
          const ly = y % bh;
          v = 0.25 + hashI(cx % (S / bw), row, seed) * 0.4 + (fbm(x, y, seed + 9) - 0.5) * 0.5;
          if (lx === 0 || ly === 0) { v = 0.05; }
          else if (lx === 1 || ly === 1) v += 0.15;
          else if (lx === bw - 1 || ly === bh - 1) v -= 0.12;
          if (kind === 'ruinfloor' && tnoise(x, y, 24, seed + 5) > 0.68) { d.set([70, 110, 60, 255], (y * S + x) * 4); continue; }
          break;
        }
        case 'floor': {
          // 板の間（横板。板ごとに色と継ぎ目）
          const ph = 16;
          const row = Math.floor(y / ph);
          const len = 96;
          const ox = Math.floor(hashI(row, 0, seed) * len);
          const lx = (x + ox) % len;
          v = 0.35 + hashI(Math.floor((x + ox) / len) % 8, row, seed) * 0.3 + (tnoise(x * 0.25, y * 4, 8, seed + 3) - 0.5) * 0.35;
          if (y % ph === 0) v = 0.02;
          else if (y % ph === 1) v += 0.12;
          if (lx === 0) v = 0.08;
          break;
        }
        case 'tilef': {
          const ts = 32;
          const lx = x % ts;
          const ly = y % ts;
          const checker = (Math.floor(x / ts) + Math.floor(y / ts)) % 2;
          v = 0.55 + checker * 0.25 + (fbm(x, y, seed) - 0.5) * 0.15;
          if (lx === 0 || ly === 0) v = 0.1;
          else if (lx === 1 || ly === 1) v += 0.1;
          break;
        }
        case 'iwall': {
          v = 0.5 + ((x % 16) < 8 ? 0.12 : -0.05) + (fbm(x, y, seed) - 0.5) * 0.2;
          break;
        }
        case 'sand': {
          v = v * 0.7 + Math.sin((y + tnoise(x, y, 64, seed + 4) * 40) / 7) * 0.08 + 0.15;
          if (hashI(x, y, seed + 2) < 0.02) shade = 0.85;
          break;
        }
        case 'snow': {
          v = 0.35 + v * 0.8;
          if (hashI(x, y, seed + 2) < 0.004) v = 1.2;
          break;
        }
        case 'lava': {
          const crust = tnoise(x, y, 32, seed + 7) + (tnoise(x, y, 8, seed + 8) - 0.5) * 0.3;
          v = crust > 0.62 ? 0.05 + (crust - 0.62) * 0.4 : 0.4 + v * 0.7;
          break;
        }
        case 'cave': case 'dirt': case 'ash': case 'rock': {
          // 小石とひび
          const peb = tnoise(x, y, 6, seed + 11);
          if (peb > 0.8) v += 0.25;
          else if (peb > 0.74) v -= 0.18;
          const crack = Math.abs(tnoise(x, y, 40, seed + 12) - 0.5);
          if (crack < 0.012) v -= 0.3;
          break;
        }
        case 'ice': {
          const crack = Math.abs(tnoise(x, y, 48, seed + 12) - 0.5);
          v = 0.4 + v * 0.6;
          if (crack < 0.01) v = 1;
          break;
        }
      }
      const c = ramp(pal, v, x, y);
      const p = (y * S + x) * 4;
      d[p] = c[0] * shade;
      d[p + 1] = c[1] * shade;
      d[p + 2] = c[2] * shade;
      d[p + 3] = 255;
    }
  }
  return out;
}

// ------------------------------------------------------------ 色の操作
function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn;
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h /= 6;
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): RGB {
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t: number) => {
    t = ((t % 1) + 1) % 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}

function mapPixels(img: CanvasImageSource & { width: number; height: number }, fn: (r: number, g: number, b: number, x: number, y: number, d: Uint8ClampedArray, i: number) => RGB | null): HTMLCanvasElement {
  const [c, g] = canvas(img.width, img.height);
  g.drawImage(img, 0, 0);
  const id = g.getImageData(0, 0, c.width, c.height);
  const d = id.data;
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      const i = (y * c.width + x) * 4;
      if (!d[i + 3]) continue;
      const out = fn(d[i], d[i + 1], d[i + 2], x, y, d, i);
      if (out) { d[i] = out[0]; d[i + 1] = out[1]; d[i + 2] = out[2]; }
    }
  }
  g.putImageData(id, 0, 0);
  return c;
}

/** 人の色違い（肌の色はそのまま、服と髪の色相を名前ごとにずらす） */
export function recolorSheet(sheet: CanvasImageSource & { width: number; height: number }, name: string): HTMLCanvasElement {
  const seed = [...name].reduce((a, c) => a * 31 + c.charCodeAt(0), 3);
  const shift = (hashI(seed, 1, 2) * 0.8 + 0.1);
  const hairShift = hashI(seed, 3, 4);
  return mapPixels(sheet, (r, g, b, _x, y) => {
    const [h, s, l] = rgbToHsl(r, g, b);
    const skin = h > 0.02 && h < 0.12 && s > 0.2 && s < 0.75 && l > 0.45;
    if (skin || s < 0.12) return null;
    const hair = y % 48 < 18;
    return hslToRgb((h + (hair ? hairShift : shift)) % 1, s, l);
  });
}

/** 雪をかぶせる（上を向いた面を白く、全体を少し青白く） */
export function snowify(img: CanvasImageSource & { width: number; height: number }): HTMLCanvasElement {
  const w = img.width;
  return mapPixels(img, (r, g, b, x, y, d, i) => {
    const above = y > 0 ? d[i - w * 4 + 3] : 0;
    const above2 = y > 1 ? d[i - w * 8 + 3] : 0;
    const l = (r + g + b) / 3;
    if (!above || (!above2 && hashI(x, y, 5) < 0.6) || (l > 120 && hashI(x, y, 6) < 0.5)) return [236, 244, 252];
    return [r * 0.6 + 70, g * 0.65 + 70, b * 0.7 + 80];
  });
}

/** 色調を変える */
export function tint(
  img: CanvasImageSource & { width: number; height: number },
  mode: 'green' | 'yellow' | 'ash' | 'dry' | 'teal' | 'sea' | 'fog' | 'alpine' | 'cloud' | 'weathered',
): HTMLCanvasElement {
  const ih = img.height;
  return mapPixels(img, (r, g, b, x, y) => {
    const [h, s, l] = rgbToHsl(r, g, b);
    switch (mode) {
      // しおかぜの はいみどり（草むら）
      case 'sea': if (h > 0.12 && h < 0.5) return hslToRgb(0.34 + (h - 0.12) * 0.2, s * 0.2, l * 0.98); return null;
      // 霧の しまの あおみどり（木）
      case 'fog': if (h > 0.12 && h < 0.55) return hslToRgb(0.43 + (h - 0.3) * 0.25, s * 0.5, l * 0.97); return null;
      // 高原の かれ草いろ
      case 'alpine': if (h > 0.12 && h < 0.45) return hslToRgb(0.14 + (h - 0.12) * 0.3, s * 0.6, l * 1.04); return null;
      // 雲の 上の しろっぽい ぎんみどり
      case 'cloud': if (h > 0.12 && h < 0.6) return hslToRgb(0.42 + (h - 0.3) * 0.15, s * 0.28, Math.min(0.9, l * 1.2 + 0.2)); return null;
      // しおかぜで 色あせた 建物: 上の 半分の 色の こい ところ（やね）は はいいろの こけらぶき、ほかは 色を うすく
      case 'weathered': {
        const wood = h > 0.03 && h < 0.13 && l < 0.42;
        if (y < ih * 0.5 && s > 0.3 && l > 0.16 && l < 0.86 && !wood) {
          const k = hashI(x >> 2, y >> 1, 9);
          return hslToRgb(0.07 + k * 0.05, 0.08 + k * 0.07, Math.min(0.8, l * 0.78 + 0.08));
        }
        return hslToRgb(h, s * 0.62, l * 0.97);
      }
      case 'green': case 'yellow':
        // 赤い屋根だけ色を変える
        if ((h < 0.05 || h > 0.93) && s > 0.3) return hslToRgb(mode === 'green' ? 0.36 : 0.13, s * 0.9, l);
        return null;
      case 'ash': return hslToRgb(0.05, s * 0.25, l * 0.75);
      case 'dry': if (h > 0.15 && h < 0.45) return hslToRgb(0.13 + (h - 0.15) * 0.2, s * 0.7, l * 1.05); return null;
      case 'teal': if (h > 0.15 && h < 0.45) return hslToRgb(h + 0.1, s, l); return null;
    }
  });
}

// ------------------------------------------------------------ 建物（仮の絵）
const BLD_COLORS: Record<string, { roof: string; wall: string; trim: string }> = {
  heal: { roof: '#e05848', wall: '#f4ecdc', trim: '#a83830' },
  shop: { roof: '#3878c8', wall: '#f0e8d8', trim: '#285898' },
  lab: { roof: '#8890a0', wall: '#eef0f2', trim: '#586070' },
  trial: { roof: '#7048a8', wall: '#e8e0f0', trim: '#483070' },
  city_a: { roof: '#606878', wall: '#c8ccd4', trim: '#404858' },
  city_b: { roof: '#986848', wall: '#e0d0b8', trim: '#684830' },
  harbor: { roof: '#4870a0', wall: '#d8d0c0', trim: '#304860' },
  lighthouse: { roof: '#d84838', wall: '#f8f8f4', trim: '#a02820' },
  shrine: { roof: '#404858', wall: '#d85838', trim: '#902818' },
  cabin: { roof: '#6a4a30', wall: '#a87850', trim: '#5a3820' },
  hut_snow: { roof: '#f0f4fa', wall: '#a88868', trim: '#6a5038' },
  tent: { roof: '#d8a040', wall: '#e8c878', trim: '#987028' },
  gate: { roof: '#787068', wall: '#a8a098', trim: '#585048' },
  ruin_gate: { roof: '#7a8078', wall: '#a0a898', trim: '#505850' },
  tower: { roof: '#5868a8', wall: '#d8dce8', trim: '#384078' },
  cave_mouth: { roof: '#6a5a50', wall: '#857468', trim: '#3a302a' },
  house_green: { roof: '#4a9850', wall: '#f0e8d8', trim: '#306838' },
  house_yellow: { roof: '#d8a830', wall: '#f0e8d8', trim: '#987020' },
};

export function fallbackBuilding(name: string, w: number, h: number): HTMLCanvasElement {
  const W = w * TILE;
  const extra = name === 'lighthouse' || name === 'tower' ? 8 : 16;
  const H = h * TILE + extra;
  const [c, g] = canvas(W, H);
  const col = BLD_COLORS[name] ?? { roof: '#a05040', wall: '#f0e8d8', trim: '#703028' };
  const dark = 'rgba(0,0,0,0.25)';
  if (name === 'cave_mouth') {
    g.fillStyle = col.wall;
    g.beginPath(); g.ellipse(W / 2, H - 10, W / 2, H - 12, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#18120e';
    g.beginPath(); g.ellipse(W / 2, H - 4, W / 4, H / 2.4, 0, Math.PI, 0); g.fill();
    return c;
  }
  if (name === 'tent') {
    g.fillStyle = col.roof;
    g.beginPath(); g.moveTo(W / 2, 4); g.lineTo(W - 4, H - 4); g.lineTo(4, H - 4); g.closePath(); g.fill();
    g.fillStyle = '#3a2a18';
    g.beginPath(); g.moveTo(W / 2, 28); g.lineTo(W / 2 + 14, H - 4); g.lineTo(W / 2 - 14, H - 4); g.closePath(); g.fill();
    return c;
  }
  const roofH = Math.min(Math.floor(H * 0.42), 72);
  const wallTop = roofH - 6;
  // 壁
  g.fillStyle = col.trim;
  g.fillRect(2, wallTop, W - 4, H - wallTop - 2);
  g.fillStyle = col.wall;
  g.fillRect(4, wallTop + 2, W - 8, H - wallTop - 6);
  g.fillStyle = dark;
  g.fillRect(4, H - 10, W - 8, 6);
  // 窓
  const floors = Math.max(1, Math.floor((H - wallTop - 20) / 40));
  for (let f = 0; f < floors; f++) {
    for (let x = 14; x < W - 24; x += 30) {
      const wy = wallTop + 10 + f * 36;
      if (Math.abs(x + 8 - W / 2) < 18 && f === floors - 1) continue;
      g.fillStyle = col.trim;
      g.fillRect(x, wy, 18, 16);
      g.fillStyle = '#9cd0f0';
      g.fillRect(x + 2, wy + 2, 14, 12);
      g.fillStyle = '#e8f8ff';
      g.fillRect(x + 3, wy + 3, 5, 3);
    }
  }
  // 屋根
  g.fillStyle = col.trim;
  g.beginPath(); g.moveTo(-2, roofH + 2); g.lineTo(W / 2, 0); g.lineTo(W + 2, roofH + 2); g.closePath(); g.fill();
  g.fillStyle = col.roof;
  g.beginPath(); g.moveTo(2, roofH - 1); g.lineTo(W / 2, 4); g.lineTo(W - 2, roofH - 1); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.18)';
  for (let y = 10; y < roofH - 4; y += 6) g.fillRect(W / 2 - (y * W) / (2 * roofH), y, (y * W) / roofH, 1);
  // 扉
  g.fillStyle = '#3a2a1c';
  const dx = W / 2 - 11;
  g.fillRect(dx, H - 40, 22, 36);
  g.fillStyle = '#6a4a30';
  g.fillRect(dx + 2, H - 38, 18, 34);
  g.fillStyle = '#e8c060';
  g.fillRect(dx + 15, H - 22, 2, 2);
  // 看板（いこいのいえ・よろずや・試練の館）
  const sign: Record<string, string> = { heal: '#f8f0e0', shop: '#f8f0e0', trial: '#f8e080' };
  if (sign[name]) {
    g.fillStyle = col.trim;
    g.fillRect(W / 2 - 20, wallTop + 4, 40, 14);
    g.fillStyle = sign[name];
    g.fillRect(W / 2 - 18, wallTop + 6, 36, 10);
    g.fillStyle = col.roof;
    if (name === 'heal') { g.fillRect(W / 2 - 2, wallTop + 7, 4, 8); g.fillRect(W / 2 - 4, wallTop + 9, 8, 4); }
    if (name === 'shop') { g.fillRect(W / 2 - 6, wallTop + 8, 12, 6); }
    if (name === 'trial') { g.beginPath(); g.arc(W / 2, wallTop + 11, 4, 0, Math.PI * 2); g.fill(); }
  }
  if (name === 'lighthouse') {
    g.fillStyle = '#d84838';
    for (let y = wallTop + 20; y < H - 40; y += 40) g.fillRect(4, y, W - 8, 14);
    g.fillStyle = '#fff6a0';
    g.fillRect(W / 2 - 8, wallTop - 10, 16, 12);
  }
  if (name === 'hut_snow') {
    g.fillStyle = '#ffffff';
    g.fillRect(0, roofH - 6, W, 4);
  }
  return c;
}

// ------------------------------------------------------------ 置き物（仮の絵）
export function fallbackProp(name: string): HTMLCanvasElement {
  const mh = mihateProp(name);
  if (mh) return mh;
  const big: Record<string, [number, number]> = {
    bed: [32, 52], bookshelf: [32, 52], fridge: [32, 52], heal_machine: [64, 44], sofa: [64, 36], table: [64, 36],
    desk: [64, 40], statue: [32, 56], torii: [96, 80], well: [32, 40], boat: [64, 40], fountain: [64, 52], palm: [56, 88],
    machine: [32, 52], shelf_goods: [64, 52], kotatsu: [64, 40], altar: [64, 48], counter_top: [32, 32], window: [32, 32],
    clock: [32, 40], tv: [32, 40], pc: [32, 40], pc_terminal: [32, 48], lamp: [16, 56], lantern: [24, 44], cart: [48, 36],
    rune_stone: [32, 48], snowman: [32, 40], boulder: [32, 32], sign_board: [48, 40],
  };
  const [w, h] = big[name] ?? [32, 32];
  const [c, g] = canvas(w, h);
  const box = (x: number, y: number, bw: number, bh: number, fill: string, edge = '#2a2028') => {
    g.fillStyle = edge;
    g.fillRect(x, y, bw, bh);
    g.fillStyle = fill;
    g.fillRect(x + 1, y + 1, bw - 2, bh - 2);
    g.fillStyle = 'rgba(255,255,255,0.25)';
    g.fillRect(x + 1, y + 1, bw - 2, 2);
  };
  switch (name) {
    case 'bed': box(2, 6, 28, 44, '#e8e0f8'); box(4, 8, 24, 10, '#ffffff'); box(2, 22, 28, 28, '#5878c8'); break;
    case 'bookshelf': box(1, 2, 30, 48, '#8a5a30'); for (let y = 8; y < 48; y += 12) for (let x = 4; x < 28; x += 4) { g.fillStyle = ['#c84848', '#4878c8', '#48a858', '#d8b848'][(x + y) % 4]; g.fillRect(x, y, 3, 9); } break;
    case 'fridge': box(3, 2, 26, 48, '#e8eef4'); g.fillStyle = '#9098a8'; g.fillRect(6, 18, 20, 1); break;
    case 'table': box(2, 8, 60, 22, '#b07848'); break;
    case 'desk': box(2, 10, 60, 26, '#8a6040'); box(40, 2, 18, 12, '#404858'); break;
    case 'chair': box(8, 8, 16, 20, '#a06838'); break;
    case 'sofa': box(2, 6, 60, 26, '#c85858'); break;
    case 'tv': box(2, 6, 28, 22, '#303040'); g.fillStyle = '#80c0e8'; g.fillRect(5, 9, 22, 16); box(10, 28, 12, 10, '#605848'); break;
    case 'pc': case 'pc_terminal': box(4, 4, 24, 20, '#d8dce4'); g.fillStyle = '#58a8e0'; g.fillRect(7, 7, 18, 14); box(6, 26, 20, h - 28, '#b8bcc8'); break;
    case 'plant': box(10, 20, 12, 12, '#b86838'); g.fillStyle = '#48a048'; g.beginPath(); g.arc(16, 14, 10, 0, Math.PI * 2); g.fill(); break;
    case 'vase': box(10, 10, 12, 20, '#5878c8'); break;
    case 'stove': box(2, 4, 28, 26, '#d0d0d8'); g.fillStyle = '#303038'; g.fillRect(6, 8, 8, 6); g.fillRect(18, 8, 8, 6); break;
    case 'heal_machine': box(2, 4, 60, 38, '#f0f0f4'); for (let i = 0; i < 6; i++) { g.fillStyle = '#e05848'; g.beginPath(); g.arc(12 + (i % 3) * 20, 14 + Math.floor(i / 3) * 12, 4, 0, Math.PI * 2); g.fill(); } break;
    case 'shelf_goods': box(1, 2, 62, 48, '#9a7048'); for (let y = 8; y < 48; y += 12) for (let x = 4; x < 60; x += 7) { g.fillStyle = ['#e85848', '#58a8e8', '#f8d050', '#68c868'][(x + y) % 4]; g.fillRect(x, y, 5, 8); } break;
    case 'machine': box(2, 2, 28, 48, '#8890a8'); g.fillStyle = '#60f0a0'; g.fillRect(8, 10, 16, 6); break;
    case 'counter_top': box(0, 4, 32, 26, '#c89058'); break;
    case 'rug': g.fillStyle = '#b84848'; g.fillRect(0, 4, 32, 24); g.fillStyle = '#e8c868'; g.fillRect(3, 7, 26, 18); g.fillStyle = '#b84848'; g.fillRect(5, 9, 22, 14); break;
    case 'window': box(2, 2, 28, 24, '#9cd0f0', '#806040'); break;
    case 'clock': box(8, 2, 16, 36, '#8a5a30'); g.fillStyle = '#f8f0d8'; g.beginPath(); g.arc(16, 10, 6, 0, Math.PI * 2); g.fill(); break;
    case 'kotatsu': box(4, 10, 56, 26, '#d86850'); box(10, 6, 44, 8, '#a87048'); break;
    case 'altar': box(4, 12, 56, 34, '#a03828'); box(20, 2, 24, 14, '#e8c060'); break;
    case 'cushion': box(6, 12, 20, 16, '#d85878'); break;
    case 'crate': box(3, 6, 26, 24, '#b88850'); g.fillStyle = '#7a5530'; g.fillRect(4, 17, 24, 2); break;
    case 'lamp': box(6, 8, 4, 46, '#404858'); g.fillStyle = '#fff0a0'; g.fillRect(2, 0, 12, 10); break;
    case 'lantern': box(8, 14, 8, 30, '#807870'); g.fillStyle = '#f8d878'; g.fillRect(4, 2, 16, 14); break;
    case 'bench': box(2, 12, 28, 10, '#a87848'); g.fillStyle = '#5a4030'; g.fillRect(4, 22, 3, 8); g.fillRect(25, 22, 3, 8); break;
    case 'mailbox': box(10, 4, 12, 14, '#d84838'); box(14, 18, 4, 12, '#606060'); break;
    case 'flowerbed': box(1, 14, 30, 16, '#8a5a38'); for (let x = 4; x < 28; x += 5) { g.fillStyle = ['#f8d050', '#f87898', '#f8f8f0'][x % 3]; g.fillRect(x, 10 + (x % 4), 4, 4); } break;
    case 'well': box(2, 14, 28, 24, '#8a8a90'); g.fillStyle = '#203048'; g.fillRect(6, 16, 20, 6); box(4, 0, 24, 6, '#8a5a30'); break;
    case 'boat': g.fillStyle = '#8a5a30'; g.beginPath(); g.moveTo(2, 14); g.lineTo(62, 14); g.lineTo(54, 36); g.lineTo(10, 36); g.closePath(); g.fill(); break;
    case 'buoy': box(10, 10, 12, 16, '#e85838'); break;
    case 'anchor': box(13, 4, 6, 24, '#505868'); box(4, 22, 24, 6, '#505868'); break;
    case 'statue': box(8, 36, 16, 18, '#9098a0'); box(10, 6, 12, 32, '#b0b8c0'); break;
    case 'torii': g.fillStyle = '#d84828'; g.fillRect(10, 16, 8, 64); g.fillRect(78, 16, 8, 64); g.fillRect(0, 6, 96, 8); g.fillRect(6, 22, 84, 6); g.fillStyle = '#302828'; g.fillRect(0, 2, 96, 5); break;
    case 'snowman': g.fillStyle = '#f4f8fc'; g.beginPath(); g.arc(16, 28, 11, 0, Math.PI * 2); g.arc(16, 12, 8, 0, Math.PI * 2); g.fill(); g.fillStyle = '#303030'; g.fillRect(12, 10, 2, 2); g.fillRect(18, 10, 2, 2); break;
    case 'cart': box(4, 8, 40, 18, '#7a5838'); g.fillStyle = '#303030'; g.beginPath(); g.arc(12, 30, 5, 0, Math.PI * 2); g.arc(36, 30, 5, 0, Math.PI * 2); g.fill(); break;
    case 'pickaxe_rack': box(4, 10, 24, 20, '#7a5838'); break;
    case 'rune_stone': box(6, 6, 20, 40, '#788078'); g.fillStyle = '#78e8f8'; g.fillRect(12, 14, 8, 2); g.fillRect(15, 14, 2, 14); g.fillRect(12, 24, 8, 2); break;
    case 'boulder': g.fillStyle = '#6a625c'; g.beginPath(); g.ellipse(16, 18, 14, 12, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#8a827a'; g.beginPath(); g.ellipse(13, 14, 8, 6, 0, 0, Math.PI * 2); g.fill(); break;
    case 'cactus': box(12, 6, 8, 24, '#58a058'); box(4, 12, 8, 6, '#58a058'); break;
    case 'shell': g.fillStyle = '#f8d8c8'; g.beginPath(); g.ellipse(16, 22, 8, 6, 0, 0, Math.PI * 2); g.fill(); break;
    case 'fountain': g.fillStyle = '#a0a8b0'; g.beginPath(); g.ellipse(32, 36, 30, 14, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#68b8e8'; g.beginPath(); g.ellipse(32, 34, 26, 10, 0, 0, Math.PI * 2); g.fill(); box(28, 8, 8, 26, '#a0a8b0'); break;
    case 'sign_board': box(2, 4, 44, 22, '#a87848'); box(6, 26, 4, 12, '#6a4a30'); box(38, 26, 4, 12, '#6a4a30'); break;
    case 'palm': {
      g.fillStyle = '#8a6440';
      for (let y = 30; y < 88; y++) g.fillRect(26 + Math.round(Math.sin(y / 14) * 3), y, 6, 1);
      g.fillStyle = '#3a8a40';
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2;
        for (let r = 0; r < 24; r++) g.fillRect(28 + Math.cos(ang) * r, 28 + Math.sin(ang) * r * 0.55 + (r * r) / 60, 4, 3);
      }
      break;
    }
    default: box(4, 6, 24, 22, '#a89888');
  }
  return c;
}
