/**
 * AI レベル 4（マスターランク戦向け・同時手番 1 ターン先読み戦術 AI）。
 *
 * 設計方針（100% フェア）:
 * - プレイヤーがこのターンに選んだ行動・未公開の特性・未公開の持ち物・未公開の技は絶対に覗かない。
 * - 図鑑知識・見せ合い 6 体リスト（Battle.previewSpecies）・既出の技/特性/持ち物・盤面履歴から
 *   相手の型・特性・想定行動分布 B（主力技・サブ技・変化技・交代）をフェアに構築する。
 * - 自軍の全合法行動 A（技 4 つ＋控え交代）× 相手の想定行動分布 B の同時手番ペイオフ行列を評価し、
 *   「期待値 78% ＋ 最悪ケース 22%（Soft-Minimax）」で最善手を選ぶ。
 * - これにより、交代読み・拘りロック狩り・2 ターン積み抜き・壁/トリル/ネット/設置技の損得判断・
 *   天候奪取・先制技詰め筋が、統一された勝敗価値（HP・残数・盤面優位）で自然に統合される。
 */
import { ITEMS } from '../../data/items';
import { canLearnTm, eggMovesOf, learnsetOf } from '../../data/learnsets';
import { MOVES } from '../../data/moves';
import { RANKED_SPECIES_STATS } from '../../data/rankedSimStats';
import type { BoostKey, MajorStatus, MoveData, SpeciesData, Stats, Weather } from '../../data/schema';
import { SPECIES } from '../../data/species';
import { effectiveness, type TypeId } from '../../data/types';
import { calcStat, createMonster, isFainted, speciesOf, type Monster } from '../../game/monster';
import {
  damageRange,
  firstProb,
  hazardLoss,
  itemOption,
  koChance,
  seenBench,
  type ChooseOpts,
  type DmgRange,
} from './ai';
import type { Battle } from './battle';
import { aiStatusV2 } from './mihate';
import type { Action, Combatant, Side, SideState } from './state';

const otherSide = (s: Side): Side => (s === 0 ? 1 : 0);

/**
 * 自分が このターンの 終わりに 受ける 差し引きの 定数ダメージ（やどりぎ・どく・もうどく・やけど − わかばのにわ・いやしのこけ）。
 * 回復技の 収支判定に 使う（これを 入れないと、やどりぎを 受けながらの はねやすめ連打のような 負けループに 気づけない）。
 */
function residualLossOf(b: Battle, c: Combatant): number {
  const max = c.stats.hp;
  let loss = 0;
  if (c.ability !== 'magic_guard') {
    if (c.v.leechSeed) loss += Math.max(1, Math.floor(max / 8));
    if (c.mon.status === 'brn') loss += Math.max(1, Math.floor(max / 16));
    if (c.mon.status === 'psn' || c.mon.status === 'tox') {
      if (c.ability === 'poison_heal') loss -= Math.floor(max / 8);
      else if (c.mon.status === 'psn') loss += Math.max(1, Math.floor(max / 8));
      else loss += Math.max(1, Math.floor((max * Math.min(15, Math.max(1, c.v.toxic))) / 16));
    }
  }
  const held = c.mon.item ? ITEMS[c.mon.item]?.held : undefined;
  if (held === 'leftovers') loss -= Math.max(1, Math.floor(max / 16));
  if (b.field.terrain?.id === 'grassy' && !c.types.includes('flying') && c.ability !== 'levitate') loss -= Math.max(1, Math.floor(max / 16));
  return loss;
}

// ------------------------------------------------------------ 対戦中の 記憶（同じ 相手の くせ・こう着の 検出）

interface AiTurnMemo {
  turn: number;
  myUid: string;
  mySpecies: string;
  foeUid: string;
  foeSpecies: string;
  myHp: number;
  foeHp: number;
  /** この ターンに 自分が えらんだ 行動の 種類（攻撃技 / 変化技 / 交代 など） */
  kind: 'attack' | 'status' | 'switch' | 'other';
  /** 自分が 相手を 強制交代させる 技（ほえる系）を えらんだ */
  forcedOut: boolean;
}

interface AiMemory {
  history: AiTurnMemo[];
  /** 「自分の 種族|相手の 種族」の 対面で 相手が 交代した 先（種族 → 回数） */
  foeSwitches: Map<string, Map<string, number>>;
}

const AI_MEMORY = new WeakMap<Battle, [AiMemory | null, AiMemory | null]>();

function memoryOf(b: Battle, side: Side): AiMemory {
  let pair = AI_MEMORY.get(b);
  if (!pair) {
    pair = [null, null];
    AI_MEMORY.set(b, pair);
  }
  let m = pair[side];
  if (!m) {
    m = { history: [], foeSwitches: new Map() };
    pair[side] = m;
  }
  return m;
}

/** 前の ターンから 相手の 場の モンスターが 自分から 入れかわっていたら、その 対面と 交代先を 覚える */
function observeFoeSwitch(b: Battle, side: Side, mem: AiMemory): void {
  const last = mem.history[mem.history.length - 1];
  const foe = b.sides[otherSide(side)].active;
  if (!last || !foe || last.turn !== b.turnsElapsed - 1 || last.foeUid === foe.mon.uid) return;
  const prevFoe = b.sides[otherSide(side)].party.find((m) => m.uid === last.foeUid);
  if (!prevFoe || isFainted(prevFoe)) return; // 倒れた あとの 繰り出しは 交代の くせではない
  if (last.forcedOut) return; // こちらの ほえる系で 追い出した ときも 相手の くせではない
  const prevHeld = b.itemKnown(prevFoe) && prevFoe.item ? ITEMS[prevFoe.item]?.held : undefined;
  if (prevHeld === 'eject_button' || prevHeld === 'eject_pack') return; // 持ち物による 強制交代
  const key = `${last.mySpecies}|${last.foeSpecies}`;
  let to = mem.foeSwitches.get(key);
  if (!to) {
    to = new Map();
    mem.foeSwitches.set(key, to);
  }
  to.set(foe.mon.species, (to.get(foe.mon.species) ?? 0) + 1);
}

/**
 * 同じ 対面で 変化技（回復・積み）だけを 続けて、自分の HP も 相手の HP も 動いていない ターン数。
 * 2 以上なら 「こう着して いる（このままでは 削り負ける か 何も 進まない）」と みなす。
 */
function stallTurns(b: Battle, side: Side, mem: AiMemory): number {
  const me = b.sides[side].active;
  const foe = b.sides[otherSide(side)].active;
  if (!me || !foe) return 0;
  const run: AiTurnMemo[] = [];
  let expect = b.turnsElapsed - 1;
  for (let i = mem.history.length - 1; i >= 0; i--) {
    const h = mem.history[i];
    if (h.turn !== expect || h.myUid !== me.mon.uid || h.foeUid !== foe.mon.uid || h.kind !== 'status') break;
    run.push(h);
    expect--;
  }
  if (run.length < 2) return 0;
  const myBest = Math.max(...run.map((h) => h.myHp));
  const foeStart = run[run.length - 1].foeHp;
  const myGain = me.mon.hp - myBest;
  const foeDrop = foeStart - foe.mon.hp;
  if (myGain > me.stats.hp * 0.02) return 0;
  if (foeDrop > foe.stats.hp * 0.05) return 0;
  return run.length;
}

// ------------------------------------------------------------ 実測環境データに基づく事前知識（O(1) キャッシュ）

export interface FoeItemPriors {
  scarfP: number;
  sashP: number;
  vestP: number;
  bandP: number;
  specsP: number;
  orbP: number;
  /** じゃくてんほけん（効果ばつぐんを 受けると こうげき・とくこう +2） */
  wpP: number;
}

const ZERO_PRIORS: FoeItemPriors = { scarfP: 0, sashP: 0, vestP: 0, bandP: 0, specsP: 0, orbP: 0, wpP: 0 };

interface SpeciesMetaPrior {
  topAbility: string | null;
  topMoves: string[];
  items: FoeItemPriors;
}

const SPECIES_META_PRIOR = new Map<string, SpeciesMetaPrior>();
for (const st of RANKED_SPECIES_STATS) {
  const denom = Math.max(1, st.picked);
  const ratio = (itemId: string): number => {
    const hit = st.topItems.find(([id]) => id === itemId);
    return hit ? Math.min(0.85, hit[1] / denom) : 0;
  };
  SPECIES_META_PRIOR.set(st.id, {
    topAbility: st.topAbilities[0]?.[0] ?? null,
    topMoves: st.topMoves.map(([id]) => id),
    items: {
      scarfP: ratio('one_scarf'),
      sashP: ratio('endure_sash'),
      vestP: ratio('battle_vest'),
      bandP: ratio('one_band'),
      specsP: ratio('one_glasses'),
      orbP: ratio('power_orb'),
      wpP: ratio('weakness_policy'),
    },
  });
}

const fairStatsCache = new Map<string, Stats>();

/**
 * 相手の努力値・性格を覗かず、種族値とレベルのみから仮想の競技標準実数値を算出する（100% フェア）。
 * - 高速アタッカーは AS ようき / CS おくびょう、耐久寄りは HB わんぱく / HD しんちょう、中低速火力は HA / HC を仮定。
 */
export function estimateFairStats(speciesId: string, level: number): Stats {
  const key = `${speciesId}:${level}`;
  const cached = fairStatsCache.get(key);
  if (cached) return cached;
  const sp = SPECIES[speciesId];
  if (!sp) return { hp: 150, atk: 100, def: 100, spa: 100, spd: 100, spe: 100 };
  const [hp, atk, def, spa, spd, spe] = sp.base;
  const isPhys = atk >= spa;
  const isFast = spe >= 86;
  const isWall = (hp + Math.max(def, spd) >= 195) && Math.max(atk, spa) <= 95;

  let nature: string;
  let evs: Partial<Stats>;
  if (isWall) {
    if (def >= spd) { nature = 'わんぱく'; evs = { hp: 252, def: 252, spd: 4 }; }
    else { nature = 'しんちょう'; evs = { hp: 252, spd: 252, def: 4 }; }
  } else if (isFast) {
    if (isPhys) { nature = 'ようき'; evs = { hp: 4, atk: 252, spe: 252 }; }
    else { nature = 'おくびょう'; evs = { hp: 4, spa: 252, spe: 252 }; }
  } else if (isPhys) {
    nature = 'いじっぱり'; evs = { hp: 252, atk: 252, spd: 4 };
  } else {
    nature = 'ひかえめ'; evs = { hp: 252, spa: 252, def: 4 };
  }

  const out: Stats = {
    hp: calcStat(sp, 'hp', level, evs.hp ?? 0, nature),
    atk: calcStat(sp, 'atk', level, evs.atk ?? 0, nature),
    def: calcStat(sp, 'def', level, evs.def ?? 0, nature),
    spa: calcStat(sp, 'spa', level, evs.spa ?? 0, nature),
    spd: calcStat(sp, 'spd', level, evs.spd ?? 0, nature),
    spe: calcStat(sp, 'spe', level, evs.spe ?? 0, nature),
  };
  fairStatsCache.set(key, out);
  return out;
}

/** 未公開の相手持ち物について、実測使用率＋戦闘中の観測事実からベイズ的に持ち物確率を推論する */
export function inferFoeItemPriors(b: Battle, foeRaw: Combatant): FoeItemPriors {
  if (b.itemKnown(foeRaw.mon) || !!foeRaw.v.choiceLock) return ZERO_PRIORS;
  const base = SPECIES_META_PRIOR.get(foeRaw.mon.species)?.items;
  if (!base) return ZERO_PRIORS;

  const knownMoveIds = b.knownMoves(foeRaw.mon);
  const usedStatus = knownMoveIds.some((id) => MOVES[id]?.cat === 'status');
  const switchedMovesInPlace = knownMoveIds.length >= 2 && foeRaw.v.turnsOut >= 2;
  const notFullHp = foeRaw.mon.hp < foeRaw.stats.hp;

  return {
    scarfP: switchedMovesInPlace ? 0 : base.scarfP,
    bandP: (usedStatus || switchedMovesInPlace) ? 0 : base.bandP,
    specsP: (usedStatus || switchedMovesInPlace) ? 0 : base.specsP,
    vestP: usedStatus ? 0 : base.vestP,
    sashP: notFullHp ? 0 : base.sashP,
    orbP: base.orbP,
    wpP: base.wpP,
  };
}

// ------------------------------------------------------------ 図鑑ベースのフェアな型・技・特性推論

const COMPETITIVE_TMS: readonly string[] = [
  'ooyure', 'reiki_beam', 'tsukiakari_hou', 'shakunetsu_hou', 'ikazuchi_ya',
  'obake_dama', 'oonami_zabun', 'daichi_unari', 'ryuu_todoroki', 'ryuu_tsumeato',
  'hayabusa_otoshi', 'hidaruma_tackle', 'tetsukabuto_zutsuki', 'zenryoku_randa',
  'mochimono_otoshi', 'togari_iwa', 'dosshiri_press', 'taiboku_otoshi',
  'inazuma_gaeri', 'hirahira_gaeri', 'kururin_turn', 'sutezerifu',
  'ukiishi_wana', 'doku_togemaki', 'nebaneba_ami', 'sakasama_heya',
  'kagami_tobari', 'nijiiro_tobari', 'yurameku_hidama', 'moudoku_shizuku',
  'hitoyasumi', 'hane_tatamu', 'isami_mai', 'ten_ni_noboru_mai',
  'hisohiso_sakusen', 'fukai_kokyuu', 'homura_ibuki',
];

const movePoolCache = new Map<string, MoveData[]>();

function competitivePoolFor(sp: SpeciesData): MoveData[] {
  const cached = movePoolCache.get(sp.id);
  if (cached) return cached;

  const [hp, atk, , spa, , spe] = sp.base;
  const preferPhys = atk >= spa + 10;
  const preferSpec = spa >= atk + 10;
  const learn = new Set<string>([
    ...learnsetOf(sp).map(([, id]) => id),
    ...eggMovesOf(sp),
  ]);
  for (const tm of COMPETITIVE_TMS) {
    if (canLearnTm(sp, tm)) learn.add(tm);
  }

  const scored: { mv: MoveData; sc: number }[] = [];
  for (const id of learn) {
    const mv = MOVES[id];
    if (!mv) continue;
    let sc = 0;
    if (mv.cat !== 'status' && mv.power > 0) {
      const stab = sp.types.includes(mv.type) ? 1.45 : 1.0;
      const catFit = mv.cat === 'phys' ? (preferSpec ? 0.45 : 1.15) : (preferPhys ? 0.45 : 1.15);
      sc = mv.power * stab * catFit * (mv.acc === 0 ? 1 : Math.min(1, mv.acc / 100));
      if ((mv.prio ?? 0) > 0) sc += 32;
      if (mv.special === 'pivot' || mv.special === 'knock_off') sc += 22;
      if (mv.special === 'charge_turn' || mv.special === 'recharge' || mv.special === 'explosion') sc *= 0.4;
    } else if (mv.cat === 'status') {
      if (mv.special === 'trick_room' && spe <= 70) sc = 95;
      else if (mv.special === 'sticky_web' || mv.special === 'stealth_rock' || mv.special === 'toxic_spikes') sc = 88;
      else if (mv.special === 'reflect' || mv.special === 'light_screen' || mv.special === 'parting_shot') sc = 85;
      else if (mv.special === 'encore' || mv.special === 'taunt' || mv.status === 'slp') sc = 82;
      else if (mv.status === 'brn' || mv.status === 'tox' || mv.heal || mv.special === 'roost') sc = hp >= 85 ? 84 : 60;
      else if (mv.boostSelf && mv.boosts) sc = 78;
    }
    if (sc > 0) scored.push({ mv, sc });
  }
  scored.sort((a, b) => b.sc - a.sc);

  const out: MoveData[] = [];
  const seenType = new Set<string>();
  let atkCount = 0;
  let stCount = 0;
  for (const { mv } of scored) {
    if (mv.cat !== 'status') {
      if (atkCount >= 7) continue;
      const key = `${mv.type}:${(mv.prio ?? 0) > 0 ? 'p' : 'n'}`;
      if (seenType.has(key) && atkCount >= 4) continue;
      seenType.add(key);
      out.push(mv);
      atkCount++;
    } else {
      if (stCount >= 3) continue;
      out.push(mv);
      stCount++;
    }
    if (out.length >= 10) break;
  }
  movePoolCache.set(sp.id, out);
  return out;
}

