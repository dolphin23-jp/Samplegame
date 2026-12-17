/**
 * バトルエンジンの 攻撃技（ダメージ・連続攻撃・吸収や 無効の 特性・追加効果・接触・反動・技を 出した 自分への 効果）。
 */
import { ABILITIES } from '../../data/abilities';
import { ITEMS } from '../../data/items';
import type { BoostKey, MoveData } from '../../data/schema';
import type { TypeId } from '../../data/types';
import { isFainted } from '../../game/monster';
import { chooseEnemyReplacement } from './ai';
import { chooseReplacementDouble } from './aiDouble';
import type { Battle } from './battle';
import { calcDamage, hasAirBalloon, ignoresAbility, moveEffectiveness, moveType, rollCrit } from './calc';
import { boost, confuse, damage, faintUser, heal, pos, recoil, rememberItem, setStatus, tryStatus } from './effects';
import { checkFaints } from './faint';
import { beforeAttack, chanceOf, hitRange, keepsItem, onHit } from './mihate';
import { anchored } from './mihateAct3';
import { freshBoosts, type Combatant } from './state';
import { switchTo } from './switching';
import { absorbsTokoharu, contactTokoharu, onHitTokoharu } from './tokoharu';
import { absorbsNewEra, checkDisguiseBlock } from './newEra';

const CONTACT_PUNISH = new Set(['rough_skin', 'iron_barbs']);

export function attack(b: Battle, c: Combatant, t: Combatant, mv: MoveData): void {
  if (mv.special === 'pollen_puff' && t.side === c.side) {
    if (heal(b, t, Math.max(1, Math.floor(t.stats.hp / 2)))) b.msg(`${b.nameOf(t)}は おすそわけだまで かいふくした！`);
    else b.msg('しかし うまく きまらなかった！');
    return;
  }
  beforeAttack(b, c, t, mv);
  const type = moveType(b, c, mv);
  const r = strike(b, c, t, mv, type, false);
  if (r === 'absorbed') return;
  if (r === 'immune') {
    if (mv.special === 'explosion') faintUser(b, c);
    return;
  }
  if (mv.special === 'struggle') recoil(b, c, Math.max(1, Math.round(c.stats.hp / 4)), true);
  else afterHit(b, c, t, mv, r.dealt, r.directDealt, r.eff, r.crit);
}

/** ダブル: 何体かに まとめて あてる（ダメージを ぜんぶ 先に、追加効果と 自分への 効果は あとで） */
export function attackMulti(b: Battle, c: Combatant, targets: Combatant[], mv: MoveData, spread: boolean): void {
  if (mv.special === 'pollen_puff' && targets.length === 1 && targets[0].side === c.side) {
    attack(b, c, targets[0], mv);
    return;
  }
  for (const t of targets) beforeAttack(b, c, t, mv);
  const type = moveType(b, c, mv);
  const done: [Combatant, number, number, number][] = [];
  for (const t of targets) {
    const r = strike(b, c, t, mv, type, spread);
    if (typeof r === 'object') done.push([t, r.dealt, r.directDealt, r.eff]);
  }
  if (mv.special === 'struggle') {
    if (done.length) recoil(b, c, Math.max(1, Math.round(c.stats.hp / 4)), true);
    checkFaints(b, c, ...targets);
    return;
  }
  let total = 0;
  for (const [t, dealt, directDealt, eff] of done) {
    afterHit(b, c, t, mv, dealt, directDealt, eff, false, true);
    total += dealt;
  }
  afterUser(b, c, mv, total, done.length > 0);
  checkFaints(b, c, ...targets);
}

/** みがわりに ダメージを うけさせる。うけた 量を かえす */
function hitSubstitute(b: Battle, t: Combatant, amount: number): number {
  const cur = t.v.subHp ?? 0;
  const dealt = Math.min(cur, Math.max(1, amount));
  t.v.subHp = cur - dealt;
  b.msg(`${b.nameOf(t)}の みがわりが ダメージを うけた！`);
  if (t.v.subHp <= 0) {
    t.v.subHp = 0;
    b.msg(`${b.nameOf(t)}の みがわりは きえて しまった！`);
  }
  return dealt;
}

/**
 * 1 体への ダメージ（連続攻撃も ふくむ）。吸収されたら 'absorbed'、きかなければ 'immune'。
 * 追加効果は まだ（afterHit）。spread は まとめて あたる 技が 2 体以上に あたる とき。
 */
