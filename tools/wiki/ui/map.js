/*
 * 攻略ページの ちず（tools/wiki/index.html に ビルドで うめこむ。plugin.ts の wikiHtml）。
 *  - ぜんたいず（#/maps/<たび>）: 地方の 地図に 場所を おき、みちで むすぶ。タップで 場所の なかみ、さがす で「どこに ある？」
 *  - マップの ちず（#/map/<id>/<しるし>）: ゲームの 地面・木・建物・人の 絵で えがき、しるし（どうぐ・トレーナー・でいりぐち…）を のせる。
 *    ゆび 2 本・ホイール・ボタンで 大きく／小さく、ひっぱって うごかす。しるしを タップで くわしく、よこの 一覧と つながる。
 * 絵と データは どちらも ゲームの データから ビルドで つくる（tools/wiki/collect.ts・mapgfx.ts・regions.ts）。
 * index.html からは WikiMap.init(helpers) → WikiMap.overview / embed / crumb → 書きこんだ あとに WikiMap.mount(root)。
 */
(() => {
'use strict';
const WM = window.WikiMap = {};
let H = null;
WM.init = (h) => { H = h; };
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ================================================================ 小さな 道具
/** tiles.ts の hash と おなじ（木・草むらの えらびかたを ゲームと そろえる） */
function hash(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const FILTER_OK = typeof CanvasRenderingContext2D !== 'undefined' && 'filter' in CanvasRenderingContext2D.prototype;
const DIRJ = { n: 'きた', s: 'みなみ', e: 'ひがし', w: 'にし' };
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

/** 地面の 種類の 色（絵が ない とき・小さな 見本の ちず） */
const PAL = {
  grass: '#6db556', grassDark: '#4f9443', path: '#d6bd86', pave: '#b8b0a2', sand: '#e4d199', snow: '#eef2f8', cave: '#6e5f50',
  dirt: '#a8875e', ash: '#7b7670', floor: '#c9a476', tilef: '#dcd6cc', rock: '#8a7f70', iwall: '#5d4c40', ice: '#bfe6f4',
  lava: '#e05a20', cloud: '#eef3fb', ruinfloor: '#a8a08c', void: '#0b0b12', wall: '#8a7f70', water: '#3f86d6', deep: '#2b5fa6',
  tree: '#2f6b34', tall: '#3a8a40',
};
const LAYER = ['grass', 'snow', 'sand', 'dirt', 'ash', 'cave', 'ruinfloor', 'ice', 'path', 'pave', 'floor', 'tilef', 'cloud', 'void', 'iwall', 'wall'];
const CRISP = new Set(['floor', 'tilef', 'iwall', 'void']);
const WATER = new Set(['~', 'w', 'W', 'b']);
const DEEP = new Set(['w', 'W']);

// ================================================================ 絵（ゲームの public/sprites/field/ か、手もとの 版の 1 枚絵）
const imgCache = new Map();
function loadImg(url) {
  let p = imgCache.get(url);
  if (!p) {
    p = new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = url; });
    imgCache.set(url, p);
  }
  return p;
}
/** 絵の 1 まい: { img, x, y, w, h, k（ゲームの 大きさに たいする わりあい）, strip（歩く 絵の 立ちの 4 コマ） } */
async function art(name) {
  if (!name) return null;
  const fa = H.D.fieldArt;
  if (fa.atlas) {
    const e = fa.index[name];
    if (!e) return null;
    const img = await loadImg(fa.atlas);
    return img && { img, x: e[0], y: e[1], w: e[2], h: e[3], k: e[4], strip: name.startsWith('chars/') || name === 'player' || name === 'npc1' };
  }
  const img = await loadImg(fa.dir + name + '.png');
  return img && { img, x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight, k: 1, strip: false };
}
const FACE_ROW = { down: 0, left: 1, right: 2, up: 3 };
/** 歩く 絵の 立ちの コマの 位置（左上） */
function charFrame(a, facing) {
  const r = FACE_ROW[facing] ?? 0;
  return a.strip ? [a.x + r * 32, a.y] : [a.x + (r * 3 + 1) * 32, a.y];
}
/** 歩く 絵の 顔（しるしの まるの 中）: CSS の 背景。大きさは しるしの --ps に あわせる（顔の はば 28 ドットが まるの はば） */
function faceCss(s) {
  if (!s || s.startsWith('mon:')) return '';
  const fa = H.D.fieldArt;
  const u = (v) => `calc(var(--ps) * ${(v / 28).toFixed(4)})`;
  if (fa.atlas) {
    const e = fa.index[s];
    if (!e) return '';
    return `background-image:url(${fa.atlas});background-size:${u(fa.w)} ${u(fa.h)};background-position:${u(-(e[0] + 2))} ${u(-(e[1] + 1))}`;
  }
  return `background-image:url(${fa.dir}${s}.png);background-size:${u(384)} ${u(48)};background-position:${u(-(32 + 2))} ${u(-1)}`;
}
/** モンスターの 絵（図鑑の 絵）を 読む: 図鑑の 1 枚絵 か 1 まいずつ */
async function monImg(sp) {
  const a = H.D.sprites;
  if (a.atlas) {
    const i = a.index[sp];
    if (i == null) return null;
    const img = await loadImg(a.atlas);
    if (!img) return null;
    const c = img.naturalWidth / a.cols;
    return { img, x: (i % a.cols) * c, y: Math.floor(i / a.cols) * c, w: c, h: c };
  }
  const img = await loadImg(`${a.dir}${sp}_front.png`);
  return img && { img, x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight };
}

const TINT = {
  snow: 'brightness(1.28) saturate(0.35)', ash: 'grayscale(0.7) brightness(0.85)', dry: 'sepia(0.5) saturate(1.25) hue-rotate(-12deg)',
  teal: 'hue-rotate(22deg) saturate(0.85)', fog: 'hue-rotate(28deg) saturate(0.7)', sea: 'saturate(0.6) brightness(1.05)',
  alpine: 'sepia(0.45) saturate(1.1) hue-rotate(-8deg)', cloud: 'saturate(0.45) brightness(1.3)', green: 'hue-rotate(95deg)', yellow: 'hue-rotate(45deg) saturate(1.2)',
};
/** テーマの 木・草むらの 色（art.ts の themeArt と look.ts の lookTrees・lookTall に にせる） */
function themeTint(theme, gx) {
  let tree = null, tall = null;
  if (theme === 'snow') tree = tall = 'snow';
  else if (theme === 'volcano') tree = tall = 'ash';
  else if (theme === 'beach' || theme === 'sea') tall = 'dry';
  else if (theme === 'fog_sea') tree = tall = 'teal';
  else if (theme === 'canyon' || theme === 'desert') tree = tall = 'dry';
  else if (theme === 'sky') tall = 'teal';
  else if (theme === 'highland') { tree = 'teal'; tall = 'dry'; }
  if (gx.treeTint) tree = gx.treeTint;
  if (gx.tall) tall = gx.tall;
  return { tree, tall };
}
/** 絵の 1 まいを その 大きさに した キャンバス（色を かえる ときも） */
const spriteCache = new Map();
function spriteCanvas(a, S, tint, flip = false, frame = null) {
  const key = `${a.img.src}|${a.x},${a.y}|${S}|${tint}|${flip}|${frame}`;
  let c = spriteCache.get(key);
  if (c) return c;
  const [sx, sy, sw, sh] = frame ?? [a.x, a.y, a.w, a.h];
  const dw = Math.max(1, Math.round((sw / (frame ? 1 : a.k)) * S));
  const dh = Math.max(1, Math.round((sh / (frame ? 1 : a.k)) * S));
  c = mk(dw, dh);
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = dw < sw;
  if (tint && FILTER_OK && TINT[tint]) g.filter = TINT[tint];
  if (flip) { g.translate(dw, 0); g.scale(-1, 1); }
  g.drawImage(a.img, sx, sy, sw, sh, 0, 0, dw, dh);
  spriteCache.set(key, c);
  return c;
}

// ================================================================ マップを えがく
/** 1 マスの 大きさ（キャンバスが 大きく なりすぎない ように） */
function tpFor(w, h) {
  const t = Math.floor(Math.sqrt(3.2e6 / (w * h)));
  return Math.max(8, Math.min(32, t - (t % 4)));
}

/** なめらかな ノイズ（-1〜1。マップの 画素ごと） */
function noiseField(W, H, cell) {
  const gw = Math.ceil(W / cell) + 2, gh = Math.ceil(H / cell) + 2;
  const grid = new Float32Array(gw * gh);
  for (let i = 0; i < grid.length; i++) grid[i] = hash(i % gw, Math.floor(i / gw), 77) * 2 - 1;
  const out = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const fy = y / cell, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty);
    for (let x = 0; x < W; x++) {
      const fx = x / cell, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx);
      const a = grid[y0 * gw + x0], b = grid[y0 * gw + x0 + 1], c = grid[(y0 + 1) * gw + x0], d = grid[(y0 + 1) * gw + x0 + 1];
      out[y * W + x] = (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
    }
  }
  return out;
}

/** マスごとの なめらかな ノイズ（0〜1。大きな まだら） */
function tileNoise(w, h, cell) {
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fx = x / cell, fy = y / cell, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = hash(x0, y0, 5), b = hash(x0 + 1, y0, 5), c = hash(x0, y0 + 1, 5), d = hash(x0 + 1, y0 + 1, 5);
    out[y * w + x] = (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
  }
  return out;
}

/**
 * マスの 形を ぼかして ノイズで ゆらした かたち（白）。ゲームの 地面の 境目（角が まるく、ゆるく 波うつ）に にせる。
 * crisp なら マスどおりに くっきり。th は しきい値（小さいほど ふとる）
 */
function shapeMask(m, TP, test, opt = {}) {
  const { w, h } = m;
  const W = w * TP, Hh = h * TP;
  const low = mk(w + 2, h + 2);
  const lg = low.getContext('2d');
  const id = lg.createImageData(w + 2, h + 2);
  let any = false;
  for (let y = -1; y <= h; y++) {
    for (let x = -1; x <= w; x++) {
      const cx = Math.min(w - 1, Math.max(0, x)), cy = Math.min(h - 1, Math.max(0, y));
      if (!test(cx, cy)) continue;
      any = true;
      const i = ((y + 1) * (w + 2) + x + 1) * 4;
      id.data[i] = id.data[i + 1] = id.data[i + 2] = id.data[i + 3] = 255;
    }
  }
  if (!any) return null;
  lg.putImageData(id, 0, 0);
  const c = mk(W, Hh);
  const g = c.getContext('2d');
  if (opt.crisp) {
    g.imageSmoothingEnabled = false;
    g.drawImage(low, -TP, -TP, (w + 2) * TP, (h + 2) * TP);
    return c;
  }
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(low, -TP, -TP, (w + 2) * TP, (h + 2) * TP);
  const d = g.getImageData(0, 0, W, Hh);
  const a = d.data, nz = opt.noise, amp = opt.amp ?? 0.2, th = (opt.th ?? 0.5) * 255;
  for (let i = 0, p = 0; i < a.length; i += 4, p++) {
    const v = a[i + 3] + (nz ? nz[p] * amp * 255 : 0);
    const on = v >= th ? 255 : 0;
    a[i] = a[i + 1] = a[i + 2] = 255;
    a[i + 3] = on;
  }
  g.putImageData(d, 0, 0);
  return c;
}

/** 地面の 絵（テクスチャ）を その 大きさに した 模様 */
async function texPattern(g, file, S, fallback) {
  const a = file ? await art(file) : null;
  if (!a) return fallback;
  const size = Math.max(4, Math.round(256 * S));
  const key = `tex|${file}|${size}`;
  let c = spriteCache.get(key);
  if (!c) {
    c = mk(size, size);
    const cg = c.getContext('2d');
    cg.imageSmoothingEnabled = size < a.w;
    cg.drawImage(a.img, a.x, a.y, a.w, a.h, 0, 0, size, size);
    spriteCache.set(key, c);
  }
  return g.createPattern(c, 'repeat');
}

/** 形に 模様を ぬって 重ねる */
function paint(g, mask, fill, alpha = 1) {
  if (!mask) return;
  const mg = mask.getContext('2d');
  mg.globalCompositeOperation = 'source-in';
  mg.fillStyle = fill;
  mg.fillRect(0, 0, mask.width, mask.height);
  mg.globalCompositeOperation = 'source-over';
  g.globalAlpha = alpha;
  g.drawImage(mask, 0, 0);
  g.globalAlpha = 1;
}

const renderCache = new Map();
/** マップ全体の 絵（キャンバス）。TP は 1 マスの ドット */
function renderMap(m, TP) {
  const key = m.id + '|' + TP;
  let p = renderCache.get(key);
  if (!p) {
    p = drawMap(m, TP);
    renderCache.set(key, p);
    if (renderCache.size > 6) renderCache.delete(renderCache.keys().next().value);
  }
  return p;
}

