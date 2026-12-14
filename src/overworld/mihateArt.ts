/**
 * 本編（ミハテ）の 置き物の 仮の 絵（コードで 描く。public/sprites/field/props/<name>.png が できたら そちらに かわる）と、
 * 動く 火（たき火の ほのお・火の粉）。art.ts の propImage → fallback.ts の fallbackProp から よばれる。
 *  big_rock ひとつ岩 / standing_stone たていし / shirube_stone しるべいし / campfire たき火 / wagon にばしゃ /
 *  gate_fence さくの とびら / bell_post やりなおしの かね / lone_tree ひとり木 / waterwheel すいしゃ / scarecrow かかし /
 *  haystack ほしくさ / stone_tablet いしぶみ
 *  しつげん（アシナミ）: reeds・reeds2 あしの しげみ（reed_bed・reed_bed2 は せの ひくい めいろの かべ） / tide_pillar しおみばしら / water_gate すいもん / heron_nest さぎの す /
 *  pond_handle いけの ハンドル / greenhouse おんしつ / aobi よるの あおび / herb_mud どろの くすりぐさ /
 *  reed_flower あしの はな / glow_moss ひかりごけ / drying_rack くすりぐさの ほしだな
 *  あかい 谷（ベニガラ）は mihateArtCanyon.ts、雪の 森（ネユキ・シラカバ）は mihateArtSnow.ts、ノロシは mihateArtNoroshi.ts、
 *  きりの うみ（ミシラズ）は mihateArtFog.ts
 *  終章（トオミじま・天測の塔）は mihateArtToomi.ts、区域の 見た目（MapDef.look・scenery）は mihateArtLook.ts、
 *  石の 塔・地下の 書庫の 中は mihateArtInterior.ts、雲の 上の 道と みなとは mihateArtSkyway.ts
 */