function strike(b: Battle, c: Combatant, t: Combatant, mv: MoveData, type: TypeId, spread: boolean): { dealt: number; directDealt: number; eff: number; crit: boolean } | 'absorbed' | 'immune' {
  // 吸収・無効の特性
  if (absorbs(b, c, t, mv, type)) return 'absorbed';
  let eff = moveEffectiveness(b, c, t, mv, type);
  const bypassSub = !!mv.flags?.includes('sound') || c.ability === 'infiltrator';
  if (mv.special === 'fixed_level' || mv.special === 'half_hp' || mv.special === 'super_fang' || mv.special === 'counter'
    || mv.special === 'mirror_coat' || mv.special === 'struggle') {
    if (eff === 0 && mv.special !== 'struggle') {
      b.msg(`${b.nameOf(t)}には きかない みたいだ……`);
      if (type === 'ground' && !t.types.includes('flying')) b.reveal(t);
      return 'immune';
    }
    if (checkDisguiseBlock(b, c, t, bypassSub)) return { dealt: 0, directDealt: 0, eff: 1, crit: false };
    let dmg = 0;
    if (mv.special === 'fixed_level') dmg = c.mon.level;
    else if (mv.special === 'half_hp' || mv.special === 'super_fang') dmg = Math.max(1, Math.floor(t.mon.hp / 2));
    else if (mv.special === 'counter' || mv.special === 'mirror_coat') dmg = (c.v.damageTaken?.amount ?? 0) * 2;
    else dmg = calcDamage(b, c, t, mv, type, false, 1, spread).damage;
    b.ev.push({ t: 'hit', ...pos(t), eff: 1, crit: false });
    if ((t.v.subHp ?? 0) > 0 && !bypassSub) return { dealt: hitSubstitute(b, t, dmg), directDealt: 0, eff: 1, crit: false };
    const dealt = damage(b, t, dmg, mv);
    return { dealt, directDealt: dealt, eff: 1, crit: false };
  }
  if (eff === 0) {
    b.msg(`${b.nameOf(t)}には きかない みたいだ……`);
    // ひこうタイプでないのに じめんの技が きかない → 浮いている 特性だと わかる
    if (type === 'ground' && !t.types.includes('flying') && !hasAirBalloon(t)) b.reveal(t);
    return 'immune';
  }
  // 連続攻撃
  let hitsN = 1;
  const range = hitRange(b, c, mv);
  if (range) {
    const [lo, hi] = range;
    if (c.ability === 'skill_link') hitsN = hi;
    else if (lo === 2 && hi === 5 && c.mon.item && ITEMS[c.mon.item]?.held === 'loaded_dice') hitsN = b.rng() < 0.5 ? 4 : 5;
    else if (lo === 2 && hi === 5) { const r = b.rng(); hitsN = r < 0.35 ? 2 : r < 0.7 ? 3 : r < 0.85 ? 4 : 5; }
    else hitsN = lo + Math.floor(b.rng() * (hi - lo + 1));
  }
  let total = 0;
  let directTotal = 0;
  let anyCrit = false;
  let count = 0;
  for (let i = 0; i < hitsN; i++) {
    if (isFainted(t.mon) || isFainted(c.mon)) break;
    if (checkDisguiseBlock(b, c, t, bypassSub)) {
      count++;
      continue;
    }
    const crit = rollCrit(b, c, t, mv);
    const roll = 85 + Math.floor(b.rng() * 16);
    const tItem = mv.special === 'ignore_item' ? undefined : (t.mon.item ? ITEMS[t.mon.item] : undefined);
    const r = calcDamage(b, c, t, mv, type, crit, roll / 100, spread);
    eff = r.eff;
    if (eff > 1 && tItem?.held === 'resist_berry' && tItem.heldType === type && !((t.v.subHp ?? 0) > 0 && !bypassSub)) {
      b.revealItem(t);
      t.mon.item = null;
      b.msg(`${b.nameOf(t)}の ${tItem.name}が ばつぐんの いりょくを よわめた！`);
    }
    b.ev.push({ t: 'hit', ...pos(t), eff, crit });
    if ((t.v.subHp ?? 0) > 0 && !bypassSub) {
      total += hitSubstitute(b, t, r.damage);
    } else {
      const dealt = damage(b, t, r.damage, mv);
      total += dealt;
      directTotal += dealt;
    }
    anyCrit ||= crit;
    count++;
    if (crit) b.msg('きゅうしょを とらえた！');
  }
  if (total > 0 && t.side !== c.side) c.v.allyHitTarget = { side: t.side, slot: t.slot };
  if (hitsN > 1) b.msg(`${count}かい あたった！`);
  if (eff > 1) b.msg(b.isDouble ? `${b.nameOf(t)}に ばつぐんに きいた！` : 'ばつぐんに きいた！');
  else if (eff < 1) b.msg(b.isDouble ? `${b.nameOf(t)}には あまり きいていない ようだ……` : 'あまり きいていない ようだ……');
  return { dealt: total, directDealt: directTotal, eff, crit: anyCrit };
}