async function drawMap(m, TP) {
  const gx = m.gx, S = TP / 32, { w, h } = m;
  const W = w * TP, Hh = h * TP;
  const ch = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? ' ' : m.rows[y][x] ?? ' ');
  const kindAt = (x, y) => gx.k[ch(x, y)] ?? gx.d;
  const cv = mk(W, Hh);
  const g = cv.getContext('2d');
  const pat = async (kind) => texPattern(g, gx.tex[kind], S, PAL[kind] ?? '#888');
  const nz = noiseField(W, Hh, Math.max(6, TP * 0.9));
  await nextFrame();
  // ---- 地面
  g.fillStyle = await pat(gx.d);
  g.fillRect(0, 0, W, Hh);
  const kinds = new Set();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) kinds.add(kindAt(x, y));
  // 草地の まだら（森の 床・草むらの 下を くらく）
  if (kinds.has('grass') && gx.tex.grassDark) {
    const blot = tileNoise(w, h, 6);
    const dark = shapeMask(m, TP, (x, y) => kindAt(x, y) === 'grass' && ('T"'.includes(ch(x, y)) || blot[y * w + x] > 0.62), { noise: nz, amp: 0.28 });
    paint(g, dark, await pat('grassDark'), 0.85);
  }
  for (const k of LAYER) {
    if (k === gx.d || !kinds.has(k) || k === 'wall') continue;
    const crisp = CRISP.has(k) || m.theme === 'indoor';
    const mask = shapeMask(m, TP, (x, y) => kindAt(x, y) === k, { crisp, noise: nz, amp: k === 'path' || k === 'pave' ? 0.16 : 0.24 });
    paint(g, mask, k === 'void' ? PAL.void : await pat(k));
    await nextFrame();
  }
  // ---- 崖（上面）と 屋内の 壁
  const isWall = (x, y) => ch(x, y) === 'X';
  if (kinds.has('wall')) {
    const mask = shapeMask(m, TP, isWall, { noise: nz, amp: 0.1, th: 0.5 });
    paint(g, mask, await pat(gx.top));
    // 洞窟・遺跡の 壁の 上は くらく（歩ける 床と みわける）
    if (gx.top === 'rock' || m.theme === 'cave') paint(g, shapeMask(m, TP, isWall, { noise: nz, amp: 0.1, th: 0.5 }), 'rgba(8,6,16,0.42)');
  }
  // ---- 水・溶岩
  const water = shapeMask(m, TP, (x, y) => WATER.has(ch(x, y)), { noise: nz, amp: 0.18, th: 0.36 });
  if (water) {
    const bank = m.theme === 'beach' || m.theme === 'sea' || m.theme === 'fog_sea' ? await pat('sand') : 'rgba(70,52,30,0.5)';
    paint(g, water, bank);
    const inner = shapeMask(m, TP, (x, y) => WATER.has(ch(x, y)), { noise: nz, amp: 0.18, th: 0.52 });
    paint(g, inner, await texPattern(g, gx.tex.water, S, PAL.water));
    paint(g, shapeMask(m, TP, (x, y) => DEEP.has(ch(x, y)), { noise: nz, amp: 0.2 }), 'rgba(8,36,104,0.42)');
  }
  const lava = shapeMask(m, TP, (x, y) => ch(x, y) === 'L', { noise: nz, amp: 0.2, th: 0.4 });
  if (lava) {
    paint(g, lava, 'rgba(60,20,10,0.7)');
    paint(g, shapeMask(m, TP, (x, y) => ch(x, y) === 'L', { noise: nz, amp: 0.2, th: 0.55 }), await texPattern(g, gx.tex.lava, S, PAL.lava));
  }
  await nextFrame();
  // ---- マスごとの 飾り（地面の 上）
  const rock = await pat('rock');
  const iwallP = await pat('iwall');
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = ch(x, y), px = x * TP, py = y * TP;
      if ((c === 'X' || c === '|') && ch(x, y + 1) !== c && y + 1 < h) {
        // 崖・壁の 正面（南むき）
        const fh = Math.round(TP * (c === 'X' ? 0.55 : 0.6));
        g.fillStyle = c === 'X' ? rock : iwallP;
        g.fillRect(px, py + TP - fh, TP, fh);
        g.fillStyle = 'rgba(0,0,0,0.32)';
        g.fillRect(px, py + TP - fh, TP, fh);
        g.fillStyle = 'rgba(255,255,255,0.22)';
        g.fillRect(px, py + TP - fh, TP, Math.max(1, TP / 16));
        g.fillStyle = 'rgba(0,0,0,0.25)';
        g.fillRect(px, py + TP, TP, Math.round(TP * 0.18));
      }
      if (c === 'v') {
        // 段差（下へ とびおりる）
        g.fillStyle = 'rgba(70,45,20,0.55)';
        g.fillRect(px, py + TP * 0.62, TP, TP * 0.24);
        g.fillStyle = 'rgba(255,255,230,0.35)';
        g.fillRect(px, py + TP * 0.58, TP, Math.max(1, TP / 14));
        g.fillStyle = 'rgba(0,0,0,0.18)';
        g.fillRect(px, py + TP * 0.86, TP, TP * 0.14);
      } else if (c === '*') {
        const cols = ['#f4f0f8', '#f8d040', '#f07090', '#a0c8f8'];
        for (let i = 0; i < 4; i++) {
          g.fillStyle = cols[Math.floor(hash(x, y, 20 + i) * 4)];
          const r = Math.max(1, TP / 12);
          g.fillRect(px + hash(x, y, 30 + i) * (TP - r * 2), py + hash(x, y, 40 + i) * (TP - r * 2), r * 2, r * 2);
        }
      } else if (c === 'i') {
        g.strokeStyle = 'rgba(255,255,255,0.6)';
        g.lineWidth = Math.max(1, TP / 16);
        g.beginPath();
        g.moveTo(px + TP * 0.2, py + TP * 0.7);
        g.lineTo(px + TP * 0.45, py + TP * 0.45);
        if (hash(x, y, 9) > 0.5) { g.moveTo(px + TP * 0.55, py + TP * 0.85); g.lineTo(px + TP * 0.8, py + TP * 0.6); }
        g.stroke();
      } else if (c === 'b') {
        const horiz = WATER.has(ch(x, y - 1)) || WATER.has(ch(x, y + 1)) ? !(ch(x - 1, y) !== 'b' && ch(x + 1, y) !== 'b' && (ch(x, y - 1) === 'b' || ch(x, y + 1) === 'b')) : false;
        g.fillStyle = '#7a5230';
        g.fillRect(px, py, TP, TP);
        g.fillStyle = '#b08050';
        const n = 4;
        for (let i = 0; i < n; i++) {
          if (horiz) g.fillRect(px + (i * TP) / n + 1, py + 1, TP / n - 2, TP - 2);
          else g.fillRect(px + 1, py + (i * TP) / n + 1, TP - 2, TP / n - 2);
        }
      } else if (c === 'K') {
        g.fillStyle = '#6a4024'; g.fillRect(px, py + TP * 0.1, TP, TP * 0.85);
        g.fillStyle = '#b07a48'; g.fillRect(px, py + TP * 0.1, TP, TP * 0.35);
      } else if (c === 'm') {
        g.fillStyle = '#7a2a28'; g.fillRect(px + TP * 0.03, py + TP * 0.19, TP * 0.94, TP * 0.69);
        g.fillStyle = '#c84a40'; g.fillRect(px + TP * 0.1, py + TP * 0.25, TP * 0.8, TP * 0.56);
      } else if (c === '^') {
        for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#8a6a48' : '#b8946a'; g.fillRect(px, py + (i * TP) / 4, TP, TP / 4); }
      } else if (c === 'G') {
        g.fillStyle = '#6a4a2a'; g.fillRect(px + TP * 0.08, py + TP * 0.2, TP * 0.84, TP * 0.65);
        g.fillStyle = '#c89a5a'; g.fillRect(px + TP * 0.14, py + TP * 0.26, TP * 0.72, TP * 0.5);
      } else if (c === 'V') {
        g.fillStyle = '#5a3a1a';
        g.fillRect(px + TP * 0.28, py, TP * 0.08, TP); g.fillRect(px + TP * 0.64, py, TP * 0.08, TP);
        for (let i = 0; i < 3; i++) g.fillRect(px + TP * 0.28, py + TP * (0.2 + i * 0.3), TP * 0.44, TP * 0.07);
      } else if (c === 'Z') {
        g.fillStyle = '#2e7a2e';
        for (let i = 0; i < 4; i++) g.fillRect(px + TP * (0.12 + i * 0.22), py, TP * 0.09, TP);
        g.fillStyle = '#58b048';
        for (let i = 0; i < 6; i++) g.fillRect(px + hash(x, y, 50 + i) * TP * 0.85, py + hash(x, y, 60 + i) * TP * 0.85, TP * 0.15, TP * 0.12);
      } else if (c === 'N' || c === 'd') {
        g.strokeStyle = c === 'N' ? 'rgba(170,190,215,0.7)' : 'rgba(150,110,60,0.45)';
        g.lineWidth = Math.max(1, TP / 14);
        g.beginPath();
        for (let i = 0; i < 2; i++) { const yy = py + TP * (0.3 + i * 0.4); g.moveTo(px + TP * 0.1, yy); g.quadraticCurveTo(px + TP * 0.5, yy - TP * 0.15, px + TP * 0.9, yy); }
        g.stroke();
      } else if (c === 'M') {
        g.fillStyle = '#3a3a44'; for (let i = 0; i < 4; i++) g.fillRect(px + TP * (0.1 + i * 0.25), py + TP * 0.05, TP * 0.08, TP * 0.9);
        g.fillRect(px, py + TP * 0.2, TP, TP * 0.08); g.fillRect(px, py + TP * 0.7, TP, TP * 0.08);
      }
      // 影（光は 左上から）
      if (c === 'T' || c === 'P' || c === 'Y' || c === 'o' || c === 'R' || c === 'k') {
        g.fillStyle = 'rgba(8,24,12,0.28)';
        g.beginPath();
        g.ellipse(px + TP * 0.56, py + TP * 0.86, TP * (c === 'o' || c === 'k' ? 0.42 : 0.62), TP * 0.16, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  await nextFrame();
  // ---- 立っている 物（足もとの y 順に）
  const list = [];
  const tint = themeTint(m.theme, gx);
  const trees = {};
  for (const k of ['round', 'oak', 'pine', 'sakura']) trees[k] = await art('tree_' + k);
  const tall = [];
  for (let i = 0; i < 9; i++) tall.push(await art('tall_' + i));
  const rockA = ['cave', 'volcano', 'mountain', 'canyon', 'desert', 'highland', 'fog_sea'].includes(m.theme) ? (await art('props/boulder')) || (await art('prop_rock')) : await art('prop_rock');
  const signA = await art('prop_sign');
  const pillarA = await art('ruin_pillar');
  const bushA = await art('prop_bush');
  const put = (a, gx0, gy0, foot, t, flip, alpha = 1) => {
    if (!a) return;
    const c = spriteCanvas(a, S, t, flip);
    list.push({ y: foot, draw: () => { g.globalAlpha = alpha; g.drawImage(c, Math.round(gx0 * S), Math.round(gy0 * S)); g.globalAlpha = 1; } });
  };
  const aw = (a) => (a.w / a.k);
  const ah = (a) => (a.h / a.k);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = ch(x, y), sx = x * 32, sy = y * 32, foot = sy + 31;
      if (c === 'T') {
        const hh = hash(x, y, 3);
        const border = x < 2 || y < 2 || x >= w - 2 || y >= h - 2;
        let k = hh < 0.22 ? 'pine' : hh < 0.47 ? 'oak' : 'round';
        const th = m.theme;
        if (!border && hash(x, y, 4) < 0.5 && (th === 'village' || th === 'shrine' || th === 'sky')) k = 'sakura';
        if (th === 'forest' && hh < 0.5) k = 'pine';
        if (th === 'mountain' || th === 'snow') k = hh < 0.7 ? 'pine' : 'oak';
        if (th === 'canyon') k = hh < 0.6 ? 'pine' : 'round';
        if (th === 'desert') k = 'round';
        if (th === 'fog_sea') k = hh < 0.65 ? 'pine' : 'round';
        if (th === 'highland') k = hh < 0.75 ? 'pine' : 'round';
        const inner = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => ch(x + dx, y + dy) === 'T');
        const jx = inner ? Math.floor(hash(x, y, 13) * 9) - 4 : 0;
        const jy = inner ? Math.floor(hash(x, y, 14) * 5) - 2 : 0;
        const a = trees[k];
        if (a) put(a, sx + 16 - aw(a) / 2 + jx, sy + 32 - ah(a) + jy, foot, tint.tree);
      } else if (c === 'P' || c === 'Y') {
        const a = c === 'P' ? trees.pine : trees.round;
        const jx = Math.floor(hash(x, y, 13) * 5) - 2;
        if (a) put(a, sx + 16 - aw(a) / 2 + jx, sy + 32 - ah(a), foot, c === 'P' ? 'snow' : 'dry');
      } else if (c === '"') {
        const i = Math.floor(hash(x, y, 11) * 18);
        const a = tall[i >> 1];
        if (a) put(a, sx + 16 - aw(a) / 2 + Math.floor(hash(x, y, 12) * 7) - 3, sy + 34 + Math.floor(hash(x, y, 15) * 3) - 1 - ah(a), sy + 18, tint.tall, !!(i & 1));
      } else if (c === 'o' || c === 'k') {
        if (rockA) put(rockA, sx + 16 - aw(rockA) / 2, sy + 30 - ah(rockA), foot, c === 'k' ? 'ash' : null);
        if (c === 'k') list.push({ y: foot + 0.1, draw: () => {
          g.strokeStyle = '#2a2420'; g.lineWidth = Math.max(1, S * 2);
          g.beginPath(); g.moveTo((sx + 12) * S, (sy + 10) * S); g.lineTo((sx + 17) * S, (sy + 18) * S); g.lineTo((sx + 13) * S, (sy + 24) * S);
          g.moveTo((sx + 17) * S, (sy + 18) * S); g.lineTo((sx + 23) * S, (sy + 21) * S); g.stroke();
        } });
      } else if (c === 'B') {
        if (bushA) put(bushA, sx + 16 - aw(bushA) / 2, sy + 31 - ah(bushA), foot, 'ash');
        list.push({ y: foot + 0.1, draw: () => {
          g.fillStyle = '#c8b070';
          for (let i = 0; i < 5; i++) g.fillRect((sx + 6 + hash(x, y, 70 + i) * 20) * S, (sy + 8 + hash(x, y, 80 + i) * 18) * S, Math.max(1, 2 * S), Math.max(1, 2 * S));
        } });
      } else if (c === 'S') {
        if (signA) put(signA, sx + 16 - aw(signA) / 2, sy + 31 - ah(signA), foot);
      } else if (c === 'R') {
        if (pillarA) put(pillarA, sx + 16 - aw(pillarA) / 2, sy + 32 - ah(pillarA), foot);
      } else if (c === '#') {
        const l = ch(x - 1, y) === '#', r = ch(x + 1, y) === '#';
        list.push({ y: foot - 4, draw: () => {
          const xa = l ? 0 : 12, xb = r ? 32 : 20;
          for (const ry of [10, 20]) { g.fillStyle = '#3a2414'; g.fillRect((sx + xa) * S, (sy + ry - 1) * S, (xb - xa) * S, 6 * S); g.fillStyle = '#9a6838'; g.fillRect((sx + xa) * S, (sy + ry) * S, (xb - xa) * S, 4 * S); }
          g.fillStyle = '#3a2414'; g.fillRect((sx + 12) * S, (sy + 4) * S, 8 * S, 26 * S);
          g.fillStyle = '#b07a42'; g.fillRect((sx + 13) * S, (sy + 5) * S, 6 * S, 24 * S);
        } });
      }
    }
  }
  // 建物
  for (const b of gx.bld) {
    const a = b.s ? await art(b.s) : null;
    const foot = (b.y + b.h) * 32 - 1;
    if (a) put(a, (b.x + b.dx) * 32 + 16 - aw(a) / 2, (b.y + b.h) * 32 + 3 - ah(a), foot, b.tint ?? null, false, b.cond ? 0.6 : 1);
    else list.push({ y: foot, draw: () => { g.fillStyle = '#8a6a4a'; g.fillRect(b.x * TP, b.y * TP, b.w * TP, b.h * TP); } });
  }
  // 置き物
  for (const [x, y, s, fw, fh, fl] of gx.dec) {
    const sx = x * 32, sy = y * 32;
    const a = s ? await art(s) : null;
    const flat = fl & 2;
    if (a) put(a, sx + (fw * 32) / 2 - aw(a) / 2, sy + fh * 32 - 2 - ah(a) + (flat ? 2 : 0), flat ? sy : (y + fh) * 32 - 1, null, false, fl & 4 ? 0.6 : 1);
    else if (fl & 1) list.push({ y: (y + fh) * 32 - 1, draw: () => {
      g.globalAlpha = fl & 4 ? 0.5 : 0.85;
      g.fillStyle = 'rgba(60,50,40,0.75)';
      g.beginPath(); g.roundRect?.(sx * S + TP * 0.12, sy * S + TP * 0.12, fw * TP - TP * 0.24, fh * TP - TP * 0.24, TP * 0.2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(sx * S + TP * 0.2, sy * S + TP * 0.18, fw * TP - TP * 0.4, TP * 0.1);
      g.globalAlpha = 1;
    } });
  }
  // 人
  for (const [x, y, s, f, cond] of gx.chr) {
    const sx = x * 32, sy = y * 32;
    if (s.startsWith('mon:')) {
      const mi = await monImg(s.slice(4));
      if (mi) list.push({ y: sy + 30, draw: () => { g.globalAlpha = cond ? 0.55 : 1; g.imageSmoothingEnabled = true; g.drawImage(mi.img, mi.x, mi.y, mi.w, mi.h, (sx - 4) * S, (sy - 8) * S, 40 * S, 40 * S); g.globalAlpha = 1; } });
      continue;
    }
    const a = await art(s);
    if (!a) continue;
    const [fx, fy] = charFrame(a, f);
    const c = spriteCanvas(a, S, null, false, [fx, fy, 32, 48]);
    list.push({ y: sy + 30, draw: () => {
      g.globalAlpha = cond ? 0.55 : 1;
      g.fillStyle = 'rgba(8,24,12,0.3)'; g.fillRect((sx + 8) * S, (sy + 28) * S, 16 * S, 3 * S);
      g.drawImage(c, Math.round(sx * S), Math.round((sy + 32 - 48) * S));
      g.globalAlpha = 1;
    } });
  }
  list.sort((a, b) => a.y - b.y);
  for (let i = 0; i < list.length; i++) {
    list[i].draw();
    if (i % 1500 === 1499) await nextFrame();
  }
  if (gx.under) { g.fillStyle = 'rgba(10,40,90,0.35)'; g.fillRect(0, 0, W, Hh); }
  return cv;
}

