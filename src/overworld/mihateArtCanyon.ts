/**
 * 本編（ミハテ）の あかい 谷（ベニガラ）の 置き物の 仮の 絵（コードで 描く。props/<name>.png が できたら そちらに かわる）と、
 * 動く 水（雨の 日の 川・たき）。mihateArt.ts の mihateProp・drawPropFx から よばれる。
 *  cairn あかい つみいし / cairn_fallen くずれた つみいし / shirube_base しるべいしの だい / rock_arch がけの まど /
 *  red_falls あかい たき / nest とりの す / raft いかだ / glow_ore ひかる いし / flood あふれた 川 /
 *  rubble がれき / pigment_jar えのぐの つぼ / dye_cloth あかい ぬの / wall_paint いわの らくがき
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

/** あかい いし 1 つ（だ円。上を 明るく） */
function stone(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, base: [number, number, number]): void {
  const [r, gg, b] = base;
  g.fillStyle = '#2a1410';
  g.beginPath(); g.ellipse(cx, cy, rx + 1, ry + 1, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = `rgb(${r},${gg},${b})`;
  g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = `rgb(${Math.min(255, r + 46)},${Math.min(255, gg + 36)},${Math.min(255, b + 30)})`;
  g.beginPath(); g.ellipse(cx - rx * 0.25, cy - ry * 0.35, rx * 0.55, ry * 0.4, 0, 0, Math.PI * 2); g.fill();
}

const REDS: [number, number, number][] = [[178, 72, 48], [196, 96, 60], [160, 60, 44], [204, 120, 76]];

/** あかい 谷の 置き物（知らない 名前は null） */
export function canyonProp(name: string): HTMLCanvasElement | null {
  switch (name) {
    case 'cairn': {
      const [c, g] = canvas(32, 48);
      g.fillStyle = 'rgba(40,12,4,0.3)'; g.fillRect(5, 43, 22, 4);
      const st: [number, number, number, number][] = [[16, 39, 11, 5], [15, 31, 9, 4], [17, 24, 8, 4], [15, 17, 6, 3], [16, 11, 4, 3]];
      st.forEach(([x, y, rx, ry], i) => stone(g, x, y, rx, ry, REDS[i % REDS.length]));
      // しろい ぬのの めじるし
      g.fillStyle = '#4a2a1a'; g.fillRect(16, 2, 1, 9);
      g.fillStyle = '#f4ecd8'; g.fillRect(17, 2, 7, 4);
      g.fillStyle = '#d8a090'; g.fillRect(17, 5, 7, 1);
      return c;
    }
    case 'cairn_fallen': {
      const [c, g] = canvas(32, 32);
      g.fillStyle = 'rgba(40,12,4,0.25)'; g.fillRect(2, 27, 28, 4);
      const st: [number, number, number, number][] = [[9, 25, 7, 4], [22, 26, 6, 3], [16, 21, 5, 3], [26, 19, 3, 2], [5, 18, 3, 2]];
      st.forEach(([x, y, rx, ry], i) => stone(g, x, y, rx, ry, REDS[i % REDS.length]));
      g.fillStyle = '#f4ecd8'; g.fillRect(12, 28, 6, 2);
      return c;
    }
    case 'shirube_base': {
      const [c, g] = canvas(32, 32);
      g.fillStyle = 'rgba(40,12,4,0.3)'; g.fillRect(3, 27, 26, 4);
      g.fillStyle = '#4a4440'; g.fillRect(4, 18, 24, 11);
      g.fillStyle = '#8a8278'; g.fillRect(5, 19, 22, 7);
      // ぬかれた あな
      g.fillStyle = '#2a2420'; g.fillRect(10, 19, 12, 4);
      // しろい まるの いたずら がき
      g.strokeStyle = '#f8f8f0'; g.lineWidth = 2;
      g.beginPath(); g.arc(22, 24, 3, 0, Math.PI * 2); g.stroke();
      return c;
    }
    case 'rock_arch': {
      const [c, g] = canvas(64, 64);
      g.fillStyle = 'rgba(40,12,4,0.3)'; g.fillRect(2, 58, 60, 5);
      g.fillStyle = '#4a1e14';
      g.beginPath(); g.moveTo(2, 62); g.lineTo(4, 18); g.quadraticCurveTo(32, -4, 60, 18); g.lineTo(62, 62); g.lineTo(48, 62);
      g.quadraticCurveTo(48, 26, 32, 26); g.quadraticCurveTo(16, 26, 16, 62); g.closePath(); g.fill();
      const grad = g.createLinearGradient(0, 0, 0, 64);
      grad.addColorStop(0, '#d8845a'); grad.addColorStop(0.5, '#b0583c'); grad.addColorStop(1, '#7a3424');
      g.fillStyle = grad;
      g.beginPath(); g.moveTo(4, 61); g.lineTo(6, 19); g.quadraticCurveTo(32, -1, 58, 19); g.lineTo(60, 61); g.lineTo(50, 61);
      g.quadraticCurveTo(50, 24, 32, 24); g.quadraticCurveTo(14, 24, 14, 61); g.closePath(); g.fill();
      // しま もよう（地層）
      g.fillStyle = 'rgba(250,210,160,0.3)';
      for (const y of [16, 30, 44]) { g.fillRect(6, y, 8, 2); g.fillRect(50, y + 3, 8, 2); }
      g.fillRect(20, 9, 24, 2);
      // まどの むこうの そら
      g.fillStyle = 'rgba(150,200,240,0.55)';
      g.beginPath(); g.moveTo(16, 61); g.quadraticCurveTo(16, 28, 32, 28); g.quadraticCurveTo(48, 28, 48, 61); g.closePath(); g.fill();
      return c;
    }
    case 'red_falls': {
      // 2 マスの 足もとから がけの 上まで（動く しぶきは drawCanyonFx）
      const [c, g] = canvas(64, 120);
      const grad = g.createLinearGradient(0, 0, 0, 120);
      grad.addColorStop(0, 'rgba(200,110,80,0.9)'); grad.addColorStop(1, 'rgba(236,170,140,0.95)');
      g.fillStyle = grad;
      g.fillRect(14, 0, 36, 112);
      g.fillStyle = 'rgba(255,230,210,0.7)';
      for (let i = 0; i < 9; i++) g.fillRect(16 + Math.floor(hash(i, 3, 1) * 30), 0, 2, 112);
      // たきつぼの しぶき
      g.fillStyle = 'rgba(255,240,230,0.9)';
      g.beginPath(); g.ellipse(32, 112, 26, 7, 0, 0, Math.PI * 2); g.fill();
      return c;
    }
    case 'nest': {
      const [c, g] = canvas(32, 24);
      g.fillStyle = '#5a3a20';
      g.beginPath(); g.ellipse(16, 16, 14, 7, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#a07848'; g.lineWidth = 1;
      for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(3 + i * 2.2, 12 + hash(i, 1, 2) * 6); g.lineTo(6 + i * 2.2, 20 - hash(i, 2, 2) * 4); g.stroke(); }
      for (const [x, y] of [[11, 12], [16, 11], [21, 12]]) {
        g.fillStyle = '#e8e0cc'; g.beginPath(); g.ellipse(x, y, 3, 4, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#a08860'; g.fillRect(x - 1, y - 1, 1, 1); g.fillRect(x + 1, y + 1, 1, 1);
      }
      return c;
    }
    case 'raft': {
      const [c, g] = canvas(32, 28);
      g.fillStyle = 'rgba(40,12,4,0.3)'; g.fillRect(2, 23, 28, 4);
      for (let i = 0; i < 5; i++) {
        g.fillStyle = '#3a2414'; g.fillRect(3 + i * 5.4, 6, 5, 18);
        g.fillStyle = i % 2 ? '#a87848' : '#c09060'; g.fillRect(4 + i * 5.4, 7, 3, 16);
      }
      g.fillStyle = '#6a4a28'; g.fillRect(2, 10, 28, 2); g.fillRect(2, 18, 28, 2);
      return c;
    }
    case 'glow_ore': {
      const [c, g] = canvas(32, 28);
      g.fillStyle = '#3a2420';
      g.beginPath(); g.moveTo(3, 26); g.lineTo(6, 12); g.lineTo(16, 6); g.lineTo(27, 11); g.lineTo(29, 26); g.closePath(); g.fill();
      g.fillStyle = '#6a3a30';
      g.beginPath(); g.moveTo(5, 25); g.lineTo(8, 13); g.lineTo(16, 8); g.lineTo(25, 12); g.lineTo(27, 25); g.closePath(); g.fill();
      for (const [x, y, s] of [[12, 15, 4], [19, 18, 3], [15, 21, 2]] as const) {
        g.fillStyle = '#ff9a78'; g.fillRect(x, y - s, 2, s * 2); g.fillRect(x - s + 1, y, s * 2, 2);
        g.fillStyle = '#fff0d8'; g.fillRect(x, y, 2, 2);
      }
      return c;
    }
    case 'flood': {
      // 10×4 マスの にごった 川（動く なみは drawCanyonFx）
      const [c, g] = canvas(TILE * 10, TILE * 4);
      const grad = g.createLinearGradient(0, 0, 0, TILE * 4);
      grad.addColorStop(0, '#9a4a30'); grad.addColorStop(0.5, '#b25e3c'); grad.addColorStop(1, '#8a3e28');
      g.fillStyle = grad;
      g.fillRect(0, 0, TILE * 10, TILE * 4);
      // ふちの あわ
      g.fillStyle = 'rgba(240,200,170,0.75)';
      for (let x = 0; x < TILE * 10; x += 4) {
        g.fillRect(x, Math.floor(hash(x, 1, 7) * 3), 3, 2);
        g.fillRect(x, TILE * 4 - 3 + Math.floor(hash(x, 2, 7) * 2), 3, 2);
      }
      g.fillStyle = 'rgba(255,220,190,0.25)';
      for (let i = 0; i < 40; i++) g.fillRect(Math.floor(hash(i, 3, 7) * TILE * 10), 6 + Math.floor(hash(i, 4, 7) * (TILE * 4 - 12)), 8 + Math.floor(hash(i, 5, 7) * 10), 1);
      return c;
    }
    case 'rubble': {
      const [c, g] = canvas(64, 44);
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(2, 38, 60, 5);
      const st: [number, number, number, number][] = [
        [14, 34, 12, 8], [40, 35, 14, 7], [28, 28, 11, 8], [50, 24, 8, 6], [10, 22, 8, 6], [30, 14, 9, 7], [20, 36, 6, 4], [56, 36, 5, 4],
      ];
      st.forEach(([x, y, rx, ry], i) => stone(g, x, y, rx, ry, i % 2 ? [120, 92, 80] : [150, 84, 64]));
      g.fillStyle = '#5a3a20'; g.fillRect(36, 6, 3, 20); g.fillRect(24, 10, 18, 3);
      return c;
    }
    case 'pigment_jar': {
      const [c, g] = canvas(32, 32);
      g.fillStyle = 'rgba(40,12,4,0.3)'; g.fillRect(6, 28, 20, 3);
      g.fillStyle = '#3a2016';
      g.beginPath(); g.ellipse(16, 20, 10, 10, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#9a6a48';
      g.beginPath(); g.ellipse(16, 20, 9, 9, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#b8845a'; g.fillRect(9, 15, 4, 8);
      g.fillStyle = '#3a2016'; g.fillRect(9, 9, 14, 4);
      // あかい こな
      g.fillStyle = '#c8402c'; g.beginPath(); g.ellipse(16, 10, 6, 3, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e8684c'; g.fillRect(13, 8, 4, 2);
      return c;
    }
    case 'dye_cloth': {
      const [c, g] = canvas(32, 48);
      g.fillStyle = 'rgba(40,12,4,0.3)'; g.fillRect(2, 44, 28, 3);
      g.fillStyle = '#4a2a1a'; g.fillRect(3, 6, 2, 40); g.fillRect(27, 6, 2, 40); g.fillRect(2, 6, 28, 2);
      const grad = g.createLinearGradient(0, 8, 0, 36);
      grad.addColorStop(0, '#d8483a'); grad.addColorStop(1, '#a02a20');
      g.fillStyle = grad;
      g.beginPath(); g.moveTo(6, 8); g.lineTo(26, 8); g.lineTo(25, 34); g.quadraticCurveTo(16, 38, 7, 34); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,220,200,0.35)'; g.fillRect(10, 12, 2, 20); g.fillRect(18, 10, 1, 22);
      return c;
    }
    case 'wall_paint': {
      const [c, g] = canvas(32, 40);
      g.fillStyle = '#3a3030';
      g.beginPath(); g.moveTo(2, 38); g.lineTo(3, 6); g.lineTo(16, 1); g.lineTo(29, 6); g.lineTo(30, 38); g.closePath(); g.fill();
      g.fillStyle = '#6a6058';
      g.beginPath(); g.moveTo(4, 37); g.lineTo(5, 7); g.lineTo(16, 3); g.lineTo(27, 7); g.lineTo(28, 37); g.closePath(); g.fill();
      // あかい インクの らくがき（そらと ほし）
      g.strokeStyle = '#d04830'; g.lineWidth = 2;
      g.beginPath(); g.arc(16, 22, 8, Math.PI, 0); g.stroke();
      g.fillStyle = '#d04830';
      for (const [x, y] of [[10, 12], [16, 9], [22, 12], [13, 30], [20, 31]]) g.fillRect(x, y, 2, 2);
      g.fillRect(8, 22, 16, 1);
      return c;
    }
  }
  return null;
}

/** 動く 水（あふれた 川の なみ・たきの すじ）。立っている 物の あと に 描く */
export function drawCanyonFx(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number): void {
  const flags = s.game.save.flags;
  for (const o of s.map.def.objects ?? []) {
    if (o.kind !== 'decor' || (o.sprite !== 'flood' && o.sprite !== 'red_falls') || !present(o, flags)) continue;
    const x0 = o.x * TILE + ox;
    const y0 = o.y * TILE + oy;
    const w = (o.w ?? 1) * TILE;
    const h = (o.h ?? 1) * TILE;
    if (x0 > W || y0 - 120 > H || x0 + w < 0 || y0 + h < 0) continue;
    if (o.sprite === 'flood') {
      // 西へ ながれる なみ
      ctx.fillStyle = 'rgba(255,220,190,0.45)';
      for (let i = 0; i < 18; i++) {
        const len = 10 + Math.floor(hash(i, o.x, 11) * 14);
        const yy = y0 + 5 + Math.floor(hash(i, o.x, 12) * (h - 10));
        const xx = x0 + ((Math.floor(hash(i, o.x, 13) * w) - frame * 2) % w + w) % w;
        ctx.fillRect(Math.round(xx), yy, Math.min(len, x0 + w - xx), 1);
      }
    } else {
      // たきの すじ（下へ）
      ctx.fillStyle = 'rgba(255,236,220,0.6)';
      const top = y0 + h - 120;
      for (let i = 0; i < 8; i++) {
        const xx = x0 + 16 + Math.floor(hash(i, o.x, 14) * 30);
        const yy = top + ((Math.floor(hash(i, o.x, 15) * 112) + frame * 4) % 112);
        ctx.fillRect(xx, yy, 2, 8);
      }
    }
  }
}
