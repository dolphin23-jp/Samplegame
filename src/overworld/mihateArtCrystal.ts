/**
 * 本編（ミハテ）の 地底の 結晶の 町（ソコゾラ）の 置き物の 仮の 絵（コードで 描く。props/<name>.png が できたら そちらに かわる）。
 * mihateArt.ts の mihateProp から よばれる（canyonProp の あと）。
 *  crystal_lamp_off / crystal_lamp_on 結晶の灯 / crystal_mirror_a（／）・crystal_mirror_b（＼）かがみの 結晶 /
 *  light_spring ひかりの いずみ / crystal_door 結晶の とびら / big_crystal_dim・big_crystal 大結晶（2×2）/
 *  star_stone_off・star_stone_on 星の いし / fog_crystal 霧晶の かたまり / mural 地底湖の 壁画（2×1）/
 *  sand_pile すなの やま（2×2）/ crystal_cluster 結晶の むれ / reset_stone もどしいし
 */
import { hash } from './tiles';

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return [c, g];
}

type RGB = [number, number, number];
const rgb = (c: RGB, k = 0): string => `rgb(${Math.max(0, Math.min(255, c[0] + k))},${Math.max(0, Math.min(255, c[1] + k))},${Math.max(0, Math.min(255, c[2] + k))})`;

/** とがった 結晶 1 本（x: 根もとの まんなか、y: 根もと、w: はば、h: 高さ。左の 面を 明るく） */
function shard(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: RGB, lean = 0): void {
  const tipX = x + lean;
  g.fillStyle = '#141428';
  g.beginPath(); g.moveTo(x - w / 2 - 1, y + 1); g.lineTo(x - w / 2 - 1, y - h * 0.55); g.lineTo(tipX, y - h - 1); g.lineTo(x + w / 2 + 1, y - h * 0.55); g.lineTo(x + w / 2 + 1, y + 1); g.closePath(); g.fill();
  g.fillStyle = rgb(col);
  g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w / 2, y - h * 0.55); g.lineTo(tipX, y - h); g.lineTo(x + w / 2, y - h * 0.55); g.lineTo(x + w / 2, y); g.closePath(); g.fill();
  g.fillStyle = rgb(col, 50);
  g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w / 2, y - h * 0.55); g.lineTo(tipX, y - h); g.lineTo(x, y - h * 0.5); g.lineTo(x, y); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.7)';
  g.fillRect(Math.round(x - w / 2 + 1), Math.round(y - h * 0.5), 1, Math.max(2, Math.round(h * 0.3)));
}

/** 石の 台（x, y: 左上） */
function pedestal(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  g.fillStyle = 'rgba(6,6,20,0.35)'; g.fillRect(x - 1, y + h - 2, w + 2, 4);
  g.fillStyle = '#22223a'; g.fillRect(x, y, w, h);
  g.fillStyle = '#4a4a6a'; g.fillRect(x + 1, y + 1, w - 2, h - 3);
  g.fillStyle = '#6a6a8e'; g.fillRect(x + 1, y + 1, w - 2, 2);
}

/** やわらかい 光の 輪 */
function halo(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string): void {
  const grad = g.createRadialGradient(cx, cy, 0, cx, cy, r);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(cx - r, cy - r, r * 2, r * 2);
}

const TEAL: RGB = [96, 210, 214];
const LILAC: RGB = [176, 150, 236];
const DULL: RGB = [70, 76, 104];
const FOG: RGB = [196, 204, 214];

