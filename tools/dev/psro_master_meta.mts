/**
 * PSRO (Policy-Space Response Oracle) 全世代グランドチャンピオンズリーグ（M0〜M4 統合・真の収束均衡 M* の確定）
 *
 * Wave 1〜4（M0 → M1 → M2 → M3 → M4）で発掘・実証された全世代の代表王者 12 構築を、
 * 「偏りなしの一様初期分布」から全ペア 40 戦（先後 20 戦ずつ・完全新規シード・計 2,640 戦）で総当たりさせ、
 * 1,000 回 Beta 事後ブートストラップ複製子動学によって「全世代を統合した最終ナッシュ均衡近似 M*」を確定する。
 *
 * これにより、最新世代王者（W4-E5 等）が過去世代王者（M0 エレキグラス・W2-7 要塞等）の復権で
 * 自然に抑え込まれるか（完全循環すくみ）、それとも真に支配的かまで完全に可視化できる。
 *
 * 実行方法（コミット済みの 結果に 対応する ログは `npm run ranked:logs -- --target psro`）:
 *   npx rolldown tools/dev/psro_master_meta.mts --platform=node --format=esm -o tmp/psro.mjs
 *   node tmp/psro.mjs [--out FILE.json] [--log-dir DIR]
 *
 *   --out FILE     集計結果 JSON の 出力先（既定: tmp/psro/psro_master_meta_results.json）
 *   --log-dir DIR  2,640 戦の 個別ログ（matches.csv・battles.jsonl.gz・manifest.json）を 書き出す。
 *                  battles の 形式は sim_ranked_500.mts の ログと 同じ（text レベル）。
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as zlib from 'node:zlib';
import { execSync } from 'node:child_process';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { simulateBattle } from '../../src/battle/engine/sim';
import type { BattleEvent } from '../../src/battle/engine/state';
import { SPECIES } from '../../src/data/species';
import { type EvSpread } from '../../src/data/facility';
import {
  ALL_RANKED_TEAMS,
  type RankedMember,
  type RankedOpponentTeam,
  type RankedRole,
} from '../../src/data/rankedTeams';
import type { Stats } from '../../src/data/schema';
import { monsterFromSet, seededRng } from '../../src/game/facility';
import { buildSampleRoster, selectCpuThree } from '../../src/game/ranked';

const cliArgs = process.argv.slice(2);
const cliVal = (name: string): string | null => {
  const k = cliArgs.indexOf(name);
  return k !== -1 && cliArgs[k + 1] && !cliArgs[k + 1].startsWith('--') ? cliArgs[k + 1] : null;
};
const OUT_PATH = path.resolve(cliVal('--out') ?? 'tmp/psro/psro_master_meta_results.json');
const LOG_DIR = cliVal('--log-dir') ? path.resolve(cliVal('--log-dir')!) : null;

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
  return { id, cls: 'PSRO王者', name: id, archetype, sprite: 'ace_m', bgm: 'champion_battle', rating: 2100, intro: '', lose: '', team };
}

function buildGrandChampions(): { id: string; era: string; label: string; team: RankedOpponentTeam }[] {
  const byId = new Map(ALL_RANKED_TEAMS.map((t) => [t.id, t]));
  return [
    {
      id: 'm0_big5_hybrid',
      era: 'M0',
      label: '[M0] 新BIG5ハイブリッド',
      team: { ...byId.get('sample_big5_hybrid')!, id: 'm0_big5_hybrid' },
    },
    {
      id: 'm0_elec_grass',
      era: 'M0',
      label: '[M0] エレキ×グラス二重フィールド',
      team: { ...byId.get('sample_electric_grass_surge')!, id: 'm0_elec_grass' },
    },
    {
      id: 'm0_contrary_sniper',
      era: 'M0/M1',
      label: '[M0/M1] あまのじゃく二枚看板×スナイパー',
      team: { ...byId.get('sample_contrary_sniper')!, id: 'm0_contrary_sniper' },
    },
    {
      id: 'w1_kumoei_big5',
      era: 'W1',
      label: '[W1] マジガクモエイ入り新BIG5改',
      team: makeTeam('w1_kumoei_big5', 'マジガクモエイ入り新BIG5改', [
        M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
        M('wall', 'enzan', 'mold_breaker', 'moss', 'わんぱく', 'HB', ['hidaruma_tackle', 'hitoyasumi', 'doshin_doshin', 'gacchiri_guard'], { hp: 252, atk: 16, def: 236, spd: 4 }),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
      ]),
    },
    {
      id: 'w1_prankster_sasorion',
      era: 'W1',
      label: '[W1] 悪戯心ヌエガミ×剣舞サソリオン',
      team: makeTeam('w1_prankster_sasorion', '悪戯心ヌエガミ×剣舞サソリオン', [
        M('pivot', 'nuegami', 'prankster', 'heavy_boots', 'おくびょう', 'CS', ['sutezerifu', 'mouichido', 'shibire_nami', 'yamiyo_mai']),
        M('sweeper', 'sasorion', 'poison_heal', 'poison_orb', 'ようき', 'AS', ['isami_mai', 'ooyure', 'mochimono_otoshi', 'migawari_ningyou']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
        M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
      ]),
    },
    {
      id: 'w1_akemiko_ougonki',
      era: 'W1',
      label: '[W1] HB瞑想月光アケミコ×悪巧みオウゴンキ',
      team: makeTeam('w1_akemiko_ougonki', 'HB瞑想月光アケミコ×悪巧みオウゴンキ', [
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi'], { hp: 244, def: 188, spa: 28, spd: 20, spe: 28 }),
        M('sweeper', 'ougonki', 'golden_guard', 'covert_cloak', 'ずぶとい', 'HB', ['hisohiso_sakusen', 'kogane_ame', 'obake_dama', 'hitoyasumi'], { hp: 244, def: 188, spa: 28, spd: 36, spe: 12 }),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
        M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
      ]),
    },
    {
      id: 'w2_mukuro_shidenka',
      era: 'W2',
      label: '[W2] 超高速ムクロ×シデンカ×瞑想アケミコ×クモエイ',
      team: makeTeam('w2_mukuro_shidenka', '超高速ムクロ×シデンカ×クモエイ', [
        M('breaker', 'mukuroryu', 'infiltrator', 'one_glasses', 'おくびょう', 'CS', ['obake_dama', 'hoshifuru_ryuu', 'homura_ibuki', 'hirahira_gaeri'], { hp: 20, def: 4, spa: 236, spd: 4, spe: 244 }),
        M('sweeper', 'shidenka', 'electric_surge', 'one_scarf', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'inazuma_gaeri']),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w2_regen_fortress',
      era: 'W2',
      label: '[W2] 再生力要塞改（シマクジラ×シックイ×ワダツミ×クモエイ×オウゴンキ）',
      team: makeTeam('w2_regen_fortress', '再生力要塞改', [
        M('wall', 'shimakujira', 'regenerator', 'battle_vest', 'ひかえめ', 'HC', ['oonami_zabun', 'kusabana_arashi', 'reiki_beam', 'daichi_unari']),
        M('wall', 'shikkui', 'regenerator', 'spike_helmet', 'わんぱく', 'HB', ['urameshi_konbou', 'dosshiri_press', 'yurameku_hidama', 'hitoyasumi']),
        M('wall', 'wadatsumi', 'unaware', 'heavy_boots', 'わんぱく', 'HB', ['yuge_bakuhatsu', 'dosshiri_press', 'hiebie_kiri', 'hane_tatamu']),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('sweeper', 'ougonki', 'golden_guard', 'moss', 'ずぶとい', 'HB', ['hisohiso_sakusen', 'kogane_ame', 'obake_dama', 'hitoyasumi']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w2_contrary_kumoei',
      era: 'W2',
      label: '[W2] あまのじゃく二枚×マジガクモエイ×バクガン',
      team: makeTeam('w2_contrary_kumoei', 'あまのじゃく×クモエイ', [
        M('breaker', 'sakamaki', 'contrary', 'wise_glasses', 'ひかえめ', 'HC', ['hidamari_hou', 'homura_ibuki', 'hoshifuru_ryuu', 'kusabana_arashi'], { hp: 252, def: 52, spa: 156, spd: 48 }),
        M('sweeper', 'gouriki', 'contrary', 'resist_fairy', 'ようき', 'AS', ['zenryoku_randa', 'gyakufuu_kairiki', 'ukiishi_wana', 'dashinuki_attack'], { hp: 12, atk: 244, def: 4, spd: 4, spe: 244 }),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
      ]),
    },
    {
      id: 'w3_shinkaiou_fuyugane',
      era: 'W3',
      label: '[W3] 龍舞頑丈顎シンカイオウ×鉄芯フユガネ×天測ホシヨミ',
      team: makeTeam('w3_shinkaiou_fuyugane', '龍舞シンカイオウ×鉄芯フユガネ', [
        M('sweeper', 'shinkaiou', 'strong_jaw', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'garigari_kajiri', 'sakamaku_taki', 'shibuki_dash']),
        M('breaker', 'fuyugane', 'iron_core', 'battle_vest', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure'], { hp: 220, atk: 252, def: 4, spd: 28, spe: 4 }),
        M('breaker', 'hoshiyomi', 'tensoku', 'one_scarf', 'おくびょう', 'CS', ['yozora_no_shirube', 'fushigina_katamari', 'yakiharai', 'sutezerifu']),
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi'], { hp: 244, def: 188, spa: 28, spd: 20, spe: 28 }),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'w4_e5_oboro_fuyugane_kujira',
      era: 'W4',
      label: '[W4-E5] 型破りオボロ×鉄芯フユガネ×シマクジラ×瞑想アケミコ×ヤブサメ',
      team: makeTeam('w4_e5_oboro_fuyugane_kujira', 'W4-E5 進化G2 型破りオボロ×フユガネ×シマクジラ', [
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi'], { hp: 244, def: 188, spa: 28, spd: 20, spe: 28 }),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
        M('wall', 'shimakujira', 'regenerator', 'battle_vest', 'ひかえめ', 'HC', ['oonami_zabun', 'kusabana_arashi', 'reiki_beam', 'daichi_unari']),
        M('breaker', 'fuyugane', 'iron_core', 'heavy_boots', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure'], { hp: 220, atk: 252, def: 4, spd: 28, spe: 4 }),
        M('sweeper', 'oboromusha', 'mold_breaker', 'power_orb', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'shinobiyori', 'isami_mai']),
        M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
      ]),
    },
    {
      id: 'w4_e3_contrary_prankster',
      era: 'W4',
      label: '[W4-E3] あまのじゃく二枚×悪戯心ヌエガミ×エンザン×アオガネ',
      team: makeTeam('w4_e3_contrary_prankster', 'W4-E3 進化G3 あまのじゃく×悪戯心ヌエガミ', [
        M('breaker', 'sakamaki', 'contrary', 'wise_glasses', 'ひかえめ', 'HC', ['hidamari_hou', 'homura_ibuki', 'hoshifuru_ryuu', 'kusabana_arashi'], { hp: 252, def: 52, spa: 156, spd: 48 }),
        M('sweeper', 'gouriki', 'contrary', 'resist_fairy', 'ようき', 'AS', ['zenryoku_randa', 'gyakufuu_kairiki', 'ukiishi_wana', 'dashinuki_attack'], { hp: 12, atk: 244, def: 4, spd: 4, spe: 244 }),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
        M('wall', 'enzan', 'mold_breaker', 'moss', 'わんぱく', 'HB', ['hidaruma_tackle', 'hitoyasumi', 'doshin_doshin', 'gacchiri_guard'], { hp: 252, atk: 16, def: 236, spd: 4 }),
        M('pivot', 'nuegami', 'prankster', 'heavy_boots', 'おくびょう', 'CS', ['sutezerifu', 'mouichido', 'shibire_nami', 'yamiyo_mai']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
      ]),
    },
  ];
}

interface Job { jobId: number; teamA: RankedOpponentTeam; teamB: RankedOpponentTeam; seed: number; swapSide: boolean; }
interface PickLog { species: string; name: string; ability: string; item: string; nature: string; ev: string; moves: string[] }
interface PlayLog { turns: number; left: [number, number]; picksA: PickLog[]; picksB: PickLog[]; steps: { turn: number; msgs: string[]; ev: unknown[] }[] }
interface Res { jobId: number; scoreA: number; log?: PlayLog }

/** sim_ranked_500.mts の text レベルと 同じ 形 */
function compactEvent(e: BattleEvent): unknown[] | null {
  switch (e.t) {
    case 'send': return ['send', e.side, e.snap.species, e.snap.hp, e.snap.maxHp];
    case 'use': return ['use', e.side, e.move];
    case 'hit': return ['hit', e.side, e.eff, e.crit ? 1 : 0];
    case 'hp': return ['hp', e.side, e.hp];
    case 'faint': return ['faint', e.side];
    case 'status': return ['status', e.side, e.status];
    case 'boost': return ['boost', e.side, e.stat, e.delta];
    case 'weather': return ['weather', e.weather];
    case 'terrain': return ['terrain', e.terrain];
    case 'end': return ['end', e.result];
    default: return null;
  }
}

