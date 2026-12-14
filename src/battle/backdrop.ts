/**
 * 戦闘の背景と足場。public/sprites/battle/<name>.png があればそれを使い、無ければコードで描く。
 * 足場（だ円の地面）は絵に関係なくコードで描く（位置をそろえるため）。
 */
import { isOfflineError, loadImage, retryWhenOnline } from '../engine/assets';
import { H, W } from '../engine/screen';
import type { Img } from '../game/sprites';

interface Palette { sky: [string, string]; far: string; near: string; ground: string; line: string; plat: [string, string, string]; deco?: 'trees' | 'rocks' | 'waves' | 'clouds' | 'pillars' | 'snow' | 'lava' | 'city' | 'stars' | 'indoor' }

const PALETTES: Record<string, Palette> = {
  field: { sky: ['#7cc0f4', '#dcf2ff'], far: '#94c8a4', near: '#a4d49c', ground: '#b4dc9c', line: '#a2d08e', plat: ['#7cb468', '#88c070', '#a0d488'], deco: 'trees' },
  forest: { sky: ['#5c9c74', '#b8e0b0'], far: '#3c7c50', near: '#4c8c58', ground: '#7cb070', line: '#6ca060', plat: ['#4c8448', '#5c9454', '#74ac68'], deco: 'trees' },
  cave: { sky: ['#302838', '#4c4058'], far: '#3c3444', near: '#4c4250', ground: '#5c5260', line: '#524858', plat: ['#4a4050', '#5a5060', '#6c6272'], deco: 'rocks' },
  mountain: { sky: ['#88b4e0', '#e0ecf4'], far: '#8c94a8', near: '#a0a48c', ground: '#b8b08c', line: '#a89c7c', plat: ['#94886c', '#a49878', '#bcb090'], deco: 'rocks' },
  city: { sky: ['#8cc4ec', '#e4f0f8'], far: '#9cacc0', near: '#b0b8c4', ground: '#c4c4c0', line: '#b4b4b0', plat: ['#9c9c98', '#acaca8', '#c4c4bc'], deco: 'city' },
  beach: { sky: ['#6cc4f4', '#e4f8ff'], far: '#58b0e0', near: '#80c8e8', ground: '#f0dca8', line: '#e4cc94', plat: ['#d8c08c', '#e4cc98', '#f4e0b0'], deco: 'waves' },
  sea: { sky: ['#64b4ec', '#d8f0ff'], far: '#3c8cd0', near: '#4c9cdc', ground: '#5cacE4', line: '#78bcec', plat: ['#3c84c4', '#4c94d4', '#6cb0e4'], deco: 'waves' },
  volcano: { sky: ['#6c3c3c', '#d88c64'], far: '#5c3c38', near: '#6c4440', ground: '#7c5448', line: '#6c463c', plat: ['#5c3e36', '#6c4c42', '#86604e'], deco: 'lava' },
  snow: { sky: ['#a4c4e4', '#f0f4fc'], far: '#c4d4e8', near: '#dce4f0', ground: '#eef2f8', line: '#dce4f0', plat: ['#c8d4e4', '#d8e2ee', '#f0f4fa'], deco: 'snow' },
  ruins: { sky: ['#9cb4cc', '#e8e4d8'], far: '#a8a490', near: '#b4b098', ground: '#c8c0a4', line: '#b8b094', plat: ['#a49c80', '#b4ac90', '#ccc4a8'], deco: 'pillars' },
  sky: { sky: ['#4c94e4', '#d4ecff'], far: '#f4f8ff', near: '#e4f0fc', ground: '#c8e4c0', line: '#b4d8ac', plat: ['#f0f4fc', '#e0eaf8', '#ffffff'], deco: 'clouds' },
  shrine: { sky: ['#e8a4a0', '#fce8d8'], far: '#a08cac', near: '#b49cb4', ground: '#c8b8b0', line: '#b8a8a0', plat: ['#a8968c', '#b8a69c', '#d0c0b4'], deco: 'pillars' },
  indoor: { sky: ['#c8b494', '#e8dcc4'], far: '#b8a484', near: '#c4b090', ground: '#d4c4a4', line: '#c4b494', plat: ['#b4a080', '#c4b090', '#dcccac'], deco: 'indoor' },
  trial: { sky: ['#5868a8', '#b8c4e8'], far: '#7884b8', near: '#8c98c4', ground: '#b0b8d4', line: '#a0a8c8', plat: ['#8890b8', '#98a0c4', '#b8c0dc'], deco: 'pillars' },
  tower: { sky: ['#3c78d8', '#c4e0ff'], far: '#e8f0fc', near: '#f4f8ff', ground: '#e4e8f0', line: '#d4d8e4', plat: ['#c8ccd8', '#d8dce8', '#f0f4fa'], deco: 'clouds' },
  facility: { sky: ['#5ca8ec', '#dcefff'], far: '#f0f6ff', near: '#e2ecf8', ground: '#e8ecf2', line: '#d4dce6', plat: ['#b8c8d4', '#ccd8e2', '#eef3f8'], deco: 'pillars' },
  desert: { sky: ['#7cb0e4', '#f4e4c0'], far: '#d4b07c', near: '#e0c08a', ground: '#ecd4a0', line: '#dcc08c', plat: ['#c49c6c', '#d4ac7a', '#ecc896'], deco: 'rocks' },
  night: { sky: ['#182040', '#3c4874'], far: '#2c3858', near: '#344264', ground: '#3c5060', line: '#344858', plat: ['#2c4048', '#344c54', '#446068'], deco: 'stars' },
  strong: { sky: ['#4a5a98', '#a8b8e0'], far: '#5a6a94', near: '#6a7aa0', ground: '#8a9a78', line: '#7e8e6c', plat: ['#5e6e4e', '#6a7a58', '#7e8e6a'], deco: 'trees' },
};

