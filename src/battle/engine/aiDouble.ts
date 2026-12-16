/**
 * ダブルバトルの AI（2 対 2）。シングルの AI（ai.ts）の 部品を「自分の 1 体 × 相手の 1 体」の 組ごとに つかい、
 * 場の 2 体の 行動を いっしょに きめる。フェアに たたかう きまりは シングルと おなじ（見えた ことだけで 考える）。
 *
 * レベル 0: つかえる技と ねらいを でたらめに
 * レベル 1: 1 体ずつ 点数で 重みづけ（ばつぐんの 相手を ねらう。まとめて あたる技で 味方を まきこまない）
 * レベル 2: 2 体の 組みあわせで 最善（2 体で 1 体を 倒しきる 集中攻撃、倒しすぎの むだを さける、
 *          まもる・おうえん・ひきつけ・まとめてガードの 使いどき、交代先が かさならない、道具は 1 ターン 1 つ）
 * レベル 3: さらに 集中攻撃を おもく 見る
 *
 * タッグバトルの 味方トレーナー（こちらの 2 枠め）は choosePartnerActions。1 体ぶんの 候補を おなじ 点数で えらぶ
 * （となりの プレイヤーの モンスターを まきこむ まとめ技は その ぶん 減点。道具は つかわない。交代は 自分の 控えだけ）。
 */
import { isSpread, MOVES, picksTarget, targetOf } from '../../data/moves';
import type { MoveData } from '../../data/schema';
import { isFainted } from '../../game/monster';
import {
  aiLevel, damageRange, hazardLoss, itemOption, koChance, makeCtx, matchupOf, movesSeenBy, scoreMove, switchOption, viewOf,
  type ChooseOpts, type Ctx, type DmgRange,
} from './ai';
import type { Battle } from './battle';
import type { Action, Combatant, Pos, Side } from './state';

const otherSide = (s: Side): Side => (s === 0 ? 1 : 0);

/** タッグの 味方トレーナーが プレイヤーの モンスターを まきこむ ときの 減点の 倍率（相手どうしの 味方より おもく） */
const PARTNER_ALLY_CARE = 2.5;

/** 1 つの 相手への 見こみ（集中攻撃の 判定用） */
interface Hit { slot: number; avg: number; ko: number; hp: number }

interface Opt {
  action: Action;
  score: number;
  /** 相手ごとの 見こみ ダメージ（1 体を ねらう技は 1 つ、まとめて あたる技は 全員） */
  hits: Hit[];
  /** 味方を まきこむ ぶんの 減点（もう 1 体が まもるなら なし） */
  allyCost: number;
  kind: 'attack' | 'spread' | 'protect' | 'cheer' | 'lure' | 'guard' | 'status' | 'switch' | 'item';
  /** ダブル連携評価用の補助メタ情報 */
  special?: string;
  isSetup?: boolean;
  isPhysical?: boolean;
  slowAlly?: boolean;
}

const scaled = (d: DmgRange, k: number): DmgRange => ({ ...d, min: Math.floor(d.min * k), max: Math.floor(d.max * k), avg: d.avg * k });

/** かみなりよせ・みずよせで よせられる 先（見えている 特性と 味方の 特性で） */
function redirected(b: Battle, side: Side, c: Combatant, mv: MoveData, t: Combatant, ally: Combatant | null): Combatant {
  const type = b.moveType(c, mv);
  const rod = type === 'electric' ? 'lightning_rod' : type === 'water' ? 'storm_drain' : null;
  if (!rod || c.ability === 'mold_breaker') return t;
  const vt = viewOf(b, side, t);
  if (vt.ability === rod) return t;
  if (ally && ally.ability === rod) return ally;
  const foe = b.fielded(t.side).find((f) => f !== t && viewOf(b, side, f).ability === rod);
  return foe ?? t;
}

