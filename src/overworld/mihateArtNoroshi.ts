/**
 * 本編（ミハテ）の ノロシ（霧の うみの のろし台の まち）の 置き物の 仮の 絵（コードで 描く。props/<name>.png が できたら そちらに かわる）と、
 * 動く ひかり（ひかりの みちの ゆらぎ）。mihateArt.ts の mihateProp・drawPropFx から よばれる。
 *  light_road ひかりの みち（霧の うみの 上に ぺたり。world/assets.ts の FLAT_DECOR。ゆうがた〜よる だけ 出る）/ net_rack あみの ほしだな /
 *  bollard ふねを つなぐ くい / fog_bell みなとの きりがね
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

/** ノロシの 置き物（知らない 名前は null） */
export function noroshiProp(name: string): HTMLCanvasElement | null {
  switch (name) {
    case 'light_road': {
      // ひかりの みち（のろしの 火が 霧の うみに ひく 金色の すじ。となりの マスと つながる）
      const [c, g] = canvas(32, 32);
      g.fillStyle = 'rgba(255,214,120,0.26)'; g.fillRect(0, 6, 32, 20);
      g.fillStyle = 'rgba(255,226,150,0.45)'; g.fillRect(0, 10, 32, 12);
      g.fillStyle = 'rgba(255,240,190,0.72)'; g.fillRect(0, 14, 32, 4);
      // なみの きらめき
      g.fillStyle = 'rgba(255,250,220,0.85)';
      for (let i = 0; i < 5; i++) g.fillRect(Math.floor(hash(i, 3, 1) * 28), 9 + Math.floor(hash(i, 3, 2) * 14), 3, 1);
      return c;
    }
    case 'net_rack': {
      // あみの ほしだな（2 本の はしらに かけた あみ）
      const [c, g] = canvas(32, 44);
      g.fillStyle = 'rgba(30,40,50,0.3)'; g.fillRect(3, 40, 26, 3);
      g.fillStyle = '#4a3020'; g.fillRect(4, 8, 3, 34); g.fillRect(25, 8, 3, 34);
      g.fillStyle = '#7a5434'; g.fillRect(5, 8, 1, 34); g.fillRect(26, 8, 1, 34);
      g.fillStyle = '#4a3020'; g.fillRect(3, 7, 26, 3);
      // あみ（こうしの め）
      g.strokeStyle = '#6a7a74'; g.lineWidth = 1;
      g.beginPath();
      for (let x = 8; x <= 24; x += 4) { g.moveTo(x + 0.5, 10); g.lineTo(x + 0.5 + (x % 8 ? 1 : -1), 34); }
      for (let y = 12; y <= 34; y += 4) { g.moveTo(7, y + 0.5); g.lineTo(25, y + 1.5); }
      g.stroke();
      // うき
      g.fillStyle = '#d8b040'; g.fillRect(10, 33, 3, 3); g.fillRect(19, 34, 3, 3);
      g.fillStyle = '#c84a3a'; g.fillRect(14, 32, 3, 3);
      return c;
    }
    case 'bollard': {
      // ふねを つなぐ くい（くろい てつに なわ）
      const [c, g] = canvas(32, 32);
      g.fillStyle = 'rgba(30,40,50,0.3)'; g.beginPath(); g.ellipse(16, 27, 9, 3, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2a2c30'; g.fillRect(11, 12, 10, 15);
      g.fillStyle = '#4a4e56'; g.fillRect(12, 12, 3, 15);
      g.fillStyle = '#2a2c30'; g.fillRect(9, 9, 14, 4);
      g.fillStyle = '#5a5e66'; g.fillRect(10, 9, 12, 1);
      // なわ
      g.fillStyle = '#b89a60'; g.fillRect(10, 18, 12, 2);
      g.fillStyle = '#8a7040'; g.fillRect(10, 19, 12, 1);
      return c;
    }
    case 'fog_bell': {
      // みなとの きりがね（木の わくに つるした おおきな かね）
      const [c, g] = canvas(32, 56);
      g.fillStyle = 'rgba(30,40,50,0.3)'; g.fillRect(4, 51, 24, 4);
      g.fillStyle = '#3a2818'; g.fillRect(4, 10, 4, 44); g.fillRect(24, 10, 4, 44);
      g.fillStyle = '#6a4a2c'; g.fillRect(5, 10, 2, 44); g.fillRect(25, 10, 2, 44);
      g.fillStyle = '#3a2818'; g.fillRect(2, 6, 28, 5);
      g.fillStyle = '#6a4a2c'; g.fillRect(3, 7, 26, 2);
      // かね（あおく さびた どう）
      g.fillStyle = '#2e5a52';
      g.beginPath(); g.moveTo(8, 34); g.quadraticCurveTo(9, 14, 14, 14); g.lineTo(18, 14); g.quadraticCurveTo(23, 14, 24, 34); g.closePath(); g.fill();
      g.fillStyle = '#4a8a7a';
      g.beginPath(); g.moveTo(10, 33); g.quadraticCurveTo(11, 16, 15, 16); g.lineTo(17, 16); g.quadraticCurveTo(21, 16, 22, 33); g.closePath(); g.fill();
      g.fillStyle = '#8ac8b4'; g.fillRect(13, 18, 2, 10);
      g.fillStyle = '#2e5a52'; g.fillRect(7, 33, 18, 3);
      g.fillStyle = '#3a2818'; g.fillRect(15, 11, 2, 4);
      // つな
      g.fillStyle = '#c8aa70'; g.fillRect(15, 36, 2, 10);
      return c;
    }
  }
  return null;
}

/** ひかりの みちの ゆらぎ（ゆっくり ながれる ひかりの つぶ） */
export function drawNoroshiFx(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number): void {
  const flags = s.game.save.flags;
  for (const o of s.map.def.objects ?? []) {
    if (o.kind !== 'decor' || o.sprite !== 'light_road') continue;
    const sx = o.x * TILE + ox;
    const sy = o.y * TILE + oy;
    if (sx < -TILE || sx > W || sy < -TILE || sy > H) continue;
    if (!present(o, flags)) continue;
    for (let k = 0; k < 3; k++) {
      const t = ((frame + k * 40 + o.x * 9) % 120) / 120;
      const px = sx + t * TILE;
      const py = sy + 11 + hash(k, o.x, 31) * 10 + Math.sin((frame + k * 25 + o.x * 5) / 14) * 1.5;
      ctx.fillStyle = `rgba(255,236,170,${0.75 * Math.sin(t * Math.PI)})`;
      ctx.fillRect(Math.round(px), Math.round(py), 2, 1);
    }
  }
}
