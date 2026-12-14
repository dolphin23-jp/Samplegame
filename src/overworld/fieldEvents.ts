/**
 * フィールドの できごと: 1 歩 歩き終えたとき（出入口・踏むと動くイベント・トレーナーの視線・なかよし・むしよけ・野生）と、
 * A で 調べる・話しかける（人・トレーナー・建物・看板・置き物・道具・シンボル・つれあるき・水）。
 * イベントの中身は ScriptRunner（src/script/runner.ts）で 動かす。
 */
import { canDouble, DOUBLE_DECLINE, trainerIntro } from '../battle/launch';
import { boardScript, npcQuestScript } from '../script/quests';
import { ITEMS } from '../data/items';
import { surfItem } from '../game/tools';
import type { Facing } from '../save/save';
import { MessageScene } from '../ui/message';
import { BUILDINGS } from '../world/assets';
import { NUSHI } from '../world/nushi';
import { TRAINERS } from '../world/trainers';
import type { Script, SymbolObj, TrainerObj } from '../world/types';
import type { FieldScene } from './field';
import { type Actor, DIRS, OPPOSITE } from './fieldActor';
import { checkEncounter } from './fieldEncounter';
import { followerAt, talkToFollower } from './fieldFollower';
import { present, staticBlocked, tileAt } from './map';
import { SURF, T } from './tiles';
import { toolInteract } from './fieldTools';
import { dismount } from './fieldRide';
import { playerWindStep } from './fieldWind';
import { playerFogStep } from './fieldFog';
import { playerIceStep } from './fieldIce';
import { herdTouch } from './fieldPush';
import { daycareStep, eggStep } from '../game/daycare';
import { hatchFlow } from '../scenes/hatch';

/** 1 マス歩き終わった */
export function onPlayerStep(s: FieldScene): void {
  const p = s.player;
  const g = s.game;
  Object.assign(g.save.player, { x: p.x, y: p.y, facing: p.facing });
  // イベントで歩かされているあいだは、出入口・イベント・視線・草むらを動かさない（イベントの重なりを防ぐ）
  if (s.runner.running > 0) return;
  // 出入口（屋内の出口マットは、下に歩いて踏んだときだけ。入ってきた直後に戻されないように）
  const w = s.warpAt(p.x, p.y);
  if (w && (tileAt(s.map, p.x, p.y) !== T.MAT || p.facing === 'down')) {
    void s.doWarp(w.to, w.tx, w.ty, w.facing ?? p.facing, w.entry);
    return;
  }
  // かぜみち（運ばれている あいだは ほかの できごとを 見ない。fieldWind.ts）
  if (playerWindStep(s)) return;
  // まよい霧（道から はずれたら 入口へ。fieldFog.ts）
  if (playerFogStep(s)) return;
  // 踏むと動くイベント
  for (const o of s.map.def.objects ?? []) {
    if (o.kind !== 'trigger' || !present(o, g.save.flags)) continue;
    if (p.x >= o.x && p.x < o.x + (o.w ?? 1) && p.y >= o.y && p.y < o.y + (o.h ?? 1)) {
      void s.runner.run(o.script);
      s.iceRide = false;
      return;
    }
  }
  // こおりの 床（すべり つづける あいだは 視線・草むらを 見ない。fieldIce.ts）
  if (playerIceStep(s)) return;
  // トレーナーの視線
  if (checkTrainers(s)) return;
  // いっしょに歩くと なかよくなる（64 歩ごとに +1）
  s.walkSteps = (s.walkSteps + 1) % 64;
  if (s.walkSteps === 0) for (const m of g.save.party) if (m.hp > 0 && !m.egg) m.friendship = Math.min(255, m.friendship + 1);
  // あずかりや（経験値と タマゴの 判定）と 手持ちの タマゴ（docs/v2/FEATURES.md §7。game/daycare.ts）
  daycareStep(g.save);
  const hatch = eggStep(g.save.party);
  if (hatch.length) {
    void s.runner.run(async () => { for (const m of hatch) await hatchFlow(g, m, s.map.id); });
    return;
  }
  // むしよけ
  if (g.save.repel > 0) {
    g.save.repel--;
    if (g.save.repel === 0) g.scenes.push(new MessageScene(g, 'むしよけの こうかが きれた。'));
  }
  if (s.encounterGrace > 0) { s.encounterGrace--; return; }
  checkEncounter(s);
}

