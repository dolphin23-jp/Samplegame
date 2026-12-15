/**
 * 技の 見つもり（分析で つかう）。どの 技が 何に 役立つか を ゲームの 技の データから きめる。
 * - learnable(): 種族が おぼえられる 技（レベル・まきもの・タマゴ）と その おぼえかた
 * - attackValue(): 攻撃技の「つよさ」（威力・命中・連続・タイプ一致・特性・反動などを かけた 目安）
 * - utilityOf(): 変化技の 役わり（つみわざ・回復・状態異常・しかけ・かべ など）
 */
import { MOVES } from '../../../src/data/moves';
import type { MoveData, SpeciesData } from '../../../src/data/schema';
import { canLearnTm, eggMovesOf, learnsetOf } from '../../../src/data/learnsets';
import { ALL_SPECIES_LIST } from '../../../src/data/species';

export type LearnHow = { lv?: number; tm?: number; egg?: boolean };

const TM_MOVES = Object.values(MOVES).filter((m) => m.tm);

const LEARN = new Map<string, Map<string, LearnHow>>();
/** 種族が おぼえる 技（id → おぼえかた）。ダブル専用の 技も ふくむ */
export function learnable(s: SpeciesData): Map<string, LearnHow> {
  let out = LEARN.get(s.id);
  if (out) return out;
  out = new Map();
  for (const [lv, id] of learnsetOf(s)) if (MOVES[id] && !out.has(id)) out.set(id, { lv });
  for (const m of TM_MOVES) if (canLearnTm(s, m.id)) { const o = out.get(m.id); if (o) o.tm = m.tm; else out.set(m.id, { tm: m.tm }); }
  for (const id of eggMovesOf(s)) if (MOVES[id]) { const o = out.get(id); if (o) o.egg = true; else out.set(id, { egg: true }); }
  LEARN.set(s.id, out);
  return out;
}

export function learnMap(): Record<string, string[]> {
  return Object.fromEntries(ALL_SPECIES_LIST.map((s) => [s.id, [...learnable(s).keys()]]));
}

/** 攻撃技として 数えない（固定ダメージ・自爆・カウンター・ゆめくい など） */
const NOT_ATTACK = /^(explosion|fixed_level|half_hp|super_fang|counter|mirror_coat|dream_eater|struggle|fake_out|sucker_punch)$/;

/** 攻撃技の 威力の 目安（1 回の 行動あたり。命中・連続・ためなどを ふくむ。タイプ一致・能力値は ふくまない） */
export function movePower(m: MoveData, ability = '', opts: { item?: boolean } = {}): number {
  if (m.cat === 'status' || !m.power || NOT_ATTACK.test(m.special ?? '')) return 0;
  let p = m.power;
  switch (m.special) {
    case 'random_power': p = 90; break;
    case 'recharge': p *= 0.55; break;
    case 'charge_turn': p *= 0.55; break;
    case 'solar_beam': p *= 0.6; break;
    case 'reversal': p = 60; break;
    case 'eruption': p *= 0.85; break;
    case 'stored_power': p = 40; break;
    case 'gyro_ball': p = 60; break;
    case 'acrobatics': if (!opts.item) p *= 2; break;
    case 'payback': p *= 1.25; break;
    case 'knock_off': p *= 1.3; break;
    case 'facade': case 'hex': case 'venoshock': case 'brine': break;
    case 'weather_ball': p *= 1; break;
  }
  if (m.hits) {
    const [lo, hi] = m.hits;
    p *= ability === 'skill_link' ? hi : lo === hi ? lo : lo === 2 && hi === 5 ? 3.1 : (lo + hi) / 2;
  }
  const acc = m.acc ? Math.min(100, m.acc * (ability === 'compound_eyes' ? 1.3 : 1) * (ability === 'hustle' && m.cat === 'phys' ? 0.8 : 1)) : 100;
  p *= acc / 100;
  if (m.recoil) p *= ability === 'rock_head' || ability === 'magic_guard' ? 1 : 1 - Math.min(0.15, m.recoil * 0.35);
  if (m.drain) p *= 1 + m.drain * 0.2;
  if (m.boosts && m.boostSelf && Object.values(m.boosts).some((v) => (v ?? 0) < 0) && !m.boostChance) p *= 0.88;
  // 特性の 威力の 補正（calc.ts の calcDamage の うち いつも はたらく もの）
  const f = m.flags ?? [];
  if (ability === 'technician' && m.power <= 60) p *= 1.5;
  if (ability === 'iron_fist' && f.includes('punch')) p *= 1.2;
  if (ability === 'strong_jaw' && f.includes('bite')) p *= 1.5;
  if (ability === 'mega_launcher' && f.includes('pulse')) p *= 1.5;
  if (ability === 'tough_claws' && f.includes('contact')) p *= 1.3;
  if (ability === 'reckless' && m.recoil) p *= 1.2;
  if (ability === 'sheer_force' && (m.statusChance || m.flinch || m.confuse || (m.boosts && !m.boostSelf && m.boostChance))) p *= 1.3;
  if ((ability === 'pixilate' || ability === 'aerilate' || ability === 'refrigerate') && m.type === 'normal') p *= 1.2;
  if (ability === 'hibarigoe' && f.includes('sound')) p *= 1.3;
  if (ability === 'sunatsumuji' && f.includes('wind')) p *= 1.3;
  return p;
}

