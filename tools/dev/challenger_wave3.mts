/**
 * Wave 3: M2 6極均衡（あまのじゃく 31.0% / 悪戯心ヌエガミ×サソリオン 20.9% / マジガクモエイ新BIG5改 20.1% /
 * 超高速ムクロ×シデンカ 14.9% / 再生力要塞改 6.8% / あまのじゃく×クモエイ融合 6.3%）に対する
 * 「マジガクモエイ包囲網 ＋ 未開拓最終進化の掘り起こし ＋ 自動変異チャレンジャー」3段階アンチ・まぐれ検証（M2 → M3）
 *
 * 構成:
 *  - Track A (22 構築): 人間設計の対 M2 仮説（A: クモエイ包囲網 / B: S118–132 超高速 / C: 殻破・蝶舞・腹太鼓 / D: 採用0〜極少ディープスリーパー）
 *  - Track B (8 構築): M2 上位 6 柱から決定論的シードで自動変異生成した進化的チャレンジャー（Auto-Mutant）
 *  - Control (6 構築): M2 均衡の 6 柱そのものを同一ベンチマーク・同一乱数で並走評価
 *
 * プロトコル（Winner's Curse 徹底排除）:
 *  - Stage 1 (共通乱数スクリーニング): 全 36 構築（30 チャレンジャー + 6 M2 柱）× 50 戦
 *    （対 M2 6 柱 重み付き 30 戦 ＋ 対 M0 Apex 上位 20 構築 20 戦）= 1,800 戦 → Wilson 95% LCB 上位 12 チャレンジャーを選抜
 *  - Stage 2 (完全独立 Out-of-Sample 本試験): 選抜 12 チャレンジャー ＋ M2 6 柱 ＝ 18 構築 × 完全新規シード 200 戦
 *    （対 M2 6 柱 各 20 戦＝120 戦 ＋ 対 M0 Apex 80 戦・先後均等）= 3,600 戦
 *    → S1→S2 回帰幅（まぐれ度）を計測し、3 重ゲート（対M2加重 LCB ≥ 50.0% or 勝率 ≥ 55.0%、対Apex ≥ 52.0%、全体 LCB ≥ 53.0%）を通過した本物だけ昇格
 *  - Stage 3 (総当たり利得行列 ＆ M2 → M3 複製子動学): M2 6 柱 ＋ Stage 2 昇格チャレンジャーによる完全総当たり（各ペア 20 戦・先後均等・完全独立シード）
 *    → M2 シェア（計 92%） vs Wave 3 新規参入（計 8%）から Replicator Dynamics を走らせ、M2 → M3 の環境移動を定量証明
 *
 * 使い方:
 *   npx tsx tools/dev/challenger_wave3.mts --validate
 *   npx tsx tools/dev/challenger_wave3.mts --stage 1
 *   npx tsx tools/dev/challenger_wave3.mts --stage 2
 *   npx tsx tools/dev/challenger_wave3.mts --stage 3
 *   npx tsx tools/dev/challenger_wave3.mts
 */
import * as fs from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { simulateBattle } from '../../src/battle/engine/sim';
import { ABILITIES } from '../../src/data/abilities';
import { FACILITY_BANNED, resolveSetEvs, type EvSpread } from '../../src/data/facility';
import { ITEMS } from '../../src/data/items';
import { canLearnTm, eggMovesOf, learnsetOf } from '../../src/data/learnsets';
import { MOVES } from '../../src/data/moves';
import { NATURE_BY_ID } from '../../src/data/natures';
import {
  ALL_RANKED_TEAMS,
  type RankedMember,
  type RankedOpponentTeam,
  type RankedRole,
} from '../../src/data/rankedTeams';
import type { Stats } from '../../src/data/schema';
import { SPECIES } from '../../src/data/species';
import { monsterFromSet, seededRng } from '../../src/game/facility';
import { buildSampleRoster, selectCpuThree } from '../../src/game/ranked';

const OUT_PATH =
  '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/3a85f5e1-069c-4aab-8a7c-dfad7d1f53a2/scratch/challenger_wave3_results.json';

const M = (
  role: RankedRole,
  species: string,
  ability: string,
  item: string,
  nature: string,
  ev: EvSpread,
  moves: string[],
  customEvs?: Partial<Stats>,
): RankedMember =>
  customEvs
    ? { tier: 5, role, species, ability, item, nature, ev, moves, customEvs }
    : { tier: 5, role, species, ability, item, nature, ev, moves };

function makeTeam(
  id: string,
  archetype: string,
  team: readonly [RankedMember, RankedMember, RankedMember, RankedMember, RankedMember, RankedMember],
): RankedOpponentTeam {
  return {
    id,
    cls: 'Wave3チャレンジャー',
    name: id,
    archetype,
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 2000,
    intro: '',
    lose: '',
    team,
  };
}

function validate(t: RankedOpponentTeam): string[] {
  const errs: string[] = [];
  const banned = new Set(FACILITY_BANNED);
  const seenSp = new Set<string>();
  const seenIt = new Set<string>();
  if (t.team.length !== 6) errs.push(`${t.id}: len ${t.team.length}`);
  for (const m of t.team) {
    const sp = SPECIES[m.species];
    if (!sp || banned.has(m.species) || seenSp.has(m.species)) errs.push(`${t.id}: sp ${m.species}`);
    seenSp.add(m.species);
    if (!ITEMS[m.item] || seenIt.has(m.item)) errs.push(`${t.id}: item ${m.item}`);
    seenIt.add(m.item);
    if (!sp) continue;
    const validAb = [...sp.abilities, ...(sp.hidden ? [sp.hidden] : [])];
    if (!ABILITIES[m.ability] || !validAb.includes(m.ability)) errs.push(`${t.id}: ab ${m.species}:${m.ability}`);
    if (!NATURE_BY_ID[m.nature] || new Set(m.moves).size !== 4) errs.push(`${t.id}: nat/mv ${m.species}`);
    const learnable = new Set([...learnsetOf(sp).map(([, id]) => id), ...eggMovesOf(sp)]);
    for (const mv of m.moves) {
      if (!MOVES[mv] || (!learnable.has(mv) && !canLearnTm(sp, mv))) {
        errs.push(`${t.id}: mv ${m.species}:${mv}`);
      }
    }
    const evs = resolveSetEvs(m);
    const vals = [evs.hp ?? 0, evs.atk ?? 0, evs.def ?? 0, evs.spa ?? 0, evs.spd ?? 0, evs.spe ?? 0];
    if (vals.some((v) => v < 0 || v > 252) || vals.reduce((a, b) => a + b, 0) > 510) {
      errs.push(`${t.id}: ev ${m.species}`);
    }
  }
  return errs;
}

// ============================================================================
// M2 均衡 6 柱（Wave 2 実測シェアそのまま）
// ============================================================================
interface PillarEntry {
  id: string;
  label: string;
  m2Share: number;
  team: RankedOpponentTeam;
}

