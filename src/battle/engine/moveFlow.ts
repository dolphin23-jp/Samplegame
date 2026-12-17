/**
 * バトルエンジンの 技を つかう 流れ（行動できるか・ねごと・ため技・まもる・命中・ダブルの 対象えらび）と PP・技の 表示。
 * あたった あとは attack.ts（攻撃技）と statusMove.ts（変化技）。
 */
import { ITEMS } from '../../data/items';
import { isSpread, MOVES, targetOf } from '../../data/moves';
import type { MoveData } from '../../data/schema';
import { isFainted } from '../../game/monster';
import { attack, attackMulti, flushEjectPack } from './attack';
import type { Battle } from './battle';
import { confusionDamage, grounded, hits, ignoresAbility, moveType, other, priorityOf, targetsFoe } from './calc';
import { boost, damage, faintUser, pos, setStatus } from './effects';
import { checkFaints } from './faint';
import type { Combatant, Pos, Side } from './state';
import { afterUse } from './mihate';
import { flinchBlocked } from './mihateAct3';
import { statusMove } from './statusMove';
import { afterUseTokoharu } from './tokoharu';
import { blockedByGoldenGuard, canMagicBounce, triggerProtean } from './newEra';

const STRUGGLE: MoveData = {
  id: 'struggle', name: 'やけっぱち', type: 'normal', cat: 'phys', power: 50, acc: 0, pp: 1, special: 'struggle',
  flags: ['contact'], desc: 'ほかに だせる わざが ない ときに つかう。じぶんも ダメージを うける。',
};

export function moveForSlot(c: Combatant, slot: number): MoveData {
  if (slot < 0) return MOVES['struggle'] ?? STRUGGLE;
  return MOVES[c.mon.moves[slot]?.id] ?? STRUGGLE;
}

export function moveUsable(c: Combatant, id: string, pp: number): boolean {
  const mv = MOVES[id];
  if (!mv || pp <= 0) return false;
  if (c.v.taunt > 0 && mv.cat === 'status') return false;
  if (c.v.choiceLock && c.v.choiceLock !== id) return false;
  if (c.v.encore && c.v.encore.move !== id) return false;
  if (c.mon.item && ITEMS[c.mon.item]?.held === 'assault_vest' && mv.cat === 'status') return false;
  return true;
}

