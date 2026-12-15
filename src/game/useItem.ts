/**
 * 道具の効果（フィールドで手持ちに使うときの処理と、戦闘中に使えるかどうかの判定）。
 * 画面を持たない純粋な処理。道具を減らすのは呼び出し側（効果があったときだけ。わざのまきものは減らさない）。
 */
import { MAX_LEVEL } from '../data/growth';
import { ITEMS } from '../data/items';
import { canLearnTm } from '../data/learnsets';
import { MOVES } from '../data/moves';
import { ABILITIES } from '../data/abilities';
import { NATURE_BY_ID } from '../data/natures';
import type { ItemData, MajorStatus, StatKeyHp } from '../data/schema';
import type { SaveData } from '../save/save';
import {
  addEvs, displayName, EV_MAX, EV_TOTAL, evolutionTarget, isFainted, jumpLevel, levelUp, maxHp, maxPp, speciesOf, STAT_KEYS, toggleIvZero,
  type LevelUpResult, type Monster, type MoveSlot,
} from './monster';

export const NO_EFFECT = 'こうかが ないようだ……';

export const STATUS_NAMES: Record<MajorStatus, string> = {
  psn: 'どく', tox: 'もうどく', brn: 'やけど', par: 'まひ', slp: 'ねむり', frz: 'こおり',
};

export const STAT_NAMES: Record<StatKeyHp, string> = {
  hp: 'HP', atk: 'こうげき', def: 'ぼうぎょ', spa: 'とくこう', spd: 'とくぼう', spe: 'すばやさ',
};

export interface UseResult {
  /** 効果があった（呼び出し側は道具を 1 つ減らす。わざのまきものは減らさない） */
  ok: boolean;
  /** 表示する文（効果がなかったときは理由） */
  text: string;
  /** せいちょうキャンディで上がったレベル */
  levels?: LevelUpResult[];
  /** 進化する先（進化の石・せいちょうキャンディ）。進化そのものは画面（EvolutionScene）が行う */
  evolveTo?: string;
  /** 覚えさせる技（わざのまきもの）。覚える処理は画面（LearnMoveScene）が行う */
  learn?: string;
}

const ppLow = (s: MoveSlot): boolean => s.pp < maxPp(s);

function healApplies(m: Monster, it: ItemData): boolean {
  return !!(it.heal || it.healPct) && !isFainted(m) && m.hp < maxHp(m);
}

function cureApplies(m: Monster, it: ItemData): boolean {
  if (!it.cure || !m.status || isFainted(m)) return false;
  return it.cure === 'all' || (Array.isArray(it.cure) && it.cure.includes(m.status));
}

/** 1 つの技を選んで使う道具か（わざのしずく など） */
export function needsMoveChoice(itemId: string): boolean {
  const it = ITEMS[itemId];
  return !!it?.pp && !it.ppAll;
}

/** 手持ちを 1 匹選んで使う道具か（フィールドで「つかう」と手持ちの画面を出すもの） */
export function targetsMonster(itemId: string): boolean {
  const it = ITEMS[itemId];
  if (!it) return false;
  return !!(it.heal || it.healPct || it.cure || it.revive || it.pp || it.ev || it.mint || it.rareCandy || it.levelJump || it.ivZero || it.evolve || it.tmMove || it.abilityChange);
}

/** 戦闘中にバッグから使える道具か（カプセル・回復・状態異常・PP・能力アップ） */
export function isBattleItem(itemId: string): boolean {
  const it = ITEMS[itemId];
  if (!it) return false;
  if (it.pocket === 'balls') return true;
  return !!(it.heal || it.healPct || it.cure || it.revive || it.pp || it.battleBoost);
}

/**
 * 戦闘中、この道具をこのモンスターに使って効果があるか。isActive は場に出ているか。
 * こんらんは手持ちの情報からは分からないので、なんでもなおし系は状態異常か HP 回復が効くときだけ true。
 */
export function canUseInBattle(mon: Monster, itemId: string, isActive: boolean): boolean {
  const it = ITEMS[itemId];
  if (!it || mon.egg) return false;
  const fainted = isFainted(mon);
  if (it.battleBoost) return isActive && !fainted;
  if (it.revive) return fainted;
  if (fainted) return false;
  if (healApplies(mon, it) || cureApplies(mon, it)) return true;
  // こんらんだけを治す道具: 場に出ているモンスターなら使える扱い（効かなければ戦闘側が知らせる）
  if (it.cure === 'conf') return isActive;
  if (it.pp) return mon.moves.some(ppLow);
  return false;
}