function abilityPoolOf(speciesId: string): string[] {
  const sp = SPECIES[speciesId];
  if (!sp) return [];
  const out = [...sp.abilities];
  if (sp.hidden && !out.includes(sp.hidden)) out.push(sp.hidden);
  return out;
}

const WEATHER_SPEED_AB: Record<Weather, string> = {
  rain: 'swift_swim',
  sun: 'chlorophyll',
  sand: 'sand_rush',
  snow: 'slush_rush',
  fog: 'kiri_oyogi',
};

const WEATHER_SETTER_AB: Record<string, Weather> = {
  drizzle: 'rain',
  drought: 'sun',
  sand_stream: 'sand',
  snow_warning: 'snow',
};

const PRIORITY_INFER_ABILITIES: readonly string[] = [
  'huge_power', 'multiscale', 'unaware', 'iron_core', 'magic_guard',
  'purifying_flame', 'golden_guard', 'earth_eater', 'contrary', 'disguise',
  'magic_bounce', 'infiltrator', 'protean', 'gravity_field', 'sniper',
  'speed_boost', 'poison_heal', 'skill_link',
  'first_guard', 'prankster', 'gale_wings', 'wind_keeper', 'molt_escape',
  'frost_venom', 'chisou_no_yoroi', 'tough_claws', 'bold_stance', 'technician',
  'sturdy', 'guts', 'deep_root', 'steam_veil', 'levitate', 'flash_fire',
  'volt_absorb', 'lightning_rod', 'water_absorb', 'dry_skin', 'storm_drain',
  'sap_sipper', 'hatsunetsu', 'dokumi',
];

function inferAbilityFair(b: Battle, c: Combatant): string {
  if (b.abilityKnown(c.mon)) return c.ability;
  const pool = abilityPoolOf(c.mon.species);
  if (pool.length === 0) return '';
  if (pool.length === 1) return pool[0];
  const w = b.field.weather;
  if (w && pool.includes(WEATHER_SPEED_AB[w])) return WEATHER_SPEED_AB[w];
  if (w === 'snow' && pool.includes('yukidourou')) return 'yukidourou';
  if (w === 'sun' && pool.includes('hinatakabe')) return 'hinatakabe';
  const metaTop = SPECIES_META_PRIOR.get(c.mon.species)?.topAbility;
  if (metaTop && pool.includes(metaTop)) return metaTop;
  for (const ab of PRIORITY_INFER_ABILITIES) {
    if (pool.includes(ab)) return ab;
  }
  return pool[0];
}

function immunityRisk(b: Battle, att: Combatant, foeRaw: Combatant, mv: MoveData, type: TypeId): number {
  if (att.ability === 'mold_breaker') return 0;
  const checkAb = (ab: string): boolean => {
    if (type === 'ground' && (ab === 'levitate' || ab === 'earth_eater')) return true;
    if (type === 'fire' && ab === 'flash_fire') return true;
    if (type === 'water' && (ab === 'water_absorb' || ab === 'dry_skin' || ab === 'storm_drain' || ab === 'steam_veil')) return true;
    if (type === 'electric' && (ab === 'volt_absorb' || ab === 'lightning_rod')) return true;
    if (type === 'grass' && ab === 'sap_sipper') return true;
    if (type === 'ice' && ab === 'hatsunetsu') return true;
    if (type === 'poison' && ab === 'dokumi') return true;
    if ((ab === 'soundproof' || ab === 'echo_guard') && !!mv.flags?.includes('sound')) return true;
    return false;
  };
  if (b.abilityKnown(foeRaw.mon)) return checkAb(foeRaw.ability) ? 1 : 0;
  const pool = abilityPoolOf(foeRaw.mon.species);
  if (!pool.length) return 0;
  const hits = pool.filter(checkAb).length;
  if (hits === 0) return 0;
  if (hits === pool.length) return 1;
  return Math.min(0.75, (hits / pool.length) * 1.1);
}

/**
 * フェアな相手ビュー:
 * - 未判明の持ち物は伏せる（確率推論は inferFoeItemPriors 側で行う）。
 * - 未判明の特性は天気・環境使用率・図鑑知識からフェアに推論。
 * - 実数値（努力値・性格・個体値）も覗かず、種族値ベースの標準配分＋公開 HP 割合で推定する。
 */
function inferFoeView(b: Battle, side: Side, foeRaw: Combatant): Combatant {
  if (foeRaw.side === side) return foeRaw;
  const ab = inferAbilityFair(b, foeRaw);
  const itemVisible = b.itemKnown(foeRaw.mon) || !!foeRaw.v.choiceLock;
  const estStats = estimateFairStats(foeRaw.mon.species, foeRaw.mon.level);
  const hpRatio = foeRaw.mon.hp <= 0
    ? 0
    : foeRaw.mon.hp >= foeRaw.stats.hp
      ? 1
      : foeRaw.mon.hp / Math.max(1, foeRaw.stats.hp);
  const estHp = hpRatio <= 0 ? 0 : hpRatio >= 1 ? estStats.hp : Math.max(1, Math.round(estStats.hp * hpRatio));
  const mon = {
    ...foeRaw.mon,
    hp: estHp,
    item: itemVisible ? foeRaw.mon.item : null,
  };
  return { ...foeRaw, ability: ab, stats: estStats, mon };
}

function inferFoeMoves(b: Battle, side: Side, foeRaw: Combatant): MoveData[] {
  if (foeRaw.side === side) {
    return foeRaw.mon.moves.filter((s) => s.pp > 0).map((s) => MOVES[s.id]).filter((m): m is MoveData => !!m);
  }
  if (foeRaw.v.charging && MOVES[foeRaw.v.charging]) return [MOVES[foeRaw.v.charging]];
  if (foeRaw.v.choiceLock && MOVES[foeRaw.v.choiceLock]) return [MOVES[foeRaw.v.choiceLock]];
  const known = b.knownMoves(foeRaw.mon).map((id) => MOVES[id]).filter((m): m is MoveData => !!m);
  if (known.length >= 4) return known;
  const ids = new Set(known.map((m) => m.id));
  const out = [...known];
  // 1) 環境使用率上位の採用技を優先候補として追加
  const metaMoves = SPECIES_META_PRIOR.get(foeRaw.mon.species)?.topMoves ?? [];
  for (const id of metaMoves) {
    const mv = MOVES[id];
    if (mv && !ids.has(mv.id)) {
      ids.add(mv.id);
      out.push(mv);
    }
  }
  // 2) 図鑑習得プールから不足分を補完
  const sp = speciesOf(foeRaw.mon);
  for (const mv of competitivePoolFor(sp)) {
    if (!ids.has(mv.id)) {
      ids.add(mv.id);
      out.push(mv);
    }
  }
  return out;
}

// ------------------------------------------------------------ 盤面・相性評価ユーティリティ

function weatherBenefit(c: Combatant, w: Weather | null): number {
  if (!w) return 0;
  const ab = c.ability;
  let v = 0;
  if (WEATHER_SPEED_AB[w] === ab) v += 35;
  if (ab === 'sand_force' && w === 'sand') v += 16;
  if (ab === 'solar_power' && w === 'sun') v += 14;
  if (ab === 'yukidourou' && w === 'snow') v += 14;
  if (ab === 'hinatakabe' && w === 'sun') v += 14;
  if (w === 'rain' && c.types.includes('water')) v += 16;
  if (w === 'sun' && c.types.includes('fire')) v += 16;
  if (w === 'sand' && c.types.includes('rock')) v += 12;
  if (w === 'snow' && c.types.includes('ice')) v += 12;
  if (w === 'rain' && c.types.includes('fire')) v -= 12;
  if (w === 'sun' && c.types.includes('water')) v -= 12;
  return v;
}

function canStatusTac(b: Battle, src: Combatant, t: Combatant, st: MajorStatus, mv?: MoveData): boolean {
  if (t.mon.status) return false;
  const ty = t.types;
  if (st === 'brn' && ty.includes('fire')) return false;
  if (st === 'par' && ty.includes('electric')) return false;
  if (st === 'psn' || st === 'tox') {
    if (ty.includes('poison')) return false;
    if (ty.includes('steel') && src.ability !== 'frost_venom') return false;
  }
  if (st === 'frz' && ty.includes('ice')) return false;
  const ab = src.ability === 'mold_breaker' ? '' : t.ability;
  if (ab === 'rune_ward' || ab === 'purifying_flame' || ab === 'golden_guard'
    || (st === 'slp' && ab === 'insomnia') || ((st === 'psn' || st === 'tox') && ab === 'immunity')
    || (st === 'par' && ab === 'limber') || (st === 'brn' && ab === 'water_veil')) return false;
  if (st === 'frz' && b.field.weather === 'sun') return false;
  if (b.terrainBlocks(t, st)) return false;
  if (mv?.cat === 'status' && mv.type === 'electric' && effectiveness('electric', ty) === 0) return false;
  return true;
}

const BOUNCEABLE_HAZARD_SPECIALS = new Set([
  'stealth_rock', 'spikes', 'toxic_spikes', 'sticky_web', 'mire_trap', 'cracked_ground',
]);

function statusBlockedTac(b: Battle, me: Combatant, foe: Combatant, mv: MoveData): boolean {
  if (me.ability !== 'mold_breaker') {
    if (foe.ability === 'magic_bounce' && (b.targetsFoe(mv) || (!!mv.special && BOUNCEABLE_HAZARD_SPECIALS.has(mv.special)))) {
      return true;
    }
    if (foe.ability === 'golden_guard' && b.targetsFoe(mv)) return true;
  }
  if (!b.targetsFoe(mv)) return false;
  if (mv.flags?.includes('sound') && (foe.ability === 'soundproof' || foe.ability === 'echo_guard')) return true;
  if (mv.flags?.includes('powder') && (foe.types.includes('grass') || foe.ability === 'overcoat')) return true;
  if (me.ability === 'prankster' && foe.types.includes('dark')) return true;
  if (b.terrain?.id === 'psychic' && b.grounded(foe) && b.priorityOf(me, mv) > 0) return true;
  if (foe.v.semi && b.accuracyOf(me, foe, mv) <= 0) return true;
  return false;
}

function hasRecoveryMove(c: Combatant): boolean {
  return c.mon.moves.some((s) => {
    const m = MOVES[s.id];
    return !!m && s.pp > 0 && (!!m.heal || m.special === 'roost' || m.special === 'weather_heal' || m.special === 'moss_heal');
  });
}

function hasDotTool(c: Combatant): boolean {
  return c.mon.moves.some((s) => {
    const m = MOVES[s.id];
    return !!m && s.pp > 0 && (m.status === 'tox' || m.status === 'brn' || m.special === 'leech_seed');
  });
}

function hasSetupMove(c: Combatant): boolean {
  return c.mon.moves.some((s) => {
    const m = MOVES[s.id];
    if (!m || s.pp <= 0 || m.cat !== 'status') return false;
    if (m.special === 'belly_drum') return true;
    return !!(m.boostSelf || m.target === 'self') && !!m.boosts
      && Object.values(m.boosts).some((v) => (v ?? 0) > 0);
  });
}

function gravityBeneficiary(c: Combatant, foe: Combatant): boolean {
  return c.mon.moves.some((s) => {
    const m = MOVES[s.id];
    if (!m || s.pp <= 0 || m.cat === 'status') return false;
    if (m.acc > 0 && m.acc <= 85 && m.power >= 80) return true;
    if (m.type === 'ground' && (foe.types.includes('flying') || foe.ability === 'levitate')) return true;
    return false;
  });
}

/** 1 対 1 の勝敗有利度（-1〜+1。確定数・先制技・再生/受け流し・火力差を反映） */
function matchupTactical(b: Battle, mine: Combatant, hp: number, foe: Combatant, foeMoves: MoveData[], foeHp = foe.mon.hp): number {
  if (hp <= 0) return -1;
  if (foeHp <= 0) return 1;
  let myBest = 0;
  let myBestPrio = 0;
  let myPrioDmg = 0;
  for (const s of mine.mon.moves) {
    const mv = MOVES[s.id];
    if (!mv || s.pp <= 0 || mv.cat === 'status') continue;
    const d = damageRange(b, mine, foe, mv);
    const v = d.avg * d.acc;
    if (v > myBest) { myBest = v; myBestPrio = b.priorityOf(mine, mv); }
    if (b.priorityOf(mine, mv) > 0) myPrioDmg = Math.max(myPrioDmg, v);
  }
  let theirBest = 0;
  let theirBestPrio = 0;
  let theirPrioDmg = 0;
  for (const mv of foeMoves) {
    if (mv.cat === 'status') continue;
    const d = damageRange(b, foe, mine, mv);
    const v = d.avg * d.acc;
    if (v > theirBest) { theirBest = v; theirBestPrio = b.priorityOf(foe, mv); }
    if (b.priorityOf(foe, mv) > 0) theirPrioDmg = Math.max(theirPrioDmg, v);
  }
  const myTurns = myBest > 0 ? Math.ceil(foeHp / myBest) : 12;
  const theirTurns = theirBest > 0 ? Math.ceil(hp / theirBest) : 12;
  const first = firstProb(b, mine, myBestPrio, foe, theirBestPrio);
  let delta = theirTurns - myTurns + (first - 0.5) * 1.15;
  if (myPrioDmg >= foeHp && first < 1) delta += 0.95;
  if (theirPrioDmg >= hp && first > 0) delta -= 0.95;
  // 受け流し・定数勝ち筋の評価（回復技またはポイズンヒールで相手火力を完全に受け切れる場合）
  const passiveHeal = (mine.ability === 'poison_heal' && (mine.mon.status === 'psn' || mine.mon.status === 'tox'))
    ? mine.stats.hp * 0.125
    : 0;
  const wallsFoe = (hasRecoveryMove(mine) && theirBest < mine.stats.hp * 0.42 && hp >= mine.stats.hp * 0.45)
    || (passiveHeal > 0 && theirBest < mine.stats.hp * 0.34);
  if (wallsFoe) {
    const foeHasDot = foe.mon.status === 'tox' || foe.mon.status === 'psn' || foe.mon.status === 'brn' || !!foe.v.leechSeed;
    if (foeHasDot || hasDotTool(mine) || myBest >= foe.stats.hp * 0.22) {
      delta = Math.max(delta, 1.35);
    }
  }
  return Math.max(-3, Math.min(3, delta)) / 3;
}

interface OppRosterProfile {
  physCount: number;
  specCount: number;
  fastGrounded: number;
  rockWeakCount: number;
  poisonableCount: number;
  unseenPreviewSpecies: string[];
}

function analyzeOppRoster(b: Battle, side: Side, foeActive: Combatant, bench: Combatant[]): OppRosterProfile {
  const os = otherSide(side);
  const seenSp = new Set<string>([foeActive.mon.species, ...bench.map((c) => c.mon.species)]);
  for (const m of b.sides[os].party) {
    if (b.wasSeen(m)) seenSp.add(m.species);
  }
  const preview = b.previewSpecies(os);
  const unseenPreviewSpecies = preview.filter((id) => !seenSp.has(id));

  const spList: { id: string; weight: number }[] = [
    { id: foeActive.mon.species, weight: 1.2 },
    ...bench.map((c) => ({ id: c.mon.species, weight: 1.0 })),
    ...unseenPreviewSpecies.map((id) => ({ id, weight: 0.65 })),
  ];

  let physCount = 0;
  let specCount = 0;
  let fastGrounded = 0;
  let rockWeakCount = 0;
  let poisonableCount = 0;

  for (const { id, weight } of spList) {
    const sp = SPECIES[id];
    if (!sp) continue;
    const [, atk, , spa, , spe] = sp.base;
    if (atk >= spa + 8) physCount += weight;
    else if (spa >= atk + 8) specCount += weight;
    else { physCount += weight * 0.5; specCount += weight * 0.5; }

    const abs = abilityPoolOf(id);
    const grounded = !sp.types.includes('flying') && !abs.includes('levitate');
    if (grounded && spe >= 82) fastGrounded += weight;
    if (effectiveness('rock', sp.types) >= 2 || abs.includes('multiscale') || abs.includes('sturdy')) {
      rockWeakCount += weight;
    }
    if (grounded && !sp.types.includes('poison') && !sp.types.includes('steel') && !abs.includes('immunity') && !abs.includes('magic_guard')) {
      poisonableCount += weight;
    }
  }
  return { physCount, specCount, fastGrounded, rockWeakCount, poisonableCount, unseenPreviewSpecies };
}

