/**
 * 覚える技の自動生成。種族データに learnset が無いときに、タイプ・能力・戦い方から作る。
 * 乱数は種族 id から決まるので、毎回同じ結果になる。わざのまきもので覚えられるかもここで判定する。
 */
import { MOVE_LIST, MOVES, MOVES_V2 } from './moves';
import { EXTRA_V2_ACT2, MOVES_MIHATE_ACT2 } from './movesMihateAct2';
import { EXTRA_V2_ACT3 } from './movesMihateAct3';
import { MOVES_MIHATE_SHARED } from './movesMihateShared';
import { MIHATE_ACT2_SPECIES } from './speciesMihateAct2';
import type { MoveData, SpeciesData } from './schema';
import { SPECIES } from './species';
import { EXTRA_V2_ACT1 } from './speciesMihateAct1';
import { MIHATE_ACT3_SPECIES } from './speciesMihateAct3';
import { EXTRA_V3, TOKOHARU_SPECIES_LIST } from './speciesTokoharu';
import type { TypeId } from './types';

function seeded(id: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return () => {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    return h / 4294967296;
  };
}

const BANNED = new Set(['struggle']);

function usable(m: MoveData): boolean {
  // フィールドの技は 自動生成に 入れない（あとから 足した技で ほかの種族の 覚える技が ずれないように）
  // ダブルバトル向けの技も 同じ（EXTRA で 足す）
  return !BANNED.has(m.id) && m.special !== 'ohko' && m.special !== 'struggle' && !m.terrain && m.special !== 'terrain_pulse' && !m.doubles;
}

/** 自動生成のあとに 足す技（フィールドの技）。フィールドを よぶ 特性の 系統と、にあう 種族だけ */
const EXTRA: Record<string, [number, string][]> = {
  dontsuku: [[26, 'inazuma_niwa']], naridaiko: [[26, 'inazuma_niwa'], [40, 'niwa_kodama']], toudaimori: [[34, 'inazuma_niwa']],
  kanoko: [[25, 'wakaba_niwa']], nishikimori: [[25, 'wakaba_niwa']], matsuryu: [[40, 'wakaba_niwa']],
  kujiko: [[22, 'niwa_kodama'], [28, 'yumeutsutsu_niwa']], daikichi: [[22, 'niwa_kodama'], [28, 'yumeutsutsu_niwa']], kintsugi: [[38, 'yumeutsutsu_niwa']],
  watabo: [[20, 'niwa_kodama']], watagumo: [[20, 'niwa_kodama'], [28, 'asamoya_niwa']], watahime: [[20, 'niwa_kodama'], [28, 'asamoya_niwa']],
  konpei: [[30, 'asamoya_niwa']], kiraboshi: [[30, 'asamoya_niwa']],
  // ダブルバトル向けの技（おうえん・ひきつけ・まとめてまもる）。にあう 種族だけ
  komaneki: [[27, 'ouen_yell']], fukumaneki: [[27, 'ouen_yell']], oriko: [[29, 'ouen_yell']], senbazuru: [[29, 'ouen_yell']],
  tsukimidango: [[33, 'ouen_yell']],
  kororin: [[30, 'kocchi_kocchi']], nebukuro: [[30, 'kocchi_kocchi']], horafuki: [[28, 'kocchi_kocchi']], jaodori: [[32, 'kocchi_kocchi']],
  urokoro: [[32, 'matomete_guard']], maruuroko: [[32, 'matomete_guard']], runemask: [[30, 'matomete_guard']],
  nagakubi: [[36, 'matomete_guard']], kodairyu: [[36, 'matomete_guard']],
};

/**
 * 本編（ミハテ）の 種族に 足す技（専用技 exclusive と、にあう 技。docs/v2/MONSTERS.md §4 の「覚える種族」）。
 * 進化前で 覚える ものは 進化後にも 書く（自動生成は 種族ごと）
 */
