/**
 * かぜみち（フィールドの がわ）: 1 マス 歩き おえた とき、かぜみちの 上なら 風の 向きへ もう 1 マス 運ぶ（game/wind.ts）。
 * 主人公（fieldEvents.ts の onPlayerStep から）と 押して 運ぶ 子（fieldPush.ts）に つかう。
 * 運ばれている あいだは 草むら・トレーナーの 視線・踏むと 動く イベントを 見ない（さいごの マスで 見る）。
 * 絵: かぜみちの マスに 風の すじ（向きへ 流れる 白い 線）と 草の なびき、花の 輪には 輪の しるし。
 * 水の 上の はやせ（WindDef.water）は 水いろの すじと 小さな 白い あわ。
 */
import { H, W } from '../engine/screen';
import { windDefAt, windDirAt, windStopAt } from '../game/wind';
import { worldEnv } from '../game/weather';
import type { FieldScene } from './field';
import { type Actor, DIRS } from './fieldActor';
import { blocked, stepActor } from './fieldMove';
import { hash, TILE } from './tiles';

/** 運ばれる 速さ（ドット／フレーム。歩き 2・走り 4・ライド 8） */
export const WIND_SPEED = 6;

/** a が 風に 運ばれる なら 1 マス 動かして true */
export function windCarry(s: FieldScene, a: Actor): boolean {
  const flags = s.game.save.flags;
  const d = windDirAt(s.map.def, a.x, a.y, worldEnv().time, flags);
  if (!d) return false;
  const [dx, dy] = DIRS[d];
  if (blocked(s, a.x + dx, a.y + dy, a)) return false;
  if (!stepActor(s, a, d)) return false;
  a.speed = WIND_SPEED;
  return true;
}

/**
 * 主人公が 1 マス 歩き おえた: 運ぶ なら true（このあとの できごとは 見ない）。
 * 運ばれ おわった ときに はじめてなら ことばを 出す（windText。花の 輪で とまった ときは stop）。
 */
export function playerWindStep(s: FieldScene): boolean {
  const p = s.player;
  if (windCarry(s, p)) {
    if (!s.windRide) s.game.audio.sfx(windDefAt(s.map.def, p.x, p.y, s.game.save.flags)?.water ? 'splash' : 'jump');
    s.windRide = true;
    return true;
  }
  if (!s.windRide) return false;
  s.windRide = false;
  const t = s.map.def.windText;
  if (!t) return false;
  const flags = s.game.save.flags;
  const ring = windStopAt(s.map.def, p.x, p.y, flags);
  const lines = !flags[t.flag] ? t.ride : ring && t.stopFlag && t.stop && !flags[t.stopFlag] ? t.stop : null;
  if (!lines) return false;
  const flag = !flags[t.flag] ? t.flag : t.stopFlag!;
  void s.runner.run(async (sc) => {
    sc.set(flag);
    for (const l of lines) await sc.say(l);
  });
  return true;
}

// ------------------------------------------------------------ 絵
const STREAK = 'rgba(255,255,250,0.55)';
const STREAK_SOFT = 'rgba(255,255,240,0.22)';
const WATER_STREAK = 'rgba(225,248,255,0.6)';
const WATER_SOFT = 'rgba(200,236,255,0.3)';

/** かぜみちの 絵（地面の すぐ 上。人や 木より 下） */
export function drawWinds(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number): void {
  const def = s.map.def;
  if (!def.winds?.length) return;
  const flags = s.game.save.flags;
  const time = worldEnv().time;
  const x0 = Math.max(0, Math.floor(-ox / TILE) - 1);
  const y0 = Math.max(0, Math.floor(-oy / TILE) - 1);
  const x1 = Math.min(s.map.w - 1, Math.floor((W - ox) / TILE) + 1);
  const y1 = Math.min(s.map.h - 1, Math.floor((H - oy) / TILE) + 1);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const w = windDefAt(def, tx, ty, flags);
      if (!w) continue;
      const sx = tx * TILE + ox;
      const sy = ty * TILE + oy;
      if (windStopAt(def, tx, ty, flags)) { drawRing(ctx, sx, sy, tx, ty, frame); continue; }
      const d = w.dir[time];
      if (w.water) {
        // はやせ: すこし 明るい 水の 帯と、流れる すじ・あわ
        ctx.fillStyle = 'rgba(200,240,255,0.10)';
        ctx.fillRect(sx, sy, TILE, TILE);
        if (d) drawStreaks(ctx, sx, sy, tx, ty, d, frame, true);
        continue;
      }
      // 風の ない 時間は 草が ねている だけ（うすい 帯）
      ctx.fillStyle = d ? 'rgba(236,250,200,0.10)' : 'rgba(200,220,170,0.08)';
      ctx.fillRect(sx, sy, TILE, TILE);
      if (!d) continue;
      drawStreaks(ctx, sx, sy, tx, ty, d, frame);
    }
  }
}