function buildM2Pillars(): PillarEntry[] {
  const byId = new Map(ALL_RANKED_TEAMS.map((t) => [t.id, t]));
  return [
    {
      id: 'm2_contrary_sniper',
      label: '[M2 31.0%] あまのじゃく二枚看板×スナイパー',
      m2Share: 0.310,
      team: { ...byId.get('sample_contrary_sniper')!, id: 'm2_contrary_sniper' },
    },
    {
      id: 'm2_prankster_sasorion',
      label: '[M2 20.9%] W1 悪戯心ヌエガミ×剣舞サソリオン',
      m2Share: 0.209,
      team: makeTeam('m2_prankster_sasorion', '[W1] 悪戯心ヌエガミ×剣舞サソリオン', [
        M('pivot', 'nuegami', 'prankster', 'heavy_boots', 'おくびょう', 'CS', ['sutezerifu', 'mouichido', 'shibire_nami', 'yamiyo_mai']),
        M('sweeper', 'sasorion', 'poison_heal', 'poison_orb', 'ようき', 'AS', ['isami_mai', 'ooyure', 'mochimono_otoshi', 'migawari_ningyou']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
        M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
      ]),
    },
    {
      id: 'm2_kumoei_big5',
      label: '[M2 20.1%] W1 マジガクモエイ入り新BIG5改',
      m2Share: 0.201,
      team: makeTeam('m2_kumoei_big5', '[W1] マジガクモエイ入り新BIG5改', [
        M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
        M('wall', 'enzan', 'mold_breaker', 'moss', 'わんぱく', 'HB', ['hidaruma_tackle', 'hitoyasumi', 'doshin_doshin', 'gacchiri_guard'], { hp: 252, atk: 16, def: 236, spd: 4 }),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
      ]),
    },
    {
      id: 'm2_mukuroryu_shidenka',
      label: '[M2 14.9%] W2-5 超高速ムクロ×シデンカ×瞑想アケミコ×クモエイ',
      m2Share: 0.149,
      team: makeTeam('m2_mukuroryu_shidenka', 'W2-5 超高速ムクロ×シデンカ×クモエイ対M1', [
        M('breaker', 'mukuroryu', 'infiltrator', 'one_glasses', 'おくびょう', 'CS', ['obake_dama', 'hoshifuru_ryuu', 'homura_ibuki', 'hirahira_gaeri'], { hp: 20, def: 4, spa: 236, spd: 4, spe: 244 }),
        M('sweeper', 'shidenka', 'electric_surge', 'one_scarf', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'inazuma_gaeri']),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'm2_regen_fortress',
      label: '[M2  6.8%] W2-7 再生力要塞改（クモエイ×オウゴンキ入）',
      m2Share: 0.068,
      team: makeTeam('m2_regen_fortress', 'W2-7 再生力要塞改（クモエイ×オウゴンキ入）', [
        M('wall', 'shimakujira', 'regenerator', 'battle_vest', 'ひかえめ', 'HC', ['oonami_zabun', 'kusabana_arashi', 'reiki_beam', 'daichi_unari']),
        M('wall', 'shikkui', 'regenerator', 'spike_helmet', 'わんぱく', 'HB', ['urameshi_konbou', 'dosshiri_press', 'yurameku_hidama', 'hitoyasumi']),
        M('wall', 'wadatsumi', 'unaware', 'heavy_boots', 'わんぱく', 'HB', ['yuge_bakuhatsu', 'dosshiri_press', 'hiebie_kiri', 'hane_tatamu']),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('sweeper', 'ougonki', 'golden_guard', 'moss', 'ずぶとい', 'HB', ['hisohiso_sakusen', 'kogane_ame', 'obake_dama', 'hitoyasumi']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'm2_contrary_kumoei',
      label: '[M2  6.3%] W2-6 あまのじゃく二枚×マジガクモエイ×バクガン',
      m2Share: 0.063,
      team: makeTeam('m2_contrary_kumoei', 'W2-6 あまのじゃく二枚×マジガクモエイ×バクガン', [
        M('breaker', 'sakamaki', 'contrary', 'wise_glasses', 'ひかえめ', 'HC', ['hidamari_hou', 'homura_ibuki', 'hoshifuru_ryuu', 'kusabana_arashi'], { hp: 252, def: 52, spa: 156, spd: 48 }),
        M('sweeper', 'gouriki', 'contrary', 'resist_fairy', 'ようき', 'AS', ['zenryoku_randa', 'gyakufuu_kairiki', 'ukiishi_wana', 'dashinuki_attack'], { hp: 12, atk: 244, def: 4, spd: 4, spe: 244 }),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
      ]),
    },
  ];
}

// ============================================================================
// Wave 3 チャレンジャー定義（Track A: 22 仮説構築 ＋ Track B: 8 自動変異構築）
// ============================================================================
interface W3Entry {
  id: string;
  group: 'M2_CTRL' | 'A_anti_kumoei' | 'B_hyperspeed' | 'C_ceiling_tech' | 'D_deep_sleeper' | 'E_auto_mutant';
  name: string;
  hypothesis: string;
  team: RankedOpponentTeam;
}

// 共通の汎用強単体パーツ（自動変異プールにも利用）
const TECH_POOL: { tag: string; member: RankedMember }[] = [
  { tag: '天然コクヨウAV', member: M('wall', 'kokuyou', 'unaware', 'battle_vest', 'いじっぱり', 'HA', ['gake_kuzushi', 'yamiyo_mai', 'ooyure', 'dashinuki_attack'], { hp: 244, atk: 124, def: 12, spd: 124, spe: 4 }) },
  { tag: '威嚇シンカイオウ', member: M('pivot', 'shinkaiou', 'intimidate', 'battle_vest', 'いじっぱり', 'HA', ['sakamaku_taki', 'garigari_kajiri', 'hyouga_otoshi', 'shibuki_dash'], { hp: 220, atk: 236, def: 20, spd: 28, spe: 4 }) },
  { tag: '鉄芯フユガネ', member: M('breaker', 'fuyugane', 'iron_core', 'battle_vest', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure'], { hp: 220, atk: 252, def: 4, spd: 28, spe: 4 }) },
  { tag: '天測ホシヨミ眼鏡', member: M('breaker', 'hoshiyomi', 'tensoku', 'one_glasses', 'おくびょう', 'CS', ['yozora_no_shirube', 'fushigina_katamari', 'yakiharai', 'sutezerifu']) },
  { tag: '鋼妖カガミモリ', member: M('wall', 'kagamimori', 'clear_body', 'moss', 'わんぱく', 'HB', ['isami_mai', 'otenba_rush', 'tetsukabuto_zutsuki', 'hitoyasumi'], { hp: 244, atk: 12, def: 196, spd: 52, spe: 4 }) },
  { tag: '見抜く目ヒカリマイ', member: M('sweeper', 'hikarimai', 'tinted_lens', 'one_glasses', 'おくびょう', 'CS', ['ikazuchi_ya', 'bunbun_chorus', 'inazuma_gaeri', 'tsukiakari_hou']) },
  { tag: 'スキルリンクレンブキ', member: M('sweeper', 'renbuki', 'skill_link', 'endure_sash', 'ようき', 'AS', ['tsurara_renda', 'gorengeki', 'iwadama_rensha', 'isami_mai']) },
  { tag: 'マジガ珠カグラビ', member: M('sweeper', 'kagurabi', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'homura_ibuki', 'tsukiyo_iyashi']) },
  { tag: '悪鋼カゲガタナ', member: M('sweeper', 'kagegatana', 'rust_coat', 'covert_cloak', 'ようき', 'AS', ['uraomote_giri', 'kanazuchi_uchi', 'mochimono_otoshi', 'sutezerifu']) },
  { tag: '石頭タニワタリ', member: M('sweeper', 'taniwatari', 'rock_head', 'power_orb', 'ようき', 'AS', ['hayabusa_otoshi', 'sakatedori', 'dashinuki_attack', 'isami_mai']) },
  { tag: '力持ち殻破ネブクロ', member: M('sweeper', 'nebukuro_mihate', 'huge_power', 'white_herb', 'ようき', 'AS', ['kara_yaburi', 'hyouga_otoshi', 'masshigura', 'dosshiri_press']) },
  { tag: '変幻殻破イロドリ', member: M('sweeper', 'irodori', 'protean', 'white_herb', 'おくびょう', 'CS', ['kara_yaburi', 'reiki_beam', 'homura_ibuki', 'ookaze_uzu']) },
  { tag: '加速蝶舞レップウ', member: M('sweeper', 'reppuu', 'speed_boost', 'endure_sash', 'ひかえめ', 'CS', ['gacchiri_guard', 'habataki_mai', 'bunbun_chorus', 'hoshifuru_ryuu']) },
  { tag: '再生力ツキミダンゴ', member: M('wall', 'tsukimidango', 'regenerator', 'moss', 'おだやか', 'HD', ['fukai_kokyuu', 'fushigina_katamari', 'tsukiakari_hou', 'hitoyasumi'], { hp: 252, def: 108, spd: 148 }) },
  { tag: '蓄電ヒメイカヅチ', member: M('pivot', 'himeikazuchi', 'volt_absorb', 'heavy_boots', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'inazuma_gaeri']) },
  { tag: '鉄芯リュウガネ', member: M('breaker', 'ryuugane', 'iron_core', 'battle_vest', 'ひかえめ', 'HC', ['giniro_beam', 'hoshifuru_ryuu', 'suna_kaminari', 'inazuma_gaeri']) },
];

const ALT_ITEMS = ['heavy_boots', 'moss', 'covert_cloak', 'clear_berry', 'full_berry', 'spike_helmet', 'wise_glasses', 'power_band', 'endure_sash', 'one_scarf', 'one_glasses', 'one_band'];

function buildAutoMutants(pillars: PillarEntry[]): W3Entry[] {
  const rng = seededRng(20261218);
  const mutants: W3Entry[] = [];
  // M2 上位 6 柱を親に、単体差し替え・2 体差し替え・アイテム衝突解消を自動生成して 8 構築作成
  const plan: { parentIdx: number; swaps: number; label: string }[] = [
    { parentIdx: 2, swaps: 1, label: 'M2クモエイBIG5 1枠自動変異' },
    { parentIdx: 2, swaps: 2, label: 'M2クモエイBIG5 2枠自動変異' },
    { parentIdx: 0, swaps: 1, label: 'M2あまのじゃく 1枠自動変異' },
    { parentIdx: 0, swaps: 2, label: 'M2あまのじゃく 2枠自動変異' },
    { parentIdx: 1, swaps: 1, label: 'M2悪戯心サソリオン 1枠自動変異' },
    { parentIdx: 3, swaps: 1, label: 'M2超高速ムクロ軸 1枠自動変異' },
    { parentIdx: 4, swaps: 1, label: 'M2再生力要塞改 1枠自動変異' },
    { parentIdx: 5, swaps: 1, label: 'M2あまのじゃくクモエイ 1枠自動変異' },
  ];

  for (let idx = 0; idx < plan.length; idx++) {
    const p = plan[idx];
    const base = pillars[p.parentIdx].team.team.map((m) => ({ ...m, moves: [...m.moves] }));
    const swappedTags: string[] = [];
    const usedSlots = new Set<number>();

    for (let s = 0; s < p.swaps; s++) {
      // ランダムな枠に TECH_POOL から種族重複しない候補を注入
      for (let tries = 0; tries < 40; tries++) {
        const slot = Math.floor(rng() * 6);
        if (usedSlots.has(slot)) continue;
        const cand = TECH_POOL[Math.floor(rng() * TECH_POOL.length)];
        const existingSp = new Set(base.map((m, i) => (i === slot ? '' : m.species)));
        if (existingSp.has(cand.member.species)) continue;
        const existingIt = new Set(base.map((m, i) => (i === slot ? '' : m.item)));
        const copy: RankedMember = { ...cand.member, moves: [...cand.member.moves] };
        if (existingIt.has(copy.item)) {
          const freeItem = ALT_ITEMS.find((it) => !existingIt.has(it));
          if (!freeItem) continue;
          copy.item = freeItem;
        }
        const replaced = base[slot].species;
        base[slot] = copy;
        usedSlots.add(slot);
        swappedTags.push(`${replaced}→${cand.tag}`);
        break;
      }
    }
    const id = `w3_e${idx + 1}_mutant`;
    mutants.push({
      id,
      group: 'E_auto_mutant',
      name: `W3-E${idx + 1} 自動変異: ${p.label} (${swappedTags.join(', ')})`,
      hypothesis: `M2柱 ${pillars[p.parentIdx].id} への自動変異 (${swappedTags.join(' / ')})`,
      team: makeTeam(id, `自動変異 ${swappedTags.join('+')}`, base as unknown as [RankedMember, RankedMember, RankedMember, RankedMember, RankedMember, RankedMember]),
    });
  }
  return mutants;
}

function buildWave3Entries(pillars: PillarEntry[]): W3Entry[] {
  const handcrafted: W3Entry[] = [
    // ========================================================================
    // Group A: マジガクモエイ包囲網 ＆ 対 M2 直接カウンター (6 構築)
    // ========================================================================
    {
      id: 'w3_a1_kokuyou_unaware_siege',
      group: 'A_anti_kumoei',
      name: 'W3-A1 天然コクヨウ×鋼妖カガミモリ×威嚇シンカイオウ包囲網',
      hypothesis: '悪岩天然コクヨウ＋鋼妖カガミモリ＋水悪シンカイオウでクモエイ・あまのじゃく・剣舞サソリオンを一括対策',
      team: makeTeam('w3_a1_kokuyou_unaware_siege', 'W3-A1 天然コクヨウ包囲網', [
        M('wall', 'kokuyou', 'unaware', 'battle_vest', 'いじっぱり', 'HA', ['gake_kuzushi', 'yamiyo_mai', 'ooyure', 'dashinuki_attack'], { hp: 244, atk: 124, def: 12, spd: 124, spe: 4 }),
        M('wall', 'kagamimori', 'clear_body', 'moss', 'わんぱく', 'HB', ['isami_mai', 'otenba_rush', 'tetsukabuto_zutsuki', 'hitoyasumi'], { hp: 244, atk: 12, def: 196, spd: 52, spe: 4 }),
        M('pivot', 'shinkaiou', 'intimidate', 'heavy_boots', 'いじっぱり', 'HA', ['sakamaku_taki', 'garigari_kajiri', 'hyouga_otoshi', 'shibuki_dash']),
        M('sweeper', 'akemiko', 'purifying_flame', 'clear_berry', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi'], { hp: 244, def: 188, spa: 28, spd: 20, spe: 28 }),
        M('sweeper', 'shidenka', 'electric_surge', 'one_scarf', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'inazuma_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w3_a2_shinkaiou_dd_fuyugane',
      group: 'A_anti_kumoei',
      name: 'W3-A2 龍舞頑丈顎シンカイオウ×鉄芯フユガネ×天測ホシヨミ',
      hypothesis: '水悪龍舞シンカイオウ＋氷鋼鉄芯フユガネ＋悪超ホシヨミの3枚でクモエイ・ムクロ・あまのじゃくを完封',
      team: makeTeam('w3_a2_shinkaiou_dd_fuyugane', 'W3-A2 龍舞シンカイオウ×鉄芯フユガネ', [
        M('sweeper', 'shinkaiou', 'strong_jaw', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'garigari_kajiri', 'sakamaku_taki', 'shibuki_dash']),
        M('breaker', 'fuyugane', 'iron_core', 'battle_vest', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure'], { hp: 220, atk: 252, def: 4, spd: 28, spe: 4 }),
        M('breaker', 'hoshiyomi', 'tensoku', 'one_scarf', 'おくびょう', 'CS', ['yozora_no_shirube', 'fushigina_katamari', 'yakiharai', 'sutezerifu']),
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi'], { hp: 244, def: 188, spa: 28, spd: 20, spe: 28 }),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w3_a3_hoshiyomi_kagegatana_hunt',
      group: 'A_anti_kumoei',
      name: 'W3-A3 眼鏡ホシヨミ×錆付カゲガタナ×鉄芯フユガネ対クモエイ特化',
      hypothesis: 'M2あまのじゃく軸の隠れMVPカゲガタナ＋眼鏡ホシヨミ＋フユガネでクモエイ軸と悪戯心軸を両方狩る',
      team: makeTeam('w3_a3_hoshiyomi_kagegatana_hunt', 'W3-A3 ホシヨミ×カゲガタナ×フユガネ', [
        M('breaker', 'hoshiyomi', 'tensoku', 'one_glasses', 'おくびょう', 'CS', ['yozora_no_shirube', 'fushigina_katamari', 'yakiharai', 'sutezerifu']),
        M('sweeper', 'kagegatana', 'rust_coat', 'endure_sash', 'ようき', 'AS', ['uraomote_giri', 'kanazuchi_uchi', 'mochimono_otoshi', 'sutezerifu']),
        M('breaker', 'fuyugane', 'iron_core', 'battle_vest', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure']),
        M('wall', 'shimakujira', 'regenerator', 'moss', 'おだやか', 'HD', ['oonami_zabun', 'kusabana_arashi', 'reiki_beam', 'hitoyasumi']),
        M('sweeper', 'akemiko', 'purifying_flame', 'heavy_boots', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w3_a4_sand_kokuyou_borudogu',
      group: 'A_anti_kumoei',
      name: 'W3-A4 砂嵐コクヨウ×砂かきボルドグ×地層チソウリュウ×マジガクモエイ',
      hypothesis: '砂嵐で岩D1.5倍＋砂かきボルドグでクモエイ・シデンカ・ムクロを上から貫きつつ自身もマジガクモエイで砂無効',
      team: makeTeam('w3_a4_sand_kokuyou_borudogu', 'W3-A4 砂嵐コクヨウ×ボルドグ×クモエイ', [
        M('weather', 'kokuyou', 'sand_stream', 'battle_vest', 'いじっぱり', 'HA', ['gake_kuzushi', 'yamiyo_mai', 'ooyure', 'dashinuki_attack']),
        M('sweeper', 'borudogu', 'sand_rush', 'power_orb', 'いじっぱり', 'AS', ['raikou_tosshin', 'ooyure', 'hyouga_otoshi', 'inazuma_gaeri']),
        M('breaker', 'chisouryuu', 'chisou_no_yoroi', 'moss', 'いじっぱり', 'HA', ['ten_ni_noboru_mai', 'ooyure', 'sakeme_no_kiba', 'hitoyasumi']),
        M('wall', 'kagamimori', 'clear_body', 'spike_helmet', 'わんぱく', 'HB', ['isami_mai', 'otenba_rush', 'tetsukabuto_zutsuki', 'hitoyasumi']),
        M('sweeper', 'kumoei', 'magic_guard', 'heavy_boots', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('sweeper', 'akemiko', 'purifying_flame', 'clear_berry', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi']),
      ]),
    },
    {
      id: 'w3_a5_kagamimori_himeikazuchi_core',
      group: 'A_anti_kumoei',
      name: 'W3-A5 鋼妖カガミモリ×蓄電ヒメイカヅチ×威嚇シンカイオウ新サイクル',
      hypothesis: '電妖ヒメイカヅチでシデンカ＆クモエイ＆サカマキ＆ゴウリキを制圧し、カガミモリ×シンカイオウで受け回す',
      team: makeTeam('w3_a5_kagamimori_himeikazuchi_core', 'W3-A5 カガミモリ×ヒメイカヅチ×シンカイオウ', [
        M('pivot', 'himeikazuchi', 'volt_absorb', 'heavy_boots', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'inazuma_gaeri']),
        M('wall', 'kagamimori', 'clear_body', 'moss', 'わんぱく', 'HB', ['isami_mai', 'otenba_rush', 'tetsukabuto_zutsuki', 'hitoyasumi']),
        M('pivot', 'shinkaiou', 'intimidate', 'battle_vest', 'いじっぱり', 'HA', ['sakamaku_taki', 'garigari_kajiri', 'hyouga_otoshi', 'shibuki_dash']),
        M('breaker', 'mukuroryu', 'infiltrator', 'one_glasses', 'おくびょう', 'CS', ['obake_dama', 'hoshifuru_ryuu', 'homura_ibuki', 'hirahira_gaeri']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w3_a6_anti_kumoei_big5_tech',
      group: 'A_anti_kumoei',
      name: 'W3-A6 M2クモエイBIG5対メタ改（フユガネ×カゲガタナ投入）',
      hypothesis: 'M2最高総当たり勝率のクモエイBIG5から対あまのじゃく・ミラーに弱い枠をフユガネ×カゲガタナへ置換',
      team: makeTeam('w3_a6_anti_kumoei_big5_tech', 'W3-A6 クモエイBIG5改（フユガネ×カゲガタナ）', [
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('breaker', 'fuyugane', 'iron_core', 'heavy_boots', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure']),
        M('sweeper', 'kagegatana', 'technician', 'endure_sash', 'ようき', 'AS', ['uraomote_giri', 'kanazuchi_uchi', 'mochimono_otoshi', 'sutezerifu']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
      ]),
    },

    // ========================================================================
    // Group B: S118–S132 超高速 M2 ブレイカー (6 構築)
    // ========================================================================
    {
      id: 'w3_b1_hikarimai_kagurabi_renbuki',
      group: 'B_hyperspeed',
      name: 'W3-B1 見抜く目ヒカリマイ(S132)×マジガカグラビ(S122)×連続技レンブキ(S118)',
      hypothesis: 'クモエイ(S112)・サカマキ(S115)・シデンカ(S116)を全員上から弱点ワンパンする超高速スリーパー3枚軸',
      team: makeTeam('w3_b1_hikarimai_kagurabi_renbuki', 'W3-B1 超高速スリーパー3枚軸', [
        M('sweeper', 'hikarimai', 'tinted_lens', 'one_glasses', 'おくびょう', 'CS', ['ikazuchi_ya', 'bunbun_chorus', 'inazuma_gaeri', 'tsukiakari_hou']),
        M('sweeper', 'kagurabi', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'homura_ibuki', 'tsukiyo_iyashi']),
        M('sweeper', 'renbuki', 'skill_link', 'endure_sash', 'ようき', 'AS', ['tsurara_renda', 'gorengeki', 'iwadama_rensha', 'isami_mai']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
      ]),
    },
    {
      id: 'w3_b2_renbuki_skill_link_break',
      group: 'B_hyperspeed',
      name: 'W3-B2 スキルリンクレンブキ×威嚇シンカイオウ×HB瞑想アケミコ',
      hypothesis: 'S118 氷闘スキルリンク(つらられんだ125＋ごれんげき125)でサソリオンの身代わり・クモエイ・サカマキ・ゴウリキ・バクガンを破壊',
      team: makeTeam('w3_b2_renbuki_skill_link_break', 'W3-B2 スキルリンクレンブキ軸', [
        M('sweeper', 'renbuki', 'skill_link', 'power_orb', 'ようき', 'AS', ['tsurara_renda', 'gorengeki', 'iwadama_rensha', 'isami_mai']),
        M('pivot', 'shinkaiou', 'intimidate', 'battle_vest', 'いじっぱり', 'HA', ['sakamaku_taki', 'garigari_kajiri', 'hyouga_otoshi', 'shibuki_dash']),
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi']),
        M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w3_b3_kagurabi_mg_orb_stan',
      group: 'B_hyperspeed',
      name: 'W3-B3 第2のクモエイ仮説: マジガ珠カグラビ(S122)入り新BIG5改',
      hypothesis: 'マジガクモエイと同じ構造（magic_guard+power_orb+再生）をS122霊妖カグラビに適用し、クモエイ＆あまのじゃく両方を上から狩る',
      team: makeTeam('w3_b3_kagurabi_mg_orb_stan', 'W3-B3 マジガ珠カグラビ新BIG5改', [
        M('sweeper', 'kagurabi', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'homura_ibuki', 'tsukiyo_iyashi']),
        M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
        M('wall', 'enzan', 'mold_breaker', 'moss', 'わんぱく', 'HB', ['hidaruma_tackle', 'hitoyasumi', 'doshin_doshin', 'gacchiri_guard'], { hp: 252, atk: 16, def: 236, spd: 4 }),
      ]),
    },
    {
      id: 'w3_b4_ayatori_taniwatari_darkspeed',
      group: 'B_hyperspeed',
      name: 'W3-B4 悪速2枚（アヤトリS122×石頭タニワタリS120）×マジガカグラビ',
      hypothesis: '悪戯心無効＋エスパー無効の超高速悪2体（虫悪アヤトリ・飛悪タニワタリ）でクモエイ・ヌエガミ・サカマキを総狩り',
      team: makeTeam('w3_b4_ayatori_taniwatari_darkspeed', 'W3-B4 超高速悪2枚軸', [
        M('sweeper', 'ayatori', 'sniper', 'crit_lens', 'ようき', 'AS', ['ookabuto_zuki', 'yamiyo_tsume', 'dashinuki_attack', 'hirahira_gaeri']),
        M('sweeper', 'taniwatari', 'rock_head', 'endure_sash', 'ようき', 'AS', ['hayabusa_otoshi', 'sakatedori', 'dashinuki_attack', 'isami_mai']),
        M('sweeper', 'kagurabi', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'homura_ibuki', 'tsukiyo_iyashi']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
      ]),
    },
    {
      id: 'w3_b5_hikarimai_qd_mukuroryu',
      group: 'B_hyperspeed',
      name: 'W3-B5 蝶舞見抜く目ヒカリマイ×眼鏡ムクロ×スカーフシデンカ超高速改',
      hypothesis: 'W2-5のクモエイ枠を見抜く目蝶舞ヒカリマイへ進化させ、M2全柱への上からの制圧力を極限化',
      team: makeTeam('w3_b5_hikarimai_qd_mukuroryu', 'W3-B5 蝶舞ヒカリマイ×超高速ムクロ', [
        M('sweeper', 'hikarimai', 'tinted_lens', 'endure_sash', 'おくびょう', 'CS', ['habataki_mai', 'ikazuchi_ya', 'bunbun_chorus', 'tsukiakari_hou']),
        M('breaker', 'mukuroryu', 'infiltrator', 'one_glasses', 'おくびょう', 'CS', ['obake_dama', 'hoshifuru_ryuu', 'homura_ibuki', 'hirahira_gaeri'], { hp: 20, def: 4, spa: 236, spd: 4, spe: 244 }),
        M('sweeper', 'shidenka', 'electric_surge', 'one_scarf', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'inazuma_gaeri']),
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w3_b6_kenkadako_kagurabi_blitz',
      group: 'B_hyperspeed',
      name: 'W3-B6 スカイスキンケンカダコ(S130)×マジガカグラビ×鉄芯フユガネ',
      hypothesis: 'S130 飛行スキンまっしぐら＋格闘技でサカマキ・ゴウリキ・サソリオン・アオガネ・バクガンを高速一掃',
      team: makeTeam('w3_b6_kenkadako_kagurabi_blitz', 'W3-B6 スカイスキンケンカダコ軸', [
        M('sweeper', 'kenkadako', 'aerilate', 'endure_sash', 'ようき', 'AS', ['masshigura', 'zenryoku_randa', 'dashinuki_attack', 'isami_mai']),
        M('sweeper', 'kagurabi', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'homura_ibuki', 'tsukiyo_iyashi']),
        M('breaker', 'fuyugane', 'iron_core', 'heavy_boots', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure']),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },

    // ========================================================================
    // Group C: 未開拓高天井ギミック（殻破力持ち・変幻殻破・加速蝶舞・腹太鼓・星集め）(5 構築)
    // ========================================================================
    {
      id: 'w3_c1_nebukuro_shell_smash',
      group: 'C_ceiling_tech',
      name: 'W3-C1 悪戯心ヌエガミ×力持ち殻破ネブクロ(ミハテ)軸',
      hypothesis: '悪戯心捨て台詞ヌエガミの起点から、力持ち＋からをやぶる＋しろいハーブのネブクロ(ミハテ)で全抜き',
      team: makeTeam('w3_c1_nebukuro_shell_smash', 'W3-C1 力持ち殻破ネブクロ軸', [
        M('pivot', 'nuegami', 'prankster', 'heavy_boots', 'おくびょう', 'CS', ['sutezerifu', 'mouichido', 'shibire_nami', 'yamiyo_mai']),
        M('sweeper', 'nebukuro_mihate', 'huge_power', 'white_herb', 'ようき', 'AS', ['kara_yaburi', 'hyouga_otoshi', 'masshigura', 'dosshiri_press']),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
      ]),
    },
    {
      id: 'w3_c2_irodori_protean_smash',
      group: 'C_ceiling_tech',
      name: 'W3-C2 悪戯心ヌエガミ×変幻自在殻破イロドリ×剣舞サソリオン',
      hypothesis: 'S122 変幻自在からをやぶる＋しろいハーブのイロドリで全一致高火力抜き＋剣舞サソリオンの二段積み',
      team: makeTeam('w3_c2_irodori_protean_smash', 'W3-C2 変幻殻破イロドリ×サソリオン', [
        M('pivot', 'nuegami', 'prankster', 'heavy_boots', 'おくびょう', 'CS', ['sutezerifu', 'mouichido', 'shibire_nami', 'yamiyo_mai']),
        M('sweeper', 'irodori', 'protean', 'white_herb', 'おくびょう', 'CS', ['kara_yaburi', 'reiki_beam', 'homura_ibuki', 'ookaze_uzu']),
        M('sweeper', 'sasorion', 'poison_heal', 'poison_orb', 'ようき', 'AS', ['isami_mai', 'ooyure', 'mochimono_otoshi', 'migawari_ningyou']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
      ]),
    },
    {
      id: 'w3_c3_reppuu_speed_boost_qd',
      group: 'C_ceiling_tech',
      name: 'W3-C3 加速蝶舞レップウ×鉄芯フユガネ×HB瞑想アケミコ',
      hypothesis: '加速＋守る＋蝶舞の虫龍レップウがサカマキ・クモエイ・ムクロを1ターン加速から一掃',
      team: makeTeam('w3_c3_reppuu_speed_boost_qd', 'W3-C3 加速蝶舞レップウ軸', [
        M('sweeper', 'reppuu', 'speed_boost', 'endure_sash', 'ひかえめ', 'CS', ['gacchiri_guard', 'habataki_mai', 'bunbun_chorus', 'hoshifuru_ryuu']),
        M('breaker', 'fuyugane', 'iron_core', 'heavy_boots', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure']),
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi']),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w3_c4_nobusuma_belly_drum',
      group: 'C_ceiling_tech',
      name: 'W3-C4 悪戯心ヌエガミ×力持ち腹太鼓ノブスマ×マジガクモエイ',
      hypothesis: '悪戯心起点から悪霊・力持ち・腹太鼓ノブスマの不意打ち＋霊打でクモエイ・ムクロ・オウゴンキを一撃粉砕',
      team: makeTeam('w3_c4_nobusuma_belly_drum', 'W3-C4 力持ち腹太鼓ノブスマ軸', [
        M('pivot', 'nuegami', 'prankster', 'heavy_boots', 'おくびょう', 'CS', ['sutezerifu', 'mouichido', 'shibire_nami', 'yamiyo_mai']),
        M('sweeper', 'nobusuma', 'huge_power', 'full_berry', 'いじっぱり', 'HA', ['ichikabachika', 'dashinuki_attack', 'urameshi_konbou', 'zenryoku_randa']),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
      ]),
    },
    {
      id: 'w3_c5_natsuboshi_houkiboshi',
      group: 'C_ceiling_tech',
      name: 'W3-C5 星集めナツボシ×見抜く目ホウキボシ(氷岩S112)×再生力シマクジラ',
      hypothesis: '炎電ナツボシ(飛/鋼/炎/電/氷/妖/草耐性)＋氷岩見抜く目ホウキボシでクモエイ・サカマキ・アオガネを両断',
      team: makeTeam('w3_c5_natsuboshi_houkiboshi', 'W3-C5 ナツボシ×ホウキボシ軸', [
        M('pivot', 'natsuboshi', 'star_charge', 'heavy_boots', 'ようき', 'AS', ['shibire_nami', 'hidaruma_tackle', 'raika_no_tsuchi', 'inazuma_gaeri']),
        M('sweeper', 'houkiboshi', 'tinted_lens', 'one_scarf', 'おくびょう', 'CS', ['reiki_beam', 'houseki_beam', 'fushigina_katamari', 'yuki_ooarashi']),
        M('wall', 'shimakujira', 'regenerator', 'battle_vest', 'ひかえめ', 'HC', ['oonami_zabun', 'kusabana_arashi', 'reiki_beam', 'daichi_unari']),
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },

    // ========================================================================
    // Group D: 採用 0〜極少のディープスリーパー＆受け攻め要塞 (5 構築)
    // ========================================================================
    {
      id: 'w3_d1_tsukimidango_regen_fortress',
      group: 'D_deep_sleeper',
      name: 'W3-D1 採用0発掘: 再生力ツキミダンゴ×天然コクヨウ×天然ワダツミ超要塞',
      hypothesis: 'H130/D136再生力ツキミダンゴ(霊無効・超半減)＋天然2枚(コクヨウ×ワダツミ)＋マジガカグラビでM2完全要塞化',
      team: makeTeam('w3_d1_tsukimidango_regen_fortress', 'W3-D1 ツキミダンゴ×天然2枚要塞', [
        M('wall', 'tsukimidango', 'regenerator', 'moss', 'おだやか', 'HD', ['fukai_kokyuu', 'fushigina_katamari', 'tsukiakari_hou', 'hitoyasumi'], { hp: 252, def: 108, spd: 148 }),
        M('wall', 'kokuyou', 'unaware', 'battle_vest', 'いじっぱり', 'HA', ['gake_kuzushi', 'yamiyo_mai', 'ooyure', 'dashinuki_attack'], { hp: 244, atk: 124, def: 12, spd: 124, spe: 4 }),
        M('wall', 'wadatsumi', 'unaware', 'heavy_boots', 'わんぱく', 'HB', ['yuge_bakuhatsu', 'dosshiri_press', 'hiebie_kiri', 'hane_tatamu']),
        M('wall', 'shikkui', 'regenerator', 'spike_helmet', 'わんぱく', 'HB', ['urameshi_konbou', 'dosshiri_press', 'yurameku_hidama', 'hitoyasumi']),
        M('sweeper', 'kagurabi', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'homura_ibuki', 'tsukiyo_iyashi']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w3_d2_ginsetsu_snow_trinity',
      group: 'D_deep_sleeper',
      name: 'W3-D2 雪降らしギンセツ×雪かきルリバナ×鉄芯フユガネ極寒メタ',
      hypothesis: '雪B1.5倍＋必中吹雪＆氷妖ルリバナ(S112×2)＋鉄芯フユガネでクモエイ・サカマキ・サソリオン・ムクロを凍滅',
      team: makeTeam('w3_d2_ginsetsu_snow_trinity', 'W3-D2 ギンセツ雪パ対M2', [
        M('weather', 'ginsetsu', 'snow_warning', 'heavy_boots', 'おくびょう', 'CS', ['yuki_ooarashi', 'fushigina_katamari', 'yumeiro_hikari', 'hitoyasumi']),
        M('sweeper', 'ruribana', 'slush_rush', 'power_orb', 'おくびょう', 'CS', ['yuki_ooarashi', 'tsukiakari_hou', 'koori_tsubute', 'sutezerifu']),
        M('breaker', 'fuyugane', 'iron_core', 'battle_vest', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure']),
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w3_d3_harukaze_akitsuyu_ryuugane',
      group: 'D_deep_sleeper',
      name: 'W3-D3 かたがわりハルカゼ×水煙アキツユ×鉄芯リュウガネ580族新軸',
      hypothesis: '未使用だった580〜600族（ハルカゼ・アキツユ・リュウガネ・コクヨウ）の超高種族値グッドスタッフ',
      team: makeTeam('w3_d3_harukaze_akitsuyu_ryuugane', 'W3-D3 580族新グッドスタッフ', [
        M('pivot', 'harukaze', 'first_guard', 'heavy_boots', 'おくびょう', 'CS', ['tsukiakari_hou', 'ookaze_uzu', 'sutezerifu', 'hane_tatamu']),
        M('breaker', 'akitsuyu', 'steam_veil', 'moss', 'おくびょう', 'CS', ['oonami_zabun', 'doku_dango', 'reiki_beam', 'kururin_turn']),
        M('breaker', 'ryuugane', 'iron_core', 'battle_vest', 'ひかえめ', 'HC', ['giniro_beam', 'hoshifuru_ryuu', 'suna_kaminari', 'inazuma_gaeri']),
        M('wall', 'kokuyou', 'unaware', 'spike_helmet', 'わんぱく', 'HB', ['gake_kuzushi', 'yamiyo_mai', 'ooyure', 'ukiishi_wana']),
        M('sweeper', 'ougonki', 'golden_guard', 'covert_cloak', 'ずぶとい', 'HB', ['hisohiso_sakusen', 'kogane_ame', 'obake_dama', 'hitoyasumi']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w3_d4_unryu_pixilate_ryuugane',
      group: 'D_deep_sleeper',
      name: 'W3-D4 妖精の息龍舞ウンリュウ×鉄芯リュウガネ×威嚇シンカイオウ600族軸',
      hypothesis: 'フェアリースキン龍舞まっしぐらウンリュウ＋鉄芯リュウガネ＋威嚇シンカイオウで600族パワーを最大発揮',
      team: makeTeam('w3_d4_unryu_pixilate_ryuugane', 'W3-D4 妖精スキン龍舞ウンリュウ軸', [
        M('sweeper', 'unryu', 'pixilate', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'masshigura', 'ryuu_tosshin', 'hane_tatamu']),
        M('breaker', 'ryuugane', 'iron_core', 'battle_vest', 'ひかえめ', 'HC', ['giniro_beam', 'hoshifuru_ryuu', 'suna_kaminari', 'inazuma_gaeri']),
        M('pivot', 'shinkaiou', 'intimidate', 'heavy_boots', 'いじっぱり', 'HA', ['sakamaku_taki', 'garigari_kajiri', 'hyouga_otoshi', 'shibuki_dash']),
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w3_d5_kuchihate_noroshigami',
      group: 'D_deep_sleeper',
      name: 'W3-D5 採用0〜4発掘: 見抜く目クチハテ×あとおいノロシガミ×カガミモリ',
      hypothesis: '採用0クチハテ(草霊・見抜く目)＋採用4ノロシガミ(炎霊・あとおいS108)＋採用2カガミモリで低採用組の底力を検証',
      team: makeTeam('w3_d5_kuchihate_noroshigami', 'W3-D5 クチハテ×ノロシガミ×カガミモリ', [
        M('breaker', 'kuchihate', 'tinted_lens', 'one_band', 'いじっぱり', 'HA', ['taiboku_otoshi', 'urameshi_konbou', 'uraomote_giri', 'dashinuki_attack']),
        M('breaker', 'noroshigami', 'atooi', 'one_glasses', 'おくびょう', 'CS', ['homura_ibuki', 'obake_dama', 'touki_hadou', 'sutezerifu']),
        M('wall', 'kagamimori', 'clear_body', 'moss', 'わんぱく', 'HB', ['isami_mai', 'otenba_rush', 'tetsukabuto_zutsuki', 'hitoyasumi']),
        M('wall', 'shimakujira', 'regenerator', 'battle_vest', 'ひかえめ', 'HC', ['oonami_zabun', 'kusabana_arashi', 'reiki_beam', 'daichi_unari']),
        M('sweeper', 'shidenka', 'electric_surge', 'one_scarf', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'inazuma_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
  ];

  const ctrls: W3Entry[] = pillars.map((p) => ({
    id: p.id,
    group: 'M2_CTRL',
    name: p.label,
    hypothesis: `M2 均衡柱（シェア ${(p.m2Share * 100).toFixed(1)}%）の基準コントロール`,
    team: p.team,
  }));

  return [...ctrls, ...handcrafted, ...buildAutoMutants(pillars)];
}

// ============================================================================
// 並列バトルランナー（AI4+ 100% フェア）
// ============================================================================
interface Job {
  jobId: number;
  teamA: RankedOpponentTeam;
  teamB: RankedOpponentTeam;
  seed: number;
  swapSide: boolean;
}
interface Res {
  jobId: number;
  scoreA: number;
}

function play(a: RankedOpponentTeam, b: RankedOpponentTeam, seed: number): number {
  const rA = buildSampleRoster(a, (seed ^ 0x1357) >>> 0);
  const rB = buildSampleRoster(b, (seed ^ 0x2468) >>> 0);
  const pA = selectCpuThree(a, rB, (seed ^ 0x1111) >>> 0, 2000).map((m, i) =>
    monsterFromSet(m, 50, 1, ((seed + i * 31) >>> 0) || 1),
  );
  const pB = selectCpuThree(b, rA, (seed ^ 0x2222) >>> 0, 2000).map((m, i) =>
    monsterFromSet(m, 50, 1, ((seed + 100 + i * 37) >>> 0) || 1),
  );
  const res = simulateBattle(pA, pB, {
    levelA: 4,
    levelB: 4,
    maxTurns: 60,
    rng: seededRng(seed || 1),
    battle: {
      previewRoster: [a.team.map((m) => m.species), b.team.map((m) => m.species)],
      noExp: true,
      noPrize: true,
    },
  });
  return res.winner === 0 ? 1 : res.winner === 1 ? 0 : 0.5;
}

if (!isMainThread) {
  const { jobs } = workerData as { jobs: Job[] };
  parentPort!.postMessage(
    jobs.map((j) => ({
      jobId: j.jobId,
      scoreA: j.swapSide ? 1 - play(j.teamB, j.teamA, j.seed) : play(j.teamA, j.teamB, j.seed),
    })),
  );
}

async function runPool(jobs: Job[], nW = 4): Promise<Res[]> {
  const b: Job[][] = Array.from({ length: nW }, () => []);
  jobs.forEach((j, i) => b[i % nW].push(j));
  const parts = await Promise.all(
    b
      .filter((x) => x.length)
      .map(
        (bucket) =>
          new Promise<Res[]>((res, rej) => {
            const w = new Worker(new URL(import.meta.url), {
              workerData: { jobs: bucket },
              execArgv: process.execArgv,
            });
            w.on('message', res);
            w.on('error', rej);
          }),
      ),
  );
  return parts.flat();
}

function wilson(w: number, n: number): { wr: number; lcb: number; ucb: number } {
  const p = w / n;
  const z = 1.96;
  const d = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / d;
  const m = (z * Math.sqrt((p * (1 - p) + (z * z) / (4 * n)) / n)) / d;
  return { wr: p, lcb: Math.max(0, c - m), ucb: Math.min(1, c + m) };
}

function replicator(W: number[][], p0: number[], steps = 700, eta = 0.35): number[] {
  const n = W.length;
  const sum0 = p0.reduce((a, b) => a + b, 0);
  let p = p0.map((x) => x / sum0);
  const avg = new Array<number>(n).fill(0);
  for (let t = 0; t < steps; t++) {
    const fit = W.map((row) => row.reduce((a, v, j) => a + v * p[j], 0));
    const mf = fit.reduce((a, f, i) => a + f * p[i], 0);
    const nx = p.map((pi, i) => pi * Math.exp(eta * (fit[i] - mf)));
    const s = nx.reduce((a, b) => a + b, 0);
    p = nx.map((x) => x / s);
    if (t >= steps / 2) {
      for (let i = 0; i < n; i++) avg[i] += p[i] / (steps / 2);
    }
  }
  return avg;
}

function getM0Apex20(): RankedOpponentTeam[] {
  // M0 上位 20 構築（レーティング降順・一意）
  return [...ALL_RANKED_TEAMS]
    .sort((a, b) => b.rating - a.rating || a.id.localeCompare(b.id))
    .slice(0, 20);
}

// ============================================================================
// メインパイプライン（--validate / --stage 1|2|3 / 全実行）
// ============================================================================
async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const onlyValidate = args.includes('--validate');
  const stageIdx = args.indexOf('--stage');
  const targetStage = stageIdx >= 0 ? Number(args[stageIdx + 1]) : 0;

  const pillars = buildM2Pillars();
  const entries = buildWave3Entries(pillars);
  const apex20 = getM0Apex20();

  const allErrs: string[] = [];
  for (const e of entries) allErrs.push(...validate(e.team));
  if (allErrs.length) {
    console.error('VALIDATION FAILED:\n' + allErrs.join('\n'));
    process.exit(1);
  }
  console.log(`Validated ${entries.length} teams (6 M2 Pillars + 22 Handcrafted + 8 Auto-Mutants): 0 errors.`);
  if (onlyValidate) return;

  let saved: Record<string, any> = {};
  if (fs.existsSync(OUT_PATH)) {
    try {
      saved = JSON.parse(fs.readFileSync(OUT_PATH, 'utf8'));
    } catch {
      saved = {};
    }
  }

  // ---- Stage 1: CRN Screening (36 teams × 50 games = 1,800 battles) ----
  // 対 M2 6 柱 30 戦（各 5 戦・重み付き評価可）＋ 対 M0 Apex 20 構築 20 戦
  if (targetStage === 0 || targetStage === 1) {
    const t0 = Date.now();
    const s1Opps: { kind: 'm2' | 'apex'; oppIdx: number; team: RankedOpponentTeam; weight: number }[] = [];
    // 各 M2 柱 5 戦（計 30 戦）
    pillars.forEach((p, pi) => {
      for (let r = 0; r < 5; r++) s1Opps.push({ kind: 'm2', oppIdx: pi, team: p.team, weight: p.m2Share / 5 });
    });
    // M0 Apex 20 構築 各 1 戦（計 20 戦）
    apex20.forEach((t, ai) => s1Opps.push({ kind: 'apex', oppIdx: ai, team: t, weight: 1 / 20 }));

    const jobs: Job[] = [];
    const meta: { eIdx: number; oIdx: number }[] = [];
    entries.forEach((e, eIdx) => {
      s1Opps.forEach((o, oIdx) => {
        // Common Random Numbers: 全チャレンジャーが同じ相手・同じ乱数・同じ先後で戦う
        jobs.push({
          jobId: jobs.length,
          teamA: e.team,
          teamB: o.team,
          seed: (8100001 + oIdx * 9973) >>> 0,
          swapSide: oIdx % 2 === 1,
        });
        meta.push({ eIdx, oIdx });
      });
    });

    console.log(`[Wave 3 Stage 1] CRN Screening: ${entries.length} teams × ${s1Opps.length} games = ${jobs.length} AI4+ battles...`);
    const results = await runPool(jobs);
    const stats = entries.map((e) => ({
      id: e.id,
      group: e.group,
      name: e.name,
      hypothesis: e.hypothesis,
      allW: 0,
      allG: 0,
      m2W: 0,
      m2G: 0,
      m2Weighted: 0,
      apexW: 0,
      apexG: 0,
      vsPillarW: new Array<number>(6).fill(0),
      vsPillarG: new Array<number>(6).fill(0),
    }));

    for (const r of results) {
      const { eIdx, oIdx } = meta[r.jobId];
      const o = s1Opps[oIdx];
      const st = stats[eIdx];
      st.allW += r.scoreA;
      st.allG += 1;
      if (o.kind === 'm2') {
        st.m2W += r.scoreA;
        st.m2G += 1;
        st.m2Weighted += r.scoreA * o.weight;
        st.vsPillarW[o.oppIdx] += r.scoreA;
        st.vsPillarG[o.oppIdx] += 1;
      } else {
        st.apexW += r.scoreA;
        st.apexG += 1;
      }
    }

    const s1Rows = stats
      .map((st) => {
        const ciAll = wilson(st.allW, st.allG);
        const ciM2 = wilson(st.m2W, st.m2G);
        return {
          ...st,
          allWr: ciAll.wr,
          allLcb: ciAll.lcb,
          m2Wr: ciM2.wr,
          m2Lcb: ciM2.lcb,
          apexWr: st.apexW / st.apexG,
          vsKumoei: st.vsPillarW[2] / st.vsPillarG[2],
          vsContrary: st.vsPillarW[0] / st.vsPillarG[0],
        };
      })
      .sort((a, b) => b.allLcb - a.allLcb || b.m2Weighted - a.m2Weighted);

    console.log(`\n=== Wave 3 Stage 1 Result (${((Date.now() - t0) / 1000).toFixed(1)}s) ===`);
    for (const r of s1Rows) {
      console.log(
        `  [${r.group.padEnd(14)}] All ${(r.allWr * 100).toFixed(1).padStart(5)}% (LCB ${(r.allLcb * 100).toFixed(1).padStart(4)}%) | M2wt ${(r.m2Weighted * 100).toFixed(1).padStart(5)}% | Apex ${(r.apexWr * 100).toFixed(1).padStart(5)}% | vsCont ${(r.vsContrary * 100).toFixed(0).padStart(3)}% vsKumo ${(r.vsKumoei * 100).toFixed(0).padStart(3)}% | ${r.name}`,
      );
    }

    // 選抜: チャレンジャー上位 12 種（LCB 順）＋ 対M2加重 54% 以上の対M2スペシャリスト枠
    const topLcb = s1Rows.filter((r) => r.group !== 'M2_CTRL').slice(0, 12).map((r) => r.id);
    const m2Specs = s1Rows.filter((r) => r.group !== 'M2_CTRL' && r.m2Weighted >= 0.54 && !topLcb.includes(r.id)).map((r) => r.id);
    const topChallengers = [...topLcb, ...m2Specs];
    saved.stage1 = { timestamp: new Date().toISOString(), rows: s1Rows, finalists: topChallengers };
    fs.writeFileSync(OUT_PATH, JSON.stringify(saved, null, 2), 'utf8');
    console.log(`Stage 1 saved. Finalists (${topChallengers.length}): ${topChallengers.join(', ')}`);
  }

  // ---- Stage 2: Independent Out-of-Sample Confirmation (finalists + 6 M2 pillars × 200 fresh games) ----
  if (targetStage === 0 || targetStage === 2) {
    if (!saved.stage1?.rows) throw new Error('Run Stage 1 first!');
    const s1Ch = saved.stage1.rows.filter((r: any) => r.group !== 'M2_CTRL');
    const topLcbIds = s1Ch.slice(0, 12).map((r: any) => r.id);
    const m2SpecIds = s1Ch.filter((r: any) => r.m2Weighted >= 0.54 && !topLcbIds.includes(r.id)).map((r: any) => r.id);
    const finalistIds = new Set<string>([...pillars.map((p) => p.id), ...topLcbIds, ...m2SpecIds]);
    const finalists = entries.filter((e) => finalistIds.has(e.id));
    const s1ById = new Map<string, any>(saved.stage1.rows.map((r: any) => [r.id, r]));

    const t0 = Date.now();
    // 対 M2 6 柱 各 20 戦 (= 120 戦) ＋ 対 M0 Apex 20 構築 各 4 戦 (= 80 戦) ＝ 計 200 戦・完全新規シード・先後均等
    const jobs: Job[] = [];
    const meta: { fIdx: number; kind: 'm2' | 'apex'; oppIdx: number }[] = [];
    finalists.forEach((f, fIdx) => {
      pillars.forEach((p, pi) => {
        for (let r = 0; r < 20; r++) {
          jobs.push({
            jobId: jobs.length,
            teamA: f.team,
            teamB: p.team,
            seed: (9200003 + fIdx * 100003 + pi * 7919 + r * 3571) >>> 0,
            swapSide: r % 2 === 1,
          });
          meta.push({ fIdx, kind: 'm2', oppIdx: pi });
        }
      });
      apex20.forEach((a, ai) => {
        for (let r = 0; r < 4; r++) {
          jobs.push({
            jobId: jobs.length,
            teamA: f.team,
            teamB: a,
            seed: (9500009 + fIdx * 100019 + ai * 6133 + r * 2741) >>> 0,
            swapSide: r % 2 === 1,
          });
          meta.push({ fIdx, kind: 'apex', oppIdx: ai });
        }
      });
    });

    console.log(`\n[Wave 3 Stage 2] Out-of-Sample Confirmation: ${finalists.length} teams × 200 fresh games = ${jobs.length} AI4+ battles...`);
    const results = await runPool(jobs);
    const stats = finalists.map((f) => ({
      id: f.id,
      group: f.group,
      name: f.name,
      allW: 0,
      allG: 0,
      m2W: 0,
      m2G: 0,
      apexW: 0,
      apexG: 0,
      vsPillarW: new Array<number>(6).fill(0),
      vsPillarG: new Array<number>(6).fill(0),
      vsApexW: new Array<number>(20).fill(0),
      vsApexG: new Array<number>(20).fill(0),
    }));

    for (const r of results) {
      const { fIdx, kind, oppIdx } = meta[r.jobId];
      const st = stats[fIdx];
      st.allW += r.scoreA;
      st.allG += 1;
      if (kind === 'm2') {
        st.m2W += r.scoreA;
        st.m2G += 1;
        st.vsPillarW[oppIdx] += r.scoreA;
        st.vsPillarG[oppIdx] += 1;
      } else {
        st.apexW += r.scoreA;
        st.apexG += 1;
        st.vsApexW[oppIdx] += r.scoreA;
        st.vsApexG[oppIdx] += 1;
      }
    }

    const s2Rows = stats
      .map((st) => {
        const ciAll = wilson(st.allW, st.allG);
        const ciM2 = wilson(st.m2W, st.m2G);
        const ciApex = wilson(st.apexW, st.apexG);
        const m2Weighted = pillars.reduce((acc, p, pi) => acc + p.m2Share * (st.vsPillarW[pi] / st.vsPillarG[pi]), 0);
        const badApex = st.vsApexW.filter((w, i) => w / st.vsApexG[i] <= 0.25).length;
        const s1 = s1ById.get(st.id);
        const s1Wr = s1 ? s1.allWr : 0;
        const delta = ciAll.wr - s1Wr;
        // 厳格昇格ゲート（まぐれ排除 ＋ 対M2実力 ＋ 対Apex基礎力）
        const promoted =
          st.group !== 'M2_CTRL' &&
          ciAll.lcb >= 0.53 &&
          (m2Weighted >= 0.50 || ciM2.wr >= 0.52) &&
          ciApex.wr >= 0.55 &&
          badApex <= 5;
        return {
          id: st.id,
          group: st.group,
          name: st.name,
          promoted,
          s1Wr,
          allWr: ciAll.wr,
          allLcb: ciAll.lcb,
          allUcb: ciAll.ucb,
          delta,
          m2Wr: ciM2.wr,
          m2Lcb: ciM2.lcb,
          m2Weighted,
          apexWr: ciApex.wr,
          apexLcb: ciApex.lcb,
          badApex,
          vsPillars: pillars.map((_, pi) => st.vsPillarW[pi] / st.vsPillarG[pi]),
        };
      })
      .sort((a, b) => b.m2Weighted - a.m2Weighted || b.allLcb - a.allLcb);

    console.log(`\n=== Wave 3 Stage 2 Result (${((Date.now() - t0) / 1000).toFixed(1)}s) ===`);
    for (const r of s2Rows) {
      const tag = r.group === 'M2_CTRL' ? 'CTRL' : r.promoted ? 'PASS' : 'FAIL';
      console.log(
        `  [${tag}] M2wt ${(r.m2Weighted * 100).toFixed(1).padStart(5)}% (M2 ${(r.m2Wr * 100).toFixed(1).padStart(5)}%) | All ${(r.allWr * 100).toFixed(1).padStart(5)}% [${(r.allLcb * 100).toFixed(1)}-${(r.allUcb * 100).toFixed(1)}%] | Apex ${(r.apexWr * 100).toFixed(1).padStart(5)}% (Bad ${r.badApex}) | S1→S2 ${(r.delta >= 0 ? '+' : '') + (r.delta * 100).toFixed(1)}% | vsCont ${(r.vsPillars[0] * 100).toFixed(0).padStart(3)}% vsPrk ${(r.vsPillars[1] * 100).toFixed(0).padStart(3)}% vsKumo ${(r.vsPillars[2] * 100).toFixed(0).padStart(3)}% | ${r.name}`,
      );
    }

    let promotedIds = s2Rows.filter((r) => r.promoted).map((r) => r.id);
    // もし厳格ゲート通過が 4 未満なら、検証用に M2wt 上位 6 チャレンジャーを Stage 3 総当たりへ（レポートでゲート通過と区別して明記）
    const stage3ChallengerIds =
      promotedIds.length >= 4
        ? promotedIds.slice(0, 8)
        : s2Rows.filter((r) => r.group !== 'M2_CTRL').slice(0, 6).map((r) => r.id);

    saved.stage2 = { timestamp: new Date().toISOString(), rows: s2Rows, promotedIds, stage3ChallengerIds };
    fs.writeFileSync(OUT_PATH, JSON.stringify(saved, null, 2), 'utf8');
    console.log(`Stage 2 saved. Promoted (${promotedIds.length}): ${promotedIds.join(', ')}`);
  }

  // ---- Stage 3: Full Round-Robin & M2 → M3 Replicator Dynamics ----
  if (targetStage === 0 || targetStage === 3) {
    if (!saved.stage2?.stage3ChallengerIds) throw new Error('Run Stage 2 first!');
    const byId = new Map(entries.map((e) => [e.id, e]));
    const chIds: string[] = saved.stage2.stage3ChallengerIds;
    const promotedSet = new Set<string>(saved.stage2.promotedIds ?? []);

    const league = [
      ...pillars.map((p) => ({
        id: p.id,
        label: p.label,
        group: 'M2_CTRL',
        isW3: false,
        gatePassed: false,
        initShare: p.m2Share * 0.92,
        team: p.team,
      })),
      ...chIds.map((id) => {
        const e = byId.get(id)!;
        return {
          id: e.id,
          label: `[W3] ${e.name}`,
          group: e.group,
          isW3: true,
          gatePassed: promotedSet.has(id),
          initShare: 0.08 / chIds.length,
          team: e.team,
        };
      }),
    ];

    const n = league.length;
    const reps = 20; // 各ペア 20 戦（先後 10 戦ずつ・Stage 1/2 と完全独立シード）
    const jobs: Job[] = [];
    const meta: { i: number; j: number }[] = [];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        for (let r = 0; r < reps; r++) {
          jobs.push({
            jobId: jobs.length,
            teamA: league[i].team,
            teamB: league[j].team,
            seed: (9800001 + i * 12007 + j * 5113 + r * 8623) >>> 0,
            swapSide: r % 2 === 1,
          });
          meta.push({ i, j });
        }
      }
    }

    const t0 = Date.now();
    console.log(`\n[Wave 3 Stage 3] Full Round-Robin (M2 → M3): ${n} teams (6 M2 Pillars + ${chIds.length} Wave-3 Challengers) × ${reps} games/pair = ${jobs.length} AI4+ battles...`);
    const results = await runPool(jobs);
    const wSum = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const gCnt = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (const r of results) {
      const { i, j } = meta[r.jobId];
      wSum[i][j] += r.scoreA;
      gCnt[i][j] += 1;
      wSum[j][i] += 1 - r.scoreA;
      gCnt[j][i] += 1;
    }
    const W = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? 0.5 : wSum[i][j] / gCnt[i][j])),
    );
    const eq = replicator(W, league.map((l) => l.initShare), 800, 0.35);

    const s3Rows = league
      .map((l, i) => {
        let allW = 0,
          allG = 0,
          m2W = 0,
          m2G = 0;
        for (let j = 0; j < n; j++) {
          if (i === j) continue;
          allW += wSum[i][j];
          allG += gCnt[i][j];
          if (!league[j].isW3) {
            m2W += wSum[i][j];
            m2G += gCnt[i][j];
          }
        }
        const m2Weighted = pillars.reduce((acc, p, pi) => acc + p.m2Share * W[i][pi], 0);
        const ciM2 = wilson(m2W, m2G);
        return {
          id: l.id,
          label: l.label,
          group: l.group,
          isW3: l.isW3,
          gatePassed: l.gatePassed,
          initShare: l.initShare,
          eqShare: eq[i],
          rrWr: allW / allG,
          m2Weighted,
          vsM2Wr: ciM2.wr,
          vsM2Lcb: ciM2.lcb,
          vsContrary: W[i][0],
          vsPrankster: W[i][1],
          vsKumoeiBig5: W[i][2],
          vsMukuro: W[i][3],
        };
      })
      .sort((a, b) => b.eqShare - a.eqShare || b.rrWr - a.rrWr);

    console.log(`\n=== Wave 3 Stage 3 Meta-Rotation (M2 → M3, ${((Date.now() - t0) / 1000).toFixed(1)}s) ===`);
    for (const r of s3Rows) {
      console.log(
        `  Share ${(r.initShare * 100).toFixed(1).padStart(4)}%→${(r.eqShare * 100).toFixed(1).padStart(4)}% | RR ${(r.rrWr * 100).toFixed(1).padStart(5)}% | M2wt ${(r.m2Weighted * 100).toFixed(1).padStart(5)}% | vsCont ${(r.vsContrary * 100).toFixed(0).padStart(3)}% vsPrk ${(r.vsPrankster * 100).toFixed(0).padStart(3)}% vsKumo ${(r.vsKumoeiBig5 * 100).toFixed(0).padStart(3)}% vsMuku ${(r.vsMukuro * 100).toFixed(0).padStart(3)}% | ${r.label}`,
      );
    }
    const w3Share = s3Rows.filter((r) => r.isW3).reduce((a, r) => a + r.eqShare, 0);
    console.log(`\n>>> Total Wave 3 Share Shift (M2 → M3): 8.0% → ${(w3Share * 100).toFixed(1)}%`);

    saved.stage3 = {
      timestamp: new Date().toISOString(),
      rows: s3Rows,
      W,
      league: league.map((l) => ({ id: l.id, label: l.label, group: l.group, isW3: l.isW3 })),
      w3TotalShare: w3Share,
    };
    fs.writeFileSync(OUT_PATH, JSON.stringify(saved, null, 2), 'utf8');
    console.log(`Saved full Wave 3 results to ${OUT_PATH}`);
  }

  // ---- Stage 4: High-Precision 50-game/pair Verification + 500x Beta-Bootstrap (Top 7 M3 Contenders) ----
  if (targetStage === 4) {
    if (!saved.stage3?.rows) throw new Error('Run Stage 3 first!');
    const byId = new Map(entries.map((e) => [e.id, e]));
    const top7Ids = [
      'm2_contrary_sniper',
      'm2_contrary_kumoei',
      'm2_kumoei_big5',
      'm2_prankster_sasorion',
      'w3_a2_shinkaiou_dd_fuyugane',
      'w3_c4_nobusuma_belly_drum',
      'w3_b4_ayatori_taniwatari_darkspeed',
    ];
    const league = top7Ids.map((id) => {
      const e = byId.get(id)!;
      const isW3 = e.group !== 'M2_CTRL';
      const p = pillars.find((x) => x.id === id);
      return {
        id,
        label: isW3 ? `[W3] ${e.name}` : e.name,
        group: e.group,
        isW3,
        initShare: isW3 ? 0.08 / 3 : (p?.m2Share ?? 0.2) * 0.92,
        team: e.team,
      };
    });
    const n = league.length;
    const reps = 50; // 各ペア 50 戦（先後 25 戦ずつ・完全独立シード = 1,050 戦）
    const jobs: Job[] = [];
    const meta: { i: number; j: number }[] = [];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        for (let r = 0; r < reps; r++) {
          jobs.push({
            jobId: jobs.length,
            teamA: league[i].team,
            teamB: league[j].team,
            seed: (9910003 + i * 17011 + j * 7001 + r * 4999) >>> 0,
            swapSide: r % 2 === 1,
          });
          meta.push({ i, j });
        }
      }
    }
    const t0 = Date.now();
    console.log(`\n[Wave 3 Stage 4] High-Precision Confirmation: ${n} finalists × ${reps} games/pair = ${jobs.length} fresh AI4+ battles...`);
    const results = await runPool(jobs);
    const wSum = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const gCnt = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (const r of results) {
      const { i, j } = meta[r.jobId];
      wSum[i][j] += r.scoreA;
      gCnt[i][j] += 1;
      wSum[j][i] += 1 - r.scoreA;
      gCnt[j][i] += 1;
    }
    const W = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? 0.5 : wSum[i][j] / gCnt[i][j])),
    );
    const initP = league.map((l) => l.initShare);
    const eq = replicator(W, initP, 1000, 0.3);

    // 500x Beta-posterior bootstrap
    const brng = seededRng(20261219);
    const randNorm = () => Math.sqrt(-2 * Math.log(Math.max(1e-12, brng()))) * Math.cos(2 * Math.PI * brng());
    const randGamma = (a: number): number => {
      if (a < 1) return randGamma(a + 1) * Math.pow(Math.max(1e-12, brng()), 1 / a);
      const d = a - 1 / 3;
      const c = 1 / Math.sqrt(9 * d);
      while (true) {
        let x = 0, v = 0;
        do { x = randNorm(); v = 1 + c * x; } while (v <= 0);
        v = v * v * v;
        const u = brng();
        if (u < 1 - 0.0331 * x * x * x * x) return d * v;
        if (Math.log(Math.max(1e-12, u)) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
      }
    };
    const randBeta = (a: number, b: number) => { const x = randGamma(a); return x / (x + randGamma(b)); };
    const samples: number[][] = Array.from({ length: n }, () => []);
    for (let b = 0; b < 500; b++) {
      const Mb = Array.from({ length: n }, () => new Array<number>(n).fill(0.5));
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const p = randBeta(wSum[i][j] + 0.5, gCnt[i][j] - wSum[i][j] + 0.5);
          Mb[i][j] = p;
          Mb[j][i] = 1 - p;
        }
      }
      const eqB = replicator(Mb, initP, 600, 0.3);
      eqB.forEach((v, i) => samples[i].push(v));
    }

    const s4Rows = league
      .map((l, i) => {
        let allW = 0, allG = 0;
        for (let j = 0; j < n; j++) { if (i !== j) { allW += wSum[i][j]; allG += gCnt[i][j]; } }
        const ci = wilson(allW, allG);
        const arr = [...samples[i]].sort((a, b) => a - b);
        const bootMean = arr.reduce((a, b) => a + b, 0) / arr.length;
        const bootP10 = arr[Math.floor(arr.length * 0.1)];
        const bootMed = arr[Math.floor(arr.length * 0.5)];
        const bootP90 = arr[Math.floor(arr.length * 0.9)];
        const pGe5 = arr.filter((x) => x >= 0.05).length / arr.length;
        return {
          id: l.id,
          label: l.label,
          isW3: l.isW3,
          pointShare: eq[i],
          bootMean,
          bootP10,
          bootMed,
          bootP90,
          pGe5,
          rrWr: ci.wr,
          rrLcb: ci.lcb,
          rrUcb: ci.ucb,
          matchups: W[i],
        };
      })
      .sort((a, b) => b.bootMean - a.bootMean);

    console.log(`\n=== Wave 3 Stage 4 High-Precision M3 Equilibrium (${((Date.now() - t0) / 1000).toFixed(1)}s, 50g/pair + 500x Beta-Bootstrap) ===`);
    for (const r of s4Rows) {
      console.log(
        `  BootMean ${(r.bootMean * 100).toFixed(1).padStart(4)}% [10-90%: ${(r.bootP10 * 100).toFixed(1).padStart(4)}-${(r.bootP90 * 100).toFixed(1).padStart(4)}%] (Pt ${(r.pointShare * 100).toFixed(1).padStart(4)}%, P>=5% ${(r.pGe5 * 100).toFixed(0).padStart(3)}%) | RR ${(r.rrWr * 100).toFixed(1).padStart(5)}% [${(r.rrLcb * 100).toFixed(1)}-${(r.rrUcb * 100).toFixed(1)}%] | ${r.label}`,
      );
    }
    console.log('\n7x7 50-game/pair Matrix:');
    const hdr = league.map((l, i) => `${i}:${l.id.replace(/^m2_|^w3_/, '').slice(0, 6)}`.padStart(9)).join('');
    console.log('              ' + hdr);
    for (let i = 0; i < n; i++) {
      console.log(`${i}:${league[i].id.replace(/^m2_|^w3_/, '').slice(0, 11)}`.padEnd(14) + W[i].map((v) => `${(v * 100).toFixed(0)}%`.padStart(9)).join(''));
    }

    saved.stage4 = {
      timestamp: new Date().toISOString(),
      rows: s4Rows,
      W,
      league: league.map((l) => ({ id: l.id, label: l.label, isW3: l.isW3 })),
    };
    fs.writeFileSync(OUT_PATH, JSON.stringify(saved, null, 2), 'utf8');
    console.log(`Saved Stage 4 high-precision results to ${OUT_PATH}`);
  }
}

if (isMainThread) void main();