/** まとめて あたる 攻撃の 点数（相手 全員の 合計。2 体以上なら 0.75 倍で 見積もる） */
function spreadScore(b: Battle, ctxs: Ctx[], c: Combatant, mv: MoveData, ally: Combatant | null): { score: number; hits: Hit[]; allyCost: number } {
  const all = targetOf(mv) === 'all';
  const n = ctxs.length + (all && ally ? 1 : 0);
  const k = n > 1 ? 0.75 : 1;
  const hits: Hit[] = [];
  let score = 0;
  for (const ctx of ctxs) {
    const f = ctx.foe;
    const d = scaled(damageRange(b, c, f, mv), k);
    const hp = Math.max(1, f.mon.hp);
    const ko = koChance(d, f, mv);
    let s = Math.min(1, d.avg / hp) * 100 * d.acc + ko * 60 + (ko >= 0.999 ? 30 : 0);
    // 先に 倒されそうなら 下げる（シングルと おなじ）
    const dieFirst = (1 - (b.speedOf(c) >= b.speedOf(ctx.foeRaw) ? 1 : 0)) * ctx.threat.koP * ctx.threat.actP;
    s *= Math.max(0.2, 1 - dieFirst);
    score += s;
    hits.push({ slot: ctx.foeRaw.slot, avg: d.avg * d.acc, ko, hp });
  }
  if (mv.special === 'explosion') {
    const myAlive = b.sides[c.side].party.filter((m) => !isFainted(m)).length;
    score *= myAlive <= 1 ? 0.1 : c.mon.hp * 4 < c.stats.hp ? 0.9 : 0.3;
  }
  if (mv.special === 'recharge') score *= 0.6;
  if (mv.boostSelf && mv.boosts && Object.values(mv.boosts).some((x) => (x ?? 0) < 0)) score *= 0.88;
  if (mv.status && mv.statusChance) score += (mv.statusChance / 100) * 10 * ctxs.length;
  if (mv.boosts && !mv.boostSelf) score += ((mv.boostChance ?? 100) / 100) * 8 * ctxs.length;
  // 味方を まきこむ: 味方の ことは すべて わかる。きかない（とくせい・タイプ）なら 減点なし
  let allyCost = 0;
  if (all && ally) {
    const d = scaled(damageRange(b, c, ally, mv), k);
    if (d.avg > 0) allyCost = (Math.min(1, d.avg / Math.max(1, ally.mon.hp)) * 100 * d.acc + koChance(d, ally, mv) * 200) * 1.5;
  }
  return { score, hits, allyCost };
}

/** まとめてガードの 価値（相手が まとめて あたる 攻撃を もっていそうなら） */
function guardValue(b: Battle, side: Side, c: Combatant, ctxs: Ctx[]): number {
  if (c.v.protectChain > 0) return 1;
  let v = 0;
  for (const ctx of ctxs) {
    const known = new Set(b.knownMoves(ctx.foeRaw.mon));
    for (const m of movesSeenBy(b, side, ctx.foeRaw)) {
      if (m.cat === 'status' || !isSpread(targetOf(m))) continue;
      const w = known.has(m.id) ? 1 : 0.5;
      const dmg = Math.max(...b.fielded(side).map((x) => damageRange(b, ctx.foe, x, m).avg / Math.max(1, x.mon.hp)));
      v = Math.max(v, 50 * w * Math.min(1, dmg * 1.5));
    }
  }
  return v > 0 ? v : -1;
}

/** はやわざガードの 価値（相手が 先制技を もっていそうなら） */
function fastGuardValue(b: Battle, side: Side, c: Combatant, ctxs: Ctx[]): number {
  if (c.v.protectChain > 0) return 1;
  let v = 0;
  for (const ctx of ctxs) {
    const known = new Set(b.knownMoves(ctx.foeRaw.mon));
    for (const m of movesSeenBy(b, side, ctx.foeRaw)) {
      if ((m.prio ?? 0) <= 0 || m.cat === 'status') continue;
      if (m.special === 'fake_out' && ctx.foeRaw.v.turnsOut > 0) continue;
      const w = known.has(m.id) ? 1 : 0.45;
      const base = m.special === 'fake_out' ? 48 : 34;
      v = Math.max(v, base * w);
    }
  }
  return v > 0 ? v : -1;
}