/** 小さな 見本の ちず（色だけ。全体図の 一覧で つかう） */
function thumb(m, px) {
  const gx = m.gx, { w, h } = m;
  const c = mk(w * px, h * px);
  const g = c.getContext('2d');
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const t = m.rows[y][x] ?? ' ';
      g.fillStyle = WATER.has(t) ? (DEEP.has(t) ? PAL.deep : PAL.water) : t === 'T' || t === 'P' ? PAL.tree : t === '"' ? PAL.tall : t === 'L' ? PAL.lava
        : t === 'X' ? '#5e5448' : t === 'o' || t === 'k' ? '#7a7066' : PAL[gx.k[t] ?? gx.d] ?? '#888';
      g.fillRect(x * px, y * px, px, px);
    }
  }
  g.fillStyle = '#a0583a';
  for (const b of gx.bld) g.fillRect(b.x * px, b.y * px, b.w * px, b.h * px);
  return c;
}

// ================================================================ しるし（どうぐ・トレーナー・でいりぐち…）
const TYPES = [
  ['exit', 'でいりぐち'], ['trainer', 'トレーナー'], ['item', 'どうぐ'], ['npc', 'ひと・しせつ'], ['symbol', 'ぬし・でんせつ'],
  ['puzzle', 'しかけ'], ['sign', 'たてふだ・めじるし'],
];
const TYPE_OF = { boss: 'trainer', hidden: 'item', landmark: 'sign' };
const SVG = {
  item: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#f8f8f0" stroke="#283048" stroke-width="2"/><path d="M2 12a10 10 0 0 1 20 0z" fill="#e85848" stroke="#283048" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="#fff" stroke="#283048" stroke-width="2"/></svg>',
  hidden: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="#fff8" stroke="#8a6a10" stroke-width="2" stroke-dasharray="3 2.4"/><path d="M12 5l1.6 4.4L18 11l-4.4 1.6L12 17l-1.6-4.4L6 11l4.4-1.6z" fill="#e8b818"/></svg>',
  door: '<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2" fill="#7a4a24" stroke="#2a1a0c" stroke-width="1.6"/><circle cx="15.5" cy="12.5" r="1.4" fill="#f8d040"/></svg>',
  arrow: '<svg viewBox="0 0 24 24"><path d="M12 3l8 9h-5v9H9v-9H4z" fill="#fff" stroke="#14306a" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  warp: '<svg viewBox="0 0 24 24"><path d="M4 20h16l-3-7H7z" fill="#5a4a3a"/><path d="M7 13l2-6h6l2 6z" fill="#2a2018"/><path d="M12 3v7m-3-3l3 3 3-3" stroke="#fff" stroke-width="2" fill="none"/></svg>',
  heal: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" fill="#fff" stroke="#c03040" stroke-width="1.6"/><path d="M10 6h4v4h4v4h-4v4h-4v-4H6v-4h4z" fill="#e04050"/></svg>',
  shop: '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1.4 12H6.4z" fill="#3a78c8" stroke="#183058" stroke-width="1.6"/><path d="M9 8V6a3 3 0 0 1 6 0v2" stroke="#183058" stroke-width="1.8" fill="none"/></svg>',
  pc: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2" fill="#4a5a78" stroke="#1a2438" stroke-width="1.6"/><rect x="5.5" y="6.5" width="13" height="7" fill="#8fe0ff"/><path d="M9 20h6l-1-4h-4z" fill="#4a5a78"/></svg>',
  quest: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#f8c838" stroke="#7a5a08" stroke-width="1.6"/><path d="M11 6h2.4l-.4 8h-1.6zM11 16h2.4v2.4H11z" fill="#3a2a04"/></svg>',
  gift: '<svg viewBox="0 0 24 24"><rect x="4" y="9" width="16" height="11" rx="1.5" fill="#e86a8a" stroke="#6a1a30" stroke-width="1.5"/><rect x="3" y="7" width="18" height="4" rx="1" fill="#f08aa4" stroke="#6a1a30" stroke-width="1.5"/><path d="M12 7v13" stroke="#f8e070" stroke-width="2.4"/></svg>',
  badge: '<svg viewBox="0 0 24 24"><path d="M8 2h8l-2 7h-4z" fill="#3a78c8"/><circle cx="12" cy="15" r="7" fill="#f0c040" stroke="#7a5a08" stroke-width="1.6"/><path d="M12 11l1.2 2.6 2.8.3-2.1 1.9.6 2.8-2.5-1.5-2.5 1.5.6-2.8-2.1-1.9 2.8-.3z" fill="#fff6c0"/></svg>',
  relearn: '<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2" fill="#f4ecd0" stroke="#6a5030" stroke-width="1.6"/><path d="M8 8h8M8 12h8M8 16h5" stroke="#6a5030" stroke-width="1.6"/></svg>',
  talk: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H10l-4 4v-4H4z" fill="#fff" stroke="#2a3a5a" stroke-width="1.6" stroke-linejoin="round"/><circle cx="9" cy="10.5" r="1.2" fill="#2a3a5a"/><circle cx="12" cy="10.5" r="1.2" fill="#2a3a5a"/><circle cx="15" cy="10.5" r="1.2" fill="#2a3a5a"/></svg>',
  sign: '<svg viewBox="0 0 24 24"><rect x="11" y="10" width="2.4" height="11" fill="#6a4424"/><rect x="4" y="4" width="16" height="8" rx="1.5" fill="#c89a5a" stroke="#5a3a18" stroke-width="1.5"/><path d="M7 8h10" stroke="#5a3a18" stroke-width="1.4"/></svg>',
  landmark: '<svg viewBox="0 0 24 24"><path d="M6 21V3" stroke="#3a2a1a" stroke-width="2"/><path d="M7 4h12l-3 4 3 4H7z" fill="#3cb050" stroke="#14501e" stroke-width="1.4"/></svg>',
  puzzle: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#ff2fb0" stroke="#6a0a48" stroke-width="1.6"/><path d="M9 9.5a3 3 0 1 1 4.2 2.7c-.8.4-1.2 1-1.2 1.8V15" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="12" cy="18" r="1.3" fill="#fff"/></svg>',
  hole: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="14" rx="9" ry="6" fill="#1a1a24" stroke="#6a6a80" stroke-width="1.6"/><path d="M12 4v7m-3-3l3 3 3-3" stroke="#6a3ae0" stroke-width="2.2" fill="none"/></svg>',
  crown: '<svg viewBox="0 0 24 24"><path d="M3 18l2-11 5 5 2-7 2 7 5-5 2 11z" fill="#f8c838" stroke="#6a4a04" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  zone: '<svg viewBox="0 0 24 24"><path d="M3 21c2-6 3-9 4-14 1 5 1 9 0 14M9 21c1-7 2-11 3-17 1 6 1 11 0 17M15 21c1-5 2-8 4-12 0 4-1 8-2 12" fill="#3a9a40" stroke="#1a4a1c" stroke-width="1.3"/></svg>',
  trainer: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4.5" fill="#f4c8a0" stroke="#4a2a1a" stroke-width="1.5"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7z" fill="#d84a3a" stroke="#4a1a10" stroke-width="1.5"/></svg>',
};
const ARROW_ROT = { n: 0, e: 90, s: 180, w: 270 };

/** ひとの ようじ（いちばん だいじな もの）→ しるしの 絵 */
function npcKind(n) {
  const ks = new Set(n.ev.map((e) => e.k));
  if (ks.has('heal')) return 'heal';
  if (ks.has('shop') || Object.keys(n.shops).length) return 'shop';
  if (ks.has('badge')) return 'badge';
  if (ks.has('pc')) return 'pc';
  if (ks.has('questStart') || ks.has('questClaim')) return 'quest';
  if (ks.has('relearn')) return 'relearn';
  if (ks.has('give') || ks.has('giveMon') || ks.has('starter')) return 'gift';
  if (ks.has('battle')) return 'trainer';
  return 'talk';
}
const NPC_LABEL = { heal: 'かいふく', shop: 'みせ', badge: 'しれん', pc: 'ボックス', quest: 'いらい', relearn: 'わざ おもいだし', gift: 'もらえる', trainer: 'しょうぶ', talk: 'ようじ' };