function findExpectedSwitchIn(
  me: Combatant,
  bench: Combatant[],
  unseenPreview: readonly string[],
): { species: string; combatant?: Combatant; types: readonly TypeId[] } | null {
  const myStabs = me.types;
  let best: { species: string; combatant?: Combatant; types: readonly TypeId[]; sc: number } | null = null;
  for (const c of bench) {
    let sc = 1;
    for (const t of myStabs) {
      const m = effectiveness(t, c.types);
      if (m === 0) sc += 2.2;
      else if (m <= 0.5) sc += 1.2;
      else if (m >= 2) sc -= 1.5;
    }
    if (sc > 1.4 && (!best || sc > best.sc)) best = { species: c.mon.species, combatant: c, types: c.types, sc };
  }
  if (!best && unseenPreview.length > 0) {
    for (const id of unseenPreview) {
      const sp = SPECIES[id];
      if (!sp) continue;
      let sc = 0;
      for (const t of myStabs) {
        const m = effectiveness(t, sp.types);
        if (m === 0) sc += 1.8;
        else if (m <= 0.5) sc += 1.0;
        else if (m >= 2) sc -= 1.2;
      }
      if (sc > 0.9 && (!best || sc > best.sc)) best = { species: id, types: sp.types, sc };
    }
  }
  return best;
}

// ------------------------------------------------------------ 同時手番 1 ターン先読み（Soft-Minimax）

type FoeReply =
  | { kind: 'attack'; mv: MoveData; dmg: DmgRange; prob: number }
  | { kind: 'status'; mv: MoveData; prob: number }
  | { kind: 'switch'; target: { species: string; combatant?: Combatant; types: readonly TypeId[] }; prob: number }
  | { kind: 'pass'; prob: number };

interface SimCtx {
  b: Battle;
  side: Side;
  me: Combatant;
  foe: Combatant;
  foeRaw: Combatant;
  foePriors: FoeItemPriors;
  foeMoves: MoveData[];
  foeActP: number;
  foeBestAtk: { mv: MoveData; dmg: DmgRange } | null;
  foePhysThreat: number;
  foeSpecThreat: number;
  myAlive: number;
  foeAlive: number;
  myMatchup: number;
  allies: { index: number; c: Combatant }[];
  bench: Combatant[];
  oppProfile: OppRosterProfile;
  expectedSw: { species: string; combatant?: Combatant; types: readonly TypeId[] } | null;
  replies: FoeReply[];
  myAtt: Map<string, DmgRange>;
  phys: boolean;
}

/** 未判明スカーフ率を加味した先制確率 */
function firstProbTac(b: Battle, me: Combatant, myPrio: number, foe: Combatant, foePrio: number, priors: FoeItemPriors): number {
  if (myPrio !== foePrio) return myPrio > foePrio ? 1 : 0;
  const base = firstProb(b, me, myPrio, foe, foePrio);
  if (priors.scarfP <= 0.02) return base;
  const mySpe = b.speedOf(me);
  const scarfSpe = Math.floor(b.speedOf(foe) * 1.5);
  const tr = b.field.trickRoom > 0;
  const scarfFirst = mySpe === scarfSpe ? 0.5 : (mySpe > scarfSpe) !== tr ? 1 : 0;
  return base * (1 - priors.scarfP) + scarfFirst * priors.scarfP;
}

/** 相手の未判明チョッキ率を加味した与ダメージ期待値スケール */
function scaleOutgoingDmg(d: DmgRange, mv: MoveData, priors: FoeItemPriors): DmgRange {
  if (mv.cat !== 'spec' || priors.vestP <= 0.02) return d;
  const mult = 1 - priors.vestP * 0.33;
  return { min: Math.floor(d.min * mult), max: Math.floor(d.max * mult), avg: d.avg * mult, acc: d.acc, eff: d.eff };
}

/** 相手の未判明鉢巻・眼鏡・命の珠率を加味した被ダメージ期待値スケール */
function scaleIncomingDmg(d: DmgRange, mv: MoveData, priors: FoeItemPriors): DmgRange {
  const boost = (mv.cat === 'phys' ? priors.bandP * 0.5 : mv.cat === 'spec' ? priors.specsP * 0.5 : 0) + priors.orbP * 0.3;
  if (boost <= 0.02) return d;
  const mult = 1 + boost;
  return { min: Math.round(d.min * mult), max: Math.round(d.max * mult), avg: d.avg * mult, acc: d.acc, eff: d.eff };
}

/** 相手の未判明タスキ率を加味した撃破確率 */
function koChanceTac(d: DmgRange, foe: Combatant, mv: MoveData, priors: FoeItemPriors): number {
  const raw = koChance(d, foe, mv);
  if (raw <= 0) return 0;
  if (priors.sashP > 0.05 && foe.mon.hp === foe.stats.hp && !mv.hits && foe.mon.hp > 1) {
    return raw * (1 - priors.sashP * 0.85);
  }
  return raw;
}

/** 相手の想定応答分布 B（最大 4 候補、確率和 = 1）をフェアに構築 */
function buildFoeReplies(
  b: Battle,
  me: Combatant,
  foe: Combatant,
  foePriors: FoeItemPriors,
  foeMoves: MoveData[],
  foeActP: number,
  myMatchup: number,
  foeAlive: number,
  expectedSw: { species: string; combatant?: Combatant; types: readonly TypeId[] } | null,
): { replies: FoeReply[]; bestAtk: { mv: MoveData; dmg: DmgRange } | null; physT: number; specT: number } {
  const atks: { mv: MoveData; dmg: DmgRange; score: number }[] = [];
  let bestStatus: MoveData | null = null;
  let physT = 0;
  let specT = 0;

  for (const mv of foeMoves) {
    if (mv.cat === 'status') {
      if (!bestStatus && (mv.boostSelf || mv.status || mv.heal || mv.special === 'stealth_rock' || mv.special === 'trick_room' || mv.special === 'reflect' || mv.special === 'light_screen')) {
        bestStatus = mv;
      }
      continue;
    }
    const d = scaleIncomingDmg(damageRange(b, foe, me, mv), mv, foePriors);
    if (d.avg <= 0) continue;
    const v = d.avg * d.acc;
    if (mv.cat === 'phys') physT = Math.max(physT, v);
    else specT = Math.max(specT, v);
    const k = koChance(d, me, mv);
    const sc = v + k * me.mon.hp * 0.9 + (b.priorityOf(foe, mv) > 0 && k > 0 ? me.mon.hp * 0.4 : 0);
    atks.push({ mv, dmg: d, score: sc });
  }
  atks.sort((a, b2) => b2.score - a.score);

  if (foeActP <= 0.05) {
    return { replies: [{ kind: 'pass', prob: 1 }], bestAtk: atks[0] ? { mv: atks[0].mv, dmg: atks[0].dmg } : null, physT, specT };
  }

  // 相手が拘りロック中なら、ロック技か交代のみ
  if (foe.v.choiceLock && atks.length > 0) {
    const locked = atks[0];
    const swProb = foeAlive >= 2 && expectedSw && (locked.dmg.avg <= me.stats.hp * 0.15 || myMatchup > 0.55) ? 0.35 : 0.05;
    const out: FoeReply[] = [{ kind: 'attack', mv: locked.mv, dmg: locked.dmg, prob: 1 - swProb }];
    if (expectedSw && foeAlive >= 2 && swProb > 0) out.push({ kind: 'switch', target: expectedSw, prob: swProb });
    else out[0].prob = 1;
    return { replies: out, bestAtk: { mv: locked.mv, dmg: locked.dmg }, physT, specT };
  }

  const raw: FoeReply[] = [];
  const foeLosing = myMatchup > 0.45 && foeAlive >= 2;
  const swProb = foeLosing && expectedSw ? (myMatchup > 0.7 ? 0.38 : 0.25) : 0;
  const rem = 1 - swProb;

  if (atks.length >= 2) {
    const stP = bestStatus && atks[0].dmg.avg < me.mon.hp * 0.85 ? 0.12 * rem : 0;
    raw.push({ kind: 'attack', mv: atks[0].mv, dmg: atks[0].dmg, prob: 0.72 * (rem - stP) });
    raw.push({ kind: 'attack', mv: atks[1].mv, dmg: atks[1].dmg, prob: 0.28 * (rem - stP) });
    if (stP > 0 && bestStatus) raw.push({ kind: 'status', mv: bestStatus, prob: stP });
  } else if (atks.length === 1) {
    const stP = bestStatus && atks[0].dmg.avg < me.mon.hp * 0.85 ? 0.18 * rem : 0;
    raw.push({ kind: 'attack', mv: atks[0].mv, dmg: atks[0].dmg, prob: rem - stP });
    if (stP > 0 && bestStatus) raw.push({ kind: 'status', mv: bestStatus, prob: stP });
  } else if (bestStatus) {
    raw.push({ kind: 'status', mv: bestStatus, prob: rem });
  } else {
    raw.push({ kind: 'pass', prob: rem });
  }

  if (swProb > 0 && expectedSw) {
    raw.push({ kind: 'switch', target: expectedSw, prob: swProb });
  }

  const total = raw.reduce((s, r) => s + r.prob, 0) || 1;
  for (const r of raw) r.prob /= total;
  return { replies: raw, bestAtk: atks[0] ? { mv: atks[0].mv, dmg: atks[0].dmg } : null, physT, specT };
}

function buildSimCtx(b: Battle, side: Side): SimCtx {
  const me = b.sides[side].active!;
  const foeRaw = b.sides[otherSide(side)].active!;
  const foe = inferFoeView(b, side, foeRaw);
  const foePriors = inferFoeItemPriors(b, foeRaw);
  const foeMoves = inferFoeMoves(b, side, foeRaw);

  let foeActP = 1;
  if (foe.v.recharge) foeActP = 0;
  else if (foe.v.charging) foeActP = 1;
  else if (foe.mon.status === 'slp') foeActP = foeMoves.some((m) => m.special === 'sleep_talk') ? 1 : 0.33;
  else if (foe.mon.status === 'frz') foeActP = 0.2;
  else if (foe.mon.status === 'par') foeActP = 0.75;

  const alive = (s: Side) => b.sides[s].party.filter((m) => !isFainted(m)).length;
  const myAlive = alive(side);
  const foeAlive = alive(otherSide(side));
  const bench = seenBench(b, side).map((c) => inferFoeView(b, side, c));
  const oppProfile = analyzeOppRoster(b, side, foe, bench);
  const expectedSw = findExpectedSwitchIn(me, bench, oppProfile.unseenPreviewSpecies);
  const myMatchup = matchupTactical(b, me, me.mon.hp, foe, foeMoves);

  const allies: { index: number; c: Combatant }[] = [];
  b.sides[side].party.forEach((m, i) => {
    if (i !== me.index && !isFainted(m)) allies.push({ index: i, c: b.previewCombatant(side, i) });
  });

  const myAtt = new Map<string, DmgRange>();
  let physV = 0;
  let specV = 0;
  for (const s of me.mon.moves) {
    const mv = MOVES[s.id];
    if (!mv || mv.cat === 'status') continue;
    const d = scaleOutgoingDmg(damageRange(b, me, foe, mv), mv, foePriors);
    myAtt.set(mv.id, d);
    if (s.pp > 0) {
      const v = d.avg * d.acc;
      if (mv.cat === 'phys') physV = Math.max(physV, v);
      else specV = Math.max(specV, v);
    }
  }

  const { replies, bestAtk, physT, specT } = buildFoeReplies(b, me, foe, foePriors, foeMoves, foeActP, myMatchup, foeAlive, expectedSw);

  return {
    b, side, me, foe, foeRaw, foePriors, foeMoves, foeActP,
    foeBestAtk: bestAtk, foePhysThreat: physT, foeSpecThreat: specT,
    myAlive, foeAlive, myMatchup, allies, bench, oppProfile, expectedSw, replies, myAtt,
    phys: physV || specV ? physV >= specV : me.stats.atk >= me.stats.spa,
  };
}

/** 自分が被弾したときの期待ダメージ・致死確率（襷・頑丈・うつせみを考慮） */
function incomingOutcome(ctx: SimCtx, reply: FoeReply, target: Combatant): { dmg: number; dieP: number } {
  if (reply.kind !== 'attack') return { dmg: 0, dieP: 0 };
  const d = target === ctx.me ? reply.dmg : scaleIncomingDmg(damageRange(ctx.b, ctx.foe, target, reply.mv), reply.mv, ctx.foePriors);
  const expectedDmg = d.avg * d.acc * ctx.foeActP;
  const fullHp = target.mon.hp === target.stats.hp;
  const hasSash = fullHp && !!target.mon.item && ITEMS[target.mon.item]?.held === 'focus_sash' && !reply.mv.hits;
  const hasSturdy = fullHp && target.ability === 'sturdy' && !reply.mv.hits;
  const hasMolt = target.ability === 'molt_escape' && !ctx.b.tokoharuUsed.has(`molt:${target.mon.uid}`);
  const hasDisguise = target.ability === 'disguise' && !ctx.b.tokoharuUsed.has(`disguise:${target.mon.uid}`) && !reply.mv.hits && ctx.foe.ability !== 'mold_breaker';
  const rawKo = koChance(d, target, reply.mv) * ctx.foeActP;
  if (hasDisguise) {
    const chip = Math.max(1, Math.floor(target.stats.hp / 8));
    return { dmg: Math.min(target.mon.hp - 1, chip), dieP: target.mon.hp <= chip ? ctx.foeActP : 0 };
  }
  if (hasSash || hasSturdy) {
    return { dmg: Math.min(target.mon.hp - 1, expectedDmg), dieP: 0 };
  }
  if (hasMolt && rawKo > 0.3) {
    // うつせみは致死を HP1 で耐えて控えへ自動交代する
    return { dmg: Math.min(target.mon.hp - 1, expectedDmg) * 0.7, dieP: 0 };
  }
  return { dmg: Math.min(target.mon.hp, expectedDmg), dieP: rawKo };
}