/** 吸収・無効の特性。吸収したら true */
function absorbs(b: Battle, c: Combatant, t: Combatant, mv: MoveData, type: TypeId): boolean {
  if (ignoresAbility(c, t)) return false;
  const ab = t.ability;
  const healIt = () => {
    b.reveal(t);
    if (!heal(b, t, Math.floor(t.stats.hp / 4))) b.msg(`${b.nameOf(t)}には きかない みたいだ……`);
    else b.msg(`${b.nameOf(t)}は ${ABILITIES[ab].name}で かいふくした！`);
    return true;
  };
  if (type === 'water' && (ab === 'water_absorb' || ab === 'dry_skin')) return healIt();
  if (type === 'electric' && ab === 'volt_absorb') return healIt();
  if (type === 'ice' && ab === 'hatsunetsu') return healIt();
  if (type === 'fire' && ab === 'flash_fire') {
    b.reveal(t);
    t.v.flashFire = true;
    b.msg(`${b.nameOf(t)}の ほのおの いきおいが ました！`);
    return true;
  }
  const catchIt = (bs: Partial<Record<BoostKey, number>>) => {
    b.reveal(t);
    b.msg(`${b.nameOf(t)}は ${ABILITIES[ab].name}で わざを うけとめた！`);
    boost(b, t, bs, true);
    return true;
  };
  if (type === 'grass' && ab === 'sap_sipper') return catchIt({ atk: 1 });
  if (type === 'electric' && ab === 'lightning_rod') return catchIt({ spa: 1 });
  if (type === 'poison' && ab === 'dokumi') return catchIt({ spa: 1 });
  if (type === 'water' && ab === 'storm_drain') return catchIt({ spa: 1 });
  if (mv.flags?.includes('sound') && ab === 'soundproof') { b.reveal(t); b.msg(`${b.nameOf(t)}には きこえて いない みたいだ……`); return true; }
  if (absorbsTokoharu(b, t, mv, type)) return true;
  if (absorbsNewEra(b, t, type)) return true;
  return false;
}

/**
 * ダメージのあとの処理（反動・吸収・追加効果・接触の特性・持ち物）。
 * multi（ダブルで まとめて あてた とき）は 相手ごとの 効果だけ。自分への 効果は afterUser で 1 回。
 */