/** マップの しるしの 一覧 */
function buildPins(m) {
  const pins = [];
  const seen = new Set();
  const charAt = new Map(m.gx.chr.map(([x, y, s]) => [`${x},${y}`, s]));
  const add = (p) => {
    const k = `${p.type}|${p.x},${p.y}|${p.to ?? p.tid ?? p.item ?? ''}`;
    if (seen.has(k)) return;
    // となりあう おなじ 行き先の でいりぐち（2 マスの はばの 出口など）は 1 つに
    if (p.type === 'exit' && pins.some((q) => q.type === 'exit' && q.to === p.to && Math.abs(q.x - p.x) + Math.abs(q.y - p.y) <= 2)) return;
    seen.add(k);
    p.id = 'p' + pins.length;
    p.face = p.face ?? charAt.get(`${p.x},${p.y}`) ?? null;
    pins.push(p);
  };
  for (const e of m.gx.edges) add({ type: 'exit', how: 'edge', d: e.d, x: e.x, y: e.y, to: e.to });
  for (const b of m.gx.bld) if (b.to) add({ type: 'exit', how: 'door', x: b.x + b.dx, y: b.y + b.dy, to: b.to, cond: b.cond });
  for (const w of m.warps) add({ type: 'exit', how: w.to === m.id ? 'self' : w.dive ? 'dive' : 'warp', x: w.x, y: w.y, to: w.to, tx: w.tx, ty: w.ty, when: w.when, dive: w.dive });
  for (const t of m.trainers) add({ type: H.I.tr[t.id]?.boss ? 'boss' : 'trainer', x: t.x, y: t.y, tid: t.id, sight: t.sight, cond: t.cond });
  for (const s of m.symbols) add({ type: 'symbol', x: s.x, y: s.y, sp: s.sp, lv: s.lv, legend: s.legend, cond: s.cond });
  for (const it of m.items) add({ type: it.hidden ? 'hidden' : 'item', x: it.x, y: it.y, item: it.item, n: it.n, cond: it.cond });
  for (const n of m.npcs) {
    if (n.kind === 'onEnter' || !n.ev.length) continue;
    // めじるしを しらべるだけの ものは めじるしの しるしで みせる
    if (n.ev.every((e) => e.k === 'landmark' && m.landmarks.some((l) => l.id === e.id))) continue;
    // だいほんの なかみが よめない（とくべつな ばめんだけの）ものは しるしに しない
    if (n.ev.every((e) => e.k === 'ext')) continue;
    // しらべると やせいと しょうぶに なる もの → ぬしの しるし
    if (n.ev.every((e) => e.k === 'wild')) {
      for (const e of n.ev) if (!m.symbols.some((y) => y.x === n.x && y.y === n.y)) add({ type: 'symbol', x: n.x, y: n.y, sp: e.sp, lv: e.lv, legend: e.legend });
      continue;
    }
    // トレーナーの しるしと おなじ 場所の しょうぶだけの 人は かさねない
    if (n.ev.every((e) => e.k === 'battle' || e.k === 'ext' || e.k === 'warp') && m.trainers.some((t) => t.x === n.x && t.y === n.y)) continue;
    const warpOnly = n.ev.every((e) => e.k === 'warp');
    if (warpOnly && n.kind === 'trigger') {
      for (const e of n.ev) add({ type: 'exit', how: e.map === m.id ? 'self' : 'warp', x: n.x, y: n.y, to: e.map, tx: e.x, ty: e.y });
      continue;
    }
    add({ type: 'npc', x: n.x, y: n.y, npc: n, nk: npcKind(n) });
  }
  for (const s of m.signs) add({ type: s.landmark ? 'landmark' : 'sign', x: s.x, y: s.y, sign: s });
  for (const l of m.landmarks) if (!m.signs.some((s) => s.x === l.x && s.y === l.y)) add({ type: 'landmark', x: l.x, y: l.y, lm: l });
  (H.D.auto || []).filter((a) => a.map === m.id).forEach((a, i) => {
    const at = a.path?.[0] ?? a.dots?.[0] ?? (a.rect ? [a.rect.x + (a.rect.w >> 1), a.rect.y + (a.rect.h >> 1)] : null);
    if (at) add({ type: 'puzzle', x: at[0], y: at[1], auto: a, ai: i });
  });
  return pins;
}

function pinTitle(p) {
  const { esc, mapName, trName, itName, spName } = H;
  switch (p.type) {
    case 'exit': return p.how === 'self' ? (p.tx != null ? `あな・しかけ → (${p.tx},${p.ty})へ` : 'あな・しかけ') : `${p.how === 'edge' ? `${DIRJ[p.d]}の はし` : p.how === 'door' ? 'とびら' : p.how === 'dive' ? (p.dive === 'up' ? 'うきあがる' : 'もぐる') : 'でいりぐち'} → ${mapName(p.to)}`;
    case 'trainer': case 'boss': { const t = H.I.tr[p.tid]; return t ? trName(t) : p.tid; }
    case 'item': case 'hidden': return itName(p.item) + (p.n > 1 ? ` ×${p.n}` : '');
    case 'symbol': return `${spName(p.sp)} Lv${p.lv}`;
    case 'npc': return `${p.npc.who || { npc: 'ひと', decor: 'しらべる もの', trigger: 'ふむと', pen: 'かこい' }[p.npc.kind] || 'ひと'}（${NPC_LABEL[p.nk]}）`;
    case 'sign': return (p.sign.board ? 'いらいばん' : 'たてふだ') + '：' + p.sign.text.slice(0, 18) + (p.sign.text.length > 18 ? '…' : '');
    case 'landmark': return 'めじるし：' + (p.sign?.text ?? p.lm?.what ?? '').slice(0, 18);
    case 'puzzle': return p.auto.text.split('：')[0].split(':')[0].slice(0, 22);
  }
  return esc(p.type);
}

/** しるしの 見た目（HTML） */
function pinIcon(p) {
  if (p.type === 'exit') {
    if (p.how === 'edge') return `<i class="ic" style="transform:rotate(${ARROW_ROT[p.d]}deg)">${SVG.arrow}</i>`;
    return `<i class="ic">${p.how === 'door' ? SVG.door : p.how === 'self' ? SVG.hole : SVG.warp}</i>`;
  }
  if (p.type === 'trainer' || p.type === 'boss' || (p.type === 'npc' && p.face && !p.face.startsWith('mon:'))) {
    const fc = p.face ? faceCss(p.face) : '';
    const corner = p.type === 'boss' ? `<i class="cn">${SVG.crown}</i>` : p.type === 'npc' ? `<i class="cn">${SVG[p.nk]}</i>` : '';
    return fc ? `<i class="face" style="${fc}"></i>${corner}` : `<i class="ic">${p.type === 'npc' ? SVG[p.nk] : SVG.trainer}</i>${corner}`;
  }
  if (p.type === 'npc') return `<i class="ic">${SVG[p.nk]}</i>`;
  if (p.type === 'symbol') return `<i class="mon">${H.sprite(p.sp, 30)}</i>`;
  return `<i class="ic">${SVG[p.type]}</i>`;
}

function evHtml(e) {
  const { itA, mon, trA, qA, badgeA, esc } = H;
  switch (e.k) {
    case 'shop': return 'みせ';
    case 'heal': return 'モンスターを かいふく';
    case 'pc': return 'ボックス';
    case 'relearn': return 'わざを おもいださせる';
    case 'give': return `${itA(e.item, e.n)}を くれる${e.b != null ? `<small class="dim">（あかし${e.b}こ の とき）</small>` : ''}`;
    case 'giveMon': return `${mon(e.sp, 24)} Lv${e.lv}を くれる`;
    case 'starter': return `さいしょの 1ぴき: ${e.choices.map((x) => mon(x, 24)).join(' ')}`;
    case 'battle': return `${trA(e.id)}と しょうぶ`;
    case 'wild': return `${mon(e.sp, 24)} Lv${e.lv}と しょうぶ${e.legend ? ' <span class="tag red">でんせつ</span>' : ''}`;
    case 'questStart': return `いらい ${qA(e.id)} を うける`;
    case 'questClaim': return `いらい ${qA(e.id)} の ほうこく`;
    case 'badge': return badgeA(e.id);
    case 'money': return `${Number(e.n).toLocaleString()}リン`;
    case 'warp': return `→ ${H.mapA(e.map)}`;
    case 'difficulty': return 'むずかしさを かえられる';
    case 'ext': return 'とくべつな がめんを ひらく';
    case 'landmark': return 'めじるしとして きろくされる';
  }
  return esc(e.k);
}

function slotsTable(slots) {
  const { mon, esc, table } = H;
  return table(['モンスター', 'ほうほう', '*Lv', '*わりあい', 'じょうけん'], slots.map((s) => [mon(s.sp, 28), esc(s.how), `${s.min}${s.max !== s.min ? '〜' + s.max : ''}`, s.pct + '%', `<small>${esc(s.when)}</small>`]));
}

