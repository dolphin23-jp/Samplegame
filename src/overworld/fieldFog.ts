/**
 * まよい霧（フィールドの がわ。きまりは game/fog.ts）。
 * - 1 マス 歩き おえた とき、霧の 中で 道から はずれたら 暗転して 入口（back）へ もどす（fieldEvents.ts から よぶ）。
 * - 絵: 霧の 範囲の マスに 白い もや（ゆっくり 流れる かたまり）。主人公が 霧の 中に いる ときは 画面 全体を 白く して
 *   主人公の まわりだけ 見える。はりの 道具を 持っていれば 画面の 右下に はりばこ（はりが 道の 先を さす）。
 */
import { H, W } from '../engine/screen';
import { fogActive, fogAt, fogBack, fogLost, needleAngle } from '../game/fog';
import { hasItem } from '../game/state';
import type { FogDef } from '../world/types';
import type { FieldScene } from './field';
import { actorPos } from './fieldActor';
import { TILE, hash } from './tiles';

/** 主人公が 霧で まよった なら もどす（イベントを はじめて true） */
export function playerFogStep(s: FieldScene): boolean {
  const p = s.player;
  const flags = s.game.save.flags;
  const f = fogAt(s.map.def, p.x, p.y, flags);
  if (!f || !fogLost(f, p.x, p.y)) return false;
  const back = fogBack(f, p.x, p.y);
  void s.runner.run(async (sc) => {
    sc.dismount();
    await sc.fadeOut(30);
    await sc.warp(s.map.id, back.x, back.y, back.facing ?? 'down');
    for (const l of f.lost) await sc.say(l);
    if (f.first && !sc.flag(f.first.flag)) {
      sc.set(f.first.flag);
      for (const l of f.first.text) await sc.say(l);
    }
  });
  return true;
}

/** 霧の 濃さ（0〜1）: 霧の 範囲の 中で ふちから 2 マスかけて 濃くなる。晴れた 所は うすい */
function density(f: FogDef, x: number, y: number): number {
  if (x < f.x || y < f.y || x >= f.x + f.w || y >= f.y + f.h) return 0;
  const edge = Math.min(x - f.x, y - f.y, f.x + f.w - 1 - x, f.y + f.h - 1 - y);
  let k = Math.min(1, (edge + 1) / 3);
  if (f.clear) {
    const c = f.clear;
    const dx = Math.max(c.x - x, 0, x - (c.x + c.w - 1));
    const dy = Math.max(c.y - y, 0, y - (c.y + c.h - 1));
    const d = Math.max(dx, dy);
    if (d === 0) k *= 0.15;
    else if (d === 1) k *= 0.5;
  }
  return k;
}

let haze: HTMLCanvasElement | null = null;

/** 霧の 濃さの 絵（1 マス 1 点）を マスの 大きさに ひきのばして 描く */
function drawHaze(ctx: CanvasRenderingContext2D, f: FogDef, x0: number, y0: number, x1: number, y1: number, ox: number, oy: number): void {
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  if (!haze) haze = document.createElement('canvas');
  if (haze.width < w || haze.height < h) { haze.width = Math.max(haze.width, w); haze.height = Math.max(haze.height, h); }
  const hc = haze.getContext('2d')!;
  const img = hc.createImageData(w, h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const o = (j * w + i) * 4;
      img.data[o] = 236; img.data[o + 1] = 240; img.data[o + 2] = 244;
      img.data[o + 3] = Math.round(255 * 0.62 * density(f, x0 + i, y0 + j));
    }
  }
  hc.clearRect(0, 0, haze.width, haze.height);
  hc.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  // 点の まんなかが マスの まんなかに くるように ずらす
  ctx.drawImage(haze, 0, 0, w, h, x0 * TILE + ox, y0 * TILE + oy, w * TILE, h * TILE);
  ctx.restore();
}

