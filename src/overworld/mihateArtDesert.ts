/**
 * 本編（ミハテ）の 砂の うみ（イサゴ・フイゴ・はりの とけいだい）の 置き物の 仮の 絵（コードで 描く。
 * props/<name>.png が できたら そちらに かわる）と、動く もの（おおばりの はり・しんきろうの ゆらぎ・すなてつ・かまどの 火）。
 * mihateArt.ts の mihateProp・drawPropFx から よばれる。
 *  dune すなの おか / mirage_rock しんきろうの いわ / mirage_spring しんきろうの いずみ / spring_dry かれた いずみ /
 *  sand_lake あめの 日の すなの みずうみ / bone_rock ほねの いわ / kizamigui きざみぐい / iron_sand すなてつ /
 *  great_compass くるった おおばり / great_compass_ok なおった おおばり / ring_n〜ring_w おおばりの わ /
 *  buried_door うもれた とびら / anvil かなとこ / forge かじやの かまど / awning ひよけ / caravan_tent たびの テント /
 *  camel_pack たびの にもつ / clock_face とけいの もじばん / clock_hour_* みじかい はり / clock_min_* ながい はり /
 *  clock_hand はりの さき（とおせんぼ）/ clock_lever とけいの レバー / sunbeam ひなたの ゆか / shadow_strip かげの ゆか /
 *  pillar_sun かげを おとす はしら / sand_drift すなの ふきだまり / old_journal ふるい にっし / lodestone_altar じしゃくの だい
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

const DIRS = { n: -Math.PI / 2, e: 0, s: Math.PI / 2, w: Math.PI } as const;
type Dir = keyof typeof DIRS;

function shadow(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, a = 0.28): void {
  g.fillStyle = `rgba(70,40,10,${a})`;
  g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
}

/** すなの こぶ（上を あかるく、風の すじ） */
function mound(g: CanvasRenderingContext2D, cx: number, by: number, rx: number, ry: number, alpha = 1): void {
  g.globalAlpha = alpha;
  g.fillStyle = '#b8884a';
  g.beginPath(); g.ellipse(cx, by, rx, ry, 0, Math.PI, 0); g.fill();
  g.fillStyle = '#dcb070';
  g.beginPath(); g.ellipse(cx - rx * 0.12, by - 2, rx * 0.86, ry * 0.86, 0, Math.PI, 0); g.fill();
  g.fillStyle = '#f0cc8c';
  g.beginPath(); g.ellipse(cx - rx * 0.3, by - ry * 0.45, rx * 0.45, ry * 0.32, -0.2, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(150,104,50,0.6)'; g.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    g.beginPath(); g.moveTo(cx - rx * 0.7 + i * rx * 0.3, by - ry * 0.2 - i * 2); g.quadraticCurveTo(cx, by - ry * 0.6, cx + rx * 0.6, by - ry * 0.25 + i); g.stroke();
  }
  g.globalAlpha = 1;
}

/** みずの いけ（だ円） */
function pond(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number): void {
  g.fillStyle = '#c8a060';
  g.beginPath(); g.ellipse(cx, cy, rx + 3, ry + 3, 0, 0, Math.PI * 2); g.fill();
  const grad = g.createLinearGradient(0, cy - ry, 0, cy + ry);
  grad.addColorStop(0, '#5ab0c8'); grad.addColorStop(1, '#2e7898');
  g.fillStyle = grad;
  g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(230,250,255,0.6)';
  g.fillRect(cx - rx * 0.5, cy - ry * 0.4, rx * 0.4, 1);
  g.fillRect(cx + rx * 0.1, cy + ry * 0.1, rx * 0.3, 1);
}

/** とけいの はり（中心 c から dir へ len） */
function hand(g: CanvasRenderingContext2D, cx: number, cy: number, dir: Dir, len: number, wdt: number, color: string): void {
  g.save();
  g.translate(cx, cy);
  g.rotate(DIRS[dir]);
  g.fillStyle = 'rgba(30,20,10,0.35)';
  g.fillRect(2, -wdt / 2 + 3, len, wdt);
  g.fillStyle = color;
  g.beginPath(); g.moveTo(-6, -wdt / 2); g.lineTo(len - 8, -wdt / 2); g.lineTo(len, 0); g.lineTo(len - 8, wdt / 2); g.lineTo(-6, wdt / 2); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,240,200,0.45)';
  g.fillRect(0, -wdt / 2 + 1, len - 10, 1);
  g.restore();
}