function play(a: RankedOpponentTeam, b: RankedOpponentTeam, seed: number, logOut?: { log?: PlayLog }): number {
  const rA = buildSampleRoster(a, (seed ^ 0x1357) >>> 0);
  const rB = buildSampleRoster(b, (seed ^ 0x2468) >>> 0);
  const pA = selectCpuThree(a, rB, (seed ^ 0x1111) >>> 0, 2100).map((m, i) =>
    monsterFromSet(m, 50, 1, ((seed + i * 31) >>> 0) || 1),
  );
  const pB = selectCpuThree(b, rA, (seed ^ 0x2222) >>> 0, 2100).map((m, i) =>
    monsterFromSet(m, 50, 1, ((seed + 100 + i * 37) >>> 0) || 1),
  );
  const steps: PlayLog['steps'] = [];
  const setsA = selectCpuThree(a, rB, (seed ^ 0x1111) >>> 0, 2100);
  const setsB = selectCpuThree(b, rA, (seed ^ 0x2222) >>> 0, 2100);
  const res = simulateBattle(pA, pB, {
    onEvents: logOut
      ? (events, turn) => {
        const msgs: string[] = [];
        const ev: unknown[] = [];
        for (const e of events) {
          if (e.t === 'msg') msgs.push(e.text);
          const c = compactEvent(e);
          if (c) ev.push(c);
        }
        steps.push({ turn, msgs, ev });
      }
      : undefined,
    levelA: 4, levelB: 4, maxTurns: 60, rng: seededRng(seed || 1),
    battle: { previewRoster: [a.team.map((m) => m.species), b.team.map((m) => m.species)], noExp: true, noPrize: true },
  });
  if (logOut) {
    // selectCpuThree は シード固定で 決定的なので、上と 同じ 3 体が 返る
    const setOf = (m: RankedMember): PickLog => ({
      species: m.species, name: SPECIES[m.species]?.name ?? m.species,
      ability: m.ability, item: m.item, nature: m.nature, ev: m.ev, moves: [...m.moves],
    });
    logOut.log = { turns: res.turns, left: res.left, picksA: setsA.map(setOf), picksB: setsB.map(setOf), steps };
  }
  return res.winner === 0 ? 1 : res.winner === 1 ? 0 : 0.5;
}