function afterHit(b: Battle, c: Combatant, t: Combatant, mv: MoveData, dealt: number, directDealt: number, eff: number, _crit: boolean, multi = false): void {
  if (directDealt > 0) {
    t.v.damageTaken = { amount: directDealt, cat: mv.cat };
    // こおりは ほのおの技で とける
    if (t.mon.status === 'frz' && moveType(b, c, mv) === 'fire' && !isFainted(t.mon)) {
      setStatus(b, t, null);
      b.msg(`${b.nameOf(t)}の こおりが とけた！`);
    }
    // ふうせんが 割れる
    if (!isFainted(t.mon) && hasAirBalloon(t)) {
      b.revealItem(t);
      t.v.balloonPopped = true;
      t.mon.item = null;
      b.msg(`${b.nameOf(t)}の ふうせんが われた！`);
    }
    // じゃくてんほけん: こうかばつぐんを うけて 生きのこったら 攻撃・特攻 +2
    if (eff > 1 && !isFainted(t.mon) && t.mon.item && ITEMS[t.mon.item]?.held === 'weakness_policy') {
      b.revealItem(t);
      t.mon.item = null;
      b.msg(`${b.nameOf(t)}の じゃくてんほけんが はつどうした！`);
      boost(b, t, { atk: 2, spa: 2 }, true);
    }
  }
  // 吸収（みがわりを 殴った ときも ダメージぶん 吸収は しない）
  if (mv.drain && directDealt > 0 && !isFainted(c.mon)) {
    const amt = Math.max(1, Math.floor(directDealt * mv.drain));
    if (heal(b, c, amt)) b.msg(`${b.nameOf(t)}から たいりょくを すいとった！`);
  }
  if (!multi) recoilAndOrb(b, c, mv, dealt);
  // 接触の特性・持ち物（みがわりに 吸われた ときは 起きない。なぐりのてぶくろ＋パンチ技は 非接触）
  const gloveBypass = !!(mv.flags?.includes('punch') && c.mon.item && ITEMS[c.mon.item]?.held === 'punch_glove');
  if (directDealt > 0 && mv.flags?.includes('contact') && !gloveBypass && !isFainted(c.mon)) contactEffects(b, c, t);
  if (directDealt > 0) {
    onHit(b, c, t, mv, directDealt);
    onHitTokoharu(b, c, t, mv, directDealt);
  }
  // 受けたときの特性
  if (directDealt > 0 && !isFainted(t.mon)) {
    if (t.ability === 'weak_armor' && mv.cat === 'phys') { b.reveal(t); boost(b, t, { def: -1, spe: 2 }, true); }
    if (t.ability === 'justified' && moveType(b, c, mv) === 'dark') { b.reveal(t); boost(b, t, { atk: 1 }, true); }
  }
  // 追加効果
  if (directDealt > 0 && !isFainted(t.mon)) secondary(b, c, t, mv);
  else if (dealt > 0 && mv.boosts && mv.boostSelf && !isFainted(c.mon)) secondary(b, c, t, mv);
  // 技ごとの特別な効果
  switch (mv.special) {
    case 'knock_off':
      if (t.mon.item && !isFainted(t.mon) && directDealt > 0 && !keepsItem(b, t)) {
        b.revealItem(t);
        b.msg(`${b.nameOf(t)}の ${ITEMS[t.mon.item]?.name ?? 'もちもの'}を はたきおとした！`);
        if (t.side === 0) rememberItem(b, t.mon);
        t.mon.item = null;
      }
      break;
    case 'thief':
      if (!c.mon.item && t.mon.item && directDealt > 0 && !keepsItem(b, t)) {
        b.revealItem(t);
        b.msg(`${b.nameOf(c)}は ${ITEMS[t.mon.item]?.name ?? 'もちもの'}を うばいとった！`);
        if (t.side === 0) rememberItem(b, t.mon);
        else if (b.opts.kind === 'trainer') rememberItem(b, c.mon);
        c.mon.item = t.mon.item;
        b.revealItem(c);
        t.mon.item = null;
      }
      break;
    case 'clear_smog':
      if (directDealt > 0 && !isFainted(t.mon)) {
        t.boosts = freshBoosts();
        b.msg(`${b.nameOf(t)}の のうりょくの へんかが もとに もどった！`);
      }
      break;
    case 'rapid_spin':
    case 'recharge':
    case 'explosion':
    case 'pivot':
    case 'shell_pivot':
      if (!multi) userSpecial(b, c, mv);
      break;
    case 'fake_out': {
      const cloak = !!t.mon.item && ITEMS[t.mon.item]?.held === 'covert_cloak';
      if (directDealt > 0 && !isFainted(t.mon) && t.ability !== 'inner_focus' && !cloak) t.v.flinch = true;
      break;
    }
  }
  // 被弾時の強制交代もちもの（にげだしボタン・おいはらいカード）
  if (directDealt > 0 && !isFainted(t.mon) && t.mon.item) {
    const held = ITEMS[t.mon.item]?.held;
    if (held === 'eject_button') {
      const hasBench = b.isDouble
        ? b.benchOf(t.side, t.slot).length > 0
        : b.sides[t.side].party.some((m, i) => !isFainted(m) && i !== t.index);
      if (hasBench) {
        b.revealItem(t);
        t.mon.item = null;
        b.msg(`${b.nameOf(t)}の にげだしボタンが はたらいた！`);
        triggerPivot(b, t);
      }
    } else if (held === 'red_card' && !isFainted(c.mon) && !anchored(b, c)) {
      const bench = b.isDouble
        ? b.benchOf(c.side, c.slot)
        : b.sides[c.side].party.map((m, i) => (!isFainted(m) && i !== c.index ? i : -1)).filter((i) => i >= 0);
      if (bench.length) {
        b.revealItem(t);
        t.mon.item = null;
        b.msg(`${b.nameOf(t)}は ${b.nameOf(c)}に おいはらいカードを みせた！`);
        const pick = bench[Math.floor(b.rng() * bench.length)];
        switchTo(b, c.side, pick, false, true, c.slot);
      }
    }
  }
  // うつせみ: 致死攻撃を耐えたあとに即控えと交代
  if (t.v.moltPending) {
    t.v.moltPending = false;
    if (!isFainted(t.mon)) triggerPivot(b, t);
  }
  if (!multi) checkFaints(b, c, t);
}