const EXTRA_V2: Record<string, [number, string][]> = {
  mebaku: [[13, 'michihiraki'], [25, 'koke_no_futon']], shidabaku: [[13, 'michihiraki'], [25, 'koke_no_futon']],
  kokeyama: [[13, 'michihiraki'], [25, 'koke_no_futon'], [40, 'doromizu_nagashi']],
  hikoro: [[13, 'noroshiage'], [22, 'yonaki_no_koe']], susurou: [[13, 'noroshiage'], [22, 'yonaki_no_koe']],
  noroshigami: [[13, 'noroshiage'], [22, 'yonaki_no_koe'], [36, 'yuureibune'], [40, 'kagerou_yurashi'], [44, 'yakiharai']],
  hariko: [[13, 'kitaboshi_shirube'], [20, 'koori_suberi'], [26, 'shiodoki_no_nami']],
  namibari: [[13, 'kitaboshi_shirube'], [20, 'koori_suberi'], [26, 'shiodoki_no_nami'], [30, 'koori_wari_no_tsuno']],
  kitaboshi: [[13, 'kitaboshi_shirube'], [20, 'koori_suberi'], [26, 'shiodoki_no_nami'], [30, 'koori_wari_no_tsuno'], [36, 'yuki_shimaki'], [42, 'namikiri_kakkuu']],
  piichiku: [[11, 'nobori_kiryuu'], [26, 'hibari_no_koe']], agehibari: [[11, 'nobori_kiryuu'], [26, 'hibari_no_koe']],
  sorautai: [[11, 'nobori_kiryuu'], [26, 'hibari_no_koe']],
  kayane: [[16, 'susukinami']], hozumi: [[16, 'susukinami'], [22, 'hozue_uchi']],
  mizugomori: [[18, 'yuugure_no_mure']], yuukage: [[18, 'yuugure_no_mure']],
  hashiriko: [[7, 'sakibashiri']], sakigake: [[7, 'sakibashiri'], [30, 'kanazuchi_uchi'], [36, 'satetsu_no_yoroi']],
  hanekoma: [[14, 'nokake']], ashinami: [[14, 'nokake']],
  yadomochi: [[22, 'shiodoki_no_nami']],
  hitsujigumo: [[1, 'mukumuku_gumo'], [18, 'susukinami'], [26, 'mawari_denki'], [34, 'kiri_no_shizuku']],
  shiomachi: [[12, 'dorohane_jump'], [20, 'iwahada_keri'], [26, 'shiodoki_no_nami'], [32, 'doromizu_nagashi']],
  komai: [[14, 'numa_no_dokuki']], bugakuhime: [[1, 'bugaku_no_mai'], [14, 'numa_no_dokuki']],
  zazenbo: [[16, 'koke_no_futon'], [24, 'yukidoke_no_homura'], [30, 'fuyugomori']],
  gokousou: [[16, 'koke_no_futon'], [24, 'yukidoke_no_homura'], [30, 'fuyugomori'], [44, 'yakiharai']],
  kazaguru: [[18, 'mawari_denki']], fuusha: [[18, 'mawari_denki'], [36, 'nobori_kiryuu'], [40, 'satetsu_no_yoroi']],
  tobiko: [[20, 'namikiri_kakkuu']], namitobi: [[20, 'namikiri_kakkuu'], [32, 'koori_wari_no_tsuno'], [36, 'nobori_kiryuu']],
  sansho_mihate: [[14, 'doku_no_numeri'], [22, 'shiodoki_no_nami'], [28, 'numa_no_dokuki']],
  hanzaki_mihate: [[14, 'doku_no_numeri'], [22, 'shiodoki_no_nami'], [28, 'numa_no_dokuki'], [36, 'doromizu_nagashi']],
  yagori_mihate: [[14, 'doku_no_numeri'], [22, 'numa_no_dokuki']],
  tonboryu_mihate: [[14, 'doku_no_numeri'], [22, 'numa_no_dokuki'], [34, 'sakeme_no_kiba']],
  itomaki_mihate: [[16, 'susukinami']], ayatori_mihate: [[16, 'susukinami'], [24, 'fuwari_ito']],
  // 第 1 幕と なかほど（speciesMihateAct1.ts）
  ...EXTRA_V2_ACT1,
  // 第 2 幕（砂の海・雪の森・地底の洞窟都市）
  ...EXTRA_V2_ACT2,
  // 第 3 幕と クリア後（霧の群島・天のふち高地・消された島・うつろいの遺跡・伝説と幻）
  ...EXTRA_V2_ACT3,
  // 第 3 地方（トコハル）新種族の 新技（speciesTokoharu.ts）
  ...EXTRA_V3,
};