if (!isMainThread) {
  const { jobs, withLog } = workerData as { jobs: Job[]; withLog: boolean };
  parentPort!.postMessage(
    jobs.map((j): Res => {
      const out: { log?: PlayLog } | undefined = withLog ? {} : undefined;
      const scoreA = j.swapSide ? 1 - play(j.teamB, j.teamA, j.seed, out) : play(j.teamA, j.teamB, j.seed, out);
      return { jobId: j.jobId, scoreA, log: out?.log };
    }),
  );
}

async function runPool(jobs: Job[], nW = 4): Promise<Res[]> {
  const b: Job[][] = Array.from({ length: nW }, () => []);
  jobs.forEach((j, i) => b[i % nW].push(j));
  const parts = await Promise.all(
    b.filter((x) => x.length).map(
      (bucket) => new Promise<Res[]>((res, rej) => {
        const w = new Worker(new URL(import.meta.url), { workerData: { jobs: bucket, withLog: !!LOG_DIR }, execArgv: process.execArgv });
        w.on('message', res); w.on('error', rej);
      }),
    ),
  );
  return parts.flat();
}

function wilson(w: number, n: number): { wr: number; lcb: number; ucb: number } {
  const p = w / n; const z = 1.96; const d = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / d;
  const m = (z * Math.sqrt((p * (1 - p) + (z * z) / (4 * n)) / n)) / d;
  return { wr: p, lcb: Math.max(0, c - m), ucb: Math.min(1, c + m) };
}

