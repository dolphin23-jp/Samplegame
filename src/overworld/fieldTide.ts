/**
 * フィールドの 潮と 水位（game/tide.ts の きまりを マップに あてる）。
 *  - syncTide: マップを 読んだ とき・毎フレーム（fieldTime.ts の syncFieldTime から）。海の 潮か 四角の フラグが
 *    かわったら MapData.over を 作りなおす。主人公の 足もとが 歩けなく なったら いちばん 近い 歩ける マスへ うつす
 *    （取り残さない。WORLD.md §3.3）。
 *  - drawTides: 地面の すぐ 上に 水・どろ・うきあし・とびいしを 重ねて 描く（地面の 絵は 潮を 見ずに 焼くので）。
 *    潮が かわる ときは 1 秒ほどで なめらかに 入れかえる。
 */
import { H, W } from '../engine/screen';
import { seaTide, tideKey, tideOverrides, tideKind } from '../game/tide';
import { surfItem } from '../game/tools';
import type { FieldScene } from './field';
import type { MapData } from './map';
import { blocked } from './fieldMove';
import { hash, SURF, T, TILE } from './tiles';

interface TideState {
  key: string;
  /** 前の 上書き（入れかえの あいだ うすく 描く） */
  prev: Map<number, number> | null;
  /** 入れかえを はじめた フレーム */
  since: number;
}

const states = new WeakMap<MapData, TideState>();
const FADE = 60;

/** 潮を あわせる（entering: マップに 入った ところ。入れかえの 絵と 知らせを しない） */
export function syncTide(s: FieldScene, entering = false): void {
  const m = s.map;
  if (!m) return;
  const def = m.def.tides;
  if (!def) { m.over = undefined; return; }
  const flags = s.game.save.flags;
  const sea = seaTide(s.time.minute, s.weather);
  const key = tideKey(def, sea, flags);
  const st = states.get(m);
  if (st && st.key === key && m.over && !entering) return;
  const prev = m.over ?? null;
  m.over = tideOverrides(def, m.w, m.h, sea, flags);
  states.set(m, { key, prev: entering ? null : prev, since: s.game.frame });
  if (!entering && st) keepPlayerSafe(s);
}

/** 足もとが 水に しずんだ／どろに なった ときの 手あて */
function keepPlayerSafe(s: FieldScene): void {
  const p = s.player;
  const t = s.map.over?.get(p.y * s.map.w + p.x);
  if (t === undefined) {
    // もとの 地面に もどった（水が ひいた）。なみのり中なら おりる
    if (s.surfing && !SURF.has(s.map.tiles[p.y * s.map.w + p.x])) s.surfing = false;
    return;
  }
  if (t === T.WATER) {
    if (s.surfing) return;
    if (surfItem(s.game.save)) { s.surfing = true; notify(s, 'しおが みちて きた！\nうきぐで みずに うかんだ。'); return; }
  } else if (t !== T.VOID) {
    if (s.surfing) s.surfing = false;
    return;
  }
  // いちばん 近い 歩ける マスへ
  const spot = nearestDry(s);
  if (spot) {
    s.surfing = false;
    p.x = spot.x;
    p.y = spot.y;
    p.progress = 0;
    p.path = [];
    s.game.save.player.x = spot.x;
    s.game.save.player.y = spot.y;
  }
  notify(s, t === T.WATER ? 'しおが みちて きた！\nあわてて かわいた ところへ あがった。' : 'しおが ひいて どろに なった！\nあわてて かたい ところへ あがった。');
}

function notify(s: FieldScene, text: string): void {
  if (s.runner.running) return;
  void s.runner.run(async (c) => { await c.say(text); });
}

/** 主人公から いちばん 近い 歩ける マス（となりから ひろげて さがす） */
function nearestDry(s: FieldScene): { x: number; y: number } | null {
  const mp = s.map;
  const def = mp.def.tides!;
  const p = s.player;
  const seen = new Uint8Array(mp.w * mp.h);
  const q: number[] = [p.y * mp.w + p.x];
  seen[q[0]] = 1;
  const wasSurf = s.surfing;
  s.surfing = false;
  try {
    for (let i = 0; i < q.length; i++) {
      const x = q[i] % mp.w;
      const y = (q[i] / mp.w) | 0;
      if (i > 0 && !blocked(s, x, y, p)) return { x, y };
      // 潮の マスと 歩ける マスだけを つたって さがす（ふかい 水の むこうの 行けない 島には おろさない）
      if (i > 0 && !tideKind(def, x, y)) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= mp.w || ny >= mp.h) continue;
        const k = ny * mp.w + nx;
        if (seen[k]) continue;
        seen[k] = 1;
        if (!tideKind(def, nx, ny) && blocked(s, nx, ny, p)) continue;
        q.push(k);
      }
    }
  } finally {
    s.surfing = wasSurf;
  }
  return null;
}