/** しるしを タップした ときの くわしい 中身 */
function popHtml(m, p) {
  const { esc, mapA, trA, itA, mon, partyHtml, maxLv, mapName } = H;
  const xy = `<small class="dim">（${p.x},${p.y}）</small>`;
  const cond = p.cond ? `<p class="note">${esc(p.cond)}</p>` : '';
  switch (p.type) {
    case 'exit': {
      if (p.how === 'self') return `<h4>あな・しかけ ${xy}</h4><p>ふむと この マップの ${p.tx != null ? `<b>(${p.tx},${p.ty})</b> へ` : 'べつの ところへ'} うごく（おちる・もどされる）。</p>`;
      const back = backFocus(p.to, m.id);
      const tm = H.I.map[p.to];
      return `<h4>${p.how === 'edge' ? `${DIRJ[p.d]}の はしから` : p.how === 'door' ? 'とびらから' : 'でいりぐちから'} ${xy}</h4>
<p class="big">→ ${mapA(p.to)}</p>${p.tx != null ? `<p class="dim">でる ばしょ: (${p.tx},${p.ty})</p>` : ''}${p.when ? `<p class="note">${esc(p.when)}の ときだけ ひらく</p>` : ''}${p.dive ? `<p class="note">${p.dive === 'up' ? 'うきあがる' : 'もぐりめんで もぐる'}</p>` : ''}${tm ? `<p class="dim">${esc(H.D.areaName[tm.area] || tm.area)}${tm.indoor ? '・たてものの なか' : ''}</p>` : ''}${p.cond ? '<p class="note">ものがたりの すすみぐあいで はいれない ことが ある</p>' : ''}
<p><a class="btn go" href="#/map/${esc(p.to)}${back ? '/' + esc(back) : ''}">${esc(mapName(p.to))}の ちずへ</a></p>`;
    }
    case 'trainer': case 'boss': {
      const t = H.I.tr[p.tid];
      if (!t) return `<h4>${esc(p.tid)}</h4>`;
      const party = t.tiers ? t.tiers.at(-1).party : t.party;
      return `<h4>${trA(t.id)}${t.boss ? ' <span class="tag red">ボス</span>' : ''}${t.double ? ' <span class="tag">ダブル</span>' : ''} ${xy}</h4>
<p class="dim">${p.sight === 0 ? 'はなしかけると しょうぶ' : `めが あうと しょうぶ（${p.sight}マス さき まで みている）`}${t.prize ? `・しょうきん ${t.prize}×Lv` : ''}</p>
${t.tiers ? `<p class="note">あかしの かずで てもちが かわる（${t.tiers.map((x) => `${x.b}こ: Lv${maxLv(x.party)}`).join('・')}）。 いちばん つよい てもち:</p>` : ''}${partyHtml(party)}${cond}
<p><a href="#/tr/${esc(t.id)}">くわしく（てもちの わざ・もちもの）</a></p>`;
    }
    case 'item': case 'hidden':
      return `<h4>${itA(p.item, p.n)} ${p.type === 'hidden' ? '<span class="tag">かくれ</span>' : ''} ${xy}</h4>
${p.type === 'hidden' ? '<p class="note">みえない。 この マスの まえで しらべると みつかる。</p>' : ''}<p class="dim">${esc(H.I.item[p.item]?.desc ?? '')}</p>${cond}<p><a href="#/item/${esc(p.item)}">てに いれる ほかの ほうほう</a></p>`;
    case 'symbol':
      return `<h4>${mon(p.sp, 40)} Lv${p.lv} ${p.legend ? '<span class="tag red">でんせつ</span>' : '<span class="tag">ぬし</span>'} ${xy}</h4><p>はなしかけると しょうぶ。</p>${cond}`;
    case 'npc': {
      const n = p.npc;
      const evs = [...new Set(n.ev.filter((e) => e.k !== 'shop').map(evHtml))];
      const shops = Object.keys(n.shops).length ? `<details><summary>みせの しなもの</summary>${H.shopHtml(n.shops)}</details>` : '';
      return `<h4>${esc(n.who || 'ひと')} <span class="tag">${NPC_LABEL[p.nk]}</span> ${xy}</h4>${n.text ? `<p class="dim">「${esc(n.text.replace(/\n/g, ' ').slice(0, 80))}」</p>` : ''}
${evs.length ? `<ul>${evs.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}${shops}<p class="note">ものがたりの すすみぐあいで かわる ことが あります。</p>`;
    }
    case 'sign': case 'landmark': {
      const s = p.sign;
      return `<h4>${p.type === 'landmark' ? '<span class="tag grn">めじるし</span>' : ''}${s?.board ? '<span class="tag gold">いらいばん</span>' : ''} ${xy}</h4><p>${esc(s?.text ?? p.lm?.what ?? '')}</p>${p.type === 'landmark' ? '<p class="note">そくずちょうを もって しらべると かきこまれる。</p>' : ''}`;
    }
    case 'puzzle': {
      const pz = H.D.content.puzzles.filter((x) => x.map === m.id);
      return `<h4>しかけの こたえ ${xy}</h4><p>${esc(p.auto.text)}</p>${p.auto.cond ? `<p class="note">${esc(p.auto.cond)}</p>` : ''}
${pz.length ? `<p>${pz.map((x) => `<a href="#/puzzle/${esc(x.id)}">${esc(x.title)}</a>`).join('・')}</p>` : ''}`;
    }
    case 'zone': {
      const z = p.zone;
      return `<h4>やせいの モンスター ${z ? `<small class="dim">（${z.x},${z.y}）から ${z.w}×${z.h}マス</small>` : '<small class="dim">（マップ ぜんたい）</small>'}</h4>${z?.cond ? `<p class="note">${esc(z.cond)}</p>` : ''}${slotsTable(p.slots)}${m.lift.length ? `<p class="note">あかしの かずで レベルが あがる: ${m.lift.map((l) => `${l.b}こ +${l.add}`).join('・')}</p>` : ''}`;
    }
  }
  return '';
}

/** 行き先の マップで、いま いる マップへ もどる でいりぐちの しるし */
function backFocus(to, from) { return H.I.map[to] ? 'x:' + from : ''; }

// ================================================================ ひっぱる・大きく する
class PanZoom {
  constructor(view, stage, W, Hh, on) {
    Object.assign(this, { view, stage, W, H: Hh, on, s: 1, tx: 0, ty: 0, min: 0.1, max: 4 });
    this.pts = new Map();
    view.addEventListener('pointerdown', (e) => this.down(e));
    view.addEventListener('pointermove', (e) => this.move(e));
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) view.addEventListener(t, (e) => this.up(e));
    view.addEventListener('wheel', (e) => {
      e.preventDefault();
      const r = view.getBoundingClientRect();
      const k = Math.exp(-(e.deltaMode ? e.deltaY * 16 : e.deltaY) * (e.ctrlKey ? 0.01 : 0.0018));
      this.zoomAt(e.clientX - r.left, e.clientY - r.top, this.s * k);
    }, { passive: false });
    // iPad の Safari の ゆび 2 本の ページ ズームを とめる
    view.addEventListener('gesturestart', (e) => e.preventDefault());
  }
  size() { return [this.view.clientWidth, this.view.clientHeight]; }
  /** ちずの 形に あわせて 入れものの 高さを きめる（よこ長の ちずで 上下が あきすぎないように） */
  autoHeight(factor = 1.1) {
    const vw = this.view.clientWidth;
    if (!vw) return;
    const max = Math.min(innerHeight * (innerWidth < 860 ? 0.66 : 0.74), 720);
    const h = Math.max(Math.min(280, max), Math.min(max, (vw - (this.pad ?? 0) * 2) * (this.H / this.W) * factor + (this.pad ?? 0) * 2));
    this.view.style.setProperty('--auto-h', Math.round(h) + 'px');
  }
  fitScale() { const [vw, vh] = this.size(); const pad = this.pad ?? 0; return Math.min((vw - pad * 2) / this.W, (vh - pad * 2) / this.H); }
  fit() {
    const f = this.fitScale();
    this.min = Math.min(f, 1) * 0.8;
    this.max = Math.max(f * 6, 64 / (this.W / this.cols));
    this.set(f, 0, 0);
    const [vw, vh] = this.size();
    this.tx = (vw - this.W * f) / 2;
    this.ty = (vh - this.H * f) / 2;
    this.apply();
  }
  set(s, tx, ty) { this.s = s; this.tx = tx; this.ty = ty; }
  clamp() {
    const [vw, vh] = this.size();
    const w = this.W * this.s, h = this.H * this.s, pad = 60;
    this.tx = w + pad * 2 < vw ? (vw - w) / 2 : Math.min(pad, Math.max(vw - w - pad, this.tx));
    this.ty = h + pad * 2 < vh ? (vh - h) / 2 : Math.min(pad, Math.max(vh - h - pad, this.ty));
  }
  apply() {
    this.clamp();
    this.stage.style.transform = `translate(${this.tx}px,${this.ty}px) scale(${this.s})`;
    this.stage.style.setProperty('--inv', String(1 / this.s));
    this.on?.();
  }
  zoomAt(px, py, s) {
    s = Math.max(this.min, Math.min(this.max, s));
    const k = s / this.s;
    this.tx = px - (px - this.tx) * k;
    this.ty = py - (py - this.ty) * k;
    this.s = s;
    this.apply();
  }
  zoomBy(k) { const [vw, vh] = this.size(); this.zoomAt(vw / 2, vh / 2, this.s * k); }
  /** ステージの 点（px）を まんなかへ */
  centerOn(x, y, s = this.s, anim = true) {
    s = Math.max(this.min, Math.min(this.max, s));
    const [vw, vh] = this.size();
    const to = [s, vw / 2 - x * s, vh / 2 - y * s];
    if (!anim || matchMedia('(prefers-reduced-motion: reduce)').matches) { this.set(...to); this.apply(); return; }
    const from = [this.s, this.tx, this.ty], t0 = performance.now(), D = 280;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / D), e = 1 - (1 - k) ** 3;
      this.set(...from.map((v, i) => v + (to[i] - v) * e));
      this.apply();
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  down(e) {
    if (e.button && e.pointerType === 'mouse') return;
    if (e.target.closest('.mpop, .mtools')) return;
    this.pts.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now(), target: e.target });
    this.view.setPointerCapture?.(e.pointerId);
    this.moved = this.pts.size > 1 ? true : false;
    if (this.pts.size === 2) this.pinch = this.pinchInfo();
  }
  pinchInfo() {
    const [a, b] = [...this.pts.values()];
    const r = this.view.getBoundingClientRect();
    return { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2 - r.left, cy: (a.y + b.y) / 2 - r.top, s: this.s, tx: this.tx, ty: this.ty };
  }
  move(e) {
    const p = this.pts.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (Math.hypot(p.x - p.x0, p.y - p.y0) > 6) this.moved = true;
    if (this.pts.size === 1) {
      if (!this.moved) return;
      this.tx += dx; this.ty += dy;
      this.apply();
    } else if (this.pts.size === 2 && this.pinch) {
      const q = this.pinch, n = this.pinchInfo();
      const s = Math.max(this.min, Math.min(this.max, q.s * (n.d / Math.max(1, q.d))));
      const k = s / q.s;
      this.s = s;
      this.tx = n.cx - (q.cx - q.tx) * k;
      this.ty = n.cy - (q.cy - q.ty) * k;
      this.apply();
    }
  }
  up(e) {
    const p = this.pts.get(e.pointerId);
    if (!p) return;
    this.pts.delete(e.pointerId);
    if (this.pts.size < 2) this.pinch = null;
    if (e.type !== 'pointerup' || this.moved || this.pts.size) return;
    const now = performance.now();
    if (now - p.t0 > 600) return;
    const r = this.view.getBoundingClientRect();
    const sx = e.clientX - r.left, sy = e.clientY - r.top;
    // 2 かい タップで 大きく
    if (this.lastTap && now - this.lastTap.t < 320 && Math.hypot(sx - this.lastTap.x, sy - this.lastTap.y) < 24 && !p.target.closest('.pin')) {
      this.lastTap = null;
      this.zoomAt(sx, sy, this.s * 2);
      return;
    }
    this.lastTap = { t: now, x: sx, y: sy };
    this.onTap?.(p.target, (sx - this.tx) / this.s, (sy - this.ty) / this.s);
  }
}

// ================================================================ マップの ちず（ひとつの マップ）
const views = new Map();
let viewSeq = 0;
const savedFilters = (() => { try { return JSON.parse(localStorage.getItem('wikiMapFilters') || '{}'); } catch { return {}; } })();

/** マップの ちずの 入れもの（書きこんだ あとで mount が うごかす） */
WM.embed = (id, o = {}) => {
  const m = H.I.map[id];
  if (!m || !m.rows?.length) return '';
  const k = 'mv' + (++viewSeq);
  views.set(k, { id, o });
  const { esc } = H;
  const chips = TYPES.map(([t, n]) => `<button class="mchip t-${t}" data-type="${t}" aria-pressed="true"><i class="dot"></i>${n}<b></b></button>`).join('');
  const ov = [['zone', 'やせいの はんい', false], ['puz', 'しかけの こたえ', true], ['grid', 'マスめ', false], ['label', 'なまえ', true]];
  return `<section class="mv" id="${k}" data-map="${esc(id)}">${o.notes ? notesHtml(id) : ''}
<div class="mbar"><div class="mchips" role="group" aria-label="しるしの しゅるい">${chips}</div>
<div class="mchips ov" role="group" aria-label="かさねる もの">${ov.map(([t, n, on]) => `<button class="mchip ov-${t}" data-ov="${t}" aria-pressed="${on}">${n}</button>`).join('')}</div></div>
<div class="mbody"><div class="mview" tabindex="0" aria-label="${esc(H.mapName(id))}の ちず（ひっぱって うごかす・ゆび 2 本や ホイールで 大きさ）">
<div class="mstage"><div class="mload">ちずを えがいています…</div></div>
<div class="mtools"><button data-z="in" aria-label="おおきく">＋</button><button data-z="out" aria-label="ちいさく">－</button><button data-z="fit" aria-label="ぜんたい">⤢</button><button data-z="full" aria-label="がめん いっぱい">⛶</button></div>
<div class="mhint">ひっぱって うごかす・ゆび 2 本で 大きく・しるしを タップ</div>
<div class="mpop" hidden role="dialog"><button class="mx" aria-label="とじる">×</button><div class="mpc"></div></div>
</div><div class="mlist" aria-label="この マップに ある もの"></div></div>
<p class="note">${m.w}×${m.h}マス。 ひだりうえが (0,0)、 みぎへ x、 したへ y。 しるしの いろが うすい ものは ものがたりの とちゅうで でたり きえたり する もの。</p>
</section>`;
};

/** この ばしょの ポイント（content/route.ts の mapNotes）。 この マップに ある どうぐ・トレーナーへは「ちずで みる」 */
function notesHtml(id) {
  const notes = H.D.content?.mapNotes?.[id];
  if (!notes?.length) return '';
  const m = H.I.map[id];
  const { esc } = H;
  const rich = H.rich ?? esc;
  const li = notes.map((t) => {
    const go = [];
    for (const [, k, v] of t.matchAll(/\{(\w+):([^}]+)\}/g)) {
      if (k === 'item' && m.items.some((x) => x.item === v)) go.push(WM.here(id, 'i:' + v, H.itName(v)));
      else if (k === 'tr' && m.trainers.some((x) => x.id === v)) go.push(WM.here(id, 't:' + v, H.I.tr[v] ? H.trName(H.I.tr[v]) : v));
      else if (k === 'sp' && m.symbols.some((x) => x.sp === v)) go.push(WM.here(id, 's:' + v, H.spName(v)));
    }
    return `<li>${rich(t)}${go.length ? ` <span class="mgo">ちずで みる: ${go.join('・')}</span>` : ''}</li>`;
  }).join('');
  return `<aside class="mnotes"><h4><i class="ic">${SVG.landmark}</i>この ばしょの ポイント</h4><ul>${li}</ul></aside>`;
}

/** 全体図の よこの らん: ばしょ（中の へやも）の ポイント */
function placeNotes(p) {
  const N = H.D.content?.mapNotes ?? {};
  const rich = H.rich ?? H.esc;
  const li = p.members.flatMap((id) => (N[id] ?? []).map((t) => `<li>${id !== p.id ? `<b>${H.esc(H.mapName(id))}</b>: ` : ''}${rich(t)}</li>`)).join('');
  return li ? `<aside class="mnotes small"><h4><i class="ic">${SVG.landmark}</i>ポイント</h4><ul>${li}</ul></aside>` : '';
}

function listHtml(m, pins, zones) {
  const { esc } = H;
  const groups = TYPES.map(([t, n]) => {
    const ps = pins.filter((p) => (TYPE_OF[p.type] ?? p.type) === t);
    if (!ps.length) return '';
    return `<div class="mg t-${t}"><h5>${n}（${ps.length}）</h5>${ps.map((p) => `<button class="mli${p.cond ? ' cond' : ''}" data-pin="${p.id}"><span class="pi">${pinIcon(p)}</span><span class="pt">${esc(pinTitle(p))}</span><small>${p.x},${p.y}</small></button>`).join('')}</div>`;
  }).join('');
  const z = zones.length ? `<div class="mg t-zone"><h5>やせいの モンスター</h5>${zones.map((p) => `<button class="mli" data-pin="${p.id}"><span class="pi"><i class="ic">${SVG.zone}</i></span><span class="pt">${p.zone ? `はんい ${p.zi + 1}` : 'マップ ぜんたい'}：${[...new Set(p.slots.map((s) => H.spName(s.sp)))].slice(0, 4).map(esc).join('・')}${new Set(p.slots.map((s) => s.sp)).size > 4 ? '…' : ''}</span>${p.zone ? `<small>${p.zone.x},${p.zone.y}</small>` : ''}</button>`).join('')}</div>` : '';
  const enter = m.npcs.filter((n) => n.kind === 'onEnter' && n.ev.some((e) => e.k !== 'warp'));
  const on = enter.length ? `<div class="mg"><h5>はいると おきる こと</h5><ul class="small">${enter.flatMap((n) => [...new Set(n.ev.map(evHtml))]).map((x) => `<li>${x}</li>`).join('')}</ul></div>` : '';
  return z + groups + on || '<p class="dim">とくに なし</p>';
}

/** 書きこんだ ページの ちずを うごかす */
WM.mount = (root = document) => {
  for (const el of $$('section.mv', root)) {
    if (el.dataset.ready) continue;
    el.dataset.ready = '1';
    mountView(el);
  }
  for (const el of $$('.rv', root)) {
    if (el.dataset.ready) continue;
    el.dataset.ready = '1';
    mountOverview(el);
  }
  const ob = 'IntersectionObserver' in window ? new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { ob.unobserve(e.target); drawThumb(e.target); }
  }, { rootMargin: '200px' }) : null;
  for (const c of $$('canvas[data-thumb]', root)) ob ? ob.observe(c) : drawThumb(c);
};

function drawThumb(cv) {
  const m = H.I.map[cv.dataset.thumb];
  if (!m) return;
  const px = Math.max(1, Math.min(4, Math.floor(160 / Math.max(m.w, m.h))));
  const t = thumb(m, px);
  cv.width = t.width; cv.height = t.height;
  cv.getContext('2d').drawImage(t, 0, 0);
}

async function mountView(el) {
  const st = views.get(el.id);
  if (!st) return;
  const m = H.I.map[st.id];
  const TP = tpFor(m.w, m.h);
  const W = m.w * TP, Hh = m.h * TP;
  const view = $('.mview', el), stage = $('.mstage', el), pop = $('.mpop', el), list = $('.mlist', el);
  stage.style.width = W + 'px';
  stage.style.height = Hh + 'px';
  const pins = buildPins(m);
  const zones = [...m.zn.map((z, i) => ({ id: 'z' + i, type: 'zone', zone: z, zi: i, slots: z.slots, x: z.x + (z.w >> 1), y: z.y + (z.h >> 1) })), ...(m.bs.length ? [{ id: 'zb', type: 'zone', zone: null, slots: m.bs, x: m.w >> 1, y: m.h >> 1 }] : [])];
  const byId = new Map([...pins, ...zones].map((p) => [p.id, p]));
  // しるしの かず
  for (const b of $$('.mchip[data-type]', el)) {
    const t = b.dataset.type;
    const n = pins.filter((p) => (TYPE_OF[p.type] ?? p.type) === t).length;
    b.querySelector('b').textContent = n;
    if (!n) b.hidden = true;
    if (savedFilters[t] === false) { b.setAttribute('aria-pressed', 'false'); el.classList.add('hide-' + t); }
  }
  const ice = st.o.ice || H.D.content.puzzles.filter((x) => x.map === m.id).flatMap((x) => (H.D.puzzleIce?.[x.id] || []).map((r) => r.path));
  const hasPuz = pins.some((p) => p.type === 'puzzle') || ice.some((x) => x?.length);
  $('.ov-puz', el).hidden = !hasPuz;
  if (!zones.length) $('.ov-zone', el).hidden = true;
  for (const b of $$('.mchip[data-ov]', el)) el.classList.toggle('show-' + b.dataset.ov, b.getAttribute('aria-pressed') === 'true' && !b.hidden);
  list.innerHTML = listHtml(m, pins, zones);
  // ---- かさねる もの（SVG。マスが 1）
  const { esc } = H;
  const auto = (H.D.auto || []).filter((a) => a.map === m.id);
  const ICE = ['#00e5ff', '#7cff4f', '#ffe14f', '#ff7ce0'];
  const line = (pts) => pts.map(([x, y]) => `${x + 0.5},${y + 0.5}`).join(' ');
  const svg = `<svg class="mov" viewBox="0 0 ${m.w} ${m.h}" width="${W}" height="${Hh}" aria-hidden="true">
<defs><pattern id="${el.id}g" width="1" height="1" patternUnits="userSpaceOnUse"><path d="M1 0V1H0" fill="none" stroke="#0006" stroke-width="0.04"/></pattern>
<marker id="${el.id}a" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3" markerHeight="3" orient="auto"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>
<g class="o-zone">${zones.filter((z) => z.zone).map((z) => `<rect data-pin="${z.id}" x="${z.zone.x}" y="${z.zone.y}" width="${z.zone.w}" height="${z.zone.h}"/>`).join('')}</g>
<g class="o-puz">${auto.map((a) => `${a.rect && a.kind !== 'fog' ? `<rect class="pr" x="${a.rect.x}" y="${a.rect.y}" width="${a.rect.w}" height="${a.rect.h}"/>` : ''}${a.path?.length > 1 ? `<polyline class="pp" points="${line(a.path)}" marker-end="url(#${el.id}a)"/>` : ''}${(a.dots || []).map(([x, y]) => `<circle class="pd" cx="${x + 0.5}" cy="${y + 0.5}" r="0.42"/>`).join('')}`).join('')}
${ice.map((pth, i) => (pth?.length ? `<polyline class="pi" style="stroke:${ICE[i % 4]}" points="${line(pth)}" marker-end="url(#${el.id}a)"/><circle cx="${pth[0][0] + 0.5}" cy="${pth[0][1] + 0.5}" r="0.45" fill="${ICE[i % 4]}" stroke="#000" stroke-width="0.08"/>` : '')).join('')}
${(st.o.hi || []).map(([x, y]) => `<circle class="ph" cx="${x + 0.5}" cy="${y + 0.5}" r="0.6"/>`).join('')}</g>
<rect class="o-grid" width="${m.w}" height="${m.h}" fill="url(#${el.id}g)"/>
<g class="o-grid gl">${[...Array(Math.ceil(m.w / 5)).keys()].map((i) => `<text x="${i * 5 + 0.5}" y="0.75">${i * 5}</text>`).join('')}${[...Array(Math.ceil(m.h / 5)).keys()].filter((i) => i).map((i) => `<text x="0.15" y="${i * 5 + 0.75}" text-anchor="start">${i * 5}</text>`).join('')}</g>
<rect class="hl-ring" x="-9" y="-9" width="1" height="1" rx="0.25"/></svg>`;
  const named = new Set();
  const pinHtml = pins.map((p) => {
    const first = p.type === 'exit' && p.how !== 'self' && !named.has(p.to);
    if (first) named.add(p.to);
    const lbl = first ? `<span class="lbl">${esc(H.mapName(p.to))}</span>` : p.type === 'boss' ? `<span class="lbl">${esc(pinTitle(p))}</span>` : '';
    const side = p.x < 4 ? ' la-l' : p.x > m.w - 5 ? ' la-r' : '';
    return `<button class="pin p-${p.type} t-${TYPE_OF[p.type] ?? p.type}${p.cond ? ' cond' : ''}${p.how === 'edge' ? ' edge e-' + p.d : ''}${side}" data-pin="${p.id}" style="left:${(p.x + 0.5) * TP}px;top:${(p.y + 0.5) * TP}px" aria-label="${esc(pinTitle(p))}">${pinIcon(p)}${lbl}</button>`;
  }).join('');
  stage.insertAdjacentHTML('beforeend', `${svg}<div class="mpins">${pinHtml}</div>`);
  const ring = $('.hl-ring', stage);
  let openPin = null;
  const pz = new PanZoom(view, stage, W, Hh, () => { placePop(); stage.classList.toggle('tiny', pz.s * TP < 11); stage.classList.toggle('small', pz.s * TP < 20); stage.classList.toggle('down', pz.s < 1); });
  pz.cols = m.w;
  pz.pad = 22;
  st.pz = pz;
  // ---- ふきだし
  function placePop() {
    if (!openPin || pop.hidden) return;
    if (el.classList.contains('sheet')) return;
    const vw = view.clientWidth, vh = view.clientHeight;
    const px = pz.tx + (openPin.x + 0.5) * TP * pz.s, py = pz.ty + (openPin.y + 0.5) * TP * pz.s;
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    let left = px - pw / 2, top = py - ph - 22;
    if (top < 8) top = py + 22;
    left = Math.max(8, Math.min(vw - pw - 8, left));
    top = Math.max(8, Math.min(vh - ph - 8, top));
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }
  function select(p, { center = false, fromList = false } = {}) {
    openPin = p;
    for (const b of $$('.sel', el)) b.classList.remove('sel');
    for (const b of $$(`[data-pin="${p.id}"]`, el)) b.classList.add('sel');
    el.classList.toggle('zone-sel', p.type === 'zone' && !!p.zone);
    if (p.type === 'zone' && p.zone) ring.setAttribute('x', -9);
    else { ring.setAttribute('x', p.x); ring.setAttribute('y', p.y); }
    $('.mpc', pop).innerHTML = popHtml(m, p);
    pop.hidden = false;
    el.classList.toggle('sheet', view.clientWidth < 560);
    if (center) {
      const s = p.type === 'zone' && p.zone ? Math.min(pz.size()[0] / (p.zone.w * TP), pz.size()[1] / (p.zone.h * TP)) * 0.9 : Math.max(pz.s, Math.min(pz.max, 34 / TP));
      pz.centerOn((p.x + 0.5) * TP, (p.y + 0.5) * TP - (el.classList.contains('sheet') ? 0 : 60 / s), s);
    }
    requestAnimationFrame(placePop);
    if (!fromList) {
      const li = $(`.mli[data-pin="${p.id}"]`, list);
      if (li && list.scrollHeight > list.clientHeight) list.scrollTop = li.offsetTop - list.clientHeight / 2;
    }
  }
  function closePop() {
    pop.hidden = true;
    openPin = null;
    ring.setAttribute('x', -9);
    for (const b of $$('.sel', el)) b.classList.remove('sel');
    el.classList.remove('zone-sel');
  }
  st.select = (p, o) => select(p, o);
  st.find = (f) => findPin(m, pins, zones, f);
  $('.mx', pop).addEventListener('click', closePop);
  pz.onTap = (target, x, y) => {
    const pinEl = target.closest('.pin');
    if (pinEl) { select(byId.get(pinEl.dataset.pin)); return; }
    const zr = target.closest('rect[data-pin]');
    const tx = Math.floor(x / TP), ty = Math.floor(y / TP);
    if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) { closePop(); return; }
    // くさむら・みず・どうくつを タップ → その 場所の やせい
    const c = m.rows[ty][tx];
    const zs = zones.filter((z) => z.zone && tx >= z.zone.x && ty >= z.zone.y && tx < z.zone.x + z.zone.w && ty < z.zone.y + z.zone.h);
    const wildTile = c === '"' || WATER.has(c) || (m.theme === 'cave' && !'X'.includes(c));
    if ((zr && el.classList.contains('show-zone')) || wildTile) {
      const z = zs.at(-1) ?? zones.find((q) => !q.zone);
      if (z) { select({ ...z, x: tx, y: ty }); return; }
    }
    closePop();
  };
  // キーボード（Enter で しるし）
  stage.addEventListener('click', (e) => { const b = e.target.closest('.pin'); if (b && e.detail === 0) select(byId.get(b.dataset.pin), { center: true }); });
  list.addEventListener('click', (e) => { const b = e.target.closest('[data-pin]'); if (b) select(byId.get(b.dataset.pin), { center: true, fromList: true }); });
  $('.mtools', el).addEventListener('click', (e) => {
    const z = e.target.closest('[data-z]')?.dataset.z;
    if (z === 'in') pz.zoomBy(1.6);
    else if (z === 'out') pz.zoomBy(1 / 1.6);
    else if (z === 'fit') pz.fit();
    else if (z === 'full') { el.classList.toggle('full'); document.body.classList.toggle('mv-full', el.classList.contains('full')); requestAnimationFrame(() => pz.fit()); }
  });
  $('.mbar', el).addEventListener('click', (e) => {
    const b = e.target.closest('.mchip');
    if (!b) return;
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', on);
    if (b.dataset.type) { el.classList.toggle('hide-' + b.dataset.type, !on); savedFilters[b.dataset.type] = on; try { localStorage.setItem('wikiMapFilters', JSON.stringify(savedFilters)); } catch { /* なし */ } }
    else el.classList.toggle('show-' + b.dataset.ov, on);
  });
  view.addEventListener('keydown', (e) => {
    const step = 60;
    const k = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (k) { e.preventDefault(); pz.tx += k[0]; pz.ty += k[1]; pz.apply(); }
    else if (e.key === '+' || e.key === '=') pz.zoomBy(1.4);
    else if (e.key === '-') pz.zoomBy(1 / 1.4);
    else if (e.key === 'Escape') { if (el.classList.contains('full')) $('[data-z=full]', el).click(); else closePop(); }
  });
  const ro = 'ResizeObserver' in window ? new ResizeObserver(() => { if (!el.isConnected) { ro.disconnect(); return; } if (!pz.touched) pz.fit(); else pz.apply(); }) : null;
  ro?.observe(view);
  view.addEventListener('pointerdown', () => { pz.touched = true; el.classList.add('used'); });
  view.addEventListener('wheel', () => { pz.touched = true; el.classList.add('used'); }, { passive: true });
  pz.autoHeight(1.08);
  addEventListener('resize', () => { if (el.isConnected) pz.autoHeight(1.08); });
  pz.fit();
  // 絵を えがく（おわったら 差しこむ）
  renderMap(m, TP).then((cv) => {
    if (!el.isConnected) return;
    // おなじ 絵を べつの ページでも つかうので、もう ページに ある ときは うつしを つくる
    let dst = cv;
    if (cv.isConnected) { dst = mk(W, Hh); dst.getContext('2d').drawImage(cv, 0, 0); }
    dst.className = 'mart';
    $('.mload', stage)?.remove();
    stage.prepend(dst);
  }).catch((err) => { console.error(err); const l = $('.mload', stage); if (l) l.textContent = 'ちずを えがけなかった'; });
  // さいしょに みる しるし
  const f = st.o.focus;
  if (f) {
    const p = findPin(m, pins, zones, f);
    if (p) requestAnimationFrame(() => {
      pz.touched = true;
      select(p, { center: true });
      // ちずが 画面から はみでて いたら ちずが みえる ところまで ページを うごかす
      setTimeout(() => { const r = view.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 0) el.scrollIntoView({ block: 'start' }); }, 60);
    });
  }
}

/** しるしの さがしかた: t:トレーナー / @x,y / x:行き先 / i:どうぐ / w:ひとの なまえ / z:出現 */
function findPin(m, pins, zones, f) {
  if (!f) return null;
  const [k, v] = [f.slice(0, f.indexOf(':') >= 0 && f[0] !== '@' ? f.indexOf(':') : 1), f.slice(f[0] === '@' ? 1 : f.indexOf(':') + 1)];
  if (f[0] === '@') {
    const [x, y] = v.split(',').map(Number);
    return pins.find((p) => p.x === x && p.y === y) ?? pins.map((p) => [p, Math.hypot(p.x - x, p.y - y)]).filter(([, d]) => d <= 1.5).sort((a, b) => a[1] - b[1])[0]?.[0] ?? null;
  }
  if (k === 't') return pins.find((p) => p.tid === v) ?? pins.find((p) => p.type === 'npc' && p.npc.ev.some((e) => e.k === 'battle' && e.id === v)) ?? null;
  if (k === 'x') return pins.find((p) => p.type === 'exit' && p.to === v) ?? null;
  if (k === 'i') return pins.find((p) => p.item === v) ?? null;
  if (k === 'w') return pins.find((p) => p.type === 'npc' && p.npc.who === v) ?? null;
  if (k === 'z') return zones[0] ?? null;
  if (k === 's') return pins.find((p) => p.sp === v) ?? null;
  return null;
}

/** 書いた ページの 中で「この ちずの この しるしへ」（data-mfocus）。ほかの マップなら ページを かえる */
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-mfocus]');
  if (!a) return;
  const sec = $(`section.mv[data-map="${CSS.escape(a.dataset.mmap || '')}"]`);
  const st = sec && views.get(sec.id);
  if (!st?.find) return;
  const p = st.find(a.dataset.mfocus);
  if (!p) return;
  e.preventDefault();
  sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
  st.pz.touched = true;
  st.select(p, { center: true });
});

/** リンク: その マップの その しるしへ */
WM.href = (id, focus) => `#/map/${encodeURIComponent(id)}${focus ? '/' + encodeURIComponent(focus) : ''}`;
WM.link = (id, focus, label) => {
  const { esc, mapName } = H;
  if (!H.I.map[id]) return esc(id);
  return `<a href="${WM.href(id, focus)}">${esc(label ?? mapName(id))}</a>`;
};
/** マップの ページの 中の 表で つかう「ちずで みる」 */
WM.here = (id, focus, label) => `<a class="mfocus" href="${WM.href(id, focus)}" data-mmap="${H.esc(id)}" data-mfocus="${H.esc(focus)}">${H.esc(label)}</a>`;

// ================================================================ ぜんたいず（地方の 地図）
const AREA_COL = ['#e8584a', '#f09030', '#e8c030', '#7cc040', '#2eb08a', '#30a8d8', '#4a78e0', '#8a5ae0', '#d058c0', '#e06890', '#a08060', '#60a0a0', '#b0b040', '#c07850', '#7890b0', '#58b878', '#d89048', '#9870c8', '#48a0c0', '#c85870', '#88a848', '#6080d0', '#d0a020', '#a05898'];
const PLACE_W = 1248, PLACE_H = 576;
/** 場所の 種類（しるしの 絵） */
function placeKind(m, pl) {
  if (m.fly || pl.members.some((id) => H.I.map[id]?.fly)) return 'town';
  if (m.indoor) return 'tower';
  switch (m.theme) {
    case 'cave': case 'volcano': return 'cave';
    case 'sea': case 'fog_sea': return 'sea';
    case 'sky': return 'sky';
    case 'ruins': case 'shrine': return 'ruins';
    case 'mountain': case 'snow': case 'canyon': case 'highland': return 'mount';
    case 'city': case 'village': return 'town';
    default: return 'route';
  }
}
const KIND_SVG = {
  town: '<svg viewBox="0 0 24 24"><path d="M3 12L12 4l9 8v9H3z" fill="#fff" stroke="#3a2a1a" stroke-width="1.6" stroke-linejoin="round"/><path d="M2 12L12 3l10 9" fill="none" stroke="#c04030" stroke-width="2.4" stroke-linejoin="round"/><rect x="10" y="14" width="4" height="7" fill="#7a4a24"/></svg>',
  route: '<svg viewBox="0 0 24 24"><path d="M8 22c0-6 8-6 8-12 0-3-2-5-4-7" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M8 22c0-6 8-6 8-12 0-3-2-5-4-7" fill="none" stroke="#b08850" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="2.6 2.4"/></svg>',
  cave: '<svg viewBox="0 0 24 24"><path d="M2 21c1-9 5-16 10-16s9 7 10 16z" fill="#8a7a68" stroke="#2a2018" stroke-width="1.6"/><path d="M8 21c0-5 2-8 4-8s4 3 4 8z" fill="#1a140e"/></svg>',
  sea: '<svg viewBox="0 0 24 24"><path d="M2 10c3-3 5-3 7 0s4 3 6 0 5-3 7 0M2 16c3-3 5-3 7 0s4 3 6 0 5-3 7 0" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>',
  sky: '<svg viewBox="0 0 24 24"><path d="M6 18a4 4 0 0 1 0-8 6 6 0 0 1 11.5-1A4.5 4.5 0 0 1 18 18z" fill="#fff" stroke="#5a7aa8" stroke-width="1.6"/></svg>',
  ruins: '<svg viewBox="0 0 24 24"><path d="M4 21V7h4v14M10 21V5h4v16M16 21v-9h4v9" fill="#d8ccb0" stroke="#4a3a28" stroke-width="1.5"/><path d="M3 6h18" stroke="#4a3a28" stroke-width="2"/></svg>',
  mount: '<svg viewBox="0 0 24 24"><path d="M2 21l7-13 4 6 3-4 6 11z" fill="#9a8a78" stroke="#2a2018" stroke-width="1.5" stroke-linejoin="round"/><path d="M7.5 11l1.5-3 2 3z" fill="#fff"/></svg>',
  tower: '<svg viewBox="0 0 24 24"><path d="M8 22V8l4-5 4 5v14z" fill="#e8dcc0" stroke="#3a2a1a" stroke-width="1.6" stroke-linejoin="round"/><rect x="10.5" y="11" width="3" height="4" fill="#3a5a9a"/></svg>',
};
const KIND_JA = { town: 'まち', route: 'みち・はら', cave: 'どうくつ', sea: 'うみ', sky: 'そら', ruins: 'いせき', mount: 'やま・たに', tower: 'たてもの' };

/** ゲームの そらとぶ 地図（ui/fly.ts の buildMap）と おなじ 形の 海と 陸 */
const MAINLAND = [[0, 0.5], [0.06, 0.4], [0.16, 0.34], [0.27, 0.37], [0.36, 0.33], [0.45, 0.38], [0.52, 0.47], [0.55, 0.58], [0.5, 0.66], [0.53, 0.76], [0.47, 0.86], [0.38, 0.95], [0.26, 1], [0, 1]];
const ISLANDS = [[0.67, 0.66, 0.055, 0.075], [0.8, 0.85, 0.05, 0.07], [0.9, 0.56, 0.045, 0.065], [0.74, 0.4, 0.06, 0.08], [0.61, 0.9, 0.035, 0.05]];
const SKY_ISLAND = [0.5, 0.13, 0.13, 0.065];
const SKY_ROCK = [[0.39, 0.14], [0.61, 0.14], [0.54, 0.27], [0.5, 0.3], [0.46, 0.27]];
const CLOUDS = [[0.37, 0.22, 0.06, 0.03], [0.62, 0.23, 0.07, 0.035], [0.5, 0.29, 0.09, 0.03], [0.27, 0.11, 0.05, 0.025], [0.73, 0.09, 0.05, 0.025]];
function regionBg(places) {
  const LW = 312, LH = 144;
  const mask = (draw) => {
    const c = mk(LW, LH), g = c.getContext('2d');
    g.fillStyle = '#fff';
    draw(g);
    const d = g.getImageData(0, 0, LW, LH).data, out = new Uint8Array(LW * LH);
    for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3] >= 128 ? 1 : 0;
    return out;
  };
  const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * LW, y * LH) : g.moveTo(x * LW, y * LH))); g.closePath(); g.fill(); };
  const ell = (g, [x, y, rx, ry]) => { g.beginPath(); g.ellipse(x * LW, y * LH, rx * LW, ry * LH, 0, 0, Math.PI * 2); g.fill(); };
  const land = mask((g) => {
    poly(g, MAINLAND);
    ISLANDS.forEach((e) => ell(g, e));
    for (const p of places) if (p.town && p.kind !== 'sea' && p.kind !== 'sky') { g.beginPath(); g.arc(p.x * LW, p.y * LH, 7, 0, 7); g.fill(); }
  });
  const sky = mask((g) => { ell(g, SKY_ISLAND); for (const p of places) if (p.town && p.kind === 'sky') { g.beginPath(); g.arc(p.x * LW, p.y * LH, 6, 0, 7); g.fill(); } });
  const rock = mask((g) => poly(g, SKY_ROCK));
  const cloud = mask((g) => CLOUDS.forEach((e) => ell(g, e)));
  const get = (mm, x, y) => (x < 0 || y < 0 || x >= LW || y >= LH ? 0 : mm[y * LW + x]);
  const near = (mm, x, y, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.abs(dx) + Math.abs(dy) <= r && get(mm, x + dx, y + dy)) return true; return false; };
  const edge = (mm, x, y) => !(get(mm, x - 1, y) && get(mm, x + 1, y) && get(mm, x, y - 1) && get(mm, x, y + 1));
  const sea = land.map((v) => (v ? 0 : 1));
  const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const col = {
    sea: rgb('#3d7cc9'), wave: rgb('#5a94d8'), shallow: rgb('#5d9ade'), coast: rgb('#e2d79a'), land: rgb('#7cbc5c'), land2: rgb('#72b254'), hill: rgb('#5c9a48'),
    skyTop: rgb('#a4dc78'), skyEdge: rgb('#5f8f48'), rock: rgb('#8a6a4a'), rockEdge: rgb('#5a4030'), cloud: rgb('#f4f8ff'), cloudEdge: rgb('#c4d2ec'),
  };
  const h2 = (x, y) => hash(x, y, 0);
  const low = mk(LW, LH), lg = low.getContext('2d'), img = lg.createImageData(LW, LH);
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
    let c = col.sea;
    if (get(sky, x, y)) c = edge(sky, x, y) ? col.skyEdge : h2(x, y) < 0.08 ? col.land2 : col.skyTop;
    else if (get(cloud, x, y)) c = edge(cloud, x, y) ? col.cloudEdge : col.cloud;
    else if (get(rock, x, y)) c = edge(rock, x, y) || (x + y) % 5 === 0 ? col.rockEdge : col.rock;
    else if (get(land, x, y)) c = edge(land, x, y) ? col.coast : (!near(sea, x, y, 5) && h2(x >> 2, y >> 2) < 0.35) || h2(x, y) > 0.96 ? col.hill : h2(x >> 1, y >> 1) < 0.3 ? col.land2 : col.land;
    else if (near(land, x, y, 2)) c = col.shallow;
    else if (y % 6 === 0 && (x + Math.floor(y / 6) * 5) % 13 === 0) c = col.wave;
    const i = (y * LW + x) * 4;
    img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
  }
  lg.putImageData(img, 0, 0);
  const out = mk(PLACE_W, PLACE_H), og = out.getContext('2d');
  og.imageSmoothingEnabled = false;
  og.drawImage(low, 0, 0, PLACE_W, PLACE_H);
  return out;
}

