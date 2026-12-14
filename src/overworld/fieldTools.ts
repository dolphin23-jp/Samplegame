/**
 * 調査道具の 地形を フィールドに つなぐ所（きまりは game/tools.ts、絵は terrainArt.ts）:
 *  - 当たり判定: 切った しげみ・こわした いわ・ひらいた 門は 通れる。やわらかい すな・ふかい ゆきは 乗っている ときだけ。
 *  - 歩いて ぶつかった: つたの かべを のぼる・のぼり場で 1 段 上がる・道具が ないときの ヒント（同じ マスは マップに いる 間 1 回）。
 *  - A で 調べた: 切る・こわす・のぼる・門を ひらく・とびだし台から 滑空・もぐる／うきあがる・ヒント。
 * 切った しげみ・こわした いわは マップを 読みなおすと もどる（terrain.cleared は loadMap で からにする）。
 */
import type { Facing } from '../save/save';
import { hasItem } from '../game/state';
import {
  diveAt, fromInside, gateAt, gateFlag, glideFrom, hasToolFor, RIDE_HINT, rockDrop, rockSeed, seededRandom, terrainKind,
  TOOL, TOOL_HINT, type TerrainKind, vineTop,
} from '../game/tools';
import type { DiveDef } from '../world/types';
import { getMapDef } from '../world/maps';
import type { FieldScene } from './field';
import { type Actor, DIRS } from './fieldActor';
import { tileAt } from './map';
import { SURF, T, TILE } from './tiles';
import { dismount } from './fieldRide';
import { worldEnv } from '../game/weather';

/** はじけとぶ 絵（切った 葉・いわの かけら・あわ など）。時間（フレーム）だけで 形が きまる */
export interface TerrainFx {
  kind: 'slash' | 'leaves' | 'rubble' | 'dust' | 'bubbles' | 'splash' | 'land';
  /** マスの 左上（マップの ドット） */
  x: number;
  y: number;
  t0: number;
  dur: number;
  seed: number;
}

/** フィールドの その場の 地形の 状態（FieldScene.terrain） */
export interface TerrainField {
  /** 切った しげみ・こわした いわ（マスの 番号 y*w+x）。マップを 読みなおすと からに なる */
  cleared: Set<number>;
  /** ぶつかって ヒントを 出した マス（マップに いる 間は 1 回だけ） */
  hinted: Set<string>;
  fx: TerrainFx[];
  /** つれあるきを かくしておく（のぼる・滑空・もぐる 間） */
  hideFollower: boolean;
  /** こわす 前に ゆれている いわ */
  wobble: { idx: number; t0: number } | null;
  /** 門の ひらく 途中 */
  gateAnim: { idx: number; t0: number } | null;
  /** 滑空（t0 から unfurl フレームは ほを ひろげる、そのあと 着地点まで） */
  glide: { t0: number; unfurl: number; dist: number; facing: Facing } | null;
  /** もぐる（down）・うきあがって きた（up）とちゅう */
  sink: { t0: number; dur: number; mode: 'down' | 'up' } | null;
  /** つたを のぼっている */
  climbing: boolean;
  /** いまの マップに 道具の 地形が あるか（無ければ 描画で マスを 見ない） */
  any: boolean;
}

export function newTerrainField(): TerrainField {
  return {
    cleared: new Set(), hinted: new Set(), fx: [], hideFollower: false, wobble: null, gateAnim: null, glide: null, sink: null,
    climbing: false, any: false,
  };
}

/** マップを 読みこんだ: 切った しげみ・こわした いわは もどる */
export function resetTerrain(s: FieldScene): void {
  const t = s.terrain;
  t.cleared.clear();
  t.hinted.clear();
  t.fx = [];
  t.wobble = null;
  t.gateAnim = null;
  t.glide = null;
  t.climbing = false;
  const def = s.map.def;
  t.any = !!(def.dives?.length || def.glides?.length || def.gates?.length || def.underwater) || s.map.tiles.some((v) => v >= T.THORN);
}