/** 自分の 1 つの攻撃技 mv × 相手の 1 つの応答 reply の 1 ターン勝敗期待値（単位: 1体満タン HP = 1.0） */
function evalAttackPair(ctx: SimCtx, mv: MoveData, reply: FoeReply): number {
  const { b, me, foe, foeRaw, foePriors } = ctx;
  const sp = mv.special;
  const myPrio = b.priorityOf(me, mv);

  if (sp === 'counter' || sp === 'mirror_coat') {
    const cat = sp === 'counter' ? 'phys' : 'spec';
    if (reply.kind !== 'attack' || reply.mv.cat !== cat) return -0.35;
    const inc = incomingOutcome(ctx, reply, me);
    if (inc.dieP > 0.45) return -1.3;
    const refl = Math.min(foe.mon.hp, inc.dmg * 2);
    const foeDead = refl >= foe.mon.hp ? 0.55 : 0;
    return (refl / foe.stats.hp) + foeDead - (inc.dmg / me.stats.hp);
  }

  const d = ctx.myAtt.get(mv.id) ?? scaleOutgoingDmg(damageRange(b, me, foe, mv), mv, foePriors);
  if (d.avg <= 0 || d.acc <= 0) return -2.5;
  if (foe.v.semi && firstProbTac(b, me, myPrio, foe, 0, foePriors) >= 0.95 && me.ability !== 'no_guard') return -2.5;

  const type = b.moveType(me, mv);
  const immRisk = immunityRisk(b, me, foeRaw, mv, type);
  if (immRisk >= 0.99) return -2.5;
  const hitScale = 1 - immRisk * 0.78;

  // --- 分岐 A: 相手が交代した場合（交代読み） ---
  if (reply.kind === 'switch') {
    const sw = reply.target;
    let dmgFrac = 0;
    if (sw.combatant) {
      const dd = damageRange(b, me, sw.combatant, mv);
      dmgFrac = Math.min(1, (dd.avg * dd.acc) / sw.combatant.stats.hp);
    } else {
      const eff = effectiveness(type, sw.types);
      dmgFrac = eff >= 4 ? 0.95 : eff >= 2 ? 0.65 : eff >= 1 ? 0.35 : eff > 0 ? 0.14 : 0;
    }
    let val = dmgFrac * 1.15;
    if (sp === 'pivot' && ctx.myAlive >= 2) val += 0.48; // 対面操作で完全有利
    if (sp === 'knock_off') val += 0.28; // 受け出し先の持ち物を落とす
    if (mv.status && mv.statusChance) val += (mv.statusChance / 100) * 0.25;
    if (mv.recoil && me.ability !== 'rock_head' && me.ability !== 'magic_guard') val -= dmgFrac * mv.recoil * 0.4;
    return val;
  }

  // --- 分岐 B: 相手が居座り（攻撃 / 変化 / 行動不能） ---
  const foePrio = reply.kind === 'attack' ? b.priorityOf(foe, reply.mv) : reply.kind === 'status' ? b.priorityOf(foe, reply.mv) : 0;
  const first = firstProbTac(b, me, myPrio, foe, foePrio, foePriors);

  const myKo = koChanceTac(d, foe, mv, foePriors) * hitScale;
  const myDmg = Math.min(foe.mon.hp, d.avg * d.acc * hitScale);
  const inc = incomingOutcome(ctx, reply, me);

  // 先制撃破なら相手の攻撃をスキップ、逆に相手先制撃破ならこちらの攻撃が失敗
  const foeActsProb = 1 - first * myKo;
  const myActsProb = 1 - (1 - first) * inc.dieP;

  // ねこだましは相手を怯ませて行動不能にする
  const flinchSkip = sp === 'fake_out' && me.v.turnsOut === 0 && foe.ability !== 'inner_focus' ? 0.95
    : (mv.flinch && first >= 0.9 && foe.ability !== 'inner_focus' ? mv.flinch / 100 : 0);
  const effFoeActs = foeActsProb * (1 - flinchSkip);

  const effMyDmg = myDmg * myActsProb;
  const effMyKo = myKo * myActsProb;
  const effFoeDmg = inc.dmg * effFoeActs;
  const effMyDie = inc.dieP * effFoeActs;

  let val = (effMyDmg / foe.stats.hp) + effMyKo * 0.68
    - (effFoeDmg / me.stats.hp) - effMyDie * 0.68;

  // 反動・命の珠・能力ダウンのコスト（倒せるなら無反動・安定命中を優先）
  if (mv.recoil && me.ability !== 'rock_head' && me.ability !== 'magic_guard') {
    const rec = effMyDmg * mv.recoil;
    val -= (rec / me.stats.hp) * 0.9;
    if (rec >= me.mon.hp - effFoeDmg && ctx.foeAlive > 1) val -= 0.45;
  }
  if (mv.drain) {
    const healed = Math.min(me.stats.hp - Math.max(0, me.mon.hp - effFoeDmg), effMyDmg * mv.drain);
    val += (healed / me.stats.hp) * 0.85;
  }
  if (mv.boostSelf && mv.boosts && Object.values(mv.boosts).some((x) => (x ?? 0) < 0)) {
    if (me.ability === 'contrary') {
      // あまのじゃくは能力ダウン技がそのまま積み攻撃になる
      const gainStages = Object.values(mv.boosts).reduce((a, x) => a + Math.max(0, -(x ?? 0)), 0);
      val += Math.min(0.48, gainStages * 0.18) * myActsProb;
    } else if (effMyKo < 0.95) {
      val -= 0.16;
      // こだわり系で 自分の 能力が 下がる 技に 縛られると、弱った 技しか 出せなくなる
      const held = me.mon.item ? ITEMS[me.mon.item]?.held : undefined;
      if (held?.startsWith('choice') && ctx.foeAlive >= 2) val -= 0.3 * (1 - effMyKo);
      // すでに 下がっている 能力を さらに 下げる（しゃくねつほう連打など）
      const dropKey = mv.cat === 'phys' ? 'atk' : 'spa';
      if ((mv.boosts[dropKey] ?? 0) < 0 && me.boosts[dropKey] <= -2) val -= 0.12 * Math.min(3, -me.boosts[dropKey] / 2);
    }
  }
  if (mv.boostSelf && mv.boosts && Object.values(mv.boosts).every((x) => (x ?? 0) >= 0)) {
    if (me.ability === 'contrary') val -= 0.22 * myActsProb;
    else val += ((mv.boostChance ?? 100) / 100) * 0.18 * myActsProb;
  }

  // 特殊攻撃技の補正
  const foeLikelyHasItem = !(b.itemKnown(foeRaw.mon) && !foeRaw.mon.item);
  if (sp === 'pivot' && ctx.myAlive >= 2 && myActsProb > 0.3) {
    // 交代後に最適味方へ繋ぐ価値
    let bestAllyMu = -1;
    for (const a of ctx.allies) {
      let mu = matchupTactical(b, a.c, a.c.mon.hp - hazardLoss(b, ctx.side, a.c), foe, ctx.foeMoves, Math.max(1, foe.mon.hp - effMyDmg));
      if (b.field.weather && WEATHER_SPEED_AB[b.field.weather] === a.c.ability) mu += 0.35;
      if ((b.field.gravity ?? 0) >= 2 && gravityBeneficiary(a.c, foe)) mu += 0.32;
      if (b.field.trickRoom >= 2 && speciesOf(a.c.mon).base[5] <= 65) mu += 0.38;
      if (mu > bestAllyMu) bestAllyMu = mu;
    }
    const pivotGain = Math.max(0, bestAllyMu - ctx.myMatchup);
    val += pivotGain * 0.34 * myActsProb;
    if (me.ability === 'regenerator' && me.mon.hp < me.stats.hp * 0.85) val += 0.24 * myActsProb;
    if (me.ability === 'clean_exit') val += 0.14 * myActsProb;
  } else if (sp === 'knock_off' && foeLikelyHasItem && effMyKo < 0.9) {
    val += 0.18 * myActsProb;
  } else if (sp === 'rapid_spin') {
    const h = b.sides[ctx.side].hazards;
    if (h.rocks || h.spikes || h.tspikes || h.web) val += 0.32 * myActsProb;
  } else if (sp === 'break_terrain' && b.field.terrain) {
    val += 0.24 * myActsProb;
  } else if (sp === 'sucker_punch' && reply.kind !== 'attack') {
    return -0.55; // 相手が変化技なら不意打ち失敗
  } else if (sp === 'explosion') {
    if (ctx.myAlive <= 1) return -1.8;
    val -= 0.85;
  } else if (sp === 'recharge' && effMyKo < 0.92) {
    val -= 0.45;
  } else if (sp === 'charge_turn' || (sp === 'solar_beam' && b.field.weather !== 'sun')) {
    val -= 0.48;
  }

  // 連続技は満タンのマルスケ・頑丈を貫通
  if (mv.hits && foe.mon.hp === foe.stats.hp) {
    const foeAbs = abilityPoolOf(foe.mon.species);
    if (foeAbs.includes('multiscale') || foeAbs.includes('sturdy')) val += 0.2 * myActsProb;
  }

  // 状態異常追加効果
  if (mv.status && mv.statusChance && effMyKo < 0.9 && canStatusTac(b, me, foe, mv.status)) {
    const frostMult = me.ability === 'frost_venom' && (mv.status === 'psn' || mv.status === 'tox') ? 1.8 : 1;
    val += (mv.statusChance / 100) * 0.26 * frostMult * (me.ability === 'serene_grace' ? 2 : 1) * myActsProb;
  }

  // 双方生存時の次ターン位置価値（2ターン先制リーサルや残HP有利）
  if (effMyKo < 0.95 && effMyDie < 0.95) {
    const myRem = Math.max(1, me.mon.hp - effFoeDmg);
    const foeRem = Math.max(1, foe.mon.hp - effMyDmg);
    const nextMu = matchupTactical(b, me, myRem, foe, ctx.foeMoves, foeRem);
    val += (nextMu - ctx.myMatchup) * 0.22;
    // 命中安定の微加点（同じ確定数なら外れない技を選ぶ）
    val += (d.acc - 0.85) * 0.12;
  }

  return val;
}

/**
 * 能力ランク 1 段の 重み。こうげき・とくこうは 自分が その 分類の 攻撃技を 持つときだけ、
 * ぼうぎょ・とくぼうは 相手の 攻撃が その 分類の ときだけ 役に立つ（物理しか ない 相手に とくぼうを 積んでも 意味がない）。
 * physShare は 相手の 攻撃の うち 物理の 割合（不明なら 0.5）。
 */
function boostWeights(c: Combatant, physShare: number): Record<'atk' | 'def' | 'spa' | 'spd' | 'spe', number> {
  let hasPhys = false;
  let hasSpec = false;
  for (const s of c.mon.moves) {
    const m = MOVES[s.id];
    if (!m || m.cat === 'status') continue;
    // からだを つかう 技（どっしりプレス）は ぼうぎょで 攻撃する
    if (m.special === 'body_press') continue;
    if (m.cat === 'phys') hasPhys = true;
    else hasSpec = true;
  }
  const usesDefToAttack = c.mon.moves.some((s) => MOVES[s.id]?.special === 'body_press');
  const ps = Math.max(0, Math.min(1, physShare));
  return {
    atk: hasPhys ? 1 : 0.15,
    spa: hasSpec ? 1 : 0.15,
    def: Math.min(1.3, 0.15 + ps * 0.85 + (usesDefToAttack ? 0.6 : 0)),
    spd: 0.15 + (1 - ps) * 0.85,
    spe: 1.2,
  };
}

/** 相手の 攻撃技の うち 物理の 割合（技の 分類だけで 数える。攻撃技が 見えなければ 0.5） */
function physShareOf(moves: readonly (MoveData | undefined)[]): number {
  let p = 0;
  let n = 0;
  for (const m of moves) {
    if (!m || m.cat === 'status') continue;
    n++;
    if (m.cat === 'phys') p++;
  }
  return n ? p / n : 0.5;
}

/**
 * じゃくてんほけんを 持って いそうな 相手に、倒しきれない 効果ばつぐんを 撃つ コスト。
 * 発動すると 相手の こうげき・とくこうが 2 段階ずつ 上がり、逆に 押し切られる。
 */
function weaknessPolicyCost(ctx: SimCtx, mv: MoveData): number {
  const { b, me, foe, foeRaw, foePriors } = ctx;
  if (mv.cat === 'status') return 0;
  const known = b.itemKnown(foeRaw.mon);
  const pWp = known
    ? (foeRaw.mon.item && ITEMS[foeRaw.mon.item]?.held === 'weakness_policy' ? 1 : 0)
    : foePriors.wpP;
  if (pWp < 0.03) return 0;
  const type = b.moveType(me, mv);
  const eff = effectiveness(type, foe.types);
  if (eff <= 1) return 0;
  const d = ctx.myAtt.get(mv.id) ?? scaleOutgoingDmg(damageRange(b, me, foe, mv), mv, foePriors);
  if (d.avg <= 0) return 0;
  const koP = koChanceTac(d, foe, mv, foePriors);
  if (koP >= 0.95) return 0;
  const foeAttacks = ctx.foeMoves.some((m) => m.cat !== 'status');
  const room = Math.max(0, 6 - Math.max(foe.boosts.atk, foe.boosts.spa)) / 6;
  // 上がった 能力は 後ろの 味方にも 向く。控えが 多いほど 重い
  const carry = foeAttacks ? 0.45 + 0.25 * Math.min(2, Math.max(0, ctx.myAlive - 1)) : 0.2;
  return pWp * (1 - koP) * carry * Math.min(1, room * 1.5);
}