export function useMove(b: Battle, c: Combatant, slot: number, aim?: Pos): void {
  const foeSide: Side = c.side === 0 ? 1 : 0;
  const t = b.sides[foeSide].active!;
  if (c.v.encore && slot >= 0) {
    const idx = c.mon.moves.findIndex((s) => s.id === c.v.encore!.move);
    if (idx >= 0 && c.mon.moves[idx].pp > 0) slot = idx;
  }
  let mv = moveForSlot(c, slot);
  const charging = !!c.v.charging;

  // ---- 行動できるか（ねむり・こおり・まひ・ひるみ・こんらん）
  if (c.mon.status === 'slp') {
    c.mon.sleep = (c.mon.sleep ?? 1) - (c.ability === 'early_bird' ? 2 : 1);
    if ((c.mon.sleep ?? 0) <= 0) {
      setStatus(b, c, null);
      b.msg(`${b.nameOf(c)}は めを さました！`);
    } else if (mv.special !== 'sleep_talk') {
      b.msg(`${b.nameOf(c)}は ぐうぐう ねむっている。`);
      c.v.charging = null; c.v.semi = false;
      return;
    }
  } else if (c.mon.status === 'frz') {
    if (b.rng() < 0.2 || mv.flags?.includes('thaw')) {
      setStatus(b, c, null);
      b.msg(`${b.nameOf(c)}の こおりが とけた！`);
    } else {
      b.msg(`${b.nameOf(c)}は こおって しまって うごけない！`);
      return;
    }
  }
  if (c.v.flinch && !flinchBlocked(b, c)) {
    b.msg(`${b.nameOf(c)}は ひるんで うごけなかった！`);
    c.v.charging = null; c.v.semi = false;
    return;
  }
  if (c.v.confusion > 0) {
    c.v.confusion--;
    if (c.v.confusion === 0) b.msg(`${b.nameOf(c)}の こんらんが とけた！`);
    else {
      b.msg(`${b.nameOf(c)}は こんらんしている！`);
      if (b.rng() < 1 / 3) {
        const dmg = confusionDamage(b, c);
        b.msg('わけも わからず じぶんを こうげきした！');
        damage(b, c, dmg);
        c.v.charging = null; c.v.semi = false;
        return;
      }
    }
  }
  if (c.mon.status === 'par' && b.rng() < 0.25) {
    b.msg(`${b.nameOf(c)}は からだが しびれて うごけない！`);
    c.v.charging = null; c.v.semi = false;
    return;
  }

  // ---- ねごと
  if (mv.special === 'sleep_talk') {
    if (c.mon.status !== 'slp') { announce(b, c, mv); b.msg('しかし うまく きまらなかった！'); spendPp(b, c, slot); return; }
    const others = c.mon.moves.filter((s) => s.id !== mv.id && !MOVES[s.id]?.special?.match(/charge_turn|solar_beam|sleep_talk|recharge/));
    announce(b, c, mv);
    spendPp(b, c, slot);
    if (!others.length) { b.msg('しかし うまく きまらなかった！'); return; }
    mv = MOVES[others[Math.floor(b.rng() * others.length)].id];
    slot = -3; // PP は消費しない
  }

  // ---- ちょうはつ / かげぬいのや（先制封じ）
  if (c.v.taunt > 0 && mv.cat === 'status' && !charging) {
    b.msg(`${b.nameOf(c)}は ちょうはつされて ${mv.name}を だせない！`);
    return;
  }
  if ((c.v.noPrio ?? 0) > 0 && priorityOf(c, mv, b) > 0 && !charging) {
    b.msg(`${b.nameOf(c)}は かげを ぬわれて ${mv.name}を だせない！`);
    return;
  }

  // ---- ためる技（1 ターン目。ちからハーブがあれば即発動）
  if (!charging && (mv.special === 'charge_turn' || (mv.special === 'solar_beam' && b.field.weather !== 'sun'))) {
    if (c.mon.item && ITEMS[c.mon.item]?.held === 'power_herb') {
      b.revealItem(c);
      c.mon.item = null;
      b.msg(`${b.nameOf(c)}は ちからハーブで ちからが みなぎった！`);
    } else {
      announce(b, c, mv);
      c.v.lastMove = mv.id;
      if (slot >= 0) spendPp(b, c, slot);
      c.v.charging = mv.id;
      if (b.isDouble) c.v.aim = aim ?? null;
      if (mv.special === 'charge_turn') {
        c.v.semi = true;
        b.msg(mv.type === 'ground' ? `${b.nameOf(c)}は じめんに もぐった！` : `${b.nameOf(c)}は そらたかく とびあがった！`);
      } else b.msg(`${b.nameOf(c)}は ひかりを あつめている！`);
      return;
    }
  }
  if (charging) { c.v.charging = null; c.v.semi = false; } else if (slot >= 0) spendPp(b, c, slot);
  const finishUse = () => {
    afterUse(b, c, mv);
    afterUseTokoharu(c, mv);
    // リズムメトロ: 同じ技を連続で使うとカウント増加
    if (mv.cat !== 'status') {
      if (c.v.metronomeMove === mv.id) c.v.metronomeCount = Math.min(5, (c.v.metronomeCount ?? 0) + 1);
      else { c.v.metronomeMove = mv.id; c.v.metronomeCount = 1; }
    } else {
      c.v.metronomeMove = undefined;
      c.v.metronomeCount = 0;
    }
    // のどスプレー: 音技使用後に特攻 +1
    if (mv.flags?.includes('sound') && !isFainted(c.mon) && c.mon.item && ITEMS[c.mon.item]?.held === 'throat_spray') {
      b.revealItem(c);
      c.mon.item = null;
      b.msg(`${b.nameOf(c)}は のどスプレーを つかった！`);
      boost(b, c, { spa: 1 }, true);
    }
    flushEjectPack(b);
  };
  if (b.isDouble) {
    const targets = resolveTargets(b, c, mv, aim ?? c.v.aim);
    c.v.aim = null;
    announce(b, c, mv, targets);
    c.v.lastMove = mv.id;
    if (slot >= 0 && c.mon.item && ITEMS[c.mon.item]?.held?.startsWith('choice')) c.v.choiceLock = mv.id;
    executeDouble(b, c, mv, targets);
    finishUse();
    return;
  }
  announce(b, c, mv);
  c.v.lastMove = mv.id;
  if (slot >= 0 && c.mon.item && ITEMS[c.mon.item]?.held?.startsWith('choice')) c.v.choiceLock = mv.id;
  triggerProtean(b, c, mv, moveType(b, c, mv));

  // ---- かがみがえし（magic_bounce）: 相手の変化技・設置技をそのまま跳ね返す
  if (t && canMagicBounce(c, t, mv)) {
    b.reveal(t);
    b.msg(`${b.nameOf(t)}は かがみがえしで ${mv.name}を はねかえした！`);
    t.v.bouncing = true;
    statusMove(b, t, c, mv);
    t.v.bouncing = false;
    finishUse();
    return;
  }

  // ---- 対象への命中判定
  if (targetsFoe(mv)) {
    if (isFainted(t.mon)) { b.msg('しかし あいてが いない！'); return; }
    if (t.v.protect && mv.special !== 'roar') {
      b.msg(`${b.nameOf(t)}は まもりを かためている！`);
      return;
    }
    if ((t.v.parryPrio || b.sides[t.side].fastGuard) && priorityOf(c, mv, b) > 0) {
      b.msg(`${b.nameOf(t)}は せんせいわざを みきって かわした！`);
      return;
    }
    if (b.sides[t.side].spreadGuard && isSpread(targetOf(mv))) {
      b.msg(`${b.nameOf(t)}は いわの かべに まもられている！`);
      return;
    }
    // ゆめうつつのにわ: 地面に いる 相手には 先制の技が とどかない
    if (b.field.terrain?.id === 'psychic' && grounded(t, b) && priorityOf(c, mv, b) > 0) {
      b.msg(`${b.nameOf(t)}は ふしぎな ちからに まもられている！`);
      return;
    }
    // いたずらずきで 先に だした 変化技は あくタイプに きかない
    if (mv.cat === 'status' && c.ability === 'prankster' && t.types.includes('dark')) {
      b.msg(`${b.nameOf(t)}には きかない みたいだ……`);
      return;
    }
    // こがねのまもり: 相手の変化技を完全無効
    if (blockedByGoldenGuard(b, c, t, mv)) {
      finishUse();
      return;
    }
    if (!checkSpecialPrecondition(b, c, t, mv)) return;
    if (!hits(b, c, t, mv)) {
      b.msg(`しかし ${b.nameOf(t)}には あたらなかった！`);
      c.v.metronomeMove = undefined; c.v.metronomeCount = 0;
      if (mv.special === 'explosion') faintUser(b, c);
      return;
    }
  }

  if (mv.cat === 'status') statusMove(b, c, t, mv);
  else attack(b, c, t, mv);
  finishUse();
}