export function addFx(s: FieldScene, kind: TerrainFx['kind'], tx: number, ty: number, dur: number): void {
  const t0 = s.game.frame;
  s.terrain.fx = s.terrain.fx.filter((f) => t0 - f.t0 < f.dur);
  s.terrain.fx.push({ kind, x: tx * TILE, y: ty * TILE, t0, dur, seed: (tx * 73856093) ^ (ty * 19349663) ^ t0 });
}

/** 切った しげみ・こわした いわ・ひらいた 門なら true（そこは 地面として 通れる） */
export function terrainOpenAt(s: FieldScene, x: number, y: number, t = tileAt(s.map, x, y)): boolean {
  if (t === T.THORN || t === T.CRACKED) return s.terrain.cleared.has(y * s.map.w + x);
  if (t === T.GATE) return !!s.game.save.flags[gateFlag(s.map.id, x, y)];
  return false;
}

/** つれあるきを 出さない（乗っている・水の上・のぼる／滑空／もぐる 間） */
export function followerHidden(s: FieldScene): boolean {
  return s.surfing || s.riding || s.terrain.hideFollower;
}

/** つれあるきを すぐ 主人公の 足もとに かくす */
function tuckFollower(s: FieldScene): void {
  const p = s.player;
  s.terrain.hideFollower = true;
  s.follow = { ...s.follow, x: p.x, y: p.y, fromX: p.x, fromY: p.y, hidden: true, jump: false };
}

/** 主人公の 1 歩（progress）が おわるのを 待つ */
function stepDone(p: Actor): Promise<void> {
  return new Promise((r) => { p.onDone = r; });
}

// ------------------------------------------------------------ 歩いて ぶつかった
/** 主人公が (nx, ny) へ 歩こうと した。道具の 地形で なにか したら true（tryMove は そこで おわる） */
export function toolStep(s: FieldScene, d: Facing, nx: number, ny: number): boolean {
  const t = tileAt(s.map, nx, ny);
  const kind = terrainKind(t);
  if (!kind || kind === 'glide') return false;
  const p = s.player;
  const save = s.game.save;
  switch (kind) {
    case 'climb': {
      // のぼり場: 下から 上へ 1 段（2 マス）。上からは 段差と おなじく とびおりる
      const ty = d === 'up' ? ny - 1 : d === 'down' ? ny + 1 : -1;
      if (ty >= 0 && !s.blocked(nx, ty, p)) { hop(s, d, nx, ty); return true; }
      bump(s);
      return true;
    }
    case 'vine': {
      if (d === 'up' && hasItem(save, TOOL.climb)) {
        const top = vineTop((x, y) => tileAt(s.map, x, y), p.x, p.y);
        if (top && !s.blocked(top.x, top.y, p)) { climbVine(s, top.vines); return true; }
      }
      bumpHint(s, `${nx},${ny}`, hasItem(save, TOOL.climb) ? null : TOOL_HINT.vine);
      return true;
    }
    case 'softsand':
    case 'deepsnow':
      if (s.riding) return false;
      bumpHint(s, kind, rideHint(s, kind));
      return true;
    case 'gate': {
      if (terrainOpenAt(s, nx, ny, t)) return false;
      const g = gateAt(s.map.def, nx, ny);
      bumpHint(s, `${nx},${ny}`, g && fromInside(g, p.x, p.y, d) ? null : TOOL_HINT.gate);
      return true;
    }
    default:
      if (terrainOpenAt(s, nx, ny, t)) return false;
      bumpHint(s, `${nx},${ny}`, hasToolFor(save, kind) ? null : TOOL_HINT[kind]);
      return true;
  }
}

function bump(s: FieldScene): void {
  if (s.bumpCooldown === 0) { s.game.audio.sfx('bump'); s.bumpCooldown = 16; }
}