/** 自分の 1 つの変化技 mv × 相手の 1 つの応答 reply の 1 ターン勝敗期待値 */
function evalStatusPair(ctx: SimCtx, mv: MoveData, reply: FoeReply): number {
  const { b, me, foe, oppProfile, allies } = ctx;
  const mySide = b.sides[ctx.side];
  const foeSide = b.sides[otherSide(ctx.side)];
  if (statusBlockedTac(b, me, foe, mv)) return -2.5;

  const myPrio = b.priorityOf(me, mv);
  const foePrio = reply.kind === 'attack' ? b.priorityOf(foe, reply.mv) : 0;
  const first = firstProb(b, me, myPrio, foe, foePrio);
  const inc = reply.kind === 'switch' ? { dmg: 0, dieP: 0 } : incomingOutcome(ctx, reply, me);
  const myActsProb = 1 - (1 - first) * inc.dieP;
  const acc = b.targetsFoe(mv) ? b.accuracyOf(me, foe, mv) : 1;
  const hpCost = (inc.dmg / me.stats.hp) + inc.dieP * 0.68;
  const foeHasDot = foe.mon.status === 'tox' || foe.mon.status === 'psn' || foe.mon.status === 'brn' || !!foe.v.leechSeed;
  const hasDisguiseIntact = me.ability === 'disguise' && !b.tokoharuUsed.has(`disguise:${me.mon.uid}`) && foe.ability !== 'mold_breaker';

  const hasLightClay = !!me.mon.item && ITEMS[me.mon.item]?.held === 'light_clay';
  const hasSlow = allies.some((a) => speciesOf(a.c.mon).base[5] <= 75);
  const hasWindKeeper = allies.some((a) => a.c.ability === 'wind_keeper');
  const hasSetupAlly = allies.some((a) => hasSetupMove(a.c));
  const hasHazardSynergy = [me, ...allies.map((a) => a.c)].some((c) => c.ability === 'hazard_bloom' || c.ability === 'frost_venom');

  switch (mv.special) {
    case 'trick_room': {
      const slowParty = hasSlow || speciesOf(me.mon).base[5] <= 55;
      const foeBaseSpe = speciesOf(foe.mon).base[5];
      const oppAlsoSlow = foeBaseSpe <= 55 && oppProfile.fastGrounded < 1.5;
      if (b.field.trickRoom > 0) {
        if (slowParty) return -2.5;
        return (b.speedOf(me) > b.speedOf(foe) ? 0.65 : -2.5) * myActsProb - hpCost;
      }
      if (oppAlsoSlow || (!slowParty && b.speedOf(me) >= b.speedOf(foe))) return -1.2;
      const trVal = hasSlow ? (me.mon.moves.some((s) => MOVES[s.id]?.special === 'parting_shot') ? 1.42 : 1.24) : 0.9;
      return trVal * myActsProb - hpCost * 0.65;
    }

    case 'gravity': {
      if ((b.field.gravity ?? 0) > 0) return -2.5;
      const teamBeneficiaries = [me, ...allies.map((a) => a.c)].filter((c) => gravityBeneficiary(c, foe)).length;
      const foeFloating = foe.types.includes('flying') || foe.ability === 'levitate';
      if (teamBeneficiaries === 0 && !foeFloating) return -0.8;
      const gVal = 0.55 + Math.min(0.65, teamBeneficiaries * 0.3) + (foeFloating ? 0.25 : 0);
      return gVal * myActsProb - hpCost * 0.7;
    }

    case 'belly_drum': {
      const half = Math.floor(me.stats.hp / 2);
      if (me.mon.hp <= half || me.boosts.atk >= 6 || foe.ability === 'unaware' || me.ability === 'contrary') return -2.5;
      const hasBerry = !!me.mon.item && ITEMS[me.mon.item]?.held === 'berry_quarter';
      const berryHeal = hasBerry ? Math.floor(me.stats.hp * 0.25) : 0;
      const remHp = me.mon.hp - half + berryHeal - inc.dmg;
      if (remHp <= 0 || inc.dieP >= 0.45) return -1.8;
      const boostedMe: Combatant = { ...me, boosts: { ...me.boosts, atk: 6 } };
      // +6 先制技または上からの確 1 リーサル判定
      let canSweep = false;
      let hasLethalPrio = false;
      for (const s of me.mon.moves) {
        const am = MOVES[s.id];
        if (!am || s.pp <= 0 || am.cat === 'status') continue;
        const d = damageRange(b, boostedMe, foe, am);
        if (koChance(d, foe, am) >= 0.85) {
          const pr = b.priorityOf(boostedMe, am);
          if (pr > 0) { hasLethalPrio = true; canSweep = true; }
          else if (firstProb(b, boostedMe, 0, foe, 0) >= 0.9) canSweep = true;
        }
      }
      const foeHasPrio = ctx.foeMoves.some((m) => m.cat !== 'status' && b.priorityOf(foe, m) > 0);
      const safeHp = remHp >= me.stats.hp * 0.28 || (hasLethalPrio && !foeHasPrio) || hasDisguiseIntact;
      if (!canSweep && !safeHp) return -0.9;
      const drumVal = (canSweep ? 1.38 : 0.72)
        + (hasLethalPrio ? 0.35 : 0)
        + (reply.kind === 'switch' ? 0.45 : 0)
        + (mySide.reflect > 0 || mySide.lightScreen > 0 ? 0.32 : 0)
        + (hasDisguiseIntact ? 0.35 : 0)
        + (ctx.foeAlive >= 2 ? 0.22 : 0);
      const netCost = Math.max(0, (me.mon.hp - remHp) / me.stats.hp) * 0.65;
      return drumVal * myActsProb - netCost;
    }

    case 'parting_shot': {
      if (ctx.myAlive < 2 || (foe.v.subHp ?? 0) > 0) return -2.5;
      if (foe.ability === 'contrary') return -2.2;
      const hasTr = me.mon.moves.some((s) => MOVES[s.id]?.special === 'trick_room');
      const hasSc = me.mon.moves.some((s) => MOVES[s.id]?.special === 'reflect' || MOVES[s.id]?.special === 'light_screen');
      let bestAllyGain = 0;
      for (const a of allies) {
        let mu = matchupTactical(b, a.c, a.c.mon.hp - hazardLoss(b, ctx.side, a.c), foe, ctx.foeMoves);
        if (b.field.trickRoom >= 2 && speciesOf(a.c.mon).base[5] <= 60) mu += 0.6;
        if (a.c.ability === 'wind_keeper' && (mySide.reflect > 0 || mySide.lightScreen > 0)) mu += 0.55;
        if (hasSetupMove(a.c) && (mySide.reflect > 0 || mySide.lightScreen > 0)) mu += 0.42;
        bestAllyGain = Math.max(bestAllyGain, mu - ctx.myMatchup);
      }
      if (b.field.trickRoom >= 3 && hasTr && hasSlow) {
        return (1.45 * acc + bestAllyGain * 0.3) * myActsProb - hpCost * 0.4;
      }
      if (hasSc && (mySide.reflect > 0 || mySide.lightScreen > 0)) {
        const needRef = oppProfile.physCount >= 1.5 && me.mon.moves.some((s) => MOVES[s.id]?.special === 'reflect');
        const needLs = oppProfile.specCount >= 1.5 && me.mon.moves.some((s) => MOVES[s.id]?.special === 'light_screen');
        const done = (!needRef || mySide.reflect > 0) && (!needLs || mySide.lightScreen > 0);
        if (done || me.mon.hp < me.stats.hp * 0.55) {
          return (1.28 * acc + bestAllyGain * 0.3) * myActsProb - hpCost * 0.4;
        }
      }
      // 通常の捨て台詞: 相手の火力低下(0.32) + 安全交代ゲイン
      return (0.34 + bestAllyGain * 0.42) * acc * myActsProb - hpCost * (1 - first * 0.3);
    }

    case 'reflect':
    case 'light_screen': {
      const isRef = mv.special === 'reflect';
      const up = isRef ? mySide.reflect > 0 : mySide.lightScreen > 0;
      if (up) return -2.5;
      const otherUp = isRef ? mySide.lightScreen > 0 : mySide.reflect > 0;
      const activeMatch = isRef ? ctx.foePhysThreat >= ctx.foeSpecThreat : ctx.foeSpecThreat >= ctx.foePhysThreat;
      const teamNeed = isRef ? oppProfile.physCount : oppProfile.specCount;
      if (ctx.myAlive < 2 && !activeMatch) return -0.8;
      // 先手で壁を張ればこのターンの被弾自体も半減する！
      const mitCost = activeMatch && first >= 0.9 ? hpCost * 0.52 : hpCost;
      let val = 0;
      if (activeMatch) val = 0.72;
      else if (teamNeed >= 1.5 && (otherUp || hasLightClay || me.ability === 'prankster')) val = 0.66;
      else return -0.4;
      if (hasLightClay) val += 0.24;
      if (hasWindKeeper) val += 0.34;
      else if (hasSetupAlly) val += 0.26;
      if (otherUp) val += 0.14;
      return val * myActsProb - mitCost;
    }

    case 'sticky_web': {
      if (foeSide.hazards.web) return -2.5;
      if (ctx.foeAlive < 2) return -0.8;
      if (oppProfile.fastGrounded < 1) return -0.4;
      const webVal = 0.25 * Math.min(2.5, oppProfile.fastGrounded) + (b.field.turn <= 2 ? 0.14 : 0);
      return webVal * myActsProb - hpCost * 0.9;
    }

    case 'stealth_rock': {
      if (foeSide.hazards.rocks) return -2.5;
      if (ctx.foeAlive < 2) return -0.8;
      const trWaste = b.field.trickRoom >= 3 && hasSlow ? 0.38 : 0;
      const rockVal = 0.24 * (ctx.foeAlive - 1) + Math.min(0.36, oppProfile.rockWeakCount * 0.12) + (b.field.turn <= 2 ? 0.16 : 0) - trWaste;
      return rockVal * myActsProb - hpCost * 0.85;
    }

    case 'toxic_spikes': {
      if (foeSide.hazards.tspikes >= 2) return -2.5;
      if (ctx.foeAlive < 2 || oppProfile.poisonableCount < 0.8) return -0.7;
      const layer = foeSide.hazards.tspikes === 0 ? 0.42 : 0.22;
      const syn = hasHazardSynergy ? 0.36 : 0;
      return (layer + syn + Math.min(0.24, oppProfile.poisonableCount * 0.08)) * myActsProb - hpCost * 0.85;
    }

    case 'spikes': {
      if (foeSide.hazards.spikes >= 3 || ctx.foeAlive < 2) return -2.5;
      const syn = hasHazardSynergy ? 0.24 : 0;
      return (0.38 - foeSide.hazards.spikes * 0.08 + syn) * myActsProb - hpCost * 0.85;
    }

    case 'encore': {
      const last = foe.v.lastMove;
      if (!last || foe.v.encore || last === 'struggle') return -2.5;
      const lm = MOVES[last];
      if (first < 0.9) return -0.5;
      if (lm?.cat === 'status') return 0.98 * acc - hpCost * 0.22;
      if (lm && damageRange(b, foe, me, lm).avg < me.stats.hp * 0.2) return 0.76 * acc - hpCost * 0.38;
      return -0.5;
    }

    case 'taunt': {
      if (foe.v.taunt > 0) return -2.5;
      if (reply.kind === 'status' && first >= 0.9) return 0.78 * acc;
      const statusHeavy = ctx.foeMoves.filter((m) => m.cat === 'status').length >= 2;
      return (statusHeavy && first >= 0.9 ? 0.56 : 0.05) * acc - hpCost;
    }

    case 'protect': {
      if (me.v.protectChain > 0) return -1.2;
      if (foe.v.charging) return 0.85;
      let val = -0.15;
      const held = me.mon.item ? ITEMS[me.mon.item]?.held : undefined;
      // ポイズンヒール／こんじょうの初手どくどくだま・かえんだま安全発動
      if (!me.mon.status && ((held === 'toxic_orb' && me.ability === 'poison_heal') || (held === 'flame_orb' && me.ability === 'guts'))) {
        val += 0.82;
      }
      if (me.ability === 'poison_heal' && (me.mon.status === 'psn' || me.mon.status === 'tox') && me.mon.hp < me.stats.hp * 0.92) {
        val += 0.48;
      }
      if (foeHasDot) {
        val += (me.v.subHp ?? 0) > 0 ? 0.62 : 0.48;
      }
      if (me.ability === 'speed_boost' && b.speedOf(me) <= b.speedOf(foe)) val += 0.72;
      if (b.field.trickRoom > 0 && b.field.trickRoom <= 2 && b.speedOf(me) > b.speedOf(foe)) val += 0.48;
      if (held === 'leftovers' && me.mon.hp < me.stats.hp * 0.85) val += 0.14;
      return val;
    }

    case 'defog': {
      const h = mySide.hazards;
      const clearMine = (h.rocks ? 0.28 : 0) + h.spikes * 0.16 + h.tspikes * 0.22 + (h.web ? 0.34 : 0) + (h.crack ? 0.16 : 0);
      const clearScreens = (foeSide.reflect > 0 ? 0.35 : 0) + (foeSide.lightScreen > 0 ? 0.35 : 0);
      const loseTheirs = (foeSide.hazards.rocks ? 0.18 : 0) + (foeSide.hazards.web ? 0.24 : 0);
      const net = (ctx.myAlive >= 2 ? clearMine : 0) + clearScreens - loseTheirs;
      return net > 0.22 ? net * myActsProb - hpCost : -2.5;
    }

    case 'roar': {
      if (b.isWild || ctx.foeAlive < 2) return -2.5;
      const foeBoosts = Object.values(foe.boosts).reduce((a, x) => a + Math.max(0, x), 0);
      if (foeBoosts >= 2) return (0.78 + foeBoosts * 0.14) * myActsProb - hpCost;
      if (foeSide.hazards.rocks || foeSide.hazards.spikes || foeSide.hazards.tspikes) return 0.38 * myActsProb - hpCost;
      return -0.6;
    }

    case 'haze': {
      const foeUp = Object.values(foe.boosts).reduce((a, x) => a + Math.max(0, x), 0);
      const meDown = Object.values(me.boosts).reduce((a, x) => a + Math.max(0, -x), 0);
      if (foeUp < 2 && meDown < 2) return -2.5;
      return (foeUp * 0.28 + meDown * 0.16) * myActsProb - hpCost;
    }

    case 'weather_heal':
    case 'roost':
    case 'moss_heal': {
      const frac = mv.special === 'roost' ? 0.5
        : mv.special === 'moss_heal' ? (b.field.weather === 'rain' ? 2 / 3 : b.field.weather === 'sun' ? 0.25 : 0.5)
          : (b.field.weather === 'sun' ? 2 / 3 : b.field.weather ? 0.25 : 0.5);
      if (me.mon.hp >= me.stats.hp) return -2.5;
      const healAmt = Math.min(me.stats.hp - me.mon.hp, Math.floor(me.stats.hp * frac));
      const netHeal = healAmt - inc.dmg - residualLossOf(b, me);
      if (netHeal <= me.stats.hp * 0.04 && me.mon.hp > me.stats.hp * 0.32) return -0.35;
      const outpaces = inc.dmg < Math.floor(me.stats.hp * frac) * 0.85;
      const urgentHeal = me.mon.hp < me.stats.hp * (first >= 0.9 ? 0.55 : 0.68);
      const stallBonus = (foeHasDot ? 0.36 : 0) + (outpaces && urgentHeal ? 0.28 : 0)
        + (me.ability === 'multiscale' && me.mon.hp + healAmt - inc.dmg >= me.stats.hp ? 0.22 : 0);
      const dieAfter = me.mon.hp + (first >= 0.9 ? healAmt : 0) <= inc.dmg ? 0.65 : 0;
      return (healAmt / me.stats.hp) * 1.25 * myActsProb + stallBonus - hpCost - dieAfter;
    }

    case 'leech_seed':
      if (foe.v.leechSeed || foe.types.includes('grass')) return -2.5;
      return 0.64 * acc * myActsProb - hpCost;

    case 'yawn':
      if (foe.v.yawn > 0 || !canStatusTac(b, me, foe, 'slp', mv)) return -2.5;
      return 0.66 * acc * myActsProb - hpCost;

    case 'heal_bell': {
      const any = b.sides[ctx.side].party.some((m) => m.status && !isFainted(m));
      if (!any) return -2.5;
      return (me.mon.status ? 0.65 : 0.45) * myActsProb - hpCost;
    }

    case 'substitute': {
      const isPoisonHeal = me.ability === 'poison_heal' && (me.mon.status === 'psn' || me.mon.status === 'tox');
      const minRatio = isPoisonHeal ? 0.36 : 0.48;
      if ((me.v.subHp ?? 0) > 0 || me.mon.hp <= Math.floor(me.stats.hp * minRatio)) return -2.5;
      if (reply.kind === 'switch' || reply.kind === 'status') {
        return 0.78 + (isPoisonHeal ? 0.25 : 0) + (foeHasDot ? 0.18 : 0);
      }
      if (inc.dmg < me.stats.hp * 0.25) {
        return 0.45 + (isPoisonHeal ? 0.35 : 0) + (foeHasDot ? 0.25 : 0) - 0.18;
      }
      if (first >= 0.9 && (isPoisonHeal || foeHasDot) && inc.dmg < me.stats.hp * 0.45) {
        return 0.38;
      }
      return -0.5;
    }

    case 'trick': {
      const mine = me.mon.item ? ITEMS[me.mon.item]?.held : undefined;
      if (!mine?.startsWith('choice')) return -2.5;
      return (ctx.myMatchup < 0.1 && foe.stats.hp >= 180 ? 0.62 : -0.3) * acc * myActsProb - hpCost;
    }

    case 'sleep_talk':
      return me.mon.status === 'slp' ? 0.45 - hpCost : -2.5;

    case 'rest':
      if (me.mon.hp >= me.stats.hp || me.ability === 'insomnia' || b.terrainBlocks(me, 'slp')) return -2.5;
      return me.mon.hp < me.stats.hp * 0.38 ? 0.58 * myActsProb - hpCost : -0.6;
  }

  // 天候・フィールド技
  if (mv.weather) {
    if (b.field.weather === mv.weather) return -2.5;
    const myVal = [me, ...allies.map((a) => a.c)].reduce((s, c) => s + weatherBenefit(c, mv.weather!), 0);
    const foeVal = weatherBenefit(foe, mv.weather);
    return myVal - foeVal > 15 ? Math.min(0.85, (myVal - foeVal) / 60) * myActsProb - hpCost : -2.5;
  }
  if (mv.terrain) {
    if (b.terrain?.id === mv.terrain) return -2.5;
    return 0.42 * myActsProb - hpCost;
  }

  const v2 = aiStatusV2(me, mv, mySide, foeSide, ctx.myAlive, ctx.foeAlive);
  if (v2 !== null) return v2 < 0 ? -2.5 : (v2 / 70) * myActsProb - hpCost;

  let bestVal = -2.5;

  // 汎用回復（受け回し・定数勝ち筋・確2回避を正しく評価）
  if (mv.heal) {
    if (me.mon.hp < me.stats.hp) {
      const healAmt = Math.min(me.stats.hp - me.mon.hp, Math.floor(me.stats.hp * mv.heal));
      const netHeal = healAmt - inc.dmg - residualLossOf(b, me);
      if (netHeal > me.stats.hp * 0.04 || me.mon.hp <= me.stats.hp * 0.32) {
        const outpaces = inc.dmg < Math.floor(me.stats.hp * mv.heal) * 0.85;
        const urgentHeal = me.mon.hp < me.stats.hp * (first >= 0.9 ? 0.55 : 0.68);
        const stallBonus = (foeHasDot ? 0.36 : 0) + (outpaces && urgentHeal ? 0.28 : 0)
          + (me.ability === 'multiscale' && me.mon.hp + healAmt - inc.dmg >= me.stats.hp ? 0.22 : 0);
        const dieAfter = me.mon.hp + (first >= 0.9 ? healAmt : 0) <= inc.dmg ? 0.65 : 0;
        bestVal = Math.max(bestVal, (healAmt / me.stats.hp) * 1.25 * myActsProb + stallBonus - hpCost - dieAfter);
      }
    }
  }

  // 状態異常
  if (mv.status && canStatusTac(b, me, foe, mv.status, mv)) {
    const foePhys = foe.stats.atk >= foe.stats.spa;
    const foeFaster = b.speedOf(foe) > b.speedOf(me);
    const foeIsGuts = foe.ability === 'guts' || abilityPoolOf(foe.mon.species).includes('guts');
    let v = 0;
    if (mv.status === 'slp') v = ctx.foeMoves.some((m) => m.special === 'sleep_talk') ? 0.15 : 0.85;
    else if (mv.status === 'brn') v = foeIsGuts ? -1.5 : foePhys ? 0.72 : 0.22;
    else if (mv.status === 'par') v = foeFaster ? 0.58 : 0.28;
    else if (mv.status === 'tox') v = (me.ability === 'frost_venom' ? 0.78 : hasRecoveryMove(me) ? 0.68 : 0.56);
    else if (mv.status === 'psn') v = me.ability === 'frost_venom' ? 0.58 : 0.26;
    else if (mv.status === 'frz') v = 0.45;
    // 先手鬼火ならこのターンの物理被弾自体も半減！
    const burnMit = mv.status === 'brn' && first >= 0.9 && reply.kind === 'attack' && reply.mv.cat === 'phys' ? 0.52 : 1;
    bestVal = Math.max(bestVal, v * acc * myActsProb - hpCost * burnMit);
  }

  // 自己積み技（2 ターン積み抜きシミュレーション：白いハーブ・ばけのかわ・全抜きリーサルを評価）
  if (mv.boosts && (mv.boostSelf || mv.target === 'self') && me.ability !== 'contrary') {
    const entries = Object.entries(mv.boosts) as [BoostKey, number][];
    const anyRoom = entries.some(([k, d]) => (d ?? 0) > 0 && me.boosts[k] < 6);
    if (anyRoom && foe.ability !== 'unaware') {
      const hasWhiteHerb = !!me.mon.item && ITEMS[me.mon.item]?.held === 'white_herb';
      const nextBoosts = { ...me.boosts };
      for (const [k, d] of entries) {
        if (!d) continue;
        if (d < 0 && hasWhiteHerb) continue; // 白いハーブで からをやぶる 等の耐久ダウンを即時相殺
        nextBoosts[k] = Math.max(-6, Math.min(6, nextBoosts[k] + d));
      }
      const boostedMe: Combatant = { ...me, boosts: nextBoosts };
      const defMit = (mv.boosts.def && first >= 0.9 && reply.kind === 'attack' && reply.mv.cat === 'phys') ? 0.7
        : (mv.boosts.spd && first >= 0.9 && reply.kind === 'attack' && reply.mv.cat === 'spec') ? 0.7 : 1;
      const isMultiHitReply = reply.kind === 'attack' && !!reply.mv.hits;
      const hasSturdyOrSash = me.mon.hp === me.stats.hp && !isMultiHitReply
        && (me.ability === 'sturdy' || (!!me.mon.item && ITEMS[me.mon.item]?.held === 'focus_sash'));
      const rawRemHp = Math.max(0, me.mon.hp - inc.dmg * defMit);
      const remHp = hasSturdyOrSash && rawRemHp <= 0 ? 1 : rawRemHp;
      const effDieP = hasSturdyOrSash ? 0 : inc.dieP;
      if (remHp > 0 && effDieP < 0.45) {
        const curMu = ctx.myMatchup;
        const newMu = matchupTactical(b, boostedMe, remHp, foe, ctx.foeMoves);
        const wasFaster = b.speedOf(me) > b.speedOf(foe);
        const nowFaster = b.speedOf(boostedMe) > b.speedOf(foe);
        const flippedSpeed = !wasFaster && nowFaster && b.field.trickRoom === 0;
        const foeHasPrio = ctx.foeMoves.some((m) => m.cat !== 'status' && b.priorityOf(foe, m) > 0);
        // 積み後に次ターン上から（または先制技で）相手を確 1 撃破できるか判定
        let canSweepNext = false;
        let curCanOhko = false;
        for (const s of me.mon.moves) {
          const am = MOVES[s.id];
          if (!am || s.pp <= 0 || am.cat === 'status') continue;
          const dNow = damageRange(b, me, foe, am);
          if (koChance(dNow, foe, am) >= 0.85) curCanOhko = true;
          const dNext = damageRange(b, boostedMe, foe, am);
          if (koChance(dNext, foe, am) >= 0.85 && firstProb(b, boostedMe, b.priorityOf(boostedMe, am), foe, 0) >= 0.9) {
            canSweepNext = true;
          }
        }
        const totalUpStages = entries.reduce((a, [, d]) => a + Math.max(0, d ?? 0), 0);
        // 上がる 能力が この 対面で 役に立つ 割合（物理しか 使わない 相手に とくぼうを 積む などを 下げる）
        const bw = boostWeights(me, ctx.foePhysThreat + ctx.foeSpecThreat > 0
          ? ctx.foePhysThreat / (ctx.foePhysThreat + ctx.foeSpecThreat) : physShareOf(ctx.foeMoves));
        const relUp = entries.reduce((a, [k, d]) => a + Math.max(0, d ?? 0) * Math.min(1, (bw as Record<string, number>)[k] ?? 0.5), 0);
        const relevance = totalUpStages > 0 ? relUp / totalUpStages : 1;
        const safeAfter = remHp > me.stats.hp * 0.28 || hasDisguiseIntact || (flippedSpeed && !foeHasPrio);
        const lowHpPenalty = remHp <= me.stats.hp * 0.12 && !(flippedSpeed && !foeHasPrio) ? 0.75 : 0;
        let setupVal = (newMu - curMu) * 0.8 + (flippedSpeed ? 0.36 : 0)
          + (reply.kind === 'switch' ? 0.55 : 0)
          + (ctx.foeAlive >= 2 ? 0.18 * relevance : 0)
          + (hasDisguiseIntact ? 0.42 : 0)
          + (me.ability === 'star_charge' && !me.v.starCharged ? 0.22 : 0);
        if (canSweepNext && !curCanOhko && safeAfter) {
          // 積むことで確 1 圏内＆全抜き体制に入れるときの強い積み評価（からをやぶる・竜舞・剣舞・蝶舞）
          setupVal += 0.38 + Math.min(0.28, totalUpStages * 0.06) + (ctx.foeAlive >= 2 ? 0.16 : 0);
        }
        if (relevance < 0.6) setupVal -= (0.6 - relevance) * 0.5;
        if (mySide.reflect > 0 || mySide.lightScreen > 0) {
          const foePhysMain = ctx.foePhysThreat >= ctx.foeSpecThreat;
          const matching = foePhysMain ? mySide.reflect > 0 : mySide.lightScreen > 0;
          const both = mySide.reflect > 0 && mySide.lightScreen > 0;
          setupVal += both ? 0.44 : matching ? 0.36 : 0.14;
        }
        if (ctx.foeMoves.some((m) => m.special === 'haze' || m.special === 'roar')) setupVal *= 0.25;
        const effHpCost = hasSturdyOrSash && rawRemHp <= 0 && flippedSpeed && !foeHasPrio ? hpCost * 0.55 : hpCost * defMit;
        bestVal = Math.max(bestVal, setupVal * myActsProb - effHpCost - lowHpPenalty);
      }
    }
  }

  return bestVal;
}