import { H, W } from '../engine/screen';
import type { FieldScene } from './field';
import { present } from './map';
import { worldEnv } from '../game/weather';
import { canyonProp, drawCanyonFx } from './mihateArtCanyon';
import { desertProp, drawDesertFx } from './mihateArtDesert';
import { crystalProp } from './mihateArtCrystal';
import { highlandProp } from './mihateArtHighland';
import { toomiProp } from './mihateArtToomi';
import { lookProp } from './mihateArtLook';
import { postgameProp } from './mihateArtPostgame';
import { drawInteriorFx, interiorProp } from './mihateArtInterior';
import { drawSkywayFx, skywayProp } from './mihateArtSkyway';
import { drawNoroshiFx, noroshiProp } from './mihateArtNoroshi';
import { drawSnowFx, snowProp } from './mihateArtSnow';
import { drawFogSeaFx, fogSeaProp } from './mihateArtFog';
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

    case 'reeds':
    case 'reeds2':
    case 'reed_bed':
    case 'reed_bed2': {
      // あしの しげみ（1 マスで 通れない かべ。穂が ゆれて 見える ように 2 種類）。
      // reed_bed は せの ひくい しげみ（めいろの かべ。うしろの 通り道を かくさない）
      const seed = name.endsWith('2') ? 2 : 1;
      const low = name.startsWith('reed_bed');
      const hgt = low ? 44 : 60;
      const [c, g] = canvas(36, hgt);
      const by = hgt - 4;
      g.fillStyle = 'rgba(10,24,10,0.32)';
      g.beginPath(); g.ellipse(18, by - 1, 16, 5, 0, 0, Math.PI * 2); g.fill();
      if (low) {
        // 足もとの こい しげみ
        g.fillStyle = '#2f5222';
        g.fillRect(2, by - 14, 32, 14);
      }
      for (let i = 0; i < (low ? 26 : 22); i++) {
        const x = 3 + hash(i, seed, 1) * 30;
        const top = low ? 8 + hash(i, seed, 2) * 14 : 6 + hash(i, seed, 2) * 22;
        const lean = (hash(i, seed, 3) - 0.5) * 8;
        g.strokeStyle = i % 3 === 0 ? '#3c6a2a' : i % 3 === 1 ? '#5a8a36' : '#7a9a44';
        g.lineWidth = 2;
        g.beginPath(); g.moveTo(x, by); g.quadraticCurveTo(x + lean * 0.3, (by + top) / 2, x + lean, top); g.stroke();
        if (hash(i, seed, 4) > 0.55) {
          // 穂
          g.fillStyle = hash(i, seed, 5) > 0.5 ? '#a8885a' : '#c8a870';
          g.fillRect(Math.round(x + lean) - 1, Math.round(top) - 6, 3, 7);
        }
      }
      g.fillStyle = 'rgba(200,220,140,0.35)';
      for (let i = 0; i < 10; i++) g.fillRect(4 + Math.floor(hash(i, seed, 7) * 28), (low ? 12 : 20) + Math.floor(hash(i, seed, 8) * (low ? 24 : 30)), 1, 4);
      return c;
    }
    case 'tide_pillar': {
      // しおみばしら（潮の めもりの ついた 高い 柱）
      const [c, g] = canvas(32, 96);
      g.fillStyle = 'rgba(10,20,8,0.3)'; g.fillRect(4, 90, 24, 5);
      g.fillStyle = '#3a2a1a'; g.fillRect(9, 6, 14, 88);
      g.fillStyle = '#a07a52'; g.fillRect(10, 7, 12, 86);
      g.fillStyle = '#c89a68'; g.fillRect(10, 7, 4, 86);
      // めもり（白と 赤）
      for (let i = 0; i < 9; i++) {
        g.fillStyle = i % 2 ? '#d84838' : '#f0ece0';
        g.fillRect(10, 20 + i * 8, 12, 3);
        g.fillStyle = '#3a2a1a'; g.fillRect(22, 21 + i * 8, 3, 1);
      }
      // 水の あと（下の 方が こく ぬれている）
      g.fillStyle = 'rgba(40,70,60,0.35)'; g.fillRect(10, 62, 12, 31);
      // 頭の かざり
      g.fillStyle = '#3a2a1a'; g.fillRect(6, 2, 20, 6);
      g.fillStyle = '#5a8ab8'; g.fillRect(7, 3, 18, 4);
      g.fillStyle = '#e8c048'; g.fillRect(15, 0, 2, 3);
      return c;
    }
    case 'water_gate': {
      // すいもん（木の 枠と 板。上に まわす 車）
      const [c, g] = canvas(64, 72);
      g.fillStyle = 'rgba(10,20,8,0.3)'; g.fillRect(2, 66, 60, 5);
      g.fillStyle = '#2e2014';
      g.fillRect(4, 14, 8, 56); g.fillRect(52, 14, 8, 56); g.fillRect(2, 12, 60, 8);
      g.fillStyle = '#8a6440';
      g.fillRect(5, 15, 6, 54); g.fillRect(53, 15, 6, 54); g.fillRect(3, 13, 58, 6);
      // 板（すいもんの とびら）
      g.fillStyle = '#5a3e24'; g.fillRect(12, 22, 40, 44);
      for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#7a5634' : '#6e4c2c'; g.fillRect(13, 23 + i * 9, 38, 8); }
      g.fillStyle = 'rgba(40,70,60,0.45)'; g.fillRect(13, 50, 38, 16);
      // まわす 車
      g.strokeStyle = '#2e2014'; g.lineWidth = 3;
      g.beginPath(); g.arc(32, 8, 7, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = '#b08850'; g.lineWidth = 2;
      g.beginPath(); g.arc(32, 8, 7, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(25, 8); g.lineTo(39, 8); g.moveTo(32, 1); g.lineTo(32, 15); g.stroke();
      return c;
    }
    case 'heron_nest': {
      // しろい さぎの す（くいの 上の す と さぎ）
      const [c, g] = canvas(40, 76);
      g.fillStyle = 'rgba(10,20,8,0.3)'; g.fillRect(10, 70, 20, 4);
      g.fillStyle = '#3a2a1a'; g.fillRect(17, 36, 6, 38);
      g.fillStyle = '#7a5a3a'; g.fillRect(18, 37, 4, 36);
      // す
      g.fillStyle = '#5a4428';
      g.beginPath(); g.ellipse(20, 36, 17, 6, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#9a7a4a'; g.lineWidth = 1;
      for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(4 + i * 4, 34 + (i % 2)); g.lineTo(8 + i * 4, 39 - (i % 2)); g.stroke(); }
      // さぎ（白い からだ・ながい くび・きいろい くちばし）
      g.fillStyle = '#f4f4ee';
      g.beginPath(); g.ellipse(22, 28, 9, 6, -0.2, 0, Math.PI * 2); g.fill();
      g.fillRect(14, 10, 3, 18);
      g.beginPath(); g.ellipse(16, 9, 4, 3, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e8b030'; g.fillRect(4, 8, 9, 2);
      g.fillStyle = '#202020'; g.fillRect(15, 7, 1, 1);
      g.fillStyle = '#c8ccc8'; g.fillRect(24, 26, 8, 3);
      return c;
    }
    case 'pond_handle': {
      // いけの すいもんの ハンドル（くいの 上の 車）
      const [c, g] = canvas(32, 48);
      g.fillStyle = 'rgba(10,20,8,0.3)'; g.fillRect(8, 43, 16, 4);
      g.fillStyle = '#3a2a1a'; g.fillRect(13, 14, 6, 32);
      g.fillStyle = '#8a6440'; g.fillRect(14, 15, 4, 30);
      g.fillStyle = '#2e2014'; g.beginPath(); g.arc(16, 12, 11, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#c84838'; g.beginPath(); g.arc(16, 12, 9, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2e2014'; g.beginPath(); g.arc(16, 12, 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#c84838';
      g.fillRect(15, 3, 2, 18); g.fillRect(7, 11, 18, 2);
      g.fillStyle = '#e8c048'; g.fillRect(15, 11, 2, 2);
      return c;
    }
    case 'greenhouse': {
      // ヒシの おんしつ（4×3 マス。ガラスの 屋根と 木の 枠）
      const [c, g] = canvas(128, 112);
      g.fillStyle = 'rgba(10,20,8,0.3)'; g.fillRect(4, 104, 120, 6);
      g.fillStyle = '#4a3a24'; g.fillRect(6, 44, 116, 62);
      g.fillStyle = 'rgba(170,220,200,0.85)'; g.fillRect(9, 47, 110, 56);
      // 中の 草
      for (let i = 0; i < 24; i++) {
        g.fillStyle = i % 2 ? '#3c7a34' : '#5aa040';
        g.beginPath(); g.arc(14 + hash(i, 3, 1) * 100, 76 + hash(i, 3, 2) * 24, 5 + hash(i, 3, 3) * 5, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = 'rgba(220,250,240,0.35)'; g.fillRect(9, 47, 110, 18);
      // 屋根
      g.fillStyle = '#4a3a24';
      g.beginPath(); g.moveTo(0, 48); g.lineTo(64, 4); g.lineTo(128, 48); g.closePath(); g.fill();
      g.fillStyle = 'rgba(180,230,215,0.9)';
      g.beginPath(); g.moveTo(6, 45); g.lineTo(64, 9); g.lineTo(122, 45); g.closePath(); g.fill();
      g.strokeStyle = '#4a3a24'; g.lineWidth = 2;
      for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(64, 9); g.lineTo(6 + i * 19.3, 45); g.stroke(); }
      for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(9 + i * 18.5, 47); g.lineTo(9 + i * 18.5, 103); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(30, 30, 18, 2); g.fillRect(70, 22, 14, 2);
      // とびら
      g.fillStyle = '#4a3a24'; g.fillRect(52, 74, 24, 32);
      g.fillStyle = 'rgba(170,220,200,0.9)'; g.fillRect(55, 77, 18, 29);
      return c;
    }
    case 'aobi': {
      // よるの あおび（光は drawPropFx で うごかす。ここは 足もとの こけだけ）
      const [c, g] = canvas(32, 16);
      g.fillStyle = 'rgba(60,120,140,0.35)';
      g.beginPath(); g.ellipse(16, 10, 12, 4, 0, 0, Math.PI * 2); g.fill();
      return c;
    }
    case 'herb_mud':
    case 'reed_flower':
    case 'glow_moss': {
      const [c, g] = canvas(32, 32);
      g.fillStyle = 'rgba(10,20,8,0.3)'; g.beginPath(); g.ellipse(16, 28, 10, 3, 0, 0, Math.PI * 2); g.fill();
      if (name === 'herb_mud') {
        // どろの くすりぐさ（こい みどりの ぎざぎざの 葉と 白い 小花）
        for (let i = 0; i < 7; i++) {
          const a = -Math.PI / 2 + (i - 3) * 0.38;
          g.strokeStyle = i % 2 ? '#2a5a2a' : '#3e7a34'; g.lineWidth = 3;
          g.beginPath(); g.moveTo(16, 28); g.lineTo(16 + Math.cos(a) * 13, 28 + Math.sin(a) * 15); g.stroke();
        }
        g.fillStyle = '#f0f0e0'; g.fillRect(15, 10, 3, 3); g.fillRect(10, 13, 2, 2); g.fillRect(21, 12, 2, 2);
      } else if (name === 'reed_flower') {
        // あしの はな（ふさふさの 紫がかった 穂）
        g.strokeStyle = '#6a8a3a'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(14, 29); g.lineTo(13, 8); g.moveTo(19, 29); g.lineTo(20, 12); g.stroke();
        g.fillStyle = '#b090b8'; g.beginPath(); g.ellipse(13, 8, 4, 7, -0.2, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#c8a8c8'; g.beginPath(); g.ellipse(20, 11, 3, 6, 0.2, 0, Math.PI * 2); g.fill();
      } else {
        // ひかりごけ（夜に ひかる。drawPropFx で 光る）
        g.fillStyle = '#2a4a34'; g.beginPath(); g.ellipse(16, 25, 11, 5, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#5ac8a0';
        for (let i = 0; i < 14; i++) g.fillRect(7 + Math.floor(hash(i, 4, 1) * 18), 21 + Math.floor(hash(i, 4, 2) * 7), 2, 2);
      }
      return c;
    }
    case 'drying_rack': {
      // くすりぐさの ほしだな
      const [c, g] = canvas(64, 48);
      g.fillStyle = 'rgba(10,20,8,0.3)'; g.fillRect(2, 43, 60, 4);
      g.fillStyle = '#4a3420'; g.fillRect(4, 8, 4, 38); g.fillRect(56, 8, 4, 38); g.fillRect(2, 8, 60, 3); g.fillRect(2, 24, 60, 2);
      for (let i = 0; i < 9; i++) {
        g.fillStyle = i % 3 === 0 ? '#5a8a3a' : i % 3 === 1 ? '#8a9a4a' : '#a07a48';
        g.fillRect(10 + i * 5, 11, 3, 10 + Math.floor(hash(i, 6, 1) * 4));
        g.fillStyle = i % 2 ? '#6a9a44' : '#b09060';
        g.fillRect(11 + i * 5, 26, 3, 9 + Math.floor(hash(i, 6, 2) * 4));
      }
      return c;
    }
  }
  return canyonProp(name) ?? desertProp(name) ?? snowProp(name) ?? crystalProp(name) ?? noroshiProp(name) ?? highlandProp(name) ?? fogSeaProp(name) ?? toomiProp(name) ?? postgameProp(name) ?? lookProp(name) ?? interiorProp(name) ?? skywayProp(name);
}

/** 動く 火（たき火の ほのお と 火の粉）と あかい 谷の 水。立っている 物の あと・霧の 前に 描く */
export function drawPropFx(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number): void {
  drawCanyonFx(s, ctx, ox, oy, frame);
  drawDesertFx(s, ctx, ox, oy, frame);
  drawSnowFx(s, ctx, ox, oy, frame);
  drawNoroshiFx(s, ctx, ox, oy, frame);
  drawFogSeaFx(s, ctx, ox, oy, frame);
  drawInteriorFx(s, ctx, ox, oy, frame);
  drawSkywayFx(s, ctx, ox, oy, frame);
  const flags = s.game.save.flags;
  const dark = worldEnv().time === 'night' || worldEnv().time === 'evening';
  for (const o of s.map.def.objects ?? []) {
    if (o.kind === 'decor' && dark && (o.sprite === 'aobi' || o.sprite === 'glow_moss') && present(o, flags)) {
      glow(ctx, o.x * TILE + ox + 16, o.y * TILE + oy + 20, frame, o.x * 7 + o.y, o.sprite === 'aobi' ? 6 : 2);
      continue;
    }
    if (o.kind !== 'decor' || o.sprite !== 'campfire' || !present(o, flags) || s.map.def.look?.props?.campfire) continue;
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

/** よるの あおび・ひかりごけ（あおく ふわふわ ただよう ひかり） */
function glow(ctx: CanvasRenderingContext2D, cx: number, cy: number, frame: number, seed: number, n: number): void {
  if (cx < -60 || cx > W + 60 || cy < -80 || cy > H + 40) return;
  for (let k = 0; k < n; k++) {
    const t = frame / 50 + k * 1.7 + seed;
    const px = cx + Math.sin(t * 0.9 + k) * (6 + k * 3);
    const py = cy - 4 - k * 5 + Math.sin(t * 1.3) * 4;
    const a = 0.45 + Math.sin(t * 2.1) * 0.25;
    const g = ctx.createRadialGradient(px, py, 0, px, py, 9);
    g.addColorStop(0, `rgba(170,240,255,${a})`);
    g.addColorStop(1, 'rgba(60,160,220,0)');
    ctx.fillStyle = g;
    ctx.fillRect(px - 9, py - 9, 18, 18);
    ctx.fillStyle = `rgba(230,255,255,${Math.min(1, a + 0.3)})`;
    ctx.fillRect(Math.round(px), Math.round(py), 2, 2);
  }
}