/** ひきかえしパック: 能力低下で 交代待機している モンスターを 控えと 交代させる */
export function flushEjectPack(b: Battle): void {
  if (b.ended || b.pendingPivot !== null) return;
  for (const s of [0, 1] as const) {
    for (const c of b.fielded(s)) {
      if (!c.v.ejectPackPending) continue;
      c.v.ejectPackPending = false;
      if (isFainted(c.mon) || !c.mon.item || ITEMS[c.mon.item]?.held !== 'eject_pack') continue;
      const hasBench = b.isDouble
        ? b.benchOf(c.side, c.slot).length > 0
        : b.sides[c.side].party.some((m, i) => !isFainted(m) && i !== c.index);
      if (!hasBench) continue;
      b.revealItem(c);
      c.mon.item = null;
      b.sides[c.side].ejectGuardNext = true;
      b.msg(`${b.nameOf(c)}は ひきかえしパックで さがった！`);
      triggerPivot(b, c);
      return;
    }
  }
}

/** 交代技（とんぼ返り・すてゼリフ・ぬけがらがえり・うつせみ）の 交代処理 */
export function triggerPivot(b: Battle, c: Combatant): void {
  if (c.ability === 'clean_exit') { b.reveal(c); b.sides[c.side].cleanExit = true; }
  if (b.isDouble) {
    if (isFainted(c.mon) || !b.benchOf(c.side, c.slot).length) return;
    if (c.side === 0 && !b.isPartnerMon(c)) { b.pendingPivot = 0; b.pivotSlot = c.slot; } else {
      const next = chooseReplacementDouble(b, c.side, c.slot, true, c.side === 0 ? b.partnerLevel : undefined);
      if (next >= 0) switchTo(b, c.side, next, true, false, c.slot);
    }
    return;
  }
  if (!isFainted(c.mon) && b.sides[c.side].party.some((m, i) => !isFainted(m) && i !== c.index)) {
    if (c.side === 0) b.pendingPivot = 0;
    else {
      const next = chooseEnemyReplacement(b, true);
      if (next >= 0) switchTo(b, 1, next);
    }
  }
}

/** 技を 出した 自分に はたらく 効果（はらう・反動で うごけない・ばくはつ・交代） */
function userSpecial(b: Battle, c: Combatant, mv: MoveData): void {
  switch (mv.special) {
    case 'rapid_spin':
      if (!isFainted(c.mon)) {
        const h = b.sides[c.side].hazards;
        if (h.rocks || h.spikes || h.tspikes || h.crack || h.web || h.mire || c.v.leechSeed) b.msg(`${b.nameOf(c)}は まわりの ものを はらいのけた！`);
        h.rocks = false; h.spikes = 0; h.tspikes = 0; h.crack = false; h.web = false; h.mire = false; c.v.leechSeed = false;
        boost(b, c, { spe: 1 }, true);
      }
      break;
    case 'recharge':
      if (!isFainted(c.mon)) c.v.recharge = true;
      break;
    case 'explosion':
      faintUser(b, c);
      break;
    case 'pivot':
      triggerPivot(b, c);
      break;
    case 'shell_pivot':
      if (!isFainted(c.mon)) {
        b.sides[c.side].shellGuardNext = true;
        triggerPivot(b, c);
      }
      break;
  }
}