/** 自分の交代（toIndex）× 相手の 1 つの応答 reply の 1 ターン勝敗期待値 */
function evalSwitchPair(ctx: SimCtx, ally: { index: number; c: Combatant }, reply: FoeReply): number {
  const { b, side, me, foe, foeMoves } = ctx;
  const c = ally.c;
  const haz = hazardLoss(b, side, c);
  const inc = reply.kind === 'switch' ? { dmg: 0, dieP: 0 } : incomingOutcome(ctx, reply, c);
  const remHp = c.mon.hp - inc.dmg - haz;
  if (remHp <= 0 || inc.dieP > 0.75) return -1.85;

  const entryCost = ((inc.dmg + haz) / c.stats.hp) + inc.dieP * 0.68;
  const mySide = b.sides[side];

  // 天候書き換えチェック
  const foeWeather = b.field.weather;
  const foeEnjoysWeather = !!foeWeather && weatherBenefit(foe, foeWeather) >= 24;
  const mySetWeather = WEATHER_SETTER_AB[c.ability];
  const foeAbs = abilityPoolOf(foe.mon.species);
  const buffsFoeWeather = !!mySetWeather && foeAbs.includes(WEATHER_SPEED_AB[mySetWeather]);
  const weatherOverwrite = foeEnjoysWeather && !!mySetWeather && mySetWeather !== foeWeather && !buffsFoeWeather;

  let newMu = matchupTactical(b, c, remHp, foe, foeMoves);
  if (weatherOverwrite) newMu = Math.min(1, newMu + 0.5);
  if (buffsFoeWeather) newMu -= 0.6;
  if (b.field.trickRoom >= 2 && speciesOf(c.mon).base[5] <= 75) newMu = Math.min(1, newMu + 0.42);
  if ((b.field.gravity ?? 0) >= 2 && gravityBeneficiary(c, foe)) newMu = Math.min(1, newMu + 0.35);
  if (c.ability === 'wind_keeper' && (mySide.reflect > 0 || mySide.lightScreen > 0)) newMu = Math.min(1, newMu + 0.35);

  // ★ 戦術リレー交代（トリル・重力・壁→積み・天候始動→エース・受けループ物理特殊入れ替え）
  let handoffBonus = 0;
  const safeEntry = inc.dmg + haz < c.stats.hp * 0.42 && inc.dieP < 0.08;
  if (safeEntry) {
    // 1) トリル始動役 → 鈍足高火力エースへ即バトン
    const meHasTr = me.mon.moves.some((s) => MOVES[s.id]?.special === 'trick_room');
    const cHasTr = c.mon.moves.some((s) => MOVES[s.id]?.special === 'trick_room');
    const cSlowSweeper = speciesOf(c.mon).base[5] <= 75 && !cHasTr
      && (speciesOf(c.mon).base[5] < speciesOf(me.mon).base[5]
        || Math.max(c.stats.atk, c.stats.spa) > Math.max(me.stats.atk, me.stats.spa) * 1.12);
    if (b.field.trickRoom >= 3 && meHasTr && cSlowSweeper) {
      handoffBonus = Math.max(handoffBonus, 0.96);
    }
    // 2) 重力始動役 → 低命中高火力/地面エースへ即バトン
    const meIsGravSetter = me.ability === 'gravity_field' || me.mon.moves.some((s) => MOVES[s.id]?.special === 'gravity');
    if ((b.field.gravity ?? 0) >= 3 && meIsGravSetter && c.ability !== 'gravity_field' && gravityBeneficiary(c, foe)) {
      handoffBonus = Math.max(handoffBonus, 0.86);
    }
    // 3) 壁張り役 → 積みエース／かぜよみ へ即バトン
    const meHasScreen = me.mon.moves.some((s) => MOVES[s.id]?.special === 'reflect' || MOVES[s.id]?.special === 'light_screen');
    const cHasScreen = c.mon.moves.some((s) => MOVES[s.id]?.special === 'reflect' || MOVES[s.id]?.special === 'light_screen');
    if (meHasScreen && !cHasScreen && (mySide.reflect > 0 || mySide.lightScreen > 0) && (hasSetupMove(c) || c.ability === 'wind_keeper')) {
      handoffBonus = Math.max(handoffBonus, 0.88);
    }
    // 4) 天候始動役 → 天候エースへ即バトン（始動役のHP温存も兼ねる）
    if (foeWeather && b.field.weatherTurns >= 2 && WEATHER_SETTER_AB[me.ability] === foeWeather
      && WEATHER_SETTER_AB[c.ability] !== foeWeather
      && (WEATHER_SPEED_AB[foeWeather] === c.ability || weatherBenefit(c, foeWeather) >= 24)) {
      handoffBonus = Math.max(handoffBonus, 0.84);
    }
    // 5) 受けサイクル・再生力受け出し（相手攻撃を 24% 未満に抑えられる回復/再生受けへ交代）
    const meTakingHeavy = reply.kind === 'attack' && incomingOutcome(ctx, reply, me).dmg >= me.stats.hp * 0.38;
    const allyWalls = inc.dmg < c.stats.hp * 0.24 && (hasRecoveryMove(c) || c.ability === 'regenerator' || c.ability === 'poison_heal' || c.ability === 'unaware');
    if (allyWalls && (meTakingHeavy || (me.ability === 'regenerator' && me.mon.hp < me.stats.hp * 0.58))) {
      handoffBonus = Math.max(handoffBonus, 0.48);
    }
  }

  // 相手が拘りロック中＆交代先が無効・0.25倍なら大幅加点
  let lockBonus = 0;
  if (foe.v.choiceLock && reply.kind === 'attack' && (inc.dmg === 0 || damageRange(b, foe, c, reply.mv).eff <= 0.25)) {
    lockBonus = 0.52;
  }

  // 自軍が拘りロックで無効・0.25倍に縛られている場合は即座に逃げられるよう補正
  let selfLockEscape = 0;
  if (me.v.choiceLock && MOVES[me.v.choiceLock]) {
    const lmv = MOVES[me.v.choiceLock];
    const ld = ctx.myAtt.get(lmv.id) ?? damageRange(b, me, foe, lmv);
    const imm = immunityRisk(b, me, ctx.foeRaw, lmv, b.moveType(me, lmv));
    if (ld.avg <= 0 || ld.eff <= 0.25 || imm >= 0.75) selfLockEscape = 0.75;
    // 能力が 下がる 技に 縛られ、すでに 下がっている（しゃくねつほう ロック）
    const dk = lmv.cat === 'phys' ? 'atk' : 'spa';
    if (me.ability !== 'contrary' && lmv.boostSelf && (lmv.boosts?.[dk] ?? 0) < 0 && me.boosts[dk] <= -2 && koChance(ld, foe, lmv) < 0.5) {
      selfLockEscape = Math.max(selfLockEscape, 0.3 + 0.1 * Math.min(4, -me.boosts[dk]));
    }
  }
  // 主力の 攻撃能力が 大きく 下がっているなら、交代で 元に もどす 価値
  const mainKey = ctx.phys ? 'atk' : 'spa';
  if (!selfLockEscape && me.boosts[mainKey] <= -2 && ctx.myMatchup < 0.35) {
    selfLockEscape = 0.12 * Math.min(4, -me.boosts[mainKey]);
  }

  // 交代元（me）のバフ破棄コスト・再生力回復ボーナス
  const lostBoosts = Object.values(me.boosts).reduce((a, x) => a + Math.max(0, x), 0);
  const regenBonus = me.ability === 'regenerator' && me.mon.hp < me.stats.hp * 0.65
    ? Math.min(me.stats.hp - me.mon.hp, Math.floor(me.stats.hp / 3)) / me.stats.hp * 0.65
    : 0;

  const muGain = newMu - ctx.myMatchup;
  // 交代先が明確に不利を覆せないなら無意味な交代を抑止（ただし戦術リレー・拘り解除・天候奪取・拘りロック狩りは許可）
  if (!weatherOverwrite && !lockBonus && !selfLockEscape && handoffBonus <= 0 && (ctx.myMatchup > -0.25 || muGain < 0.45 || newMu < 0.05)) {
    return -0.95 - entryCost;
  }
  // 出てきた直後のピンポン交代を強く抑止（本当に大不利な初手出し負け時や天候始動即引き時のみ許可）
  const freshPenalty = me.v.turnsOut === 0 && ctx.myMatchup > -0.55 && !selfLockEscape && !lockBonus && handoffBonus < 0.55 ? 0.42 : 0;

  return muGain * 0.44 + (weatherOverwrite ? 0.45 : 0) + handoffBonus + lockBonus + selfLockEscape + regenBonus
    - entryCost - lostBoosts * 0.28 - 0.24 - freshPenalty;
}

/** ペイオフベクトル（相手の応答分布 B に対する各値）から Soft-Minimax スコアを算出 */
function softMinimax(pairs: { val: number; prob: number }[]): number {
  let expected = 0;
  let worst = Infinity;
  for (const p of pairs) {
    expected += p.val * p.prob;
    if (p.prob >= 0.15 && p.val < worst) worst = p.val;
  }
  if (!Number.isFinite(worst)) worst = expected;
  return expected * 0.8 + worst * 0.2;
}

// ------------------------------------------------------------ 実エンジン 1 ターン厳密先読み（100% フェア・ロールアウト）

let inRollout = false;
const ROLLOUT_UNSEEN_CACHE = new Map<string, Monster>();

function makeFairRolloutMon(
  speciesId: string,
  level: number,
  ability: string,
  moveIds: readonly string[],
  hp?: number,
  item: string | null = null,
  status: MajorStatus | null = null,
  uid?: string,
): Monster {
  let base = ROLLOUT_UNSEEN_CACHE.get(`${speciesId}:${level}`);
  if (!base) {
    base = createMonster(speciesId, level);
    const sp = SPECIES[speciesId];
    if (sp) {
      const [hpB, atkB, defB, spaB, spdB, speB] = sp.base;
      const isPhys = atkB >= spaB;
      const isFast = speB >= 86;
      const isWall = (hpB + Math.max(defB, spdB) >= 195) && Math.max(atkB, spaB) <= 95;
      if (isWall) {
        if (defB >= spdB) { base.nature = 'わんぱく'; base.evs = { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 }; }
        else { base.nature = 'しんちょう'; base.evs = { hp: 252, atk: 0, def: 4, spa: 0, spd: 252, spe: 0 }; }
      } else if (isFast) {
        if (isPhys) { base.nature = 'ようき'; base.evs = { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 }; }
        else { base.nature = 'おくびょう'; base.evs = { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 }; }
      } else if (isPhys) {
        base.nature = 'いじっぱり'; base.evs = { hp: 252, atk: 252, def: 0, spa: 0, spd: 4, spe: 0 };
      } else {
        base.nature = 'ひかえめ'; base.evs = { hp: 252, atk: 0, def: 4, spa: 252, spd: 0, spe: 0 };
      }
    }
    ROLLOUT_UNSEEN_CACHE.set(`${speciesId}:${level}`, base);
  }
  const moves = moveIds.slice(0, 4).map((id) => ({ id, pp: MOVES[id]?.pp ?? 10, ppUp: 0 }));
  return {
    ...base,
    uid: uid ?? `fair_${speciesId}`,
    ability,
    item,
    status,
    hp: hp ?? estimateFairStats(speciesId, level).hp,
    evs: { ...base.evs },
    moves: moves.length ? moves : base.moves.map((m) => ({ ...m })),
  };
}