function campPlaces(camp) {
  const cc = H.D.camps.find((c) => c.id === camp);
  const areaIdx = new Map(cc.areas.map((a, i) => [a.id, i]));
  return { cc, areaIdx, places: cc.layout.map((pl) => {
    const m = H.I.map[pl.id];
    return { ...pl, m, kind: placeKind(m, pl), area: m.area, col: AREA_COL[(areaIdx.get(m.area) ?? 0) % AREA_COL.length] };
  }) };
}

/** その マップが どの 場所に まとまるか */
function placeOfMap(id) {
  const m = H.I.map[id];
  const cc = m && H.D.camps.find((c) => c.id === m.c);
  return cc?.layout.find((p) => p.members.includes(id)) ?? null;
}

/** ぱんくず: たび › くいき › 場所 › マップ */
WM.crumb = (id) => {
  const m = H.I.map[id];
  if (!m) return '';
  const { esc, campName, mapName } = H;
  const pl = placeOfMap(id);
  const parts = [`<a href="#/maps/${m.c}">${campName(m.c)}の ぜんたいず</a>`, `<a href="#/maps/${m.c}/${esc(m.area)}">${esc(H.D.areaName[m.area] || m.area)}</a>`];
  if (pl && pl.id !== id) parts.push(WM.link(pl.id, 'x:' + id));
  parts.push(`<b>${esc(mapName(id))}</b>`);
  return `<nav class="crumb" aria-label="いまの ばしょ">${parts.join('<span aria-hidden="true">›</span>')}</nav>`;
};

