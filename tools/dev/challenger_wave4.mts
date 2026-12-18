/**
 * Wave 4: M3 5極均衡（W2-6 31.8% / W3-A2 28.5% / W1 ヌエガミ×サソリオン 23.0% / W1 クモエイBIG5 8.7% / M0 あまのじゃく 7.9%）
 * に対する「高度メタ研究（対 M3 二正面包囲網 ＋ M3 柱の微細最適化 ＋ 3世代進化的エリート 8 構築）」の厳格検証（M3 → M4）
 *
 * プロトコル（Winner's Curse & 標本揺らぎを二重排除）:
 *  - Stage 1 (共通乱数スクリーニング): 5 M3 柱 ＋ 16 手設計 Wave4 ＋ 8 進化的エリート ＝ 全 29 構築 × 60 戦
 *    （対 M3 5 柱 各 8 戦＝40 戦・重み付き評価 ＋ 対 M0 Apex 20 戦）= 1,740 戦
 *  - Stage 2 (完全独立 Out-of-Sample 本試験): 選抜 12 チャレンジャー ＋ 5 M3 柱 ＝ 17 構築 × 完全新規シード 200 戦
 *    （対 M3 5 柱 各 24 戦＝120 戦 ＋ 対 M0 Apex 80 戦・先後均等）= 3,400 戦（S1→S2 回帰幅を明示）
 *  - Stage 3 (高精度 50 戦/組 総当たり ＆ 1,000 回 Beta 事後ブートストラップ):
 *    5 M3 柱 ＋ Stage 2 対 M3 上位 5 チャレンジャー ＝ 10 構築 × 各ペア 50 戦（先後 25 戦ずつ・完全独立シード）= 2,250 戦
 *    → M3 → M4 の均衡シェア（10–90% 信頼区間 ＆ 定着確率 P>=5%）を高精度確定
 *
 * 使い方:
 *   npx tsx tools/dev/challenger_wave4.mts --validate
 *   npx tsx tools/dev/challenger_wave4.mts --stage 1
 *   npx tsx tools/dev/challenger_wave4.mts --stage 2
 *   npx tsx tools/dev/challenger_wave4.mts --stage 3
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

const ELITES_IN =
  '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/3a85f5e1-069c-4aab-8a7c-dfad7d1f53a2/scratch/evo_wave4_elites.json';
const OUT_PATH =
  '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/3a85f5e1-069c-4aab-8a7c-dfad7d1f53a2/scratch/challenger_wave4_results.json';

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
    cls: 'Wave4チャレンジャー',
    name: id,
    archetype,
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 2050,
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
      if (!MOVES[mv] || (!learnable.has(mv) && !canLearnTm(sp, mv))) errs.push(`${t.id}: mv ${m.species}:${mv}`);
    }
    const evs = resolveSetEvs(m);
    const vals = [evs.hp ?? 0, evs.atk ?? 0, evs.def ?? 0, evs.spa ?? 0, evs.spd ?? 0, evs.spe ?? 0];
    if (vals.some((v) => v < 0 || v > 252) || vals.reduce((a, b) => a + b, 0) > 510) errs.push(`${t.id}: ev ${m.species}`);
  }
  return errs;
}

interface PillarEntry { id: string; label: string; m3Share: number; team: RankedOpponentTeam; }

function buildM3Pillars(): PillarEntry[] {
  const byId = new Map(ALL_RANKED_TEAMS.map((t) => [t.id, t]));
  return [
    {
      id: 'm3_w2_6_contrary_kumoei',
      label: '[M3 31.8%] W2-6 あまのじゃく二枚×マジガクモエイ×バクガン',
      m3Share: 0.318,
      team: makeTeam('m3_w2_6_contrary_kumoei', 'W2-6 あまのじゃく×クモエイ', [
        M('breaker', 'sakamaki', 'contrary', 'wise_glasses', 'ひかえめ', 'HC', ['hidamari_hou', 'homura_ibuki', 'hoshifuru_ryuu', 'kusabana_arashi'], { hp: 252, def: 52, spa: 156, spd: 48 }),
        M('sweeper', 'gouriki', 'contrary', 'resist_fairy', 'ようき', 'AS', ['zenryoku_randa', 'gyakufuu_kairiki', 'ukiishi_wana', 'dashinuki_attack'], { hp: 12, atk: 244, def: 4, spd: 4, spe: 244 }),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
      ]),
    },
    {
      id: 'm3_w3_a2_shinkaiou_fuyugane',
      label: '[M3 28.5%] W3-A2 龍舞頑丈顎シンカイオウ×鉄芯フユガネ×天測ホシヨミ',
      m3Share: 0.285,
      team: makeTeam('m3_w3_a2_shinkaiou_fuyugane', 'W3-A2 龍舞シンカイオウ×鉄芯フユガネ', [
        M('sweeper', 'shinkaiou', 'strong_jaw', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'garigari_kajiri', 'sakamaku_taki', 'shibuki_dash']),
        M('breaker', 'fuyugane', 'iron_core', 'battle_vest', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure'], { hp: 220, atk: 252, def: 4, spd: 28, spe: 4 }),
        M('breaker', 'hoshiyomi', 'tensoku', 'one_scarf', 'おくびょう', 'CS', ['yozora_no_shirube', 'fushigina_katamari', 'yakiharai', 'sutezerifu']),
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi'], { hp: 244, def: 188, spa: 28, spd: 20, spe: 28 }),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'm3_w1_prankster_sasorion',
      label: '[M3 23.0%] W1 悪戯心ヌエガミ×剣舞サソリオン',
      m3Share: 0.230,
      team: makeTeam('m3_w1_prankster_sasorion', 'W1 悪戯心ヌエガミ×剣舞サソリオン', [
        M('pivot', 'nuegami', 'prankster', 'heavy_boots', 'おくびょう', 'CS', ['sutezerifu', 'mouichido', 'shibire_nami', 'yamiyo_mai']),
        M('sweeper', 'sasorion', 'poison_heal', 'poison_orb', 'ようき', 'AS', ['isami_mai', 'ooyure', 'mochimono_otoshi', 'migawari_ningyou']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
        M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
      ]),
    },
    {
      id: 'm3_w1_kumoei_big5',
      label: '[M3  8.7%] W1 マジガクモエイ入り新BIG5改',
      m3Share: 0.087,
      team: makeTeam('m3_w1_kumoei_big5', 'W1 マジガクモエイ新BIG5改', [
        M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
        M('wall', 'enzan', 'mold_breaker', 'moss', 'わんぱく', 'HB', ['hidaruma_tackle', 'hitoyasumi', 'doshin_doshin', 'gacchiri_guard'], { hp: 252, atk: 16, def: 236, spd: 4 }),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
      ]),
    },
    {
      id: 'm3_m0_contrary_sniper',
      label: '[M3  7.9%] M0/M1 あまのじゃく二枚看板×スナイパー',
      m3Share: 0.079,
      team: { ...byId.get('sample_contrary_sniper')!, id: 'm3_m0_contrary_sniper' },
    },
  ];
}

interface W4Entry {
  id: string;
  group: 'M3_CTRL' | 'W4A_dual_counter' | 'W4B_w26_micro' | 'W4C_a2_micro' | 'W4D_prank_micro' | 'W4E_evo_elite';
  name: string;
  hypothesis: string;
  team: RankedOpponentTeam;
}

function buildWave4Entries(pillars: PillarEntry[]): W4Entry[] {
  const handcrafted: W4Entry[] = [
    // ========================================================================
    // W4-A: 対 M3 二正面（W2-6 ＋ W3-A2 両撃破）新規コア構築 (5 構築)
    // ========================================================================
    {
      id: 'w4_a1_tsuchihime_oboromusha_dual',
      group: 'W4A_dual_counter',
      name: 'W4-A1 硬爪ツチヒメ×型破りオボロムシャ×再生力トリカブ二正面包囲',
      hypothesis: 'M3主力14種中11種に弱点を突く地妖ツチヒメ＋型破りオボロムシャ＋再生力悪毒トリカブでW2-6とW3-A2を両面制圧',
      team: makeTeam('w4_a1_tsuchihime_oboromusha_dual', 'W4-A1 ツチヒメ×オボロ×トリカブ', [
        M('breaker', 'tsuchihime', 'tough_claws', 'one_band', 'ようき', 'AS', ['otenba_rush', 'ooyure', 'hyouga_otoshi', 'hidaruma_tackle']),
        M('sweeper', 'oboromusha', 'mold_breaker', 'one_scarf', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'uraomote_giri', 'sutezerifu']),
        M('pivot', 'torikabu', 'regenerator', 'heavy_boots', 'わんぱく', 'HB', ['sutezerifu', 'yurameku_hidama', 'sakatedori', 'doku_oonadare']),
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi'], { hp: 244, def: 188, spa: 28, spd: 20, spe: 28 }),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w4_a2_triple_regen_golden_control',
      group: 'W4A_dual_counter',
      name: 'W4-A2 再生力トリカブ×再生力ツチヒメ×天然ワダツミ×黄金オウゴンキ超制御',
      hypothesis: '悪戯心完全無効オウゴンキ＋再生力2枚＋天然ワダツミ＋マジガクモエイでM3全3柱の攻めを受け潰す',
      team: makeTeam('w4_a2_triple_regen_golden_control', 'W4-A2 再生力×天然×黄金超制御', [
        M('pivot', 'torikabu', 'regenerator', 'heavy_boots', 'わんぱく', 'HB', ['sutezerifu', 'yurameku_hidama', 'sakatedori', 'doku_oonadare']),
        M('pivot', 'tsuchihime', 'regenerator', 'battle_vest', 'いじっぱり', 'HA', ['otenba_rush', 'ooyure', 'hyouga_otoshi', 'hidaruma_tackle'], { hp: 220, atk: 236, def: 20, spd: 28, spe: 4 }),
        M('wall', 'wadatsumi', 'unaware', 'spike_helmet', 'わんぱく', 'HB', ['yuge_bakuhatsu', 'dosshiri_press', 'hiebie_kiri', 'hane_tatamu']),
        M('sweeper', 'ougonki', 'golden_guard', 'moss', 'ずぶとい', 'HB', ['hisohiso_sakusen', 'kogane_ame', 'obake_dama', 'hitoyasumi'], { hp: 244, def: 188, spa: 28, spd: 36, spe: 12 }),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w4_a3_mahoroba_psychic_lock',
      group: 'W4A_dual_counter',
      name: 'W4-A3 サイコフィールドマホロバ×天測ホシヨミ×型破りオボロムシャ先制封じ',
      hypothesis: 'サイコフィールドで悪戯心・アクジェ・氷礫・不意打ち・グラスラを全封鎖し、ホシヨミとオボロムシャで貫通',
      team: makeTeam('w4_a3_mahoroba_psychic_lock', 'W4-A3 マホロバ先制封じ軸', [
        M('breaker', 'mahoroba', 'psychic_surge', 'battle_vest', 'ひかえめ', 'HC', ['yume_hadou', 'kogane_ame', 'tsukiakari_hou', 'giniro_beam']),
        M('breaker', 'hoshiyomi', 'tensoku', 'one_scarf', 'おくびょう', 'CS', ['yozora_no_shirube', 'fushigina_katamari', 'yakiharai', 'sutezerifu']),
        M('sweeper', 'oboromusha', 'mold_breaker', 'one_band', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'uraomote_giri', 'shinobiyori']),
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi']),
        M('sweeper', 'gurenou', 'multiscale', 'heavy_boots', 'ようき', 'AS', ['ten_ni_noboru_mai', 'hidaruma_tackle', 'ryuu_tsumeato', 'hane_tatamu']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w4_a4_gurenou_arashiwashi_dd',
      group: 'W4A_dual_counter',
      name: 'W4-A4 マルスケ龍舞グレンオウ×威嚇龍舞アラシワシ×再生力ツチヒメ',
      hypothesis: 'マルスケ炎龍グレンオウ＋威嚇水飛アラシワシの回復龍舞二枚看板でM3の物理・草・炎・地面を起点化',
      team: makeTeam('w4_a4_gurenou_arashiwashi_dd', 'W4-A4 龍舞グレンオウ×アラシワシ', [
        M('sweeper', 'gurenou', 'multiscale', 'heavy_boots', 'ようき', 'AS', ['ten_ni_noboru_mai', 'hidaruma_tackle', 'ryuu_tsumeato', 'hane_tatamu']),
        M('sweeper', 'arashiwashi', 'intimidate', 'moss', 'ようき', 'AS', ['ten_ni_noboru_mai', 'sakamaku_taki', 'hayabusa_otoshi', 'hane_tatamu']),
        M('pivot', 'tsuchihime', 'regenerator', 'battle_vest', 'いじっぱり', 'HA', ['otenba_rush', 'ooyure', 'hyouga_otoshi', 'hidaruma_tackle']),
        M('sweeper', 'ougonki', 'golden_guard', 'covert_cloak', 'ずぶとい', 'HB', ['hisohiso_sakusen', 'kogane_ame', 'obake_dama', 'hitoyasumi']),
        M('sweeper', 'shidenka', 'electric_surge', 'one_scarf', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'inazuma_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w4_a5_ryuuken_tsundora_yatatori',
      group: 'W4A_dual_counter',
      name: 'W4-A5 S114リュウケン×力づく龍舞ツンドラ×マジックミラーヤタトリ',
      hypothesis: 'マジックミラーで悪戯心ヌエガミを跳ね返し、S114龍闘リュウケンと力づく氷地ツンドラでW2-6＆W3-A2を粉砕',
      team: makeTeam('w4_a5_ryuuken_tsundora_yatatori', 'W4-A5 リュウケン×ツンドラ×ヤタトリ', [
        M('sweeper', 'ryuuken', 'bold_stance', 'power_orb', 'ようき', 'AS', ['zenryoku_randa', 'ryuu_tosshin', 'uraomote_giri', 'shunkan_jab']),
        M('sweeper', 'tsundora', 'sheer_force', 'heavy_boots', 'ようき', 'AS', ['ten_ni_noboru_mai', 'hyouga_otoshi', 'ooyure', 'subayai_tsurara']),
        M('pivot', 'yatatori', 'magic_bounce', 'covert_cloak', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'sutezerifu', 'hane_tatamu']),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },

    // ========================================================================
    // W4-B: M3 #1 (W2-6) の弱点（対悪戯心サソリオン 16%）を埋める微細進化 (4 構築)
    // ========================================================================
    {
      id: 'w4_b1_w26_plus_ougonki',
      group: 'W4B_w26_micro',
      name: 'W4-B1 W2-6対悪戯心改（クラゲノ→黄金オウゴンキ）',
      hypothesis: 'M3首位W2-6の弱点である悪戯心ヌエガミに対し、変化技完全無効の黄金オウゴンキを投入',
      team: makeTeam('w4_b1_w26_plus_ougonki', 'W4-B1 W2-6改・黄金オウゴンキ入', [
        M('breaker', 'sakamaki', 'contrary', 'wise_glasses', 'ひかえめ', 'HC', ['hidamari_hou', 'homura_ibuki', 'hoshifuru_ryuu', 'kusabana_arashi'], { hp: 252, def: 52, spa: 156, spd: 48 }),
        M('sweeper', 'gouriki', 'contrary', 'resist_fairy', 'ようき', 'AS', ['zenryoku_randa', 'gyakufuu_kairiki', 'ukiishi_wana', 'dashinuki_attack'], { hp: 12, atk: 244, def: 4, spd: 4, spe: 244 }),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
        M('sweeper', 'ougonki', 'golden_guard', 'moss', 'ずぶとい', 'HB', ['hisohiso_sakusen', 'kogane_ame', 'obake_dama', 'hitoyasumi'], { hp: 244, def: 188, spa: 28, spd: 36, spe: 12 }),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
      ]),
    },
    {
      id: 'w4_b2_w26_plus_tsuchihime',
      group: 'W4B_w26_micro',
      name: 'W4-B2 W2-6対悪戯心×龍舞改（アオガネ→硬爪ツチヒメ鉢巻）',
      hypothesis: 'M3首位W2-6のアオガネ枠を地妖硬爪ツチヒメへ変更し、サソリオン・ヌエガミ・シンカイオウ・フユガネへの打点を最大化',
      team: makeTeam('w4_b2_w26_plus_tsuchihime', 'W4-B2 W2-6改・ツチヒメ入', [
        M('breaker', 'sakamaki', 'contrary', 'wise_glasses', 'ひかえめ', 'HC', ['hidamari_hou', 'homura_ibuki', 'hoshifuru_ryuu', 'kusabana_arashi'], { hp: 252, def: 52, spa: 156, spd: 48 }),
        M('sweeper', 'gouriki', 'contrary', 'resist_fairy', 'ようき', 'AS', ['zenryoku_randa', 'gyakufuu_kairiki', 'ukiishi_wana', 'dashinuki_attack'], { hp: 12, atk: 244, def: 4, spd: 4, spe: 244 }),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
        M('breaker', 'tsuchihime', 'tough_claws', 'one_band', 'ようき', 'AS', ['otenba_rush', 'ooyure', 'hyouga_otoshi', 'hidaruma_tackle']),
      ]),
    },
    {
      id: 'w4_b3_w26_plus_oboromusha',
      group: 'W4B_w26_micro',
      name: 'W4-B3 W2-6対M3超速改（ゴウリキ→スカーフ型破りオボロムシャ）',
      hypothesis: 'ゴウリキ枠をS112スカーフ型破りオボロムシャへ置換し、対あまのじゃくミラー・W3-A2・悪戯心への上からの圧力を強化',
      team: makeTeam('w4_b3_w26_plus_oboromusha', 'W4-B3 W2-6改・スカーフオボロ入', [
        M('breaker', 'sakamaki', 'contrary', 'wise_glasses', 'ひかえめ', 'HC', ['hidamari_hou', 'homura_ibuki', 'hoshifuru_ryuu', 'kusabana_arashi'], { hp: 252, def: 52, spa: 156, spd: 48 }),
        M('sweeper', 'oboromusha', 'mold_breaker', 'one_scarf', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'uraomote_giri', 'sutezerifu']),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
      ]),
    },
    {
      id: 'w4_b4_w26_ability_micro',
      group: 'W4B_w26_micro',
      name: 'W4-B4 W2-6特性微細最適化（どしょくバクガン×鉄棘ゴツメアオガネ×鉢巻ゴウリキ）',
      hypothesis: '同一6種族のまま特性＆持ち物をM3特化チューン（サソリオン地震無効どしょく＋接触削り鉄棘ゴツメ）で勝率が跳ねるか検証',
      team: makeTeam('w4_b4_w26_ability_micro', 'W4-B4 W2-6特性微細チューン', [
        M('breaker', 'sakamaki', 'contrary', 'wise_glasses', 'ひかえめ', 'HC', ['hidamari_hou', 'homura_ibuki', 'hoshifuru_ryuu', 'kusabana_arashi'], { hp: 252, def: 52, spa: 156, spd: 48 }),
        M('sweeper', 'gouriki', 'contrary', 'one_band', 'ようき', 'AS', ['zenryoku_randa', 'gyakufuu_kairiki', 'mochimono_otoshi', 'dashinuki_attack'], { hp: 12, atk: 244, def: 4, spd: 4, spe: 244 }),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('sweeper', 'bakugan', 'earth_eater', 'heavy_boots', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
        M('wall', 'aogane', 'iron_barbs', 'spike_helmet', 'わんぱく', 'HB', ['wakaba_slash', 'kanazuchi_uchi', 'hirahira_gaeri', 'ukiishi_wana']),
      ]),
    },

    // ========================================================================
    // W4-C: M3 #2 (W3-A2) の弱点（対クモエイ系 26–30%）を埋める微細進化 (4 構築)
    // ========================================================================
    {
      id: 'w4_c1_a2_plus_kumoei',
      group: 'W4C_a2_micro',
      name: 'W4-C1 W3-A2×マジガクモエイ融合（アオガネ→マジガクモエイ珠）',
      hypothesis: 'M3 2位W3-A2とTier0マジガクモエイを融合し、W2-6＆W1クモBIG5への勝率を引き上げる究極グッドスタッフ',
      team: makeTeam('w4_c1_a2_plus_kumoei', 'W4-C1 W3-A2×マジガクモエイ融合', [
        M('sweeper', 'shinkaiou', 'strong_jaw', 'heavy_boots', 'ようき', 'AS', ['ten_ni_noboru_mai', 'garigari_kajiri', 'sakamaku_taki', 'shibuki_dash']),
        M('breaker', 'fuyugane', 'iron_core', 'battle_vest', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure'], { hp: 220, atk: 252, def: 4, spd: 28, spe: 4 }),
        M('breaker', 'hoshiyomi', 'tensoku', 'one_scarf', 'おくびょう', 'CS', ['yozora_no_shirube', 'fushigina_katamari', 'yakiharai', 'sutezerifu']),
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi'], { hp: 244, def: 188, spa: 28, spd: 20, spe: 28 }),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w4_c2_a2_plus_tsuchihime',
      group: 'W4C_a2_micro',
      name: 'W4-C2 W3-A2改（バクガン→硬爪ツチヒメ）',
      hypothesis: 'W3-A2のバクガン枠を地妖ツチヒメへ変更し、W2-6のゴウリキ・サカマキ・バクガンを一掃',
      team: makeTeam('w4_c2_a2_plus_tsuchihime', 'W4-C2 W3-A2改・ツチヒメ入', [
        M('sweeper', 'shinkaiou', 'strong_jaw', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'garigari_kajiri', 'sakamaku_taki', 'shibuki_dash']),
        M('breaker', 'fuyugane', 'iron_core', 'battle_vest', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure'], { hp: 220, atk: 252, def: 4, spd: 28, spe: 4 }),
        M('breaker', 'hoshiyomi', 'tensoku', 'one_scarf', 'おくびょう', 'CS', ['yozora_no_shirube', 'fushigina_katamari', 'yakiharai', 'sutezerifu']),
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi'], { hp: 244, def: 188, spa: 28, spd: 20, spe: 28 }),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('breaker', 'tsuchihime', 'tough_claws', 'endure_sash', 'ようき', 'AS', ['otenba_rush', 'ooyure', 'hyouga_otoshi', 'hidaruma_tackle']),
      ]),
    },
    {
      id: 'w4_c3_a2_plus_kurageno',
      group: 'W4C_a2_micro',
      name: 'W4-C3 W3-A2改（アオガネ→浮遊チョッキクラゲノ×ブーツフユガネ）',
      hypothesis: 'W3-A2に高耐久クラゲノを組み込み、対W1クモエイBIG5およびW2-6の水/炎/毒サイクル戦を安定化',
      team: makeTeam('w4_c3_a2_plus_kurageno', 'W4-C3 W3-A2改・クラゲノ入', [
        M('sweeper', 'shinkaiou', 'strong_jaw', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'garigari_kajiri', 'sakamaku_taki', 'shibuki_dash']),
        M('breaker', 'fuyugane', 'iron_core', 'heavy_boots', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure'], { hp: 220, atk: 252, def: 4, spd: 28, spe: 4 }),
        M('breaker', 'hoshiyomi', 'tensoku', 'one_scarf', 'おくびょう', 'CS', ['yozora_no_shirube', 'fushigina_katamari', 'yakiharai', 'sutezerifu']),
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi'], { hp: 244, def: 188, spa: 28, spd: 20, spe: 28 }),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w4_c4_a2_micro_tuned',
      group: 'W4C_a2_micro',
      name: 'W4-C4 W3-A2微細最適化（威嚇チョッキシンカイオウ×鉢巻フユガネ×鉄棘アオガネ）',
      hypothesis: '同一6種族のまま役割再設計（威嚇シンカイオウ＋鉢巻鉄芯フユガネ＋鉄棘ゴツメアオガネ）で対W2-6を改善',
      team: makeTeam('w4_c4_a2_micro_tuned', 'W4-C4 W3-A2特性微細チューン', [
        M('pivot', 'shinkaiou', 'intimidate', 'battle_vest', 'いじっぱり', 'HA', ['sakamaku_taki', 'garigari_kajiri', 'hyouga_otoshi', 'shibuki_dash'], { hp: 220, atk: 236, def: 20, spd: 28, spe: 4 }),
        M('breaker', 'fuyugane', 'iron_core', 'one_band', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure'], { hp: 220, atk: 252, def: 4, spd: 28, spe: 4 }),
        M('breaker', 'hoshiyomi', 'tensoku', 'one_scarf', 'おくびょう', 'CS', ['yozora_no_shirube', 'fushigina_katamari', 'yakiharai', 'sutezerifu']),
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi'], { hp: 244, def: 188, spa: 28, spd: 20, spe: 28 }),
        M('wall', 'aogane', 'iron_barbs', 'spike_helmet', 'わんぱく', 'HB', ['wakaba_slash', 'kanazuchi_uchi', 'hirahira_gaeri', 'ukiishi_wana']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },

    // ========================================================================
    // W4-D: M3 #3 (W1 悪戯心ヌエガミ×サソリオン) の対W3-A2克服改 (3 構築)
    // ========================================================================
    {
      id: 'w4_d1_prank_plus_tsuchihime',
      group: 'W4D_prank_micro',
      name: 'W4-D1 悪戯心ヌエガミ×サソリオン対W3-A2改（ヤブサメ→スカーフ硬爪ツチヒメ）',
      hypothesis: '悪戯心を弾くW3-A2の悪2体(シンカイオウ・ホシヨミ)＋フユガネをスカーフツチヒメで一網打尽',
      team: makeTeam('w4_d1_prank_plus_tsuchihime', 'W4-D1 悪戯心サソリオン×ツチヒメ', [
        M('pivot', 'nuegami', 'prankster', 'heavy_boots', 'おくびょう', 'CS', ['sutezerifu', 'mouichido', 'shibire_nami', 'yamiyo_mai']),
        M('sweeper', 'sasorion', 'poison_heal', 'poison_orb', 'ようき', 'AS', ['isami_mai', 'ooyure', 'mochimono_otoshi', 'migawari_ningyou']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
        M('sweeper', 'tsuchihime', 'tough_claws', 'one_scarf', 'ようき', 'AS', ['otenba_rush', 'ooyure', 'hyouga_otoshi', 'hidaruma_tackle']),
      ]),
    },
    {
      id: 'w4_d2_prank_plus_oboromusha',
      group: 'W4D_prank_micro',
      name: 'W4-D2 悪戯心ヌエガミ×サソリオン対W3-A2改（ヤブサメ→正義スカーフオボロムシャ）',
      hypothesis: 'シンカイオウ・ホシヨミの悪技を正義の心で吸収してA+1突破するスカーフオボロムシャを投入',
      team: makeTeam('w4_d2_prank_plus_oboromusha', 'W4-D2 悪戯心サソリオン×正義オボロ', [
        M('pivot', 'nuegami', 'prankster', 'heavy_boots', 'おくびょう', 'CS', ['sutezerifu', 'mouichido', 'shibire_nami', 'yamiyo_mai']),
        M('sweeper', 'sasorion', 'poison_heal', 'poison_orb', 'ようき', 'AS', ['isami_mai', 'ooyure', 'mochimono_otoshi', 'migawari_ningyou']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
        M('sweeper', 'oboromusha', 'justified', 'one_scarf', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'uraomote_giri', 'sutezerifu']),
      ]),
    },
    {
      id: 'w4_d3_adaptability_nuegami_hybrid',
      group: 'W4D_prank_micro',
      name: 'W4-D3 適応力眼鏡ヌエガミ×剣舞サソリオン×マジガクモエイ×鉄芯フユガネ',
      hypothesis: '悪タイプ増加(W3-A2)に対してヌエガミを適応力眼鏡へ戻し、サソリオン・クモエイ・フユガネと組ませる新融合',
      team: makeTeam('w4_d3_adaptability_nuegami_hybrid', 'W4-D3 適応力眼鏡ヌエガミ新融合', [
        M('breaker', 'nuegami', 'adaptability', 'one_glasses', 'おくびょう', 'CS', ['yamiyo_mai', 'tsukiakari_hou', 'homura_ibuki', 'sutezerifu']),
        M('sweeper', 'sasorion', 'poison_heal', 'poison_orb', 'ようき', 'AS', ['isami_mai', 'ooyure', 'mochimono_otoshi', 'migawari_ningyou']),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('breaker', 'fuyugane', 'iron_core', 'battle_vest', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
  ];

  // Phase 1 の 3 世代進化的エリート（存在すれば自動読込）
  const evoEntries: W4Entry[] = [];
  if (fs.existsSync(ELITES_IN)) {
    const raw = JSON.parse(fs.readFileSync(ELITES_IN, 'utf8'));
    for (let i = 0; i < (raw.elites?.length ?? 0); i++) {
      const e = raw.elites[i];
      const spList = e.team.team.map((m: RankedMember) => m.species).join('/');
      evoEntries.push({
        id: `w4_e${i + 1}_${e.id}`,
        group: 'W4E_evo_elite',
        name: `W4-E${i + 1} 進化G${e.gen}: ${spList}`,
        hypothesis: `3世代進化的探索エリート (${e.lineage}, 探索時Fit ${(e.fitness * 100).toFixed(1)}%)`,
        team: { ...e.team, id: `w4_e${i + 1}_${e.id}` },
      });
    }
  }

  const ctrls: W4Entry[] = pillars.map((p) => ({
    id: p.id,
    group: 'M3_CTRL',
    name: p.label,
    hypothesis: `M3 均衡柱（シェア ${(p.m3Share * 100).toFixed(1)}%）の基準コントロール`,
    team: p.team,
  }));

  return [...ctrls, ...handcrafted, ...evoEntries];
}

// ============================================================================
// 並列バトルエンジン ＋ 統計ユーティリティ
// ============================================================================
interface Job { jobId: number; teamA: RankedOpponentTeam; teamB: RankedOpponentTeam; seed: number; swapSide: boolean; }
interface Res { jobId: number; scoreA: number; }

function play(a: RankedOpponentTeam, b: RankedOpponentTeam, seed: number): number {
  const rA = buildSampleRoster(a, (seed ^ 0x1357) >>> 0);
  const rB = buildSampleRoster(b, (seed ^ 0x2468) >>> 0);
  const pA = selectCpuThree(a, rB, (seed ^ 0x1111) >>> 0, 2050).map((m, i) =>
    monsterFromSet(m, 50, 1, ((seed + i * 31) >>> 0) || 1),
  );
  const pB = selectCpuThree(b, rA, (seed ^ 0x2222) >>> 0, 2050).map((m, i) =>
    monsterFromSet(m, 50, 1, ((seed + 100 + i * 37) >>> 0) || 1),
  );
  const res = simulateBattle(pA, pB, {
    levelA: 4, levelB: 4, maxTurns: 60, rng: seededRng(seed || 1),
    battle: { previewRoster: [a.team.map((m) => m.species), b.team.map((m) => m.species)], noExp: true, noPrize: true },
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
    b.filter((x) => x.length).map(
      (bucket) => new Promise<Res[]>((res, rej) => {
        const w = new Worker(new URL(import.meta.url), { workerData: { jobs: bucket }, execArgv: process.execArgv });
        w.on('message', res); w.on('error', rej);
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

function replicator(W: number[][], p0: number[], steps = 1000, eta = 0.3): number[] {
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
    if (t >= steps / 2) for (let i = 0; i < n; i++) avg[i] += p[i] / (steps / 2);
  }
  return avg;
}

function betaBootstrap(wSum: number[][], gCnt: number[][], initP: number[], draws = 1000, seed = 20261229): number[][] {
  const n = wSum.length;
  const rng = seededRng(seed);
  const randNorm = () => Math.sqrt(-2 * Math.log(Math.max(1e-12, rng()))) * Math.cos(2 * Math.PI * rng());
  const randGamma = (a: number): number => {
    if (a < 1) return randGamma(a + 1) * Math.pow(Math.max(1e-12, rng()), 1 / a);
    const d = a - 1 / 3;
    const c = 1 / Math.sqrt(9 * d);
    while (true) {
      let x = 0, v = 0;
      do { x = randNorm(); v = 1 + c * x; } while (v <= 0);
      v = v * v * v;
      const u = rng();
      if (u < 1 - 0.0331 * x * x * x * x) return d * v;
      if (Math.log(Math.max(1e-12, u)) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
    }
  };
  const randBeta = (a: number, b: number) => { const x = randGamma(a); return x / (x + randGamma(b)); };
  const samples: number[][] = Array.from({ length: n }, () => []);
  for (let b = 0; b < draws; b++) {
    const Mb = Array.from({ length: n }, () => new Array<number>(n).fill(0.5));
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const p = randBeta(wSum[i][j] + 0.5, gCnt[i][j] - wSum[i][j] + 0.5);
        Mb[i][j] = p; Mb[j][i] = 1 - p;
      }
    }
    const eq = replicator(Mb, initP, 600, 0.3);
    eq.forEach((v, i) => samples[i].push(v));
  }
  return samples;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const onlyValidate = args.includes('--validate');
  const stageIdx = args.indexOf('--stage');
  const targetStage = stageIdx >= 0 ? Number(args[stageIdx + 1]) : 0;

  const pillars = buildM3Pillars();
  const entries = buildWave4Entries(pillars);
  const apex20 = [...ALL_RANKED_TEAMS].sort((a, b) => b.rating - a.rating || a.id.localeCompare(b.id)).slice(0, 20);

  const errs: string[] = [];
  for (const e of entries) errs.push(...validate(e.team));
  if (errs.length) { console.error('VALIDATION FAILED:\n' + errs.join('\n')); process.exit(1); }
  console.log(`Validated ${entries.length} Wave 4 teams (5 M3 Pillars + 16 Handcrafted + ${entries.filter((e) => e.group === 'W4E_evo_elite').length} Evo Elites): 0 errors.`);
  if (onlyValidate) return;

  let saved: Record<string, any> = {};
  if (fs.existsSync(OUT_PATH)) {
    try { saved = JSON.parse(fs.readFileSync(OUT_PATH, 'utf8')); } catch { saved = {}; }
  }

  // ---- Stage 1: CRN Screening (29 teams × 60 games = 1,740 battles) ----
  if (targetStage === 0 || targetStage === 1) {
    const t0 = Date.now();
    const s1Opps: { kind: 'm3' | 'apex'; oppIdx: number; team: RankedOpponentTeam; weight: number }[] = [];
    pillars.forEach((p, pi) => {
      for (let r = 0; r < 8; r++) s1Opps.push({ kind: 'm3', oppIdx: pi, team: p.team, weight: p.m3Share / 8 });
    });
    apex20.forEach((a, ai) => s1Opps.push({ kind: 'apex', oppIdx: ai, team: a, weight: 1 / 20 }));

    const jobs: Job[] = [];
    const meta: { eIdx: number; oIdx: number }[] = [];
    entries.forEach((e, eIdx) => {
      s1Opps.forEach((o, oIdx) => {
        jobs.push({
          jobId: jobs.length,
          teamA: e.team,
          teamB: o.team,
          seed: (6100007 + oIdx * 9721) >>> 0,
          swapSide: oIdx % 2 === 1,
        });
        meta.push({ eIdx, oIdx });
      });
    });

    console.log(`[Wave 4 Stage 1] CRN Screening: ${entries.length} teams × ${s1Opps.length} games = ${jobs.length} AI4+ battles...`);
    const results = await runPool(jobs);
    const stats = entries.map((e) => ({
      id: e.id, group: e.group, name: e.name,
      allW: 0, allG: 0, m3W: 0, m3G: 0, m3wt: 0, apexW: 0, apexG: 0,
      vsPW: new Array<number>(5).fill(0), vsPG: new Array<number>(5).fill(0),
    }));
    for (const r of results) {
      const { eIdx, oIdx } = meta[r.jobId];
      const o = s1Opps[oIdx];
      const st = stats[eIdx];
      st.allW += r.scoreA; st.allG += 1;
      if (o.kind === 'm3') {
        st.m3W += r.scoreA; st.m3G += 1; st.m3wt += r.scoreA * o.weight;
        st.vsPW[o.oppIdx] += r.scoreA; st.vsPG[o.oppIdx] += 1;
      } else { st.apexW += r.scoreA; st.apexG += 1; }
    }
    const s1Rows = stats
      .map((st) => {
        const ciAll = wilson(st.allW, st.allG);
        return {
          ...st,
          allWr: ciAll.wr, allLcb: ciAll.lcb,
          m3Wr: st.m3W / st.m3G, apexWr: st.apexW / st.apexG,
          vsW26: st.vsPW[0] / st.vsPG[0], vsA2: st.vsPW[1] / st.vsPG[1], vsPrk: st.vsPW[2] / st.vsPG[2],
        };
      })
      .sort((a, b) => b.m3wt - a.m3wt || b.allLcb - a.allLcb);

    console.log(`\n=== Wave 4 Stage 1 Result (${((Date.now() - t0) / 1000).toFixed(1)}s) ===`);
    for (const r of s1Rows) {
      console.log(
        `  [${r.group.padEnd(16)}] M3wt ${(r.m3wt * 100).toFixed(1).padStart(5)}% | All ${(r.allWr * 100).toFixed(1).padStart(5)}% (LCB ${(r.allLcb * 100).toFixed(1).padStart(4)}%) | Apex ${(r.apexWr * 100).toFixed(0).padStart(3)}% | vsW26 ${(r.vsW26 * 100).toFixed(0).padStart(3)}% vsA2 ${(r.vsA2 * 100).toFixed(0).padStart(3)}% vsPrk ${(r.vsPrk * 100).toFixed(0).padStart(3)}% | ${r.name}`,
      );
    }

    // 選抜: 対M3加重上位 10 ＋ 全体 LCB 上位で未選出の 2 ＝ 計 12 チャレンジャー
    const ch = s1Rows.filter((r) => r.group !== 'M3_CTRL');
    const byM3 = ch.slice(0, 10).map((r) => r.id);
    const byLcb = [...ch].sort((a, b) => b.allLcb - a.allLcb).filter((r) => !byM3.includes(r.id)).slice(0, 2).map((r) => r.id);
    const finalists = [...byM3, ...byLcb];
    saved.stage1 = { timestamp: new Date().toISOString(), rows: s1Rows, finalists };
    fs.writeFileSync(OUT_PATH, JSON.stringify(saved, null, 2), 'utf8');
    console.log(`Stage 1 saved. Finalists (${finalists.length}): ${finalists.join(', ')}`);
  }

  // ---- Stage 2: Out-of-Sample Independent Confirmation (17 teams × 200 fresh games = 3,400 battles) ----
  if (targetStage === 0 || targetStage === 2) {
    if (!saved.stage1?.finalists) throw new Error('Run Stage 1 first!');
    const finalistIds = new Set<string>([...pillars.map((p) => p.id), ...saved.stage1.finalists]);
    const finalists = entries.filter((e) => finalistIds.has(e.id));
    const s1ById = new Map<string, any>(saved.stage1.rows.map((r: any) => [r.id, r]));

    const t0 = Date.now();
    // 対 M3 5 柱 各 24 戦 (= 120 戦) ＋ 対 M0 Apex 20 構築 各 4 戦 (= 80 戦) ＝ 計 200 戦・完全新規シード・先後均等
    const jobs: Job[] = [];
    const meta: { fIdx: number; kind: 'm3' | 'apex'; oppIdx: number }[] = [];
    finalists.forEach((f, fIdx) => {
      pillars.forEach((p, pi) => {
        for (let r = 0; r < 24; r++) {
          jobs.push({
            jobId: jobs.length,
            teamA: f.team, teamB: p.team,
            seed: (7300009 + fIdx * 100043 + pi * 8191 + r * 3917) >>> 0,
            swapSide: r % 2 === 1,
          });
          meta.push({ fIdx, kind: 'm3', oppIdx: pi });
        }
      });
      apex20.forEach((a, ai) => {
        for (let r = 0; r < 4; r++) {
          jobs.push({
            jobId: jobs.length,
            teamA: f.team, teamB: a,
            seed: (7700011 + fIdx * 100049 + ai * 6577 + r * 2833) >>> 0,
            swapSide: r % 2 === 1,
          });
          meta.push({ fIdx, kind: 'apex', oppIdx: ai });
        }
      });
    });

    console.log(`\n[Wave 4 Stage 2] Out-of-Sample Confirmation: ${finalists.length} teams × 200 fresh games = ${jobs.length} AI4+ battles...`);
    const results = await runPool(jobs);
    const stats = finalists.map((f) => ({
      id: f.id, group: f.group, name: f.name,
      allW: 0, allG: 0, m3W: 0, m3G: 0, apexW: 0, apexG: 0,
      vsPW: new Array<number>(5).fill(0), vsPG: new Array<number>(5).fill(0),
    }));
    for (const r of results) {
      const { fIdx, kind, oppIdx } = meta[r.jobId];
      const st = stats[fIdx];
      st.allW += r.scoreA; st.allG += 1;
      if (kind === 'm3') { st.m3W += r.scoreA; st.m3G += 1; st.vsPW[oppIdx] += r.scoreA; st.vsPG[oppIdx] += 1; }
      else { st.apexW += r.scoreA; st.apexG += 1; }
    }
    const s2Rows = stats
      .map((st) => {
        const ciAll = wilson(st.allW, st.allG);
        const ciM3 = wilson(st.m3W, st.m3G);
        const m3wt = pillars.reduce((acc, p, pi) => acc + p.m3Share * (st.vsPW[pi] / st.vsPG[pi]), 0);
        const s1 = s1ById.get(st.id);
        const s1M3wt = s1 ? s1.m3wt : 0;
        const deltaM3 = m3wt - s1M3wt;
        return {
          id: st.id, group: st.group, name: st.name,
          m3wt, s1M3wt, deltaM3,
          m3Wr: ciM3.wr, m3Lcb: ciM3.lcb,
          allWr: ciAll.wr, allLcb: ciAll.lcb, allUcb: ciAll.ucb,
          apexWr: st.apexW / st.apexG,
          vsPillars: pillars.map((_, pi) => st.vsPW[pi] / st.vsPG[pi]),
        };
      })
      .sort((a, b) => b.m3wt - a.m3wt || b.allLcb - a.allLcb);

    console.log(`\n=== Wave 4 Stage 2 Result (${((Date.now() - t0) / 1000).toFixed(1)}s) ===`);
    for (const r of s2Rows) {
      const tag = r.group === 'M3_CTRL' ? 'CTRL' : 'CHAL';
      console.log(
        `  [${tag}] M3wt ${(r.m3wt * 100).toFixed(1).padStart(5)}% (S1→S2 ${(r.deltaM3 >= 0 ? '+' : '') + (r.deltaM3 * 100).toFixed(1)}%) | All ${(r.allWr * 100).toFixed(1).padStart(5)}% [${(r.allLcb * 100).toFixed(1)}-${(r.allUcb * 100).toFixed(1)}%] | Apex ${(r.apexWr * 100).toFixed(1).padStart(5)}% | vsW26 ${(r.vsPillars[0] * 100).toFixed(0).padStart(3)}% vsA2 ${(r.vsPillars[1] * 100).toFixed(0).padStart(3)}% vsPrk ${(r.vsPillars[2] * 100).toFixed(0).padStart(3)}% | ${r.name}`,
      );
    }

    // Stage 3 へ進出: 対 M3 加重上位 5 チャレンジャー（多様性確認しつつ純実力上位 5）
    const stage3ChallengerIds = s2Rows.filter((r) => r.group !== 'M3_CTRL').slice(0, 5).map((r) => r.id);
    saved.stage2 = { timestamp: new Date().toISOString(), rows: s2Rows, stage3ChallengerIds };
    fs.writeFileSync(OUT_PATH, JSON.stringify(saved, null, 2), 'utf8');
    console.log(`Stage 2 saved. Stage 3 Challengers (5): ${stage3ChallengerIds.join(', ')}`);
  }

  // ---- Stage 3: High-Precision 50g/pair Round-Robin + 1,000x Beta-Bootstrap (10 teams = 2,250 battles) ----
  if (targetStage === 0 || targetStage === 3) {
    if (!saved.stage2?.stage3ChallengerIds) throw new Error('Run Stage 2 first!');
    const byId = new Map(entries.map((e) => [e.id, e]));
    const chIds: string[] = saved.stage2.stage3ChallengerIds;
    const league = [
      ...pillars.map((p) => ({
        id: p.id, label: p.label, group: 'M3_CTRL', isW4: false, initShare: p.m3Share * 0.92, team: p.team,
      })),
      ...chIds.map((id) => {
        const e = byId.get(id)!;
        return {
          id: e.id, label: `[W4] ${e.name}`, group: e.group, isW4: true, initShare: 0.08 / chIds.length, team: e.team,
        };
      }),
    ];

    const n = league.length;
    const reps = 50; // 各ペア 50 戦（先後 25 戦ずつ・完全独立シード = 2,250 戦）
    const jobs: Job[] = [];
    const meta: { i: number; j: number }[] = [];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        for (let r = 0; r < reps; r++) {
          jobs.push({
            jobId: jobs.length,
            teamA: league[i].team, teamB: league[j].team,
            seed: (8800003 + i * 19013 + j * 7717 + r * 5381) >>> 0,
            swapSide: r % 2 === 1,
          });
          meta.push({ i, j });
        }
      }
    }

    const t0 = Date.now();
    console.log(`\n[Wave 4 Stage 3] High-Precision M3→M4 Round-Robin: ${n} teams × ${reps} games/pair = ${jobs.length} fresh AI4+ battles...`);
    const results = await runPool(jobs);
    const wSum = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const gCnt = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (const r of results) {
      const { i, j } = meta[r.jobId];
      wSum[i][j] += r.scoreA; gCnt[i][j] += 1;
      wSum[j][i] += 1 - r.scoreA; gCnt[j][i] += 1;
    }
    const W = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? 0.5 : wSum[i][j] / gCnt[i][j])),
    );
    const initP = league.map((l) => l.initShare);
    const eq = replicator(W, initP, 1000, 0.3);
    const samples = betaBootstrap(wSum, gCnt, initP, 1000, 20261229);

    const s3Rows = league
      .map((l, i) => {
        let allW = 0, allG = 0;
        for (let j = 0; j < n; j++) if (i !== j) { allW += wSum[i][j]; allG += gCnt[i][j]; }
        const ci = wilson(allW, allG);
        const m3wt = pillars.reduce((acc, p, pi) => acc + p.m3Share * W[i][pi], 0);
        const arr = [...samples[i]].sort((a, b) => a - b);
        const bootMean = arr.reduce((a, b) => a + b, 0) / arr.length;
        const bootP10 = arr[Math.floor(arr.length * 0.1)];
        const bootMed = arr[Math.floor(arr.length * 0.5)];
        const bootP90 = arr[Math.floor(arr.length * 0.9)];
        const pGe5 = arr.filter((x) => x >= 0.05).length / arr.length;
        return {
          id: l.id, label: l.label, group: l.group, isW4: l.isW4,
          initShare: l.initShare, pointShare: eq[i],
          bootMean, bootP10, bootMed, bootP90, pGe5,
          rrWr: ci.wr, rrLcb: ci.lcb, rrUcb: ci.ucb,
          m3wt, matchups: W[i],
        };
      })
      .sort((a, b) => b.bootMean - a.bootMean || b.rrWr - a.rrWr);

    console.log(`\n=== Wave 4 Stage 3 High-Precision M3 → M4 Equilibrium (${((Date.now() - t0) / 1000).toFixed(1)}s, 50g/pair + 1,000x Beta-Bootstrap) ===`);
    for (const r of s3Rows) {
      console.log(
        `  BootMean ${(r.bootMean * 100).toFixed(1).padStart(4)}% [10-90%: ${(r.bootP10 * 100).toFixed(1).padStart(4)}-${(r.bootP90 * 100).toFixed(1).padStart(4)}%] (Pt ${(r.pointShare * 100).toFixed(1).padStart(4)}%, P>=5% ${(r.pGe5 * 100).toFixed(0).padStart(3)}%) | RR ${(r.rrWr * 100).toFixed(1).padStart(5)}% | M3wt ${(r.m3wt * 100).toFixed(1).padStart(5)}% | ${r.label}`,
      );
    }
    const w4Total = s3Rows.filter((r) => r.isW4).reduce((a, r) => a + r.bootMean, 0);
    console.log(`\n>>> Total Wave 4 BootMean Share Shift (M3 → M4): 8.0% → ${(w4Total * 100).toFixed(1)}%`);

    console.log('\n10x10 50-game/pair Matrix:');
    const hdr = league.map((l, i) => `${i}:${l.id.replace(/^m3_|^w4_/, '').slice(0, 5)}`.padStart(8)).join('');
    console.log('             ' + hdr);
    for (let i = 0; i < n; i++) {
      console.log(`${i}:${league[i].id.replace(/^m3_|^w4_/, '').slice(0, 10)}`.padEnd(13) + W[i].map((v) => `${(v * 100).toFixed(0)}%`.padStart(8)).join(''));
    }

    saved.stage3 = {
      timestamp: new Date().toISOString(),
      rows: s3Rows,
      W,
      league: league.map((l) => ({ id: l.id, label: l.label, group: l.group, isW4: l.isW4 })),
      w4TotalBootShare: w4Total,
    };
    fs.writeFileSync(OUT_PATH, JSON.stringify(saved, null, 2), 'utf8');
    console.log(`Saved full Wave 4 results to ${OUT_PATH}`);
  }
}

if (isMainThread) void main();