/** ソコゾラの 置き物（知らない 名前は null） */
export function crystalProp(name: string): HTMLCanvasElement | null {
  switch (name) {
    case 'crystal_lamp_off':
    case 'crystal_lamp_on': {
      const on = name === 'crystal_lamp_on';
      const [c, g] = canvas(32, 56);
      if (on) halo(g, 16, 18, 16, 'rgba(150,240,255,0.55)');
      pedestal(g, 9, 38, 14, 16);
      g.fillStyle = '#2a2a44'; g.fillRect(13, 30, 6, 9);
      g.fillStyle = '#5a5a7a'; g.fillRect(14, 30, 2, 9);
      // 結晶の 灯（3 本）
      const col: RGB = on ? TEAL : DULL;
      shard(g, 11, 32, 5, 11, col, -2);
      shard(g, 21, 32, 5, 12, col, 2);
      shard(g, 16, 32, 7, 20, on ? [150, 236, 240] : [84, 90, 118]);
      if (on) { g.fillStyle = '#ffffff'; g.fillRect(15, 15, 2, 2); }
      return c;
    }
    case 'crystal_mirror_a':
    case 'crystal_mirror_b': {
      // かがみの 結晶。a は ／、b は ＼（光の すじを 90 度 まげる）
      const [c, g] = canvas(32, 44);
      pedestal(g, 5, 32, 22, 10);
      const slash = name === 'crystal_mirror_a';
      const pts = slash ? [[6, 32], [11, 34], [27, 10], [22, 7]] : [[26, 32], [21, 34], [5, 10], [10, 7]];
      g.fillStyle = '#121226';
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
      const inner = slash ? [[8, 31], [11, 32], [25, 11], [22, 9]] : [[24, 31], [21, 32], [7, 11], [10, 9]];
      const grad = g.createLinearGradient(0, 8, 32, 34);
      grad.addColorStop(0, '#e8fbff'); grad.addColorStop(0.5, '#9adcf0'); grad.addColorStop(1, '#5a8ac8');
      g.fillStyle = grad;
      g.beginPath(); inner.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.9)';
      if (slash) { g.fillRect(19, 14, 2, 2); g.fillRect(16, 19, 1, 1); } else { g.fillRect(11, 14, 2, 2); g.fillRect(15, 19, 1, 1); }
      // 向きの しるし（台の 上の 矢じり）
      g.fillStyle = '#c8b070';
      g.fillRect(14, 36, 4, 2);
      return c;
    }
    case 'light_spring': {
      const [c, g] = canvas(32, 32);
      halo(g, 16, 18, 16, 'rgba(200,250,255,0.6)');
      g.fillStyle = '#20203a';
      g.beginPath(); g.ellipse(16, 22, 13, 7, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#8ee8f4';
      g.beginPath(); g.ellipse(16, 21, 11, 5, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e8ffff';
      g.beginPath(); g.ellipse(16, 20, 6, 2.5, 0, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(6 + Math.floor(hash(i, 1, 3) * 20), 6 + Math.floor(hash(i, 2, 3) * 10), 1, 2); }
      return c;
    }
    case 'crystal_door': {
      // 結晶で ふさがれた とおりみち（光が あたると とける）
      const [c, g] = canvas(32, 56);
      g.fillStyle = 'rgba(6,6,20,0.4)'; g.fillRect(1, 50, 30, 5);
      shard(g, 8, 54, 10, 34, [96, 110, 170], -1);
      shard(g, 24, 54, 10, 30, [110, 100, 176], 2);
      shard(g, 16, 54, 14, 50, [130, 150, 210]);
      g.strokeStyle = 'rgba(220,240,255,0.6)'; g.lineWidth = 1;
      g.beginPath(); g.arc(16, 30, 5, 0, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(220,240,255,0.8)'; g.fillRect(15, 29, 2, 2);
      return c;
    }
    case 'big_crystal_dim':
    case 'big_crystal': {
      // 町の まんなかの 大結晶（2×2 マス。天井の 結晶と つながる）
      const lit = name === 'big_crystal';
      const [c, g] = canvas(64, 112);
      if (lit) halo(g, 32, 50, 32, 'rgba(170,230,255,0.5)');
      g.fillStyle = 'rgba(6,6,20,0.4)'; g.beginPath(); g.ellipse(32, 106, 30, 6, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2a2a40'; g.beginPath(); g.ellipse(32, 102, 28, 8, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#44445e'; g.beginPath(); g.ellipse(32, 100, 26, 6, 0, 0, Math.PI * 2); g.fill();
      const a: RGB = lit ? [120, 200, 236] : [66, 72, 98];
      const b: RGB = lit ? [170, 150, 240] : [78, 72, 104];
      shard(g, 14, 102, 12, 40, b, -5);
      shard(g, 50, 102, 12, 46, a, 5);
      shard(g, 24, 102, 14, 70, a, -2);
      shard(g, 40, 102, 14, 62, b, 3);
      shard(g, 32, 102, 18, 96, lit ? [200, 240, 255] : [90, 98, 126]);
      if (lit) {
        g.fillStyle = '#ffffff';
        for (const [x, y] of [[30, 20], [26, 50], [44, 60], [18, 76]]) g.fillRect(x, y, 2, 2);
      } else {
        // くすんだ ひび
        g.strokeStyle = 'rgba(20,20,36,0.8)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(30, 30); g.lineTo(34, 44); g.lineTo(31, 58); g.stroke();
      }
      return c;
    }
    case 'star_stone_off':
    case 'star_stone_on': {
      const on = name === 'star_stone_on';
      const [c, g] = canvas(32, 32);
      if (on) halo(g, 16, 16, 16, 'rgba(255,236,150,0.6)');
      g.fillStyle = 'rgba(6,6,20,0.35)'; g.beginPath(); g.ellipse(16, 27, 12, 4, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#20203a'; g.beginPath(); g.ellipse(16, 20, 12, 9, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = on ? '#6a6488' : '#46466a'; g.beginPath(); g.ellipse(16, 19, 11, 8, 0, 0, Math.PI * 2); g.fill();
      // ほしの もよう
      g.fillStyle = on ? '#fff2a8' : '#8a8aac';
      g.fillRect(15, 13, 2, 9); g.fillRect(11, 17, 10, 2); g.fillRect(13, 15, 6, 6);
      if (on) { g.fillStyle = '#ffffff'; g.fillRect(15, 17, 2, 2); }
      return c;
    }
    case 'fog_crystal': {
      // 霧晶（きりしょう）。しろく けむる 結晶の かたまり
      const [c, g] = canvas(32, 36);
      halo(g, 16, 18, 15, 'rgba(230,236,244,0.35)');
      g.fillStyle = '#2e2a34';
      g.beginPath(); g.moveTo(3, 34); g.lineTo(6, 22); g.lineTo(16, 18); g.lineTo(27, 21); g.lineTo(29, 34); g.closePath(); g.fill();
      shard(g, 11, 31, 6, 14, FOG, -2);
      shard(g, 20, 31, 7, 18, [214, 220, 230], 1);
      shard(g, 25, 32, 4, 9, FOG, 2);
      g.fillStyle = 'rgba(240,244,250,0.45)';
      for (let i = 0; i < 5; i++) g.fillRect(4 + i * 5, 10 + Math.floor(hash(i, 5, 1) * 6), 4, 2);
      return c;
    }
    case 'crystal_cluster': {
      const [c, g] = canvas(32, 36);
      g.fillStyle = 'rgba(6,6,20,0.35)'; g.fillRect(4, 31, 24, 4);
      shard(g, 10, 33, 6, 14, LILAC, -3);
      shard(g, 22, 33, 6, 12, TEAL, 3);
      shard(g, 16, 33, 8, 24, [140, 220, 236]);
      return c;
    }
    case 'reset_stone': {
      // もどしいし（しらべると かがみの 向きが はじめに もどる）
      const [c, g] = canvas(32, 32);
      pedestal(g, 6, 14, 20, 16);
      g.strokeStyle = '#c8b070'; g.lineWidth = 2;
      g.beginPath(); g.arc(16, 21, 5, Math.PI * 0.2, Math.PI * 1.8); g.stroke();
      g.fillStyle = '#c8b070'; g.fillRect(19, 15, 3, 3);
      return c;
    }
    case 'mural': {
      // 地底湖の そこの 壁画（2×1 マス）: 上の 空と 下の 空、むかいあう 2 つの 主、あいだに 1 本の 道
      const [c, g] = canvas(64, 48);
      g.fillStyle = '#1a2230'; g.fillRect(0, 2, 64, 44);
      g.fillStyle = '#34445a'; g.fillRect(2, 4, 60, 40);
      g.fillStyle = '#4a6078'; g.fillRect(4, 6, 56, 17);
      g.fillStyle = '#2a3a52'; g.fillRect(4, 25, 56, 17);
      g.fillStyle = '#e8e0c0';
      for (const [x, y] of [[8, 9], [20, 12], [44, 9], [54, 14], [12, 36], [50, 38], [30, 38]]) g.fillRect(x, y, 1, 1);
      // 霧の 主（ひだり・うねる 線）と 刻みの 主（みぎ・かくばった 線）
      g.strokeStyle = '#c8d8e8'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(8, 20); g.quadraticCurveTo(14, 10, 20, 18); g.quadraticCurveTo(24, 24, 20, 30); g.stroke();
      g.strokeStyle = '#d8b878';
      g.beginPath(); g.moveTo(56, 20); g.lineTo(48, 14); g.lineTo(44, 22); g.lineTo(48, 30); g.stroke();
      // あいだの 1 本の 道
      g.fillStyle = '#f0e8c8'; g.fillRect(31, 8, 2, 32);
      return c;
    }
    case 'sand_pile': {
      // とおりみちを うめた すなの やま（2×2 マス）
      const [c, g] = canvas(64, 64);
      g.fillStyle = 'rgba(20,14,6,0.35)'; g.beginPath(); g.ellipse(32, 58, 31, 6, 0, 0, Math.PI * 2); g.fill();
      const grad = g.createLinearGradient(0, 8, 0, 60);
      grad.addColorStop(0, '#e0c890'); grad.addColorStop(1, '#a48450');
      g.fillStyle = '#6a5030';
      g.beginPath(); g.moveTo(1, 60); g.quadraticCurveTo(10, 20, 30, 8); g.quadraticCurveTo(52, 14, 63, 60); g.closePath(); g.fill();
      g.fillStyle = grad;
      g.beginPath(); g.moveTo(3, 58); g.quadraticCurveTo(12, 22, 30, 10); g.quadraticCurveTo(50, 16, 61, 58); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,244,210,0.6)';
      for (let i = 0; i < 18; i++) g.fillRect(8 + Math.floor(hash(i, 7, 1) * 48), 20 + Math.floor(hash(i, 7, 2) * 34), 2, 1);
      return c;
    }
  }
  return null;
}
