/**
 * 区域の 見た目の 絵（コードで 描く。MapDef.look の 木・岩・遺跡と、MapDef.scenery の 見るだけの 置き物）。
 * mihateArt.ts の mihateProp から よばれる（props/<name>.png が できたら そちらに かわる）。
 *  トオミじま: tree_windbent・tree_windbent_s しおかぜに まがった 木 / tree_bare かれ木 / ruin_rubble こけむした 石の くず /
 *    old_foundation 草に うもれた 土台の 石（床に はりつく 2×2）/ moss_slab かけた しきいし（床に はりつく）
 *    （遺跡の 柱 R の かわりの くずれた 石垣は masonryImage）
 *  天測の塔 5F: brass_orrery 天球儀を のせた はしら / star_banner 星の たれまく / wall_starmap かべの 星図（3 マス）/
 *    sky_window 雲の うみの まど / brass_telescope 真鍮の とおめがね / brass_inlay 床の 方位と 星の 象嵌（5×5）/
 *    const_inlay 床の 星座の 象嵌（3×3）/ star_inlay 床の 小さな 星（1 マス）/ carpet_runner こんの じゅうたん（床。たてに つづく）
 *  ミツケじま: fish_rack さかなの ほしだな（2 マス）/ float_heap ガラスの うきと たる / net_spread ひろげて ほした あみ（床 2×1）/
 *    rope_coil まいた なわ（床）/ wall_net かべの あみと うき（2 マス）/ wall_oars かべの かい
 *  あまのふち・イタダキむら: tree_fir たかい もみ / tree_krumm かぜで ひくく なった はいまつ / cairn_grey いしづみ /
 *    streamer_pole かざぬのの さお（ちいさな ぬのを たてに つらねた めじるし）/ outcrop いわの でっぱり / scree ガレ（床 2×1）
 */
import { hash } from './tiles';

type RGB = [number, number, number];

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return [c, g];
}

const rgb = (c: RGB, k = 1): string => `rgb(${Math.round(Math.min(255, c[0] * k))},${Math.round(Math.min(255, c[1] * k))},${Math.round(Math.min(255, c[2] * k))})`;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

function shadow(g: CanvasRenderingContext2D, cx: number, y: number, rx: number, a = 0.3): void {
  g.fillStyle = `rgba(16,24,20,${a})`;
  g.beginPath(); g.ellipse(cx, y, rx, Math.max(2, rx / 5), 0, 0, Math.PI * 2); g.fill();
}

/** 葉の かたまり（だえんの 集まり）を ドット絵で 描く。左上から 光、ふちは outline、かさなりの さかいは すこし 暗く */
function foliage(g: CanvasRenderingContext2D, w: number, h: number, blobs: [number, number, number, number][], pal: RGB[], outline: RGB, seed: number): void {
  const id = g.getImageData(0, 0, w, h);
  const d = id.data;
  const owner = new Int16Array(w * h).fill(-1);
  const shadeV = new Float32Array(w * h);
  blobs.forEach(([bx, by, rx, ry], i) => {
    for (let y = Math.max(0, Math.floor(by - ry - 1)); y <= Math.min(h - 1, Math.ceil(by + ry + 1)); y++) {
      for (let x = Math.max(0, Math.floor(bx - rx - 1)); x <= Math.min(w - 1, Math.ceil(bx + rx + 1)); x++) {
        const nx = (x + 0.5 - bx) / rx;
        const ny = (y + 0.5 - by) / ry;
        // ふちを すこし ぎざぎざに（葉の むら）
        const edge = 1 - (hash(x >> 1, y >> 1, seed + i) - 0.5) * 0.22;
        if (nx * nx + ny * ny > edge) continue;
        owner[y * w + x] = i;
        const lit = -nx * 0.55 - ny * 0.8;
        shadeV[y * w + x] = 0.5 + lit * 0.42 + (hash(x, y, seed + 40) - 0.5) * 0.22;
      }
    }
  });
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const k = y * w + x;
      const o = owner[k];
      const q = k * 4;
      if (o < 0) {
        const near = (x > 0 && owner[k - 1] >= 0) || (x < w - 1 && owner[k + 1] >= 0) || (y > 0 && owner[k - w] >= 0) || (y < h - 1 && owner[k + w] >= 0);
        if (near) { d[q] = outline[0]; d[q + 1] = outline[1]; d[q + 2] = outline[2]; d[q + 3] = 255; }
        continue;
      }
      let v = shadeV[k];
      // 上に のった かたまりの 下の ふち（かさなりの 影）
      if (y < h - 1 && owner[k + w] >= 0 && owner[k + w] < o) v -= 0.35;
      if (y > 0 && owner[k - w] > o) v -= 0.25;
      const f = Math.max(0, Math.min(0.999, v)) * (pal.length - 1);
      const i0 = Math.floor(f);
      const c = pal[Math.min(pal.length - 1, f - i0 > BAYER[(y & 3) * 4 + (x & 3)] ? i0 + 1 : i0)];
      d[q] = c[0]; d[q + 1] = c[1]; d[q + 2] = c[2]; d[q + 3] = 255;
    }
  }
  g.putImageData(id, 0, 0);
}

