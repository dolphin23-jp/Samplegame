/**
 * 雲の 上の 道と みなとの 置き物（コードで 描く。MapDef.look の 岩・置き物の さしかえと MapDef.scenery の 見るだけの 置き物）。
 * mihateArt.ts の mihateProp から よばれる（props/<name>.png が できたら そちらに かわる）。
 *  くもの かよいじ: cloud_boulder・cloud_boulder_s くもごけの ついた しろい 石 / sky_shrub かぜで 東へ まがった ひくい 木 /
 *    chime_post ふうりんの さお（ガラスの すずと たんざく）/ sky_streamer ながい ふきながしの さお
 *  くうろの もん: sky_pillar・sky_pillar_broken 雲から たつ しろ石の はしら / shrine_ring 床の まるい 象嵌（5×5。床）
 *  そらの みなと: harbor_lamp てつの がいとう / cargo_crates なわを かけた にもつの はこ / pier_rail さんばしの てすり（2 マス）/
 *    plaza_rose 石だたみの ひろばの 方位の もよう（5×5。床）/ paving_patch しきいしの ひろば（4×3。床）
 * 空路の門の ゆらめき（drawSkywayFx）も ここ。
 */
import { H, W } from '../engine/screen';
import type { FieldScene } from './field';
import { present } from './map';
import { hash, TILE } from './tiles';

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return [c, g];
}

const OUT = '#2a2c34';
type RGB = [number, number, number];
const rgb = (c: RGB, k = 1): string => `rgb(${Math.round(Math.min(255, c[0] * k))},${Math.round(Math.min(255, c[1] * k))},${Math.round(Math.min(255, c[2] * k))})`;

function shadow(g: CanvasRenderingContext2D, cx: number, y: number, rx: number, a = 0.28): void {
  g.fillStyle = `rgba(30,40,60,${a})`;
  g.beginPath(); g.ellipse(cx, y, rx, Math.max(2, rx / 5), 0, 0, Math.PI * 2); g.fill();
}

/** 雲の かたまり（まるを かさねる。下は かげの 色） */
function puff(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, seed: number): void {
  for (const [col, dy, k] of [['#c4d2ea', 2, 1], ['#f6f9ff', 0, 0.9]] as [string, number, number][]) {
    g.fillStyle = col;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const r = (0.5 + hash(i, seed, 1) * 0.35) * k;
      g.beginPath(); g.ellipse(cx + Math.cos(a) * rx * 0.55, cy + Math.sin(a) * ry * 0.4 + dy, rx * r * 0.6, ry * r * 0.6, 0, 0, Math.PI * 2); g.fill();
    }
  }
}

/** しろい 石（だえんの 面を つみ、上の 面を 明るく。くもごけ を すこし） */
function boulder(g: CanvasRenderingContext2D, w: number, h: number, seed: number): void {
  const cx = w / 2;
  shadow(g, cx + 2, h - 4, w * 0.42);
  const base: RGB = [196, 202, 212];
  const slab = (pts: [number, number][], k: number) => {
    g.fillStyle = OUT;
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
    g.save(); g.translate(1, 1); g.scale(0.95, 0.95);
    g.fillStyle = rgb(base, k);
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
    g.restore();
  };
  const j = (i: number) => (hash(i, seed, 3) - 0.5) * 4;
  slab([[w * 0.08, h - 5], [w * 0.12 + j(1), h * 0.45], [w * 0.38, h * 0.18 + j(2)], [w * 0.62, h * 0.22], [w * 0.7, h - 5]], 0.98);
  slab([[w * 0.48, h - 5], [w * 0.55, h * 0.48 + j(3)], [w * 0.78, h * 0.36], [w * 0.94, h * 0.58 + j(4)], [w * 0.92, h - 5]], 0.84);
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(Math.round(w * 0.26), Math.round(h * 0.3), Math.round(w * 0.22), 2); g.fillRect(Math.round(w * 0.6), Math.round(h * 0.45), Math.round(w * 0.14), 1);
  g.fillStyle = 'rgba(60,70,90,0.4)'; g.fillRect(Math.round(w * 0.45), Math.round(h * 0.4), 1, Math.round(h * 0.3));
  // くもごけ（すその あおみどり）
  g.fillStyle = '#7ea89c';
  for (let i = 0; i < 6; i++) g.fillRect(Math.round(w * 0.12 + hash(i, seed, 5) * w * 0.7), h - 7 - Math.floor(hash(i, seed, 6) * 3), 3 + Math.floor(hash(i, seed, 7) * 3), 2);
  g.fillStyle = '#b8d8cc';
  for (let i = 0; i < 4; i++) g.fillRect(Math.round(w * 0.15 + hash(i, seed, 8) * w * 0.6), h - 8, 2, 1);
}

