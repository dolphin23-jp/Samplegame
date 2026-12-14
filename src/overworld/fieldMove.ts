/**
 * フィールドの うごき: 人を 1 マスずつ 歩かせる・当たり判定・段差・水の上（なみのり）・マップの端と 出入口。
 * 調査道具の 地形（fieldTools.ts）と のりくら（fieldRide.ts）も ここから よぶ。
 * 主人公の キー・パッドの 入力も ここ（タッチの 道あるきは fieldTouch.ts）。
 * 状態は FieldScene（field.ts）が もち、ここの 関数は それを うけとって 動かす。
 */
import type { Facing } from '../save/save';
import { StartMenu } from '../ui/startMenu';
import { getMapDef } from '../world/maps';
import type { NpcObj, TrainerObj, Warp } from '../world/types';
import { envMatches, worldEnv } from '../game/weather';
import type { FieldScene } from './field';
import { type Actor, DIRS } from './fieldActor';
import { interact, onPlayerStep } from './fieldEvents';
import { doorOf, inside, objectsAt, parseMap, present, staticBlocked, tileAt } from './map';
import { SURF, T, TILE } from './tiles';
import { terrainOpenAt, toolStep } from './fieldTools';
import { terrainPassable } from '../game/tools';
import { playerSpeed, toggleRide } from './fieldRide';
import { bumpActor, pushedStep } from './fieldPush';
import { ukiiwaStep } from './fieldAir';

export function blocked(s: FieldScene, x: number, y: number, who: Actor): boolean {
  if (!inside(s.map, x, y)) return true;
  if (s.actorAt(x, y, who)) return true;
  // 時間で しまる 出入口（Warp.when）は 主人公だけ 通れない
  if (who === s.player && closedWarpAt(s, x, y)) return true;
  // 地形（game/tools.ts の terrainPassable）: なみのり中の 主人公は 水の上、乗っている 主人公は やわらかい すな・ふかい ゆき、
  // 切った しげみ・こわした いわ・ひらいた 門は だれでも 通れる。そのあと 物（水の上の 岩・シンボル・道具など）を 見る
  const t = tileAt(s.map, x, y);
  const me = who === s.player;
  if (!terrainPassable(t, { open: terrainOpenAt(s, x, y, t), riding: me && s.riding, surfing: me && s.surfing })) return true;
  return staticBlocked(s.map, x, y, s.game.save.flags, true);
}

/** 人を 1 マス動かす（届いたら onDone）。動けなければ false */
export function stepActor(s: FieldScene, a: Actor, d: Facing, force = false): boolean {
  a.facing = d;
  const [dx, dy] = DIRS[d];
  const nx = a.x + dx;
  const ny = a.y + dy;
  if (!force && blocked(s, nx, ny, a)) return false;
  a.x = nx;
  a.y = ny;
  a.progress = TILE;
  a.step = a.step ? 0 : 1;
  if (tileAt(s.map, nx, ny) === T.TALL) {
    if (a === s.player) s.game.audio.sfx('grass');
    s.shaking.set(ny * s.map.w + nx, 18);
  }
  return true;
}

/** イベントで人を道順どおりに歩かせる */
export function moveActor(s: FieldScene, id: string, path: string, speed = 2): Promise<void> {
  const a = s.actor(id);
  if (!a) return Promise.resolve();
  const map: Record<string, Facing> = { u: 'up', d: 'down', l: 'left', r: 'right' };
  a.path = [...path].map((c) => map[c]).filter(Boolean);
  a.speed = speed;
  return new Promise((r) => { a.onDone = r; });
}

/** ふだんの 動き（見回す・うろうろ）を する 主人公からの 距離（マス。画面は よこ 20・たて 11 マス） */
const FREEZE_X = 16;
const FREEZE_Y = 12;