/** 場所に まとめた マップの 一覧（屋内は 町の 下に） */
function memberHtml(pl) {
  const { esc, mapName } = H;
  const stats = (m) => [m.trainers.length ? `トレーナー${m.trainers.length}` : '', m.items.length ? `どうぐ${m.items.length}` : '', m.slots.length ? `やせい${new Set(m.slots.map((s) => s.sp)).size}` : '',
    m.npcs.some((n) => n.ev.some((e) => e.k === 'heal')) ? 'かいふく' : '', m.npcs.some((n) => Object.keys(n.shops).length) ? 'みせ' : ''].filter(Boolean).join('・');
  const main = H.I.map[pl.id];
  const rest = pl.members.filter((x) => x !== pl.id);
  return `<ul class="members"><li>${WM.link(pl.id)} <small class="dim">${stats(main)}</small></li>${rest.map((id) => { const m = H.I.map[id]; return `<li class="sub">⌂ ${WM.link(id)} <small class="dim">${stats(m)}</small></li>`; }).join('')}</ul>`;
}

/** ぜんたいず の ページ */
WM.overview = (camp, area) => {
  const { esc, campName } = H;
  const { cc, places } = campPlaces(camp);
  const areaPlaces = (a) => places.filter((p) => p.area === a.id);
  const sec = cc.areas.map((a, i) => {
    const ps = areaPlaces(a);
    const orphan = a.maps.filter((id) => !cc.layout.some((p) => p.members.includes(id)));
    if (!ps.length && !orphan.length) return '';
    return `<details class="area" id="area-${esc(a.id)}"${area === a.id || (!area && i === 0) ? ' open' : ''}><summary><i class="sw" style="background:${AREA_COL[i % AREA_COL.length]}"></i>${esc(a.name)} <small class="dim">（${a.maps.length}マップ）</small></summary>
${H.paras([H.D.content.areaNotes?.[camp + ':' + a.id]].filter(Boolean))}<div class="pcards">${ps.map((p) => `<div class="pcard" data-place="${esc(p.id)}"><a class="pthumb" href="${WM.href(p.id)}" aria-label="${esc(H.mapName(p.id))}の ちず"><canvas data-thumb="${esc(p.id)}" width="1" height="1"></canvas></a>
<div><b><i class="kic">${KIND_SVG[p.kind]}</i>${WM.link(p.id)}</b> <small class="dim">${KIND_JA[p.kind]}${p.m.fly ? '・とべる' : ''}</small>${memberHtml(p)}</div></div>`).join('')}
${orphan.length ? `<p class="dim">ほかの ばしょ: ${orphan.map((id) => WM.link(id)).join('・')}</p>` : ''}</div></details>`;
  }).join('');
  return `<h2>ばしょ（${campName(camp)}）</h2>${H.campSeg('maps')}
<section class="rv" data-camp="${camp}"${area ? ` data-area="${esc(area)}"` : ''}>
<div class="rvbar"><input type="search" class="rvq" placeholder="どこに ある？（ばしょ・トレーナー・どうぐ・モンスター・ひと）" aria-label="ちずで さがす">
<div class="mchips rvareas" role="group" aria-label="くいき">${cc.areas.map((a, i) => areaPlaces(a).length ? `<button class="mchip" data-area="${esc(a.id)}" aria-pressed="false"><i class="dot" style="background:${AREA_COL[i % AREA_COL.length]}"></i>${esc(a.name)}</button>` : '').join('')}</div></div>
<div class="mbody"><div class="mview rvview" tabindex="0" aria-label="${campName(camp)}の ぜんたいず"><div class="mstage"></div>
<div class="mtools"><button data-z="in" aria-label="おおきく">＋</button><button data-z="out" aria-label="ちいさく">－</button><button data-z="fit" aria-label="ぜんたい">⤢</button></div>
<div class="mhint">ばしょを タップ・ゆび 2 本で 大きく</div></div>
<div class="mlist rvside"><p class="dim">ちずの ばしょを タップすると、 そこに ある マップ（まちの いえ・どうくつの なか など）が でます。 うえの「どこに ある？」で さがせます。</p></div></div>
</section>
<p class="note">くいきごとの ばしょ。 まちの なかの いえや たてものは その まちの したに まとめています。</p>${sec}`;
};