/** 反動と ちからのほうじゅ・かいがらのすず */
function recoilAndOrb(b: Battle, c: Combatant, mv: MoveData, dealt: number): void {
  // 反動
  if (mv.recoil && dealt > 0 && c.ability !== 'rock_head' && c.ability !== 'magic_guard') {
    recoil(b, c, Math.max(1, Math.floor(dealt * mv.recoil)), false);
  }
  // ちからのほうじゅ
  if (dealt > 0 && c.mon.item && ITEMS[c.mon.item]?.held === 'life_orb' && c.ability !== 'magic_guard' && !isFainted(c.mon)) {
    b.revealItem(c);
    damage(b, c, Math.max(1, Math.floor(c.stats.hp / 10)));
    b.msg(`${b.nameOf(c)}は いのちを すこし けずった！`);
  }
  // かいがらのすず
  if (dealt > 0 && c.mon.item && ITEMS[c.mon.item]?.held === 'shell_bell' && !isFainted(c.mon)) {
    const amt = Math.max(1, Math.floor(dealt / 8));
    if (heal(b, c, amt)) { b.revealItem(c); b.msg(`${b.nameOf(c)}は かいがらのすずで すこし かいふくした！`); }
  }
}

/** ダブル: まとめて あてた あとの 自分への 効果（反動・ほうじゅ・はらう・反動で うごけない・ばくはつ・交代）。any は 1 体でも あたった */
function afterUser(b: Battle, c: Combatant, mv: MoveData, total: number, any: boolean): void {
  recoilAndOrb(b, c, mv, total);
  if (any || mv.special === 'explosion') userSpecial(b, c, mv);
}

function contactEffects(b: Battle, c: Combatant, t: Combatant): void {
  const ab = t.ability;
  if (CONTACT_PUNISH.has(ab) && c.ability !== 'magic_guard') {
    b.reveal(t);
    damage(b, c, Math.max(1, Math.floor(c.stats.hp / 8)));
    b.msg(`${b.nameOf(c)}は ${ABILITIES[ab].name}で きずついた！`);
  }
  if (t.mon.item && ITEMS[t.mon.item]?.held === 'rocky_helmet' && c.ability !== 'magic_guard' && !isFainted(c.mon)) {
    b.revealItem(t);
    damage(b, c, Math.max(1, Math.floor(c.stats.hp / 6)));
    b.msg(`${b.nameOf(c)}は とげとげかぶとで きずついた！`);
  }
  if (b.rng() < 0.3 && !isFainted(c.mon)) {
    let ok = false;
    if (ab === 'static') ok = tryStatus(b, t, c, 'par', true);
    else if (ab === 'flame_body') ok = tryStatus(b, t, c, 'brn', true);
    else if (ab === 'poison_point') ok = tryStatus(b, t, c, 'psn', true);
    else if (ab === 'akahara') ok = tryStatus(b, t, c, 'tox', true);
    if (ok) b.reveal(t);
  }
  if (ab === 'stamina' && !isFainted(t.mon)) { b.reveal(t); boost(b, t, { def: 1 }, true); }
  contactTokoharu(b, c, t);
}

function secondary(b: Battle, c: Combatant, t: Combatant, mv: MoveData): void {
  if (c.ability === 'sheer_force' && (mv.statusChance || mv.flinch || mv.confuse || (mv.boosts && !mv.boostSelf && mv.boostChance))) return;
  const cloak = !!t.mon.item && ITEMS[t.mon.item]?.held === 'covert_cloak';
  const shield = (t.ability === 'shield_dust' && !ignoresAbility(c, t)) || cloak;
  const mult = c.ability === 'serene_grace' ? 2 : 1;
  const roll = (p: number) => b.rng() * 100 < p * mult;
  if (mv.status && mv.statusChance && !shield && !isFainted(t.mon) && roll(chanceOf(b, c, mv, mv.statusChance))) tryStatus(b, c, t, mv.status, false);
  if (mv.flinch && !shield && !isFainted(t.mon) && !t.v.moved && t.ability !== 'inner_focus' && roll(mv.flinch)) t.v.flinch = true;
  if (mv.confuse && !shield && !isFainted(t.mon) && roll(mv.confuse)) confuse(b, t);
  if (mv.boosts) {
    const p = chanceOf(b, c, mv, mv.boostChance ?? 100);
    if (mv.boostSelf) { if (!isFainted(c.mon) && roll(p)) boost(b, c, mv.boosts, true); }
    else if (!shield && !isFainted(t.mon) && roll(p)) boost(b, t, mv.boosts, false, c);
  }
}