function statusScoreOn(c: Combatant): number {
  const st = c.mon.status;
  let v = 0;
  if (st === 'slp') v += 0.45;
  else if (st === 'frz') v += 0.52;
  else if (st === 'brn') v += c.stats.atk >= c.stats.spa && c.ability !== 'guts' ? 0.36 : 0.1;
  else if (st === 'par') v += 0.28;
  else if (st === 'tox') v += c.ability === 'poison_heal' ? -0.35 : 0.32;
  else if (st === 'psn') v += c.ability === 'poison_heal' ? -0.35 : 0.16;
  if (c.v.leechSeed) v += 0.22;
  if (c.v.encore) v += 0.25;
  return v;
}

/** 1 ターン厳密シミュレーション後の盤面を評価する（自軍視点・高いほど有利） */
function evalRolloutBoard(sim: Battle, side: Side, myMaxHps: number[]): number {
  if (sim.ended) {
    const won = (side === 0 && sim.result === 'win') || (side === 1 && sim.result === 'lose');
    return won ? 6.0 : -6.0;
  }
  const os = otherSide(side);
  const mySide = sim.sides[side];
  const foeSide = sim.sides[os];

  // 1) 残数＋残 HP 割合（瀕死・低 HP 撃破・回復・反動・再生力・設置罠ダメージをすべて厳密反映）
  let myAlive = 0;
  let myHpSum = 0;
  let myStatusPen = 0;
  for (let i = 0; i < mySide.party.length; i++) {
    const m = mySide.party[i];
    if (isFainted(m)) continue;
    myAlive++;
    const maxH = myMaxHps[i] || 1;
    myHpSum += Math.min(1, m.hp / maxH);
    if (m.status === 'slp') myStatusPen += 0.22;
    else if (m.status === 'brn' || m.status === 'par' || m.status === 'tox') myStatusPen += 0.14;
  }

  let foeAlive = 0;
  let foeHpSum = 0;
  let foeStatusVal = 0;
  for (const m of foeSide.party) {
    if (isFainted(m)) continue;
    foeAlive++;
    const maxH = foeSide.active && foeSide.active.mon.uid === m.uid
      ? foeSide.active.stats.hp
      : estimateFairStats(m.species, m.level).hp;
    foeHpSum += Math.min(1, m.hp / Math.max(1, maxH));
    if (m.status === 'slp') foeStatusVal += 0.22;
    else if (m.status === 'brn' || m.status === 'par' || m.status === 'tox') foeStatusVal += 0.14;
  }

  let score = (myAlive - foeAlive) * 1.15 + (myHpSum - foeHpSum) + (foeStatusVal - myStatusPen) * 0.5;

  // 2) ターン終了時点の対面有利度・能力ランク・状態異常・みがわり
  const myAct = mySide.active;
  const foeAct = foeSide.active;
  if (myAct && foeAct && !isFainted(myAct.mon) && !isFainted(foeAct.mon)) {
    const fMoves = foeAct.mon.moves.map((s) => MOVES[s.id]).filter((m): m is MoveData => !!m);
    const postMu = matchupTactical(sim, myAct, myAct.mon.hp, foeAct, fMoves, foeAct.mon.hp);
    score += postMu * 0.56;

    // 能力ランク（てんねん相手は無効）
    // 能力ランク: 上がった 能力が この 対面で 役立つ ぶんだけ 数える（物理相手の とくぼう上昇は ほぼ 0）
    const boostSum = (c: Combatant, opp: Combatant) => {
      const w = boostWeights(c, physShareOf(opp.mon.moves.map((s) => MOVES[s.id])));
      return Math.max(-3, Math.min(6,
        c.boosts.atk * w.atk + c.boosts.def * w.def + c.boosts.spa * w.spa + c.boosts.spd * w.spd + c.boosts.spe * w.spe));
    };
    if (foeAct.ability !== 'unaware') score += boostSum(myAct, foeAct) * 0.13;
    if (myAct.ability !== 'unaware') score -= boostSum(foeAct, myAct) * 0.13;

    // 場の状態異常・みがわり・アンコール
    score += (statusScoreOn(foeAct) - statusScoreOn(myAct)) * 0.65;
    if ((myAct.v.subHp ?? 0) > 0) score += 0.28;
    if ((foeAct.v.subHp ?? 0) > 0) score -= 0.28;
  }

  // 3) 設置罠・壁・トリル・重力・天候の持続価値
  const hazardVal = (h: SideState['hazards'], aliveCnt: number) =>
    aliveCnt <= 1 ? 0 : ((h.rocks ? 0.18 : 0) + (h.web ? 0.2 : 0) + h.spikes * 0.08 + h.tspikes * 0.1) * (aliveCnt - 1);
  score += hazardVal(foeSide.hazards, foeAlive) - hazardVal(mySide.hazards, myAlive);

  if (myAlive >= 2) {
    const myScreenSyn = mySide.party.some(
      (m) => !isFainted(m) && (m.ability === 'wind_keeper' || m.moves.some((s) => {
        const mv = MOVES[s.id];
        return !!mv && mv.cat === 'status' && !!(mv.boostSelf || mv.target === 'self') && !!mv.boosts;
      })),
    );
    const scVal = myScreenSyn ? 0.82 : 0.55;
    if (mySide.reflect > 0) score += scVal;
    if (mySide.lightScreen > 0) score += scVal;
  }
  if (foeAlive >= 2) {
    if (foeSide.reflect > 0) score -= 0.55;
    if (foeSide.lightScreen > 0) score -= 0.55;
  }

  if (sim.field.trickRoom > 0) {
    const mySlow = mySide.party.filter((m) => !isFainted(m) && (SPECIES[m.species]?.base[5] ?? 80) <= 65).length;
    const foeSlow = foeSide.party.filter((m) => !isFainted(m) && (SPECIES[m.species]?.base[5] ?? 80) <= 65).length;
    score += (mySlow - foeSlow) * 0.55;
    // トリル展開中に鈍足アタッカーが場に出ている状態を高評価（始動役からの素引き・捨て台詞展開を正しく優先）
    const isSlowAce = (c: Combatant) =>
      !isFainted(c.mon)
      && (SPECIES[c.mon.species]?.base[5] ?? 80) <= 65
      && Math.max(c.stats.atk, c.stats.spa) >= 130
      && !c.mon.moves.some((s) => MOVES[s.id]?.special === 'trick_room');
    if (myAct && isSlowAce(myAct)) score += sim.field.trickRoom >= 2 ? 0.78 : 0.45;
    if (foeAct && isSlowAce(foeAct)) score -= sim.field.trickRoom >= 2 ? 0.78 : 0.45;
  }
  if ((sim.field.gravity ?? 0) > 0 && myAct && foeAct && gravityBeneficiary(myAct, foeAct)) {
    score += 0.24;
  }
  if (sim.field.weather) {
    let myW = 0;
    let foeW = 0;
    if (myAct) myW += weatherBenefit(myAct, sim.field.weather);
    if (foeAct) foeW += weatherBenefit(foeAct, sim.field.weather);
    score += Math.max(-0.35, Math.min(0.35, (myW - foeW) / 90));
  }

  return score;
}

/** 1 手先ヒューリスティックの上位候補を、100% フェアな実エンジン 1 ターン厳密ロールアウトで精査する */
function refineWithFairRollout(
  ctx: SimCtx,
  options: { action: Action; score: number }[],
): { action: Action; score: number }[] {
  const { b, side, me, foe, foeRaw, foeMoves, bench, oppProfile } = ctx;
  if (inRollout || b.isWild || b.isDouble || options.length <= 1) return options;

  const sorted = [...options].sort((a, b2) => b2.score - a.score);
  // 1 手先で大差が付いている自明局面はロールアウトを省略して高速化
  if (sorted[0].score - sorted[1].score >= 0.95 && sorted[0].action.kind === 'move') return options;

  // 精査候補を最大 4 手まで選定（上位 3 手＋最善の交代/変化技が近接なら含める）
  const shortlist: { action: Action; score: number }[] = sorted.slice(0, Math.min(3, sorted.length));
  const best1 = sorted[0].score;
  if (!shortlist.some((x) => x.action.kind === 'switch') && shortlist.length < 4) {
    const bestSw = sorted.find((x) => x.action.kind === 'switch');
    if (bestSw && best1 - bestSw.score <= 0.9) shortlist.push(bestSw);
  }
  if (
    !shortlist.some((x) => x.action.kind === 'move' && MOVES[me.mon.moves[x.action.slot]?.id]?.cat === 'status')
    && shortlist.length < 4
  ) {
    const bestSt = sorted.find(
      (x) => x.action.kind === 'move' && MOVES[me.mon.moves[x.action.slot]?.id]?.cat === 'status',
    );
    if (bestSt && best1 - bestSt.score <= 0.85) shortlist.push(bestSt);
  }

  // 100% フェアな仮想相手パーティーを構築（公開情報・既出技・未見種族のみ）
  const replyMoveIds: string[] = [];
  for (const r of ctx.replies) {
    if ((r.kind === 'attack' || r.kind === 'status') && !replyMoveIds.includes(r.mv.id)) {
      replyMoveIds.push(r.mv.id);
    }
  }
  const activeFoeMoveIds = [...replyMoveIds];
  for (const id of b.knownMoves(foeRaw.mon)) {
    if (activeFoeMoveIds.length >= 4) break;
    if (!activeFoeMoveIds.includes(id)) activeFoeMoveIds.push(id);
  }
  for (const mv of foeMoves) {
    if (activeFoeMoveIds.length >= 4) break;
    if (!activeFoeMoveIds.includes(mv.id)) activeFoeMoveIds.push(mv.id);
  }

  const fairFoeParty: Monster[] = [
    makeFairRolloutMon(
      foe.mon.species,
      foe.mon.level,
      foe.ability,
      activeFoeMoveIds,
      foe.mon.hp,
      foe.mon.item ?? null,
      foe.mon.status ?? null,
      foe.mon.uid,
    ),
  ];

  const benchSpeciesToIdx = new Map<string, number>();
  for (const bc of bench) {
    const bMoves = inferFoeMoves(b, side, bc).slice(0, 4).map((m) => m.id);
    benchSpeciesToIdx.set(bc.mon.species, fairFoeParty.length);
    fairFoeParty.push(
      makeFairRolloutMon(
        bc.mon.species,
        bc.mon.level,
        bc.ability,
        bMoves,
        bc.mon.hp,
        bc.mon.item ?? null,
        bc.mon.status ?? null,
        bc.mon.uid,
      ),
    );
  }
  // 未登場の生存相手枠をプレビュー種族で補充（未選出は覗かない）
  const remainingUnseen = Math.max(0, ctx.foeAlive - fairFoeParty.length);
  for (let u = 0; u < remainingUnseen; u++) {
    const spId = oppProfile.unseenPreviewSpecies[u];
    if (!spId || !SPECIES[spId]) break;
    const uAb = SPECIES_META_PRIOR.get(spId)?.topAbility ?? abilityPoolOf(spId)[0] ?? '';
    const uMoves = (SPECIES_META_PRIOR.get(spId)?.topMoves ?? competitivePoolFor(SPECIES[spId]).map((m) => m.id)).slice(0, 4);
    benchSpeciesToIdx.set(spId, fairFoeParty.length);
    fairFoeParty.push(makeFairRolloutMon(spId, foe.mon.level, uAb, uMoves, undefined, null, null, `fair_unseen_${u}_${spId}`));
  }

  // ctx.replies 全応答（攻撃・変化・交代・行動不能）を仮想相手パーティー上の具体的 Action に写像
  const simReplies: { foeAct: Action | null; prob: number }[] = [];
  for (const r of ctx.replies) {
    if (r.kind === 'pass') {
      simReplies.push({ foeAct: null, prob: r.prob });
    } else if (r.kind === 'attack' || r.kind === 'status') {
      const slot = activeFoeMoveIds.indexOf(r.mv.id);
      if (slot >= 0) simReplies.push({ foeAct: { kind: 'move', slot }, prob: r.prob });
    } else if (r.kind === 'switch') {
      const to = benchSpeciesToIdx.get(r.target.species);
      if (to !== undefined && to > 0) simReplies.push({ foeAct: { kind: 'switch', to }, prob: r.prob });
    }
  }
  if (!simReplies.length) return options;

  // 自軍各個体の最大 HP を 1 度だけ前計算
  const myParty = b.sides[side].party;
  const myMaxHps = myParty.map((_m, idx) =>
    me.index === idx ? me.stats.hp : b.previewCombatant(side, idx).stats.hp,
  );

  const runSim = (myAct: Action | null, foeAct: Action | null): number => {
    const sim = b.cloneFairForRollout(side, fairFoeParty, 0, foe.stats, foe.ability);
    const a0 = side === 0 ? myAct : foeAct;
    const a1 = side === 0 ? foeAct : myAct;
    sim.stepSimPair(a0, a1);
    let guard = 0;
    while ((sim.phase === 'pivot' || sim.phase === 'switch') && !sim.ended && guard++ < 4) {
      const idx = chooseReplacementTactical(sim, 0, sim.phase === 'pivot');
      if (idx < 0) break;
      sim.submitSwitch(idx);
    }
    return evalRolloutBoard(sim, side, myMaxHps);
  };

  inRollout = true;
  try {
    // 命中不安技が候補にあるときだけ passScores（外し時の盤面スコア）を遅延計算
    let passScores: number[] | null = null;
    const getPassScores = (): number[] => {
      if (!passScores) passScores = simReplies.map((sr) => runSim(null, sr.foeAct));
      return passScores;
    };

    const refined: { action: Action; score: number }[] = [];
    for (const opt of shortlist) {
      let acc = 1;
      if (opt.action.kind === 'move') {
        const mv = MOVES[me.mon.moves[opt.action.slot]?.id];
        if (mv && b.targetsFoe(mv)) acc = b.accuracyOf(me, foe, mv);
      }
      const ps = acc < 0.999 ? getPassScores() : null;
      const pairs = simReplies.map((sr, ri) => {
        const hitVal = runSim(opt.action, sr.foeAct);
        const val = ps ? acc * hitVal + (1 - acc) * ps[ri] : hitVal;
        return { prob: sr.prob, val };
      });
      const rolloutVal = softMinimax(pairs);
      // 厳密ロールアウト（72%）＋ 1 手先統計事前知識（28%: 未公開スカーフ・襷・チョッキ・鉢巻率の滑らかな反映）
      refined.push({ action: opt.action, score: rolloutVal * 0.72 + opt.score * 0.28 });
    }
    return refined;
  } finally {
    inRollout = false;
  }
}

// ------------------------------------------------------------ 公開エントリ（AI レベル 4）