/** やわらかい すな・ふかい ゆきの ヒント（のりくらを もっていれば 乗れば わたれると 言う） */
function rideHint(s: FieldScene, kind: 'softsand' | 'deepsnow'): string {
  return hasItem(s.game.save, TOOL.ride) ? `${TOOL_HINT[kind].split('\n')[0]}\n${RIDE_HINT}` : TOOL_HINT[kind];
}

/** ぶつかった 音と、はじめての 所（key。マスか 地形の 種類）なら ヒント */
function bumpHint(s: FieldScene, key: string, text: string | null): void {
  if (!text || s.terrain.hinted.has(key)) { bump(s); return; }
  if (s.bumpCooldown > 0) return;
  s.terrain.hinted.add(key);
  s.game.audio.sfx('bump');
  s.bumpCooldown = 16;
  void s.runner.run(async (sc) => {
    await sc.say(text);
    s.bumpCooldown = 30;
  });
}

/** のぼり場を ぴょんと 2 マス（上へ のぼる・下へ とびおりる） */
function hop(s: FieldScene, d: Facing, x: number, y: number): void {
  const p = s.player;
  s.game.audio.sfx('jump');
  p.facing = d;
  p.x = x;
  p.y = y;
  p.progress = TILE * 2;
  p.speed = 4;
  p.jump = 16;
  p.step = p.step ? 0 : 1;
}

// ------------------------------------------------------------ A で 調べた
/** 道具の 地形を 調べた（(tx, ty) は 前の マス）。なにか したら true */
export function toolInteract(s: FieldScene, tx: number, ty: number): boolean {
  const p = s.player;
  const def = s.map.def;
  const save = s.game.save;
  // 立っている 所: うきあがる 所・もぐれる ふち（水の上）・とびだし台
  const here = diveAt(def, p.x, p.y);
  if (here && (here.up || s.surfing)) { diveOrSurface(s, here, false); return true; }
  if (tileAt(s.map, p.x, p.y) === T.GLIDE) {
    const gl = glideFrom(def, p.x, p.y, p.facing, worldEnv(), save.flags);
    if (gl) {
      if (!hasItem(save, TOOL.glide)) say(s, TOOL_HINT.glide);
      // 着く ところが ない（のぼりかぜが ふいて いない など）ときは とばない
      else if (s.blocked(gl.tx, gl.ty, p)) say(s, GLIDE_SHORT);
      else glide(s, gl.tx, gl.ty, gl.dist);
      return true;
    }
  }
  // 前の マス
  const front = diveAt(def, tx, ty);
  if (front?.up) { diveOrSurface(s, front, true); return true; }
  if (front && hasItem(save, TOOL.dive)) { diveOrSurface(s, front, true); return true; }
  const t = tileAt(s.map, tx, ty);
  const kind = terrainKind(t);
  if (!kind || terrainOpenAt(s, tx, ty, t)) return false;
  const has = hasToolFor(save, kind);
  switch (kind) {
    case 'thorn': if (has) cutBush(s, tx, ty); else say(s, TOOL_HINT.thorn); return true;
    case 'cracked': if (has) smashRock(s, tx, ty); else say(s, TOOL_HINT.cracked); return true;
    case 'vine':
      if (!has) say(s, TOOL_HINT.vine);
      else if (p.facing === 'up') {
        const top = vineTop((x, y) => tileAt(s.map, x, y), p.x, p.y);
        if (top && !s.blocked(top.x, top.y, p)) climbVine(s, top.vines);
        else say(s, 'つたの かべだ。\nここからは のぼれない。');
      } else say(s, 'つたの かべだ。\nしたから うえへ あるけば のぼれそうだ。');
      return true;
    case 'softsand':
    case 'deepsnow':
      if (s.riding) return false;
      say(s, rideHint(s, kind));
      return true;
    case 'gate': {
      const g = gateAt(def, tx, ty);
      if (g && fromInside(g, p.x, p.y, p.facing)) openGate(s, tx, ty);
      else say(s, TOOL_HINT.gate);
      return true;
    }
    case 'climb': say(s, TOOL_HINT.climb); return true;
    case 'glide':
      say(s, has ? 'とびだしだいだ。\nうえに たって とびたい ほうを むいて しらべよう。' : TOOL_HINT.glide);
      return true;
    default: return false;
  }
}

