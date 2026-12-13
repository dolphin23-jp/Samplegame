/**
 * 本編（ミハテ）の きりの うみ（ミシラズの うみ・ミツケじま・ときの しま）の 置き物の 仮の 絵（コードで 描く。
 * props/<name>.png が できたら そちらに かわる）と、動く もの（ブイの あかり・ときの もんの わ・きりの まく・
 * まぼろしの しまの ゆらぎ・かがみの きらめき・うみの うえを ながれる もや）。mihateArt.ts の mihateProp・drawPropFx から よばれる。
 *  toki_mon ときの もん / kiri_wall きりの まく（とじた もん・きりの かべ）/ phantom_isle まぼろしの しま /
 *  isle_mist しまを かくす きり / song_stone うたの いし / mirror_wall かがみの かべ / ink_drip ヨハクだんの すみ /
 *  lamp_buoy あかりの ブイ / net_rack あみの ほしば / wreck しずんだ ふね / tale_board おはなしの いた
 */
import { H, W } from '../engine/screen';
import { worldEnv } from '../game/weather';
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

function shadow(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, a = 0.28): void {
  g.fillStyle = `rgba(20,34,40,${a})`;
  g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
}

/** もやの かたまり（白い まるを かさねる） */
function puff(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, seed: number, n = 9, a = 0.55): void {
  for (let i = 0; i < n; i++) {
    const x = cx + (hash(i, seed, 1) - 0.5) * rx * 1.6;
    const y = cy + (hash(i, seed, 2) - 0.5) * ry * 1.4;
    const r = Math.max(rx, ry) * (0.35 + hash(i, seed, 3) * 0.3);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(240,246,248,${a})`);
    gr.addColorStop(1, 'rgba(220,232,238,0)');
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

/** くろい いわの かたまり（しまの ねもと） */
function blackRock(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, seed: number): void {
  g.fillStyle = '#1e2428';
  g.beginPath();
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI + (i / 12) * Math.PI;
    const k = 0.8 + hash(i, seed, 5) * 0.25;
    const x = cx + Math.cos(a) * rx * k;
    const y = cy + Math.sin(a) * ry * k;
    if (i) g.lineTo(x, y); else g.moveTo(x, y);
  }
  g.closePath(); g.fill();
  g.fillStyle = '#3c4850';
  g.beginPath(); g.ellipse(cx - rx * 0.2, cy - ry * 0.45, rx * 0.5, ry * 0.25, -0.2, 0, Math.PI * 2); g.fill();
}

/** 本編の きりの うみの 置き物（知らない 名前は null） */
export function fogSeaProp(name: string): HTMLCanvasElement | null {
  switch (name) {
    case 'toki_mon': {
      // ときの もん: こけむした 2 本の いしの はしらと、上に ひ と つきの わ
      const [c, g] = canvas(96, 104);
      shadow(g, 48, 100, 44, 4);
      for (const px of [10, 70]) {
        g.fillStyle = '#28302e'; g.fillRect(px, 30, 16, 72);
        g.fillStyle = '#7c8a84'; g.fillRect(px + 1, 31, 14, 70);
        g.fillStyle = '#5c6a64'; g.fillRect(px + 10, 31, 5, 70);
        g.fillStyle = 'rgba(90,140,96,0.8)';
        for (let i = 0; i < 9; i++) g.fillRect(px + 1 + Math.floor(hash(i, px, 1) * 12), 60 + Math.floor(hash(i, px, 2) * 38), 3, 1);
        g.fillStyle = '#3a4442';
        for (let y = 44; y < 96; y += 13) g.fillRect(px + 1, y, 14, 1);
      }
      // はり（うえの よこ いし）
      g.fillStyle = '#28302e'; g.fillRect(2, 24, 92, 12);
      g.fillStyle = '#8c9a94'; g.fillRect(3, 25, 90, 9);
      g.fillStyle = '#6a7872'; g.fillRect(3, 31, 90, 3);
      // わ（ひ と つきの まる）
      g.fillStyle = '#28302e';
      g.beginPath(); g.arc(48, 18, 17, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#9aa8a2';
      g.beginPath(); g.arc(48, 18, 15, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#3e4a48';
      g.beginPath(); g.arc(48, 18, 10, 0, Math.PI * 2); g.fill();
      // ひ（ひだり はんぶん）と つき（みぎ はんぶん）
      g.fillStyle = '#e8c060';
      g.beginPath(); g.arc(48, 18, 8, Math.PI / 2, Math.PI * 1.5); g.fill();
      g.fillStyle = '#c8d8f0';
      g.beginPath(); g.arc(48, 18, 8, -Math.PI / 2, Math.PI / 2); g.fill();
      g.fillStyle = '#3e4a48';
      g.beginPath(); g.arc(52, 16, 5, 0, Math.PI * 2); g.fill();
      // 4 つの きざみ（あさ・ひる・ゆうがた・よる）
      g.fillStyle = '#e8eef0';
      g.fillRect(47, 2, 2, 3); g.fillRect(47, 31, 2, 3); g.fillRect(32, 17, 3, 2); g.fillRect(61, 17, 3, 2);
      return c;
    }
    case 'kiri_wall': {
      // きりの まく（とじた もん・きりの かべ。とおれない）
      const [c, g] = canvas(40, 60);
      puff(g, 20, 36, 18, 22, 3, 12, 0.75);
      puff(g, 20, 22, 14, 14, 5, 8, 0.6);
      g.strokeStyle = 'rgba(150,170,184,0.6)'; g.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        g.beginPath(); g.arc(20, 34, 5 + i * 4, i, i + 3.6); g.stroke();
      }
      return c;
    }
    case 'phantom_isle': {
      // まぼろしの しま（とおくに うかぶ しまかげ。くろい いわと まつ）
      const [c, g] = canvas(112, 88);
      g.fillStyle = 'rgba(30,60,70,0.25)';
      g.beginPath(); g.ellipse(56, 82, 54, 6, 0, 0, Math.PI * 2); g.fill();
      blackRock(g, 56, 82, 52, 30, 11);
      blackRock(g, 24, 82, 20, 18, 12);
      // まつの かげ
      for (const [x, h] of [[44, 46], [62, 54], [78, 38]] as const) {
        g.fillStyle = '#26322e'; g.fillRect(x - 1, 82 - h + 16, 3, h - 22);
        g.fillStyle = '#3a5048';
        for (let k = 0; k < 4; k++) {
          const w = 18 - k * 4;
          g.beginPath(); g.moveTo(x - w / 2, 82 - h + 22 - k * 7); g.lineTo(x + 1, 82 - h + 8 - k * 7); g.lineTo(x + w / 2 + 2, 82 - h + 22 - k * 7); g.closePath(); g.fill();
        }
      }
      // いしの ほこら
      g.fillStyle = '#5a6662'; g.fillRect(86, 56, 10, 10);
      g.fillStyle = '#3a4442'; g.fillRect(84, 53, 14, 4);
      // もやで ふちを ぼかす
      puff(g, 56, 74, 56, 10, 13, 10, 0.4);
      return c;
    }
    case 'isle_mist': {
      // しまを かくす きり（いまは みえない しま）
      const [c, g] = canvas(112, 80);
      puff(g, 56, 52, 54, 24, 21, 16, 0.7);
      puff(g, 56, 36, 36, 16, 23, 8, 0.5);
      return c;
    }
    case 'song_stone': {
      // うたの いし（なみの すじが ほられた まるい いし。ふれると うたが きこえる）
      const [c, g] = canvas(32, 40);
      shadow(g, 16, 36, 13, 3);
      g.fillStyle = '#26302e';
      g.beginPath(); g.ellipse(16, 22, 13, 15, 0, 0, Math.PI * 2); g.fill();
      const gr = g.createLinearGradient(0, 8, 0, 36);
      gr.addColorStop(0, '#a8b8bc'); gr.addColorStop(1, '#5e6e72');
      g.fillStyle = gr;
      g.beginPath(); g.ellipse(16, 22, 11.5, 13.5, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#3a6878'; g.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        for (let x = 7; x <= 25; x++) {
          const y = 16 + i * 6 + Math.sin(x / 2 + i) * 1.5;
          if (x === 7) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.stroke();
      }
      g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(10, 11, 4, 2);
      return c;
    }
    case 'mirror_wall': {
      // かがみの かべ（ニジミの まぼろしの めいろ。うつった けしきが ゆれる）
      const [c, g] = canvas(32, 60);
      shadow(g, 16, 57, 14, 3);
      g.fillStyle = '#2c2430'; g.fillRect(2, 4, 28, 54);
      g.fillStyle = '#8c6ca8'; g.fillRect(3, 5, 26, 52);
      const gr = g.createLinearGradient(4, 6, 28, 56);
      gr.addColorStop(0, '#d8e8f4'); gr.addColorStop(0.5, '#8aa8c8'); gr.addColorStop(1, '#c8b8e8');
      g.fillStyle = gr; g.fillRect(5, 7, 22, 48);
      g.fillStyle = 'rgba(255,255,255,0.55)';
      g.beginPath(); g.moveTo(8, 10); g.lineTo(14, 10); g.lineTo(8, 22); g.closePath(); g.fill();
      g.fillStyle = '#e8c860'; g.fillRect(14, 2, 4, 4);
      return c;
    }
    case 'ink_drip': {
      // ヨハクだんの すみ（くろい しみと しろい まる。地面に はりつく）
      const [c, g] = canvas(32, 32);
      g.fillStyle = 'rgba(16,14,22,0.85)';
      g.beginPath(); g.ellipse(16, 17, 13, 9, 0, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 6; i++) {
        g.beginPath(); g.arc(16 + Math.cos(i) * 13, 17 + Math.sin(i * 1.3) * 9, 2 + hash(i, 4, 1) * 2, 0, Math.PI * 2); g.fill();
      }
      g.strokeStyle = 'rgba(240,240,240,0.9)'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(16, 17, 6, 4, 0, 0, Math.PI * 2); g.stroke();
      return c;
    }
    case 'lamp_buoy': {
      // あかりの ブイ（ブイの みちの しるし。よると きりの 日は ひかる）
      const [c, g] = canvas(32, 48);
      g.fillStyle = 'rgba(20,40,60,0.3)';
      g.beginPath(); g.ellipse(16, 43, 12, 3, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2a1e1c';
      g.beginPath(); g.ellipse(16, 38, 11, 7, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#d84838';
      g.beginPath(); g.ellipse(16, 37, 10, 6, 0, Math.PI, 0); g.fill();
      g.fillStyle = '#f0e8e0'; g.fillRect(6, 37, 20, 3);
      g.fillStyle = '#b83428'; g.fillRect(7, 40, 18, 2);
      // はしら と あかりの はこ
      g.fillStyle = '#3a3230'; g.fillRect(15, 14, 3, 22);
      g.fillStyle = '#2a2220'; g.fillRect(10, 6, 12, 11);
      g.fillStyle = '#f8e0a0'; g.fillRect(12, 8, 8, 7);
      g.fillStyle = '#4a4240'; g.fillRect(9, 4, 14, 3);
      return c;
    }
    case 'net_rack': {
      // あみの ほしば（ミツケじまの りょうしの あみ）
      const [c, g] = canvas(64, 48);
      shadow(g, 32, 45, 30, 3, 0.25);
      g.fillStyle = '#4a3828'; g.fillRect(4, 8, 3, 38); g.fillRect(57, 8, 3, 38); g.fillRect(2, 8, 60, 3);
      g.strokeStyle = 'rgba(120,150,150,0.9)'; g.lineWidth = 1;
      for (let x = 8; x <= 56; x += 5) {
        g.beginPath(); g.moveTo(x, 11); g.quadraticCurveTo(x + 2, 26, x - 1 + Math.sin(x) * 2, 38); g.stroke();
      }
      for (let y = 15; y <= 36; y += 5) {
        g.beginPath(); g.moveTo(8, y); g.quadraticCurveTo(32, y + 4, 56, y); g.stroke();
      }
      g.fillStyle = '#e8c060';
      for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(12 + i * 10, 38 + (i % 2) * 2, 2, 0, Math.PI * 2); g.fill(); }
      return c;
    }
    case 'wreck': {
      // しずんだ ふね（むかしの そくずたいの ふね。うみの そこ）
      const [c, g] = canvas(128, 80);
      shadow(g, 64, 76, 60, 4, 0.35);
      g.fillStyle = '#2a2018';
      g.beginPath(); g.moveTo(4, 50); g.quadraticCurveTo(10, 76, 40, 76); g.lineTo(108, 76); g.quadraticCurveTo(124, 70, 126, 46); g.closePath(); g.fill();
      g.fillStyle = '#5a4430';
      g.beginPath(); g.moveTo(8, 50); g.quadraticCurveTo(14, 72, 42, 72); g.lineTo(106, 72); g.quadraticCurveTo(120, 66, 122, 48); g.closePath(); g.fill();
      g.strokeStyle = '#3a2c20'; g.lineWidth = 1;
      for (let y = 54; y < 72; y += 5) { g.beginPath(); g.moveTo(10, y); g.lineTo(120, y); g.stroke(); }
      // おれた ほばしら
      g.save(); g.translate(70, 50); g.rotate(-0.5);
      g.fillStyle = '#4a3a2a'; g.fillRect(-2, -44, 5, 46);
      g.fillStyle = 'rgba(200,190,170,0.5)'; g.fillRect(3, -40, 18, 22);
      g.restore();
      // あな と こけ
      g.fillStyle = '#140e0a'; g.beginPath(); g.ellipse(44, 62, 8, 5, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(80,150,110,0.7)';
      for (let i = 0; i < 20; i++) g.fillRect(10 + Math.floor(hash(i, 9, 1) * 108), 50 + Math.floor(hash(i, 9, 2) * 22), 3, 1);
      // そくずいんの しるし（あおい ほし）
      g.fillStyle = '#3a6ab8'; g.fillRect(94, 56, 2, 10); g.fillRect(90, 60, 10, 2);
      return c;
    }
    case 'tale_board': {
      // おはなしの いた（おとぎの にわ。むかしばなしの えが かいて ある）
      const [c, g] = canvas(32, 48);
      shadow(g, 16, 45, 12, 3);
      g.fillStyle = '#4a3424'; g.fillRect(6, 26, 3, 20); g.fillRect(23, 26, 3, 20);
      g.fillStyle = '#3a2618'; g.fillRect(2, 4, 28, 26);
      g.fillStyle = '#f0e4c8'; g.fillRect(4, 6, 24, 22);
      g.fillStyle = '#8ac0d8'; g.fillRect(4, 18, 24, 10);
      g.fillStyle = '#e8eef0';
      g.beginPath(); g.ellipse(12, 16, 7, 3, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2a3430';
      g.beginPath(); g.moveTo(16, 22); g.lineTo(21, 12); g.lineTo(26, 22); g.closePath(); g.fill();
      g.fillStyle = '#d84838'; g.fillRect(7, 20, 3, 3);
      return c;
    }
  }
  return null;
}

/** きりの うみの 動く もの（立っている 物の あと・霧の 前に 描く） */
export function drawFogSeaFx(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number): void {
  const def = s.map.def;
  const env = worldEnv();
  const dim = env.time === 'night' || env.time === 'evening' || env.weather === 'fog';
  const flags = s.game.save.flags;
  for (const o of def.objects ?? []) {
    if (o.kind !== 'decor') continue;
    if (o.sprite !== 'lamp_buoy' && o.sprite !== 'toki_mon' && o.sprite !== 'kiri_wall' && o.sprite !== 'phantom_isle' && o.sprite !== 'mirror_wall') continue;
    if (!present(o, flags)) continue;
    const x0 = o.x * TILE + ox;
    const y0 = o.y * TILE + oy;
    if (x0 < -120 || y0 < -60 || x0 > W + 120 || y0 > H + 120) continue;
    const w = (o.w ?? 1) * TILE;
    const fh = (o.h ?? 1) * TILE;
    const cx = x0 + w / 2;
    const by = y0 + fh - 2;
    switch (o.sprite) {
      case 'lamp_buoy': {
        if (!dim) break;
        const a = 0.55 + Math.sin(frame / 14 + o.x * 0.7 + o.y) * 0.2;
        const gy = by - 36;
        const gr = ctx.createRadialGradient(cx, gy, 0, cx, gy, 22);
        gr.addColorStop(0, `rgba(255,236,170,${a})`);
        gr.addColorStop(1, 'rgba(255,200,120,0)');
        ctx.fillStyle = gr;
        ctx.fillRect(cx - 22, gy - 22, 44, 44);
        // みずに うつる ひかり
        ctx.fillStyle = `rgba(255,230,160,${a * 0.35})`;
        for (let k = 0; k < 3; k++) ctx.fillRect(Math.round(cx - 6 + Math.sin(frame / 9 + k) * 2), by + 2 + k * 3, 12 - k * 3, 1);
        break;
      }
      case 'toki_mon': {
        // ひらいた もんの わが ゆっくり ひかる
        const a = 0.35 + Math.sin(frame / 20) * 0.15;
        const gy = by - 104 + 18;
        const gr = ctx.createRadialGradient(cx, gy, 2, cx, gy, 26);
        gr.addColorStop(0, `rgba(255,246,210,${a})`);
        gr.addColorStop(1, 'rgba(200,220,255,0)');
        ctx.fillStyle = gr;
        ctx.fillRect(cx - 26, gy - 26, 52, 52);
        // もんの あいだに うすい ひかりの まく
        ctx.fillStyle = `rgba(230,240,255,${0.1 + Math.sin(frame / 16) * 0.05})`;
        ctx.fillRect(cx - 22, by - 66, 44, 64);
        break;
      }
      case 'kiri_wall': {
        // うずまく きり
        ctx.strokeStyle = 'rgba(236,242,246,0.5)';
        ctx.lineWidth = 2;
        for (let k = 0; k < 3; k++) {
          const t = frame / 30 + k * 2.1;
          ctx.beginPath(); ctx.arc(cx, by - 24, 6 + k * 5, t, t + 2.2); ctx.stroke();
        }
        break;
      }
      case 'phantom_isle': {
        // しまかげの ゆらぎ（よこに ながれる もやの すじ）
        ctx.fillStyle = 'rgba(236,242,246,0.28)';
        for (let i = 0; i < 5; i++) {
          const yy = by - 10 - i * 9;
          const xx = cx - 48 + Math.sin(frame / 18 + i * 1.4 + o.x) * 8;
          ctx.fillRect(Math.round(xx), yy, 96, 2);
        }
        break;
      }
      case 'mirror_wall': {
        // ときどき きらりと ひかる
        const t = (frame + o.x * 13 + o.y * 29) % 150;
        if (t < 14) {
          const a = 1 - Math.abs(t - 7) / 7;
          ctx.fillStyle = `rgba(255,255,255,${a * 0.8})`;
          const sy = by - 50 + t * 3;
          ctx.fillRect(cx - 10, sy, 20, 2);
        }
        break;
      }
    }
  }
  // きりの うみの もや（うみの うえを ゆっくり ながれる うすい すじ）
  if (def.theme !== 'fog_sea') return;
  const k = env.weather === 'fog' ? 0.16 : env.weather === 'clear' ? 0.05 : 0.09;
  for (let i = 0; i < 7; i++) {
    const yy = ((i * 97 + oy * 0.3) % (H + 80) + H + 80) % (H + 80) - 40 + Math.sin(frame / 200 + i) * 10;
    const xx = (((i * 173 + frame / (3 + (i % 3)) + ox * 0.3) % (W + 400)) + W + 400) % (W + 400) - 200;
    const gr = ctx.createRadialGradient(xx, yy, 0, xx, yy, 140);
    gr.addColorStop(0, `rgba(236,242,246,${k})`);
    gr.addColorStop(1, 'rgba(236,242,246,0)');
    ctx.save();
    ctx.translate(xx, yy);
    ctx.scale(1, 0.35);
    ctx.translate(-xx, -yy);
    ctx.fillStyle = gr;
    ctx.fillRect(xx - 140, yy - 140, 280, 280);
    ctx.restore();
  }
}