/**
 * ダブル: 技の 対象を きめる。相手 1 体の技は ねらった 相手が いなければ もう 1 体へ。
 * ひきつける技（draw_fire）と かみなりよせ・みずよせの 特性は 相手 1 体の技を よせる。自分・場の技は 空。
 */
function resolveTargets(b: Battle, c: Combatant, mv: MoveData, aim: Pos | null): Combatant[] {
  const tg = targetOf(mv);
  const foes = b.fielded(other(c.side));
  const ally = b.allyOf(c);
  switch (tg) {
    case 'self': case 'allySide': case 'foeSide': case 'field': return [];
    case 'ally': return ally ? [ally] : [];
    case 'foes': return foes;
    case 'all': return ally ? [...foes, ally] : foes;
    case 'randomFoe': return foes.length ? [foes[Math.floor(b.rng() * foes.length)]] : [];
  }
  // 1 体を ねらう技（foe・any）
  if (aim && aim.side === c.side) {
    const a = b.at(aim);
    return tg === 'any' && a && a !== c && !isFainted(a.mon) ? [a] : [];
  }
  let t = foes.find((f) => f.slot === (aim?.slot ?? c.slot)) ?? foes[0];
  if (!t) return [];
  if (!t.v.drawFire) {
    const lure = foes.find((f) => f.v.drawFire);
    if (lure) t = lure;
    else {
      const type = moveType(b, c, mv);
      const rod = type === 'electric' ? 'lightning_rod' : type === 'water' ? 'storm_drain' : null;
      if (rod && t.ability !== rod) {
        const r = [...foes, ...(ally ? [ally] : [])].find((x) => x !== t && x.ability === rod && !ignoresAbility(c, x));
        if (r) t = r;
      }
    }
  }
  return [t];
}