/** さがす: ことばに あう マップと その わけ */
function searchMaps(camp, q) {
  const { D, I, mapName, trName, itName, spName } = H;
  const cc = D.camps.find((c) => c.id === camp);
  const hit = (s) => String(s ?? '').includes(q);
  const out = [];
  for (const m of cc.maps) {
    const why = [];
    if (hit(mapName(m.id))) why.push(['ばしょ', WM.link(m.id)]);
    for (const t of m.trainers) { const tr = I.tr[t.id]; if (tr && (hit(trName(tr)) || tr.party.some((p) => hit(spName(p.sp))))) why.push(['トレーナー', WM.link(m.id, 't:' + t.id, trName(tr))]); }
    for (const it of m.items) if (hit(itName(it.item))) why.push([it.hidden ? 'かくれ どうぐ' : 'どうぐ', WM.link(m.id, `@${it.x},${it.y}`, itName(it.item))]);
    const sps = new Set(m.slots.map((s) => s.sp).filter((s) => hit(spName(s))));
    for (const s of sps) why.push(['やせい', `${H.sprite(s, 24)}${WM.link(m.id, 'z:', spName(s))}`]);
    for (const s of m.symbols) if (hit(spName(s.sp))) why.push(['ぬし', WM.link(m.id, `@${s.x},${s.y}`, spName(s.sp))]);
    for (const n of m.npcs) {
      if (n.who && hit(n.who) && n.kind !== 'onEnter') why.push(['ひと', WM.link(m.id, `@${n.x},${n.y}`, n.who), n.who]);
      for (const e of n.ev) if ((e.k === 'giveMon' && hit(spName(e.sp))) || (e.k === 'give' && hit(itName(e.item))) || (e.k === 'shop' && e.items.some((i) => hit(itName(i))))) why.push([e.k === 'shop' ? 'みせ' : 'もらえる', WM.link(m.id, `@${n.x},${n.y}`, e.k === 'giveMon' ? spName(e.sp) : e.k === 'give' ? itName(e.item) : n.who || 'みせ')]);
    }
    if (why.length) out.push({ id: m.id, why: [...new Map(why.map((w) => [w[2] != null ? w[0] + '|' + w[2] : w.join('|'), w])).values()] });
  }
  return out;
}

function mountOverview(el) {
  const camp = el.dataset.camp;
  const { esc, mapName } = H;
  const { places } = campPlaces(camp);
  const view = $('.mview', el), stage = $('.mstage', el), side = $('.rvside', el);
  stage.style.width = PLACE_W + 'px';
  stage.style.height = PLACE_H + 'px';
  const bg = regionBg(places);
  bg.className = 'mart';
  const P = (p) => [p.x * PLACE_W, p.y * PLACE_H];
  const byId = new Map(places.map((p) => [p.id, p]));
  const done = new Set();
  let roads = '';
  for (const p of places) for (const l of p.links) {
    const q = byId.get(l);
    if (!q) continue;
    const key = [p.id, q.id].sort().join('|');
    if (done.has(key)) continue;
    done.add(key);
    const [x0, y0] = P(p), [x1, y1] = P(q);
    roads += `<line data-a="${esc(p.id)}" data-b="${esc(q.id)}" class="${p.sea.includes(l) ? 'sea' : ''}" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}"/>`;
  }
  const pins = places.map((p) => {
    const [x, y] = P(p);
    return `<button class="pin place k-${p.kind}${p.m.fly ? ' fly' : ''}" data-place="${esc(p.id)}" data-area="${esc(p.area)}" style="left:${x}px;top:${y}px;--ac:${p.col}" aria-label="${esc(mapName(p.id))}"><i class="ic">${KIND_SVG[p.kind]}</i><span class="lbl">${esc(mapName(p.id))}</span></button>`;
  }).join('');
  stage.append(bg);
  stage.insertAdjacentHTML('beforeend', `<svg class="roads" viewBox="0 0 ${PLACE_W} ${PLACE_H}" width="${PLACE_W}" height="${PLACE_H}" aria-hidden="true">${roads}</svg><div class="mpins">${pins}</div>`);
  const pinEls = $$('.pin', stage);
  let culling = 0;
  const cull = () => {
    cancelAnimationFrame(culling);
    culling = requestAnimationFrame(() => {
      // なまえが かさなる ときは まち・つながりの おおい ばしょを さきに
      const order = pinEls.map((b) => ({ b, p: byId.get(b.dataset.place) })).sort((a, b) => Number(b.b.classList.contains('sel') || b.b.classList.contains('hit')) - Number(a.b.classList.contains('sel') || a.b.classList.contains('hit'))
        || Number(b.p.town) - Number(a.p.town) || b.p.links.length - a.p.links.length);
      stage.classList.toggle('far', pz.s * PLACE_W < 1500);
      // しるしの 丸の 上にも なまえを かさねない
      const icons = pinEls.map((b) => (byId.get(b.dataset.place)?.town || b.matches('.sel,.hit') ? b.querySelector('.ic').getBoundingClientRect() : null));
      const boxes = [];
      const vr = view.getBoundingClientRect();
      const out = (r) => r.left < vr.left || r.right > vr.right || r.top < vr.top || r.bottom > vr.bottom;
      // なまえは した → うえ → みぎ → ひだり の じゅんに あいて いる ところへ
      for (const { b, p } of order) {
        const l = b.querySelector('.lbl');
        const own = icons[pinEls.indexOf(b)];
        let ok = false;
        for (const pos of p.town || b.matches('.sel,.hit') ? ['', 'at', 'ar', 'al'] : ['']) {
          l.className = 'lbl' + (pos ? ' ' + pos : '');
          const r = l.getBoundingClientRect();
          const hit = (q) => r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top;
          if (boxes.some(hit) || icons.some((q) => q && q !== own && hit(q)) || out(r)) continue;
          boxes.push(r);
          ok = true;
          break;
        }
        if (!ok) l.className = 'lbl off';
        b.classList.toggle('haslbl', ok);
      }
    });
  };
  const pz = new PanZoom(view, stage, PLACE_W, PLACE_H, cull);
  pz.cols = 40;
  const select = (id, center) => {
    const p = byId.get(id);
    if (!p) return;
    for (const b of $$('.sel', el)) b.classList.remove('sel');
    $(`.pin[data-place="${CSS.escape(id)}"]`, stage)?.classList.add('sel');
    for (const ln of $$('line', stage)) ln.classList.toggle('on', ln.dataset.a === id || ln.dataset.b === id);
    side.innerHTML = `<h4><i class="kic">${KIND_SVG[p.kind]}</i>${esc(mapName(p.id))}</h4><p class="dim"><i class="dot" style="background:${p.col}"></i>${esc(H.D.areaName[p.area] || p.area)}・${KIND_JA[p.kind]}${p.m.fly ? '・とんで いける' : ''}</p>
<p><a class="btn go" href="${WM.href(p.id)}">ちずを ひらく</a></p>${placeNotes(p)}${memberHtml(p)}
${p.links.length ? `<h5>となりの ばしょ</h5><p>${p.links.map((l) => `<button class="lk" data-goto="${esc(l)}">${esc(mapName(l))}</button>`).join('')}</p>` : ''}`;
    if (center) pz.centerOn(...P(p), Math.max(pz.s, pz.fitScale() * 2));
    cull();
  };
  pz.onTap = (target) => { const b = target.closest('.pin'); if (b) select(b.dataset.place, false); };
  stage.addEventListener('click', (e) => { const b = e.target.closest('.pin'); if (b && e.detail === 0) select(b.dataset.place, true); });
  side.addEventListener('click', (e) => { const b = e.target.closest('[data-goto]'); if (b) select(b.dataset.goto, true); });
  $('.mtools', el).addEventListener('click', (e) => {
    const z = e.target.closest('[data-z]')?.dataset.z;
    if (z === 'in') pz.zoomBy(1.6); else if (z === 'out') pz.zoomBy(1 / 1.6); else if (z === 'fit') pz.fit();
  });
  // くいきで しぼる
  const areaBtns = $$('.rvareas .mchip', el);
  const showArea = (a) => {
    for (const b of areaBtns) b.setAttribute('aria-pressed', b.dataset.area === a);
    el.classList.toggle('pick', !!a);
    for (const b of pinEls) b.classList.toggle('dimmed', !!a && b.dataset.area !== a);
    if (a) {
      const ps = places.filter((p) => p.area === a);
      const xs = ps.map((p) => p.x * PLACE_W), ys = ps.map((p) => p.y * PLACE_H);
      const [vw, vh] = pz.size();
      const bw = Math.max(120, Math.max(...xs) - Math.min(...xs)), bh = Math.max(80, Math.max(...ys) - Math.min(...ys));
      pz.centerOn((Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2, Math.min(vw / (bw + 160), vh / (bh + 120)));
    }
    cull();
  };
  $('.rvareas', el).addEventListener('click', (e) => {
    const b = e.target.closest('.mchip');
    if (!b) return;
    showArea(b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.area);
  });
  // さがす
  let qt;
  $('.rvq', el).addEventListener('input', (e) => {
    clearTimeout(qt);
    qt = setTimeout(() => {
      const q = e.target.value.trim();
      for (const b of pinEls) b.classList.remove('hit');
      el.classList.toggle('searching', !!q);
      if (!q) { side.innerHTML = '<p class="dim">ことばを いれると、 あてはまる ばしょが ひかります。</p>'; cull(); return; }
      const res = searchMaps(camp, q);
      const hitPlaces = new Set();
      for (const r of res) { const pl = places.find((p) => p.members.includes(r.id)); if (pl) hitPlaces.add(pl.id); }
      for (const b of pinEls) b.classList.toggle('hit', hitPlaces.has(b.dataset.place));
      side.innerHTML = res.length ? `<h4>「${esc(q)}」（${res.length}マップ）</h4>${res.slice(0, 60).map((r) => `<div class="sr"><b>${WM.link(r.id)}</b>${placeOfMap(r.id) && placeOfMap(r.id).id !== r.id ? ` <small class="dim">（${esc(mapName(placeOfMap(r.id).id))}）</small>` : ''}<ul>${r.why.slice(0, 8).map(([k, v]) => `<li><span class="tag">${esc(k)}</span>${v}</li>`).join('')}</ul></div>`).join('')}` : `<p>「${esc(q)}」は みつからなかった</p>`;
      cull();
    }, 250);
  });
  const ro = 'ResizeObserver' in window ? new ResizeObserver(() => { if (!el.isConnected) { ro.disconnect(); return; } if (!pz.touched) pz.fit(); else pz.apply(); }) : null;
  ro?.observe(view);
  view.addEventListener('pointerdown', () => { pz.touched = true; el.classList.add('used'); });
  pz.autoHeight(1.5);
  addEventListener('resize', () => { if (el.isConnected) pz.autoHeight(1.5); });
  pz.fit();
  if (el.dataset.area) requestAnimationFrame(() => { pz.touched = true; showArea(el.dataset.area); $(`#area-${CSS.escape(el.dataset.area)}`)?.setAttribute('open', ''); });
}
})();
