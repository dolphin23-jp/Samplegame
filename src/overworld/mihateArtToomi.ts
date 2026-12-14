/**
 * 本編（ミハテ）の 終章（トオミじま・ヨハク団の 本拠・天測の塔）の 置き物の 絵（コードで 描く。props/<name>.png が できたら そちらに かわる）。
 * mihateArt.ts の mihateProp から よばれる。
 *  トオミじま・本拠: yohaku_banner しろい まるの はた / old_telescope 旧測図隊の とおめがね / survey_tent 院の 野営の テント
 *  天測の塔:
 *   signal_lantern_off・signal_lantern_on 東の のろしの あかり（コチの へや）/ iron_shutter 鉄の しゃったー（2 マス）
 *   sun_basket ほしかごの 日ぼしの たべもの（ヒザカリの へや）/ big_pot ヒザカリの おおなべ（2 マス）
 *   memorial_bell_y・memorial_bell_o・memorial_bell_p 碑の かね（きいろ・だいだい・むらさきの 帯。イリヒの へや）
 *   glass_light_y・glass_light_o・glass_light_p ステンドグラスを とおった 色の 光（床に はりつく）
 *   star_chart 星図の 床の 円（床に はりつく。3×3）
 *   astrolabe 天測儀（3 マス）/ yohaku_shirube よはくの しるべ / cloud_road 雲の通い路（床に はりつく）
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

function shadow(g: CanvasRenderingContext2D, cx: number, y: number, rx: number): void {
  g.fillStyle = 'rgba(20,20,30,0.3)';
  g.beginPath(); g.ellipse(cx, y, rx, 3, 0, 0, Math.PI * 2); g.fill();
}

const BELL: Record<string, string> = { memorial_bell_y: '#e8c840', memorial_bell_o: '#e88838', memorial_bell_p: '#9a5ac8' };
const GLASS: Record<string, [number, number, number]> = { glass_light_y: [255, 220, 90], glass_light_o: [255, 150, 70], glass_light_p: [170, 100, 230] };

/** 終章の 置き物（知らない 名前は null） */
export function toomiProp(name: string): HTMLCanvasElement | null {
  switch (name) {
    case 'yohaku_banner': {
      const [c, g] = canvas(32, 72);
      shadow(g, 16, 69, 8);
      g.fillStyle = '#3a2618'; g.fillRect(6, 6, 4, 64);
      g.fillStyle = '#8a6a44'; g.fillRect(7, 6, 2, 64);
      g.fillStyle = '#2a2a2e'; g.fillRect(9, 8, 22, 28);
      g.fillStyle = '#eeece6'; g.fillRect(10, 9, 20, 26);
      g.strokeStyle = '#8a8a90'; g.lineWidth = 3;
      g.beginPath(); g.arc(20, 22, 6, 0, Math.PI * 2); g.stroke();
      return c;
    }
    case 'old_telescope': {
      const [c, g] = canvas(48, 56);
      shadow(g, 24, 53, 14);
      // 三脚
      g.strokeStyle = '#3a2618'; g.lineWidth = 3;
      for (const x of [10, 24, 38]) { g.beginPath(); g.moveTo(24, 26); g.lineTo(x, 52); g.stroke(); }
      // つつ（さびた 真鍮）
      g.save(); g.translate(24, 24); g.rotate(-0.5);
      g.fillStyle = '#2a2018'; g.fillRect(-20, -6, 40, 12);
      g.fillStyle = '#a07838'; g.fillRect(-19, -5, 38, 10);
      g.fillStyle = '#d0a860'; g.fillRect(-19, -5, 38, 2);
      g.fillStyle = '#5a8a7a'; g.fillRect(-6, -5, 6, 10);
      g.fillStyle = '#20283a'; g.fillRect(17, -4, 3, 8);
      g.restore();
      return c;
    }
    case 'survey_tent': {
      const [c, g] = canvas(64, 52);
      shadow(g, 32, 49, 28);
      g.fillStyle = '#2a2a24';
      g.beginPath(); g.moveTo(4, 48); g.lineTo(32, 6); g.lineTo(60, 48); g.closePath(); g.fill();
      g.fillStyle = '#c8b888';
      g.beginPath(); g.moveTo(7, 46); g.lineTo(32, 9); g.lineTo(57, 46); g.closePath(); g.fill();
      g.fillStyle = '#a89868';
      g.beginPath(); g.moveTo(32, 9); g.lineTo(57, 46); g.lineTo(32, 46); g.closePath(); g.fill();
      g.fillStyle = '#3a3428';
      g.beginPath(); g.moveTo(26, 46); g.lineTo(32, 28); g.lineTo(38, 46); g.closePath(); g.fill();
      // 院の しるし
      g.strokeStyle = '#2a4a3a'; g.lineWidth = 2;
      g.beginPath(); g.arc(22, 32, 4, 0, Math.PI * 2); g.stroke();
      return c;
    }
    case 'signal_lantern_off':
    case 'signal_lantern_on': {
      const on = name.endsWith('_on');
      const [c, g] = canvas(32, 60);
      shadow(g, 16, 57, 9);
      g.fillStyle = '#2a2a30'; g.fillRect(13, 20, 6, 38);
      g.fillStyle = '#6a6a78'; g.fillRect(14, 20, 2, 38);
      // あかりの はこ
      g.fillStyle = '#2a2a30'; g.fillRect(6, 4, 20, 20);
      g.fillStyle = on ? '#fff0a0' : '#4a5060'; g.fillRect(8, 6, 16, 16);
      if (on) {
        g.fillStyle = '#ffd040'; g.fillRect(12, 10, 8, 8);
        g.fillStyle = 'rgba(255,240,160,0.35)'; g.beginPath(); g.arc(16, 14, 15, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = '#c8a050'; g.fillRect(5, 2, 22, 3); g.fillRect(5, 23, 22, 2);
      return c;
    }
    case 'iron_shutter': {
      // 鉄の しゃったー（2 マス。上の かべに すこし かかる）。たての 格子と 真鍮の 帯・まんなかに 院の しるし
      const [c, g] = canvas(64, 60);
      g.fillStyle = '#1a1a20'; g.fillRect(0, 0, 64, 60);
      g.fillStyle = '#34363e'; g.fillRect(2, 2, 60, 56);
      for (let x = 4; x < 62; x += 6) {
        g.fillStyle = '#5a5e68'; g.fillRect(x, 4, 3, 52);
        g.fillStyle = '#7a7e88'; g.fillRect(x, 4, 1, 52);
      }
      g.fillStyle = '#b08838'; g.fillRect(0, 0, 64, 4); g.fillRect(0, 26, 64, 4); g.fillRect(0, 56, 64, 4);
      g.fillStyle = '#e0c070'; g.fillRect(0, 0, 64, 1); g.fillRect(0, 26, 64, 1);
      g.fillStyle = '#1a1a20'; g.beginPath(); g.arc(32, 28, 9, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#d8b060'; g.lineWidth = 2; g.beginPath(); g.arc(32, 28, 7, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#d8b060'; g.fillRect(31, 27, 2, 2);
      return c;
    }
    case 'sun_basket': {
      const [c, g] = canvas(32, 28);
      shadow(g, 16, 25, 13);
      g.fillStyle = '#5a3a1c';
      g.beginPath(); g.ellipse(16, 18, 14, 7, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#b8884a';
      g.beginPath(); g.ellipse(16, 17, 12, 5, 0, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 7; i++) {
        g.fillStyle = ['#c84a2a', '#e8a038', '#8a5a2a'][i % 3];
        g.fillRect(7 + i * 3, 14 + (i % 2), 3, 3);
      }
      return c;
    }
    case 'big_pot': {
      const [c, g] = canvas(64, 64);
      shadow(g, 32, 61, 26);
      // かまど
      g.fillStyle = '#4a3a34'; g.fillRect(8, 40, 48, 22);
      g.fillStyle = '#6a5a50'; g.fillRect(10, 42, 44, 4);
      g.fillStyle = '#ff9030'; g.fillRect(20, 52, 24, 8);
      g.fillStyle = '#ffd060'; g.fillRect(26, 54, 12, 5);
      // なべ
      g.fillStyle = '#1e1e22';
      g.beginPath(); g.ellipse(32, 30, 26, 16, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#3a3a44';
      g.beginPath(); g.ellipse(32, 28, 24, 13, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#c86a2a';
      g.beginPath(); g.ellipse(32, 22, 20, 6, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.5)';
      for (let i = 0; i < 3; i++) g.fillRect(22 + i * 9, 4 + (i % 2) * 4, 3, 10);
      return c;
    }
    case 'memorial_bell_y':
    case 'memorial_bell_o':
    case 'memorial_bell_p': {
      const band = BELL[name];
      const [c, g] = canvas(40, 64);
      shadow(g, 20, 61, 14);
      // 台と はり
      g.fillStyle = '#2a2024'; g.fillRect(4, 8, 4, 54); g.fillRect(32, 8, 4, 54); g.fillRect(2, 6, 36, 5);
      g.fillStyle = '#6a4a3a'; g.fillRect(5, 8, 2, 54); g.fillRect(33, 8, 2, 54); g.fillRect(3, 7, 34, 2);
      // かね
      g.fillStyle = '#2a2024';
      g.beginPath(); g.moveTo(11, 44); g.quadraticCurveTo(12, 14, 20, 13); g.quadraticCurveTo(28, 14, 29, 44); g.closePath(); g.fill();
      g.fillStyle = '#9a9488';
      g.beginPath(); g.moveTo(13, 42); g.quadraticCurveTo(14, 16, 20, 15); g.quadraticCurveTo(26, 16, 27, 42); g.closePath(); g.fill();
      g.fillStyle = band; g.fillRect(13, 32, 14, 5);
      g.fillStyle = '#c8c0b0'; g.fillRect(15, 18, 2, 20);
      return c;
    }
    case 'glass_light_y':
    case 'glass_light_o':
    case 'glass_light_p': {
      const [r, gg, b] = GLASS[name];
      const [c, g] = canvas(32, 32);
      g.fillStyle = `rgba(${r},${gg},${b},0.32)`;
      g.beginPath(); g.moveTo(16, 1); g.lineTo(31, 16); g.lineTo(16, 31); g.lineTo(1, 16); g.closePath(); g.fill();
      g.fillStyle = `rgba(${r},${gg},${b},0.45)`;
      g.beginPath(); g.moveTo(16, 7); g.lineTo(25, 16); g.lineTo(16, 25); g.lineTo(7, 16); g.closePath(); g.fill();
      return c;
    }
    case 'star_chart': {
      const [c, g] = canvas(96, 96);
      g.strokeStyle = 'rgba(200,210,255,0.55)'; g.lineWidth = 2;
      g.beginPath(); g.arc(48, 48, 44, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 1;
      g.beginPath(); g.arc(48, 48, 30, 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        g.beginPath(); g.moveTo(48 + Math.cos(a) * 30, 48 + Math.sin(a) * 30); g.lineTo(48 + Math.cos(a) * 44, 48 + Math.sin(a) * 44); g.stroke();
      }
      g.fillStyle = 'rgba(255,250,220,0.8)';
      for (let i = 0; i < 16; i++) g.fillRect(8 + Math.floor(hash(i, 3, 1) * 80), 8 + Math.floor(hash(i, 3, 2) * 80), 2, 2);
      return c;
    }
    case 'astrolabe': {
      const [c, g] = canvas(96, 120);
      shadow(g, 48, 116, 40);
      // 台
      g.fillStyle = '#2a2420'; g.fillRect(16, 92, 64, 26);
      g.fillStyle = '#8a8070'; g.fillRect(18, 94, 60, 22);
      g.fillStyle = '#b0a690'; g.fillRect(18, 94, 60, 3);
      g.fillStyle = '#c8a050'; g.fillRect(16, 90, 64, 4);
      // 輪（3 つ）
      const ring = (rx: number, ry: number, rot: number, col: string) => {
        g.strokeStyle = '#2a2018'; g.lineWidth = 6;
        g.beginPath(); g.ellipse(48, 50, rx, ry, rot, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = col; g.lineWidth = 3;
        g.beginPath(); g.ellipse(48, 50, rx, ry, rot, 0, Math.PI * 2); g.stroke();
      };
      ring(40, 40, 0, '#d0a850');
      ring(40, 14, 0.4, '#e8c870');
      ring(14, 40, -0.3, '#b08838');
      g.fillStyle = '#2a2018'; g.fillRect(46, 50, 4, 42);
      g.fillStyle = '#fff4c0'; g.beginPath(); g.arc(48, 50, 6, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#2a2018'; g.lineWidth = 1; g.stroke();
      return c;
    }
    case 'yohaku_shirube': {
      const [c, g] = canvas(32, 56);
      shadow(g, 16, 53, 11);
      g.fillStyle = '#2a2a30';
      g.beginPath(); g.moveTo(8, 52); g.lineTo(10, 10); g.lineTo(16, 4); g.lineTo(22, 10); g.lineTo(24, 52); g.closePath(); g.fill();
      g.fillStyle = '#e8ecf0';
      g.beginPath(); g.moveTo(10, 50); g.lineTo(12, 11); g.lineTo(16, 7); g.lineTo(20, 11); g.lineTo(22, 50); g.closePath(); g.fill();
      // なかが からっぽの まる と、まんなかに 点（霧と 刻みの つりあい）
      g.strokeStyle = '#7a8aa8'; g.lineWidth = 2;
      g.beginPath(); g.arc(16, 26, 5, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#c8a050'; g.fillRect(15, 25, 2, 2);
      return c;
    }
    case 'cloud_road': {
      // 雲の通い路（3×6 マス。上ほど うすく）
      const [c, g] = canvas(96, 192);
      for (let y = 0; y < 192; y += 4) {
        const a = 0.15 + (y / 192) * 0.55;
        const wob = Math.round(Math.sin(y / 14) * 6);
        const half = 18 + Math.round((y / 192) * 14);
        g.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
        g.fillRect(48 - half + wob, y, half * 2, 4);
        g.fillStyle = `rgba(200,220,255,${(a * 0.6).toFixed(2)})`;
        g.fillRect(48 - half + wob, y + 3, half * 2, 1);
      }
      return c;
    }
  }
  return null;
}
