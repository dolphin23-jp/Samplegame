/**
 * フィールドの モンスターの 人（sprite が 'mon:<種族>' の NpcObj）: 群れ（herd）と 押して 運ぶ 子（push）。
 * - 群れ: ぶつかる・話しかけると その 種族と 野生の 勝負。おわると その 1 匹は 群れから はなれる（マップに いる あいだ 消える）。
 * - 押して 運ぶ 子: 子の 真うしろから 歩くと 子が 1 マス 前へ 進み、主人公も ついて 進む（前が ふさがって いれば うごかない）。
 *   進んだ 先が かぜみちなら 風で 運ばれ（fieldWind.ts）、囲い（MapDef.pens）に 入ると フラグを 立てて script を 動かす。
 * - 絵: つれあるきの 絵（public/sprites/follow/<種族>.png）で 描く（fieldRender.ts の 人の ところから よぶ）。
 */
import type { Facing } from '../save/save';
import { SPECIES } from '../data/species';
import type { NpcObj, PenDef } from '../world/types';
import type { FieldScene } from './field';
import { type Actor, DIRS } from './fieldActor';
import { blocked, stepActor } from './fieldMove';
import { windCarry } from './fieldWind';
import { followSprite, FOLLOW_FRAMES } from './followArt';
import { TILE } from './tiles';

/** 'mon:hanekoma' → 'hanekoma'（モンスターの 人で なければ null） */
export function monSprite(sprite: string): string | null {
  return sprite.startsWith('mon:') ? sprite.slice(4) : null;
}

function npcOf(a: Actor | undefined): NpcObj | null {
  return a?.obj?.kind === 'npc' ? a.obj : null;
}

/**
 * 主人公が d へ 歩こうとして 人に ぶつかった: 群れなら 勝負、押せる 子なら 押す。なにか したら true
 */
export function bumpActor(s: FieldScene, d: Facing, a: Actor): boolean {
  const o = npcOf(a);
  if (!o) return false;
  if (o.herd) { herdTouch(s, a, o); return true; }
  if (o.push && !s.penned.has(a.id)) return pushActor(s, a, d);
  return false;
}

/** 群れに ふれた（ぶつかった・話しかけた）: 先がしらに 乗って ふれたら 群れと 走る、ほかは 勝負 */
export function herdTouch(s: FieldScene, a: Actor, o: NpcObj): void {
  const lead = o.herd?.lead;
  if (lead && s.riding) herdRun(s, a, o, lead);
  else herdBattle(s, a, o);
}

/** 先がしらに ついて 走る（のりくら）。群れと いっしょに 草の 奥へ */
function herdRun(s: FieldScene, a: Actor, o: NpcObj, lead: NonNullable<NonNullable<NpcObj['herd']>['lead']>): void {
  const name = SPECIES[o.herd!.species]?.name ?? o.herd!.species;
  void s.runner.run(async (sc) => {
    a.exclaim = 30;
    await sc.cry(o.herd!.species);
    await sc.say(`${name}の むれが はしりだした！\n{player}は むれと ならんで はしった！`);
    s.game.audio.sfx('whoosh');
    await sc.fadeOut(24);
    await sc.warp(s.map.id, lead.x, lead.y, lead.facing ?? 'down');
    await sc.wait(10);
    await sc.fadeIn(24);
    await sc.say(lead.text ?? 'むれは ふかい くさの おくで\nあしを とめた。');
  });
}

/** 群れの 1 匹と 勝負（ぶつかった・話しかけた） */
export function herdBattle(s: FieldScene, a: Actor, o: NpcObj): void {
  const h = o.herd!;
  const [lo, hi] = h.level;
  const level = lo + Math.floor(Math.random() * (hi - lo + 1));
  void s.runner.run(async (sc) => {
    a.exclaim = 30;
    await sc.cry(h.species);
    const name = SPECIES[h.species]?.name ?? h.species;
    await sc.say(`むれの ${name}が\nむかって きた！`);
    await sc.wild(h.species, level);
    // 勝負の あとは 群れから はなれる（マップに いる あいだ）
    a.visible = false;
  });
}

/** 子を d へ 1 マス 押す（主人公も ついて 進む）。押せたら true */
export function pushActor(s: FieldScene, a: Actor, d: Facing): boolean {
  if (a.progress > 0 || a.path.length) return false;
  const [dx, dy] = DIRS[d];
  if (blocked(s, a.x + dx, a.y + dy, a)) return false;
  stepActor(s, a, d);
  a.speed = s.player.speed;
  s.game.audio.sfx('bump');
  stepActor(s, s.player, d);
  return true;
}

/** 押した 子が 1 マス 進み おえた: 風で 運ぶ・囲いに 入れる */
export function pushedStep(s: FieldScene, a: Actor): void {
  if (s.penned.has(a.id)) return;
  if (windCarry(s, a)) return;
  a.speed = 2;
  const pen = penAt(s.map.def.pens ?? [], a.x, a.y);
  if (!pen || s.game.save.flags[pen.flag]) return;
  s.penned.add(a.id);
  void s.runner.run(async (sc) => {
    sc.set(pen.flag);
    if (pen.script) await pen.script(sc);
  });
}

function penAt(pens: PenDef[], x: number, y: number): PenDef | null {
  return pens.find((p) => x >= p.x && y >= p.y && x < p.x + p.w && y < p.y + p.h) ?? null;
}

/** 押して 運ぶ 子を はじめの 場所へ（囲いに 入った 子は そのまま） */
export function resetPushables(s: FieldScene): void {
  for (const a of s.actors) {
    const o = npcOf(a);
    if (!o?.push || s.penned.has(a.id)) continue;
    a.x = a.home.x;
    a.y = a.home.y;
    a.progress = 0;
    a.path = [];
    a.facing = o.facing ?? 'down';
  }
}

// ------------------------------------------------------------ 絵
/** モンスターの 人を 描く（絵が まだ なければ false。fieldRender が 影だけ 描く） */
export function drawMonActor(ctx: CanvasRenderingContext2D, a: Actor, species: string, sx: number, sy: number, frame: number): boolean {
  const img = followSprite.get(species);
  if (!img) return false;
  const fw = img.width / FOLLOW_FRAMES;
  const fh = img.height;
  const walking = a.progress > 0;
  let col = a.facing === 'up' ? 2 : a.facing === 'down' ? 0 : 4;
  let bob = 0;
  if (walking) { if (a.progress > TILE / 2) bob = 1; else col += 1; }
  else if (Math.floor((frame + a.home.x * 7) / 32) % 2 === 1) col += 1;
  const dx = Math.round(sx + (TILE - fw) / 2);
  const dy = sy + TILE - 2 - fh - bob;
  const sw = Math.max(10, Math.min(36, Math.round((fw * 0.55) / 2) * 2));
  ctx.fillStyle = 'rgba(8,24,12,0.3)';
  ctx.fillRect(sx + 16 - sw / 2, sy + TILE - 4, sw, 3);
  if (a.facing === 'right') {
    ctx.save();
    ctx.translate(dx + fw, dy);
    ctx.scale(-1, 1);
    ctx.drawImage(img, col * fw, 0, fw, fh, 0, 0, fw, fh);
    ctx.restore();
  } else ctx.drawImage(img, col * fw, 0, fw, fh, dx, dy, fw, fh);
  return true;
}
