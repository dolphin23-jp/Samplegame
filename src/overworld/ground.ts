/**
 * 地面を 1 枚絵に焼く（マップを読み込んだときに 1 回だけ）。
 *  - 草・土のテクスチャ（AI 生成 → ドット化、継ぎ目なし）を、マップ全体の座標で敷き詰める。
 *  - 道・水辺・草むら・森の境目は、タイルの形をぼかしてノイズで揺らし、しきい値で切る。
 *    → 角が丸く、ゆるく波打つ境界になり、タイルの格子が見えない。境目には縁取り（土の縁・草の影・岸）を付ける。
 *  - 草地は 2 種類のテクスチャを大きなまだらで混ぜ、明るさにもゆるいムラを付けて、くり返しを目立たなくする。
 *  - 木や家の影、小石・小花・草の株などの細かい飾りもここで焼き込む。
 * 水面だけは毎フレーム描く（drawWater）。テクスチャをゆらして水の形で切り抜き、浅瀬・岸の影・泡を重ねる。
 */
import { H, W } from '../engine/screen';
import type { FieldArt } from './art';
import { HOUSE_H, HOUSE_W, type MapData, tileAt } from './map';
import { bayer, hash, T, TILE, valueNoise } from './tiles';

export interface Ground {
  base: HTMLCanvasElement;
  /** 水のある画素だけ不透明なマスク（水が無いマップでは null） */
  waterMask: HTMLCanvasElement | null;
  /** 水面の上に重ねる浅瀬・岸の影・泡（泡の位置が違う 2 コマ） */
  shore: HTMLCanvasElement[];
  /** 水のあるタイル番号（きらめきを描く場所） */
  waterTiles: number[];
}

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

/** 端を引き伸ばすボックスぼかし（横→縦を passes 回） */
function blur(src: Float32Array<ArrayBuffer>, w: number, h: number, r: number, passes: number): Float32Array<ArrayBuffer> {
  let a = src;
  let b = new Float32Array(src.length);
  const norm = 1 / (2 * r + 1);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) {
      const o = y * w;
      let acc = 0;
      for (let i = -r; i <= r; i++) acc += a[o + Math.min(w - 1, Math.max(0, i))];
      for (let x = 0; x < w; x++) {
        b[o + x] = acc * norm;
        acc += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)];
      }
    }
    [a, b] = [b, a];
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let i = -r; i <= r; i++) acc += a[Math.min(h - 1, Math.max(0, i)) * w + x];
      for (let y = 0; y < h; y++) {
        b[y * w + x] = acc * norm;
        acc += a[Math.min(h - 1, y + r + 1) * w + x] - a[Math.max(0, y - r) * w + x];
      }
    }
    [a, b] = [b, a];
  }
  return a;
}

/** タイルの種類で 0/1 の画素マスクを作ってぼかす */
function tileField(m: MapData, test: (t: number) => boolean, r: number): Float32Array {
  const w = m.w * TILE;
  const h = m.h * TILE;
  const f = new Float32Array(w * h);
  for (let ty = 0; ty < m.h; ty++) {
    for (let tx = 0; tx < m.w; tx++) {
      if (!test(tileAt(m, tx, ty))) continue;
      for (let y = 0; y < TILE; y++) f.fill(1, (ty * TILE + y) * w + tx * TILE, (ty * TILE + y) * w + tx * TILE + TILE);
    }
  }
  return blur(f, w, h, r, 2);
}

/**
 * 低い周波数のノイズで読む位置をずらし、元の値との小さいほうを取る。
 * 形のふちが内側にだけゆるく波打つ（水がとなりの歩けるタイルにはみ出さない）。
 */
function biteInward(f: Float32Array, w: number, h: number, amp: number, cell: number, seed: number): Float32Array {
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (f[i] <= 0) continue;
      const sx = Math.min(w - 1, Math.max(0, Math.round(x + (valueNoise(x, y, cell, seed) - 0.5) * 2 * amp)));
      const sy = Math.min(h - 1, Math.max(0, Math.round(y + (valueNoise(x, y, cell, seed + 1) - 0.5) * 2 * amp)));
      out[i] = Math.min(f[i], f[sy * w + sx]);
    }
  }
  return out;
}