/** 自分の 1 体の 候補（行動と 点数） */
function optionsFor(b: Battle, side: Side, lv: number, c: Combatant, bag: readonly string[] | undefined): Opt[] {
  const foes = b.fielded(otherSide(side));
  const ally = b.allyOf(c);
  // 交代先に しない 番号（場に いる・ほかの トレーナーの 手持ち（タッグ））
  const bench = b.benchOf(side, c.slot);
  const exclude = b.sides[side].party.map((_m, i) => i).filter((i) => !bench.includes(i));
  const ctxs = foes.map((f) => ({ ...makeCtx(b, side, lv, c, f), exclude }));
  if (!ctxs.length) return [{ action: { kind: 'move', slot: Math.max(-1, b.usableMovesOf(c).indexOf(true)) }, score: 0, hits: [], allyCost: 0, kind: 'status' }];
  // いちばん こわい 相手（自分の 積み・回復・場の技は この 相手を 見て きめる）
  const main = [...ctxs].sort((x, y) => y.threat.avg * y.threat.actP - x.threat.avg * x.threat.actP)[0];
  const slots = c.mon.moves.map((_, i) => i).filter((i) => b.canUseMove(c, i));
  if (!slots.length) return [{ action: { kind: 'move', slot: -1 }, score: 1, hits: [], allyCost: 0, kind: 'attack' }];
  const out: Opt[] = [];
  const pos = (x: Combatant): Pos => ({ side: x.side, slot: x.slot });
  const allyCare = b.isPartnerMon(c) ? PARTNER_ALLY_CARE : 1;
  const maxFoeSpe = Math.max(...foes.map((f) => b.speedOf(f)));
  const mySlow = b.field.trickRoom > 0 ? b.speedOf(c) > maxFoeSpe : b.speedOf(c) < maxFoeSpe;
  const allySlow = !!ally && (b.field.trickRoom > 0 ? b.speedOf(ally) > maxFoeSpe : b.speedOf(ally) < maxFoeSpe);
  const myFasterThanAlly = !!ally && (b.field.trickRoom > 0 ? b.speedOf(c) < b.speedOf(ally) : b.speedOf(c) > b.speedOf(ally));
  for (const i of slots) {
    const mv = MOVES[c.mon.moves[i].id];
    if (!mv) continue;
    const tg = targetOf(mv);
    const move = (aim?: Pos): Action => (aim ? { kind: 'move', slot: i, aim } : { kind: 'move', slot: i });
    if (mv.cat !== 'status') {
      // おすそわけだま: 味方が大きく削れていれば回復選択肢も候補に追加
      if (mv.special === 'pollen_puff' && ally && !isFainted(ally.mon) && ally.mon.hp < ally.stats.hp) {
        const missing = 1 - ally.mon.hp / ally.stats.hp;
        const healScore = missing >= 0.45 ? 38 + missing * 55 : missing >= 0.25 ? 16 : -1;
        out.push({ action: move(pos(ally)), score: healScore, hits: [], allyCost: 0, kind: 'status', special: 'pollen_puff_heal' });
      }
      if (isSpread(tg)) {
        const r = spreadScore(b, ctxs, c, mv, ally);
        out.push({ action: move(), score: r.score - r.allyCost * allyCare, hits: r.hits, allyCost: r.allyCost, kind: 'spread', special: mv.special, isPhysical: mv.cat === 'phys' });
        continue;
      }
      if (tg === 'randomFoe') {
        const ss = ctxs.map((x) => scoreMove(x, mv));
        const hits = ctxs.map((x) => { const d = damageRange(b, c, x.foe, mv); return { slot: x.foeRaw.slot, avg: (d.avg * d.acc) / ctxs.length, ko: koChance(d, x.foe, mv) / ctxs.length, hp: x.foe.mon.hp }; });
        out.push({ action: move(), score: ss.reduce((a, x) => a + x, 0) / ss.length, hits, allyCost: 0, kind: 'attack', special: mv.special, isPhysical: mv.cat === 'phys' });
        continue;
      }
      for (const ctx of ctxs) {
        const to = redirected(b, side, c, mv, ctx.foeRaw, ally);
        if (to.side === side) { out.push({ action: move(pos(ctx.foeRaw)), score: -1, hits: [], allyCost: 0, kind: 'attack' }); continue; }
        const real = ctxs.find((x) => x.foeRaw === to) ?? ctx;
        const d = damageRange(b, c, real.foe, mv);
        const s = scoreMove(real, mv);
        out.push({
          action: move(pos(ctx.foeRaw)), score: s,
          hits: [{ slot: real.foeRaw.slot, avg: d.avg * d.acc, ko: koChance(d, real.foe, mv), hp: real.foe.mon.hp }],
          allyCost: 0, kind: 'attack', special: mv.special, isPhysical: mv.cat === 'phys', slowAlly: mySlow,
        });
      }
      continue;
    }
    // ---- 変化技
    switch (mv.special) {
      case 'ally_cheer':
        out.push({ action: move(ally ? pos(ally) : undefined), score: !ally ? -1 : lv <= 1 ? 12 : 0, hits: [], allyCost: 0, kind: 'cheer', special: 'ally_cheer' });
        continue;
      case 'draw_fire':
        out.push({ action: move(), score: !ally ? -1 : c.mon.hp * 3 < c.stats.hp ? 2 : 12, hits: [], allyCost: 0, kind: 'lure', special: 'draw_fire' });
        continue;
      case 'spread_guard':
        out.push({ action: move(), score: guardValue(b, side, c, ctxs), hits: [], allyCost: 0, kind: 'guard', special: 'spread_guard' });
        continue;
      case 'fast_guard':
        out.push({ action: move(), score: fastGuardValue(b, side, c, ctxs), hits: [], allyCost: 0, kind: 'guard', special: 'fast_guard' });
        continue;
      case 'coaching': {
        const ok = !!ally && !isFainted(ally.mon) && ally.boosts.atk < 4;
        const s = !ok ? -1 : ally!.stats.atk >= ally!.stats.spa ? 28 : 8;
        out.push({ action: move(ally ? pos(ally) : undefined), score: s, hits: [], allyCost: 0, kind: 'status', special: 'coaching' });
        continue;
      }
      case 'life_dew': {
        const myMiss = 1 - c.mon.hp / c.stats.hp;
        const alMiss = ally && !isFainted(ally.mon) ? 1 - ally.mon.hp / ally.stats.hp : 0;
        const total = myMiss + alMiss;
        const s = total >= 0.65 ? 30 + total * 35 : total >= 0.35 ? 14 : -1;
        out.push({ action: move(), score: s, hits: [], allyCost: 0, kind: 'status', special: 'life_dew' });
        continue;
      }
      case 'after_you': {
        const s = ally && !isFainted(ally.mon) && myFasterThanAlly && allySlow ? 14 : -1;
        out.push({ action: move(ally ? pos(ally) : undefined), score: s, hits: [], allyCost: 0, kind: 'status', special: 'after_you', slowAlly: allySlow });
        continue;
      }
      case 'psych_up_ally': {
        if (!ally || isFainted(ally.mon)) { out.push({ action: move(), score: -1, hits: [], allyCost: 0, kind: 'status' }); continue; }
        let gain = 0;
        for (const k of ['atk', 'def', 'spa', 'spd', 'spe'] as const) gain += Math.max(0, ally.boosts[k] - c.boosts[k]);
        out.push({ action: move(pos(ally)), score: gain >= 2 ? 22 + gain * 14 : -1, hits: [], allyCost: 0, kind: 'status', special: 'psych_up_ally' });
        continue;
      }
      case 'ally_switch': {
        const s = ally && !isFainted(ally.mon) && c.mon.hp * 2 >= c.stats.hp && c.v.lastMove !== mv.id ? 14 : -1;
        out.push({ action: move(), score: s, hits: [], allyCost: 0, kind: 'status', special: 'ally_switch' });
        continue;
      }
    }
    if (picksTarget(tg)) {
      for (const ctx of ctxs) out.push({ action: move(pos(ctx.foeRaw)), score: scoreMove(ctx, mv), hits: [], allyCost: 0, kind: 'status', special: mv.special });
      continue;
    }
    if (tg === 'foes' || tg === 'all') {
      const ss = ctxs.map((x) => scoreMove(x, mv)).filter((x) => x > 0);
      out.push({ action: move(), score: ss.length ? ss.reduce((a, x) => a + x, 0) * 0.85 : -1, hits: [], allyCost: 0, kind: 'status', special: mv.special });
      continue;
    }
    let s = scoreMove(main, mv);
    let kind: Opt['kind'] = 'status';
    if (mv.special === 'protect') {
      kind = 'protect';
      const kp = 1 - ctxs.reduce((a, x) => a * (1 - x.threat.koP * x.threat.actP), 1);
      if (lv >= 2 && c.v.protectChain === 0 && kp > 0.5) s = Math.max(s, 18 + 20 * kp);
    }
    const isSetup = !!(mv.special === 'trick_room' || mv.special === 'tailwind' || (mv.boostSelf && mv.boosts && Object.values(mv.boosts).some((v) => (v ?? 0) > 0)));
    out.push({ action: move(), score: s, hits: [], allyCost: 0, kind, special: mv.special, isSetup });
  }
  if (lv >= 2 && !b.isWild) {
    const sw = switchOption(main);
    if (sw) out.push({ action: sw.action, score: sw.score, hits: [], allyCost: 0, kind: 'switch' });
    if (bag?.length) {
      const it = itemOption(main, bag);
      if (it) out.push({ action: it.action, score: it.score, hits: [], allyCost: 0, kind: 'item' });
    }
  }
  return out;
}