/** 技の タイプ（特性で かわる もの。form_type は 1 つめの タイプ） */
export function moveTypeFor(m: MoveData, s: SpeciesData, ability = ''): string {
  if (m.special === 'form_type') return s.types[0];
  if (m.special === 'bloom_type') return 'grass';
  if (m.type === 'normal' && m.special !== 'struggle') {
    if (ability === 'pixilate') return 'fairy';
    if (ability === 'aerilate') return 'flying';
    if (ability === 'refrigerate') return 'ice';
  }
  return m.type;
}

export function stabOf(s: SpeciesData, type: string, ability = ''): number {
  if (!s.types.includes(type as never)) return 1;
  let st = ability === 'adaptability' ? 2 : 1.5;
  if ((ability === 'sky_sovereign' && type === 'flying') || (ability === 'tide_heart' && type === 'water')) st *= 1.3;
  return st;
}

/** 攻撃に つかう 能力値（物理は こうげき、特殊は とくこう、body_press は ぼうぎょ） */
export function attackStatKey(m: MoveData): 'atk' | 'spa' | 'def' {
  return m.special === 'body_press' ? 'def' : m.cat === 'phys' ? 'atk' : 'spa';
}

export type Utility =
  | 'setup' | 'speedup' | 'recover' | 'status' | 'sleep' | 'hazard' | 'screen' | 'pivot' | 'protect' | 'weather' | 'terrain'
  | 'tailwind' | 'trickroom' | 'taunt' | 'phaze' | 'cure' | 'trick' | 'sub' | 'encore' | 'debuff' | 'leech' | 'other';

/** 変化技（と 交代つきの 攻撃）の 役わり */
export function utilityOf(m: MoveData): Utility | null {
  if (m.special === 'pivot' || m.special === 'parting_shot') return 'pivot';
  if (m.cat !== 'status') return null;
  const b = m.boosts;
  if (b && m.boostSelf) {
    const pos = Object.entries(b).filter(([, v]) => (v ?? 0) > 0).map(([k]) => k);
    if (pos.some((k) => k === 'atk' || k === 'spa')) return 'setup';
    if (pos.includes('spe')) return 'speedup';
    return 'setup';
  }
  if (m.special === 'belly_drum') return 'setup';
  if (m.heal || m.special === 'weather_heal' || m.special === 'roost' || m.special === 'moss_heal' || m.special === 'rest' || m.special === 'pain_split') return 'recover';
  if (m.status === 'slp' || m.special === 'yawn') return 'sleep';
  if (m.status) return 'status';
  if (['stealth_rock', 'spikes', 'toxic_spikes', 'sticky_web', 'crack'].includes(m.special ?? '')) return 'hazard';
  if (m.special === 'reflect' || m.special === 'light_screen') return 'screen';
  if (m.special === 'protect' || m.special === 'endure' || m.special === 'spread_guard') return 'protect';
  if (m.weather) return 'weather';
  if (m.terrain) return 'terrain';
  if (m.special === 'tailwind') return 'tailwind';
  if (m.special === 'trick_room') return 'trickroom';
  if (m.special === 'taunt') return 'taunt';
  if (m.special === 'roar' || m.special === 'haze' || m.special === 'defog') return 'phaze';
  if (m.special === 'heal_bell' || m.special === 'cleanse') return 'cure';
  if (m.special === 'trick') return 'trick';
  if (m.special === 'substitute') return 'sub';
  if (m.special === 'encore') return 'encore';
  if (m.special === 'leech_seed') return 'leech';
  if (b && !m.boostSelf) return 'debuff';
  return 'other';
}

export const UTIL_NAME: Record<Utility, string> = {
  setup: 'つみわざ', speedup: 'すばやさあげ', recover: 'かいふく', status: 'じょうたいいじょう', sleep: 'ねむり', hazard: 'しかけ', screen: 'かべ',
  pivot: 'こうたいわざ', protect: 'ガード', weather: 'てんき', terrain: 'にわ', tailwind: 'そよかぜ', trickroom: 'さかさまのへや', taunt: 'へんかわざ ふうじ',
  phaze: 'リセット', cure: 'いやし', trick: 'もちもの いれかえ', sub: 'たてがわり', encore: 'おなじ わざを させる', debuff: 'のうりょく さげ', leech: 'すいとり', other: 'そのた',
};
