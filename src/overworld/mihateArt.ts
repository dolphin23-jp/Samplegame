/**
 * 本編（ミハテ）の 置き物の 仮の 絵（コードで 描く。public/sprites/field/props/<name>.png が できたら そちらに かわる）と、
 * 動く 火（たき火の ほのお・火の粉）。art.ts の propImage → fallback.ts の fallbackProp から よばれる。
 *  big_rock ひとつ岩 / standing_stone たていし / shirube_stone しるべいし / campfire たき火 / wagon にばしゃ /
 *  gate_fence さくの とびら / bell_post やりなおしの かね / lone_tree ひとり木 / waterwheel すいしゃ / scarecrow かかし /
 *  haystack ほしくさ / stone_tablet いしぶみ
 */
import { H, W } from '../engine/screen';
import type { FieldScene } from './field';
import { present } from './map';
import { canyonProp, drawCanyonFx } from './mihateArtCanyon';
import { hash, TILE } from './tiles';

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return [c, g];
}

/** でこぼこの ある 岩の かたまり（cx, cy まんなか、rx, ry 半径）。上を 明るく、下を 暗く */
function rock(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, seed: number, base = [118, 112, 104]): void {
  const pts: [number, number][] = [];
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 0.82 + hash(i, seed, 3) * 0.22;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  const path = () => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  g.fillStyle = '#2a2420';
  path(); g.fill();
  const [r, gg, b] = base;
  const grad = g.createLinearGradient(0, cy - ry, 0, cy + ry);
  grad.addColorStop(0, `rgb(${r + 40},${gg + 40},${b + 36})`);
  grad.addColorStop(0.55, `rgb(${r},${gg},${b})`);
  grad.addColorStop(1, `rgb(${r - 40},${gg - 40},${b - 36})`);
  g.save();
  g.translate(0, -1);
  g.scale(1, 1);
  path();
  g.fillStyle = grad;
  g.fill();
  g.restore();
  // ひび と こけ
  g.strokeStyle = 'rgba(40,32,28,0.55)';
  g.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const x = cx + (hash(i, seed, 5) - 0.5) * rx * 1.2;
    const y = cy + (hash(i, seed, 7) - 0.5) * ry;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (hash(i, seed, 9) - 0.5) * 14, y + 6 + hash(i, seed, 11) * 8); g.stroke();
  }
  g.fillStyle = 'rgba(96,140,70,0.75)';
  for (let i = 0; i < 18; i++) {
    const x = cx + (hash(i, seed, 13) - 0.5) * rx * 1.4;
    const y = cy - ry * 0.55 + hash(i, seed, 15) * ry * 0.5;
    g.fillRect(Math.round(x), Math.round(y), 2 + Math.floor(hash(i, seed, 17) * 3), 1);
  }
}