/** 木の みき・えだ（太さ w0 → w1 の 線。ふちどり つき） */
function limb(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, bark: RGB[]): void {
  const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (const pass of [0, 1]) {
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      const r = (w0 + (w1 - w0) * t) / 2;
      if (pass === 0) { g.fillStyle = rgb(bark[0]); g.fillRect(Math.round(x - r - 1), Math.round(y - 1), Math.round(r * 2 + 2), 3); }
      else {
        g.fillStyle = rgb(bark[1]); g.fillRect(Math.round(x - r), Math.round(y), Math.max(1, Math.round(r * 2)), 1);
        g.fillStyle = rgb(bark[2]); g.fillRect(Math.round(x - r), Math.round(y), Math.max(1, Math.round(r * 0.7)), 1);
      }
    }
  }
}

const SEA_LEAF: RGB[] = [[34, 48, 42], [52, 70, 58], [74, 94, 76], [100, 118, 92], [132, 144, 112]];
const SEA_OUT: RGB = [20, 28, 26];
const GREY_BARK: RGB[] = [[34, 30, 28], [92, 82, 72], [134, 124, 108]];
const FIR_LEAF: RGB[] = [[22, 40, 40], [32, 58, 54], [46, 78, 68], [66, 100, 82], [96, 126, 98]];
const FIR_OUT: RGB = [14, 24, 24];

/** 石の 段（石垣・石づみ）: x0..x1 の あいだに y の 列で 石を ならべる */
function course(g: CanvasRenderingContext2D, x0: number, x1: number, y: number, hgt: number, seed: number, base: RGB): void {
  let x = x0 - Math.floor(hash(y, seed, 1) * 8);
  let i = 0;
  while (x < x1) {
    const bw = 8 + Math.floor(hash(i, y + seed, 2) * 8);
    const a = Math.max(x0, x);
    const b = Math.min(x1, x + bw);
    if (b - a > 1) {
      const k = 0.86 + hash(i, y + seed, 3) * 0.26;
      g.fillStyle = rgb(base, k); g.fillRect(a, y, b - a - 1, hgt - 1);
      g.fillStyle = rgb(base, k * 1.18); g.fillRect(a, y, b - a - 1, 1);
      g.fillStyle = rgb(base, k * 0.74); g.fillRect(a, y + hgt - 2, b - a - 1, 1);
    }
    x += bw;
    i++;
  }
}

/** こけ（上の ふちと たれ） */
function moss(g: CanvasRenderingContext2D, x0: number, x1: number, top: (x: number) => number, seed: number): void {
  for (let x = x0; x < x1; x++) {
    const t = top(x);
    const len = Math.floor(hash(x, seed, 7) * 4) + (hash(x >> 2, seed, 8) < 0.3 ? 5 : 0);
    g.fillStyle = 'rgb(62,92,56)'; g.fillRect(x, t, 1, 2 + len);
    g.fillStyle = 'rgb(98,128,72)'; g.fillRect(x, t, 1, 1);
  }
}

/** 遺跡の 柱（R）の かわりの くずれた 石垣（left・right は となりも 石垣か）。32×46 */
export function masonryTile(left: boolean, right: boolean, seed: number): HTMLCanvasElement {
  const [c, g] = canvas(32, 46);
  const base: RGB = [128, 128, 116];
  if (!left && !right) {
    // ひとつだけ: くずれた 柱の 根もと
    const tall = 18 + Math.floor(hash(seed, 1, 3) * 16);
    const top = 44 - tall;
    g.fillStyle = 'rgb(36,38,34)'; g.fillRect(5, top - 1, 22, tall + 2);
    for (let y = top; y < 44; y += 7) course(g, 6, 26, y, Math.min(7, 44 - y), seed + y, base);
    // かけた あたま
    for (let x = 6; x < 26; x++) {
      const cut = Math.floor(hash(x >> 1, seed, 4) * 5);
      g.clearRect(x, top - 1, 1, cut);
      g.fillStyle = 'rgb(36,38,34)'; g.fillRect(x, top - 1 + cut, 1, 1);
    }
    moss(g, 6, 26, (x) => top + Math.floor(hash(x >> 1, seed, 4) * 5), seed);
    // くずれた 石
    g.fillStyle = 'rgb(36,38,34)'; g.fillRect(22, 39, 9, 6);
    g.fillStyle = rgb(base, 0.95); g.fillRect(23, 40, 7, 4);
    return c;
  }
  // つながる 石垣（上の ふちは 石が おちて がたがた）
  const x0 = left ? 0 : 3;
  const x1 = right ? 32 : 29;
  const topAt = (x: number) => 10 + Math.floor(hash((x + seed * 7) >> 3, seed, 5) * 3) * 4 + (hash(x >> 1, seed, 6) < 0.15 ? 1 : 0);
  g.fillStyle = 'rgb(36,38,34)';
  for (let x = x0; x < x1; x++) g.fillRect(x, topAt(x) - 1, 1, 46 - topAt(x) + 1);
  if (!left) g.fillRect(x0 - 1, 14, 1, 31);
  if (!right) g.fillRect(x1, 14, 1, 31);
  for (let y = 10; y < 44; y += 7) course(g, x0, x1, y, 7, seed * 3 + y, base);
  for (let x = x0; x < x1; x++) g.clearRect(x, 0, 1, topAt(x) - 1);
  g.fillStyle = 'rgb(36,38,34)';
  for (let x = x0; x < x1; x++) g.fillRect(x, topAt(x) - 1, 1, 1);
  moss(g, x0, x1, topAt, seed);
  // ひび
  g.fillStyle = 'rgba(30,30,28,0.6)';
  const cx = x0 + Math.floor(hash(seed, 2, 9) * (x1 - x0 - 4));
  for (let y = 22; y < 36; y++) g.fillRect(cx + Math.round(Math.sin(y / 3) * 1.5), y, 1, 1);
  // すその 影
  g.fillStyle = 'rgba(20,24,20,0.35)'; g.fillRect(x0, 43, x1 - x0, 3);
  return c;
}