/** 毎フレーム: 歩いている途中なら進め、道順があれば次の 1 歩、なければ ふだんの動き（見回す・うろうろ） */
export function updateActor(s: FieldScene, a: Actor): void {
  if (a.exclaim > 0) a.exclaim--;
  if (a.jump > 0) a.jump--;
  if (a.progress > 0) {
    a.progress = Math.max(0, a.progress - a.speed);
    if (a.progress === 0 && a === s.player) onPlayerStep(s);
    // 押して 運ぶ 子（風で 運ぶ・囲いに 入れる。fieldPush.ts）
    else if (a.progress === 0 && a.obj?.kind === 'npc' && a.obj.push) pushedStep(s, a);
    return;
  }
  if (a.path.length) {
    const d = a.path[0];
    // イベント中の移動は、人が重なっても進める（ふさがっていたら少し待つ）
    if (stepActor(s, a, d) || forceStep(s, a, d)) a.path.shift();
    return;
  }
  if (a.onDone) {
    const f = a.onDone;
    a.onDone = null;
    a.speed = 2;
    f();
    return;
  }
  if (a === s.player || s.busy || !a.visible) return;
  // ふだんの動き
  const o = a.obj as NpcObj | TrainerObj | null;
  const mode = o && o.kind === 'npc' ? o.move ?? 'look' : 'still';
  if (mode === 'still') return;
  // 画面から 遠い 人は 止めておく（大きな マップで 見えない 所の 人まで 動かさない。近づけば また 動く）
  if (Math.abs(a.x - s.player.x) > FREEZE_X || Math.abs(a.y - s.player.y) > FREEZE_Y) return;
  if (--a.timer > 0) return;
  a.timer = 80 + Math.floor(Math.random() * 160);
  const dirs: Facing[] = ['up', 'down', 'left', 'right'];
  const d = dirs[Math.floor(Math.random() * 4)];
  if (mode === 'look') { a.facing = d; return; }
  const [dx, dy] = DIRS[d];
  const roam = (o as NpcObj).roam ?? 2;
  if (Math.abs(a.x + dx - a.home.x) > roam || Math.abs(a.y + dy - a.home.y) > roam) { a.facing = d; return; }
  // かぜみちの 上には 出ない（運ばれて しまう）
  if (s.windDir(a.x + dx, a.y + dy)) { a.facing = d; return; }
  stepActor(s, a, d);
}

function forceStep(s: FieldScene, a: Actor, d: Facing): boolean {
  const [dx, dy] = DIRS[d];
  // 主人公とだけ重なっているときは待つ。地形でふさがっていても、イベントの移動は進める
  if (s.actorAt(a.x + dx, a.y + dy, a)) return false;
  return stepActor(s, a, d, true);
}

/** 主人公が 止まっていて ひまなとき: メニュー・調べる・向きを変える・歩く（B で 走る） */
export function playerInput(s: FieldScene): void {
  const g = s.game;
  const inp = g.input;
  const p = s.player;
  if (inp.pressed('start')) {
    g.audio.sfx('menu');
    g.scenes.push(new StartMenu(g, s));
    return;
  }
  if (inp.pressed('a')) {
    s.touch.cancel();
    interact(s);
    return;
  }
  // のりくらに 乗る・おりる（キーの c。fieldRide.ts）
  if (inp.pressed('ride')) {
    toggleRide(s);
    return;
  }
  const d = inp.dir() as Facing | null;
  // キーボード・パッドで動かしたら タッチの道は やめる。動かしていなければ タッチの道・スティック
  if (d) s.touch.cancel();
  else if (s.touch.step()) return;
  if (!d) { s.turnTimer = 0; return; }
  if (d !== p.facing) {
    p.facing = d;
    s.turnTimer = 5; // 少しだけ押すと向きだけ変わる
    return;
  }
  if (s.turnTimer > 0) { s.turnTimer--; return; }
  p.speed = playerSpeed(s, inp.down('b'));
  tryMove(s, d);
}