/** 霧の 絵（立っている 物の 上・天気の 下） */
export function drawFogs(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number): void {
  const def = s.map.def;
  if (!def.fogs?.length) return;
  const flags = s.game.save.flags;
  const p = s.player;
  for (const f of def.fogs) {
    // ながれずな（look 'sand'）は もやを 出さない（fieldDesert.ts が 描く）
    if (!fogActive(f, flags) || f.look === 'sand') continue;
    const x0 = Math.max(f.x, Math.floor(-ox / TILE) - 1);
    const y0 = Math.max(f.y, Math.floor(-oy / TILE) - 1);
    const x1 = Math.min(f.x + f.w - 1, Math.floor((W - ox) / TILE) + 1);
    const y1 = Math.min(f.y + f.h - 1, Math.floor((H - oy) / TILE) + 1);
    if (x0 > x1 || y0 > y1) continue;
    // マスごとの うすい もや（1 マス 1 点の 小さな 絵を なめらかに ひきのばす。マスの かどが 見えない）
    drawHaze(ctx, f, x0 - 1, y0 - 1, x1 + 1, y1 + 1, ox, oy);
    // ゆっくり 流れる もやの かたまり（マップの 座標で きまる 位置。風で 東へ ながれる）
    const t = frame / 60;
    for (let gy = Math.floor(y0 / 3) * 3; gy <= y1; gy += 3) {
      for (let gx = Math.floor(x0 / 3) * 3 - 3; gx <= x1 + 3; gx += 3) {
        const r = 26 + hash(gx, gy, 81) * 30;
        const drift = ((t * (6 + hash(gx, gy, 83) * 8) + hash(gx, gy, 85) * 96) % 96) - 48;
        const cx = gx * TILE + 48 + drift;
        const cy = gy * TILE + 48 + Math.sin(t * 0.7 + gx) * 6;
        const k = density(f, Math.floor(cx / TILE), Math.floor(cy / TILE));
        if (k <= 0) continue;
        const sx = cx + ox;
        const sy = cy + oy;
        if (sx < -r || sx > W + r || sy < -r || sy > H + r) continue;
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
        g.addColorStop(0, `rgba(250,252,255,${(0.45 * k).toFixed(3)})`);
        g.addColorStop(1, 'rgba(250,252,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
      }
    }
    // 主人公が 霧の 中: 画面ぜんぶを 白く して まわりだけ 見える
    const k = density(f, p.x, p.y);
    if (k > 0) {
      const [px, py] = actorPos(p);
      const cx = px + ox + 16;
      const cy = py + oy + 16;
      const g = ctx.createRadialGradient(cx, cy, 36, cx, cy, 150);
      g.addColorStop(0, 'rgba(238,242,246,0)');
      g.addColorStop(1, `rgba(238,242,246,${(0.94 * k).toFixed(3)})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
  }
}

/** はりばこ（霧の 中で はりの 道具を 持っている とき。画面の 右下） */
export function drawNeedle(s: FieldScene, ctx: CanvasRenderingContext2D, frame: number): void {
  const p = s.player;
  const flags = s.game.save.flags;
  const f = fogAt(s.map.def, p.x, p.y, flags);
  if (!f || !f.needle || !hasItem(s.game.save, f.needle)) return;
  const cx = W - 52;
  const cy = H - 92;
  // 箱
  ctx.fillStyle = 'rgba(40,28,20,0.85)';
  ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a87848';
  ctx.beginPath(); ctx.arc(cx, cy, 27, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4ead4';
  ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c8b898';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.fillRect(Math.round(cx + Math.cos(a) * 18) - 1, Math.round(cy + Math.sin(a) * 18) - 1, 2, 2);
  }
  // はり（ふるえながら 道の 先を さす）
  const a = needleAngle(f, p.x, p.y) + Math.sin(frame / 5) * 0.08;
  const tip = 19;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(a);
  ctx.fillStyle = '#d83838';
  ctx.beginPath(); ctx.moveTo(tip, 0); ctx.lineTo(0, -4); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#485060';
  ctx.beginPath(); ctx.moveTo(-tip + 4, 0); ctx.lineTo(0, -4); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#e8c860';
  ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();
}