/** 小さな 葉の かたまり（東へ なびく） */
function leaves(g: CanvasRenderingContext2D, blobs: [number, number, number, number][], seed: number): void {
  const pal = ['#3e6a66', '#5a8a7e', '#7eaa98', '#a8ccb8'];
  g.fillStyle = '#1e3436';
  for (const [x, y, rx, ry] of blobs) { g.beginPath(); g.ellipse(x, y, rx + 1, ry + 1, 0, 0, Math.PI * 2); g.fill(); }
  blobs.forEach(([x, y, rx, ry], i) => {
    for (let k = 0; k < 4; k++) {
      g.fillStyle = pal[k];
      const s = 1 - k * 0.22;
      g.beginPath(); g.ellipse(x - rx * 0.18 * k, y - ry * 0.2 * k, rx * s, ry * s, 0, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = 'rgba(30,52,54,0.6)';
    for (let k = 0; k < 4; k++) g.fillRect(Math.round(x + (hash(i, k, seed) - 0.3) * rx), Math.round(y + (hash(k, i, seed) - 0.2) * ry), 2, 1);
  });
}

/** 空路の門の しろ石の はしら（雲から たつ。折れて いれば 上が ぎざぎざ） */
function pillar(g: CanvasRenderingContext2D, w: number, h: number, top: number, broken: boolean, seed: number): void {
  const x0 = Math.round(w / 2 - 9);
  g.fillStyle = OUT; g.fillRect(x0 - 1, top, 20, h - top - 10);
  g.fillStyle = '#e8ecf4'; g.fillRect(x0, top + 1, 18, h - top - 12);
  g.fillStyle = '#c4cad8'; g.fillRect(x0 + 12, top + 1, 6, h - top - 12);
  g.fillStyle = '#ffffff'; g.fillRect(x0 + 2, top + 1, 2, h - top - 12);
  // みぞ
  g.fillStyle = 'rgba(120,130,160,0.35)'; for (const x of [x0 + 6, x0 + 10, x0 + 14]) g.fillRect(x, top + 6, 1, h - top - 22);
  // 金の おび
  for (const y of [top + 10, h - 30]) { g.fillStyle = '#b08a3a'; g.fillRect(x0 - 1, y, 20, 3); g.fillStyle = '#f0d488'; g.fillRect(x0, y, 18, 1); }
  if (broken) {
    // 折れた 上の はし
    g.fillStyle = 'rgba(0,0,0,0)';
    g.save(); g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.moveTo(x0 - 2, top - 1); g.lineTo(x0 + 6, top + 6); g.lineTo(x0 + 10, top + 2); g.lineTo(x0 + 15, top + 8); g.lineTo(x0 + 20, top + 3); g.lineTo(x0 + 20, top - 1); g.closePath();
    g.fillStyle = '#000'; g.fill(); g.restore();
    g.strokeStyle = OUT; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x0 - 1, top + 1); g.lineTo(x0 + 6, top + 7); g.lineTo(x0 + 10, top + 3); g.lineTo(x0 + 15, top + 9); g.lineTo(x0 + 19, top + 4); g.stroke();
  } else {
    // 柱頭（上に ひろがる 板）
    g.fillStyle = OUT; g.fillRect(x0 - 5, top - 6, 28, 8);
    g.fillStyle = '#f4f6fa'; g.fillRect(x0 - 4, top - 5, 26, 5);
    g.fillStyle = '#c4cad8'; g.fillRect(x0 - 4, top - 1, 26, 1);
  }
  // ひび
  g.fillStyle = 'rgba(80,90,120,0.5)';
  let cx = x0 + 4 + Math.floor(hash(seed, 1, 9) * 10);
  for (let y = top + 20; y < top + 40; y += 2) { g.fillRect(cx, y, 1, 2); cx += hash(y, seed, 9) < 0.5 ? -1 : 1; }
  // 足もとの 雲
  puff(g, w / 2, h - 10, w * 0.46, 12, seed);
}

/** 雲の 上の 道と みなとの 置き物（知らない 名前は null） */
export function skywayProp(name: string): HTMLCanvasElement | null {
  switch (name) {
    // ------------------------------------------------ くもの かよいじ
    case 'cloud_boulder': {
      const [c, g] = canvas(40, 36);
      boulder(g, 40, 36, 1);
      return c;
    }
    case 'cloud_boulder_s': {
      const [c, g] = canvas(30, 26);
      boulder(g, 30, 26, 2);
      return c;
    }
    case 'sky_shrub': {
      const [c, g] = canvas(44, 38);
      shadow(g, 24, 34, 16);
      // みきは 西から 東へ ななめに
      g.strokeStyle = '#2a2420'; g.lineWidth = 5; g.beginPath(); g.moveTo(12, 36); g.quadraticCurveTo(16, 26, 28, 22); g.stroke();
      g.strokeStyle = '#8a7a66'; g.lineWidth = 3; g.beginPath(); g.moveTo(12, 36); g.quadraticCurveTo(16, 26, 28, 22); g.stroke();
      g.strokeStyle = '#2a2420'; g.lineWidth = 3; g.beginPath(); g.moveTo(17, 28); g.lineTo(34, 28); g.stroke();
      g.strokeStyle = '#8a7a66'; g.lineWidth = 1; g.beginPath(); g.moveTo(17, 28); g.lineTo(34, 28); g.stroke();
      leaves(g, [[22, 20, 8, 6], [32, 18, 9, 6], [40, 22, 4, 4], [30, 27, 7, 4], [16, 24, 5, 4]], 31);
      return c;
    }
    case 'chime_post': {
      // ふうりんの さお: さおの 上の よこぎに ガラスの すず 3 つ と ながい たんざく
      const [c, g] = canvas(40, 72);
      shadow(g, 20, 68, 9);
      g.fillStyle = OUT; g.fillRect(17, 8, 6, 62);
      g.fillStyle = '#9a8468'; g.fillRect(18, 8, 4, 62);
      g.fillStyle = '#c8b494'; g.fillRect(18, 8, 1, 62);
      g.fillStyle = OUT; g.fillRect(3, 8, 34, 5);
      g.fillStyle = '#b09878'; g.fillRect(4, 9, 32, 3);
      g.fillStyle = OUT; g.fillRect(15, 2, 10, 7);
      g.fillStyle = '#e8eef6'; g.fillRect(16, 3, 8, 5);
      const bells: [number, string][] = [[7, '#a8d8f0'], [20, '#f0f4ff'], [33, '#a8e0d0']];
      bells.forEach(([x, col], i) => {
        const len = 6 + i % 2 * 4;
        g.fillStyle = '#5a5048'; g.fillRect(x, 13, 1, len);
        const by = 13 + len;
        g.fillStyle = OUT; g.beginPath(); g.arc(x + 0.5, by + 3, 4.5, Math.PI, 0); g.lineTo(x + 5, by + 6); g.lineTo(x - 4, by + 6); g.closePath(); g.fill();
        g.fillStyle = col; g.beginPath(); g.arc(x + 0.5, by + 3, 3.5, Math.PI, 0); g.lineTo(x + 4, by + 5); g.lineTo(x - 3, by + 5); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(x - 2, by + 1, 1, 2);
        // たんざく（東へ なびく）
        g.fillStyle = '#5a5048'; g.fillRect(x, by + 6, 1, 3);
        const tc = ['#f4f0e4', '#e8c870', '#a8c8ec'][i];
        g.fillStyle = OUT; g.beginPath(); g.moveTo(x - 1, by + 8); g.lineTo(x + 3, by + 8); g.lineTo(x + 7, by + 22); g.lineTo(x + 3, by + 22); g.closePath(); g.fill();
        g.fillStyle = tc; g.beginPath(); g.moveTo(x, by + 9); g.lineTo(x + 2, by + 9); g.lineTo(x + 6, by + 21); g.lineTo(x + 4, by + 21); g.closePath(); g.fill();
      });
      return c;
    }
    case 'sky_streamer': {
      // ながい ふきながし（しろ・あお・金の 3 本。東へ なびく）
      const [c, g] = canvas(64, 92);
      shadow(g, 12, 88, 8);
      g.fillStyle = OUT; g.fillRect(9, 6, 6, 84);
      g.fillStyle = '#a88e6c'; g.fillRect(10, 6, 4, 84);
      g.fillStyle = '#d8c4a0'; g.fillRect(10, 6, 1, 84);
      g.fillStyle = OUT; g.fillRect(7, 2, 10, 6);
      g.fillStyle = '#e8c870'; g.fillRect(8, 3, 8, 4);
      const ribbons: [number, string, number][] = [[10, '#f4f6fa', 0], [16, '#6a9ad8', 1.3], [22, '#e8c870', 2.4]];
      for (const [y, col, ph] of ribbons) {
        const pts: [number, number][] = [];
        for (let i = 0; i <= 14; i++) {
          const t = i / 14;
          pts.push([15 + t * 46, y + t * 10 + Math.sin(t * 7 + ph) * 3 * t]);
        }
        g.strokeStyle = OUT; g.lineWidth = 5; g.lineCap = 'round';
        g.beginPath(); pts.forEach(([x, yy], i) => (i ? g.lineTo(x, yy) : g.moveTo(x, yy))); g.stroke();
        g.strokeStyle = col; g.lineWidth = 3;
        g.beginPath(); pts.forEach(([x, yy], i) => (i ? g.lineTo(x, yy) : g.moveTo(x, yy))); g.stroke();
        g.lineCap = 'butt';
      }
      return c;
    }
    // ------------------------------------------------ くうろの もん
    case 'sky_pillar': {
      const [c, g] = canvas(40, 104);
      pillar(g, 40, 104, 12, false, 3);
      return c;
    }
    case 'sky_pillar_broken': {
      const [c, g] = canvas(40, 80);
      pillar(g, 40, 80, 14, true, 4);
      return c;
    }
    case 'shrine_ring': {
      // 床の まるい 象嵌（5×5 マス）: 2 本の 金の わと 8 方の 星。うすく ひかる
      const [c, g] = canvas(160, 160);
      const cx = 80, cy = 80;
      g.strokeStyle = 'rgba(70,80,110,0.4)'; g.lineWidth = 4;
      for (const r of [70, 54]) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); }
      g.strokeStyle = 'rgba(232,200,120,0.85)'; g.lineWidth = 2;
      for (const r of [70, 54]) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); }
      g.strokeStyle = 'rgba(232,200,120,0.6)'; g.lineWidth = 1;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        g.beginPath(); g.moveTo(cx + Math.cos(a) * 54, cy + Math.sin(a) * 54); g.lineTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70); g.stroke();
      }
      // 8 方の 星
      g.fillStyle = 'rgba(232,200,120,0.75)';
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        const r = k % 2 ? 22 : 40;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a - 0.12) * 8, cy + Math.sin(a - 0.12) * 8); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        g.lineTo(cx + Math.cos(a + 0.12) * 8, cy + Math.sin(a + 0.12) * 8); g.closePath(); g.fill();
      }
      g.fillStyle = 'rgba(255,246,210,0.9)'; g.beginPath(); g.arc(cx, cy, 4, 0, Math.PI * 2); g.fill();
      return c;
    }
    // ------------------------------------------------ そらの みなと
    case 'harbor_lamp': {
      const [c, g] = canvas(24, 64);
      shadow(g, 12, 61, 7);
      g.fillStyle = OUT; g.fillRect(8, 56, 8, 5); g.fillRect(10, 18, 4, 40);
      g.fillStyle = '#3a4048'; g.fillRect(9, 57, 6, 3); g.fillRect(11, 18, 2, 39);
      g.fillStyle = '#6a7480'; g.fillRect(11, 18, 1, 39);
      // うでと ランタン
      g.fillStyle = OUT; g.fillRect(5, 16, 14, 3);
      g.fillStyle = OUT; g.fillRect(5, 3, 14, 14);
      g.fillStyle = '#ffe2a0'; g.fillRect(6, 5, 12, 10);
      g.fillStyle = '#fff8dc'; g.fillRect(9, 7, 6, 6);
      g.fillStyle = '#3a4048'; g.fillRect(11, 5, 2, 10);
      g.fillStyle = OUT; g.beginPath(); g.moveTo(3, 5); g.lineTo(12, -1); g.lineTo(21, 5); g.closePath(); g.fill();
      g.fillStyle = '#4a5460'; g.beginPath(); g.moveTo(5, 4); g.lineTo(12, 0); g.lineTo(19, 4); g.closePath(); g.fill();
      return c;
    }
    case 'cargo_crates': {
      const [c, g] = canvas(32, 40);
      g.fillStyle = 'rgba(30,40,60,0.3)'; g.fillRect(2, 35, 29, 4);
      const crate = (x: number, y: number, w: number, h: number, wood: string) => {
        g.fillStyle = OUT; g.fillRect(x - 1, y - 1, w + 2, h + 2);
        g.fillStyle = wood; g.fillRect(x, y, w, h);
        g.fillStyle = 'rgba(255,240,210,0.25)'; g.fillRect(x, y, w, 1);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y + h - 2, w, 2);
        g.fillStyle = 'rgba(60,40,24,0.7)'; g.fillRect(x + 1, y + 1, 1, h - 2); g.fillRect(x + w - 2, y + 1, 1, h - 2);
        g.strokeStyle = 'rgba(60,40,24,0.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 2, y + 2); g.lineTo(x + w - 3, y + h - 3); g.stroke();
      };
      crate(3, 18, 18, 17, '#a87c50');
      crate(18, 21, 12, 14, '#946a44');
      crate(7, 4, 15, 14, '#b88a5a');
      // なわ
      g.strokeStyle = '#d8c090'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(14, 4); g.lineTo(14, 35); g.moveTo(3, 26); g.lineTo(21, 26); g.stroke();
      // にふだ（そらの ふねの しるし）
      g.fillStyle = '#ece6d6'; g.fillRect(9, 7, 6, 5);
      g.fillStyle = '#3a6ab0'; g.fillRect(10, 8, 4, 1); g.fillRect(11, 10, 2, 1);
      return c;
    }
    case 'pier_rail': {
      // さんばしの てすり（2 マス。はしらと なわ。右の はしに ちいさな ランプ）
      const [c, g] = canvas(64, 40);
      const posts = [3, 24, 45, 60];
      g.strokeStyle = '#3a2c20'; g.lineWidth = 3;
      for (const y of [18, 26]) {
        g.beginPath(); g.moveTo(posts[0] + 2, y);
        for (let i = 1; i < posts.length; i++) g.quadraticCurveTo((posts[i - 1] + posts[i]) / 2 + 2, y + 4, posts[i] + 2, y);
        g.stroke();
      }
      g.strokeStyle = '#d0b484'; g.lineWidth = 1;
      for (const y of [18, 26]) {
        g.beginPath(); g.moveTo(posts[0] + 2, y);
        for (let i = 1; i < posts.length; i++) g.quadraticCurveTo((posts[i - 1] + posts[i]) / 2 + 2, y + 4, posts[i] + 2, y);
        g.stroke();
      }
      for (const x of posts) {
        g.fillStyle = OUT; g.fillRect(x - 1, 12, 6, 26);
        g.fillStyle = '#8a6a48'; g.fillRect(x, 13, 4, 24);
        g.fillStyle = '#b8946a'; g.fillRect(x, 13, 1, 24);
      }
      // ランプ
      g.fillStyle = OUT; g.fillRect(57, 1, 10, 12);
      g.fillStyle = '#ffe2a0'; g.fillRect(58, 3, 8, 8);
      g.fillStyle = '#fff8dc'; g.fillRect(60, 5, 4, 4);
      return c;
    }
    case 'plaza_rose': {
      // 石だたみの ひろばに うめた 方位の もよう（5×5 マス。床）
      const [c, g] = canvas(160, 160);
      const cx = 80, cy = 80;
      // まるい ひろば（しきいしの わ）
      g.fillStyle = 'rgba(40,36,34,0.5)'; g.beginPath(); g.arc(cx, cy + 2, 74, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#b8ae9e'; g.beginPath(); g.arc(cx, cy, 73, 0, Math.PI * 2); g.fill();
      for (let ring = 0; ring < 4; ring++) {
        const r0 = 18 + ring * 14, r1 = r0 + 14;
        const n = 10 + ring * 6;
        for (let i = 0; i < n; i++) {
          const a0 = (i / n) * Math.PI * 2 + ring * 0.3, a1 = ((i + 1) / n) * Math.PI * 2 + ring * 0.3;
          const k = 0.86 + hash(i, ring, 61) * 0.22;
          g.fillStyle = rgb([186, 176, 160], k);
          g.beginPath(); g.arc(cx, cy, r1 - 1, a0 + 0.02, a1 - 0.02); g.arc(cx, cy, r0 + 1, a1 - 0.02, a0 + 0.02, true); g.closePath(); g.fill();
        }
      }
      g.strokeStyle = '#6a6058'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 73, 0, Math.PI * 2); g.stroke();
      // 方位の 星（あお と しろの 石）
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4 - Math.PI / 2;
        const r = k % 2 ? 26 : 44;
        const col = k % 2 ? '#e8e4dc' : '#4a6a9a';
        g.fillStyle = OUT;
        g.beginPath(); g.moveTo(cx + Math.cos(a - 0.3) * 8, cy + Math.sin(a - 0.3) * 8); g.lineTo(cx + Math.cos(a) * (r + 1), cy + Math.sin(a) * (r + 1)); g.lineTo(cx + Math.cos(a + 0.3) * 8, cy + Math.sin(a + 0.3) * 8); g.closePath(); g.fill();
        g.fillStyle = col;
        g.beginPath(); g.moveTo(cx + Math.cos(a - 0.25) * 8, cy + Math.sin(a - 0.25) * 8); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.lineTo(cx + Math.cos(a + 0.25) * 8, cy + Math.sin(a + 0.25) * 8); g.closePath(); g.fill();
      }
      g.fillStyle = OUT; g.beginPath(); g.arc(cx, cy, 9, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e8c870'; g.beginPath(); g.arc(cx, cy, 7, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff4c8'; g.fillRect(cx - 2, cy - 3, 3, 2);
      return c;
    }
    case 'paving_patch': {
      // しきいしの ひろば（4×3 マス。床。ふちは まるく）
      const [c, g] = canvas(128, 96);
      g.fillStyle = 'rgba(40,36,34,0.45)';
      g.beginPath(); g.roundRect(3, 5, 122, 88, 14); g.fill();
      g.fillStyle = '#6a6058';
      g.beginPath(); g.roundRect(3, 3, 122, 88, 14); g.fill();
      g.save(); g.beginPath(); g.roundRect(5, 5, 118, 84, 12); g.clip();
      for (let y = 5; y < 89; y += 12) {
        const off = ((y - 5) / 12) % 2 ? 9 : 0;
        for (let x = 5 - off; x < 123; x += 18) {
          const k = 0.86 + hash(x, y, 71) * 0.22;
          g.fillStyle = rgb([182, 172, 156], k); g.fillRect(x + 1, y + 1, 16, 10);
          g.fillStyle = rgb([182, 172, 156], k * 1.12); g.fillRect(x + 1, y + 1, 16, 1);
        }
      }
      g.restore();
      return c;
    }
  }
  return null;
}