/** ふちがくっきりした（ぼけない）楕円の影 */
function crispEllipse(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, color: string): void {
  g.fillStyle = color;
  for (let dy = -ry; dy <= ry; dy++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2)));
    if (half > 0) g.fillRect(Math.round(cx) - half, Math.round(cy) + dy, half * 2, 1);
  }
}

export function buildGround(m: MapData, art: FieldArt): Ground {
  const w = m.w * TILE;
  const h = m.h * TILE;
  const pathF = tileField(m, (t) => t === T.PATH, 8);
  const waterF = biteInward(tileField(m, (t) => t === T.WATER, 11), w, h, 18, 52, 41);
  const tallF = tileField(m, (t) => t === T.TALL, 6);
  const treeF = tileField(m, (t) => t === T.TREE, 10);
  const ga = art.tex.grass.data;
  const gb = art.tex.grassDark.data;
  const pa = art.tex.path.data;

  const out = new ImageData(w, h);
  const o = out.data;
  const hasWater = m.tiles.includes(T.WATER);
  const mask = hasWater ? new ImageData(w, h) : null;
  const sh = hasWater ? [new ImageData(w, h), new ImageData(w, h)] : [];
  const waterAt = new Uint8Array(w * h);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const ti = (((y & 255) << 8) | (x & 255)) << 2;
      // 草地: 2 種類のテクスチャを大きなまだらで混ぜる（境目は 4×4 ディザ）
      const patch = valueNoise(x, y, 88, 7) + (valueNoise(x, y, 21, 8) - 0.5) * 0.3;
      const dark = patch > 0.63 + (bayer(x, y) - 0.5) * 0.1;
      const src = dark ? gb : ga;
      let r = src[ti], g = src[ti + 1], b = src[ti + 2];
      const lum = 1 + (valueNoise(x, y, 150, 9) - 0.5) * 0.12;
      r *= lum; g *= lum; b *= lum;
      const n1 = valueNoise(x, y, 11, 21) - 0.5;
      const n2 = valueNoise(x, y, 4, 22) - 0.5;
      // 森の床（木の根元のまわりは暗い）
      const tv = treeF[i] + n1 * 0.2;
      if (tv > 0.55) { r = gb[ti] * 0.7; g = gb[ti + 1] * 0.72; b = gb[ti + 2] * 0.7; }
      // 草むらの下は濃い草（ふちはまだらにぼかす）
      const tl = tallF[i] + n1 * 0.34 + n2 * 0.1;
      if (tl > 0.5) { r = gb[ti] * 0.78; g = gb[ti + 1] * 0.82; b = gb[ti + 2] * 0.78; }
      else if (tl > 0.38 && bayer(x, y) < (tl - 0.38) / 0.12) { r = gb[ti] * 0.9; g = gb[ti + 1] * 0.94; b = gb[ti + 2] * 0.9; }
      // 道（土の縁取りと、道ぎわの草の影。縁には草がまばらにかぶさる）
      const pv = pathF[i] + n1 * 0.18 + n2 * 0.07;
      if (pv > 0.5) {
        const overhang = pv < 0.545 && bayer(x, y) < ((0.545 - pv) / 0.045) * 0.7;
        if (overhang) { r *= 0.86; g *= 0.86; b *= 0.86; } else {
          r = pa[ti]; g = pa[ti + 1]; b = pa[ti + 2];
          if (pv < 0.57) { r *= 0.85; g *= 0.83; b *= 0.82; }
        }
      } else if (pv > 0.43) { r *= 0.86; g *= 0.88; b *= 0.86; }
      // 水辺: 岸（湿った土）→ 水。岸の線はゆるく大きく波打たせる
      const wv = waterF[i] + (valueNoise(x, y, 26, 23) - 0.5) * 0.3 + n1 * 0.08 + n2 * 0.04;
      if (wv > 0.5) {
        waterAt[i] = 1;
        r = 40; g = 96; b = 168;
      } else if (wv > 0.37) {
        const k = wv > 0.47 ? 0.56 : wv > 0.42 ? 0.7 : 0.8;
        r = pa[ti] * k * 0.95; g = pa[ti + 1] * k * 0.92; b = pa[ti + 2] * k * 0.86;
      }
      const p = i << 2;
      o[p] = r; o[p + 1] = g; o[p + 2] = b; o[p + 3] = 255;
      if (mask && waterAt[i]) mask.data[p + 3] = 255;
    }
  }

  // 水面に重ねる層: 岸の影（上側の岸が水に落とす影）・泡・浅瀬・深み
  if (hasWater) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!waterAt[i]) continue;
        const wv = waterF[i] + (valueNoise(x, y, 26, 23) - 0.5) * 0.3 + (valueNoise(x, y, 11, 21) - 0.5) * 0.08
          + (valueNoise(x, y, 4, 22) - 0.5) * 0.04;
        const landAbove = y < 4 || !waterAt[i - w] || !waterAt[i - 2 * w] || !waterAt[i - 3 * w] || !waterAt[i - 4 * w];
        const landLeft = x < 2 || !waterAt[i - 1] || !waterAt[i - 2];
        for (let f = 0; f < 2; f++) {
          const d = sh[f].data;
          const p = i << 2;
          let c: [number, number, number, number] | null = null;
          if (landAbove) c = [10, 34, 60, 110];
          else if (landLeft) c = [16, 44, 76, 70];
          else if (wv < 0.53 + f * 0.025 && wv >= 0.5 + f * 0.025) c = [236, 250, 255, 200];
          else if (wv < 0.6) c = [176, 232, 250, 80];
          else if (wv > 0.84) c = [12, 40, 104, 56];
          if (c) { d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = c[3]; }
        }
      }
    }
  }

  const [base, g] = canvas(w, h);
  g.putImageData(out, 0, 0);
  decorate(g, m, art, pathF, waterF);
  let waterMask: HTMLCanvasElement | null = null;
  const shore: HTMLCanvasElement[] = [];
  if (mask) {
    const [mc, mg] = canvas(w, h);
    mg.putImageData(mask, 0, 0);
    waterMask = mc;
    for (const d of sh) {
      const [sc, sg] = canvas(w, h);
      sg.putImageData(d, 0, 0);
      shore.push(sc);
    }
  }
  const waterTiles: number[] = [];
  m.tiles.forEach((t, i) => { if (t === T.WATER) waterTiles.push(i); });
  return { base, waterMask, shore, waterTiles };
}