/** 2 体の 組みあわせの 上乗せ（集中攻撃・倒しすぎ・おうえん・ひきつけ・ねこだまし展開・コーチ・さきゆずり・れんけい） */
function synergy(a: Opt, p: Opt, lv: number, foesAlive: number): number {
  let v = 0;
  if (a.allyCost > 0 && p.kind === 'protect') v += a.allyCost;
  if (a.kind === 'cheer') {
    const attack = p.kind === 'attack' || p.kind === 'spread';
    v += attack && p.score > 0 ? Math.min(60, 0.45 * p.score) : -20;
  }
  if (a.kind === 'lure') v += p.isSetup ? 36 : p.kind === 'status' || p.kind === 'cheer' || p.kind === 'switch' ? 22 : 6;
  // びっくりパチン（ねこだまし）＋味方のトリル／おいかぜ／積み技
  if (a.special === 'fake_out' && p.isSetup) v += 32;
  // かけごえコーチ＋味方の物理攻撃
  if (a.special === 'coaching' && p.isPhysical && (p.kind === 'attack' || p.kind === 'spread')) v += 24;
  // さきゆずり＋鈍足味方の高火力攻撃
  if (a.special === 'after_you' && (p.kind === 'attack' || p.kind === 'spread') && p.score > 25) v += 34;
  // 集中攻撃（a を 基準に 1 回だけ 数える）
  for (const h of a.hits) {
    const q = p.hits.find((x) => x.slot === h.slot);
    if (!q) continue;
    // れんけいアタックが同じ相手を狙うときの追加ボーナス
    if (a.special === 'focus_fire' || p.special === 'focus_fire') v += 22;
    if (h.ko < 0.5 && q.ko < 0.5 && h.avg + q.avg >= h.hp) v += lv >= 3 ? 45 : 30;
    else if (foesAlive >= 2 && a.hits.length === 1 && p.hits.length === 1 && Math.max(h.ko, q.ko) >= 0.9) v -= 0.5 * Math.min(a.score, p.score);
  }
  return v;
}

