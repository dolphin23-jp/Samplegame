/**
 * あまのふち の 空の しかけ（フィールドの がわ。きまりは game/ukiiwa.ts と game/tools.ts の glideFrom）:
 *  - うきいわ: 流れて くる がわの 乗り場から 流れの 向きへ 歩くと、岩に 乗って 向こうの 乗り場まで 運ばれる。
 *    乗れない ときに 線へ 歩くと ヒント（マップに いる 間 1 回）。
 *  - 絵: 上昇気流（雲から たちのぼる 白い すじと 小さな うず）と、うきいわ（草の のった 岩。雲に 影を おとして ゆれる）。
 *    どちらも 地面の すぐ 上（人より 下）に 描く。乗っている 岩は 主人公の 足もとに 描く。
 */
import { H, W } from '../engine/screen';
import { envMatches, worldEnv } from '../game/weather';
import { ukiiwaFlow, ukiiwaLaneAt, ukiiwaRideFrom, ukiiwaRocks } from '../game/ukiiwa';
import type { Facing } from '../save/save';
import type { UkiiwaDef } from '../world/types';
import type { FieldScene } from './field';
import { actorPos } from './fieldActor';
import { dismount } from './fieldRide';
import { hash, TILE } from './tiles';

/** 乗っている 岩（主人公の 足もとに 描く） */
const rides = new WeakMap<FieldScene, UkiiwaDef>();

/** うきいわに 乗って 運ばれている（足を うごかさない・つれあるきを 出さない） */
export function airRiding(s: FieldScene): boolean {
  return rides.has(s);
}

/** 岩の 運ばれる 速さ（ドット／フレーム） */
const RIDE_SPEED = 3;

/**
 * 主人公が (nx, ny) へ 歩こうと した: うきいわの 線なら 乗る か ヒントを 出して true（tryMove は そこで おわる）。
 */
export function ukiiwaStep(s: FieldScene, d: Facing, nx: number, ny: number): boolean {
  const def = s.map.def;
  if (!def.ukiiwa?.length) return false;
  const u = ukiiwaLaneAt(def, nx, ny);
  if (!u) return false;
  const p = s.player;
  const time = worldEnv().time;
  const ride = ukiiwaRideFrom(def, p.x, p.y, d, time);
  if (ride) { rideRock(s, ride.u, ride.tx, ride.ty, ride.dist); return true; }
  if (s.bumpCooldown === 0) { s.game.audio.sfx('bump'); s.bumpCooldown = 16; }
  const key = `ukiiwa:${u.y}:${u.x0}`;
  if (!s.terrain.hinted.has(key)) {
    s.terrain.hinted.add(key);
    const text = ukiiwaFlow(u, time)
      ? 'うきいわは かぜで むこうへ ながれて いく。\nはんたいの はしから なら のれそうだ。'
      : 'うきいわは いま とまって いる。\nあさと ゆうがたに かぜで ながれる らしい。';
    void s.runner.run(async (sc) => sc.say(text));
  }
  return true;
}

/** 岩に 乗って 向こうの 乗り場まで */
function rideRock(s: FieldScene, u: UkiiwaDef, tx: number, ty: number, dist: number): void {
  const g = s.game;
  const p = s.player;
  void s.runner.run(async () => {
    if (s.riding) dismount(s);
    s.terrain.hideFollower = true;
    s.follow = { ...s.follow, x: p.x, y: p.y, fromX: p.x, fromY: p.y, hidden: true, jump: false };
    g.audio.sfx('jump');
    rides.set(s, u);
    p.facing = tx > p.x ? 'right' : 'left';
    p.x = tx;
    p.y = ty;
    p.progress = dist * TILE;
    p.speed = RIDE_SPEED;
    await new Promise<void>((r) => { p.onDone = r; });
    rides.delete(s);
    g.audio.sfx('thud', { gain: 0.5 });
    await g.wait(6);
    s.terrain.hideFollower = false;
  });
}

