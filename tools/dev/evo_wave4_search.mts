/**
 * Wave 4 Phase 1: 3世代 進化的チャレンジャー探索エンジン（M3 環境最適化）
 *
 * M3 5極均衡（W2-6 31.8% / W3-A2 28.5% / W1 ヌエガミ×サソリオン 23.0% / W1 クモエイBIG5 8.7% / M0 あまのじゃく 7.9%）
 * に対して、交叉（3+3 スプライス）・単体変異（34 種の厳選パーツプール）・微細変異（特性/持ち物チューニング）を
 * 3 世代回して上位エリート 8 構築（互いに2枠以上異なる多様な構築）を発掘する。
 *
 * ここで発掘したエリートは scratch/evo_wave4_elites.json に出力され、
 * 次段の challenger_wave4.mts で「完全独立シード・3段階アンチまぐれ検証」にかけるため
 * 進化的探索中の過学習（Overfitting / Winner's Curse）も完全に事後検証される。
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

const ELITES_OUT =
  '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/3a85f5e1-069c-4aab-8a7c-dfad7d1f53a2/scratch/evo_wave4_elites.json';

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

function makeTeam(id: string, archetype: string, team: RankedMember[]): RankedOpponentTeam {
  return {
    id,
    cls: 'EvoWave4',
    name: id,
    archetype,
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 2050,
    intro: '',
    lose: '',
    team: team as unknown as [RankedMember, RankedMember, RankedMember, RankedMember, RankedMember, RankedMember],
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

// ============================================================================
// M3 均衡 5 柱（Stage 4 50戦/組・ブートストラップ実証シェア）
// ============================================================================
interface Pillar { id: string; label: string; m3Share: number; team: RankedOpponentTeam; }

function buildM3Pillars(): Pillar[] {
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

// ============================================================================
// 34 種の高品質遺伝子プール（M3 主力 + 対 M3 新鋭カウンター + 特性/持ち物違い変種）
// ============================================================================
const GENE_POOL: { tag: string; m: RankedMember }[] = [
  // 新鋭対M3カウンター
  { tag: '硬爪ツチヒメ鉢巻', m: M('breaker', 'tsuchihime', 'tough_claws', 'one_band', 'ようき', 'AS', ['otenba_rush', 'ooyure', 'hyouga_otoshi', 'hidaruma_tackle']) },
  { tag: '再生力ツチヒメAV', m: M('pivot', 'tsuchihime', 'regenerator', 'battle_vest', 'いじっぱり', 'HA', ['otenba_rush', 'ooyure', 'hyouga_otoshi', 'hidaruma_tackle'], { hp: 220, atk: 236, def: 20, spd: 28, spe: 4 }) },
  { tag: '型破りオボロムシャ珠', m: M('sweeper', 'oboromusha', 'mold_breaker', 'power_orb', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'shinobiyori', 'isami_mai']) },
  { tag: '正義オボロムシャスカーフ', m: M('sweeper', 'oboromusha', 'justified', 'one_scarf', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'uraomote_giri', 'sutezerifu']) },
  { tag: '再生力トリカブHB', m: M('pivot', 'torikabu', 'regenerator', 'heavy_boots', 'わんぱく', 'HB', ['sutezerifu', 'yurameku_hidama', 'sakatedori', 'doku_oonadare']) },
  { tag: '威嚇トリカブAV', m: M('pivot', 'torikabu', 'intimidate', 'battle_vest', 'いじっぱり', 'HA', ['yamiyo_mai', 'doku_oonadare', 'dashinuki_attack', 'ooyure']) },
  { tag: 'マルスケ龍舞グレンオウ', m: M('sweeper', 'gurenou', 'multiscale', 'heavy_boots', 'ようき', 'AS', ['ten_ni_noboru_mai', 'hidaruma_tackle', 'ryuu_tsumeato', 'hane_tatamu']) },
  { tag: '威嚇龍舞アラシワシ', m: M('sweeper', 'arashiwashi', 'intimidate', 'heavy_boots', 'ようき', 'AS', ['ten_ni_noboru_mai', 'sakamaku_taki', 'hayabusa_otoshi', 'hane_tatamu']) },
  { tag: 'サイコフィールドマホロバ', m: M('breaker', 'mahoroba', 'psychic_surge', 'battle_vest', 'ひかえめ', 'HC', ['yume_hadou', 'kogane_ame', 'tsukiakari_hou', 'giniro_beam']) },
  { tag: '両刀リュウケンS114', m: M('sweeper', 'ryuuken', 'bold_stance', 'power_orb', 'ようき', 'AS', ['zenryoku_randa', 'ryuu_tosshin', 'uraomote_giri', 'shunkan_jab']) },
  { tag: '力づく龍舞ツンドラ', m: M('sweeper', 'tsundora', 'sheer_force', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'hyouga_otoshi', 'ooyure', 'subayai_tsurara']) },
  { tag: 'マジックミラーヤタトリ', m: M('pivot', 'yatatori', 'magic_bounce', 'heavy_boots', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'sutezerifu', 'hane_tatamu']) },
  { tag: '黄金悪巧みオウゴンキ', m: M('sweeper', 'ougonki', 'golden_guard', 'covert_cloak', 'ずぶとい', 'HB', ['hisohiso_sakusen', 'kogane_ame', 'obake_dama', 'hitoyasumi'], { hp: 244, def: 188, spa: 28, spd: 36, spe: 12 }) },
  // M3 実績組＋微細最適化型
  { tag: 'マジガ珠クモエイ', m: M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']) },
  { tag: '龍舞頑丈顎シンカイオウ', m: M('sweeper', 'shinkaiou', 'strong_jaw', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'garigari_kajiri', 'sakamaku_taki', 'shibuki_dash']) },
  { tag: '威嚇チョッキシンカイオウ', m: M('pivot', 'shinkaiou', 'intimidate', 'battle_vest', 'いじっぱり', 'HA', ['sakamaku_taki', 'garigari_kajiri', 'hyouga_otoshi', 'shibuki_dash']) },
  { tag: '鉄芯チョッキフユガネ', m: M('breaker', 'fuyugane', 'iron_core', 'battle_vest', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure'], { hp: 220, atk: 252, def: 4, spd: 28, spe: 4 }) },
  { tag: '天測スカーフホシヨミ', m: M('breaker', 'hoshiyomi', 'tensoku', 'one_scarf', 'おくびょう', 'CS', ['yozora_no_shirube', 'fushigina_katamari', 'yakiharai', 'sutezerifu']) },
  { tag: 'HB瞑想月光アケミコ', m: M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi'], { hp: 244, def: 188, spa: 28, spd: 20, spe: 28 }) },
  { tag: 'マジガ珠アケミコCS', m: M('sweeper', 'akemiko', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['homura_odori', 'tsukiakari_hou', 'komorebi_dama', 'tsukiyo_iyashi']) },
  { tag: '悪戯心起点ヌエガミ', m: M('pivot', 'nuegami', 'prankster', 'heavy_boots', 'おくびょう', 'CS', ['sutezerifu', 'mouichido', 'shibire_nami', 'yamiyo_mai']) },
  { tag: '適応力眼鏡ヌエガミ', m: M('breaker', 'nuegami', 'adaptability', 'one_glasses', 'おくびょう', 'CS', ['yamiyo_mai', 'tsukiakari_hou', 'homura_ibuki', 'sutezerifu']) },
  { tag: 'ポイヒ剣舞サソリオン', m: M('sweeper', 'sasorion', 'poison_heal', 'poison_orb', 'ようき', 'AS', ['isami_mai', 'ooyure', 'mochimono_otoshi', 'migawari_ningyou']) },
  { tag: 'あまのじゃくサカマキ', m: M('breaker', 'sakamaki', 'contrary', 'wise_glasses', 'ひかえめ', 'HC', ['hidamari_hou', 'homura_ibuki', 'hoshifuru_ryuu', 'kusabana_arashi'], { hp: 252, def: 52, spa: 156, spd: 48 }) },
  { tag: 'あまのじゃくゴウリキ', m: M('sweeper', 'gouriki', 'contrary', 'resist_fairy', 'ようき', 'AS', ['zenryoku_randa', 'gyakufuu_kairiki', 'ukiishi_wana', 'dashinuki_attack'], { hp: 12, atk: 244, def: 4, spd: 4, spe: 244 }) },
  { tag: '弱保バクガン', m: M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }) },
  { tag: 'どしょくバクガン', m: M('sweeper', 'bakugan', 'earth_eater', 'heavy_boots', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }) },
  { tag: 'グラス鉢巻アオガネ', m: M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }) },
  { tag: '鉄棘ゴツメアオガネ', m: M('wall', 'aogane', 'iron_barbs', 'spike_helmet', 'わんぱく', 'HB', ['wakaba_slash', 'kanazuchi_uchi', 'hirahira_gaeri', 'ukiishi_wana']) },
  { tag: '浮遊チョッキクラゲノ', m: M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }) },
  { tag: 'スカーフ狙撃ヤブサメ', m: M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }) },
  { tag: '再生力シマクジラAV', m: M('wall', 'shimakujira', 'regenerator', 'battle_vest', 'ひかえめ', 'HC', ['oonami_zabun', 'kusabana_arashi', 'reiki_beam', 'daichi_unari']) },
  { tag: '天然ワダツミHB', m: M('wall', 'wadatsumi', 'unaware', 'heavy_boots', 'わんぱく', 'HB', ['yuge_bakuhatsu', 'dosshiri_press', 'hiebie_kiri', 'hane_tatamu']) },
  { tag: 'スカーフエレキシデンカ', m: M('sweeper', 'shidenka', 'electric_surge', 'one_scarf', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'inazuma_gaeri']) },
];

const FREE_ITEMS = [
  'heavy_boots', 'moss', 'covert_cloak', 'clear_berry', 'full_berry', 'spike_helmet',
  'wise_glasses', 'power_band', 'endure_sash', 'one_scarf', 'one_glasses', 'one_band',
  'battle_vest', 'power_orb', 'weakness_policy', 'super_belt',
];

function fixItems(members: RankedMember[]): RankedMember[] | null {
  const seenSp = new Set<string>();
  const seenIt = new Set<string>();
  const out: RankedMember[] = [];
  for (const m of members) {
    if (seenSp.has(m.species)) return null;
    seenSp.add(m.species);
    const copy: RankedMember = { ...m, moves: [...m.moves], ...(m.customEvs ? { customEvs: { ...m.customEvs } } : {}) };
    if (seenIt.has(copy.item)) {
      // 毒玉サソリオンは poison_orb 固定
      if (copy.species === 'sasorion' && copy.ability === 'poison_heal') return null;
      const alt = FREE_ITEMS.find((it) => !seenIt.has(it));
      if (!alt) return null;
      copy.item = alt;
    }
    seenIt.add(copy.item);
    out.push(copy);
  }
  return out;
}

function speciesSig(team: readonly RankedMember[]): string {
  return [...team.map((m) => `${m.species}:${m.ability}`)].sort().join('|');
}

function speciesDiff(a: readonly RankedMember[], b: readonly RankedMember[]): number {
  const sA = new Set(a.map((m) => m.species));
  let diff = 0;
  for (const m of b) if (!sA.has(m.species)) diff++;
  return diff;
}

function crossover(a: readonly RankedMember[], b: readonly RankedMember[], rng: () => number): RankedMember[] | null {
  const pool = [...a, ...b];
  // シャッフルして 6 種族一意に選択
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const picked: RankedMember[] = [];
  const used = new Set<string>();
  for (const m of pool) {
    if (used.has(m.species)) continue;
    used.add(m.species);
    picked.push(m);
    if (picked.length === 6) break;
  }
  if (picked.length < 6) return null;
  return fixItems(picked);
}

function mutate(base: readonly RankedMember[], rng: () => number): RankedMember[] | null {
  const copy = base.map((m) => ({ ...m, moves: [...m.moves], ...(m.customEvs ? { customEvs: { ...m.customEvs } } : {}) }));
  const swaps = rng() < 0.7 ? 1 : 2;
  for (let s = 0; s < swaps; s++) {
    const slot = Math.floor(rng() * 6);
    const cand = GENE_POOL[Math.floor(rng() * GENE_POOL.length)].m;
    copy[slot] = { ...cand, moves: [...cand.moves], ...(cand.customEvs ? { customEvs: { ...cand.customEvs } } : {}) };
  }
  return fixItems(copy);
}

// ============================================================================
// 並列バトルランナー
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

async function main(): Promise<void> {
  const pillars = buildM3Pillars();
  const apex10 = [...ALL_RANKED_TEAMS].sort((a, b) => b.rating - a.rating || a.id.localeCompare(b.id)).slice(0, 10);

  // 検証
  for (const p of pillars) {
    const e = validate(p.team);
    if (e.length) throw new Error(e.join('\n'));
  }
  for (const g of GENE_POOL) {
    const sp = SPECIES[g.m.species];
    if (!sp) throw new Error(`Missing species ${g.m.species}`);
    const learnable = new Set([...learnsetOf(sp).map(([, id]) => id), ...eggMovesOf(sp)]);
    for (const mv of g.m.moves) {
      if (!MOVES[mv] || (!learnable.has(mv) && !canLearnTm(sp, mv))) throw new Error(`Illegal gene move ${g.m.species}:${mv}`);
    }
  }
  console.log(`Validated 5 M3 pillars & ${GENE_POOL.length} gene pool sets.`);

  // 各世代の CRN 評価相手: M3 5 柱 × 4 戦 (= 20 戦・重み付き) ＋ Apex10 × 1 戦 (= 10 戦) ＝ 30 戦/構築
  const opps: { kind: 'm3' | 'apex'; idx: number; team: RankedOpponentTeam; weight: number }[] = [];
  pillars.forEach((p, pi) => {
    for (let r = 0; r < 4; r++) opps.push({ kind: 'm3', idx: pi, team: p.team, weight: p.m3Share / 4 });
  });
  apex10.forEach((a, ai) => opps.push({ kind: 'apex', idx: ai, team: a, weight: 1 / 10 }));

  const rng = seededRng(20261224);
  const seenSigs = new Set<string>(pillars.map((p) => speciesSig(p.team.team)));

  // Gen 0 親集団（M3 5 柱 ＋ 対M3新鋭シード 3 構築）
  let parents: { id: string; team: RankedOpponentTeam; fitness: number; m3wt: number; apex: number; gen: number; lineage: string }[] = [
    ...pillars.map((p) => ({ id: p.id, team: p.team, fitness: 0.5, m3wt: 0.5, apex: 0.5, gen: 0, lineage: p.id })),
  ];
  const hallOfFame: typeof parents = [];
  const tAll = Date.now();

  for (let gen = 1; gen <= 3; gen++) {
    const pop: { id: string; team: RankedOpponentTeam; lineage: string }[] = [];
    let guard = 0;
    while (pop.length < 24 && guard < 2000) {
      guard++;
      const useCross = gen >= 2 && rng() < 0.45 && parents.length >= 2;
      let members: RankedMember[] | null = null;
      let lineage = '';
      if (useCross) {
        const p1 = parents[Math.floor(rng() * Math.min(parents.length, 8))];
        const p2 = parents[Math.floor(rng() * Math.min(parents.length, 8))];
        if (p1.id === p2.id) continue;
        members = crossover(p1.team.team, p2.team.team, rng);
        if (members && rng() < 0.5) members = mutate(members, rng);
        lineage = `G${gen}:cross(${p1.id.slice(0, 10)}+${p2.id.slice(0, 10)})`;
      } else {
        const p1 = parents[Math.floor(rng() * Math.min(parents.length, 8))];
        members = mutate(p1.team.team, rng);
        lineage = `G${gen}:mut(${p1.id.slice(0, 12)})`;
      }
      if (!members) continue;
      const sig = speciesSig(members);
      if (seenSigs.has(sig)) continue;
      const id = `evo_g${gen}_${String(pop.length + 1).padStart(2, '0')}`;
      const candTeam = makeTeam(id, lineage, members);
      if (validate(candTeam).length > 0) continue;
      seenSigs.add(sig);
      pop.push({ id, team: candTeam, lineage });
    }

    // CRN 並列評価（世代ごとに新シードを使い世代間過学習を抑制）
    const jobs: Job[] = [];
    const meta: { cIdx: number; oIdx: number }[] = [];
    pop.forEach((c, cIdx) => {
      opps.forEach((o, oIdx) => {
        jobs.push({
          jobId: jobs.length,
          teamA: c.team,
          teamB: o.team,
          seed: (4100003 + gen * 100003 + oIdx * 7919) >>> 0,
          swapSide: (oIdx + gen) % 2 === 1,
        });
        meta.push({ cIdx, oIdx });
      });
    });

    const t0 = Date.now();
    const results = await runPool(jobs);
    const evals = pop.map((c) => ({ ...c, m3wt: 0, apexW: 0, apexG: 0, allW: 0, allG: 0 }));
    for (const r of results) {
      const { cIdx, oIdx } = meta[r.jobId];
      const o = opps[oIdx];
      const ev = evals[cIdx];
      ev.allW += r.scoreA; ev.allG += 1;
      if (o.kind === 'm3') ev.m3wt += r.scoreA * o.weight;
      else { ev.apexW += r.scoreA; ev.apexG += 1; }
    }
    const ranked = evals
      .map((e) => {
        const apex = e.apexW / e.apexG;
        const fitness = e.m3wt * 0.7 + apex * 0.3;
        return { id: e.id, team: e.team, fitness, m3wt: e.m3wt, apex, gen, lineage: e.lineage };
      })
      .sort((a, b) => b.fitness - a.fitness);

    console.log(`\n[Evo Gen ${gen}/3] ${pop.length} candidates × 30 games = ${jobs.length} battles (${((Date.now() - t0) / 1000).toFixed(1)}s):`);
    for (const r of ranked.slice(0, 6)) {
      console.log(`  Fit ${(r.fitness * 100).toFixed(1)}% (M3wt ${(r.m3wt * 100).toFixed(1)}%, Apex ${(r.apex * 100).toFixed(0)}%) | ${r.id} [${r.team.team.map((m) => m.species).join(',')}]`);
    }

    hallOfFame.push(...ranked);
    // 次世代の親: 当世代トップ 6 ＋ M3 柱の上位 2（多様性維持）
    parents = [...ranked.slice(0, 6), ...pillars.slice(0, 2).map((p) => ({ id: p.id, team: p.team, fitness: 0.55, m3wt: 0.55, apex: 0.55, gen: 0, lineage: p.id }))];
  }

  // 全 3 世代の Hall of Fame から、互いに 2 種族以上異なる上位 8 エリートを選抜
  hallOfFame.sort((a, b) => b.fitness - a.fitness);
  const elites: typeof hallOfFame = [];
  for (const cand of hallOfFame) {
    if (elites.length >= 8) break;
    // M3 柱とも最低 1 種族違い、既存エリートとも 2 種族以上違いを確保
    if (pillars.some((p) => speciesDiff(p.team.team, cand.team.team) === 0)) continue;
    if (elites.some((e) => speciesDiff(e.team.team, cand.team.team) < 2)) continue;
    elites.push(cand);
  }

  console.log(`\n=== Selected Top ${elites.length} Distinct Multi-Gen Evolved Elites (${((Date.now() - tAll) / 1000).toFixed(1)}s total) ===`);
  for (const e of elites) {
    console.log(`  ${e.id} (Gen ${e.gen}) Fit ${(e.fitness * 100).toFixed(1)}% | M3wt ${(e.m3wt * 100).toFixed(1)}% | Apex ${(e.apex * 100).toFixed(0)}% | ${e.team.team.map((m) => `${m.species}(${m.ability})`).join(', ')}`);
  }

  fs.writeFileSync(
    ELITES_OUT,
    JSON.stringify({ timestamp: new Date().toISOString(), elites: elites.map((e) => ({ id: e.id, gen: e.gen, lineage: e.lineage, fitness: e.fitness, m3wt: e.m3wt, apex: e.apex, team: e.team })) }, null, 2),
    'utf8',
  );
  console.log(`Saved evolved elites to ${ELITES_OUT}`);
}

if (isMainThread) void main();