/** 自動生成で えらぶ 技の 表（体験版の 種族は 体験版の 表だけ。本編の 種族は 本編の 技も。専用技は 入れない） */
function poolOf(s: SpeciesData): MoveData[] {
  if (s.num <= 150 && !s.regionalOf) return MOVE_LIST;
  // extraOnly（第 1 幕・トコハルで 足した 技）は どの 種族の 自動生成にも 入れない（EXTRA_V2 / EXTRA_V3 で 覚えさせる）
  if (ACT2_SPECIES.has(s.id)) return (act2Pool ??= [...MOVE_LIST, ...MOVES_V2.filter((m) => !m.exclusive && !m.extraOnly)]);
  return (v2Pool ??= [...MOVE_LIST, ...MOVES_V2.filter((m) => !m.exclusive && !m.extraOnly && !ACT2_MOVES.has(m.id))]);
}
let v2Pool: MoveData[] | null = null;
let act2Pool: MoveData[] | null = null;
/**
 * 第 2 幕で 足した 技は 第 2 幕の 種族の 自動生成だけに 入れる（さきに 作った P2 縦切りの 種族の 覚える技を ずらさない。
 * その 種族にも 覚えさせたい ときは EXTRA_V2 に 書く）
 */
const ACT2_MOVES = new Set([...MOVES_MIHATE_ACT2, ...MOVES_MIHATE_SHARED].map((m) => m.id));
/** 第 3 幕・クリア後・第 3 地方（トコハル）の 種族も 第 2 幕と おなじ 表（新技は extraOnly なので 既存表は かわらない） */
const ACT2_SPECIES = new Set([...MIHATE_ACT2_SPECIES, ...MIHATE_ACT3_SPECIES, ...TOKOHARU_SPECIES_LIST].map((s) => s.id));

/** 進化の段階（1 = たね、2、3） */
export function stageOf(s: SpeciesData): number {
  let n = 1;
  let cur = s;
  while (cur.prevo && SPECIES[cur.prevo]) { n++; cur = SPECIES[cur.prevo]; }
  return n;
}

function leanOf(s: SpeciesData): 'phys' | 'spec' | 'mixed' {
  if (s.style === 'physical') return 'phys';
  if (s.style === 'special') return 'spec';
  const [, atk, , spa] = s.base;
  if (atk >= spa + 12) return 'phys';
  if (spa >= atk + 12) return 'spec';
  return 'mixed';
}

/** 連続技は 1 回ぶんの威力では弱く見えるので、平均の回数をかけた「実質の威力」で並べる（2〜5 回 ≒ 3.1 回） */
export function effPower(m: MoveData): number {
  if (!m.hits) return m.power;
  const [lo, hi] = m.hits;
  return Math.round(m.power * (lo === hi ? lo : lo === 2 && hi === 5 ? 3.1 : (lo + hi) / 2));
}

/** バランス調整で威力を変えた技も、自動生成の習得レベル帯・並び順がずれないよう元の基準威力で分類する */
const LEARNSET_POWER_BAND: Record<string, number> = {
  kazan_ikari: 150, uminari_ikari: 150, komorebi_dama: 90, zenryoku_randa: 120,
  fushigina_katamari: 80, kokoro_oonami: 90, gake_kuzushi: 75, houseki_beam: 80,
};
const sortPower = (m: MoveData): number => LEARNSET_POWER_BAND[m.id] ?? effPower(m);

function damaging(types: TypeId[], lean: 'phys' | 'spec' | 'mixed', min: number, max: number, pool: MoveData[] = MOVE_LIST): MoveData[] {
  return pool.filter((m) => {
    const p = sortPower(m);
    return usable(m) && m.cat !== 'status' && types.includes(m.type) && p >= min && p <= max
      && (lean === 'mixed' || m.cat === lean) && !m.special?.match(/explosion|recharge|charge_turn|solar_beam|fixed_level|half_hp|super_fang|counter|mirror_coat|dream_eater/);
  });
}