// ------------------------------------------------------------ 描く
let waterPat: { img: CanvasImageSource; pat: CanvasPattern } | null = null;

function pattern(ctx: CanvasRenderingContext2D, img: CanvasImageSource): CanvasPattern | null {
  if (waterPat && waterPat.img === img) return waterPat.pat;
  const pat = ctx.createPattern(img, 'repeat');
  if (!pat) return null;
  waterPat = { img, pat };
  return pat;
}

/** 地面の すぐ 上に 潮の マスを 描く */
export function drawTides(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number): void {
  const mp = s.map;
  const def = mp.def.tides;
  if (!def || !mp.over) return;
  const st = states.get(mp);
  const t = st && st.prev ? Math.min(1, (frame - st.since) / FADE) : 1;
  if (st && t >= 1) st.prev = null;
  const tx0 = Math.max(0, Math.floor(-ox / TILE) - 1);
  const ty0 = Math.max(0, Math.floor(-oy / TILE) - 1);
  const tx1 = Math.min(mp.w - 1, Math.floor((W - ox) / TILE) + 1);
  const ty1 = Math.min(mp.h - 1, Math.floor((H - oy) / TILE) + 1);
  if (st?.prev && t < 1) drawLayer(s, ctx, st.prev, 1 - t, tx0, ty0, tx1, ty1, ox, oy, frame);
  drawLayer(s, ctx, mp.over, t, tx0, ty0, tx1, ty1, ox, oy, frame);
}

function drawLayer(s: FieldScene, ctx: CanvasRenderingContext2D, over: Map<number, number>, alpha: number,
  tx0: number, ty0: number, tx1: number, ty1: number, ox: number, oy: number, frame: number): void {
  const mp = s.map;
  const def = mp.def.tides!;
  const water = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= mp.w || y >= mp.h) return false;
    const o = over.get(y * mp.w + x);
    if (o === T.WATER || o === T.PATH) return true;
    // とびいしの まわりも 水（とびいしの マス そのものは 水の 上の 石）
    return def.layer[y]?.[x] === 's' && isHigh(over, mp, x, y);
  };
  ctx.save();
  ctx.globalAlpha = alpha;
  // 水（ゆれる 水の 絵を マスの 形で 切り抜く）
  const pat = s.art ? pattern(ctx, s.art.water) : null;
  ctx.beginPath();
  let any = false;
  for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
    if (!water(x, y)) continue;
    ctx.rect(x * TILE + ox, y * TILE + oy, TILE, TILE);
    any = true;
  }
  if (any && pat) {
    ctx.save();
    ctx.clip();
    const wx = Math.round(Math.sin(frame / 70) * 3);
    const wy = Math.round(Math.cos(frame / 93) * 2);
    ctx.translate(ox + wx, oy + wy);
    ctx.fillStyle = pat;
    ctx.fillRect(-ox - wx, -oy - wy, W, H);
    ctx.restore();
    // にごった ぬまの 水の 色
    ctx.fillStyle = 'rgba(70,96,60,0.22)';
    ctx.fill();
  }
  for (let y = ty0; y <= ty1; y++) {
    for (let x = tx0; x <= tx1; x++) {
      const k = def.layer[y]?.[x];
      if (k !== 'f' && k !== 'c' && k !== 'r' && k !== 's') continue;
      const o = over.get(y * mp.w + x);
      const sx = x * TILE + ox;
      const sy = y * TILE + oy;
      if (water(x, y)) {
        // 岸の あわ（水で ない となりの 辺）
        ctx.fillStyle = 'rgba(236,244,226,0.55)';
        const fo = (frame >> 5) % 2;
        if (!water(x, y - 1)) ctx.fillRect(sx, sy + fo, TILE, 2);
        if (!water(x, y + 1)) ctx.fillRect(sx, sy + TILE - 2 - fo, TILE, 2);
        if (!water(x - 1, y)) ctx.fillRect(sx + fo, sy, 2, TILE);
        if (!water(x + 1, y)) ctx.fillRect(sx + TILE - 2 - fo, sy, 2, TILE);
        // きらめき
        const ph = (frame / 6 + hash(x, y, 81) * 64) % 64;
        if (ph < 4) { ctx.fillStyle = '#f4fcff'; ctx.fillRect(sx + 4 + Math.floor(hash(x, y, 91) * 24), sy + 6 + Math.floor(hash(x, y, 96) * 20), 2, 1); }
      }
      if (k === 's') { stone(ctx, sx, sy, x, y); continue; }
      if (o === T.VOID) mud(ctx, sx, sy, x, y, k === 'r');
      else if (o === T.PATH) raft(ctx, sx, sy, x, y, frame, true);
      else if (o === T.DIRT) { dryMud(ctx, sx, sy, x, y); if (k === 'r') raft(ctx, sx, sy, x, y, frame, false); }
    }
  }
  ctx.restore();
}