function replicator(W: number[][], p0: number[], steps = 1200, eta = 0.25): number[] {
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

async function main(): Promise<void> {
  const champs = buildGrandChampions();
  const n = champs.length;
  const reps = 40; // 66 pairs × 40 games = 2,640 fresh AI4+ battles
  const jobs: Job[] = [];
  const meta: { i: number; j: number }[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let r = 0; r < reps; r++) {
        jobs.push({
          jobId: jobs.length,
          teamA: champs[i].team, teamB: champs[j].team,
          seed: (31415927 + i * 21001 + j * 9103 + r * 6151) >>> 0,
          swapSide: r % 2 === 1,
        });
        meta.push({ i, j });
      }
    }
  }
  const t0 = Date.now();
  console.log(`[PSRO Grand Champions League M*] ${n} All-Era Champions × ${reps} games/pair = ${jobs.length} fresh AI4+ battles...`);
  const results = await runPool(jobs);
  const wSum = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const gCnt = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (const r of results) {
    const { i, j } = meta[r.jobId];
    wSum[i][j] += r.scoreA; gCnt[i][j] += 1;
    wSum[j][i] += 1 - r.scoreA; gCnt[j][i] += 1;
  }
  const W = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0.5 : wSum[i][j] / gCnt[i][j])));
  const uniformP = new Array<number>(n).fill(1 / n);
  const ptEq = replicator(W, uniformP, 1200, 0.25);

  // 1,000x Beta-posterior bootstrap from UNIFORM prior
  const rng = seededRng(20261231);
  const randNorm = () => Math.sqrt(-2 * Math.log(Math.max(1e-12, rng()))) * Math.cos(2 * Math.PI * rng());
  const randGamma = (a: number): number => {
    if (a < 1) return randGamma(a + 1) * Math.pow(Math.max(1e-12, rng()), 1 / a);
    const d = a - 1 / 3; const c = 1 / Math.sqrt(9 * d);
    while (true) {
      let x = 0, v = 0; do { x = randNorm(); v = 1 + c * x; } while (v <= 0);
      v = v * v * v; const u = rng();
      if (u < 1 - 0.0331 * x * x * x * x) return d * v;
      if (Math.log(Math.max(1e-12, u)) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
    }
  };
  const randBeta = (a: number, b: number) => { const x = randGamma(a); return x / (x + randGamma(b)); };
  const samples: number[][] = Array.from({ length: n }, () => []);
  for (let b = 0; b < 1000; b++) {
    const Mb = Array.from({ length: n }, () => new Array<number>(n).fill(0.5));
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const p = randBeta(wSum[i][j] + 0.5, gCnt[i][j] - wSum[i][j] + 0.5);
      Mb[i][j] = p; Mb[j][i] = 1 - p;
    }
    const eq = replicator(Mb, uniformP, 800, 0.25);
    eq.forEach((v, i) => samples[i].push(v));
  }

  const rows = champs.map((c, i) => {
    let allW = 0, allG = 0;
    for (let j = 0; j < n; j++) if (i !== j) { allW += wSum[i][j]; allG += gCnt[i][j]; }
    const ci = wilson(allW, allG);
    const arr = [...samples[i]].sort((a, b) => a - b);
    const bootMean = arr.reduce((a, b) => a + b, 0) / arr.length;
    const bootP10 = arr[Math.floor(arr.length * 0.1)];
    const bootP90 = arr[Math.floor(arr.length * 0.9)];
    const pGe5 = arr.filter((x) => x >= 0.05).length / arr.length;
    // ナッシュ均衡に対する期待勝率（exploitability 指標）
    const vsEq = W[i].reduce((a, v, j) => a + v * bootMean, 0);
    return {
      id: c.id, era: c.era, label: c.label,
      pointShare: ptEq[i], bootMean, bootP10, bootP90, pGe5,
      rrWr: ci.wr, rrLcb: ci.lcb, rrUcb: ci.ucb,
      vsW4E5: W[i][10], vsW4E3: W[i][11],
      matchups: W[i],
    };
  }).sort((a, b) => b.bootMean - a.bootMean || b.rrWr - a.rrWr);

  // 真の期待勝率 vs M* (BootMean 分布) を計算して均衡の完成度 (Exploitability) を測定
  const bootVec = champs.map((c) => rows.find((r) => r.id === c.id)!.bootMean);
  const expVsMaster = champs.map((_, i) => W[i].reduce((a, v, j) => a + v * bootVec[j], 0));
  const maxExploit = Math.max(...expVsMaster) - 0.5;

  console.log(`\n=== PSRO All-Generation Master Meta M* (${((Date.now() - t0) / 1000).toFixed(1)}s, 40g/pair + 1,000x Bootstrap, Uniform Prior) ===`);
  for (const r of rows) {
    const idx = champs.findIndex((c) => c.id === r.id);
    console.log(
      `  BootMean ${(r.bootMean * 100).toFixed(1).padStart(4)}% [10-90%: ${(r.bootP10 * 100).toFixed(1).padStart(4)}-${(r.bootP90 * 100).toFixed(1).padStart(4)}%] (P>=5% ${(r.pGe5 * 100).toFixed(0).padStart(3)}%) | RR ${(r.rrWr * 100).toFixed(1).padStart(5)}% | vsM* ${(expVsMaster[idx] * 100).toFixed(1).padStart(5)}% | vsE5 ${(r.vsW4E5 * 100).toFixed(0).padStart(3)}% | ${r.label}`,
    );
  }
  console.log(`\n>>> Nash Exploitability of M* (max_i E[win vs M*] - 50%): +${(maxExploit * 100).toFixed(2)}%`);

  // 種族採用シェア（M* 均衡における実効採用率！）
  const spShare = new Map<string, number>();
  for (const r of rows) {
    const team = champs.find((c) => c.id === r.id)!.team;
    for (const m of team.team) spShare.set(m.species, (spShare.get(m.species) ?? 0) + r.bootMean);
  }
  console.log('\n=== Effective Species Usage in Converged Master Meta M* ===');
  for (const [sp, sh] of [...spShare.entries()].sort((a, b) => b[1] - a[1])) {
    if (sh >= 0.01) console.log(`  ${sp.padEnd(14)}: ${(sh * 100).toFixed(1)}%`);
  }

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify({ timestamp: new Date().toISOString(), rows, W, maxExploit, champs: champs.map((c) => ({ id: c.id, era: c.era, label: c.label })) }, null, 2), 'utf8');
  console.log(`Saved PSRO Master Meta M* to ${OUT_PATH}`);

  if (LOG_DIR) writePsroLogs(LOG_DIR, champs, jobs, results, (Date.now() - t0) / 1000);
}