/** ダブル: 対象ごとに まもる・命中を しらべてから、まとめて あてる（2 体以上なら 威力 0.75 倍） */
function executeDouble(b: Battle, c: Combatant, mv: MoveData, targets: Combatant[]): void {
  const tg = targetOf(mv);
  if (tg === 'self' || tg === 'allySide' || tg === 'foeSide' || tg === 'field') {
    statusMove(b, c, c, mv);
    return;
  }
  if (!targets.length) {
    b.msg(tg === 'ally' ? 'しかし うまく きまらなかった！' : 'しかし あいてが いない！');
    return;
  }
  const spread = isSpread(tg);
  const hit: Combatant[] = [];
  for (const t of targets) {
    if (isFainted(t.mon)) continue;
    const foe = t.side !== c.side;
    if (t.v.protect && mv.special !== 'roar') { b.msg(`${b.nameOf(t)}は まもりを かためている！`); continue; }
    if (foe && (t.v.parryPrio || b.sides[t.side].fastGuard) && priorityOf(c, mv, b) > 0) {
      b.msg(`${b.nameOf(t)}は せんせいわざを みきって かわした！`);
      continue;
    }
    if (spread && b.sides[t.side].spreadGuard) { b.msg(`${b.nameOf(t)}は いわの かべに まもられている！`); continue; }
    if (foe && b.field.terrain?.id === 'psychic' && grounded(t, b) && priorityOf(c, mv, b) > 0) {
      b.msg(`${b.nameOf(t)}は ふしぎな ちからに まもられている！`);
      continue;
    }
    if (foe && mv.cat === 'status' && c.ability === 'prankster' && t.types.includes('dark')) {
      b.msg(`${b.nameOf(t)}には きかない みたいだ……`);
      continue;
    }
    if (!checkSpecialPrecondition(b, c, t, mv)) continue;
    if (!hits(b, c, t, mv)) { b.msg(`しかし ${b.nameOf(t)}には あたらなかった！`); continue; }
    hit.push(t);
  }
  if (!hit.length) {
    if (mv.special === 'explosion') { faintUser(b, c); checkFaints(b, c); }
    return;
  }
  if (mv.cat === 'status') {
    for (const t of hit) {
      if (b.ended) return;
      statusMove(b, c, t, mv);
    }
    return;
  }
  attackMulti(b, c, hit, mv, spread && hit.length > 1);
}

/** 技を使う前の条件（ふいうち・ねこだまし・ゆめくい など）。失敗なら false */
function checkSpecialPrecondition(b: Battle, c: Combatant, t: Combatant, mv: MoveData): boolean {
  const fail = () => { b.msg('しかし うまく きまらなかった！'); return false; };
  switch (mv.special) {
    case 'sucker_punch': {
      const ta = b.isDouble ? b.chosenBy.get(t) : b.chosen[t.side];
      if (t.v.moved || !ta || ta.kind !== 'move') return fail();
      const tm = moveForSlot(t, ta.slot);
      if (tm.cat === 'status') return fail();
      return true;
    }
    case 'fake_out':
      if (c.v.turnsOut > 1) return fail();
      return true;
    case 'dream_eater':
      if (t.mon.status !== 'slp') return fail();
      return true;
    case 'counter':
      if (!c.v.damageTaken || c.v.damageTaken.cat !== 'phys') return fail();
      return true;
    case 'mirror_coat':
      if (!c.v.damageTaken || c.v.damageTaken.cat !== 'spec') return fail();
      return true;
  }
  return true;
}

function spendPp(b: Battle, c: Combatant, slot: number): void {
  const s = c.mon.moves[slot];
  if (!s) return;
  const foes = b.isDouble ? b.fielded(other(c.side)) : [b.sides[c.side === 0 ? 1 : 0].active];
  const cost = foes.some((foe) => foe && foe.ability === 'pressure') ? 2 : 1;
  s.pp = Math.max(0, s.pp - cost);
}

function announce(b: Battle, c: Combatant, mv: MoveData, targets?: Combatant[]): void {
  b.ev.push({ t: 'use', ...pos(c), move: mv.id, ...(targets ? { targets: targets.map((x) => ({ side: x.side, slot: x.slot })) } : {}) });
  if (MOVES[mv.id] && mv.special !== 'struggle') {
    let set = b.shownMoves.get(c.mon.uid);
    if (!set) b.shownMoves.set(c.mon.uid, (set = new Set()));
    set.add(mv.id);
  }
  b.msg(`${b.nameOf(c)}の ${mv.name}！`);
}