/** 本編の 置き物の 仮の 絵（知らない 名前は null） */
export function mihateProp(name: string): HTMLCanvasElement | null {
  switch (name) {
    case 'big_rock': {
      const [c, g] = canvas(104, 112);
      g.fillStyle = 'rgba(10,20,8,0.3)';
      g.beginPath(); g.ellipse(52, 104, 50, 8, 0, 0, Math.PI * 2); g.fill();
      rock(g, 52, 62, 46, 44, 1, [128, 120, 110]);
      rock(g, 30, 86, 20, 16, 2, [112, 106, 98]);
      rock(g, 80, 90, 18, 13, 3, [108, 102, 96]);
      // てっぺんの 明るい 面
      g.fillStyle = 'rgba(255,250,236,0.18)';
      g.beginPath(); g.ellipse(46, 30, 22, 9, -0.2, 0, Math.PI * 2); g.fill();
      return c;
    }
    case 'standing_stone': {
      const [c, g] = canvas(32, 64);
      g.fillStyle = 'rgba(10,20,8,0.3)';
      g.fillRect(4, 58, 24, 4);
      g.fillStyle = '#2c2824';
      g.beginPath(); g.moveTo(8, 61); g.lineTo(6, 14); g.lineTo(12, 3); g.lineTo(22, 2); g.lineTo(27, 12); g.lineTo(25, 61); g.closePath(); g.fill();
      const grad = g.createLinearGradient(6, 0, 27, 0);
      grad.addColorStop(0, '#a8a29a'); grad.addColorStop(0.6, '#8a847c'); grad.addColorStop(1, '#605a54');
      g.fillStyle = grad;
      g.beginPath(); g.moveTo(9, 60); g.lineTo(7, 14); g.lineTo(13, 4); g.lineTo(21, 3); g.lineTo(26, 13); g.lineTo(24, 60); g.closePath(); g.fill();
      g.fillStyle = 'rgba(90,140,70,0.7)';
      for (let i = 0; i < 8; i++) g.fillRect(8 + Math.floor(hash(i, 2, 1) * 14), 44 + Math.floor(hash(i, 2, 2) * 14), 3, 1);
      g.fillStyle = 'rgba(40,34,30,0.5)';
      g.fillRect(14, 20, 1, 12); g.fillRect(18, 28, 1, 9);
      return c;
    }
    case 'shirube_stone': {
      const [c, g] = canvas(32, 56);
      g.fillStyle = 'rgba(10,20,8,0.3)';
      g.fillRect(3, 51, 26, 4);
      // 台
      g.fillStyle = '#4a4440'; g.fillRect(4, 44, 24, 9);
      g.fillStyle = '#8a8278'; g.fillRect(5, 45, 22, 6);
      // 柱
      g.fillStyle = '#3a3430'; g.fillRect(8, 8, 16, 38);
      g.fillStyle = '#c8c0b0'; g.fillRect(9, 9, 14, 36);
      g.fillStyle = '#a89e8e'; g.fillRect(19, 9, 4, 36);
      // とがった 頭
      g.fillStyle = '#3a3430';
      g.beginPath(); g.moveTo(7, 9); g.lineTo(16, 1); g.lineTo(25, 9); g.closePath(); g.fill();
      g.fillStyle = '#d8d0c0';
      g.beginPath(); g.moveTo(9, 9); g.lineTo(16, 3); g.lineTo(23, 9); g.closePath(); g.fill();
      // 測図院の しるし（コンパスの 星）
      g.fillStyle = '#3a6ab8';
      g.fillRect(15, 16, 2, 14); g.fillRect(10, 22, 12, 2);
      g.fillStyle = '#e8c048'; g.fillRect(15, 22, 2, 2);
      g.fillStyle = '#3a6ab8';
      g.fillRect(14, 15, 4, 1); g.fillRect(14, 30, 4, 1);
      return c;
    }
    case 'stone_tablet': {
      const [c, g] = canvas(32, 40);
      g.fillStyle = 'rgba(10,20,8,0.3)'; g.fillRect(4, 35, 24, 4);
      g.fillStyle = '#3a3430';
      g.beginPath(); g.moveTo(6, 37); g.lineTo(6, 10); g.quadraticCurveTo(16, 1, 26, 10); g.lineTo(26, 37); g.closePath(); g.fill();
      g.fillStyle = '#9a9488';
      g.beginPath(); g.moveTo(7, 36); g.lineTo(7, 11); g.quadraticCurveTo(16, 3, 25, 11); g.lineTo(25, 36); g.closePath(); g.fill();
      g.fillStyle = 'rgba(50,44,40,0.6)';
      for (let y = 14; y < 32; y += 4) g.fillRect(10, y, 4 + Math.floor(hash(y, 1, 1) * 8), 1);
      for (let y = 14; y < 32; y += 4) g.fillRect(18, y, 2 + Math.floor(hash(y, 2, 1) * 5), 1);
      return c;
    }
    case 'campfire': {
      const [c, g] = canvas(32, 30);
      // 石の 輪
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const x = 16 + Math.cos(a) * 12;
        const y = 21 + Math.sin(a) * 5;
        g.fillStyle = '#4a4440'; g.fillRect(Math.round(x) - 3, Math.round(y) - 2, 6, 5);
        g.fillStyle = '#8a8278'; g.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 3);
      }
      // まき
      g.fillStyle = '#5a3820';
      g.save(); g.translate(16, 20); g.rotate(0.45); g.fillRect(-10, -2, 20, 4); g.rotate(-0.9); g.fillRect(-10, -2, 20, 4); g.restore();
      g.fillStyle = '#8a5a30';
      g.save(); g.translate(16, 19); g.rotate(0.45); g.fillRect(-9, -1, 18, 2); g.rotate(-0.9); g.fillRect(-9, -1, 18, 2); g.restore();
      // おき火
      g.fillStyle = '#c84818'; g.fillRect(12, 18, 8, 3);
      g.fillStyle = '#f8a028'; g.fillRect(14, 18, 4, 2);
      return c;
    }
    case 'wagon': {
      const [c, g] = canvas(64, 56);
      g.fillStyle = 'rgba(10,20,8,0.3)'; g.fillRect(4, 50, 56, 4);
      // 荷台
      g.fillStyle = '#3a2414'; g.fillRect(4, 30, 56, 14);
      g.fillStyle = '#8a5a30'; g.fillRect(5, 31, 54, 11);
      g.fillStyle = '#6a4224'; for (let x = 10; x < 58; x += 9) g.fillRect(x, 31, 1, 11);
      // ほろ（白い 布の 屋根）
      g.fillStyle = '#4a4038';
      g.beginPath(); g.moveTo(6, 32); g.quadraticCurveTo(8, 4, 32, 3); g.quadraticCurveTo(56, 4, 58, 32); g.closePath(); g.fill();
      const grad = g.createLinearGradient(0, 4, 0, 32);
      grad.addColorStop(0, '#fbf6e8'); grad.addColorStop(1, '#d8ccb0');
      g.fillStyle = grad;
      g.beginPath(); g.moveTo(8, 31); g.quadraticCurveTo(10, 6, 32, 5); g.quadraticCurveTo(54, 6, 56, 31); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(120,96,70,0.6)'; g.lineWidth = 1;
      for (const x of [18, 32, 46]) { g.beginPath(); g.moveTo(x, 6); g.lineTo(x + (x - 32) * 0.15, 31); g.stroke(); }
      // あかい すじ（ワダチの しるし）
      g.fillStyle = '#c84838'; g.fillRect(9, 24, 46, 3);
      // 車輪
      for (const x of [16, 48]) {
        g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(x, 44, 9, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#a87848'; g.beginPath(); g.arc(x, 44, 7, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(x, 44, 5, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#a87848';
        for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.fillRect(Math.round(x + Math.cos(a) * 3) - 1, Math.round(44 + Math.sin(a) * 3) - 1, 2, 2); }
        g.fillStyle = '#e8c860'; g.fillRect(x - 1, 43, 2, 2);
      }
      return c;
    }
    case 'gate_fence': {
      const [c, g] = canvas(32, 40);
      g.fillStyle = 'rgba(10,20,8,0.3)'; g.fillRect(0, 35, 32, 4);
      g.fillStyle = '#3a2414';
      g.fillRect(0, 8, 5, 30); g.fillRect(27, 8, 5, 30);
      g.fillStyle = '#a87040';
      g.fillRect(1, 9, 3, 28); g.fillRect(28, 9, 3, 28);
      g.fillStyle = '#3a2414';
      g.fillRect(4, 14, 24, 6); g.fillRect(4, 26, 24, 6);
      g.fillStyle = '#c89058';
      g.fillRect(4, 15, 24, 4); g.fillRect(4, 27, 24, 4);
      g.fillStyle = '#3a2414';
      g.save(); g.translate(16, 23); g.rotate(-0.55); g.fillRect(-15, -2, 30, 4); g.restore();
      g.fillStyle = '#c89058';
      g.save(); g.translate(16, 23); g.rotate(-0.55); g.fillRect(-14, -1, 28, 2); g.restore();
      g.fillStyle = '#d8c070'; g.fillRect(24, 21, 3, 4);
      return c;
    }
    case 'bell_post': {
      const [c, g] = canvas(32, 64);
      g.fillStyle = 'rgba(10,20,8,0.3)'; g.fillRect(6, 59, 20, 4);
      g.fillStyle = '#3a2414'; g.fillRect(13, 10, 6, 52);
      g.fillStyle = '#a87040'; g.fillRect(14, 11, 4, 50);
      g.fillStyle = '#3a2414'; g.fillRect(4, 8, 24, 5);
      g.fillStyle = '#a87040'; g.fillRect(5, 9, 22, 3);
      // かね
      g.fillStyle = '#5a4018';
      g.beginPath(); g.moveTo(6, 30); g.quadraticCurveTo(7, 13, 12, 13); g.lineTo(20, 13); g.quadraticCurveTo(25, 13, 26, 30); g.closePath(); g.fill();
      g.fillStyle = '#d8a838';
      g.beginPath(); g.moveTo(8, 29); g.quadraticCurveTo(9, 15, 13, 15); g.lineTo(19, 15); g.quadraticCurveTo(23, 15, 24, 29); g.closePath(); g.fill();
      g.fillStyle = '#f8e080'; g.fillRect(11, 17, 2, 9);
      g.fillStyle = '#5a4018'; g.fillRect(15, 29, 3, 3);
      return c;
    }
    case 'lone_tree': {
      const [c, g] = canvas(128, 152);
      g.fillStyle = 'rgba(10,30,8,0.32)';
      g.beginPath(); g.ellipse(64, 144, 52, 9, 0, 0, Math.PI * 2); g.fill();
      // みき（かみなりの あと）
      g.fillStyle = '#2a1a10';
      g.beginPath(); g.moveTo(50, 146); g.lineTo(56, 70); g.lineTo(72, 70); g.lineTo(80, 146); g.closePath(); g.fill();
      g.fillStyle = '#6a4a30';
      g.beginPath(); g.moveTo(53, 144); g.lineTo(58, 72); g.lineTo(70, 72); g.lineTo(77, 144); g.closePath(); g.fill();
      g.fillStyle = '#4a3020'; g.fillRect(64, 84, 3, 50);
      g.fillStyle = '#e8e0c0';
      g.beginPath(); g.moveTo(60, 96); g.lineTo(66, 104); g.lineTo(62, 110); g.lineTo(68, 122); g.lineTo(64, 110); g.lineTo(68, 104); g.closePath(); g.fill();
      // 根
      g.fillStyle = '#4a3020';
      g.fillRect(40, 140, 14, 4); g.fillRect(76, 140, 14, 4);
      // 葉の かたまり
      const blobs: [number, number, number][] = [[64, 50, 40], [32, 62, 26], [96, 60, 28], [48, 30, 24], [82, 30, 26], [64, 18, 20], [22, 78, 16], [106, 78, 16]];
      for (const [x, y, r] of blobs) { g.fillStyle = '#1e4a1e'; g.beginPath(); g.arc(x, y + 3, r, 0, Math.PI * 2); g.fill(); }
      for (const [x, y, r] of blobs) {
        const grad = g.createRadialGradient(x - r * 0.3, y - r * 0.4, 2, x, y, r);
        grad.addColorStop(0, '#78b850'); grad.addColorStop(0.7, '#3f8434'); grad.addColorStop(1, '#2a6428');
        g.fillStyle = grad; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = 'rgba(180,230,120,0.5)';
      for (let i = 0; i < 40; i++) g.fillRect(14 + Math.floor(hash(i, 5, 1) * 100), 4 + Math.floor(hash(i, 5, 2) * 70), 2, 2);
      return c;
    }
    case 'waterwheel': {
      const [c, g] = canvas(64, 72);
      g.fillStyle = 'rgba(10,20,8,0.3)'; g.fillRect(2, 66, 60, 5);
      // こや
      g.fillStyle = '#3a2414'; g.fillRect(26, 22, 36, 46);
      g.fillStyle = '#b08050'; g.fillRect(27, 26, 34, 41);
      g.fillStyle = '#4a3020';
      g.beginPath(); g.moveTo(22, 28); g.lineTo(44, 6); g.lineTo(64, 28); g.closePath(); g.fill();
      g.fillStyle = '#8a5a3a';
      g.beginPath(); g.moveTo(25, 27); g.lineTo(44, 9); g.lineTo(61, 27); g.closePath(); g.fill();
      g.fillStyle = '#e8f0f8'; g.fillRect(45, 14, 2, 2);
      g.fillStyle = '#2a1a10'; g.fillRect(38, 46, 10, 21);
      // 水車
      g.fillStyle = '#3a2414'; g.beginPath(); g.arc(20, 46, 19, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#9a6a3a'; g.beginPath(); g.arc(20, 46, 16, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#3a2414'; g.beginPath(); g.arc(20, 46, 12, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#9a6a3a';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        g.save(); g.translate(20, 46); g.rotate(a); g.fillRect(-1, -17, 3, 34); g.restore();
      }
      g.fillStyle = '#5a3a20'; g.beginPath(); g.arc(20, 46, 3, 0, Math.PI * 2); g.fill();
      return c;
    }
    case 'scarecrow': {
      const [c, g] = canvas(32, 56);
      g.fillStyle = 'rgba(10,20,8,0.3)'; g.fillRect(10, 52, 12, 3);
      g.fillStyle = '#6a4a30'; g.fillRect(15, 16, 3, 38); g.fillRect(3, 24, 26, 3);
      g.fillStyle = '#c85848'; g.fillRect(9, 22, 14, 14);
      g.fillStyle = '#e8d8a0'; g.fillRect(2, 26, 6, 3); g.fillRect(24, 26, 6, 3);
      g.fillStyle = '#f4ecd8'; g.beginPath(); g.arc(16, 12, 7, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#d8b048';
      g.beginPath(); g.moveTo(4, 9); g.lineTo(16, 1); g.lineTo(28, 9); g.closePath(); g.fill();
      g.fillStyle = '#303030'; g.fillRect(13, 12, 2, 2); g.fillRect(18, 12, 2, 2);
      return c;
    }
    case 'haystack': {
      const [c, g] = canvas(32, 32);
      g.fillStyle = 'rgba(10,20,8,0.3)'; g.fillRect(3, 27, 26, 4);
      g.fillStyle = '#8a6a28';
      g.beginPath(); g.moveTo(3, 29); g.quadraticCurveTo(4, 6, 16, 4); g.quadraticCurveTo(28, 6, 29, 29); g.closePath(); g.fill();
      g.fillStyle = '#d8b858';
      g.beginPath(); g.moveTo(5, 28); g.quadraticCurveTo(6, 8, 16, 6); g.quadraticCurveTo(26, 8, 27, 28); g.closePath(); g.fill();
      g.fillStyle = '#f0d890';
      for (let i = 0; i < 14; i++) g.fillRect(7 + Math.floor(hash(i, 9, 1) * 18), 9 + Math.floor(hash(i, 9, 2) * 16), 1, 3);
      g.fillStyle = '#8a6a28'; g.fillRect(6, 18, 20, 1);
      return c;
    }
  }
  return canyonProp(name);
}