function statusMoves(types: TypeId[], pool: MoveData[] = MOVE_LIST): MoveData[] {
  return pool.filter((m) => usable(m) && m.cat === 'status' && (types.includes(m.type) || m.type === 'normal'));
}

const cache: Record<string, [number, string][]> = {};

export function learnsetOf(s: SpeciesData): [number, string][] {
  if (s.learnset?.length) return s.learnset;
  if (cache[s.id]) return cache[s.id];
  const r = seeded(s.id);
  const pool = poolOf(s);
  const dmg = (t: TypeId[], l: 'phys' | 'spec' | 'mixed', lo: number, hi: number) => damaging(t, l, lo, hi, pool);
  const stm = (t: TypeId[]) => statusMoves(t, pool);
  const pick = <T>(a: T[]): T | undefined => (a.length ? a[Math.floor(r() * a.length)] : undefined);
  const lean = leanOf(s);
  const own = [...s.types];
  const cov = s.coverage ?? [];
  const stage = stageOf(s);
  const out: [number, string][] = [];
  const used = new Set<string>();
  const add = (lv: number, m: MoveData | undefined) => {
    if (!m || used.has(m.id)) return;
    used.add(m.id);
    out.push([lv, m.id]);
  };
  const strongest = (a: MoveData[]) => [...a].sort((x, y) => sortPower(y) - sortPower(x));
  const weakest = (a: MoveData[]) => [...a].sort((x, y) => sortPower(x) - sortPower(y));

  // Lv1: 体当たり系の基本技と、相手の能力を下げる技
  add(1, MOVES['wata_atari'] && lean !== 'spec' ? MOVES['wata_atari'] : pick(dmg(['normal'], lean, 35, 50)) ?? MOVES['wata_atari']);
  add(1, pick(stm(['normal']).filter((m) => m.boosts && !m.boostSelf && Object.values(m.boosts).every((v) => (v ?? 0) < 0))));
  // 序盤: いちばん弱いタイプ一致技
  const ownWeak = weakest(dmg(own, lean, 20, 55));
  add(stage >= 3 ? 1 : 4, ownWeak[0] ?? weakest(dmg(own, 'mixed', 20, 60))[0]);
  add(9, ownWeak[1] ?? pick(dmg(['normal'], lean, 50, 70)));
  // 補助技（タイプのもの優先）
  const st = stm(own).filter((m) => m.type !== 'normal');
  add(12, pick(st) ?? pick(stm(['normal'])));
  // 中盤
  const mid = dmg(own, lean, 56, 82);
  add(15, weakest(mid)[0]);
  add(20, pick(dmg(cov.length ? cov : ['normal'], lean, 50, 80)));
  add(24, pick(st.filter((m) => !used.has(m.id))) ?? pick(stm(['normal']).filter((m) => m.target === 'self')));
  add(28, strongest(mid)[0]);
  const second = s.types[1];
  if (second) add(31, pick(dmg([second], lean, 55, 85)));
  // 終盤
  const big = dmg(own, lean, 83, 120);
  add(34, pick(stm(own).filter((m) => m.target === 'self' && m.boosts && !used.has(m.id))));
  add(38, weakest(big)[0]);
  add(42, pick(dmg(cov.length ? cov : own, lean, 80, 100)));
  add(47, pick(stm(['normal', ...own]).filter((m) => (m.heal || m.special === 'weather_heal' || m.special === 'roost' || m.special === 'protect') && !used.has(m.id))));
  add(52, strongest(big)[0]);
  if (second) add(56, strongest(dmg([second], lean, 80, 130))[0]);
  add(60, strongest(dmg(own, lean, 100, 150))[0]);
  for (const [lv, id] of EXTRA[s.id] ?? []) add(lv, MOVES[id]);
  for (const [lv, id] of EXTRA_V2[s.id] ?? []) add(lv, MOVES[id]);
  out.sort((a, b) => a[0] - b[0]);
  cache[s.id] = out;
  return out;
}