function weighted<T extends { score: number }>(b: Battle, list: T[]): T {
  const ok = list.filter((x) => x.score > 0);
  const pool = ok.length ? ok : list;
  const w = pool.map((x) => (Math.max(0, x.score) + 4) ** 2);
  let r = b.random() * w.reduce((a, x) => a + x, 0);
  for (let k = 0; k < pool.length; k++) {
    r -= w[k];
    if (r <= 0) return pool[k];
  }
  return pool[pool.length - 1];
}

/**
 * side の 場の 2 体の 行動（場の 順。あいた 場所は null）。プレイヤーが このターンに えらんだ 行動は 見ない。
 * 相手の 側（side 1）で bag を わたさなければ 相手トレーナーの 道具を つかい、えらんだ 道具を 袋から へらす。
 */
export function chooseDoubleActions(b: Battle, side: Side, opts: ChooseOpts = {}): (Action | null)[] {
  const lv = opts.level ?? (side === 1 ? aiLevel(b) : 2);
  const bag = opts.bag ?? (side === 1 ? b.enemyBag : undefined);
  const mine = b.sides[side].slots.map((c) => (c && !isFainted(c.mon) ? c : null));
  const foes = b.fielded(otherSide(side));
  let picks: (Action | null)[];
  if (lv <= 0) {
    picks = mine.map((c) => (c ? randomAction(b, c, foes) : null));
  } else {
    const opts2 = mine.map((c) => (c ? optionsFor(b, side, lv, c, bag) : null));
    if (lv === 1 || !opts2[0] || !opts2[1]) {
      const chosen: Opt[] = [];
      picks = opts2.map((list) => {
        if (!list) return null;
        // 交代先・道具が かさならないように
        const ok = list.filter((o) => !chosen.some((x) => clash(x, o)));
        const o = lv === 1 ? weighted(b, ok.length ? ok : list) : best(b, lv, ok.length ? ok : list);
        chosen.push(o);
        return o.action;
      });
    } else {
      picks = pairPick(b, lv, opts2[0], opts2[1], foes.length);
    }
  }
  if (side === 1 && !opts.bag) {
    for (const a of picks) {
      if (a?.kind !== 'item') continue;
      const i = b.enemyBag.indexOf(a.item);
      if (i >= 0) b.takeEnemyItem(i);
    }
  }
  return picks;
}

