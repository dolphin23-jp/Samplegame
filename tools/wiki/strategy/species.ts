/**
 * 種族ごとの 分析（ゲームの データから きまりで つくる。シミュレーションは sim.ts）。
 * - 能力の 順位・すばやさの 目安・タイプ相性（特性で かわる ものも）・攻撃の はんい・たたかいかた（役わり）
 * - おすすめの 型の 候補（ruleBuilds）: 性格・努力値・持ち物・技 4 つ・特性。どれが よいかは sim.ts で きめる
 * - よいところ・きをつけるところ（pros/cons）・あいぼう
 */
import { ABILITIES } from '../../../src/data/abilities';
import { EV_SPREADS, type EvSpread, type FacilitySet } from '../../../src/data/facility';
import { MOVES } from '../../../src/data/moves';
import type { MoveData, SpeciesData } from '../../../src/data/schema';
import { ALL_SPECIES_LIST, SPECIES } from '../../../src/data/species';
import { TYPES } from '../../../src/data/types';
import { calcStat } from '../ui/dmg.js';
import { bst, eff } from './data';
import { attackStatKey, learnable, movePower, moveTypeFor, stabOf, utilityOf, type Utility } from './moves';

export const isFinal = (s: SpeciesData) => !(s.evo ?? []).length;
export const FINALS = ALL_SPECIES_LIST.filter(isFinal);
const STAT_IX = { hp: 0, atk: 1, def: 2, spa: 3, spd: 4, spe: 5 } as const;
type K6 = keyof typeof STAT_IX;