/** 区域の 見た目の 置き物（知らない 名前は null） */
export function lookProp(name: string): HTMLCanvasElement | null {
  switch (name) {
    // ------------------------------------------------ トオミじま
    case 'tree_windbent': {
      const [c, g] = canvas(72, 72);
      shadow(g, 34, 68, 22, 0.32);
      limb(g, 26, 70, 30, 50, 9, 7, GREY_BARK);
      limb(g, 30, 50, 40, 34, 7, 5, GREY_BARK);
      limb(g, 38, 38, 56, 30, 4, 2, GREY_BARK);
      limb(g, 32, 46, 18, 36, 3, 2, GREY_BARK);
      foliage(g, 72, 72, [[20, 34, 9, 6], [30, 28, 12, 9], [44, 24, 14, 9], [58, 27, 11, 7], [38, 34, 12, 7], [52, 34, 10, 6], [66, 31, 5, 4]], SEA_LEAF, SEA_OUT, 11);
      limb(g, 28, 70, 30, 56, 8, 7, GREY_BARK);
      return c;
    }
    case 'tree_windbent_s': {
      const [c, g] = canvas(56, 56);
      shadow(g, 26, 52, 18, 0.3);
      limb(g, 22, 54, 28, 38, 7, 5, GREY_BARK);
      limb(g, 27, 40, 40, 30, 4, 2, GREY_BARK);
      foliage(g, 56, 56, [[18, 32, 8, 6], [28, 26, 11, 8], [40, 25, 11, 7], [50, 29, 5, 4], [32, 34, 10, 6]], SEA_LEAF, SEA_OUT, 12);
      limb(g, 22, 54, 25, 44, 7, 6, GREY_BARK);
      return c;
    }
    case 'tree_bare': {
      const [c, g] = canvas(60, 72);
      shadow(g, 30, 68, 16, 0.3);
      const bark: RGB[] = [[30, 28, 26], [88, 82, 76], [128, 122, 112]];
      limb(g, 30, 70, 31, 40, 8, 6, bark);
      limb(g, 31, 44, 20, 26, 5, 2, bark);
      limb(g, 31, 42, 44, 22, 5, 2, bark);
      limb(g, 31, 40, 33, 14, 4, 2, bark);
      limb(g, 22, 30, 12, 22, 2, 1, bark);
      limb(g, 42, 26, 52, 20, 2, 1, bark);
      limb(g, 33, 20, 26, 10, 2, 1, bark);
      limb(g, 37, 32, 48, 36, 2, 1, bark);
      // のこった 葉（すこしだけ）
      foliage(g, 60, 72, [[14, 22, 4, 3], [50, 20, 5, 3], [28, 11, 4, 3]], SEA_LEAF, SEA_OUT, 13);
      return c;
    }
    case 'ruin_rubble': {
      const [c, g] = canvas(36, 32);
      shadow(g, 18, 29, 15, 0.3);
      const base: RGB = [126, 126, 114];
      const block = (x: number, y: number, w: number, h: number, k: number) => {
        g.fillStyle = 'rgb(34,36,32)'; g.fillRect(x - 1, y - 1, w + 2, h + 2);
        g.fillStyle = rgb(base, k); g.fillRect(x, y, w, h);
        g.fillStyle = rgb(base, k * 1.2); g.fillRect(x, y, w, 2);
        g.fillStyle = rgb(base, k * 0.72); g.fillRect(x, y + h - 2, w, 2);
        g.fillStyle = 'rgb(86,118,66)'; g.fillRect(x + 1, y, Math.max(2, w >> 1), 1);
      };
      block(3, 17, 14, 10, 0.92);
      block(18, 19, 14, 8, 1.0);
      block(9, 8, 13, 9, 1.06);
      block(24, 12, 7, 6, 0.86);
      return c;
    }
    case 'old_foundation': {
      // 草に うもれた 土台（2×2 マス。床に はりつく）
      const [c, g] = canvas(64, 64);
      const stone = (x: number, y: number, w: number, h: number) => {
        g.fillStyle = 'rgba(40,46,40,0.55)'; g.fillRect(x - 1, y - 1, w + 2, h + 2);
        g.fillStyle = 'rgba(150,152,138,0.85)'; g.fillRect(x, y, w, h);
        g.fillStyle = 'rgba(184,186,170,0.8)'; g.fillRect(x, y, w, 1);
      };
      for (let i = 0; i < 7; i++) if (hash(i, 1, 21) > 0.25) stone(4 + i * 8, 6, 7, 4);
      for (let i = 0; i < 6; i++) if (hash(i, 2, 21) > 0.3) stone(6, 12 + i * 8, 4, 7);
      for (let i = 0; i < 4; i++) if (hash(i, 3, 21) > 0.4) stone(52, 14 + i * 9, 4, 7);
      g.fillStyle = 'rgba(70,100,60,0.6)';
      for (let i = 0; i < 12; i++) g.fillRect(4 + Math.floor(hash(i, 4, 21) * 56), 5 + Math.floor(hash(i, 5, 21) * 52), 3, 1);
      return c;
    }
    case 'moss_slab': {
      const [c, g] = canvas(32, 32);
      g.fillStyle = 'rgba(40,46,40,0.5)'; g.fillRect(5, 9, 20, 14);
      g.fillStyle = 'rgba(146,148,134,0.85)'; g.fillRect(6, 10, 18, 12);
      g.fillStyle = 'rgba(40,46,40,0.6)'; g.fillRect(14, 10, 1, 7); g.fillRect(15, 16, 6, 1);
      g.fillStyle = 'rgba(78,110,62,0.8)'; g.fillRect(6, 19, 9, 3); g.fillRect(19, 10, 5, 2);
      return c;
    }
    // ------------------------------------------------ 天測の塔 5F
    case 'brass_orrery': {
      // 天球儀を のせた 石の はしら（1 マス。かべの はしらの 上に 立てる）
      const [c, g] = canvas(32, 96);
      g.fillStyle = '#2a2430'; g.fillRect(3, 42, 26, 54);
      g.fillStyle = '#d8d2c2'; g.fillRect(4, 44, 24, 50);
      g.fillStyle = '#b8b0a0'; g.fillRect(20, 44, 8, 50);
      g.fillStyle = '#f0ece0'; g.fillRect(6, 44, 3, 50);
      for (const y of [44, 52, 86]) { g.fillStyle = '#9a7030'; g.fillRect(3, y, 26, 3); g.fillStyle = '#e8c470'; g.fillRect(3, y, 26, 1); }
      // みぞ
      g.fillStyle = 'rgba(90,80,70,0.35)'; for (const x of [11, 16, 21]) g.fillRect(x, 56, 1, 28);
      // 天球儀（輪と 中の たま）
      g.fillStyle = '#2a2018'; g.fillRect(14, 34, 4, 9);
      g.fillStyle = '#c89840'; g.fillRect(15, 34, 2, 9);
      const ring = (rx: number, ry: number, rot: number, col: string) => {
        g.strokeStyle = '#2a2018'; g.lineWidth = 3; g.beginPath(); g.ellipse(16, 20, rx, ry, rot, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = col; g.lineWidth = 1.4; g.beginPath(); g.ellipse(16, 20, rx, ry, rot, 0, Math.PI * 2); g.stroke();
      };
      g.fillStyle = '#28305a'; g.beginPath(); g.arc(16, 20, 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff4c0'; g.fillRect(14, 17, 2, 2); g.fillRect(18, 21, 1, 1);
      ring(13, 13, 0, '#e0b860');
      ring(13, 5, 0.35, '#f0d080');
      ring(5, 13, -0.3, '#c89840');
      g.fillStyle = '#f8e098'; g.fillRect(15, 5, 2, 2);
      return c;
    }
    case 'star_banner': {
      const [c, g] = canvas(28, 60);
      g.fillStyle = '#5a3a18'; g.fillRect(0, 2, 28, 3);
      g.fillStyle = '#e8c470'; g.fillRect(0, 2, 28, 1);
      g.fillStyle = '#1c1c34'; g.fillRect(3, 5, 22, 44);
      g.beginPath(); g.moveTo(3, 48); g.lineTo(14, 57); g.lineTo(25, 48); g.closePath(); g.fill();
      g.fillStyle = '#263a78'; g.fillRect(4, 5, 20, 43);
      g.beginPath(); g.moveTo(4, 47); g.lineTo(14, 55); g.lineTo(24, 47); g.closePath(); g.fill();
      g.fillStyle = '#c89840'; g.fillRect(5, 8, 18, 1); g.fillRect(5, 44, 18, 1);
      // 8 つの 先の ある 星
      const sx = 14, sy = 24;
      g.fillStyle = '#f0d080';
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        const r = k % 2 ? 4 : 8;
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(a - 0.3) * 2, sy + Math.sin(a - 0.3) * 2); g.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
        g.lineTo(sx + Math.cos(a + 0.3) * 2, sy + Math.sin(a + 0.3) * 2); g.closePath(); g.fill();
      }
      g.fillStyle = '#fffbe0'; g.fillRect(13, 23, 2, 2);
      g.fillStyle = '#e8e8f8'; g.fillRect(8, 36, 1, 1); g.fillRect(19, 38, 1, 1); g.fillRect(12, 41, 1, 1);
      g.fillStyle = '#e8c470'; g.fillRect(13, 55, 2, 4);
      return c;
    }
    case 'wall_starmap': {
      const [c, g] = canvas(96, 56);
      g.fillStyle = '#3a2614'; g.fillRect(2, 2, 92, 52);
      g.fillStyle = '#c89840'; g.fillRect(3, 3, 90, 50);
      g.fillStyle = '#18183a'; g.fillRect(6, 6, 84, 44);
      g.strokeStyle = 'rgba(232,196,112,0.75)'; g.lineWidth = 1;
      g.beginPath(); g.arc(48, 28, 20, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(48, 28, 13, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(48, 6); g.lineTo(48, 50); g.moveTo(26, 28); g.lineTo(70, 28); g.stroke();
      const stars: [number, number][] = [];
      for (let i = 0; i < 22; i++) stars.push([8 + Math.floor(hash(i, 5, 31) * 80), 8 + Math.floor(hash(i, 6, 31) * 40)]);
      g.strokeStyle = 'rgba(140,160,230,0.7)';
      g.beginPath();
      for (let i = 0; i < 18; i += 3) { g.moveTo(stars[i][0] + 0.5, stars[i][1] + 0.5); g.lineTo(stars[i + 1][0] + 0.5, stars[i + 1][1] + 0.5); g.lineTo(stars[i + 2][0] + 0.5, stars[i + 2][1] + 0.5); }
      g.stroke();
      g.fillStyle = '#fffbe0';
      for (const [x, y] of stars) g.fillRect(x, y, 1, 1);
      g.fillStyle = '#f8e098'; g.fillRect(47, 27, 3, 3);
      return c;
    }
    case 'sky_window': {
      const [c, g] = canvas(32, 56);
      g.fillStyle = '#2a2024'; g.fillRect(3, 2, 26, 52);
      g.beginPath(); g.arc(16, 15, 13, Math.PI, 0); g.fill();
      const sky = g.createLinearGradient(0, 4, 0, 50);
      sky.addColorStop(0, '#5878c0'); sky.addColorStop(0.6, '#a8c0e8'); sky.addColorStop(1, '#f0f4fc');
      g.fillStyle = sky; g.fillRect(5, 15, 22, 37);
      g.beginPath(); g.arc(16, 15, 11, Math.PI, 0); g.fill();
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 5; i++) g.fillRect(5 + Math.floor(hash(i, 1, 41) * 14), 38 + (i % 3) * 4, 8, 3);
      g.fillStyle = '#c89840'; g.fillRect(15, 4, 2, 48); g.fillRect(5, 30, 22, 2);
      g.fillStyle = '#e8c470'; g.fillRect(3, 50, 26, 3);
      return c;
    }
    case 'brass_telescope': {
      const [c, g] = canvas(48, 80);
      shadow(g, 24, 76, 16);
      g.strokeStyle = '#2a2018'; g.lineWidth = 3;
      for (const x of [12, 24, 36]) { g.beginPath(); g.moveTo(24, 46); g.lineTo(x, 76); g.stroke(); }
      g.strokeStyle = '#a87838'; g.lineWidth = 1;
      for (const x of [12, 24, 36]) { g.beginPath(); g.moveTo(24, 46); g.lineTo(x, 76); g.stroke(); }
      g.save(); g.translate(24, 36); g.rotate(-1.05);
      g.fillStyle = '#2a2018'; g.fillRect(-26, -6, 52, 12);
      g.fillStyle = '#c89840'; g.fillRect(-25, -5, 50, 10);
      g.fillStyle = '#f0d080'; g.fillRect(-25, -5, 50, 2);
      g.fillStyle = '#8a6020'; g.fillRect(-25, 3, 50, 2);
      g.fillStyle = '#2a2018'; g.fillRect(-8, -6, 2, 12); g.fillRect(10, -6, 2, 12);
      g.fillStyle = '#8ab0e0'; g.fillRect(23, -4, 2, 8);
      g.restore();
      return c;
    }
    case 'brass_inlay': {
      // 床の 象嵌（5×5 マス）: 方位の 星と 天の 輪
      const [c, g] = canvas(160, 160);
      const cx = 80, cy = 80;
      g.fillStyle = 'rgba(30,36,80,0.5)'; g.beginPath(); g.arc(cx, cy, 70, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(22,26,62,0.65)'; g.beginPath(); g.arc(cx, cy, 46, 0, Math.PI * 2); g.fill();
      const ring = (r: number, w: number, col: string) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); };
      ring(74, 3, 'rgba(150,104,40,0.95)'); ring(74, 1, 'rgba(240,206,120,0.95)');
      ring(62, 1, 'rgba(232,196,112,0.8)');
      ring(46, 2, 'rgba(200,152,64,0.95)');
      // 目もり
      g.strokeStyle = 'rgba(240,206,120,0.85)'; g.lineWidth = 1;
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const r0 = i % 4 === 0 ? 62 : 67;
        g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * 73, cy + Math.sin(a) * 73); g.stroke();
      }
      // 方位の 星（長い 4 本と 短い 4 本）
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4 - Math.PI / 2;
        const r = k % 2 ? 32 : 58;
        const s = k % 2 ? 6 : 9;
        for (const half of [0, 1]) {
          g.fillStyle = half ? 'rgba(150,104,40,0.95)' : 'rgba(240,206,120,0.95)';
          g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
          const side = a + (half ? -Math.PI / 2 : Math.PI / 2);
          g.lineTo(cx + Math.cos(side) * s, cy + Math.sin(side) * s); g.closePath(); g.fill();
        }
      }
      // 星（点）
      g.fillStyle = 'rgba(255,250,220,0.95)';
      for (let i = 0; i < 26; i++) {
        const a = hash(i, 1, 51) * Math.PI * 2;
        const r = 50 + hash(i, 2, 51) * 10;
        g.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1);
      }
      g.fillStyle = 'rgba(255,244,190,1)'; g.beginPath(); g.arc(cx, cy, 4, 0, Math.PI * 2); g.fill();
      return c;
    }
    case 'star_inlay': {
      const [c, g] = canvas(32, 32);
      g.fillStyle = 'rgba(150,104,40,0.9)'; g.beginPath(); g.arc(16, 16, 12, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(28,34,78,0.92)'; g.beginPath(); g.arc(16, 16, 11, 0, Math.PI * 2); g.fill();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4 - Math.PI / 2;
        const r = k % 2 ? 6 : 10;
        g.fillStyle = k % 2 ? 'rgba(190,140,60,1)' : 'rgba(244,210,124,1)';
        g.beginPath(); g.moveTo(16, 16); g.lineTo(16 + Math.cos(a - 0.4) * 3, 16 + Math.sin(a - 0.4) * 3); g.lineTo(16 + Math.cos(a) * r, 16 + Math.sin(a) * r);
        g.lineTo(16 + Math.cos(a + 0.4) * 3, 16 + Math.sin(a + 0.4) * 3); g.closePath(); g.fill();
      }
      g.fillStyle = '#fff4c0'; g.fillRect(15, 15, 2, 2);
      return c;
    }
    case 'const_inlay': {
      // 星座の 象嵌（3×3 マス）: こんの まるに 金の 星と 線、まわりに 目もり
      const [c, g] = canvas(96, 96);
      g.fillStyle = 'rgba(150,104,40,0.9)'; g.beginPath(); g.arc(48, 48, 40, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(26,32,74,0.9)'; g.beginPath(); g.arc(48, 48, 38, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(236,200,112,0.8)'; g.lineWidth = 1;
      g.beginPath(); g.arc(48, 48, 33, 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        g.beginPath(); g.moveTo(48 + Math.cos(a) * 33, 48 + Math.sin(a) * 33); g.lineTo(48 + Math.cos(a) * 37, 48 + Math.sin(a) * 37); g.stroke();
      }
      const pts: [number, number][] = [[30, 36], [40, 30], [50, 38], [62, 34], [66, 48], [56, 58], [44, 62], [36, 54]];
      g.strokeStyle = 'rgba(150,170,236,0.85)';
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + 0.5, y + 0.5) : g.moveTo(x + 0.5, y + 0.5))); g.stroke();
      g.beginPath(); g.moveTo(50.5, 38.5); g.lineTo(56.5, 58.5); g.stroke();
      for (const [x, y] of pts) { g.fillStyle = '#f4d27c'; g.fillRect(x - 1, y - 1, 3, 3); g.fillStyle = '#fffbe0'; g.fillRect(x, y, 1, 1); }
      g.fillStyle = 'rgba(255,250,220,0.8)';
      for (let i = 0; i < 14; i++) g.fillRect(22 + Math.floor(hash(i, 7, 52) * 52), 22 + Math.floor(hash(i, 8, 52) * 52), 1, 1);
      return c;
    }
    case 'carpet_runner': {
      // こんの じゅうたん（たてに つづく 1 マス。床に はりつく）
      const [c, g] = canvas(32, 32);
      g.fillStyle = '#1c2250'; g.fillRect(3, 0, 26, 32);
      g.fillStyle = '#c89840'; g.fillRect(4, 0, 2, 32); g.fillRect(26, 0, 2, 32);
      g.fillStyle = '#f0d080'; g.fillRect(4, 0, 1, 32);
      g.fillStyle = '#2c3678'; g.fillRect(8, 0, 16, 32);
      g.fillStyle = '#e8c470';
      g.beginPath(); g.moveTo(16, 10); g.lineTo(19, 16); g.lineTo(16, 22); g.lineTo(13, 16); g.closePath(); g.fill();
      g.fillStyle = '#fff4c0'; g.fillRect(15, 15, 2, 2);
      return c;
    }
    // ------------------------------------------------ ミツケじま
    case 'fish_rack': {
      // さかなの ほしだな（2 マス）
      const [c, g] = canvas(64, 56);
      shadow(g, 32, 52, 28, 0.28);
      const wood = (x: number, y: number, w: number, h: number) => {
        g.fillStyle = '#2e2620'; g.fillRect(x - 1, y - 1, w + 2, h + 2);
        g.fillStyle = '#7a6a58'; g.fillRect(x, y, w, h);
        g.fillStyle = '#a89480'; g.fillRect(x, y, 1, h);
      };
      wood(5, 10, 3, 42); wood(56, 10, 3, 42); wood(30, 12, 3, 40);
      wood(2, 12, 60, 2); wood(2, 28, 60, 2);
      for (let row = 0; row < 2; row++) {
        for (let i = 0; i < 9; i++) {
          const x = 8 + i * 6 + (row ? 3 : 0);
          if (x > 56) continue;
          const y = (row ? 30 : 14);
          const len = 9 + Math.floor(hash(i, row, 61) * 4);
          g.fillStyle = '#3a4048'; g.fillRect(x - 1, y, 4, len + 1);
          g.fillStyle = hash(i, row, 62) < 0.5 ? '#a8b4b8' : '#8c98a0'; g.fillRect(x, y + 1, 2, len - 1);
          g.fillStyle = '#d8e0e0'; g.fillRect(x, y + 1, 1, len - 3);
          // しっぽ
          g.fillStyle = '#5a646c'; g.fillRect(x - 1, y + len - 1, 4, 2);
        }
      }
      return c;
    }
    case 'float_heap': {
      const [c, g] = canvas(36, 36);
      shadow(g, 18, 32, 15, 0.3);
      // たる
      g.fillStyle = '#2e2620'; g.fillRect(19, 12, 14, 20);
      g.fillStyle = '#8a7058'; g.fillRect(20, 13, 12, 18);
      g.fillStyle = '#5a5048'; g.fillRect(20, 16, 12, 2); g.fillRect(20, 26, 12, 2);
      g.fillStyle = '#a88c70'; g.fillRect(21, 13, 2, 18);
      // ガラスの うき（なわの あみに 入った まるい たま）
      const ball = (x: number, y: number, r: number, col: string) => {
        g.fillStyle = '#1e2e30'; g.beginPath(); g.arc(x, y, r + 1, 0, Math.PI * 2); g.fill();
        g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x - Math.ceil(r / 2), y - Math.ceil(r / 2), 2, 2);
        g.strokeStyle = 'rgba(150,130,90,0.8)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke();
      };
      ball(9, 26, 6, '#5aa8a0');
      ball(16, 29, 4, '#78b8c8');
      ball(12, 17, 5, '#4a90a8');
      ball(26, 8, 4, '#6ab0a0');
      return c;
    }
    case 'net_spread': {
      // ひろげて ほした あみ（2×1 マス。床に はりつく）
      const [c, g] = canvas(64, 32);
      g.strokeStyle = 'rgba(60,70,68,0.7)'; g.lineWidth = 1;
      g.beginPath();
      for (let x = 4; x <= 60; x += 4) { g.moveTo(x + 0.5, 4 + (x % 8 ? 1 : 0)); g.lineTo(x + 0.5 + (x % 12 ? 1 : -1), 28); }
      for (let y = 5; y <= 28; y += 4) { g.moveTo(3, y + 0.5); g.lineTo(61, y + 0.5 + (y % 8 ? 1 : 0)); }
      g.stroke();
      g.strokeStyle = 'rgba(176,150,96,0.9)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(3, 4); g.lineTo(61, 5); g.stroke();
      for (const [x, y, col] of [[10, 4, '#d8b040'], [26, 5, '#c84a3a'], [42, 5, '#d8b040'], [56, 5, '#c84a3a']] as [number, number, string][]) {
        g.fillStyle = '#2a2a2a'; g.fillRect(x - 2, y - 2, 5, 5);
        g.fillStyle = col; g.fillRect(x - 1, y - 1, 3, 3);
      }
      return c;
    }
    case 'rope_coil': {
      const [c, g] = canvas(32, 32);
      for (let r = 9; r >= 3; r -= 2) {
        g.strokeStyle = '#4a3a24'; g.lineWidth = 3; g.beginPath(); g.ellipse(16, 20, r + 1, (r + 1) * 0.6, 0, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = '#c0a068'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(16, 20, r + 1, (r + 1) * 0.6, 0, 0, Math.PI * 2); g.stroke();
      }
      return c;
    }
    case 'wall_net': {
      // かべに かけた あみと ガラスの うき（2 マス）
      const [c, g] = canvas(64, 48);
      g.fillStyle = '#5a4430'; g.fillRect(2, 4, 60, 3);
      g.strokeStyle = 'rgba(70,80,76,0.85)'; g.lineWidth = 1;
      g.beginPath();
      for (let x = 6; x <= 58; x += 5) { g.moveTo(x + 0.5, 6); g.quadraticCurveTo(x + 2, 26, x - 2 + 0.5, 40 - Math.abs(32 - x) / 4); }
      for (let y = 10; y <= 38; y += 5) { g.moveTo(4, y + 0.5); g.quadraticCurveTo(32, y + 6 - Math.abs(24 - y) / 6, 60, y + 0.5); }
      g.stroke();
      for (const [x, y, col] of [[16, 28, '#5aa8a0'], [36, 34, '#78b8c8'], [50, 24, '#4a90a8']] as [number, number, string][]) {
        g.fillStyle = '#1e2e30'; g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill();
        g.fillStyle = col; g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x - 3, y - 3, 2, 2);
      }
      return c;
    }
    case 'wall_oars': {
      const [c, g] = canvas(32, 52);
      for (const [x0, x1] of [[6, 26], [26, 6]]) {
        g.strokeStyle = '#2e2620'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, 4); g.lineTo(x1, 40); g.stroke();
        g.strokeStyle = '#a88a64'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, 4); g.lineTo(x1, 40); g.stroke();
        g.fillStyle = '#2e2620'; g.beginPath(); g.ellipse(x1, 44, 5, 8, x1 > x0 ? -0.5 : 0.5, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#8a7058'; g.beginPath(); g.ellipse(x1, 44, 4, 7, x1 > x0 ? -0.5 : 0.5, 0, Math.PI * 2); g.fill();
      }
      return c;
    }
    // ------------------------------------------------ あまのふち・イタダキむら
    case 'tree_fir': {
      const [c, g] = canvas(44, 80);
      shadow(g, 22, 76, 14, 0.3);
      limb(g, 22, 78, 22, 60, 5, 4, [[30, 22, 18], [84, 58, 40], [120, 88, 60]]);
      const tiers: [number, number, number, number][] = [];
      for (let i = 0; i < 6; i++) {
        const y = 66 - i * 10;
        const r = 18 - i * 2.6;
        tiers.push([22 - r * 0.45, y, r * 0.62, 6], [22 + r * 0.45, y, r * 0.62, 6], [22, y - 2, r * 0.7, 7]);
      }
      tiers.push([22, 8, 3, 6]);
      foliage(g, 44, 80, tiers, FIR_LEAF, FIR_OUT, 21);
      return c;
    }
    case 'tree_krumm': {
      const [c, g] = canvas(52, 44);
      shadow(g, 26, 40, 20, 0.3);
      limb(g, 20, 42, 24, 30, 5, 3, [[30, 22, 18], [84, 58, 40], [120, 88, 60]]);
      foliage(g, 52, 44, [[14, 30, 9, 7], [26, 26, 12, 9], [38, 28, 10, 7], [46, 32, 5, 4], [22, 34, 10, 6], [34, 35, 9, 5]], FIR_LEAF, FIR_OUT, 22);
      return c;
    }
    case 'cairn_grey': {
      const [c, g] = canvas(32, 52);
      shadow(g, 16, 48, 12, 0.3);
      const st: [number, number, number, number, number][] = [[16, 42, 11, 5, 0.92], [15, 34, 9, 4, 1.02], [17, 27, 8, 4, 0.9], [15, 20, 6, 3, 1.05], [16, 14, 4, 3, 0.95]];
      for (const [x, y, rx, ry, k] of st) {
        g.fillStyle = '#26282a'; g.beginPath(); g.ellipse(x, y, rx + 1, ry + 1, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = rgb([138, 134, 126], k); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = rgb([138, 134, 126], k * 1.22); g.beginPath(); g.ellipse(x - rx * 0.25, y - ry * 0.4, rx * 0.55, ry * 0.4, 0, 0, Math.PI * 2); g.fill();
      }
      // てっぺんの みどりの ぬの
      g.fillStyle = '#3a2618'; g.fillRect(16, 2, 1, 11);
      g.fillStyle = '#3a8a6a'; g.fillRect(17, 2, 6, 3);
      g.fillStyle = '#e8d070'; g.fillRect(17, 5, 6, 2);
      return c;
    }
    case 'streamer_pole': {
      // かざぬのの さお: さおの てっぺんから ななめに ひいた ひもに ちいさな 四角い ぬのを つらねる（5 いろが くりかえす）
      const [c, g] = canvas(64, 88);
      shadow(g, 10, 84, 8, 0.3);
      g.fillStyle = '#2e2018'; g.fillRect(7, 6, 5, 80);
      g.fillStyle = '#8a6a44'; g.fillRect(8, 6, 3, 80);
      g.fillStyle = '#c8a070'; g.fillRect(8, 6, 1, 80);
      // てっぺんの わ
      g.fillStyle = '#2e2018'; g.fillRect(5, 2, 9, 6);
      g.fillStyle = '#e8c470'; g.fillRect(6, 3, 7, 4);
      const cols = ['#e8e0cc', '#d8a038', '#3a8a6a', '#3a6ab0', '#b84a3a'];
      for (const [len, drop, off] of [[52, 46, 0], [44, 66, 2]] as [number, number, number][]) {
        g.strokeStyle = '#5a4a3a'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(11, 8); g.quadraticCurveTo(11 + len * 0.5, 8 + drop * 0.55, 11 + len, 8 + drop); g.stroke();
        for (let i = 1; i < 9; i++) {
          const t = i / 9;
          const x = 11 + len * t;
          const y = 8 + drop * (t * t * 0.45 + t * 0.55) - (1 - t) * t * drop * 0.1;
          const col = cols[(i + off) % cols.length];
          const wv = Math.round(Math.sin(i * 1.7) * 1);
          g.fillStyle = '#26201c'; g.fillRect(Math.round(x) - 3, Math.round(y), 7, 8 + wv);
          g.fillStyle = col; g.fillRect(Math.round(x) - 2, Math.round(y) + 1, 5, 6 + wv);
          g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(Math.round(x) - 2, Math.round(y) + 1, 5, 1);
        }
      }
      return c;
    }
    case 'outcrop': {
      const [c, g] = canvas(40, 40);
      shadow(g, 20, 36, 17, 0.3);
      const slab = (pts: [number, number][], k: number) => {
        g.fillStyle = '#26282a';
        g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
        g.save(); g.translate(1, 1); g.scale(0.94, 0.94);
        g.fillStyle = rgb([134, 130, 122], k);
        g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
        g.restore();
      };
      slab([[4, 36], [7, 16], [16, 8], [24, 12], [26, 36]], 0.96);
      slab([[20, 36], [22, 20], [30, 15], [37, 22], [37, 36]], 0.84);
      g.fillStyle = 'rgba(255,250,236,0.35)'; g.fillRect(9, 15, 8, 2); g.fillRect(24, 19, 6, 1);
      g.fillStyle = 'rgba(36,38,36,0.55)'; g.fillRect(14, 18, 1, 12); g.fillRect(30, 24, 1, 8);
      g.fillStyle = 'rgb(120,130,62)'; g.fillRect(6, 33, 5, 2); g.fillRect(28, 34, 6, 2);
      return c;
    }
    case 'scree': {
      // ガレ（2×1 マス。床に はりつく こいしの ちらばり）
      const [c, g] = canvas(64, 32);
      for (let i = 0; i < 26; i++) {
        const x = 4 + Math.floor(hash(i, 1, 71) * 56);
        const y = 6 + Math.floor(hash(i, 2, 71) * 22);
        const w = 2 + Math.floor(hash(i, 3, 71) * 4);
        const k = 0.8 + hash(i, 4, 71) * 0.4;
        g.fillStyle = 'rgba(40,40,38,0.6)'; g.fillRect(x - 1, y, w + 2, 3);
        g.fillStyle = rgb([150, 146, 136], k); g.fillRect(x, y, w, 2);
        g.fillStyle = rgb([150, 146, 136], k * 1.2); g.fillRect(x, y, w, 1);
      }
      return c;
    }
  }
  return null;
}