/** トレーナーの視線に入ったか。入っていれば勝負のイベントを始めて true */
function checkTrainers(s: FieldScene): boolean {
  const p = s.player;
  for (const a of s.actors) {
    const o = a.obj;
    if (!o || o.kind !== 'trainer' || !a.visible || o.sight <= 0) continue;
    if (s.game.save.flags[`trainer_${o.trainer}`]) continue;
    // ダブルの トレーナーは こちらが 2 体 たたかえない ときは 声を かけてこない（話しかけると ことわる）
    if (TRAINERS[o.trainer]?.format === 'double' && !canDouble(s.game)) continue;
    const [dx, dy] = DIRS[a.facing];
    // 水の上を 見通せるのは、自分が 水の上にいる（スイマーなど）か、プレイヤーが なみのり中のとき。
    // 岸の トレーナーは 水ぎわまでしか 歩いてこない（水の上は 歩かない）。水の上の岩や 人では さえぎられる
    const swimmer = SURF.has(tileAt(s.map, a.x, a.y));
    const overWater = swimmer || s.surfing;
    let walk = 0;
    let walking = true;
    for (let k = 1; k <= o.sight; k++) {
      const x = a.x + dx * k;
      const y = a.y + dy * k;
      if (x === p.x && y === p.y) {
        void s.runner.run(async (sc) => trainerEncounter(s, sc, a, o, walk));
        return true;
      }
      const water = SURF.has(tileAt(s.map, x, y));
      if (s.actorAt(x, y, a) || staticBlocked(s.map, x, y, s.game.save.flags, overWater && water)) break;
      if (water && !swimmer) walking = false;
      if (walking) walk++;
    }
  }
  return false;
}

/** トレーナーと勝負する（視線に入った・話しかけた） */
export async function trainerEncounter(f: FieldScene, s: Parameters<Script>[0], a: Actor, o: TrainerObj, walk: number): Promise<void> {
  const tr = TRAINERS[o.trainer];
  if (!tr) { await s.say(`（トレーナー ${o.trainer} が みつかりません）`); return; }
  // ダブル: たたかえる モンスターが 2 体 いなければ ことわる
  if (tr.format === 'double' && !canDouble(f.game)) { await s.say(tr.decline ?? DOUBLE_DECLINE, `${tr.cls} ${tr.name}`); return; }
  if (tr.eyeBgm) s.bgm(tr.eyeBgm);
  // 2 人組は もう 1 人も こちらに 気づく
  const pair = f.actors.find((b) => b !== a && b.visible && b.obj?.kind === 'trainer' && b.obj.trainer === o.trainer);
  if (pair) pair.exclaim = Math.max(pair.exclaim, 40);
  await s.exclaim(a.id);
  if (walk > 0) {
    const c: Record<Facing, string> = { up: 'u', down: 'd', left: 'l', right: 'r' };
    await f.moveActor(a.id, c[a.facing].repeat(walk));
  }
  f.player.facing = OPPOSITE[a.facing];
  await s.say(trainerIntro(tr, f.game.save.badges.length), `${tr.cls} ${tr.name}`, tr.face ? { face: tr.face } : undefined);
  await s.battle(o.trainer);
}