// ------------------------------------------------------------ 絵
/** 上昇気流と うきいわ（地面の すぐ 上。人や 木より 下） */
export function drawAir(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number): void {
  const def = s.map.def;
  if (!def.updrafts?.length && !def.ukiiwa?.length) return;
  const env = worldEnv();
  const x0 = Math.floor(-ox / TILE) - 2;
  const x1 = Math.floor((W - ox) / TILE) + 2;
  const y0 = Math.floor(-oy / TILE) - 2;
  const y1 = Math.floor((H - oy) / TILE) + 2;
  for (const u of def.updrafts ?? []) {
    if ((u.when && !envMatches(u.when, env)) || (u.flag && !s.game.save.flags[u.flag])) continue;
    if (u.x + u.w < x0 || u.x > x1 || u.y + u.h < y0 || u.y > y1) continue;
    drawUpdraft(ctx, u.x, u.y, u.w, u.h, ox, oy, frame);
  }
  const riding = rides.get(s);
  for (const u of def.ukiiwa ?? []) {
    if (u.y < y0 || u.y > y1) continue;
    for (const r of ukiiwaRocks(u, env.time, frame)) {
      // 乗っている 線の 待っている 岩は 主人公と いっしょに うごく
      if (riding === u && r.first) continue;
      drawRock(ctx, r.x * TILE + ox, u.y * TILE + oy, frame, Math.round(r.x * 7 + u.y));
    }
  }
  if (riding) {
    const [px, py] = actorPos(s.player);
    drawRock(ctx, px + ox, py + oy, frame, 3);
  }
}

/** 上昇気流: 雲から 上へ のぼる 白い すじ と、くるくる まわる 小さな つぶ */
function drawUpdraft(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ox: number, oy: number, frame: number): void {
  const px = x * TILE + ox;
  const py = y * TILE + oy;
  const pw = w * TILE;
  const ph = h * TILE;
  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py, pw, ph);
  ctx.clip();
  ctx.fillStyle = 'rgba(236,248,255,0.10)';
  ctx.fillRect(px, py, pw, ph);
  const lanes = Math.max(2, Math.round(w * 2.2));
  for (let i = 0; i < lanes; i++) {
    const lx = px + 4 + ((i + hash(x, i, 91) * 0.6) * (pw - 8)) / lanes;
    const len = 16 + Math.floor(hash(x, i, 93) * 20);
    const speed = 1.2 + hash(x, i, 95) * 1.1;
    const period = ph + len + 24;
    const head = ph - (((frame * speed + hash(y, i, 97) * period) % period));
    const sway = Math.sin(frame / 22 + i) * 2;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.62)' : 'rgba(240,250,255,0.34)';
    ctx.fillRect(Math.round(lx + sway), Math.round(py + head), i % 3 === 0 ? 2 : 1, len);
  }
  // うず（小さな つぶが ゆっくり まわりながら 上へ）
  for (let k = 0; k < w * h; k++) {
    const cx = px + (0.2 + hash(k, x, 101) * 0.6) * pw;
    const t = (frame / 60 + hash(k, y, 103)) % 1;
    const cy = py + ph - t * ph;
    const a = frame / 14 + k;
    ctx.fillStyle = `rgba(255,255,255,${(0.75 * Math.sin(t * Math.PI)).toFixed(2)})`;
    ctx.fillRect(Math.round(cx + Math.cos(a) * 5), Math.round(cy + Math.sin(a) * 2), 2, 2);
  }
  ctx.restore();
}

/** うきいわ（1 マスより すこし 大きい 平らな 岩。上に 草、下は とがった 岩はだ。雲に うすい 影） */
export function drawRock(ctx: CanvasRenderingContext2D, sx: number, sy: number, frame: number, seed: number): void {
  const bob = Math.round(Math.sin(frame / 26 + seed) * 1.5);
  const x = Math.round(sx) - 3;
  const y = Math.round(sy) + 8 + bob;
  // 雲の 上の 影
  ctx.fillStyle = 'rgba(90,110,150,0.22)';
  ctx.beginPath();
  ctx.ellipse(x + 19, sy + 30, 16, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // 下の 岩はだ（さかさの 山）
  ctx.fillStyle = '#6c6458';
  ctx.beginPath();
  ctx.moveTo(x, y + 8);
  ctx.lineTo(x + 38, y + 8);
  ctx.lineTo(x + 30, y + 16);
  ctx.lineTo(x + 22, y + 24);
  ctx.lineTo(x + 15, y + 19);
  ctx.lineTo(x + 7, y + 15);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a8070';
  ctx.fillRect(x + 4, y + 9, 26, 3);
  ctx.fillStyle = '#4c463e';
  ctx.fillRect(x + 20, y + 14, 3, 7);
  ctx.fillRect(x + 11, y + 12, 2, 4);
  // 上の 草（だえん）
  ctx.fillStyle = '#5c8a3c';
  ctx.beginPath();
  ctx.ellipse(x + 19, y + 7, 19, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#86b450';
  ctx.beginPath();
  ctx.ellipse(x + 18, y + 6, 16, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b8d878';
  for (let i = 0; i < 5; i++) ctx.fillRect(x + 6 + ((seed * 7 + i * 7) % 26), y + 4 + (i % 2), 2, 1);
}