/** レベル 0: つかえる技と ねらいを でたらめに */
function randomAction(b: Battle, c: Combatant, foes: Combatant[]): Action {
  const slots = c.mon.moves.map((_, i) => i).filter((i) => b.canUseMove(c, i));
  if (!slots.length) return { kind: 'move', slot: -1 };
  const slot = slots[Math.floor(b.random() * slots.length)];
  const f = foes[Math.floor(b.random() * foes.length)];
  return f ? { kind: 'move', slot, aim: { side: f.side, slot: f.slot } } : { kind: 'move', slot };
}

/**
 * タッグ: 味方トレーナー（こちらの 側の、味方トレーナーの 枠）の 行動（場の 順。ほかの 枠は null）。
 * AI レベルは Battle.partnerLevel。プレイヤーが このターンに えらんだ 行動は 見ない。
 */
export function choosePartnerActions(b: Battle): (Action | null)[] {
  const lv = b.partnerLevel;
  const foes = b.fielded(1);
  return b.sides[0].slots.map((c, slot) => {
    if (!c || isFainted(c.mon) || b.slotOwner(0, slot) !== 1) return null;
    if (lv <= 0) return randomAction(b, c, foes);
    const list = optionsFor(b, 0, lv, c, undefined);
    return (lv === 1 ? weighted(b, list) : best(b, lv, list)).action;
  });
}

/** 同じ 交代先・道具 2 つは だめ */
function clash(a: Opt, o: Opt): boolean {
  if (a.action.kind === 'switch' && o.action.kind === 'switch') return a.action.to === o.action.to;
  return a.action.kind === 'item' && o.action.kind === 'item';
}

function best<T extends { score: number }>(b: Battle, lv: number, list: T[]): T {
  const top = Math.max(...list.map((o) => o.score));
  if (lv === 2 && top > 0 && b.random() < 0.12) {
    const near = list.filter((o) => o.score >= top * 0.8 && o.score < top - 1e-6);
    if (near.length) return near[Math.floor(b.random() * near.length)];
  }
  const all = list.filter((o) => o.score >= top - 1e-6);
  return all[Math.floor(b.random() * all.length)];
}

/** 2 体の 行動を 組みあわせで えらぶ（それぞれ 上位 8 つから） */
function pairPick(b: Battle, lv: number, a: Opt[], c: Opt[], foesAlive: number): Action[] {
  const topA = [...a].sort((x, y) => y.score - x.score).slice(0, 8);
  const topC = [...c].sort((x, y) => y.score - x.score).slice(0, 8);
  const pairs: { x: Opt; y: Opt; score: number }[] = [];
  for (const x of topA) {
    for (const y of topC) {
      if (clash(x, y)) continue;
      pairs.push({ x, y, score: x.score + y.score + synergy(x, y, lv, foesAlive) + synergy(y, x, lv, foesAlive) });
    }
  }
  if (!pairs.length) return [topA[0].action, topC[0].action];
  const p = best(b, lv, pairs);
  return [p.x.action, p.y.action];
}

/** ダブル: あいた 場所（slot）に 出す モンスター（いなければ -1。タッグは その 枠の もちぬしの 控えから）。pivot は とんぼ返り系 */
export function chooseReplacementDouble(b: Battle, side: Side, slot: number, _pivot = false, level?: number): number {
  const cands = b.benchOf(side, slot);
  if (!cands.length) return -1;
  const lv = level ?? (side === 1 ? aiLevel(b) : 2);
  const foes = b.fielded(otherSide(side));
  if (lv < 2 || !foes.length) return cands[0];
  const party = b.sides[side].party;
  let pick = cands[0];
  let bestS = -Infinity;
  for (const i of cands) {
    const c = b.previewCombatant(side, i);
    const hp = c.mon.hp - hazardLoss(b, side, c);
    let s = foes.reduce((acc, f) => acc + matchupOf(b, c, hp, viewOf(b, side, f), movesSeenBy(b, side, f)), 0) / foes.length;
    // 切り札（最後の 1 匹）は できるだけ 最後に
    if (side === 1 && i === party.length - 1 && cands.length > 1) s -= 0.35;
    if (s > bestS) { bestS = s; pick = i; }
  }
  return pick;
}