/** 影・草の株・花・小石などを焼き込む */
function decorate(g: CanvasRenderingContext2D, m: MapData, art: FieldArt, pathF: Float32Array, waterF: Float32Array): void {
  const w = m.w * TILE;
  const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < w && y < m.h * TILE ? y * w + x : 0);
  const open = (x: number, y: number) => pathF[at(x, y)] < 0.4 && waterF[at(x, y)] < 0.3;
  for (let ty = 0; ty < m.h; ty++) {
    for (let tx = 0; tx < m.w; tx++) {
      const t = tileAt(m, tx, ty);
      const x = tx * TILE;
      const y = ty * TILE;
      const hr = hash(tx, ty, 5);
      if (t === T.FLOWERS) {
        const f = art.props.flowers;
        g.drawImage(f, x + 3 + Math.floor(hash(tx, ty, 6) * 6), y + 4 + Math.floor(hash(tx, ty, 7) * 6));
      } else if (t === T.GRASS2 && hr < 0.3 && open(x + 16, y + 16)) {
        const f = art.props.tufts;
        g.drawImage(f, x + Math.floor(hash(tx, ty, 8) * 4) - 1, y + 4 + Math.floor(hash(tx, ty, 9) * 4));
      }
      if (t === T.GRASS || t === T.GRASS2) {
        // 小さな花（2〜3 ドット）
        const n = hr < 0.1 ? 2 : hr < 0.3 ? 1 : 0;
        for (let k = 0; k < n; k++) {
          const fx = x + 4 + Math.floor(hash(tx, ty, 20 + k) * 24);
          const fy = y + 4 + Math.floor(hash(tx, ty, 30 + k) * 24);
          if (!open(fx, fy)) continue;
          const pal = [['#fbf8ee', '#d8d4c4'], ['#f8d850', '#c8a030'], ['#f49ab8', '#c86a88'], ['#a8c0ff', '#7088d0']][Math.floor(hash(tx, ty, 40 + k) * 4)];
          g.fillStyle = pal[0];
          g.fillRect(fx, fy - 1, 1, 3);
          g.fillRect(fx - 1, fy, 3, 1);
          g.fillStyle = pal[1];
          g.fillRect(fx, fy, 1, 1);
          g.fillStyle = 'rgba(20,60,20,0.35)';
          g.fillRect(fx, fy + 2, 1, 1);
        }
      }
      if (t === T.PATH) {
        // 小石
        for (let k = 0; k < 3; k++) {
          if (hash(tx, ty, 50 + k) > 0.55) continue;
          const sx = x + 2 + Math.floor(hash(tx, ty, 60 + k) * 28);
          const sy = y + 2 + Math.floor(hash(tx, ty, 70 + k) * 28);
          if (pathF[at(sx, sy)] < 0.62) continue;
          g.fillStyle = '#c8b090';
          g.fillRect(sx, sy, 2, 1);
          g.fillStyle = '#e8d8b8';
          g.fillRect(sx, sy, 1, 1);
          g.fillStyle = 'rgba(70,40,20,0.45)';
          g.fillRect(sx, sy + 1, 2, 1);
        }
      }
      // 物の影（光は左上から。影は右下へ少しずらす）
      if (t === T.TREE) crispEllipse(g, x + 18, y + 28, 21, 6, 'rgba(8,28,12,0.26)');
      else if (t === T.ROCK) crispEllipse(g, x + 18, y + 27, 14, 4, 'rgba(8,28,12,0.3)');
      else if (t === T.SIGN) crispEllipse(g, x + 17, y + 28, 9, 3, 'rgba(8,28,12,0.3)');
      else if (t === T.RUIN) crispEllipse(g, x + 19, y + 28, 16, 5, 'rgba(8,28,12,0.32)');
      else if (t === T.FENCE) { g.fillStyle = 'rgba(8,28,12,0.22)'; g.fillRect(x, y + 27, TILE, 3); }
    }
  }
  for (const o of m.objects) {
    const x = o.x * TILE;
    const y = o.y * TILE;
    if (o.kind === 'house') {
      g.fillStyle = 'rgba(8,28,12,0.28)';
      g.fillRect(x + 4, y + HOUSE_H * TILE - 3, HOUSE_W * TILE - 2, 6);
      g.fillRect(x + HOUSE_W * TILE - 4, y + 46, 8, HOUSE_H * TILE - 46);
    } else if (o.kind === 'decor') {
      crispEllipse(g, x + 17, y + 28, 14, 4, 'rgba(8,28,12,0.28)');
    }
  }
}