// ------------------------------------------------------------ 順位・すばやさ
/** 種族値の 順位（1 が いちばん 上）。all = 全種族、fin = 最終進化の なかで */
export function ranks(s: SpeciesData) {
  const r = (list: SpeciesData[], f: (x: SpeciesData) => number) => 1 + list.filter((x) => f(x) > f(s)).length;
  const keys: K6[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
  return {
    all: [...keys.map((k) => r(ALL_SPECIES_LIST, (x) => x.base[STAT_IX[k]])), r(ALL_SPECIES_LIST, bst)],
    fin: [...keys.map((k) => r(FINALS, (x) => x.base[STAT_IX[k]])), r(FINALS, bst)],
    nAll: ALL_SPECIES_LIST.length, nFin: FINALS.length,
  };
}

const NAT_SPE_UP = { up: 'spe', down: 'atk' } as const;
const NAT_SPE_DOWN = { up: 'atk', down: 'spe' } as const;
/** Lv50 の すばやさ（さいそく＝252・せいかく↑、252、0、さいおそ＝個体値 0・せいかく↓） */
export function speedLine(s: SpeciesData) {
  const b = s.base;
  return {
    max: calcStat(b, 'spe', 50, 252, NAT_SPE_UP), fast: calcStat(b, 'spe', 50, 252, null), zero: calcStat(b, 'spe', 50, 0, null), min: calcStat(b, 'spe', 50, 0, NAT_SPE_DOWN, 0),
  };
}

// ------------------------------------------------------------ 相性
/** 特性で うける 相性が かわる もの（倍率。0 は 無効。note は 補足） */
const DEF_ABILITY: Record<string, { mult: Partial<Record<string, number>>; note?: string }> = {
  levitate: { mult: { ground: 0 } }, sky_sovereign: { mult: { ground: 0 } },
  water_absorb: { mult: { water: 0 }, note: 'うけると HP 1/4 かいふく' }, storm_drain: { mult: { water: 0 }, note: 'うけると とくこう+1' },
  dry_skin: { mult: { water: 0, fire: 1.25 }, note: 'みずで かいふく・ほのおは 1.25ばい' },
  volt_absorb: { mult: { electric: 0 }, note: 'うけると HP 1/4 かいふく' }, lightning_rod: { mult: { electric: 0 }, note: 'うけると とくこう+1' },
  flash_fire: { mult: { fire: 0 }, note: 'うけると じぶんの ほのおが つよく なる' }, sap_sipper: { mult: { grass: 0 }, note: 'うけると こうげき+1' },
  hatsunetsu: { mult: { ice: 0 }, note: 'うけると HP 1/4 かいふく' }, dokumi: { mult: { poison: 0 }, note: 'うけると とくこう+1' },
  thick_fat: { mult: { fire: 0.5, ice: 0.5 } },
  solid_rock: { mult: {}, note: 'ばつぐんの ダメージ 0.75ばい' }, rune_ward: { mult: {}, note: 'ばつぐんの ダメージ 0.75ばい' },
  chisou_no_yoroi: { mult: {}, note: 'ばつぐんの ダメージ 0.85ばい・ぼうぎょ/とくぼう+1' },
  multiscale: { mult: {}, note: 'HP まんたんの とき ダメージ はんぶん' },
  atokata_nashi: { mult: {}, note: 'きりの とき ばつぐんの ダメージ 0.75ばい' },
  soundproof: { mult: {}, note: 'おとの わざを うけない' },
  steam_veil: { mult: { water: 0 }, note: 'うけると とくこう+1・はれで ぼうぎょ+15%' },
  echo_guard: { mult: {}, note: 'おとの わざを うけず とくこう+1' },
  first_guard: { mult: {}, note: 'ばに でた 1ターンめ ダメージ 0.65ばい' },
  deep_root: { mult: {}, note: 'HP はんぶんいかで ばつぐん 0.65ばい' },
};

export function defChart(s: SpeciesData) {
  const base = Object.fromEntries(TYPES.map((t) => [t, eff(t, s.types)]));
  const abil = [...s.abilities, ...(s.hidden ? [s.hidden] : [])].filter((a, i, a2) => a2.indexOf(a) === i && DEF_ABILITY[a]).map((a) => {
    const d = DEF_ABILITY[a];
    const ch = Object.entries(d.mult).map(([t, m]) => ({ t, from: base[t], to: base[t] * (m ?? 1) })).filter((x) => x.from !== x.to);
    return { ab: a, ch, note: d.note ?? null, hidden: a === s.hidden && !s.abilities.includes(a) };
  });
  return { base, abil };
}

// ------------------------------------------------------------ 攻撃
/** 能力値の 目安（Lv50・努力値 252・せいかく↑） */
const statAt = (s: SpeciesData, k: 'atk' | 'spa' | 'def', ability = '') => {
  let v = calcStat(s.base, k, 50, 252, { up: k, down: null });
  if (k === 'atk' && (ability === 'huge_power')) v *= 2;
  if (k === 'atk' && ability === 'hustle') v *= 1.5;
  return v;
};

export interface AtkMove { id: string; type: string; val: number; cat: string; prio: number }
/** おぼえる 攻撃技の つよさ（威力 × 命中 × タイプ一致 × 能力値。Lv50 の だいたい） */
const ATK = new Map<string, AtkMove[]>();
export function attackMoves(s: SpeciesData, ability: string, filter?: (id: string) => boolean, opts: { item?: boolean } = {}): AtkMove[] {
  const key = `${s.id}|${ability}|${opts.item ? 1 : 0}`;
  let all = ATK.get(key);
  if (!all) {
    all = [];
    for (const id of learnable(s).keys()) {
      const m = MOVES[id];
      if (!m || m.doubles) continue;
      const p = movePower(m, ability, opts);
      if (!p) continue;
      const type = moveTypeFor(m, s, ability);
      const st = m.special === 'foul_play' ? 160 : statAt(s, attackStatKey(m), ability);
      all.push({ id, type, val: (p * stabOf(s, type, ability) * st) / 100, cat: m.cat, prio: m.prio ?? 0 });
    }
    all.sort((a, b) => b.val - a.val);
    ATK.set(key, all);
  }
  return filter ? all.filter((m) => filter(m.id)) : all;
}

/** 守る がわの タイプの くみあわせ（最終進化の ぶん。おもさ つき） */
const DEFENDERS: { types: readonly string[]; w: number }[] = (() => {
  const m = new Map<string, { types: readonly string[]; w: number }>();
  for (const s of FINALS) { const k = s.types.join('/'); const o = m.get(k); if (o) o.w++; else m.set(k, { types: s.types, w: 1 }); }
  return [...m.values()];
})();
const DEF_W = DEFENDERS.reduce((a, d) => a + d.w, 0);

const VEC = new Map<string, Float64Array>();
/** 技の 守る がわ ごとの ちから（val × 相性。2 ばいで うちどめ） */
function vecOf(m: AtkMove): Float64Array {
  const k = `${m.type}|${m.val}`;
  let v = VEC.get(k);
  if (!v) {
    v = new Float64Array(DEFENDERS.length);
    DEFENDERS.forEach((d, i) => { v![i] = m.val * Math.min(2, eff(m.type, d.types)) * d.w; });
    VEC.set(k, v);
  }
  return v;
}

/** 技の くみあわせの 攻撃の ちから（守る がわ ぜんぶに たいする いちばん よい 技の 平均） */
export function coverValue(moves: readonly AtkMove[]): number {
  if (!moves.length) return 0;
  const vs = moves.map(vecOf);
  let sum = 0;
  for (let i = 0; i < DEFENDERS.length; i++) { let b = 0; for (const v of vs) if (v[i] > b) b = v[i]; sum += b; }
  return sum / DEF_W;
}

/** k こ えらぶ（よくばりに 1 つずつ。おなじ タイプの 2 つめは えらばない） */
export function pickAttacks(cands: AtkMove[], k: number, keep: AtkMove[] = []): AtkMove[] {
  const set = [...keep];
  const cur = new Float64Array(DEFENDERS.length);
  for (const m of set) { const v = vecOf(m); for (let i = 0; i < cur.length; i++) if (v[i] > cur[i]) cur[i] = v[i]; }
  const pool = cands.filter((c) => !set.some((x) => x.id === c.id)).slice(0, 40);
  while (set.length < k + keep.length && pool.length) {
    let best = -1, bi = -1;
    for (let j = 0; j < pool.length; j++) {
      if (set.some((x) => x.type === pool[j].type)) continue;
      const v = vecOf(pool[j]);
      let g = 0;
      for (let i = 0; i < cur.length; i++) if (v[i] > cur[i]) g += v[i] - cur[i];
      if (g > best) { best = g; bi = j; }
    }
    if (bi < 0) break;
    const m = pool.splice(bi, 1)[0];
    set.push(m);
    const v = vecOf(m);
    for (let i = 0; i < cur.length; i++) if (v[i] > cur[i]) cur[i] = v[i];
  }
  return set;
}

/** おぼえる 技で ばつぐんを とれる タイプ・いまひとつ しか ない タイプ（タイプ 1 つ ずつ） */
export function offense(s: SpeciesData) {
  const ab = bestPowerAbility(s);
  const atks = attackMoves(s, ab).filter((m) => (MOVES[m.id].power ?? 0) >= 50);
  const byType = new Map<string, number>();
  for (const m of atks) byType.set(m.type, Math.max(byType.get(m.type) ?? 0, m.val));
  const types = [...byType.keys()];
  const best = Object.fromEntries(TYPES.map((d) => [d, Math.max(0, ...types.map((t) => eff(t, [d])))]));
  const stab = s.types.map((t) => ({ t, best: atks.find((m) => m.type === t)?.id ?? null }));
  return { types, best, stab, se: TYPES.filter((d) => best[d] >= 2), resisted: TYPES.filter((d) => best[d] < 1) };
}

// ------------------------------------------------------------ 特性
/** いつも はたらく 強い 特性の 目安（攻撃の 補正 いがい） */
const ABILITY_VALUE: Record<string, number> = {
  intimidate: 0.08, levitate: 0.05, multiscale: 0.08, magic_guard: 0.05, regenerator: 0.07, speed_boost: 0.12, moxie: 0.06,
  prankster: 0.05, unaware: 0.06, sturdy: 0.04, drought: 0.05, drizzle: 0.05, sand_stream: 0.03, snow_warning: 0.03,
  electric_surge: 0.04, grassy_surge: 0.04, psychic_surge: 0.04, misty_surge: 0.03, thick_fat: 0.05, water_absorb: 0.04, volt_absorb: 0.04,
  flash_fire: 0.04, sap_sipper: 0.04, storm_drain: 0.04, lightning_rod: 0.04, dry_skin: 0.02, solid_rock: 0.04, rune_ward: 0.04,
  natural_cure: 0.03, poison_heal: 0.05, guts: 0.04, marvel_scale: 0.03, rough_skin: 0.03, iron_barbs: 0.03, stamina: 0.04,
  defiant: 0.03, competitive: 0.03, serene_grace: 0.04, tinted_lens: 0.08, sniper: 0.02, super_luck: 0.02, no_guard: 0.03,
  mold_breaker: 0.03, shed_skin: 0.03, gale_wings: 0.04, fukitsu: 0.04, chisou_no_yoroi: 0.06, ishizue: 0.03, gyouja: 0.03,
  hidokei: 0.04, takuwae_kobu: 0.04, kageutsushi: 0.03, mure_no_kizuna: 0.02, sumikae: 0.02, hinatakabe: 0.02, atooi: 0.04, kanmon: 0.03,
  insomnia: 0.02, immunity: 0.02, limber: 0.01, inner_focus: 0.01, clear_body: 0.02, hakushi: 0.03, tensoku: 0.06,
  dual_craft: 0.06, thin_skin: 0.04, first_guard: 0.05, molt_escape: 0.05, frost_venom: 0.05, steam_veil: 0.06, rust_coat: 0.04,
  stone_memory: 0.04, iron_core: 0.05, hazard_bloom: 0.04, late_bloom: 0.04, bold_stance: 0.05, clean_exit: 0.05, mire_step: 0.04,
  terrain_breaker: 0.04, star_charge: 0.05, second_bloom: 0.05, echo_guard: 0.04, wind_keeper: 0.04, deep_root: 0.04,
};

/** 攻撃の 補正が いちばん 大きい 特性（分析の 目安） */
export function bestPowerAbility(s: SpeciesData): string {
  const abs = [...s.abilities, ...(s.hidden ? [s.hidden] : [])];
  let best = abs[0] ?? '', bv = -1;
  for (const a of abs) { const v = coverValue(pickAttacks(attackMoves(s, a), 4)) * (1 + (ABILITY_VALUE[a] ?? 0)); if (v > bv) { bv = v; best = a; } }
  return best;
}

// ------------------------------------------------------------ たたかいかた
export interface Role { main: string; tags: string[]; lean: 'phys' | 'spec' | 'mixed' }
export function roleOf(s: SpeciesData): Role {
  const [h, a, d, c, sd, sp] = s.base;
  const huge = s.abilities.includes('huge_power') || s.hidden === 'huge_power';
  const A = huge ? a * 1.6 : a;
  const off = Math.max(A, c);
  const lean: Role['lean'] = A >= c + 15 ? 'phys' : c >= A + 15 ? 'spec' : 'mixed';
  const bulkP = (h * d) / 100, bulkS = (h * sd) / 100;
  const utils = new Set<Utility>();
  for (const id of learnable(s).keys()) { const u = MOVES[id] && !MOVES[id].doubles ? utilityOf(MOVES[id]) : null; if (u) utils.add(u); }
  const tags: string[] = [];
  let main: string;
  if (off >= 100 && sp >= 95) main = lean === 'spec' ? 'とくしゅ スイーパー' : lean === 'phys' ? 'ぶつり スイーパー' : 'りょうよう スイーパー';
  else if (off >= 110 && sp < 70) main = 'パワー アタッカー（おそい）';
  else if (off >= 95) main = lean === 'spec' ? 'とくしゅ アタッカー' : lean === 'phys' ? 'ぶつり アタッカー' : 'りょうよう アタッカー';
  else if (bulkP >= 85 && bulkS >= 85) main = 'りょううけ（かたい）';
  else if (bulkP >= 90) main = 'ぶつりうけ';
  else if (bulkS >= 90) main = 'とくしゅうけ';
  else if (utils.has('hazard') || utils.has('screen') || utils.has('tailwind') || utils.has('status') || utils.has('sleep')) main = 'サポート';
  else main = off >= 80 ? 'アタッカー（ひかえめ）' : 'バランス';
  if (utils.has('setup') || utils.has('speedup')) tags.push('つみわざ');
  if (utils.has('recover')) tags.push('かいふく');
  if (utils.has('hazard')) tags.push('しかけ');
  if (utils.has('screen')) tags.push('かべ');
  if (utils.has('pivot')) tags.push('こうたいわざ');
  if (utils.has('status') || utils.has('sleep')) tags.push('じょうたいいじょう');
  if (utils.has('trickroom') && sp <= 55) tags.push('さかさまのへや');
  if (utils.has('tailwind')) tags.push('そよかぜ');
  const prio = [...learnable(s).keys()].some((id) => (MOVES[id]?.prio ?? 0) > 0 && MOVES[id].cat !== 'status' && s.types.includes(MOVES[id].type as never));
  if (prio) tags.push('せんせいわざ');
  if (sp >= 110) tags.push('とても はやい'); else if (sp <= 40) tags.push('とても おそい');
  if (bulkP >= 100 || bulkS >= 100) tags.push('かたい');
  return { main, tags, lean };
}

// ------------------------------------------------------------ 型の 候補
export interface Build extends FacilitySet { kind: 'attack' | 'scarf' | 'setup' | 'bulky' | 'support'; }
export const KIND_NAME: Record<Build['kind'], string> = { attack: 'こうげき 4つ', scarf: 'マフラーで さきどり', setup: 'つみわざ', bulky: 'かたい まもり', support: 'サポート' };

const STATUS_PREF = ['shibire_nami', 'yurameku_hidama', 'moudoku_shizuku', 'nenne_kona', 'nemuke_sasoi'];
function utilityMoves(s: SpeciesData, filter: (id: string) => boolean) {
  const by = new Map<Utility, MoveData[]>();
  for (const id of learnable(s).keys()) {
    const m = MOVES[id];
    if (!m || m.doubles || !filter(id)) continue;
    const u = utilityOf(m);
    if (!u) continue;
    (by.get(u) ?? by.set(u, []).get(u)!).push(m);
  }
  return by;
}

/** つみわざの よさ（こうげき系の 上がり ＋ すばやさ） */
function setupValue(m: MoveData, lean: 'phys' | 'spec'): number {
  if (m.special === 'belly_drum') return lean === 'phys' ? 3.2 : 0;
  const b = m.boosts ?? {};
  const main = lean === 'phys' ? b.atk ?? 0 : b.spa ?? 0;
  if (main <= 0) return 0;
  return main * 1.1 + (b.spe ?? 0) * 1.2 + ((b.def ?? 0) + (b.spd ?? 0)) * 0.4;
}

const natureFor = (lean: 'phys' | 'spec', fast: boolean) => (lean === 'phys' ? (fast ? 'ようき' : 'いじっぱり') : (fast ? 'おくびょう' : 'ひかえめ'));

/**
 * おすすめの 型の 候補（きまりで つくる）。filter で つかえる 技を しぼる（ものがたりの その ときまでに おぼえる 技 など）。
 * items: つかえる 持ち物（ものがたりで 手に はいる もの など。省略は ぜんぶ）
 */
export function ruleBuilds(s: SpeciesData, opts: { filter?: (id: string) => boolean; items?: Set<string>; abilities?: string[] } = {}): Build[] {
  const filter = opts.filter ?? (() => true);
  const has = (it: string) => !opts.items || opts.items.has(it);
  const item = (...xs: string[]) => xs.find(has) ?? '';
  const abs = opts.abilities ?? [...new Set([...s.abilities, ...(s.hidden ? [s.hidden] : [])])];
  const out: Build[] = [];
  const [h, , d, , sd, sp] = s.base;
  const utils = utilityMoves(s, filter);
  for (const ab of abs) {
    const all = attackMoves(s, ab, filter);
    if (!all.length) continue;
    const phys = all.filter((m) => m.cat === 'phys'), spec = all.filter((m) => m.cat === 'spec');
    const pv = coverValue(pickAttacks(phys, 4)), sv = coverValue(pickAttacks(spec, 4));
    const lean: 'phys' | 'spec' = pv >= sv ? 'phys' : 'spec';
    const pool = lean === 'phys' ? phys : spec;
    const ev: EvSpread = lean === 'phys' ? 'AS' : 'CS';
    const stab = pool.find((m) => s.types.includes(m.type as never));
    const charm = stab ? item(`charm_${stab.type}`, 'power_band') : item(lean === 'phys' ? 'power_band' : 'wise_glasses');
    const mk = (kind: Build['kind'], moves: string[], it: string, nature: string, e: EvSpread): Build =>
      ({ tier: 5, species: s.id, ability: ab, item: it || item('full_berry', 'bite_berry') || 'full_berry', nature, ev: e, moves, kind });
    // 技が 4 つ に たりない ときは 変化技で うめる（つみわざ・状態異常・回復・しかけ・交代わざ の じゅん）
    const fillUp = (ms: string[], n = 4) => {
      const out2 = [...ms];
      for (const u of ['setup', 'status', 'sleep', 'recover', 'hazard', 'pivot', 'speedup', 'screen'] as Utility[]) {
        for (const m of utils.get(u) ?? []) {
          if (out2.length >= n) break;
          if (u === 'setup' && setupValue(m, lean) <= 0) continue;
          if (!out2.includes(m.id) && !out2.some((x) => utilityOf(MOVES[x]) === u)) out2.push(m.id);
        }
      }
      for (const m of [...pool, ...all]) { if (out2.length >= n) break; if (!out2.includes(m.id) && !out2.some((x) => MOVES[x].type === m.type)) out2.push(m.id); }
      for (const ms2 of utils.values()) for (const m of ms2) { if (out2.length >= n) break; if (!out2.includes(m.id) && m.special !== 'protect' && m.special !== 'endure') out2.push(m.id); }
      return out2;
    };
    // こうげき 4 つ
    const pureFour = pickAttacks(pool, 4).map((m) => m.id);
    const four = fillUp(pureFour);
    if (sp >= 60 && sp <= 105 && has('one_scarf')) out.push(mk('scarf', pureFour, 'one_scarf', natureFor(lean, true), ev));
    out.push(mk('attack', four, lean === 'phys' ? item('one_band', 'power_orb', charm) : item('one_glasses', 'power_orb', charm), natureFor(lean, sp >= 70), ev));
    // 戦術もちもの候補（ベスト・たすき・ダイス・のどスプレー・なぐりのてぶくろ・しろいハーブ）
    if (pureFour.length === 4 && h * (d + sd) >= 13000 && has('battle_vest')) {
      out.push(mk('attack', pureFour, 'battle_vest', natureFor(lean, false), lean === 'phys' ? 'HA' : 'HC'));
    }
    if (sp >= 95 && h * Math.min(d, sd) < 6500 && has('endure_sash')) {
      out.push(mk('attack', four, 'endure_sash', natureFor(lean, true), ev));
    }
    if (ab !== 'skill_link' && pureFour.some((id) => (MOVES[id]?.hits?.[1] ?? 0) >= 5) && has('loaded_dice')) {
      out.push(mk('attack', four, 'loaded_dice', natureFor(lean, sp >= 70), ev));
    }
    if (lean === 'spec' && pureFour.some((id) => MOVES[id]?.flags?.includes('sound')) && has('throat_spray')) {
      out.push(mk('attack', four, 'throat_spray', natureFor('spec', sp >= 70), 'CS'));
    }
    if (lean === 'phys' && pureFour.filter((id) => MOVES[id]?.flags?.includes('punch')).length >= 2 && has('punch_glove')) {
      out.push(mk('attack', four, 'punch_glove', natureFor('phys', sp >= 70), 'AS'));
    }
    if (pureFour.some((id) => MOVES[id]?.boostSelf && Object.values(MOVES[id].boosts ?? {}).some((v) => v < 0)) && has('white_herb')) {
      out.push(mk('attack', four, 'white_herb', natureFor(lean, sp >= 70), ev));
    }
    // つみわざ
    const setup = [...(utils.get('setup') ?? []), ...(utils.get('speedup') ?? [])].map((m) => ({ m, v: setupValue(m, lean) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v)[0];
    if (setup) {
      const three = fillUp(pickAttacks(pool, 3).map((m) => m.id), 3);
      const bulkySetup = (setup.m.boosts?.def ?? 0) + (setup.m.boosts?.spd ?? 0) > 0 && sp < 80;
      const setupDrops = setup.m.boostSelf && Object.values(setup.m.boosts ?? {}).some((v) => v < 0);
      const setupItem = setupDrops && has('white_herb') ? 'white_herb' : item('power_orb', charm);
      out.push(mk('setup', [setup.m.id, ...three], setupItem, natureFor(lean, sp >= 60 && !bulkySetup), bulkySetup ? (lean === 'phys' ? 'HA' : 'HC') : ev));
    }
    // かたい まもり（かいふく ＋ じょうたいいじょう か しかけ ＋ こうげき 2）
    const rec = (utils.get('recover') ?? []).sort((a, b) => (b.heal ?? 0.5) - (a.heal ?? 0.5))[0];
    if (rec && h * Math.max(d, sd) >= 6500) {
      const st = (utils.get('status') ?? []).sort((a, b) => STATUS_PREF.indexOf(a.id) - STATUS_PREF.indexOf(b.id))[0] ?? (utils.get('hazard') ?? [])[0] ?? (utils.get('leech') ?? [])[0];
      const two = pickAttacks(pool, st ? 2 : 3).map((m) => m.id);
      const e: EvSpread = d >= sd ? 'HB' : 'HD';
      const nature = e === 'HB' ? (lean === 'phys' ? 'わんぱく' : 'ずぶとい') : (lean === 'phys' ? 'しんちょう' : 'おだやか');
      out.push(mk('bulky', [rec.id, ...(st ? [st.id] : []), ...two], item('moss', 'full_berry'), nature, e));
    }
    // サポート（しかけ・かべ・そよかぜ・じょうたいいじょう が 2 つ いじょう）
    const sup = (['hazard', 'screen', 'tailwind', 'status', 'sleep', 'taunt', 'trickroom'] as Utility[]).map((u) => (utils.get(u) ?? [])[0]).filter(Boolean) as MoveData[];
    if (sup.length >= 2 && Math.max(s.base[1], s.base[3]) < 105) {
      const picks = sup.slice(0, 2).map((m) => m.id);
      if (rec) picks.push(rec.id);
      const atk = pickAttacks(pool, 4 - picks.length).map((m) => m.id);
      const screens = picks.some((id) => utilityOf(MOVES[id]) === 'screen');
      const e: EvSpread = d >= sd ? 'HB' : 'HD';
      out.push(mk('support', [...picks, ...atk], screens ? item('long_clay', 'moss') : item('moss', 'full_berry'), e === 'HB' ? 'わんぱく' : 'しんちょう', e));
    }
  }
  // おなじ ものを のぞく
  const seen = new Set<string>();
  for (const b of out) b.moves = [...new Set(b.moves)].slice(0, 4);
  return out.filter((b) => b.moves.length >= 1 && b.moves.every((id) => MOVES[id])).filter((b) => {
    const k = `${b.ability}|${b.item}|${b.nature}|${b.ev}|${[...b.moves].sort().join(',')}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** 型の 目安の 点（シミュレーションを しない ときの ならべかた） */
export function buildScore(b: Build): number {
  const s = SPECIES[b.species];
  const atks = b.moves.map((id) => attackMoves(s, b.ability).find((m) => m.id === id)).filter(Boolean) as AtkMove[];
  const evs = EV_SPREADS[b.ev];
  const bulk = (s.base[0] + (evs.hp ?? 0) / 8) * (s.base[2] + s.base[4] + ((evs.def ?? 0) + (evs.spd ?? 0)) / 8) / 100;
  return coverValue(atks) * (1 + (ABILITY_VALUE[b.ability] ?? 0)) + bulk * 0.25 + (b.kind === 'setup' ? 8 : 0) + (b.kind === 'bulky' ? 4 : 0);
}

export const abilityOrder = (s: SpeciesData) => [...new Set([...s.abilities, ...(s.hidden ? [s.hidden] : [])])];
export const abilityLabel = (id: string) => ABILITIES[id]?.name ?? id;