/** わざのまきものを覚えられるか: 'ok' 覚えられる / 'known' もう覚えている / 'no' 覚えられない */
export function tmCompat(mon: Monster, moveId: string): 'ok' | 'known' | 'no' {
  if (!MOVES[moveId]) return 'no';
  if (mon.moves.some((s) => s.id === moveId)) return 'known';
  return canLearnTm(speciesOf(mon), moveId) ? 'ok' : 'no';
}

/** 努力値を変える道具が効かない理由（効くなら null） */
function evProblem(m: Monster, ev: Partial<Record<StatKeyHp, number>>): string | null {
  const total = STAT_KEYS.reduce((a, k) => a + (m.evs[k] ?? 0), 0);
  const up = STAT_KEYS.filter((k) => (ev[k] ?? 0) > 0);
  const down = STAT_KEYS.filter((k) => (ev[k] ?? 0) < 0);
  if (down.some((k) => (m.evs[k] ?? 0) > 0)) return null;
  if (total < EV_TOTAL && up.some((k) => (m.evs[k] ?? 0) < EV_MAX)) return null;
  if (up.length === 1) return `${displayName(m)}の ${STAT_NAMES[up[0]]}の どりょくちは もう あがらない！`;
  return NO_EFFECT;
}

/** 使えない理由（使えるなら null）。moveSlot・nature は省略すると「どれかに効くか」で判定する */
function problem(m: Monster, it: ItemData, moveSlot?: number, nature?: string): string | null {
  // タマゴには なにも つかえない（docs/v2/FEATURES.md §7）
  if (m.egg) return NO_EFFECT;
  const name = displayName(m);
  if (it.tmMove) {
    const mv = MOVES[it.tmMove];
    const c = tmCompat(m, it.tmMove);
    if (!mv) return NO_EFFECT;
    if (c === 'known') return `${name}は もう ${mv.name}を おぼえている！`;
    if (c === 'no') return `${name}は ${mv.name}を おぼえられない！`;
    return null;
  }
  if (it.evolve) return evolutionTarget(m, { item: it.id }) ? null : NO_EFFECT;
  if (it.rareCandy || it.levelJump) return m.level < MAX_LEVEL ? null : NO_EFFECT;
  if (it.ivZero) return null;
  if (it.mint) {
    const want = it.mint === 'choose' ? nature : it.mint;
    if (want !== undefined && !NATURE_BY_ID[want]) return NO_EFFECT;
    return want === m.nature ? NO_EFFECT : null;
  }
  if (it.abilityChange) return abilityTarget(m, it.abilityChange) ? null : NO_EFFECT;
  if (it.ev) return evProblem(m, it.ev);
  if (it.revive) return isFainted(m) ? null : NO_EFFECT;
  if (it.pp) {
    if (it.ppAll || moveSlot === undefined) return m.moves.some(ppLow) ? null : NO_EFFECT;
    const s = m.moves[moveSlot];
    return s && ppLow(s) ? null : NO_EFFECT;
  }
  return healApplies(m, it) || cureApplies(m, it) ? null : NO_EFFECT;
}

/**
 * 特性を変える道具で なる特性（変わらないなら null）。
 * swap: ふつうの特性が 2 つある種族で、いまの特性を もう一方へ（かくれた特性のときは 使えない）。
 * hidden: かくれた特性のある種族で、まだ かくれた特性でないとき。
 * choose: ふつう・かくれた特性をふくめ 2 種類以上あるとき。
 */
export function abilityTarget(m: Monster, kind: 'swap' | 'hidden' | 'choose'): string | null {
  const sp = speciesOf(m);
  if (kind === 'hidden') {
    if (!sp.hidden || m.hiddenAbility || m.ability === sp.hidden) return null;
    return sp.hidden;
  }
  if (kind === 'choose') {
    const all = [...sp.abilities, ...(sp.hidden ? [sp.hidden] : [])].filter((a, i, arr) => arr.indexOf(a) === i);
    return all.find((a) => a !== m.ability) ?? null;
  }
  if (m.hiddenAbility) return null;
  const i = sp.abilities.indexOf(m.ability);
  if (i < 0 || sp.abilities.length < 2) return null;
  const to = sp.abilities[i === 0 ? 1 : 0];
  return to && to !== m.ability ? to : null;
}

/** フィールドで使って効果があるか（moveSlot を省略すると、どれかの技に効くか） */
export function canUseOutside(mon: Monster, itemId: string, moveSlot?: number): boolean {
  const it = ITEMS[itemId];
  return !!it && problem(mon, it, moveSlot) === null;
}

/** 状態異常が治ったときの文 */
function cureText(name: string, st: MajorStatus): string {
  switch (st) {
    case 'slp': return `${name}は めを さました！`;
    case 'frz': return `${name}の こおりは きれいに とけた！`;
    case 'psn': case 'tox': return `${name}の どくは きれいに なおった！`;
    default: return `${name}の ${STATUS_NAMES[st]}は きれいに なおった！`;
  }
}

