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
import { timeOfDay } from '../game/clock';
import { thinIceFrozen } from '../game/ice';
import { surfItem } from '../game/tools';
import type { FieldScene } from './field';
import type { MapData } from './map';
import { blocked } from './fieldMove';
import { hash, SURF, T, TILE, valueNoise } from './tiles';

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
  // うすい こおり（u）は 時間帯で こおる・とける
  const frozen = thinIceFrozen(timeOfDay(s.time.minute));
  const key = tideKey(def, sea, flags, frozen);
  const st = states.get(m);
  if (st && st.key === key && m.over && !entering) return;
  const prev = m.over ?? null;
  m.over = tideOverrides(def, m.w, m.h, sea, flags, frozen);
  states.set(m, { key, prev: entering ? null : prev, since: s.game.frame });
  if (!entering && st) keepPlayerSafe(s);
}

/**
 * マップに 入った ところ（セーブから・出入口から）で 足もとが 潮の 水や どろ なら、
 * うきぐが あれば 水に うき、なければ 近くの かわいた マスへ だまって うつす（loadMap が surfing を きめた あとに よぶ）
 */
export function landOnTide(s: FieldScene): void {
  const p = s.player;
  const t = s.map.over?.get(p.y * s.map.w + p.x);
  if (t !== T.WATER && t !== T.VOID) return;
  if (t === T.WATER && surfItem(s.game.save)) { s.surfing = true; return; }
  s.surfing = false;
  const spot = nearestDry(s);
  if (!spot) return;
  p.x = spot.x;
  p.y = spot.y;
  s.game.save.player.x = spot.x;
  s.game.save.player.y = spot.y;
}