/** 空路の門の 絵（mihateArtPostgame.ts の sky_gate。160×136）の 内がわ（ゆらめきを 描く ところ） */
export const SKY_GATE_OPENING = { x: 44, top: 24, w: 72, bottom: 122 };

/** 空路の門の ゆらめき（はしらの あいだに うすい 光の まく）。立っている 物の あと・霧の 前に 描く */
export function drawSkywayFx(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number): void {
  const flags = s.game.save.flags;
  for (const o of s.map.def.objects ?? []) {
    if (o.kind !== 'decor' || o.sprite !== 'sky_gate' || !present(o, flags)) continue;
    const fw = (o.w ?? 1) * TILE;
    const fh = (o.h ?? 1) * TILE;
    const ix = o.x * TILE + ox + (fw >> 1) - 80;
    const iy = o.y * TILE + oy + fh - 2 - 136;
    const { x: gx, top: gt, w: gw, bottom: gb } = SKY_GATE_OPENING;
    const left = ix + gx;
    const top = iy + gt;
    const hgt = gb - gt;
    if (left < -120 || left > W + 40 || top < -160 || top > H + 40) continue;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(left, top + hgt); ctx.lineTo(left, top + gw / 2); ctx.arc(left + gw / 2, top + gw / 2, gw / 2, Math.PI, 0); ctx.lineTo(left + gw, top + hgt); ctx.closePath();
    ctx.clip();
    const base = ctx.createLinearGradient(0, top, 0, top + hgt);
    base.addColorStop(0, 'rgba(214,232,255,0.34)');
    base.addColorStop(0.7, 'rgba(240,246,255,0.16)');
    base.addColorStop(1, 'rgba(255,250,230,0.02)');
    ctx.fillStyle = base;
    ctx.fillRect(left, top, gw, hgt);
    ctx.globalCompositeOperation = 'lighter';
    // たての 光の すじ（ゆっくり ゆれる）
    for (let i = 0; i < 7; i++) {
      const x = left + 4 + i * 10 + Math.sin(frame / 37 + i * 1.9) * 4;
      const a = 0.1 + 0.07 * Math.sin(frame / 23 + i * 2.3);
      ctx.fillStyle = `rgba(200,228,255,${a.toFixed(3)})`;
      ctx.fillRect(Math.round(x), top, 2, hgt);
    }
    // よこに ながれる さざなみ
    for (let k = 0; k < 4; k++) {
      const y = top + ((frame * 0.4 + k * 26) % hgt);
      ctx.fillStyle = 'rgba(230,242,255,0.14)';
      ctx.fillRect(left, Math.round(y), gw, 2);
    }
    // のぼる 光の つぶ
    for (let k = 0; k < 7; k++) {
      const life = (frame + k * 29) % 120;
      const px = left + 6 + hash(k, 1, 7) * (gw - 12) + Math.sin((frame + k * 30) / 20) * 3;
      const py = top + hgt - 4 - life * 0.75;
      ctx.fillStyle = `rgba(255,250,220,${(0.8 * Math.sin((life / 120) * Math.PI)).toFixed(3)})`;
      ctx.fillRect(Math.round(px), Math.round(py), 1, 2);
    }
    ctx.restore();
  }
}