/** そのレベルまでに覚える技のうち、新しいもの 4 つ（野生や トレーナーの モンスター用。ダブルバトル向けの技は 入れない） */
export function movesAtLevel(s: SpeciesData, level: number): string[] {
  const ls = learnsetOf(s).filter(([lv, id]) => lv <= level && !MOVES[id]?.doubles).map(([, id]) => id);
  const uniq = [...new Set(ls)];
  return uniq.slice(-4);
}

/** ちょうどそのレベルで覚える技 */
export function movesLearnedAt(s: SpeciesData, level: number): string[] {
  return learnsetOf(s).filter(([lv]) => lv === level).map(([, id]) => id);
}

const UNIVERSAL = new Set(['protect', 'endure', 'rest', 'sleep_talk', 'facade', 'substitute']);

/** 戦術系の 補助技を おぼえられる タイプ（タイプ一致・coverage に 加えて ひろげる） */
const TACTICAL_TM_TYPES: Record<string, readonly TypeId[]> = {
  mouichido: ['normal', 'fairy', 'psychic', 'fighting', 'water', 'electric'],
  sutezerifu: ['dark', 'ghost', 'flying', 'normal'],
  kuroi_kiri_dama: ['poison', 'fire', 'ghost', 'water'],
  nebaneba_ami: ['bug', 'poison', 'grass'],
  soyokaze_march: ['flying', 'bug', 'dragon'],
  sakasama_heya: ['psychic', 'ghost', 'fairy'],
  sora_souji: ['flying', 'psychic', 'ghost', 'fairy', 'bug'],
  yurameku_hidama: ['fire', 'ghost', 'psychic'],
  shibire_nami: ['electric', 'psychic', 'fairy', 'steel', 'normal'],
  bashogae: ['psychic', 'ghost', 'fairy', 'dark', 'normal'],
  hayawaza_guard: ['fighting', 'flying', 'bug', 'electric', 'steel'],
  kakegoe_coach: ['fighting', 'normal', 'dragon', 'steel'],
  inochi_shizuku: ['water', 'grass', 'fairy', 'psychic', 'ice'],
  osusowake_dama: ['bug', 'grass', 'fairy', 'poison'],
  sakiyuzuri: ['normal', 'fairy', 'psychic', 'flying', 'electric'],
  te_wo_toriau: ['fairy', 'psychic', 'normal', 'ghost'],
  renkei_attack: ['normal', 'fighting', 'dark', 'bug', 'flying', 'dragon'],
};

/** わざのまきもの（tm がある技）を覚えられるか */
export function canLearnTm(s: SpeciesData, moveId: string): boolean {
  const m = MOVES[moveId];
  if (!m) return false;
  if (m.special && UNIVERSAL.has(m.special)) return true;
  // 地方を かぎった 分岐（EvoCond.campaign）は かぞえない（体験版の 覚える技を かえない）
  if (m.special === 'recharge') return !s.evo?.some((e) => !e.campaign);
  if (s.types.includes(m.type)) return true;
  if (s.coverage?.includes(m.type)) return true;
  const extra = TACTICAL_TM_TYPES[moveId];
  if (extra && s.types.some((t) => extra.includes(t))) return true;
  // ノーマルの攻撃技は、攻撃寄り・特攻寄りが合えば覚えられる
  if (m.type === 'normal' && m.cat !== 'status') return true;
  return false;
}

/** その種族（および進化前）のタマゴ技一覧（重複なし・実在する技のみ） */
export function eggMovesOf(s: SpeciesData): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  let cur: SpeciesData | undefined = s;
  const visited = new Set<string>();
  while (cur && !visited.has(cur.id)) {
    visited.add(cur.id);
    for (const id of cur.eggMoves ?? []) {
      if (!seen.has(id) && MOVES[id]) {
        seen.add(id);
        out.push(id);
      }
    }
    cur = cur.prevo ? SPECIES[cur.prevo] : undefined;
  }
  return out;
}