/** 足もとが 水に しずんだ／どろに なった ときの 手あて */
function keepPlayerSafe(s: FieldScene): void {
  const p = s.player;
  const t = s.map.over?.get(p.y * s.map.w + p.x);
  // うすい こおりの 上（こおりが とけた）は ことばを かえる
  const ice = s.map.def.tides ? tideKind(s.map.def.tides, p.x, p.y) === 'u' : false;
  if (t === undefined) {
    // もとの 地面に もどった（水が ひいた）。なみのり中なら おりる
    if (s.surfing && !SURF.has(s.map.tiles[p.y * s.map.w + p.x])) s.surfing = false;
    return;
  }
  if (t === T.WATER) {
    if (s.surfing) return;
    if (surfItem(s.game.save)) {
      s.surfing = true;
      notify(s, ice ? 'あしもとの こおりが とけた！\nうきぐで みずに うかんだ。' : 'しおが みちて きた！\nうきぐで みずに うかんだ。');
      return;
    }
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
  notify(s, ice ? 'あしもとの こおりが とけて きた！\nあわてて きしへ あがった。'
    : t === T.WATER ? 'しおが みちて きた！\nあわてて かわいた ところへ あがった。' : 'しおが ひいて どろに なった！\nあわてて かたい ところへ あがった。');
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
    ctx.fillStyle = 'rgba(60,84,52,0.1)';
    ctx.fill();
  }
  for (let y = ty0; y <= ty1; y++) {
    for (let x = tx0; x <= tx1; x++) {
      const k = def.layer[y]?.[x];
      if (k !== 'f' && k !== 'c' && k !== 'r' && k !== 's' && k !== 'u') continue;
      const o = over.get(y * mp.w + x);
      const sx = x * TILE + ox;
      const sy = y * TILE + oy;
      // うすい こおり: とけて いれば 水の ふちに 白い こおりの かけら、こおって いれば ひびの ある うすい こおり
      if (k === 'u') {
        if (water(x, y)) iceRim(ctx, sx, sy, x, y, frame, water);
        else thinIce(ctx, sx, sy, x, y);
        continue;
      }
      if (water(x, y)) {
        // 岸: 水で ない となりの 辺に ぬれた 土の ふちと とぎれとぎれの あわ
        const fo = (frame >> 5) % 2;
        const edges: [boolean, number, number, number, number][] = [
          [!water(x, y - 1), sx, sy, TILE, 0], [!water(x, y + 1), sx, sy + TILE, TILE, 0],
          [!water(x - 1, y), sx, sy, 0, TILE], [!water(x + 1, y), sx + TILE, sy, 0, TILE],
        ];
        edges.forEach(([on, ex, ey, ew, eh], i) => {
          if (!on) return;
          const inX = i === 2 ? 1 : i === 3 ? -1 : 0;
          const inY = i === 0 ? 1 : i === 1 ? -1 : 0;
          // ぬれた 土の ふち（3 ドット）
          ctx.fillStyle = 'rgba(58,44,28,0.75)';
          if (ew) ctx.fillRect(ex, inY > 0 ? ey : ey - 3, ew, 3);
          else ctx.fillRect(inX > 0 ? ex : ex - 3, ey, 3, eh);
          // あわ（4 つに わけて、ところどころ）
          ctx.fillStyle = 'rgba(232,242,228,0.6)';
          for (let k = 0; k < 4; k++) {
            if (hash(x * 4 + k, y * 4 + i, 83 + fo) < 0.35) continue;
            const len = 5 + Math.floor(hash(x * 4 + k, y * 4 + i, 87) * 3);
            if (ew) ctx.fillRect(ex + k * 8, inY > 0 ? ey + 3 + fo : ey - 5 - fo, len, 2);
            else ctx.fillRect(inX > 0 ? ex + 3 + fo : ex - 5 - fo, ey + k * 8, 2, len);
          }
        });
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
  // 地の 色は 大きな むらで ゆらす（マスごとの 模様に 見えない ように）
  const v = valueNoise(x * TILE, y * TILE, 5 * TILE, 71);
  ctx.fillStyle = v < 0.38 ? '#382b1f' : v < 0.62 ? '#3e3022' : '#463626';
  ctx.fillRect(sx, sy, TILE, TILE);
  // こまかい つぶ（明るい・暗い）
  for (let i = 0; i < 7; i++) {
    const px = sx + Math.floor(hash(x, y, 10 + i) * 30);
    const py = sy + Math.floor(hash(x, y, 20 + i) * 30);
    ctx.fillStyle = i % 2 ? 'rgba(90,72,50,0.55)' : 'rgba(30,22,14,0.5)';
    ctx.fillRect(px, py, 2 + Math.floor(hash(x, y, 30 + i) * 3), 1 + (i % 2));
  }
  // ぬれた すじ（よこに ながい つや）
  ctx.fillStyle = 'rgba(140,150,150,0.14)';
  for (let i = 0; i < 2; i++) {
    const py = sy + 6 + Math.floor(hash(x, y, 35 + i) * 20);
    const px = sx + Math.floor(hash(x, y, 37 + i) * 14);
    ctx.fillRect(px, py, 8 + Math.floor(hash(x, y, 39 + i) * 12), 1);
  }
  // 水たまり（あつまって ある 所だけ。空の いろを うつす）
  const pool = valueNoise(x * TILE, y * TILE, 3 * TILE, 72);
  if (pool > 0.58) {
    const r = pool > 0.7 ? 10 : 6;
    const px = sx + 8 + Math.floor(hash(x, y, 41) * 14);
    const py = sy + 8 + Math.floor(hash(x, y, 42) * 14);
    ctx.fillStyle = 'rgba(28,22,16,0.6)';
    ctx.beginPath(); ctx.ellipse(px, py + 1, r + 1, r * 0.42 + 1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(122,150,164,0.6)';
    ctx.beginPath(); ctx.ellipse(px, py, r, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(225,236,238,0.55)';
    ctx.fillRect(px - r + 3, py - 1, Math.max(2, r - 2), 1);
  }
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

/** とけた うすい こおりの ふち（水で ない となりの 辺に のこる 白い こおりと、ういて ゆれる かけら） */
function iceRim(ctx: CanvasRenderingContext2D, sx: number, sy: number, x: number, y: number, frame: number,
  water: (x: number, y: number) => boolean): void {
  const edges: [boolean, number, number, number, number][] = [
    [!water(x, y - 1), sx, sy, TILE, 3], [!water(x, y + 1), sx, sy + TILE - 3, TILE, 3],
    [!water(x - 1, y), sx, sy, 3, TILE], [!water(x + 1, y), sx + TILE - 3, sy, 3, TILE],
  ];
  for (const [on, ex, ey, ew, eh] of edges) {
    if (!on) continue;
    ctx.fillStyle = 'rgba(236,246,255,0.85)';
    ctx.fillRect(ex, ey, ew, eh);
    ctx.fillStyle = 'rgba(150,190,220,0.7)';
    if (ew > eh) ctx.fillRect(ex, ey === sy ? ey + eh : ey - 1, ew, 1);
    else ctx.fillRect(ex === sx ? ex + ew : ex - 1, ey, 1, eh);
  }
  // ういて いる こおりの かけら（ゆっくり ゆれる）
  if (hash(x, y, 101) < 0.45) {
    const bob = Math.round(Math.sin(frame / 40 + x * 1.3 + y) * 1.5);
    const fx = sx + 6 + Math.floor(hash(x, y, 103) * 16) + bob;
    const fy = sy + 8 + Math.floor(hash(x, y, 105) * 14);
    const fw = 5 + Math.floor(hash(x, y, 107) * 6);
    ctx.fillStyle = 'rgba(40,80,110,0.35)';
    ctx.fillRect(fx + 1, fy + 2, fw, 3);
    ctx.fillStyle = 'rgba(232,244,255,0.9)';
    ctx.fillRect(fx, fy, fw, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(fx + 1, fy, Math.max(2, fw - 3), 1);
  }
}

/** こおった うすい こおり（あつい こおりより 青く くらく、白い ひびが はしる） */
function thinIce(ctx: CanvasRenderingContext2D, sx: number, sy: number, x: number, y: number): void {
  ctx.fillStyle = 'rgba(40,90,140,0.28)';
  ctx.fillRect(sx, sy, TILE, TILE);
  // した の 水が すけて 見える むら
  const v = valueNoise(x * TILE, y * TILE, 3 * TILE, 111);
  if (v > 0.55) { ctx.fillStyle = 'rgba(20,60,110,0.18)'; ctx.fillRect(sx, sy, TILE, TILE); }
  ctx.strokeStyle = 'rgba(240,250,255,0.75)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 2; i++) {
    const ax = sx + 2 + Math.floor(hash(x, y, 113 + i) * 28);
    const ay = sy + 2 + Math.floor(hash(x, y, 117 + i) * 28);
    const bx = ax + Math.round((hash(x, y, 121 + i) - 0.5) * 22);
    const by = ay + Math.round((hash(x, y, 125 + i) - 0.5) * 22);
    ctx.moveTo(ax + 0.5, ay + 0.5);
    ctx.lineTo(bx + 0.5, by + 0.5);
    ctx.lineTo(bx + Math.round((hash(x, y, 129 + i) - 0.5) * 10) + 0.5, by + 6.5);
  }
  ctx.stroke();
}

/** 潮の 層の 文字（テストや 開発用） */
export function tideKindAt(s: FieldScene, x: number, y: number): string | null {
  const def = s.map.def.tides;
  return def ? tideKind(def, x, y) : null;
}