/** 主人公を d へ 1 歩（マップの端・段差・水から陸・出入口の マットも ここで あつかう） */
export function tryMove(s: FieldScene, d: Facing): void {
  const g = s.game;
  const p = s.player;
  const [dx, dy] = DIRS[d];
  const nx = p.x + dx;
  const ny = p.y + dy;
  const def = s.map.def;
  // マップの端 → となりのマップ
  if (!inside(s.map, nx, ny)) {
    const e = d === 'up' ? def.edges?.n : d === 'down' ? def.edges?.s : d === 'left' ? def.edges?.w : def.edges?.e;
    if (e) { void crossEdge(s, d, e.to, e.offset ?? 0); return; }
    // 出口のマットの上で外へ向かう
    const w = warpAt(s, p.x, p.y);
    if (w) { void doWarp(s, w.to, w.tx, w.ty, w.facing ?? d, w.entry); return; }
    if (closedDoor(s, p.x, p.y)) return;
    bump(s);
    return;
  }
  // 調査道具の 地形（つたを のぼる・のぼり場・道具が ないときの ヒント。fieldTools.ts）
  if (toolStep(s, d, nx, ny)) return;
  // うきいわの 線（乗り場から 流れの 向きへ 歩くと 乗る。fieldAir.ts）
  if (ukiiwaStep(s, d, nx, ny)) return;
  // 段差（下向きだけ飛び降りられる）
  const t = tileAt(s.map, nx, ny);
  if (t === T.LEDGE) {
    if (d === 'down' && !blocked(s, nx, ny + 1, p)) {
      g.audio.sfx('jump');
      p.facing = d;
      p.x = nx;
      p.y = ny + 1;
      p.progress = TILE * 2;
      // 乗っていても とぶ 弧は おなじ 長さ（16 フレーム）
      if (s.riding) p.speed = 4;
      p.jump = 16;
      p.step = p.step ? 0 : 1;
      return;
    }
    bump(s);
    return;
  }
  // 水の上から陸へ
  if (s.surfing && !SURF.has(t) && !blocked(s, nx, ny, p)) {
    s.surfing = false;
  }
  if (blocked(s, nx, ny, p)) {
    // 群れに ぶつかる・押して 運ぶ 子を 押す（fieldPush.ts）
    const who = s.actorAt(nx, ny, p);
    if (who && who !== p && bumpActor(s, d, who)) return;
    // 扉の上で外へ出る（屋内のマット）
    const w = warpAt(s, p.x, p.y);
    if (w && d === 'down') { void doWarp(s, w.to, w.tx, w.ty, w.facing ?? d, w.entry); return; }
    if (closedDoor(s, nx, ny) || (d === 'down' && closedDoor(s, p.x, p.y))) return;
    bump(s);
    return;
  }
  stepActor(s, p, d);
}

/** しまっている 出入口（Warp.when に いまの 時間帯・天気が あわない） */
export function closedWarpAt(s: FieldScene, x: number, y: number): Warp | null {
  const env = worldEnv();
  for (const w of s.map.def.warps ?? []) if (w.x === x && w.y === y && w.when && !envMatches(w.when, env)) return w;
  return null;
}

/** しまっている 出入口に ぶつかった: closedText を 出す（おしつづけても すぐには くりかえさない）。出したら true */
function closedDoor(s: FieldScene, x: number, y: number): boolean {
  const w = closedWarpAt(s, x, y);
  if (!w) return false;
  if (s.bumpCooldown > 0) return true;
  s.game.audio.sfx('bump');
  s.bumpCooldown = 16;
  void s.runner.run(async (sc) => {
    await sc.say(w.closedText ?? 'しまっている。');
    s.bumpCooldown = 45;
  });
  return true;
}

function bump(s: FieldScene): void {
  if (s.bumpCooldown === 0) { s.game.audio.sfx('bump'); s.bumpCooldown = 16; }
}

async function crossEdge(s: FieldScene, d: Facing, to: string, offset: number): Promise<void> {
  const p = s.player;
  const target = parseMap(getMapDef(to));
  let x = p.x;
  let y = p.y;
  if (d === 'up') { x += offset; y = target.h - 1; }
  else if (d === 'down') { x += offset; y = 0; }
  else if (d === 'left') { x = target.w - 1; y += offset; }
  else { x = 0; y += offset; }
  await s.loadMap(to, x, y, d);
}

/** そのマスの出入口（建物の扉・warps） */
export function warpAt(s: FieldScene, x: number, y: number): { to: string; tx: number; ty: number; facing?: Facing; entry?: string } | null {
  const env = worldEnv();
  // しまっている 出入口（when）の マスは 建物の 扉でも 入れない
  for (const w of s.map.def.warps ?? []) if (w.x === x && w.y === y) return !w.when || envMatches(w.when, env) ? w : null;
  // そのマスに かかる 物だけ（索引。建物は 扉の マスも 入っている）
  const objs = s.map.def.objects ?? [];
  for (const i of objectsAt(s.map, x, y)) {
    const o = objs[i];
    if (o.kind !== 'building' || !o.to || !present(o, s.game.save.flags)) continue;
    const [dx, dy] = doorOf(o);
    if (dx === x && dy === y) return { to: o.to, tx: o.tx ?? 0, ty: o.ty ?? 0, facing: 'up' };
  }
  return null;
}

export async function doWarp(s: FieldScene, to: string, x: number, y: number, facing: Facing, entry?: string): Promise<void> {
  if (entry) {
    const e = getMapDef(to).entries?.[entry];
    if (e) { x = e.x; y = e.y; facing = e.facing ?? facing; }
    else console.warn(`入口 ${to}#${entry} が ありません`);
  }
  s.game.audio.sfx('door');
  await s.loadMap(to, x, y, facing);
}