function isHigh(over: Map<number, number>, mp: MapData, x: number, y: number): boolean {
  // とびいしは 4 方の どこかが 水なら 水の 上
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const o = over.get((y + dy) * mp.w + (x + dx));
    if (x + dx >= 0 && x + dx < mp.w && (o === T.WATER || o === T.PATH)) return true;
  }
  return false;
}

/** ふかい どろ（ひきしおの みおすじ。ぬれて ひかる） */
function mud(ctx: CanvasRenderingContext2D, sx: number, sy: number, x: number, y: number, reeds: boolean): void {
  ctx.fillStyle = '#3e3022';
  ctx.fillRect(sx, sy, TILE, TILE);
  ctx.fillStyle = '#4c3c2a';
  for (let i = 0; i < 5; i++) {
    const px = sx + Math.floor(hash(x, y, 10 + i) * 26);
    const py = sy + Math.floor(hash(x, y, 20 + i) * 28);
    ctx.fillRect(px, py, 4 + Math.floor(hash(x, y, 30 + i) * 6), 2);
  }
  // 水たまりの ひかり
  ctx.fillStyle = 'rgba(150,176,186,0.45)';
  const px = sx + 6 + Math.floor(hash(x, y, 41) * 16);
  const py = sy + 8 + Math.floor(hash(x, y, 42) * 14);
  ctx.beginPath(); ctx.ellipse(px, py, 5, 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(230,240,240,0.5)';
  ctx.fillRect(px - 2, py - 1, 2, 1);
  if (reeds) {
    // どろに よこたわる うきあし
    ctx.fillStyle = '#6a6030';
    for (let i = 0; i < 4; i++) ctx.fillRect(sx + 2, sy + 9 + i * 4, TILE - 4, 2);
    ctx.fillStyle = 'rgba(40,30,20,0.6)';
    ctx.fillRect(sx + 2, sy + 24, TILE - 4, 2);
  }
}

/** ひあがった どろ（ひびわれ） */
function dryMud(ctx: CanvasRenderingContext2D, sx: number, sy: number, x: number, y: number): void {
  ctx.fillStyle = '#8a7250';
  ctx.fillRect(sx, sy, TILE, TILE);
  ctx.strokeStyle = 'rgba(70,52,34,0.7)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const ax = sx + Math.floor(hash(x, y, 50 + i) * TILE);
    const ay = sy + Math.floor(hash(x, y, 55 + i) * TILE);
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + (hash(x, y, 60 + i) - 0.5) * 16, ay + (hash(x, y, 65 + i) - 0.5) * 16);
  }
  ctx.stroke();
}

/** うきあしの いかだ（みちしおで 浮く。ゆらゆら） */
function raft(ctx: CanvasRenderingContext2D, sx: number, sy: number, x: number, y: number, frame: number, floating: boolean): void {
  const bob = floating ? Math.round(Math.sin(frame / 24 + x * 0.9 + y * 0.6)) : 0;
  const top = sy + 3 + bob;
  ctx.fillStyle = 'rgba(20,30,20,0.35)';
  ctx.fillRect(sx + 1, top + 4, TILE - 2, TILE - 6);
  ctx.fillStyle = '#5a4a22';
  ctx.fillRect(sx + 1, top, TILE - 2, TILE - 6);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#c8b46a' : '#b09a50';
    ctx.fillRect(sx + 2, top + 1 + i * 4, TILE - 4, 3);
    ctx.fillStyle = '#e0d090';
    ctx.fillRect(sx + 3 + Math.floor(hash(x, y, 70 + i) * 20), top + 1 + i * 4, 4, 1);
  }
  // しばった なわ
  ctx.fillStyle = '#4a3418';
  ctx.fillRect(sx + 8, top, 2, TILE - 6);
  ctx.fillRect(sx + 22, top, 2, TILE - 6);
}

/** とびいし（いつも 歩ける ひらたい 岩） */
function stone(ctx: CanvasRenderingContext2D, sx: number, sy: number, x: number, y: number): void {
  const cx = sx + 16 + Math.floor((hash(x, y, 3) - 0.5) * 4);
  const cy = sy + 17;
  ctx.fillStyle = 'rgba(20,30,30,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 3, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6a6660';
  ctx.beginPath(); ctx.ellipse(cx, cy, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9c968c';
  ctx.beginPath(); ctx.ellipse(cx - 1, cy - 2, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(96,140,70,0.7)';
  ctx.fillRect(cx - 6, cy - 5, 4, 1);
  ctx.fillRect(cx + 3, cy - 3, 3, 1);
}

/** 潮の 層の 文字（テストや 開発用） */
export function tideKindAt(s: FieldScene, x: number, y: number): string | null {
  const def = s.map.def.tides;
  return def ? tideKind(def, x, y) : null;
}
