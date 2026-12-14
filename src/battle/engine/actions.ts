/**
 * バトルエンジンの 技 いがいの 行動（にげる・カプセルを なげる・道具を つかう）。
 */
import { ITEMS } from '../../data/items';
import { displayName, isFainted, maxHp, maxPp, speciesOf } from '../../game/monster';
import type { Battle } from './battle';
import { speedOf } from './calc';
import { boost, pos, pushHp } from './effects';
import { awardExp, finish } from './faint';
import type { Side } from './state';

export function tryRun(b: Battle): void {
  if (!b.canRun()) {
    b.msg(b.isWild ? 'にげられない！' : 'だめだ！ トレーナーとの しょうぶから にげることは できない！');
    return;
  }
  b.escapeTries++;
  const me = b.player;
  const foe = b.enemy;
  const mine = speedOf(b, me);
  const theirs = Math.max(1, speedOf(b, foe));
  const odds = Math.floor((mine * 128) / theirs + 30 * b.escapeTries) / 256;
  if (me.ability === 'run_away' || mine >= theirs || b.rng() < odds) {
    b.msg('なんとか にげきった！');
    finish(b, 'run');
  } else {
    b.msg('にげられなかった！');
  }
}

/** カプセルを投げる */
export function throwBall(b: Battle, itemId: string): void {
  const it = ITEMS[itemId];
  const t = b.enemy;
  b.msg(`${b.opts.playerName}は ${it?.name ?? 'カプセル'}を なげた！`);
  if (b.opts.kind === 'trainer') {
    b.msg('ひとの モンスターは つかまえられない！');
    return;
  }
  if (b.opts.noCatch) {
    b.msg(`${displayName(t.mon)}は カプセルを はじきかえした！\nいまは ちからを しめす ときだ！`);
    return;
  }
  const s = speciesOf(t.mon);
  let ball = it?.ball ?? 1;
  const turn = b.turnsElapsed;
  switch (it?.ballKind) {
    case 'quick': ball = turn <= 1 ? 5 : 1; break;
    case 'dusk': ball = b.opts.place === 'cave' || b.opts.place === 'night' ? 3 : 1; break;
    case 'net': ball = t.types.includes('water') || t.types.includes('bug') ? 3.5 : 1; break;
    case 'repeat': ball = b.opts.caught?.has(s.id) ? 3.5 : 1; break;
    case 'timer': ball = Math.min(4, 1 + (turn - 1) * 0.3); break;
    case 'dive': ball = b.opts.place === 'water' ? 3.5 : 1; break;
  }
  const master = it?.ballKind === 'master';
  const maxH = t.stats.hp;
  const statusMod = t.mon.status === 'slp' || t.mon.status === 'frz' ? 2.5 : t.mon.status ? 1.5 : 1;
  const a = master ? 255 : Math.floor((((3 * maxH - 2 * t.mon.hp) * s.catchRate * ball) / (3 * maxH)) * statusMod);
  const caughtCount = b.opts.caught?.size ?? 0;
  const critChance = caughtCount > 120 ? 2.5 : caughtCount > 90 ? 2 : caughtCount > 60 ? 1.5 : caughtCount > 30 ? 1 : caughtCount > 10 ? 0.5 : 0;
  const crit = !master && b.rng() * 256 < Math.min(255, a) * critChance / 6;
  let shakes = 0;
  let caught = false;
  if (a >= 255) { shakes = 3; caught = true; }
  else {
    const shakeB = Math.floor(65536 / Math.pow(255 / Math.max(1, a), 0.1875));
    const checks = crit ? 1 : 4;
    caught = true;
    for (let i = 0; i < checks; i++) {
      if (b.rng() * 65536 >= shakeB) { caught = false; break; }
      shakes++;
    }
    if (crit && caught) shakes = 1;
    shakes = Math.min(3, shakes);
  }
  b.ev.push({ t: 'ball', item: itemId, shakes, caught, crit });
  if (caught) {
    b.msg(`やった！ ${displayName(t.mon)}を つかまえた！`);
    t.mon.ball = itemId;
    if (it?.ballKind === 'heal') { t.mon.hp = maxHp(t.mon); t.mon.status = null; for (const sl of t.mon.moves) sl.pp = maxPp(sl); }
    b.caughtMon = t.mon;
    // 現行世代: つかまえても たおしたときと 同じ 経験値と努力値が もらえる
    awardExp(b, t);
    finish(b, 'caught');
  } else {
    b.msg(['ああっ！ カプセルから でて しまった！', 'おしい！ もうすこしだったのに！', 'あと ちょっとで つかまえられたのに！', 'くっ！ しくじった！'][Math.min(3, shakes)]);
  }
}

export function useItemInBattle(b: Battle, side: Side, itemId: string, target: number, moveSlot?: number): void {
  const it = ITEMS[itemId];
  const m = b.sides[side].party[target];
  if (!it || !m) return;
  if (side === 0 && b.opts.noItems) { b.msg(b.itemBlockReason!); return; }
  // タッグ: 味方トレーナーの モンスターには プレイヤーの 道具を つかえない
  if (side === 0 && b.ownerOf(0, target) !== 0) { b.msg(`${b.opts.partner!.name}の モンスターには どうぐを つかえない！`); return; }
  const who = side === 0 ? b.opts.playerName : b.opts.trainerName ?? 'あいて';
  b.msg(`${who}は ${it.name}を つかった！`);
  const c = b.sides[side].slots.find((x) => !!x && x.index === target) ?? null;
  if (it.battleBoost && c) { boost(b, c, it.battleBoost, true); return; }
  if (it.revive && isFainted(m)) {
    m.hp = Math.max(1, Math.floor(maxHp(m) * it.revive));
    b.msg(`${displayName(m)}は げんきを とりもどした！`);
    return;
  }
  let did = false;
  if (it.heal || it.healPct) {
    const max = maxHp(m);
    const amt = it.heal ? it.heal : Math.floor(max * (it.healPct ?? 0));
    const before = m.hp;
    m.hp = Math.min(max, m.hp + amt);
    if (m.hp > before) { did = true; if (c) pushHp(b, c, m.hp); b.msg(`${displayName(m)}の HPが ${m.hp - before} かいふくした！`); }
  }
  if (it.cure) {
    const ok = it.cure === 'all' || (Array.isArray(it.cure) && m.status && it.cure.includes(m.status));
    if (ok && m.status) { m.status = null; m.sleep = undefined; if (c) b.ev.push({ t: 'status', ...pos(c), status: null }); b.msg(`${displayName(m)}の じょうたいいじょうが なおった！`); did = true; }
    if (it.cure === 'all' && c && c.v.confusion) { c.v.confusion = 0; did = true; }
  }
  if (it.pp) {
    const slots = it.ppAll ? m.moves : moveSlot !== undefined ? [m.moves[moveSlot]] : [];
    for (const sl of slots) if (sl) { sl.pp = Math.min(maxPp(sl), sl.pp + it.pp); did = true; }
    if (did) b.msg('わざの PPが かいふくした！');
  }
  if (!did) b.msg('しかし こうかが なかった……');
}