/** タッチで その マスを タップした ときに、となりまで 行って 調べるか（道具の 地形・もぐれる ふち・とびだし台の 先） */
export function touchInteracts(s: FieldScene, tx: number, ty: number): boolean {
  const t = tileAt(s.map, tx, ty);
  if (terrainKind(t) && !terrainOpenAt(s, tx, ty, t)) return true;
  if (diveAt(s.map.def, tx, ty)) return true;
  return (s.map.def.glides ?? []).some((g) => {
    const [dx, dy] = DIRS[g.facing];
    return g.x + dx === tx && g.y + dy === ty;
  });
}

/** とびだし台から とんでも むこうに とどかない とき */
const GLIDE_SHORT = 'いまの かぜでは むこうまで\nとどきそうに ない……。';

function say(s: FieldScene, text: string): void {
  void s.runner.run(async (sc) => sc.say(text));
}

// ------------------------------------------------------------ 道具の うごき
/** やぶきりナタ: つれあるきと いっしょに 切りはらう */
function cutBush(s: FieldScene, tx: number, ty: number): void {
  const g = s.game;
  void s.runner.run(async () => {
    s.followPop = 1;
    g.audio.sfx('whoosh');
    addFx(s, 'slash', tx, ty, 14);
    await g.wait(9);
    s.terrain.cleared.add(ty * s.map.w + tx);
    g.audio.sfx('grass');
    addFx(s, 'leaves', tx, ty, 30);
    await g.wait(10);
  });
}

/** いわわりづち: ゆらして くだく。たまに 道具が 出る */
function smashRock(s: FieldScene, tx: number, ty: number): void {
  const g = s.game;
  const idx = ty * s.map.w + tx;
  void s.runner.run(async (sc) => {
    s.terrain.wobble = { idx, t0: g.frame };
    g.audio.sfx('thud');
    await g.wait(16);
    s.terrain.wobble = null;
    s.terrain.cleared.add(idx);
    g.audio.sfx('crack');
    s.shake(8);
    addFx(s, 'rubble', tx, ty, 34);
    addFx(s, 'dust', tx, ty, 34);
    await g.wait(20);
    const item = rockDrop(seededRandom(rockSeed(s.map.id, tx, ty, Math.floor(g.save.playSeconds * 60))));
    if (item) {
      await sc.say('くだけた いわの なかに なにか ある！');
      await sc.give(item);
    }
  });
}

/** よじのぼりづな: つたの かべを のぼって、てっぺんで ぴょんと 上の 段へ */
function climbVine(s: FieldScene, vines: number): void {
  const g = s.game;
  const p = s.player;
  void s.runner.run(async () => {
    if (s.riding) dismount(s);
    tuckFollower(s);
    s.terrain.climbing = true;
    p.facing = 'up';
    for (let i = 0; i < vines; i++) {
      p.y -= 1;
      p.progress = TILE;
      p.speed = 1;
      p.step = p.step ? 0 : 1;
      g.audio.sfx('grass');
      await stepDone(p);
    }
    s.terrain.climbing = false;
    g.audio.sfx('jump');
    p.y -= 1;
    p.progress = TILE;
    p.speed = 2;
    p.jump = 16;
    await stepDone(p);
    await g.wait(4);
    s.terrain.hideFollower = false;
  });
}

