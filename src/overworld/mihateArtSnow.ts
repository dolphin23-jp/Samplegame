/**
 * 本編（ミハテ）の 雪の 森（ネユキ・シラカバ）の 置き物の 仮の 絵（コードで 描く。props/<name>.png が できたら そちらに かわる）と、
 * 動く ひかり（オーロラの よるの ゆきだまり・つりあなの みずの ゆれ）。mihateArt.ts の mihateProp・drawPropFx から よばれる。
 *  birch しらかば / ice_gauge こおりの めもりぐい / ice_hole つりあな（ゆかに ぺたり）/ glow_drift ひかる ゆきだまり（ゆかに ぺたり）/
 *  sled そり / snow_lantern ゆきどうろう / ice_hut こおりつりの こや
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

/** 雪の 森の 置き物（知らない 名前は null） */
export function snowProp(name: string): HTMLCanvasElement | null {
  switch (name) {
    case 'birch': {
      // しらかば（白い みきに くろい ふし、はだかの えだに ゆき）
      const [c, g] = canvas(48, 88);
      g.fillStyle = 'rgba(40,60,90,0.25)';
      g.beginPath(); g.ellipse(24, 84, 14, 4, 0, 0, Math.PI * 2); g.fill();
      // えだ（うしろ）
      g.strokeStyle = '#5a4a44'; g.lineWidth = 1;
      const br: [number, number, number, number][] = [[22, 30, 6, 14], [26, 22, 42, 8], [24, 40, 4, 28], [26, 46, 44, 32], [23, 16, 10, 2], [25, 12, 36, 0]];
      for (const [x0, y0, x1, y1] of br) {
        g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, y0 - 6, x1, y1); g.stroke();
        // えだの ゆき
        g.fillStyle = '#f4f8ff';
        g.fillRect(Math.round((x0 + x1) / 2) - 2, Math.round(Math.min(y0, y1)) + 1, 4, 1);
      }
      // こまかい えだの かたまり（うすい むらさき）
      g.fillStyle = 'rgba(120,96,110,0.45)';
      for (let i = 0; i < 26; i++) {
        const x = 6 + hash(i, 5, 1) * 36;
        const y = 2 + hash(i, 5, 2) * 44;
        g.fillRect(Math.round(x), Math.round(y), 2, 1);
      }
      // みき
      g.fillStyle = '#c8ccd4'; g.fillRect(21, 8, 7, 78);
      g.fillStyle = '#f2f4f8'; g.fillRect(22, 8, 4, 78);
      g.fillStyle = '#9aa0ac'; g.fillRect(27, 8, 1, 78);
      // くろい ふし
      g.fillStyle = '#2a2628';
      for (let i = 0; i < 9; i++) {
        const y = 12 + Math.floor(hash(i, 7, 3) * 70);
        const w = 2 + Math.floor(hash(i, 7, 4) * 4);
        g.fillRect(21 + Math.floor(hash(i, 7, 5) * 3), y, w, 1);
      }
      // ねもとの ゆき
      g.fillStyle = '#eef4fc';
      g.beginPath(); g.ellipse(24, 85, 9, 3, 0, 0, Math.PI * 2); g.fill();
      return c;
    }
    case 'ice_gauge': {
      // こおりの めもりぐい（こおりに さした あかと しろの くい）
      const [c, g] = canvas(32, 48);
      g.fillStyle = 'rgba(40,70,110,0.3)'; g.beginPath(); g.ellipse(16, 44, 9, 3, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#3a2a20'; g.fillRect(13, 6, 6, 38);
      for (let i = 0; i < 6; i++) {
        g.fillStyle = i % 2 ? '#f4f0e8' : '#c8443a';
        g.fillRect(14, 8 + i * 6, 4, 6);
      }
      // めもりの きざみ
      g.fillStyle = '#2a1a14';
      for (let i = 0; i < 12; i++) g.fillRect(18, 9 + i * 3, i % 2 ? 1 : 2, 1);
      // てっぺんの ゆき
      g.fillStyle = '#ffffff'; g.fillRect(12, 4, 8, 3);
      // ねもとの こおりの ひび
      g.strokeStyle = 'rgba(240,250,255,0.9)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(16, 44); g.lineTo(8, 46); g.moveTo(16, 44); g.lineTo(25, 47); g.stroke();
      return c;
    }
    case 'ice_hole': {
      // つりあな（こおりに あいた まるい あな。ゆかに ぺたり）
      const [c, g] = canvas(32, 32);
      g.fillStyle = '#e8f4ff'; g.beginPath(); g.ellipse(16, 17, 14, 11, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#9cc4e0'; g.beginPath(); g.ellipse(16, 17, 12, 9, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1c3a5a'; g.beginPath(); g.ellipse(16, 18, 10, 7, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#28507a'; g.beginPath(); g.ellipse(14, 17, 6, 3, 0, 0, Math.PI * 2); g.fill();
      // ふちの こおりの かけら
      g.fillStyle = '#ffffff';
      for (const [x, y] of [[5, 12], [25, 13], [9, 26], [23, 25]]) g.fillRect(x, y, 3, 2);
      return c;
    }
    case 'glow_drift': {
      // ひかる ゆきだまり（オーロラの よる だけ。こおりの 上の とまる ところ。うごく ひかりは drawSnowFx）
      const [c, g] = canvas(32, 32);
      g.fillStyle = 'rgba(120,255,210,0.22)'; g.beginPath(); g.ellipse(16, 18, 15, 12, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(150,255,220,0.35)'; g.beginPath(); g.ellipse(16, 18, 10, 8, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e0fff4';
      for (let i = 0; i < 7; i++) g.fillRect(6 + Math.floor(hash(i, 9, 1) * 20), 9 + Math.floor(hash(i, 9, 2) * 16), 2, 2);
      return c;
    }
    case 'sled': {
      // そり
      const [c, g] = canvas(32, 24);
      g.fillStyle = 'rgba(40,60,90,0.3)'; g.fillRect(3, 20, 26, 3);
      g.fillStyle = '#6a3a22'; g.fillRect(4, 10, 24, 6);
      g.fillStyle = '#a0603a'; g.fillRect(5, 10, 22, 2);
      g.fillStyle = '#c8b090'; g.fillRect(6, 13, 20, 1);
      // すべり（まがった 金具）
      g.strokeStyle = '#5a5a64'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(3, 19); g.lineTo(26, 19); g.quadraticCurveTo(31, 19, 30, 12); g.stroke();
      g.fillStyle = '#4a2a18'; g.fillRect(8, 16, 2, 3); g.fillRect(22, 16, 2, 3);
      g.fillStyle = '#ffffff'; g.fillRect(6, 9, 6, 1); g.fillRect(17, 9, 5, 1);
      return c;
    }
    case 'snow_lantern': {
      // ゆきどうろう（ゆきを かためた とうろう。中に ひ）
      const [c, g] = canvas(32, 44);
      g.fillStyle = 'rgba(40,60,90,0.3)'; g.beginPath(); g.ellipse(16, 41, 11, 3, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#dfe8f4'; g.fillRect(7, 30, 18, 11);
      g.fillStyle = '#f4f8ff'; g.fillRect(8, 30, 16, 3);
      g.fillStyle = '#dfe8f4'; g.fillRect(9, 16, 14, 14);
      g.fillStyle = '#f8c860'; g.fillRect(13, 20, 6, 6);
      g.fillStyle = '#fff0b0'; g.fillRect(14, 21, 3, 3);
      g.fillStyle = '#f4f8ff';
      g.beginPath(); g.moveTo(5, 17); g.lineTo(16, 7); g.lineTo(27, 17); g.closePath(); g.fill();
      g.fillStyle = '#b8c8dc'; g.fillRect(6, 16, 20, 1);
      g.fillStyle = '#ffffff'; g.fillRect(14, 4, 4, 4);
      return c;
    }
    case 'ice_hut': {
      // こおりつりの こや（ちいさな ぬのの テント。2 マス）
      const [c, g] = canvas(64, 56);
      g.fillStyle = 'rgba(40,60,90,0.3)'; g.beginPath(); g.ellipse(32, 52, 28, 4, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#7a2e2a';
      g.beginPath(); g.moveTo(6, 52); g.lineTo(32, 10); g.lineTo(58, 52); g.closePath(); g.fill();
      g.fillStyle = '#a84438';
      g.beginPath(); g.moveTo(12, 52); g.lineTo(32, 16); g.lineTo(52, 52); g.closePath(); g.fill();
      g.fillStyle = '#e8d8b0';
      for (let i = 0; i < 4; i++) g.fillRect(16 + i * 9, 30 + (i % 2) * 6, 6, 2);
      g.fillStyle = '#2a1410';
      g.beginPath(); g.moveTo(26, 52); g.lineTo(32, 36); g.lineTo(38, 52); g.closePath(); g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(28, 10, 8, 3); g.fillRect(14, 40, 5, 2); g.fillRect(44, 42, 6, 2);
      g.fillStyle = '#4a3a30'; g.fillRect(31, 2, 2, 10);
      return c;
    }
  }
  return null;
}

/** ゆかに ぺたりと はる 置き物（人の 下に 描く。fieldRender.ts） */
export const SNOW_FLAT_PROPS: ReadonlySet<string> = new Set(['ice_hole', 'glow_drift']);

/** オーロラの よるの ゆきだまりの きらめき と つりあなの みずの ゆれ（立っている 物の あと） */
export function drawSnowFx(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number): void {
  const flags = s.game.save.flags;
  for (const o of s.map.def.objects ?? []) {
    if (o.kind !== 'decor' || (o.sprite !== 'glow_drift' && o.sprite !== 'ice_hole')) continue;
    const sx = o.x * TILE + ox;
    const sy = o.y * TILE + oy;
    if (sx < -TILE || sx > W || sy < -TILE || sy > H) continue;
    if (!present(o, flags)) continue;
    if (o.sprite === 'ice_hole') {
      // みずの わ（ゆっくり ひろがる）
      const t = ((frame + o.x * 13 + o.y * 7) % 90) / 90;
      ctx.strokeStyle = `rgba(200,230,255,${0.5 * (1 - t)})`;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(sx + 16, sy + 18, 2 + t * 7, 1 + t * 4, 0, 0, Math.PI * 2); ctx.stroke();
      continue;
    }
    // ゆきだまりの きらめき（ふわっと あがる ひかりの つぶ）
    for (let k = 0; k < 4; k++) {
      const life = (frame + k * 23 + o.x * 11 + o.y * 5) % 80;
      const px = sx + 6 + hash(k, o.x + o.y * 3, 21) * 20 + Math.sin((frame + k * 30) / 17) * 2;
      const py = sy + 22 - life * 0.3;
      ctx.fillStyle = `rgba(170,255,225,${Math.max(0, 0.9 - life / 90)})`;
      ctx.fillRect(Math.round(px), Math.round(py), 2, 2);
    }
  }
}