// ------------------------------------------------------------ 調べる・話す
export function interact(s: FieldScene): void {
  const g = s.game;
  const p = s.player;
  const [dx, dy] = DIRS[p.facing];
  let tx = p.x + dx;
  let ty = p.y + dy;
  // カウンターの向こうの人
  if (tileAt(s.map, tx, ty) === T.COUNTER) { tx += dx; ty += dy; }
  const a = s.actorAt(tx, ty, p);
  if (a && a.obj) {
    const o = a.obj;
    if (o.kind === 'npc') {
      // 群れの 1 匹（fieldPush.ts）
      if (o.herd) { herdTouch(s, a, o); return; }
      // 依頼の 話が あれば そちらを 先に（頼む・とどける・ほうこく）
      const qs = npcQuestScript(g, s.map.id, o.id);
      if ((o.move ?? 'look') !== 'still' || o.script || o.text || qs) a.facing = OPPOSITE[p.facing];
      if (qs) void s.runner.run(qs);
      else if (o.script) void s.runner.run(o.script);
      else if (o.text) void s.runner.run(async (sc) => sc.say(o.text!));
      return;
    }
    if (o.kind === 'trainer') {
      a.facing = OPPOSITE[p.facing];
      if (g.save.flags[`trainer_${o.trainer}`]) {
        const tr = TRAINERS[o.trainer];
        void s.runner.run(async (sc) => sc.say(o.after ?? tr?.after ?? '……', tr ? `${tr.cls} ${tr.name}` : undefined));
      } else void s.runner.run(async (sc) => trainerEncounter(s, sc, a, o, 0));
      return;
    }
  }
  const flags = g.save.flags;
  for (const o of s.map.def.objects ?? []) {
    if (!present(o, flags)) continue;
    if (o.kind === 'building') {
      const b = BUILDINGS[o.sprite];
      if (tx >= o.x && tx < o.x + b.w && ty >= o.y && ty < o.y + b.h) {
        if (!o.to) void s.runner.run(async (sc) => sc.say(o.locked ?? 'カギが かかっている。'));
        return;
      }
      continue;
    }
    const big = o.kind === 'decor' && (o.w || o.h);
    if (big ? !(tx >= o.x && ty >= o.y && tx < o.x + (o.w ?? 1) && ty < o.y + (o.h ?? 1)) : o.x !== tx || o.y !== ty) continue;
    switch (o.kind) {
      case 'sign': void s.runner.run(o.questBoard ? boardScript(g, o.questBoard) : async (sc) => {
        await sc.say(o.text);
        if (o.landmark) await sc.landmark(o.landmark);
      }); return;
      case 'decor':
        if (o.script) void s.runner.run(o.script);
        else if (o.text) void s.runner.run(async (sc) => {
          await sc.say(o.text!);
          if (o.landmark) await sc.landmark(o.landmark);
        });
        return;
      case 'item':
        void s.runner.run(async (sc) => {
          sc.set(o.flag);
          sc.sfx('confirm');
          await sc.give(o.item, o.count ?? 1);
        });
        return;
      case 'symbol':
        void s.runner.run(async (sc) => symbolEncounter(sc, o));
        return;
    }
  }
  // うしろを ついてくる 手持ち
  if (followerAt(s, p.x + dx, p.y + dy)) { talkToFollower(s); return; }
  // 調査道具の 地形（切る・こわす・のぼる・門・滑空・もぐる・ヒント。fieldTools.ts）
  if (toolInteract(s, tx, ty)) return;
  // 水に向かって A → うしおボード（本編の うきぐも おなじ）。乗っていたら おりる
  if (SURF.has(tileAt(s.map, tx, ty)) && !s.surfing) {
    void s.runner.run(async (sc) => {
      const board = surfItem(g.save);
      if (!board) { await sc.say('みずが ひろがっている。'); return; }
      if (!(await sc.yesno(`${ITEMS[board].name}に のって みずの うえを すすみますか？`))) return;
      dismount(s);
      s.surfing = true;
      await s.moveActor('player', { up: 'u', down: 'd', left: 'l', right: 'r' }[p.facing]);
    });
  }
}

async function symbolEncounter(s: Parameters<Script>[0], o: SymbolObj): Promise<void> {
  await s.say(o.text);
  // 危ないの 知らせ（証が たりない とき。docs/v2/WORLD.md §5）
  if (o.warn && s.badges() < o.warn.badges) {
    if (o.warn.text) await s.say(o.warn.text);
    if (!(await s.yesno('それでも いどみますか？'))) return;
  }
  await s.cry(o.species);
  const r = await s.wild(o.species, o.level, { legend: o.legend, moves: o.moves, noRun: o.legend, build: o.build ?? NUSHI[o.flag] });
  if (r === 'win' || r === 'caught') s.set(o.flag);
}