/** かざうけの ほ: ほを ひろげて、向いている ほうへ まっすぐ 着地点まで 滑空する */
function glide(s: FieldScene, tx: number, ty: number, dist: number): void {
  const g = s.game;
  const p = s.player;
  void s.runner.run(async (sc) => {
    if (!(await sc.yesno('かざうけの ほを ひろげて とびますか？'))) return;
    if (s.riding) dismount(s);
    tuckFollower(s);
    const facing = p.facing;
    const unfurl = 18;
    s.terrain.glide = { t0: g.frame, unfurl, dist, facing };
    g.audio.sfx('whoosh');
    await g.wait(unfurl);
    g.audio.sfx('whoosh', { rate: 0.8 });
    p.x = tx;
    p.y = ty;
    p.progress = dist * TILE;
    p.speed = 4;
    await stepDone(p);
    s.terrain.glide = null;
    addFx(s, 'land', p.x, p.y, 24);
    g.audio.sfx('thud', { gain: 0.6 });
    await g.wait(12);
    s.terrain.hideFollower = false;
  });
}

/** もぐりめん: もぐれる ふちで もぐる（岸からなら とびこむ）・水の底の 光の さす 所で うきあがる */
function diveOrSurface(s: FieldScene, d: DiveDef, facingIt: boolean): void {
  const g = s.game;
  const p = s.player;
  const save = g.save;
  void s.runner.run(async (sc) => {
    if (!d.up && !hasItem(save, TOOL.dive)) { await sc.say(TOOL_HINT.dive); return; }
    if (!(await sc.yesno(d.up ? 'ひかりの さす ほうへ うきあがりますか？' : 'ふかい ふちだ。\nもぐりめんを つけて もぐりますか？'))) return;
    if (s.riding) dismount(s);
    if (facingIt) {
      // となりの マスから: そこまで 1 歩（岸からは うきぐで 水に 出る）
      if (!d.up) s.surfing = true;
      await s.moveActor('player', { up: 'u', down: 'd', left: 'l', right: 'r' }[p.facing]);
    }
    tuckFollower(s);
    g.audio.sfx('splash');
    addFx(s, 'bubbles', p.x, p.y, 40);
    if (!d.up) addFx(s, 'splash', p.x, p.y, 24);
    s.terrain.sink = { t0: g.frame, dur: 32, mode: 'down' };
    await g.wait(32);
    // 行き先（entry があれば その 場所）
    let x = d.tx ?? 0;
    let y = d.ty ?? 0;
    let facing: Facing = 'down';
    if (d.entry) {
      const e = getMapDef(d.to).entries?.[d.entry];
      if (e) { x = e.x; y = e.y; facing = e.facing ?? facing; }
      else console.warn(`入口 ${d.to}#${d.entry} が ありません`);
    }
    await s.loadMap(d.to, x, y, facing);
    s.terrain.sink = { t0: g.frame, dur: 28, mode: 'up' };
    addFx(s, 'bubbles', x, y, 44);
    if (d.up) { addFx(s, 'splash', x, y, 24); g.audio.sfx('splash'); }
    await g.wait(28);
    s.terrain.sink = null;
    s.terrain.hideFollower = false;
  });
}

/** 内側の 門: かんぬきを はずして ひらく（フラグで ずっと ひらいた まま） */
function openGate(s: FieldScene, tx: number, ty: number): void {
  const g = s.game;
  void s.runner.run(async (sc) => {
    g.audio.sfx('door');
    s.terrain.gateAnim = { idx: ty * s.map.w + tx, t0: g.frame };
    await g.wait(18);
    sc.set(gateFlag(s.map.id, tx, ty));
    s.terrain.gateAnim = null;
    await sc.say('かんぬきを はずして もんを あけた！\nこれで むこうからも とおれる。');
  });
}

/** 水の上の もぐれる ふちか（描画用） */
export function isDiveSpot(s: FieldScene, x: number, y: number): boolean {
  const d = diveAt(s.map.def, x, y);
  return !!d && !d.up && SURF.has(tileAt(s.map, x, y));
}

export type { TerrainKind };