function writePsroLogs(
  dir: string,
  champs: { id: string; era: string; label: string; team: RankedOpponentTeam }[],
  jobs: Job[],
  results: Res[],
  elapsedSec: number,
): void {
  fs.mkdirSync(dir, { recursive: true });
  const byJob = new Map(results.map((r) => [r.jobId, r]));
  const idxOf = new Map(champs.map((c, i) => [c.team, i]));
  const header = ['match_id', 'pair_a', 'pair_b', 'side_a_id', 'side_b_id', 'winner', 'turns', 'left_a', 'left_b',
    'a_lead', 'a_back1', 'a_back2', 'b_lead', 'b_back1', 'b_back2', 'seed', 'swapped'];
  const rows: string[] = [header.join(',')];
  const lines: string[] = [];
  for (const j of jobs) {
    const r = byJob.get(j.jobId)!;
    const log = r.log!;
    // 実際の A 側（player）/ B 側（enemy）
    const sideA = j.swapSide ? j.teamB : j.teamA;
    const sideB = j.swapSide ? j.teamA : j.teamB;
    const sideScore = j.swapSide ? 1 - r.scoreA : r.scoreA;
    const winner = sideScore === 1 ? 'A' : sideScore === 0 ? 'B' : 'draw';
    rows.push([
      j.jobId, j.teamA.id, j.teamB.id, sideA.id, sideB.id, winner, log.turns, log.left[0], log.left[1],
      ...log.picksA.map((p) => p.species), ...log.picksB.map((p) => p.species), j.seed, j.swapSide ? 1 : 0,
    ].join(','));
    lines.push(JSON.stringify({
      matchId: j.jobId, seed: j.seed, winner, turns: log.turns, left: log.left,
      a: { idx: idxOf.get(sideA), id: sideA.id, name: champs[idxOf.get(sideA)!].label, picks: log.picksA },
      b: { idx: idxOf.get(sideB), id: sideB.id, name: champs[idxOf.get(sideB)!].label, picks: log.picksB },
      steps: log.steps,
    }));
  }
  fs.writeFileSync(path.join(dir, 'matches.csv'), rows.join('\n') + '\n', 'utf8');
  fs.writeFileSync(path.join(dir, 'battles.jsonl.gz'), zlib.gzipSync(Buffer.from(lines.join('\n') + '\n', 'utf8')));
  fs.writeFileSync(path.join(dir, 'champions.json'), JSON.stringify(champs.map((c, i) => ({ idx: i, id: c.id, era: c.era, label: c.label, team: c.team.team })), null, 1), 'utf8');
  const git = (cmd: string): string | null => {
    try { return execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; }
  };
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({
    generatedAt: new Date().toISOString(),
    generator: 'tools/dev/psro_master_meta.mts',
    git: { commit: git('git rev-parse HEAD'), branch: git('git rev-parse --abbrev-ref HEAD'), dirty: (git('git status --porcelain') ?? '') !== '' },
    settings: { format: '6→3 single', level: 50, aiLevelA: 4, aiLevelB: 4, maxTurns: 60, gamesPerPair: 40, selectionRating: 2100 },
    counts: { champions: champs.length, matches: jobs.length },
    elapsedSec: +elapsedSec.toFixed(1),
    results: path.relative(dir, OUT_PATH),
  }, null, 2), 'utf8');
  console.log(`Wrote ${jobs.length} PSRO battle logs to ${dir}`);
}

if (isMainThread) void main();