/** 水面を描く（見えている範囲だけ）。scratch は画面と同じ大きさの作業用キャンバス */
export function drawWater(ctx: CanvasRenderingContext2D, gr: Ground, art: FieldArt, scratch: HTMLCanvasElement,
  camX: number, camY: number, frame: number, mapW: number): void {
  if (!gr.waterMask) return;
  const s = scratch.getContext('2d')!;
  const pattern = s.createPattern(art.water, 'repeat')!;
  // ゆらゆら揺れる水面（ドットのまま 1 ドット単位で動かす）
  const ox = Math.round(Math.sin(frame / 70) * 3);
  const oy = Math.round(Math.cos(frame / 93) * 2);
  s.globalCompositeOperation = 'copy';
  s.save();
  s.translate(-camX + ox, -camY + oy);
  s.fillStyle = pattern;
  s.fillRect(camX - ox, camY - oy, W, H);
  s.restore();
  s.globalCompositeOperation = 'destination-in';
  s.drawImage(gr.waterMask, -camX, -camY);
  s.globalCompositeOperation = 'source-over';
  ctx.drawImage(scratch, 0, 0);
  ctx.drawImage(gr.shore[Math.floor(frame / 40) % 2], -camX, -camY);
  // きらめき
  for (const ti of gr.waterTiles) {
    const tx = ti % mapW;
    const ty = Math.floor(ti / mapW);
    const sx = tx * TILE - camX;
    const sy = ty * TILE - camY;
    if (sx < -TILE || sy < -TILE || sx > W || sy > H) continue;
    for (let k = 0; k < 2; k++) {
      const phase = (frame / 6 + hash(tx, ty, 80 + k) * 64) % 64;
      if (phase > 6) continue;
      const px = sx + 4 + Math.floor(hash(tx, ty, 90 + k) * 24);
      const py = sy + 6 + Math.floor(hash(tx, ty, 95 + k) * 20);
      const big = phase > 2 && phase < 4;
      ctx.fillStyle = '#f4fcff';
      ctx.fillRect(px, py, 1, 1);
      if (big) { ctx.fillRect(px - 1, py, 3, 1); ctx.fillRect(px, py - 1, 1, 3); }
    }
  }
}