/** 風の すじ（マスごとに 2 本。向きへ 流れる。となりの マスと つながって 長い 流れに 見える） */
function drawStreaks(ctx: CanvasRenderingContext2D, sx: number, sy: number, tx: number, ty: number,
  d: 'up' | 'down' | 'left' | 'right', frame: number, water = false): void {
  const vertical = d === 'up' || d === 'down';
  const sign = d === 'down' || d === 'right' ? 1 : -1;
  // 流れの 位置は マップ全体の 座標で きめる（列・行ごとに 同じ 位相。マスの 境目を またいで つながる）
  const lineKey = vertical ? tx : ty;
  const cellA = vertical ? ty * TILE : tx * TILE;
  const period = TILE * 3;
  for (let k = 0; k < 2; k++) {
    const lane = 5 + Math.floor(hash(lineKey, k, 41) * 22);
    const len = 12 + Math.floor(hash(lineKey, k, 43) * 12);
    const speed = 2.4 + hash(lineKey, k, 47) * 1.4;
    const off = hash(lineKey, k, 49) * period;
    const head0 = (((frame * speed * sign + off) % period) + period) % period;
    const j0 = Math.floor((cellA - head0 - len) / period);
    const j1 = Math.ceil((cellA + TILE - head0 + len) / period);
    ctx.fillStyle = water ? (k === 0 ? WATER_STREAK : WATER_SOFT) : k === 0 ? STREAK : STREAK_SOFT;
    for (let j = j0; j <= j1; j++) {
      const h = head0 + j * period;
      const segA = sign > 0 ? h - len : h;
      const segB = sign > 0 ? h : h + len;
      const a = Math.max(cellA, segA) - cellA;
      const b = Math.min(cellA + TILE, segB) - cellA;
      if (b <= a) continue;
      if (vertical) ctx.fillRect(sx + lane, sy + a, k === 0 ? 2 : 1, b - a);
      else ctx.fillRect(sx + a, sy + lane, b - a, k === 0 ? 2 : 1);
    }
  }
  if (water) {
    // 白い あわ（流れの 向きへ ゆっくり うごく）
    const [dx, dy] = d === 'up' ? [0, -1] : d === 'down' ? [0, 1] : d === 'left' ? [-1, 0] : [1, 0];
    const t = (frame / 3 + hash(tx, ty, 81) * TILE) % TILE;
    const fx = sx + 6 + Math.floor(hash(tx, ty, 83) * 20) + Math.round(dx * t);
    const fy = sy + 6 + Math.floor(hash(tx, ty, 85) * 20) + Math.round(dy * t);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(Math.min(fx, sx + TILE - 2), Math.min(fy, sy + TILE - 2), 2, 1);
    return;
  }
  // 草の なびき（風下へ かたむいた 小さな 草の 先）
  const n = 2;
  for (let k = 0; k < n; k++) {
    const gx = sx + 4 + Math.floor(hash(tx, ty, 51 + k) * 24);
    const gy = sy + 8 + Math.floor(hash(tx, ty, 61 + k) * 20);
    const sway = Math.round(Math.sin(frame / 9 + tx + ty * 0.7 + k) * 1.5);
    const [dx, dy] = d === 'up' ? [0, -1] : d === 'down' ? [0, 1] : d === 'left' ? [-1, 0] : [1, 0];
    ctx.fillStyle = 'rgba(214,240,150,0.7)';
    ctx.fillRect(gx + dx * (2 + sway), gy + dy * (2 + sway), 2, 2);
    ctx.fillStyle = 'rgba(120,170,70,0.6)';
    ctx.fillRect(gx, gy, 1, 3);
  }
}

/** 花の 輪（風が ゆるむ 所）の しるし: 小さな 花が 輪に ならぶ */
function drawRing(ctx: CanvasRenderingContext2D, sx: number, sy: number, tx: number, ty: number, frame: number): void {
  const cols = ['#f8d860', '#f8f4f0', '#f890b0', '#c8a0f0'];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + hash(tx, ty, 71) * 6;
    const r = 9 + (k % 2) * 2;
    const x = Math.round(sx + 16 + Math.cos(a) * r);
    const y = Math.round(sy + 17 + Math.sin(a) * r * 0.6);
    const bob = Math.round(Math.sin(frame / 20 + k) * 0.6);
    ctx.fillStyle = 'rgba(40,80,30,0.35)';
    ctx.fillRect(x, y + 2, 3, 1);
    ctx.fillStyle = cols[(k + tx + ty) % cols.length];
    ctx.fillRect(x, y + bob, 3, 2);
    ctx.fillStyle = '#fff8d0';
    ctx.fillRect(x + 1, y + bob, 1, 1);
  }
}