/** 動く 火（たき火の ほのお と 火の粉）と あかい 谷の 水。立っている 物の あと・霧の 前に 描く */
export function drawPropFx(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number): void {
  drawCanyonFx(s, ctx, ox, oy, frame);
  const flags = s.game.save.flags;
  for (const o of s.map.def.objects ?? []) {
    if (o.kind !== 'decor' || o.sprite !== 'campfire' || !present(o, flags)) continue;
    const cx = o.x * TILE + ox + 16;
    const by = o.y * TILE + oy + TILE - 12;
    if (cx < -40 || cx > W + 40 || by < -60 || by > H + 40) continue;
    // ほのお（3 枚の 舌）
    for (let k = 0; k < 3; k++) {
      const t = frame / 6 + k * 2.1;
      const hgt = 11 + Math.sin(t) * 3 + k * 2;
      const x = cx - 5 + k * 5 + Math.sin(t * 1.7) * 1;
      ctx.fillStyle = k === 1 ? '#f8b030' : '#e86020';
      ctx.beginPath(); ctx.moveTo(x - 4, by); ctx.quadraticCurveTo(x - 3, by - hgt * 0.6, x, by - hgt); ctx.quadraticCurveTo(x + 3, by - hgt * 0.6, x + 4, by); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#fff0a0';
    ctx.beginPath(); ctx.ellipse(cx, by - 3, 3, 4, 0, 0, Math.PI * 2); ctx.fill();
    // 火の粉
    for (let k = 0; k < 4; k++) {
      const life = (frame + k * 17 + o.x * 5) % 60;
      const px = cx + Math.sin((frame + k * 40) / 11) * 5 + (hash(k, o.x, 3) - 0.5) * 8;
      const py = by - 8 - life * 0.7;
      ctx.fillStyle = life < 40 ? '#ffd070' : '#c86030';
      ctx.fillRect(Math.round(px), Math.round(py), 1, 1);
    }
  }
}