/** AI レベル 4 の行動選択（同時手番 Soft-Minimax ＋ 100% フェア実エンジン 1 ターン厳密先読み） */
export function chooseActionTactical(b: Battle, side: Side, opts: ChooseOpts = {}): Action {
  const me = b.sides[side].active!;
  const slots = me.mon.moves.map((_, i) => i).filter((i) => b.canUseMove(me, i));
  if (!slots.length) return { kind: 'move', slot: -1 };

  const mem = memoryOf(b, side);
  observeFoeSwitch(b, side, mem);

  const ctx = buildSimCtx(b, side);
  applySwitchMemory(ctx, mem);
  const options: { action: Action; score: number }[] = [];
  // ロールアウト（1 ターン先）では 見えない 長期の 損得。ロールアウト前後の 両方に 効かせる
  const longAdj = new Map<Action, number>();

  // 同じ 対面で 回復・積みを 続けても HP が 動かない（削り負け・こう着）なら 変化技を 下げる
  const stall = stallTurns(b, side, mem);
  const stallPen = stall >= 2 ? Math.min(0.95, 0.5 + 0.15 * (stall - 2)) : 0;

  // 1) すべての使用可能技をペイオフ行列で評価
  for (const i of slots) {
    const mv = MOVES[me.mon.moves[i].id];
    if (!mv) continue;
    const pairs = ctx.replies.map((r) => ({
      prob: r.prob,
      val: mv.cat === 'status' ? evalStatusPair(ctx, mv, r) : evalAttackPair(ctx, mv, r),
    }));
    const action: Action = { kind: 'move', slot: i };
    const adj = -(mv.cat === 'status' ? stallPen : weaknessPolicyCost(ctx, mv));
    if (adj) longAdj.set(action, adj);
    options.push({ action, score: softMinimax(pairs) + adj });
  }

  // 2) すべての生存控えへの交代をペイオフ行列で評価
  if (!b.isWild && ctx.allies.length > 0) {
    for (const ally of ctx.allies) {
      const pairs = ctx.replies.map((r) => ({
        prob: r.prob,
        val: evalSwitchPair(ctx, ally, r),
      }));
      options.push({ action: { kind: 'switch', to: ally.index }, score: softMinimax(pairs) });
    }
    if (opts.bag?.length) {
      const threat = {
        best: ctx.foeBestAtk?.mv ?? null,
        avg: ctx.foeBestAtk ? ctx.foeBestAtk.dmg.avg * ctx.foeBestAtk.dmg.acc : 0,
        max: ctx.foeBestAtk?.dmg.max ?? 0,
        koP: ctx.foeBestAtk ? koChance(ctx.foeBestAtk.dmg, me, ctx.foeBestAtk.mv) : 0,
        prio: ctx.foeBestAtk ? b.priorityOf(ctx.foe, ctx.foeBestAtk.mv) : 0,
        actP: ctx.foeActP,
      };
      const it = itemOption({
        b, side, lv: 4, me, foe: ctx.foe, foeRaw: ctx.foeRaw, foeMoves: ctx.foeMoves,
        threat, att: ctx.myAtt, bestAvg: 0, bestKoP: 0,
        myAlive: ctx.myAlive, foeAlive: ctx.foeAlive, hitsToDie: 2, phys: ctx.phys,
      }, opts.bag);
      if (it) options.push({ action: it.action, score: it.score / 80 });
    }
  }

  // 3) 接戦・重要局面の上位候補を実エンジン厳密ロールアウトで最終精査
  const refined = refineWithFairRollout(ctx, options);
  // ロールアウト値（72%）には 長期の 損得が 入って いないので、その ぶんを 足し戻す
  const finalOptions = refined === options
    ? options
    : refined.map((o) => ({ action: o.action, score: o.score + (longAdj.get(o.action) ?? 0) * 0.72 }));

  const best = Math.max(...finalOptions.map((o) => o.score));
  const top = finalOptions.filter((o) => o.score >= best - 1e-6);
  const chosen = top[Math.floor(b.random() * top.length)].action;
  rememberTurn(b, side, mem, chosen);
  return chosen;
}

/** この 対面で 相手が 前に 交代した 先が わかって いれば、その 交代を 相手の 応答に 強く 入れる */
function applySwitchMemory(ctx: SimCtx, mem: AiMemory): void {
  if (ctx.foeAlive < 2 || ctx.foe.v.choiceLock) return;
  const seen = mem.foeSwitches.get(`${ctx.me.mon.species}|${ctx.foeRaw.mon.species}`);
  if (!seen) return;
  let best: { c: Combatant; n: number } | null = null;
  for (const [species, n] of seen) {
    const c = ctx.bench.find((x) => x.mon.species === species && !isFainted(x.mon));
    if (c && (!best || n > best.n)) best = { c, n };
  }
  if (!best) return;
  const p = Math.min(0.65, 0.3 + 0.15 * best.n);
  const target = { species: best.c.mon.species, combatant: best.c, types: best.c.types };
  const others = ctx.replies.filter((r) => !(r.kind === 'switch' && r.target.species === target.species));
  const existing = ctx.replies.find((r) => r.kind === 'switch' && r.target.species === target.species);
  const swP = Math.max(p, existing?.prob ?? 0);
  const rest = others.reduce((a, r) => a + r.prob, 0);
  const scale = rest > 0 ? (1 - swP) / rest : 0;
  for (const r of others) r.prob *= scale;
  ctx.replies = [...others, { kind: 'switch', target, prob: rest > 0 ? swP : 1 }];
}

function rememberTurn(b: Battle, side: Side, mem: AiMemory, action: Action): void {
  const me = b.sides[side].active;
  const foe = b.sides[otherSide(side)].active;
  if (!me || !foe) return;
  const mv = action.kind === 'move' ? MOVES[me.mon.moves[action.slot]?.id] : undefined;
  const kind: AiTurnMemo['kind'] = action.kind === 'switch' ? 'switch' : !mv ? 'other' : mv.cat === 'status' ? 'status' : 'attack';
  const memo: AiTurnMemo = {
    turn: b.turnsElapsed,
    myUid: me.mon.uid,
    mySpecies: me.mon.species,
    foeUid: foe.mon.uid,
    foeSpecies: foe.mon.species,
    myHp: me.mon.hp,
    foeHp: foe.mon.hp,
    kind,
    forcedOut: mv?.special === 'roar',
  };
  const last = mem.history[mem.history.length - 1];
  if (last && last.turn === memo.turn) mem.history[mem.history.length - 1] = memo;
  else mem.history.push(memo);
  if (mem.history.length > 24) mem.history.splice(0, mem.history.length - 24);
}

/** AI レベル 4 の死に出し・とんぼ返り交代先選択 */
export function chooseReplacementTactical(b: Battle, side: Side, pivot = false): number {
  const party = b.sides[side].party;
  const cur = b.sides[side].active?.index ?? -1;
  const cands = party.map((_, i) => i).filter((i) => !isFainted(party[i]) && !(pivot && i === cur));
  if (!cands.length) return -1;
  if (cands.length === 1) return cands[0];

  const foeRaw = b.sides[otherSide(side)].active;
  if (!foeRaw || isFainted(foeRaw.mon)) return cands[0];

  const foe = inferFoeView(b, side, foeRaw);
  const foeMoves = inferFoeMoves(b, side, foeRaw);
  const foeAbs = abilityPoolOf(foe.mon.species);
  const bench = seenBench(b, side).map((c) => inferFoeView(b, side, c));
  const mySide = b.sides[side];
  const curWeather = b.field.weather;
  const foeEnjoysWeather = !!curWeather && weatherBenefit(foe, curWeather) >= 24;

  let best = cands[0];
  let bestS = -Infinity;

  for (const i of cands) {
    const c = b.previewCombatant(side, i);
    const remHp = c.mon.hp - hazardLoss(b, side, c);
    if (remHp <= 0) {
      if (-99 > bestS) { bestS = -99; best = i; }
      continue;
    }

    let s = matchupTactical(b, c, remHp, foe, foeMoves);

    // 1) 上から（または先制技で）確 1 リベンジキルできるなら大幅加点
    let canRevengeKo = false;
    for (const sl of c.mon.moves) {
      const mv = MOVES[sl.id];
      if (!mv || sl.pp <= 0 || mv.cat === 'status') continue;
      const d = damageRange(b, c, foe, mv);
      if (koChance(d, foe, mv) >= 0.85 && firstProb(b, c, b.priorityOf(c, mv), foe, 0) >= 0.9) {
        canRevengeKo = true;
        break;
      }
    }
    if (canRevengeKo) s += 0.68;

    // 2) トリル残りターンを最大限活かせる鈍足エースを最優先投入
    if (b.field.trickRoom >= 2) {
      const spe = speciesOf(c.mon).base[5];
      if (spe <= 55) s += 0.92;
      else if (spe <= 70) s += 0.5;
    }

    // 3) 重力展開中は低命中高火力／地面エースを優先投入
    if ((b.field.gravity ?? 0) >= 2 && gravityBeneficiary(c, foe)) {
      s += 0.65;
    }

    // 4) 自軍天候のエースを即投入
    if (curWeather && b.field.weatherTurns >= 2 && WEATHER_SPEED_AB[curWeather] === c.ability) {
      s += 0.78;
    }

    // 5) 天候始動役: 敵天候を消すなら加点、逆に目の前の相手（すいすい等）を強化してしまうなら大減点
    const myWeather = WEATHER_SETTER_AB[c.ability];
    if (myWeather) {
      if (foeAbs.includes(WEATHER_SPEED_AB[myWeather])) s -= 0.75;
      else if (foeEnjoysWeather && myWeather !== curWeather) s += 0.7;
    }

    // 6) 壁展開中は かぜよみ（壁永続）または積みエースを即投入
    if (mySide.reflect > 0 || mySide.lightScreen > 0) {
      if (c.ability === 'wind_keeper') s += 0.78;
      else if (hasSetupMove(c)) {
        s += 0.56;
      }
    }

    // 7) 既出の控えにも強い駒を評価
    if (bench.length) {
      s += (0.28 * bench.reduce((a, f) => a + matchupTactical(b, c, remHp, f, inferFoeMoves(b, side, f)), 0)) / bench.length;
    }

    if (s > bestS) { bestS = s; best = i; }
  }
  return best;
}

const PREVIEW_PAIR_CACHE = new Map<string, number>();

/**
 * 6→3 見せ合い選出用: CPU の実個体（side 0・実努力値/持ち物/特性/技）× 相手の公開種族（side 1・100% フェアな仮想標準個体）の
 * 6×6 対面有利度行列（各要素 -1〜+1）を実ダメージ・素早さ・先制技・耐久受け・再生力・襷/化けの皮込みで算出する。
 */
export function evaluatePreviewMatrix(b: Battle): number[][] {
  const myLen = b.sides[0].party.length;
  const foeLen = b.sides[1].party.length;
  const useCache = !b.field.weather && !b.field.trickRoom && b.turnsElapsed === 0;

  type FoeEntry = { raw: Combatant; c: Combatant; moves: MoveData[]; priors: FoeItemPriors; hasSetup: boolean; key: string };
  const foes: (FoeEntry | null)[] = Array.from({ length: foeLen }, () => null);
  const getFoe = (j: number): FoeEntry => {
    let f = foes[j];
    if (f) return f;
    const raw = b.previewCombatant(1, j);
    const c = inferFoeView(b, 0, raw);
    const priors = inferFoeItemPriors(b, raw);
    const moves = inferFoeMoves(b, 0, raw);
    const hasSetup = moves.some((m) => m.cat === 'status' && !!(m.boostSelf || m.target === 'self') && !!m.boosts);
    f = { raw, c, moves, priors, hasSetup, key: `${raw.mon.species}:${raw.mon.level}` };
    foes[j] = f;
    return f;
  };

  const out: number[][] = [];
  for (let i = 0; i < myLen; i++) {
    const mon = b.sides[0].party[i];
    const mineKey = useCache
      ? `${mon.species}|${mon.level}|${mon.ability}|${mon.item ?? ''}|${mon.nature}|${mon.evs.hp},${mon.evs.atk},${mon.evs.def},${mon.evs.spa},${mon.evs.spd},${mon.evs.spe}|${mon.moves.map((s) => s.id).join(',')}`
      : '';

    let mine: Combatant | null = null;
    let myMoves: MoveData[] | null = null;
    let myHasRec = false;
    let myHasDot = false;
    let myHasSetup = false;
    let mySashOrDisguise = false;
    let myRegen = false;
    let myContactPunish = false;
    let myPassiveHeal = 0;
    const ensureMine = () => {
      if (mine) return mine;
      mine = b.previewCombatant(0, i);
      myMoves = mine.mon.moves.map((s) => MOVES[s.id]).filter((m): m is MoveData => !!m);
      myHasRec = hasRecoveryMove(mine);
      myHasDot = hasDotTool(mine);
      myHasSetup = hasSetupMove(mine);
      const myItem = mine.mon.item ? ITEMS[mine.mon.item]?.held : undefined;
      mySashOrDisguise = myItem === 'focus_sash' || mine.ability === 'sturdy' || mine.ability === 'disguise';
      myRegen = mine.ability === 'regenerator';
      myContactPunish = mine.ability === 'iron_barbs' || myItem === 'rocky_helmet';
      myPassiveHeal = (mine.ability === 'poison_heal' ? mine.stats.hp * 0.125 : 0)
        + (myItem === 'leftovers' ? mine.stats.hp * 0.0625 : 0);
      return mine;
    };

    const row: number[] = [];
    for (let j = 0; j < foeLen; j++) {
      const fMon = b.sides[1].party[j];
      const pairKey = useCache ? `${mineKey}=>${fMon.species}:${fMon.level}` : '';
      if (useCache) {
        const hit = PREVIEW_PAIR_CACHE.get(pairKey);
        if (hit !== undefined) {
          row.push(hit);
          continue;
        }
      }

      const m = ensureMine();
      const { raw: foeRaw, c: foe, moves: foeMoves, priors: foePriors, hasSetup: foeHasSetup } = getFoe(j);

      let myBest = 0;
      let myBestPrio = 0;
      let myPrioDmg = 0;
      let myHasMulti = false;
      for (const mv of myMoves!) {
        if (mv.cat === 'status') continue;
        const imm = immunityRisk(b, m, foeRaw, mv, b.moveType(m, mv));
        if (imm >= 0.99) continue;
        const d = scaleOutgoingDmg(damageRange(b, m, foe, mv), mv, foePriors);
        const v = d.avg * d.acc * (1 - imm * 0.78);
        if (v > myBest) {
          myBest = v;
          myBestPrio = b.priorityOf(m, mv);
          myHasMulti = !!mv.hits;
        }
        if (b.priorityOf(m, mv) > 0) myPrioDmg = Math.max(myPrioDmg, v);
      }

      let theirBest = 0;
      let theirBestPrio = 0;
      let theirPrioDmg = 0;
      let theirBestIsContact = false;
      for (const mv of foeMoves) {
        if (mv.cat === 'status') continue;
        const d = scaleIncomingDmg(damageRange(b, foe, m, mv), mv, foePriors);
        const v = d.avg * d.acc;
        if (v > theirBest) {
          theirBest = v;
          theirBestPrio = b.priorityOf(foe, mv);
          theirBestIsContact = !!mv.flags?.includes('contact');
        }
        if (b.priorityOf(foe, mv) > 0) theirPrioDmg = Math.max(theirPrioDmg, v);
      }

      let myTurns = myBest > 0 ? Math.ceil(foe.stats.hp / myBest) : 12;
      if (myTurns === 1 && !myHasMulti && foePriors.sashP > 0.1) myTurns += foePriors.sashP * 0.75;
      let theirTurns = theirBest > 0 ? Math.ceil(m.stats.hp / Math.max(1, theirBest - myPassiveHeal)) : 12;
      if (theirTurns === 1 && mySashOrDisguise) theirTurns = 2;

      const first = firstProbTac(b, m, myBestPrio, foe, theirBestPrio, foePriors);
      let delta = theirTurns - myTurns + (first - 0.5) * 1.15;
      if (myPrioDmg >= foe.stats.hp * 0.45 && myBest + myPrioDmg >= foe.stats.hp && theirTurns >= 2) delta += 0.45;
      if (theirPrioDmg >= m.stats.hp * 0.45 && theirBest + theirPrioDmg >= m.stats.hp && myTurns >= 2) delta -= 0.4;

      // 回復受け・定数ダメージ勝ち筋（HB モチヒメ・クラゲノ・シックイ・ヤドツカサ等）
      const wallsFoe = (myHasRec && theirBest < m.stats.hp * 0.44)
        || (m.ability === 'poison_heal' && theirBest < m.stats.hp * 0.36);
      if (wallsFoe && (myHasDot || myBest >= foe.stats.hp * 0.20 || myContactPunish)) {
        delta = Math.max(delta, 1.45);
      }
      // 再生力クッション（チョッキ シマクジラ・ガンガゼ・ゴツメ シックイ等）のサイクル優位
      if (myRegen && theirBest < m.stats.hp * 0.56) {
        delta += 0.52;
      }
      // ゴツメ／てつのトゲの物理受け削り
      if (myContactPunish && theirBestIsContact && theirBest < m.stats.hp * 0.55) {
        delta += 0.32;
      }
      // てんねんの対積みストッパー価値
      if (m.ability === 'unaware' && foeHasSetup && theirBest < m.stats.hp * 0.52) {
        delta += 0.4;
      }
      // 積みエースの起点作り適性（化けの皮・襷・高耐久で積める対面）
      if (myHasSetup && (mySashOrDisguise || theirBest < m.stats.hp * 0.42) && foe.ability !== 'unaware') {
        delta += 0.38;
      }

      const norm = Math.max(-3, Math.min(3, delta)) / 3;
      if (useCache) {
        if (PREVIEW_PAIR_CACHE.size > 60000) PREVIEW_PAIR_CACHE.clear();
        PREVIEW_PAIR_CACHE.set(pairKey, norm);
      }
      row.push(norm);
    }
    out.push(row);
  }
  return out;
}

/** テスト用: 内部の 評価関数を 外から 確かめる（ゲーム本体からは 使わない） */
export const aiTacticalInternals = {
  residualLossOf,
  boostWeights,
  physShareOf,
  weaknessPolicyCostFor(b: Battle, side: Side, moveId: string): number {
    const mv = MOVES[moveId];
    if (!mv) return 0;
    return weaknessPolicyCost(buildSimCtx(b, side), mv);
  },
};