/**
 * フィールドで手持ちに道具を使う（能力・HP・状態などを書きかえる。道具は減らさない）。
 * - PP を 1 つの技だけ回復する道具は moveSlot が必要
 * - きまぐれミント（mint: 'choose'）は nature（性格 id）が必要
 * - わざのまきもの・進化の石は確認だけして learn / evolveTo を返す（覚える・進化するのは画面側）
 */
export function useOutside(_save: SaveData, mon: Monster, itemId: string, moveSlot?: number, nature?: string): UseResult {
  const it = ITEMS[itemId];
  if (!it) return { ok: false, text: NO_EFFECT };
  if (it.pp && !it.ppAll && moveSlot === undefined) return { ok: false, text: NO_EFFECT };
  if (it.mint === 'choose' && !nature) return { ok: false, text: NO_EFFECT };
  const bad = problem(mon, it, moveSlot, nature);
  if (bad) return { ok: false, text: bad };
  const name = displayName(mon);

  if (it.tmMove) return { ok: true, text: '', learn: it.tmMove };
  if (it.evolve) return { ok: true, text: '', evolveTo: evolutionTarget(mon, { item: it.id }) ?? undefined };
  if (it.rareCandy) {
    const r = levelUp(mon);
    return { ok: true, text: `${name}の レベルが ${r.level}に あがった！`, levels: [r], evolveTo: evolutionTarget(mon, { level: true }) ?? undefined };
  }
  if (it.levelJump) {
    const r = jumpLevel(mon, it.levelJump);
    if (!r) return { ok: false, text: NO_EFFECT };
    return { ok: true, text: `${name}の レベルが ${r.level}に あがった！`, levels: [r], evolveTo: evolutionTarget(mon, { level: true }) ?? undefined };
  }
  if (it.ivZero) {
    const isZero = toggleIvZero(mon, it.ivZero);
    return {
      ok: true,
      text: isZero
        ? `${name}の ${STAT_NAMES[it.ivZero]}の こたいちを 0に した！`
        : `${name}の ${STAT_NAMES[it.ivZero]}の こたいちを 31に もどした！`,
    };
  }
  if (it.mint) {
    const n = NATURE_BY_ID[it.mint === 'choose' ? nature! : it.mint];
    mon.nature = n.id;
    return { ok: true, text: `${name}の のうりょくの のびかたが ${n.name}と おなじに なった！` };
  }
  if (it.abilityChange) {
    const to = abilityTarget(mon, it.abilityChange)!;
    mon.ability = to;
    if (it.abilityChange === 'hidden') mon.hiddenAbility = true;
    return { ok: true, text: `${name}の とくせいが ${ABILITIES[to]?.name ?? to}に かわった！` };
  }
  if (it.ev) {
    const ev = it.ev;
    addEvs(mon, ev);
    const up = STAT_KEYS.filter((k) => (ev[k] ?? 0) > 0);
    const down = STAT_KEYS.filter((k) => (ev[k] ?? 0) < 0);
    if (up.length) return { ok: true, text: `${name}の ${up.map((k) => STAT_NAMES[k]).join('と ')}の どりょくちが あがった！` };
    if (down.length === STAT_KEYS.length) return { ok: true, text: `${name}の どりょくちが すべて 0に もどった！` };
    return { ok: true, text: `${name}の ${down.map((k) => STAT_NAMES[k]).join('と ')}の どりょくちが さがった！` };
  }
  if (it.revive) {
    mon.hp = Math.max(1, Math.floor(maxHp(mon) * it.revive));
    mon.status = null;
    mon.sleep = undefined;
    return { ok: true, text: `${name}は げんきを とりもどした！` };
  }
  if (it.pp) {
    if (it.ppAll) {
      for (const s of mon.moves) s.pp = Math.min(maxPp(s), s.pp + it.pp);
      return { ok: true, text: `${name}の わざの PPが かいふくした！` };
    }
    const s = mon.moves[moveSlot!];
    s.pp = Math.min(maxPp(s), s.pp + it.pp);
    return { ok: true, text: `${MOVES[s.id]?.name ?? 'わざ'}の PPが かいふくした！` };
  }
  const lines: string[] = [];
  if (healApplies(mon, it)) {
    const max = maxHp(mon);
    const amount = it.heal ? it.heal : Math.max(1, Math.floor(max * (it.healPct ?? 0)));
    const before = mon.hp;
    mon.hp = Math.min(max, mon.hp + amount);
    lines.push(`${name}の HPが ${mon.hp - before} かいふくした！`);
  }
  if (cureApplies(mon, it)) {
    lines.push(cureText(name, mon.status!));
    mon.status = null;
    mon.sleep = undefined;
  }
  return { ok: true, text: lines.join('\n') };
}