/** 砂の うみの 置き物（知らない 名前は null） */
export function desertProp(name: string): HTMLCanvasElement | null {
  const ring = /^ring_([nesw])$/.exec(name);
  if (ring) {
    // おおばりの わ（まわせる 金の わと 矢じるし）
    const [c, g] = canvas(32, 32);
    shadow(g, 16, 27, 12, 3);
    g.fillStyle = '#6a4a20'; g.beginPath(); g.arc(16, 16, 13, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#d8a848'; g.beginPath(); g.arc(16, 16, 11, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f4e6c4'; g.beginPath(); g.arc(16, 16, 8, 0, Math.PI * 2); g.fill();
    hand(g, 16, 16, ring[1] as Dir, 9, 5, '#c83828');
    g.fillStyle = '#4a3418'; g.fillRect(15, 15, 2, 2);
    return c;
  }
  const clock = /^clock_(hour|min)_([nesw])$/.exec(name);
  if (clock) {
    // もじばん（9×9 マス）の 上に かさねる はり
    const [c, g] = canvas(TILE * 9, TILE * 9);
    const hour = clock[1] === 'hour';
    hand(g, TILE * 4.5, TILE * 4.5, clock[2] as Dir, hour ? TILE * 2.6 : TILE * 3.9, hour ? 12 : 7, hour ? '#4a3a2a' : '#8a6a30');
    g.fillStyle = '#e8c060'; g.beginPath(); g.arc(TILE * 4.5, TILE * 4.5, 6, 0, Math.PI * 2); g.fill();
    return c;
  }
  switch (name) {
    case 'dune': {
      // 2 マスの すなの おか（しんきろうの ときは ゆらぐ。drawDesertFx）
      const [c, g] = canvas(64, 44);
      shadow(g, 32, 40, 30, 4, 0.2);
      mound(g, 32, 41, 31, 30);
      return c;
    }
    case 'mirage_rock': {
      const [c, g] = canvas(32, 40);
      g.globalAlpha = 0.85;
      g.fillStyle = '#8a7058';
      g.beginPath(); g.moveTo(3, 38); g.lineTo(6, 14); g.lineTo(15, 4); g.lineTo(26, 10); g.lineTo(29, 38); g.closePath(); g.fill();
      g.fillStyle = '#b89a78';
      g.beginPath(); g.moveTo(7, 34); g.lineTo(9, 16); g.lineTo(15, 8); g.lineTo(23, 13); g.lineTo(20, 34); g.closePath(); g.fill();
      g.globalAlpha = 1;
      return c;
    }
    case 'mirage_spring': {
      // 2×1 マスの きらきら ひかる いずみ（しんきろう）
      const [c, g] = canvas(64, 32);
      g.globalAlpha = 0.8;
      pond(g, 32, 18, 28, 11);
      g.globalAlpha = 1;
      return c;
    }
    case 'spring_dry': {
      // かれた いずみ（よるは すなに すわれて しまう）
      const [c, g] = canvas(64, 32);
      g.fillStyle = '#b88c54';
      g.beginPath(); g.ellipse(32, 17, 29, 12, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#a07444';
      g.beginPath(); g.ellipse(32, 18, 24, 9, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#7a5430'; g.lineWidth = 1;
      for (let i = 0; i < 6; i++) {
        const x = 14 + i * 7;
        g.beginPath(); g.moveTo(x, 12 + (i % 2) * 3); g.lineTo(x + 4, 18); g.lineTo(x + 1, 24); g.stroke();
      }
      return c;
    }
    case 'sand_lake': {
      // 6×4 マスの あさい みずうみ（あめの 日だけ）
      const [c, g] = canvas(TILE * 6, TILE * 4);
      g.fillStyle = 'rgba(200,164,100,0.9)';
      g.beginPath(); g.ellipse(96, 64, 95, 62, 0, 0, Math.PI * 2); g.fill();
      const grad = g.createRadialGradient(96, 60, 10, 96, 64, 90);
      grad.addColorStop(0, '#4a98b8'); grad.addColorStop(0.8, '#68b0c0'); grad.addColorStop(1, '#9ac0a8');
      g.fillStyle = grad;
      g.beginPath(); g.ellipse(96, 64, 88, 56, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(230,248,255,0.55)';
      for (let i = 0; i < 26; i++) g.fillRect(30 + Math.floor(hash(i, 1, 41) * 130), 24 + Math.floor(hash(i, 2, 41) * 80), 6 + Math.floor(hash(i, 3, 41) * 10), 1);
      return c;
    }
    case 'bone_rock': {
      // 3×2 マスの ほねの ような しろい いわの アーチ
      const [c, g] = canvas(96, 96);
      shadow(g, 48, 90, 46, 6);
      g.fillStyle = '#7a6a58';
      g.beginPath(); g.moveTo(6, 92); g.quadraticCurveTo(4, 30, 30, 18); g.quadraticCurveTo(60, 4, 80, 26); g.quadraticCurveTo(94, 46, 90, 92);
      g.lineTo(72, 92); g.quadraticCurveTo(74, 46, 56, 40); g.quadraticCurveTo(34, 38, 26, 92); g.closePath(); g.fill();
      g.fillStyle = '#e8dcc4';
      g.beginPath(); g.moveTo(10, 90); g.quadraticCurveTo(8, 34, 32, 22); g.quadraticCurveTo(58, 10, 76, 28); g.quadraticCurveTo(88, 46, 86, 90);
      g.lineTo(76, 90); g.quadraticCurveTo(78, 42, 56, 36); g.quadraticCurveTo(28, 34, 22, 90); g.closePath(); g.fill();
      // ほねの ふし
      g.fillStyle = '#c8b898';
      for (const [x, y] of [[16, 60], [20, 40], [40, 24], [62, 22], [80, 44], [82, 70]]) { g.beginPath(); g.ellipse(x, y, 6, 4, 0.4, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = 'rgba(255,255,240,0.5)'; g.fillRect(30, 24, 20, 2);
      return c;
    }
    case 'kizamigui': {
      // きざみぐい（くろい 金の くい。きざみめと しろい しるし）
      const [c, g] = canvas(32, 52);
      shadow(g, 16, 48, 10, 3);
      g.fillStyle = '#2a2a34'; g.fillRect(11, 6, 10, 42);
      g.fillStyle = '#4a4a5a'; g.fillRect(12, 7, 6, 40);
      g.fillStyle = '#2a2a34'; g.beginPath(); g.moveTo(9, 6); g.lineTo(16, 0); g.lineTo(23, 6); g.closePath(); g.fill();
      g.fillStyle = '#c8c0a0';
      for (let i = 0; i < 7; i++) g.fillRect(12, 12 + i * 5, 4 + (i % 3), 1);
      g.fillStyle = '#d8c8f8'; g.fillRect(18, 18, 2, 2); g.fillRect(18, 30, 2, 2);
      return c;
    }
    case 'iron_sand': {
      // じめんの くろい すなてつ（よるは ひかる。drawDesertFx）
      const [c, g] = canvas(32, 32);
      g.fillStyle = 'rgba(40,40,56,0.8)';
      g.beginPath(); g.ellipse(16, 20, 12, 6, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#5a5a74';
      for (let i = 0; i < 18; i++) g.fillRect(6 + Math.floor(hash(i, 1, 51) * 20), 16 + Math.floor(hash(i, 2, 51) * 8), 1, 1);
      g.fillStyle = '#a8b8e0';
      for (let i = 0; i < 5; i++) g.fillRect(8 + Math.floor(hash(i, 3, 51) * 16), 17 + Math.floor(hash(i, 4, 51) * 6), 1, 1);
      return c;
    }
    case 'great_compass':
    case 'great_compass_ok': {
      // 3×3 マスの おおばり（石の だいの 上に 金の 方位ばん。くるった ときの はりは drawDesertFx が まわす）
      const [c, g] = canvas(96, 104);
      shadow(g, 48, 96, 44, 7);
      g.fillStyle = '#7a6450'; g.fillRect(10, 58, 76, 40);
      g.fillStyle = '#a88a6c'; g.fillRect(12, 58, 72, 34);
      g.fillStyle = '#5a4838'; g.fillRect(10, 92, 76, 6);
      g.fillStyle = '#6a4a20'; g.beginPath(); g.ellipse(48, 56, 44, 30, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#d8a848'; g.beginPath(); g.ellipse(48, 54, 41, 27, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f4e8c8'; g.beginPath(); g.ellipse(48, 54, 34, 22, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#8a6a30';
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const r = i % 4 === 0 ? 0.78 : 0.88;
        g.fillRect(Math.round(48 + Math.cos(a) * 34 * r) - 1, Math.round(54 + Math.sin(a) * 22 * r) - 1, 2, 2);
      }
      // きたの しるし
      g.fillStyle = '#c83828'; g.beginPath(); g.moveTo(48, 28); g.lineTo(44, 34); g.lineTo(52, 34); g.closePath(); g.fill();
      if (name === 'great_compass_ok') {
        g.fillStyle = '#c83828'; g.beginPath(); g.moveTo(48, 36); g.lineTo(44, 54); g.lineTo(52, 54); g.closePath(); g.fill();
        g.fillStyle = '#485060'; g.beginPath(); g.moveTo(48, 72); g.lineTo(44, 54); g.lineTo(52, 54); g.closePath(); g.fill();
      }
      g.fillStyle = '#e8c060'; g.beginPath(); g.arc(48, 54, 4, 0, Math.PI * 2); g.fill();
      return c;
    }
    case 'buried_door': {
      // すなに うもれかけた 石の とびら（2×1）
      const [c, g] = canvas(64, 56);
      g.fillStyle = '#6a5a48'; g.fillRect(8, 6, 48, 44);
      g.fillStyle = '#8a7660'; g.fillRect(10, 8, 44, 40);
      g.fillStyle = '#2a2018'; g.fillRect(20, 18, 24, 32);
      g.fillStyle = '#a89070'; g.fillRect(8, 2, 48, 6);
      g.fillStyle = '#d8c090';
      for (let i = 0; i < 5; i++) g.fillRect(14 + i * 9, 4, 4, 2);
      mound(g, 12, 56, 14, 14);
      mound(g, 54, 56, 12, 18);
      return c;
    }
    case 'anvil': {
      const [c, g] = canvas(32, 32);
      shadow(g, 16, 28, 12, 3);
      g.fillStyle = '#5a3a20'; g.fillRect(10, 18, 12, 10);
      g.fillStyle = '#3a3a44'; g.fillRect(6, 11, 22, 7); g.fillRect(12, 18, 8, 3);
      g.fillStyle = '#3a3a44'; g.beginPath(); g.moveTo(28, 11); g.lineTo(32, 13); g.lineTo(28, 15); g.closePath(); g.fill();
      g.fillStyle = '#7a7a88'; g.fillRect(7, 11, 20, 2);
      return c;
    }
    case 'forge': {
      // かじやの かまど（2×1。火は drawDesertFx が ゆらす）
      const [c, g] = canvas(64, 64);
      shadow(g, 32, 60, 30, 4);
      g.fillStyle = '#7a4a34'; g.fillRect(6, 20, 52, 40);
      g.fillStyle = '#9a5a40';
      for (let y = 22; y < 58; y += 6) for (let x = 6 + ((y / 6) % 2) * 4; x < 56; x += 9) g.fillRect(x, y, 7, 4);
      g.fillStyle = '#5a3424'; g.fillRect(24, 0, 16, 22);
      g.fillStyle = '#2a1410'; g.beginPath(); g.ellipse(32, 46, 12, 9, 0, Math.PI, 0); g.fill(); g.fillRect(20, 46, 24, 8);
      g.fillStyle = '#f08030'; g.fillRect(24, 48, 16, 5);
      return c;
    }
    case 'awning': {
      // 2×1 の ひよけ（しまの ぬのと 柱）
      const [c, g] = canvas(64, 52);
      shadow(g, 32, 48, 30, 4, 0.2);
      g.fillStyle = '#5a3a20'; g.fillRect(4, 14, 3, 36); g.fillRect(57, 14, 3, 36);
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? '#e8d8b0' : '#c85a38';
        g.beginPath(); g.moveTo(2 + i * 7.5, 6); g.lineTo(9.5 + i * 7.5, 6); g.lineTo(9.5 + i * 7.5, 20); g.lineTo(2 + i * 7.5, 22); g.closePath(); g.fill();
      }
      g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(2, 20, 60, 2);
      return c;
    }
    case 'caravan_tent': {
      const [c, g] = canvas(64, 56);
      shadow(g, 32, 52, 30, 5);
      g.fillStyle = '#a8704a'; g.beginPath(); g.moveTo(4, 52); g.lineTo(32, 6); g.lineTo(60, 52); g.closePath(); g.fill();
      g.fillStyle = '#d8a878'; g.beginPath(); g.moveTo(10, 52); g.lineTo(32, 12); g.lineTo(46, 52); g.closePath(); g.fill();
      g.fillStyle = '#3a2418'; g.beginPath(); g.moveTo(26, 52); g.lineTo(32, 32); g.lineTo(38, 52); g.closePath(); g.fill();
      g.strokeStyle = '#7a4a2a'; g.lineWidth = 1; g.beginPath(); g.moveTo(32, 6); g.lineTo(32, 2); g.stroke();
      g.fillStyle = '#c83828'; g.fillRect(33, 2, 6, 3);
      return c;
    }
    case 'camel_pack': {
      const [c, g] = canvas(32, 32);
      shadow(g, 16, 28, 13, 3);
      g.fillStyle = '#8a5a34'; g.fillRect(3, 14, 12, 14);
      g.fillStyle = '#c89058'; g.fillRect(4, 15, 10, 4);
      g.fillStyle = '#6a7a8a'; g.beginPath(); g.ellipse(22, 21, 8, 8, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#8a9aa8'; g.beginPath(); g.ellipse(20, 18, 4, 3, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#4a2a18'; g.beginPath(); g.moveTo(3, 20); g.lineTo(30, 20); g.stroke();
      return c;
    }
    case 'clock_face': {
      // 9×9 マスの 石の もじばん（まんなかの かべの 上。はりは clock_hour_*・clock_min_*）
      const [c, g] = canvas(TILE * 9, TILE * 9);
      const r = TILE * 4.3;
      const cx = TILE * 4.5;
      g.fillStyle = '#5a4a3a'; g.beginPath(); g.arc(cx, cx, r + 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#c8b090'; g.beginPath(); g.arc(cx, cx, r, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e0ccaa'; g.beginPath(); g.arc(cx, cx, r - 14, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#5a4030';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const big = i % 3 === 0;
        g.fillRect(Math.round(cx + Math.cos(a) * (r - 7)) - (big ? 4 : 2), Math.round(cx + Math.sin(a) * (r - 7)) - (big ? 4 : 2), big ? 8 : 4, big ? 8 : 4);
      }
      return c;
    }
    case 'clock_hand': {
      // ろうかを ふさぐ はりの さき
      const [c, g] = canvas(32, 40);
      shadow(g, 16, 36, 13, 3);
      g.fillStyle = '#4a3418'; g.fillRect(4, 8, 24, 30);
      g.fillStyle = '#b88a38'; g.fillRect(6, 10, 20, 26);
      g.fillStyle = '#e8c060'; g.beginPath(); g.moveTo(16, 0); g.lineTo(28, 12); g.lineTo(4, 12); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,250,220,0.5)'; g.fillRect(8, 14, 2, 18);
      return c;
    }
    case 'clock_lever': {
      const [c, g] = canvas(32, 40);
      shadow(g, 16, 36, 11, 3);
      g.fillStyle = '#5a4a3a'; g.fillRect(8, 26, 16, 12);
      g.fillStyle = '#8a7058'; g.fillRect(9, 27, 14, 4);
      g.strokeStyle = '#3a3030'; g.lineWidth = 3; g.beginPath(); g.moveTo(16, 28); g.lineTo(22, 6); g.stroke();
      g.fillStyle = '#c83828'; g.beginPath(); g.arc(22, 6, 4, 0, Math.PI * 2); g.fill();
      return c;
    }
    case 'sunbeam': {
      // ひなたの ゆか（あつくて あるけない。まぶしい ひかり）
      const [c, g] = canvas(32, 32);
      g.fillStyle = 'rgba(255,236,170,0.75)'; g.fillRect(0, 0, 32, 32);
      g.fillStyle = 'rgba(255,250,220,0.8)';
      for (let i = 0; i < 6; i++) g.fillRect(i * 6, 0, 2, 32);
      g.fillStyle = 'rgba(255,200,120,0.5)'; g.fillRect(0, 0, 32, 2); g.fillRect(0, 30, 32, 2);
      return c;
    }
    case 'shadow_strip': {
      const [c, g] = canvas(32, 32);
      g.fillStyle = 'rgba(30,24,40,0.45)'; g.fillRect(0, 0, 32, 32);
      g.fillStyle = 'rgba(30,24,40,0.25)'; g.fillRect(2, 2, 28, 28);
      return c;
    }
    case 'pillar_sun': {
      const [c, g] = canvas(32, 64);
      shadow(g, 16, 60, 13, 3);
      g.fillStyle = '#8a7058'; g.fillRect(6, 8, 20, 54);
      g.fillStyle = '#b89a78'; g.fillRect(8, 8, 8, 54);
      g.fillStyle = '#6a5440'; g.fillRect(4, 4, 24, 6); g.fillRect(4, 58, 24, 4);
      g.fillStyle = '#e8c060'; g.beginPath(); g.arc(16, 20, 4, 0, Math.PI * 2); g.fill();
      return c;
    }
    case 'sand_drift': {
      const [c, g] = canvas(32, 24);
      mound(g, 16, 23, 15, 12);
      return c;
    }
    case 'old_journal': {
      const [c, g] = canvas(32, 36);
      shadow(g, 16, 32, 11, 3);
      g.fillStyle = '#5a4030'; g.fillRect(12, 18, 8, 14);
      g.fillStyle = '#7a5a40'; g.fillRect(6, 12, 20, 8);
      g.fillStyle = '#e8dcbc'; g.fillRect(7, 6, 9, 8); g.fillRect(16, 6, 9, 8);
      g.fillStyle = '#8a7a60'; for (let i = 0; i < 3; i++) { g.fillRect(8, 8 + i * 2, 6, 1); g.fillRect(18, 8 + i * 2, 6, 1); }
      return c;
    }
    case 'lodestone_altar': {
      const [c, g] = canvas(32, 44);
      shadow(g, 16, 40, 12, 3);
      g.fillStyle = '#6a5a48'; g.fillRect(6, 20, 20, 20);
      g.fillStyle = '#8a7660'; g.fillRect(4, 16, 24, 6);
      g.fillStyle = '#20202c'; g.beginPath(); g.moveTo(10, 16); g.lineTo(13, 4); g.lineTo(21, 3); g.lineTo(23, 16); g.closePath(); g.fill();
      g.fillStyle = '#5a6a9a'; g.fillRect(14, 6, 2, 6);
      return c;
    }
  }
  return null;
}

/** 砂の うみの 動く もの（立っている 物の あと・霧の 前） */
export function drawDesertFx(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number): void {
  const flags = s.game.save.flags;
  const time = worldEnv().time;
  const dark = time === 'night' || time === 'evening';
  for (const o of s.map.def.objects ?? []) {
    if (o.kind !== 'decor' || !present(o, flags)) continue;
    const x0 = o.x * TILE + ox;
    const y0 = o.y * TILE + oy;
    if (x0 < -120 || y0 < -120 || x0 > W + 40 || y0 > H + 60) continue;
    const w = (o.w ?? 1) * TILE;
    const h = (o.h ?? 1) * TILE;
    switch (o.sprite) {
      case 'great_compass': {
        // くるって まわる はり
        const cx = x0 + w / 2;
        const cy = y0 + h - 2 - 104 + 54;
        const a = frame / 9 + Math.sin(frame / 23) * 1.4;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, 0.66);
        ctx.rotate(a);
        ctx.fillStyle = '#c83828';
        ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(-5, 0); ctx.lineTo(5, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#485060';
        ctx.beginPath(); ctx.moveTo(0, 26); ctx.lineTo(-5, 0); ctx.lineTo(5, 0); ctx.closePath(); ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#e8c060';
        ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'dune': case 'mirage_rock': case 'mirage_spring': {
        // しんきろうの ゆらぎ（よこに ゆれる ひかりの すじ）
        ctx.fillStyle = 'rgba(255,246,220,0.35)';
        for (let i = 0; i < 6; i++) {
          const yy = y0 + h - 6 - i * 6;
          const xx = x0 + 4 + Math.sin(frame / 12 + i * 1.3 + o.x) * 6;
          ctx.fillRect(Math.round(xx), yy, w - 8, 1);
        }
        break;
      }
      case 'iron_sand': {
        if (!dark) break;
        for (let k = 0; k < 4; k++) {
          const t = frame / 20 + k * 1.9 + o.x;
          const a = 0.4 + Math.sin(t) * 0.35;
          if (a <= 0.1) continue;
          ctx.fillStyle = `rgba(170,210,255,${a.toFixed(3)})`;
          ctx.fillRect(x0 + 8 + Math.floor(hash(k, o.x, 61) * 16), y0 + 14 + Math.floor(hash(k, o.y, 62) * 8), 2, 2);
        }
        break;
      }
      case 'forge': {
        const f = 0.6 + Math.sin(frame / 5) * 0.2 + Math.sin(frame / 3.3) * 0.1;
        const g = ctx.createRadialGradient(x0 + 32, y0 + h - 14, 0, x0 + 32, y0 + h - 14, 20);
        g.addColorStop(0, `rgba(255,180,80,${f.toFixed(3)})`);
        g.addColorStop(1, 'rgba(255,120,40,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x0 + 12, y0 + h - 34, 40, 40);
        break;
      }
    }
  }
}