export const HORIZON = 186;
const cache = new Map<string, Img>();
const loading = new Set<string>();

function pal(name: string): Palette {
  return PALETTES[name] ?? PALETTES.field;
}

/** 背景の絵（読み込み中や無いときはコードで描いたもの） */
export function battleBackground(name: string): Img {
  const hit = cache.get(name);
  if (hit) return hit;
  const drawn = drawBackdrop(name);
  cache.set(name, drawn);
  if (!loading.has(name)) {
    loading.add(name);
    loadImage(`sprites/battle/${name}.png`).then((i) => cache.set(name, i)).catch((e: unknown) => {
      if (isOfflineError(e)) retryWhenOnline(() => { loading.delete(name); cache.delete(name); });
    });
  }
  return drawn;
}

function drawBackdrop(name: string): HTMLCanvasElement {
  const p = pal(name);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON);
  sky.addColorStop(0, p.sky[0]);
  sky.addColorStop(1, p.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, HORIZON);
  if (p.deco === 'stars') {
    ctx.fillStyle = '#f8f4d8';
    for (let i = 0; i < 70; i++) ctx.fillRect((i * 173) % W, (i * 61) % (HORIZON - 30), 1 + (i % 7 === 0 ? 1 : 0), 1 + (i % 7 === 0 ? 1 : 0));
  } else if (p.deco !== 'indoor' && p.deco !== 'lava') {
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (const [x, y, r] of [[80, 46, 18], [108, 40, 24], [136, 48, 16], [400, 30, 13], [424, 24, 19], [448, 32, 13], [590, 58, 12], [606, 54, 15]]) {
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.6, r * 0.7, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (p.deco === 'indoor') {
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let x = 0; x < W; x += 48) ctx.fillRect(x, 0, 2, HORIZON);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (let x = 40; x < W; x += 160) ctx.fillRect(x, 40, 64, 48);
  }
  // 遠景（2 層）
  ctx.fillStyle = p.far;
  for (let x = 0; x < W; x++) {
    const h = p.deco === 'city' ? 40 + ((Math.floor(x / 36) * 37) % 50) : p.deco === 'waves' ? 14 + Math.sin(x / 30) * 2 : 46 + Math.sin(x / 70) * 16 + Math.sin(x / 25) * 5;
    ctx.fillRect(x, HORIZON - h, 1, h);
  }
  ctx.fillStyle = p.near;
  for (let x = 0; x < W; x++) {
    const h = p.deco === 'waves' ? 6 + Math.sin(x / 13) * 2 : 24 + Math.sin(x / 49 + 1) * 10 + Math.sin(x / 15) * 3;
    ctx.fillRect(x, HORIZON - h, 1, h);
  }
  if (p.deco === 'trees') {
    ctx.fillStyle = 'rgba(40,90,50,0.55)';
    for (let i = 0; i < 18; i++) {
      const x = (i * 83) % W;
      const h = 22 + (i * 7) % 16;
      ctx.beginPath(); ctx.ellipse(x, HORIZON - 26 - h / 2, 12, h / 2 + 6, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (p.deco === 'pillars') {
    ctx.fillStyle = 'rgba(80,70,60,0.35)';
    for (let x = 30; x < W; x += 110) ctx.fillRect(x, HORIZON - 90, 16, 90);
  }
  if (p.deco === 'lava') {
    ctx.fillStyle = 'rgba(255,140,40,0.35)';
    for (let x = 0; x < W; x += 3) ctx.fillRect(x, HORIZON - 8 - Math.abs(Math.sin(x / 40)) * 6, 3, 2);
  }
  ctx.fillStyle = p.ground;
  ctx.fillRect(0, HORIZON - 5, W, H - HORIZON + 5);
  ctx.fillStyle = p.line;
  for (let i = 0; i < 56; i++) ctx.fillRect((i * 97) % W, 196 + ((i * 53) % 88), 8 + (i % 3) * 4, 1);
  if (p.deco === 'snow') {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 40; i++) ctx.fillRect((i * 131) % W, 200 + ((i * 37) % 80), 3, 2);
  }
  return c;
}

/** 足場（だ円）。cx, cy は中心、rx は横の半径 */
export function drawPlatform(ctx: CanvasRenderingContext2D, name: string, cx: number, cy: number, rx: number): void {
  const p = pal(name).plat;
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 5, rx + 2, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p[0];
  ctx.beginPath(); ctx.ellipse(cx, cy + 2, rx, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p[1];
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, 21, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p[2];
  ctx.beginPath(); ctx.ellipse(cx, cy - 4, rx - 8, 16, 0, 0, Math.PI * 2); ctx.fill();
}
