/**
 * Wave 2: M1 均衡（あまのじゃく二枚看板 49.3% / 新旧融合 18.7% / マジガクモエイBIG5 14.0% / 悪戯心ヌエガミ×サソリオン 12.5% / 極致EV 5.2%）
 * に対して、「M1 の覇権をさらに動かせる第 2 波チャレンジャー（新型・新構築）」を
 * 完全独立 Out-of-Sample 200 戦 ＋ M1 → M2 複製子動学で検証する。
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
import { ALL_RANKED_TEAMS, type RankedMember, type RankedOpponentTeam, type RankedRole } from '../../src/data/rankedTeams';
import type { Stats } from '../../src/data/schema';
import { SPECIES } from '../../src/data/species';
import { monsterFromSet, seededRng } from '../../src/game/facility';
import { buildSampleRoster, selectCpuThree } from '../../src/game/ranked';

const M = (
  role: RankedRole,
  species: string,
  ability: string,
  item: string,
  nature: string,
  ev: EvSpread,
  moves: string[],
  customEvs?: Partial<Stats>,
): RankedMember => (customEvs
  ? { tier: 5, role, species, ability, item, nature, ev, moves, customEvs }
  : { tier: 5, role, species, ability, item, nature, ev, moves });

function makeTeam(
  id: string,
  archetype: string,
  team: readonly [RankedMember, RankedMember, RankedMember, RankedMember, RankedMember, RankedMember],
): RankedOpponentTeam {
  return { id, cls: 'Wave2チャレンジャー', name: id, archetype, sprite: 'ace_f', bgm: 'champion_battle', rating: 1950, intro: '', lose: '', team };
}

function validate(t: RankedOpponentTeam): string[] {
  const errs: string[] = [];
  const banned = new Set(FACILITY_BANNED);
  const seenSp = new Set<string>();
  const seenIt = new Set<string>();
  for (const m of t.team) {
    const sp = SPECIES[m.species];
    if (!sp || banned.has(m.species) || seenSp.has(m.species)) errs.push(`${t.id}: sp ${m.species}`);
    seenSp.add(m.species);
    if (!ITEMS[m.item] || seenIt.has(m.item)) errs.push(`${t.id}: item ${m.item}`);
    seenIt.add(m.item);
    const validAb = [...(sp?.abilities ?? []), ...(sp?.hidden ? [sp.hidden] : [])];
    if (!ABILITIES[m.ability] || !validAb.includes(m.ability)) errs.push(`${t.id}: ab ${m.species}:${m.ability}`);
    if (!NATURE_BY_ID[m.nature] || new Set(m.moves).size !== 4) errs.push(`${t.id}: nat/mv ${m.species}`);
    const learnable = new Set([...learnsetOf(sp).map(([, id]) => id), ...eggMovesOf(sp)]);
    for (const mv of m.moves) if (!MOVES[mv] || (!learnable.has(mv) && !canLearnTm(sp, mv))) errs.push(`${t.id}: mv ${m.species}:${mv}`);
    const evs = resolveSetEvs(m);
    const vals = [evs.hp ?? 0, evs.atk ?? 0, evs.def ?? 0, evs.spa ?? 0, evs.spd ?? 0, evs.spe ?? 0];
    if (vals.some((v) => v < 0 || v > 252) || vals.reduce((a, b) => a + b, 0) > 510) errs.push(`${t.id}: ev ${m.species}`);
  }
  return errs;
}

// Wave 1 の M1 昇格 2 強（M1 環境側のメンバーとして組み込む）
function wave1M1Members(): RankedOpponentTeam[] {
  return [
    makeTeam('w1_h6_2_kumoei_big5', '[W1] マジガクモエイ入り新BIG5改', [
      M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
      M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
      M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
      M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
      M('wall', 'enzan', 'mold_breaker', 'moss', 'わんぱく', 'HB', ['hidaruma_tackle', 'hitoyasumi', 'doshin_doshin', 'gacchiri_guard'], { hp: 252, atk: 16, def: 236, spd: 4 }),
      M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
    ]),
    makeTeam('w1_h3_5_prankster_sasorion', '[W1] 悪戯心ヌエガミ×剣舞サソリオン', [
      M('pivot', 'nuegami', 'prankster', 'heavy_boots', 'おくびょう', 'CS', ['sutezerifu', 'mouichido', 'shibire_nami', 'yamiyo_mai']),
      M('sweeper', 'sasorion', 'poison_heal', 'poison_orb', 'ようき', 'AS', ['isami_mai', 'ooyure', 'mochimono_otoshi', 'migawari_ningyou']),
      M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
      M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
      M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
    ]),
  ];
}

// Wave 2: 対 M1（あまのじゃくサカマキ＆ゴウリキ・マジガクモエイ・悪戯心ヌエガミ×サソリオン）特化 8 チャレンジャー
function buildWave2Challengers(): { id: string; name: string; team: RankedOpponentTeam }[] {
  return [
    {
      id: 'w2_ice_fairy_unaware',
      name: 'W2-1 対M1: 氷電シデンカ×瞑想アケミコ×天然ワダツミ×クモエイ',
      team: makeTeam('w2_ice_fairy_unaware', 'W2-1 氷電シデンカ×瞑想アケミコ×天然ワダツミ×クモエイ', [
        M('sweeper', 'shidenka', 'electric_surge', 'one_scarf', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'inazuma_gaeri']),
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi'], { hp: 244, def: 188, spa: 28, spd: 20, spe: 28 }),
        M('wall', 'wadatsumi', 'unaware', 'heavy_boots', 'わんぱく', 'HB', ['yuge_bakuhatsu', 'dosshiri_press', 'hiebie_kiri', 'hane_tatamu'], { hp: 244, def: 204, spa: 4, spd: 52, spe: 4 }),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
      ]),
    },
    {
      id: 'w2_ougonki_kumoei_contrary_hunt',
      name: 'W2-2 対M1: 黄金オウゴンキ×マジガクモエイ×氷鋼フユガネ×アケミコ',
      team: makeTeam('w2_ougonki_kumoei_contrary_hunt', 'W2-2 黄金オウゴンキ×クモエイ×フユガネ×アケミコ', [
        M('sweeper', 'ougonki', 'golden_guard', 'covert_cloak', 'ずぶとい', 'HB', ['hisohiso_sakusen', 'kogane_ame', 'obake_dama', 'hitoyasumi'], { hp: 244, def: 188, spa: 28, spd: 36, spe: 12 }),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('breaker', 'fuyugane', 'iron_core', 'battle_vest', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure'], { hp: 220, atk: 252, def: 4, spd: 28, spe: 4 }),
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi'], { hp: 244, def: 188, spa: 28, spd: 20, spe: 28 }),
        M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w2_kumoei_akemiko_big5_fusion',
      name: 'W2-3 W1融合: マジガクモエイ×瞑想アケミコ×バクガン×クラゲノ×アオガネ×エンザン',
      team: makeTeam('w2_kumoei_akemiko_big5_fusion', 'W2-3 マジガクモエイ×瞑想アケミコ×BIG5融合', [
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('sweeper', 'akemiko', 'purifying_flame', 'clear_berry', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi'], { hp: 244, def: 188, spa: 28, spd: 20, spe: 28 }),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
        M('wall', 'enzan', 'mold_breaker', 'moss', 'わんぱく', 'HB', ['hidaruma_tackle', 'hitoyasumi', 'doshin_doshin', 'gacchiri_guard'], { hp: 252, atk: 16, def: 236, spd: 4 }),
      ]),
    },
    {
      id: 'w2_kumoei_prankster_sasorion',
      name: 'W2-4 W1融合: 悪戯心ヌエガミ×剣舞サソリオン×マジガクモエイ',
      team: makeTeam('w2_kumoei_prankster_sasorion', 'W2-4 悪戯心ヌエガミ×剣舞サソリオン×クモエイ', [
        M('pivot', 'nuegami', 'prankster', 'heavy_boots', 'おくびょう', 'CS', ['sutezerifu', 'mouichido', 'shibire_nami', 'yamiyo_mai']),
        M('sweeper', 'sasorion', 'poison_heal', 'poison_orb', 'ようき', 'AS', ['isami_mai', 'ooyure', 'mochimono_otoshi', 'migawari_ningyou']),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
      ]),
    },
    {
      id: 'w2_mukuroryu_shidenka_contrary_killer',
      name: 'W2-5 対M1超高速: ムクロリュ×シデンカ×アケミコ×クモエイ×アオガネ×バクガン',
      team: makeTeam('w2_mukuroryu_shidenka_contrary_killer', 'W2-5 超高速ムクロ×シデンカ×クモエイ対M1', [
        M('breaker', 'mukuroryu', 'infiltrator', 'one_glasses', 'おくびょう', 'CS', ['obake_dama', 'hoshifuru_ryuu', 'homura_ibuki', 'hirahira_gaeri'], { hp: 20, def: 4, spa: 236, spd: 4, spe: 244 }),
        M('sweeper', 'shidenka', 'electric_surge', 'one_scarf', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'inazuma_gaeri']),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w2_contrary_kumoei_hybrid',
      name: 'W2-6 M1上位融合: あまのじゃくサカマキ＆ゴウリキ×マジガクモエイ×バクガン',
      team: makeTeam('w2_contrary_kumoei_hybrid', 'W2-6 あまのじゃく二枚×マジガクモエイ×バクガン', [
        M('breaker', 'sakamaki', 'contrary', 'wise_glasses', 'ひかえめ', 'HC', ['hidamari_hou', 'homura_ibuki', 'hoshifuru_ryuu', 'kusabana_arashi'], { hp: 252, def: 52, spa: 156, spd: 48 }),
        M('sweeper', 'gouriki', 'contrary', 'resist_fairy', 'ようき', 'AS', ['zenryoku_randa', 'gyakufuu_kairiki', 'ukiishi_wana', 'dashinuki_attack'], { hp: 12, atk: 244, def: 4, spd: 4, spe: 244 }),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
      ]),
    },
    {
      id: 'w2_regen_kumoei_fortress',
      name: 'W2-7 再生力要塞改: シマクジラ×シックイ×ワダツミ×マジガクモエイ×オウゴンキ×バクガン',
      team: makeTeam('w2_regen_kumoei_fortress', 'W2-7 再生力要塞改（クモエイ×オウゴンキ入）', [
        M('wall', 'shimakujira', 'regenerator', 'battle_vest', 'ひかえめ', 'HC', ['oonami_zabun', 'kusabana_arashi', 'reiki_beam', 'daichi_unari']),
        M('wall', 'shikkui', 'regenerator', 'spike_helmet', 'わんぱく', 'HB', ['urameshi_konbou', 'dosshiri_press', 'yurameku_hidama', 'hitoyasumi']),
        M('wall', 'wadatsumi', 'unaware', 'heavy_boots', 'わんぱく', 'HB', ['yuge_bakuhatsu', 'dosshiri_press', 'hiebie_kiri', 'hane_tatamu']),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('sweeper', 'ougonki', 'golden_guard', 'moss', 'ずぶとい', 'HB', ['hisohiso_sakusen', 'kogane_ame', 'obake_dama', 'hitoyasumi']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w2_yabusame_kumoei_cm_akemiko_tr',
      name: 'W2-8 日照りトリル改: ゴコウソウ×エンザン×マジガクモエイ×瞑想アケミコ×アオガネ×バクガン',
      team: makeTeam('w2_yabusame_kumoei_cm_akemiko_tr', 'W2-8 日照りトリル改（クモエイ×瞑想アケミコ入）', [
        M('weather', 'gokousou', 'drought', 'heavy_boots', 'ずぶとい', 'HB', ['sakasama_heya', 'shakunetsu_hou', 'hidamari_hou', 'hibikiwataru_koe'], { hp: 244, def: 172, spa: 44, spd: 36, spe: 12 }),
        M('wall', 'enzan', 'mold_breaker', 'full_berry', 'わんぱく', 'HB', ['hidaruma_tackle', 'hitoyasumi', 'doshin_doshin', 'gacchiri_guard'], { hp: 252, atk: 16, def: 236, spd: 4 }),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
  ];
}

interface Job { jobId: number; teamA: RankedOpponentTeam; teamB: RankedOpponentTeam; seed: number; swapSide: boolean; }
interface Res { jobId: number; scoreA: number; }

function play(a: RankedOpponentTeam, b: RankedOpponentTeam, seed: number): number {
  const rA = buildSampleRoster(a, (seed ^ 0x1357) >>> 0);
  const rB = buildSampleRoster(b, (seed ^ 0x2468) >>> 0);
  const pA = selectCpuThree(a, rB, (seed ^ 0x1111) >>> 0, 1950).map((m, i) => monsterFromSet(m, 50, 1, ((seed + i * 31) >>> 0) || 1));
  const pB = selectCpuThree(b, rA, (seed ^ 0x2222) >>> 0, 1950).map((m, i) => monsterFromSet(m, 50, 1, ((seed + 100 + i * 37) >>> 0) || 1));
  const res = simulateBattle(pA, pB, {
    levelA: 4, levelB: 4, maxTurns: 60, rng: seededRng(seed || 1),
    battle: { previewRoster: [a.team.map((m) => m.species), b.team.map((m) => m.species)], noExp: true, noPrize: true },
  });
  return res.winner === 0 ? 1 : res.winner === 1 ? 0 : 0.5;
}

if (!isMainThread) {
  const { jobs } = workerData as { jobs: Job[] };
  parentPort!.postMessage(jobs.map((j) => ({ jobId: j.jobId, scoreA: j.swapSide ? 1 - play(j.teamB, j.teamA, j.seed) : play(j.teamA, j.teamB, j.seed) })));
}

async function runPool(jobs: Job[], nW = 4): Promise<Res[]> {
  const b: Job[][] = Array.from({ length: nW }, () => []);
  jobs.forEach((j, i) => b[i % nW].push(j));
  const parts = await Promise.all(b.filter((x) => x.length).map((bucket) => new Promise<Res[]>((res, rej) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { jobs: bucket }, execArgv: process.execArgv });
    w.on('message', res); w.on('error', rej);
  })));
  return parts.flat();
}

function wilson(w: number, n: number): { wr: number; lcb: number; ucb: number } {
  const p = w / n, z = 1.96, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d;
  const m = z * Math.sqrt((p * (1 - p) + z * z / (4 * n)) / n) / d;
  return { wr: p, lcb: Math.max(0, c - m), ucb: Math.min(1, c + m) };
}

function replicator(W: number[][], p0: number[], steps = 500, eta = 0.4): number[] {
  const n = W.length;
  let p = p0.map((x) => x / p0.reduce((a, b) => a + b, 0));
  const avg = new Array(n).fill(0);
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

async function main(): Promise<void> {
  const w2 = buildWave2Challengers();
  const w1 = wave1M1Members();
  for (const x of [...w1, ...w2.map((c) => c.team)]) {
    const errs = validate(x);
    if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
  }
  const byId = new Map(ALL_RANKED_TEAMS.map((t) => [t.id, t]));
  // M1 支配勢力 6 構築（現 M1 均衡の上位 6 柱）＋ M2 チャレンジャー 8 構築 ＝ 14 構築の完全総当たり（各ペア 20 戦・先後均等 = 1,820 戦）
  const m1Pillars: { id: string; label: string; initShare: number; team: RankedOpponentTeam }[] = [
    { id: 'sample_contrary_sniper', label: '[M1 49%] あまのじゃく二枚看板×スナイパー', initShare: 0.46, team: byId.get('sample_contrary_sniper')! },
    { id: 'ld_new_era_stan_19', label: '[M1 19%] 新旧融合ハイブリッドBIG6', initShare: 0.17, team: byId.get('ld_new_era_stan_19')! },
    { id: 'w1_h6_2_kumoei_big5', label: '[M1 14%] W1 マジガクモエイ入り新BIG5改', initShare: 0.13, team: w1[0] },
    { id: 'w1_h3_5_prankster_sasorion', label: '[M1 12%] W1 悪戯心ヌエガミ×剣舞サソリオン', initShare: 0.11, team: w1[1] },
    { id: 'ld_apex_stan_011', label: '[M1  5%] 極致カスタムEV・BIG5スタン', initShare: 0.05, team: byId.get('ld_apex_stan_011')! },
    { id: 'sample_electric_grass_surge', label: '[M1  1%] エレキ×グラス二重フィールド', initShare: 0.02, team: byId.get('sample_electric_grass_surge')! },
  ];
  const league = [
    ...m1Pillars.map((p) => ({ ...p, isW2: false })),
    ...w2.map((c) => ({ id: c.id, label: `[W2] ${c.name}`, initShare: 0.06 / w2.length, team: c.team, isW2: true })),
  ];

  const n = league.length;
  const reps = 20; // 各ペア 20 戦（先後 10 戦ずつ、計 1,820 戦・完全独立シード）
  const jobs: Job[] = [];
  const meta: { i: number; j: number }[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let r = 0; r < reps; r++) {
        jobs.push({
          jobId: jobs.length,
          teamA: league[i].team,
          teamB: league[j].team,
          seed: (7000001 + i * 10007 + j * 5003 + r * 8191) >>> 0,
          swapSide: r % 2 === 1,
        });
        meta.push({ i, j });
      }
    }
  }
  const t0 = Date.now();
  console.log(`[Wave 2 M1→M2] Full Round-Robin: ${n} teams (6 M1 Pillars + 8 Wave-2 Challengers) × ${reps} games/pair = ${jobs.length} AI4+ battles...`);
  const results = await runPool(jobs);
  const wSum = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const gCnt = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (const r of results) {
    const { i, j } = meta[r.jobId];
    wSum[i][j] += r.scoreA; gCnt[i][j] += 1;
    wSum[j][i] += 1 - r.scoreA; gCnt[j][i] += 1;
  }
  const W = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0.5 : wSum[i][j] / gCnt[i][j])));
  const eq = replicator(W, league.map((l) => l.initShare), 600, 0.35);

  const rows = league.map((l, i) => {
    let allW = 0, allG = 0, m1W = 0, m1G = 0;
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      allW += wSum[i][j]; allG += gCnt[i][j];
      if (!league[j].isW2) { m1W += wSum[i][j]; m1G += gCnt[i][j]; }
    }
    const ciM1 = wilson(m1W, m1G);
    return {
      id: l.id,
      label: l.label,
      isW2: l.isW2,
      initShare: l.initShare,
      eqShare: eq[i],
      rrWr: allW / allG,
      vsM1Wr: ciM1.wr,
      vsM1Lcb: ciM1.lcb,
      vsContrary: W[i][0],
      vsKumoeiBig5: W[i][2],
    };
  }).sort((a, b) => b.eqShare - a.eqShare || b.vsM1Lcb - a.vsM1Lcb);

  console.log(`\n=== Wave 2 Meta-Rotation Result (M1 → M2, ${((Date.now() - t0) / 1000).toFixed(1)}s) ===`);
  for (const r of rows) {
    console.log(
      `  Share ${(r.initShare * 100).toFixed(1).padStart(4)}%→${(r.eqShare * 100).toFixed(1).padStart(4)}% | vsM1 ${(r.vsM1Wr * 100).toFixed(1).padStart(5)}% (LCB ${(r.vsM1Lcb * 100).toFixed(1).padStart(4)}%) | vsContrary ${(r.vsContrary * 100).toFixed(0).padStart(3)}% | vsKumoei ${(r.vsKumoeiBig5 * 100).toFixed(0).padStart(3)}% | RR ${(r.rrWr * 100).toFixed(1).padStart(5)}% | ${r.label}`,
    );
  }
  const w2Share = rows.filter((r) => r.isW2).reduce((a, r) => a + r.eqShare, 0);
  console.log(`\n>>> Total Wave 2 Share Shift: 6.0% → ${(w2Share * 100).toFixed(1)}%`);

  const outPath = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/3a85f5e1-069c-4aab-8a7c-dfad7d1f53a2/scratch/challenger_wave2_results.json';
  fs.writeFileSync(outPath, JSON.stringify({ timestamp: new Date().toISOString(), rows, W, league: league.map((l) => ({ id: l.id, label: l.label, isW2: l.isW2 })) }, null, 2), 'utf8');
  console.log(`Saved Wave 2 results to ${outPath}`);
}

if (isMainThread) void main();
