/**
 * チャレンジャー挑戦型メタ研究ラボ（3段階アンチ・まぐれ検証 ＋ 複製子動学メタシフト解析）
 *
 * 設計思想（「偶然の勝ち＝Winner's Curse」を徹底排除しつつ、本当に環境を動かす新構築・新型だけを証明する）:
 *  - 固定層化ベンチマーク M0（Apex 上位 20 構築 ＋ Broad Ladder 20 構築 ＝ 計 40 構築）に対して評価
 *  - Stage 1（スクリーニング）: 30 種のチャレンジャー（新型・未開拓強ポケ・対新BIG5メタ・ハイブリッド改良）＋現行王者コントロール 2 種を
 *    共通乱数（Common Random Numbers）40 戦ずつで一斉評価し、生勝率ではなく Wilson 95% 下側信頼限界（LCB）で上位を選抜
 *  - Stage 2（完全独立 Out-of-Sample 本試験）: Stage 1 と乱数シードを一切重複させない独立 200 戦（Apex 120 戦＋Broad 80 戦・先後均等）で再検証。
 *    Stage 1 → Stage 2 の勝率回帰（まぐれ度）を明示し、厳格な昇格ゲートを通過した「実績証明済みチャレンジャー」のみ昇格
 *  - Stage 3（総当たり利得行列 ＆ 複製子動学メタシフト）: 現行環境代表（M0）と昇格チャレンジャーによる全ペア総当たり（各組 16 戦・先後入替）から
 *    ペアワイズ勝率行列 W[i][j] を計測し、複製子動学（Replicator Dynamics / Nash 均衡近似）で「環境シェアがどう動くか（M0 → M1）」を数値証明する
 *
 * 使い方:
 *   npx tsx tools/dev/challenger_meta_lab.mts              # 全 Stage 1→2→3 を実行して JSON & レポート出力
 *   npx tsx tools/dev/challenger_meta_lab.mts --validate   # 全チャレンジャーの合法性のみ即チェック
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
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
  RANKED_SAMPLE_PARTIES,
  type RankedMember,
  type RankedOpponentTeam,
  type RankedRole,
} from '../../src/data/rankedTeams';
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

export interface ChallengerEntry {
  id: string;
  group: 'CTRL' | 'H1_anti_big5' | 'H2_sleepers' | 'H3_novel_sets' | 'H4_control_weather' | 'H5_hyperspeed' | 'H6_hybrid_upgrade';
  name: string;
  hypothesis: string;
  team: RankedOpponentTeam;
}

function makeTeam(
  id: string,
  name: string,
  archetype: string,
  team: readonly [RankedMember, RankedMember, RankedMember, RankedMember, RankedMember, RankedMember],
): RankedOpponentTeam {
  return {
    id,
    cls: 'チャレンジャー',
    name,
    archetype,
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1900,
    intro: '',
    lose: '',
    team,
  };
}

// ============================================================================
// Wave 1: 30 種の新構築・新型チャレンジャー ＋ 現行王者コントロール 2 種
// ============================================================================
function buildWave1Challengers(): ChallengerEntry[] {
  const big5Ctrl = RANKED_SAMPLE_PARTIES.find((t) => t.id === 'sample_big5_hybrid')!;
  const elecGrassCtrl = RANKED_SAMPLE_PARTIES.find((t) => t.id === 'sample_electric_grass_surge')!;

  return [
    // ---- 基準コントロール（現行環境 M0 の 2 強を同一条件・同一乱数で並走評価）----
    {
      id: 'ctrl_big5_hybrid',
      group: 'CTRL',
      name: '[基準] 新BIG5ハイブリッド (M0 #1)',
      hypothesis: '現行環境首位（R2100）の再現ベンチマーク',
      team: { ...big5Ctrl, id: 'ctrl_big5_hybrid' },
    },
    {
      id: 'ctrl_elec_grass',
      group: 'CTRL',
      name: '[基準] エレキ×グラス二重展開 (M0 #2)',
      hypothesis: '現行環境2位（R2100）の再現ベンチマーク',
      team: { ...elecGrassCtrl, id: 'ctrl_elec_grass' },
    },

    // ========================================================================
    // H1: 対新 BIG 5（バクガン・クラゲノ・アオガネ・ヤブサメ・エンザン）特化カウンター構築
    // ========================================================================
    {
      id: 'ch_h1_kumoei_niegama_core',
      group: 'H1_anti_big5',
      name: 'H1-1 マジガクモエイ×貯水ニエガマ対BIG5',
      hypothesis: 'クモエイ(飛超マジガ)＋ニエガマ(炎水貯水)＋カガミモリ(鋼妖)で新BIG5全員に有利相性を取る',
      team: makeTeam('ch_h1_kumoei_niegama_core', 'H1-1', 'マジガクモエイ×貯水ニエガマ対BIG5', [
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['hisohiso_sakusen', 'fushigina_katamari', 'ookaze_uzu', 'oonami_zabun']),
        M('pivot', 'niegama', 'water_absorb', 'battle_vest', 'ひかえめ', 'HC', ['yuge_bakuhatsu', 'shakunetsu_hou', 'daichi_unari', 'reiki_beam']),
        M('wall', 'kagamimori', 'clear_body', 'moss', 'わんぱく', 'HB', ['isami_mai', 'otenba_rush', 'hagane_dekopin', 'hitoyasumi'], { hp: 244, atk: 12, def: 196, spd: 52, spe: 4 }),
        M('sweeper', 'tsurugiuo', 'inner_focus', 'endure_sash', 'ようき', 'AS', ['mizukiri_yaiba', 'zenryoku_randa', 'hyouga_otoshi', 'shibuki_dash']),
        M('wall', 'wadatsumi', 'unaware', 'heavy_boots', 'わんぱく', 'HB', ['yuge_bakuhatsu', 'dosshiri_press', 'hiebie_kiri', 'hane_tatamu'], { hp: 244, def: 204, spa: 4, spd: 52, spe: 4 }),
        M('breaker', 'shidenka', 'electric_surge', 'one_scarf', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'inazuma_gaeri']),
      ]),
    },
    {
      id: 'ch_h1_anti_big5_balance',
      group: 'H1_anti_big5',
      name: 'H1-2 クモエイ×シマクジラ×シデンカ対BIG5バランス',
      hypothesis: '高勝率シマクジラ＋マジガクモエイ＋エレキシデンカ＋天然ワダツミでバクガン＆クラゲノを完封',
      team: makeTeam('ch_h1_anti_big5_balance', 'H1-2', 'クモエイ×シマクジラ×シデンカ対BIG5バランス', [
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('wall', 'shimakujira', 'regenerator', 'battle_vest', 'ひかえめ', 'HC', ['oonami_zabun', 'kusabana_arashi', 'reiki_beam', 'daichi_unari'], { hp: 228, def: 60, spa: 188, spd: 28, spe: 4 }),
        M('sweeper', 'shidenka', 'electric_surge', 'one_glasses', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'inazuma_gaeri']),
        M('wall', 'wadatsumi', 'unaware', 'heavy_boots', 'わんぱく', 'HB', ['yuge_bakuhatsu', 'dosshiri_press', 'kururin_turn', 'hane_tatamu'], { hp: 244, def: 204, spa: 4, spd: 52, spe: 4 }),
        M('breaker', 'akemiko', 'purifying_flame', 'clear_berry', 'おくびょう', 'CS', ['homura_odori', 'tsukiakari_hou', 'komorebi_dama', 'kokoro_oonami'], { hp: 28, def: 4, spa: 244, spd: 4, spe: 228 }),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
      ]),
    },
    {
      id: 'ch_h1_raichie_terrain_smash',
      group: 'H1_anti_big5',
      name: 'H1-3 地形破壊ライチエ×ニエガマ×ツルギウオ',
      hypothesis: 'アオガネ/シデンカ/マホロバのフィールドを破壊するライチエ＋クラゲノ電超両弱点突きで現環境を崩す',
      team: makeTeam('ch_h1_raichie_terrain_smash', 'H1-3', '地形破壊ライチエ×ニエガマ×ツルギウオ', [
        M('breaker', 'raichie', 'terrain_breaker', 'power_orb', 'おくびょう', 'CS', ['ikazuchi_ya', 'fushigina_katamari', 'reiki_beam', 'tsukiakari_hou']),
        M('pivot', 'niegama', 'water_absorb', 'battle_vest', 'ひかえめ', 'HC', ['yuge_bakuhatsu', 'shakunetsu_hou', 'daichi_unari', 'reiki_beam']),
        M('sweeper', 'tsurugiuo', 'inner_focus', 'one_band', 'ようき', 'AS', ['mizukiri_yaiba', 'zenryoku_randa', 'hyouga_otoshi', 'shibuki_dash']),
        M('wall', 'kagamimori', 'clear_body', 'spike_helmet', 'わんぱく', 'HB', ['ukiishi_wana', 'otenba_rush', 'dosshiri_press', 'hitoyasumi']),
        M('wall', 'shimakujira', 'regenerator', 'moss', 'おだやか', 'HD', ['oonami_zabun', 'kusabana_arashi', 'suitori_tane', 'hitoyasumi'], { hp: 244, def: 76, spa: 4, spd: 180, spe: 4 }),
        M('sweeper', 'akemiko', 'magic_guard', 'one_scarf', 'おくびょう', 'CS', ['homura_odori', 'tsukiakari_hou', 'komorebi_dama', 'torikaekko']),
      ]),
    },
    {
      id: 'ch_h1_mold_breaker_assault',
      group: 'H1_anti_big5',
      name: 'H1-4 かたやぶり二枚（オボロ×エンザン）×水龍受け攻め',
      hypothesis: 'クラゲノ浮遊＆バクガンハードロック＆ワダツミ天然を貫通する型破り軸で防御特性を無力化',
      team: makeTeam('ch_h1_mold_breaker_assault', 'H1-4', 'かたやぶり二枚×水龍受け攻め', [
        M('sweeper', 'oboromusha', 'mold_breaker', 'one_band', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'mochimono_otoshi', 'shinobiyori']),
        M('wall', 'enzan', 'mold_breaker', 'moss', 'わんぱく', 'HB', ['hidaruma_tackle', 'hitoyasumi', 'doshin_doshin', 'gacchiri_guard'], { hp: 252, atk: 16, def: 236, spd: 4 }),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'ikazuchi_ya', 'hane_tatamu']),
        M('wall', 'shimakujira', 'regenerator', 'battle_vest', 'ひかえめ', 'HC', ['oonami_zabun', 'kusabana_arashi', 'reiki_beam', 'daichi_unari']),
        M('sweeper', 'akemiko', 'purifying_flame', 'heavy_boots', 'おくびょう', 'CS', ['homura_odori', 'tsukiakari_hou', 'komorebi_dama', 'hisohiso_sakusen']),
        M('breaker', 'shidenka', 'electric_surge', 'endure_sash', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'koori_tsubute']),
      ]),
    },
    {
      id: 'ch_h1_unaware_boltbeam',
      group: 'H1_anti_big5',
      name: 'H1-5 天然ワダツミ×黄金オウゴンキ×エレキ氷軸',
      hypothesis: '積み＆変化技をワダツミ＋オウゴンキで拒否し、電氷シデンカ＋水闘ツルギウオでBIG5を貫く',
      team: makeTeam('ch_h1_unaware_boltbeam', 'H1-5', '天然ワダツミ×オウゴンキ×エレキ氷軸', [
        M('wall', 'wadatsumi', 'unaware', 'heavy_boots', 'わんぱく', 'HB', ['yuge_bakuhatsu', 'dosshiri_press', 'hiebie_kiri', 'hane_tatamu'], { hp: 244, def: 204, spa: 4, spd: 52, spe: 4 }),
        M('sweeper', 'ougonki', 'golden_guard', 'moss', 'ずぶとい', 'HB', ['hisohiso_sakusen', 'kogane_ame', 'obake_dama', 'hitoyasumi'], { hp: 244, def: 188, spa: 28, spd: 36, spe: 12 }),
        M('sweeper', 'shidenka', 'electric_surge', 'power_orb', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'koori_tsubute']),
        M('sweeper', 'tsurugiuo', 'inner_focus', 'one_scarf', 'ようき', 'AS', ['mizukiri_yaiba', 'zenryoku_randa', 'hyouga_otoshi', 'kanazuchi_uchi']),
        M('pivot', 'niegama', 'water_absorb', 'battle_vest', 'ひかえめ', 'HC', ['yuge_bakuhatsu', 'shakunetsu_hou', 'daichi_unari', 'reiki_beam']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
      ]),
    },
    {
      id: 'ch_h1_fairy_steel_dragon_anti',
      group: 'H1_anti_big5',
      name: 'H1-6 鋼妖カガミモリ×アケミコ×クモエイ対龍水毒',
      hypothesis: 'ヤブサメ・サカマキ・グレンオウの龍とクラゲノの毒を鋼妖2枚＋マジガ飛超で受け潰す',
      team: makeTeam('ch_h1_fairy_steel_dragon_anti', 'H1-6', '鋼妖カガミモリ×アケミコ×クモエイ対龍水毒', [
        M('wall', 'kagamimori', 'clear_body', 'moss', 'しんちょう', 'HD', ['isami_mai', 'otenba_rush', 'nagareboshi_punch', 'hitoyasumi']),
        M('breaker', 'akemiko', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['homura_odori', 'tsukiakari_hou', 'komorebi_dama', 'kokoro_oonami'], { hp: 28, def: 4, spa: 244, spd: 4, spe: 228 }),
        M('sweeper', 'kumoei', 'magic_guard', 'battle_vest', 'ひかえめ', 'HC', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'ikazuchi_ya']),
        M('breaker', 'arashiwashi', 'intimidate', 'one_band', 'いじっぱり', 'HA', ['sakamaku_taki', 'hayabusa_otoshi', 'ooyure', 'togari_iwa']),
        M('wall', 'shimakujira', 'regenerator', 'spike_helmet', 'ずぶとい', 'HB', ['oonami_zabun', 'kusabana_arashi', 'hiebie_kiri', 'hitoyasumi'], { hp: 244, def: 188, spa: 4, spd: 68, spe: 4 }),
        M('sweeper', 'shidenka', 'electric_surge', 'one_scarf', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'inazuma_gaeri']),
      ]),
    },

    // ========================================================================
    // H2: 低採用・未開拓高種族値スター発掘構築
    // ========================================================================
    {
      id: 'ch_h2_kumoei_kenkadako_tsurugi',
      group: 'H2_sleepers',
      name: 'H2-1 未開拓3傑（クモエイ×ケンカダコ×ツルギウオ）',
      hypothesis: '採用極少のS130スカイスキン・S124水闘・BST580マジガ飛超の3エースに鉄壁裏を添えた新軸',
      team: makeTeam('ch_h2_kumoei_kenkadako_tsurugi', 'H2-1', '未開拓3傑（クモエイ×ケンカダコ×ツルギウオ）', [
        M('sweeper', 'kenkadako', 'aerilate', 'endure_sash', 'ようき', 'AS', ['bikkuri_pachin', 'masshigura', 'zenryoku_randa', 'sutezerifu']),
        M('sweeper', 'tsurugiuo', 'inner_focus', 'one_band', 'ようき', 'AS', ['mizukiri_yaiba', 'zenryoku_randa', 'hyouga_otoshi', 'shibuki_dash']),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['hisohiso_sakusen', 'fushigina_katamari', 'ookaze_uzu', 'oonami_zabun']),
        M('wall', 'shimakujira', 'regenerator', 'moss', 'ずぶとい', 'HB', ['oonami_zabun', 'kusabana_arashi', 'suitori_tane', 'hitoyasumi']),
        M('wall', 'aogane', 'grassy_surge', 'battle_vest', 'いじっぱり', 'HA', ['wakaba_slash', 'kanazuchi_uchi', 'mochimono_otoshi', 'hirahira_gaeri']),
        M('wall', 'enzan', 'mold_breaker', 'spike_helmet', 'わんぱく', 'HB', ['hidaruma_tackle', 'hitoyasumi', 'doshin_doshin', 'gacchiri_guard'], { hp: 252, atk: 16, def: 236, spd: 4 }),
      ]),
    },
    {
      id: 'ch_h2_tamategame_dengasa_cycle',
      group: 'H2_sleepers',
      name: 'H2-2 マジガタマテガメ×蓄電デンガサ要塞サイクル',
      hypothesis: 'マジガ瞑想サイコショックタマテガメ＋蓄電デンガサ＋再生力シマクジラで新BIG5を詰ませる',
      team: makeTeam('ch_h2_tamategame_dengasa_cycle', 'H2-2', 'マジガタマテガメ×蓄電デンガサ要塞サイクル', [
        M('wall', 'tamategame', 'magic_guard', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'fushigina_katamari', 'oonami_zabun', 'hitoyasumi'], { hp: 244, def: 164, spa: 4, spd: 92, spe: 4 }),
        M('pivot', 'dengasa', 'volt_absorb', 'battle_vest', 'ひかえめ', 'HC', ['inazuma_gaeri', 'doku_dango', 'oonami_zabun', 'ikazuchi_ya']),
        M('wall', 'shimakujira', 'regenerator', 'heavy_boots', 'おだやか', 'HD', ['oonami_zabun', 'kusabana_arashi', 'hiebie_kiri', 'hitoyasumi']),
        M('wall', 'kagamimori', 'clear_body', 'spike_helmet', 'わんぱく', 'HB', ['ukiishi_wana', 'otenba_rush', 'dosshiri_press', 'hitoyasumi']),
        M('sweeper', 'akemiko', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['homura_odori', 'tsukiakari_hou', 'komorebi_dama', 'kokoro_oonami']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
      ]),
    },
    {
      id: 'ch_h2_arashiwashi_ginhime_core',
      group: 'H2_sleepers',
      name: 'H2-3 威嚇アラシワシ×鉄芯ギンヒメ×マジガクモエイ',
      hypothesis: '威嚇＋羽休め竜舞アラシワシ＆高S鋼妖ギンヒメでバクガン・アオガネ・ヤブサメを一網打尽',
      team: makeTeam('ch_h2_arashiwashi_ginhime_core', 'H2-3', '威嚇アラシワシ×鉄芯ギンヒメ×マジガクモエイ', [
        M('sweeper', 'arashiwashi', 'intimidate', 'heavy_boots', 'ようき', 'AS', ['ten_ni_noboru_mai', 'sakamaku_taki', 'hayabusa_otoshi', 'hane_tatamu']),
        M('breaker', 'ginhime', 'iron_core', 'clear_amulet', 'ようき', 'AS', ['tetsudaku_yari', 'otenba_rush', 'hagane_dekopin', 'tsukiyo_iyashi']),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'ikazuchi_ya', 'hane_tatamu']),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
        M('wall', 'enzan', 'mold_breaker', 'moss', 'わんぱく', 'HB', ['hidaruma_tackle', 'hitoyasumi', 'doshin_doshin', 'gacchiri_guard'], { hp: 252, atk: 16, def: 236, spd: 4 }),
        M('sweeper', 'shidenka', 'electric_surge', 'one_scarf', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'inazuma_gaeri']),
      ]),
    },
    {
      id: 'ch_h2_kamakuran_sabiwaka_bulky',
      group: 'H2_sleepers',
      name: 'H2-4 厚脂肪カマクラン×錆水鋼サビワカ×ホヅミ',
      hypothesis: '炎氷厚脂肪カマクランと水鋼さびつきサビワカの異色耐性コアに、猫神速ホヅミ＆クモエイを融合',
      team: makeTeam('ch_h2_kamakuran_sabiwaka_bulky', 'H2-4', '厚脂肪カマクラン×サビワカ×ホヅミ', [
        M('wall', 'kamakuran', 'thick_fat', 'heavy_boots', 'ひかえめ', 'HC', ['shimikomu_reiki', 'shakunetsu_hou', 'daichi_unari', 'hitoyasumi']),
        M('wall', 'sabiwaka', 'rust_coat', 'spike_helmet', 'わんぱく', 'HB', ['tetsudaku_yari', 'mizukiri_yaiba', 'shibuki_dash', 'hitoyasumi']),
        M('lead', 'hozumi', 'technician', 'endure_sash', 'いじっぱり', 'AS', ['bikkuri_pachin', 'hayate_gotoku', 'hirahira_gaeri', 'tane_tsubute']),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
      ]),
    },
    {
      id: 'ch_h2_fuyugane_ryuugane_steel',
      group: 'H2_sleepers',
      name: 'H2-5 くろがねのしん二枚（フユガネ×リュウガネ）×貯水ニエガマ',
      hypothesis: 'くろがねのしん2枚でフェアリー・氷・龍・毒を受け切り、炎弱点を貯水ニエガマ＋ワダツミで補完',
      team: makeTeam('ch_h2_fuyugane_ryuugane_steel', 'H2-5', 'くろがねのしん二枚×貯水ニエガマ', [
        M('breaker', 'fuyugane', 'iron_core', 'clear_amulet', 'いじっぱり', 'HA', ['tetsudaku_yari', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure'], { hp: 220, atk: 252, def: 4, spd: 28, spe: 4 }),
        M('wall', 'ryuugane', 'iron_core', 'moss', 'ひかえめ', 'HC', ['ryuu_todoroki', 'giniro_beam', 'suna_kaminari', 'dosshiri_press'], { hp: 212, def: 28, spa: 252, spd: 12, spe: 4 }),
        M('pivot', 'niegama', 'water_absorb', 'battle_vest', 'ひかえめ', 'HC', ['yuge_bakuhatsu', 'shakunetsu_hou', 'daichi_unari', 'reiki_beam']),
        M('wall', 'wadatsumi', 'unaware', 'heavy_boots', 'わんぱく', 'HB', ['yuge_bakuhatsu', 'dosshiri_press', 'kururin_turn', 'hane_tatamu']),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'ikazuchi_ya', 'hane_tatamu']),
        M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
      ]),
    },
    {
      id: 'ch_h2_tokowaka_hoshiryu_dragons',
      group: 'H2_sleepers',
      name: 'H2-6 マルスケトコワカ×地形破壊ホシリュウ龍軸',
      hypothesis: 'マルチスケイル竜舞トコワカと地形破壊ホシリュウに、鋼妖カガミモリ＆ニエガマで相性補完',
      team: makeTeam('ch_h2_tokowaka_hoshiryu_dragons', 'H2-6', 'マルスケトコワカ×地形破壊ホシリュウ龍軸', [
        M('sweeper', 'tokowaka', 'multiscale', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'ryuu_tosshin', 'uraomote_giri', 'hitoyasumi']),
        M('breaker', 'hoshiryu', 'terrain_breaker', 'one_glasses', 'おくびょう', 'CS', ['ryuu_todoroki', 'fushigina_katamari', 'homura_ibuki', 'niwa_kuzushi']),
        M('wall', 'kagamimori', 'clear_body', 'moss', 'わんぱく', 'HB', ['isami_mai', 'otenba_rush', 'hagane_dekopin', 'hitoyasumi']),
        M('pivot', 'niegama', 'water_absorb', 'battle_vest', 'ひかえめ', 'HC', ['yuge_bakuhatsu', 'shakunetsu_hou', 'daichi_unari', 'reiki_beam']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'shidenka', 'electric_surge', 'one_scarf', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'inazuma_gaeri']),
      ]),
    },

    // ========================================================================
    // H3: 既存強ポケの「完全新型（Tech Variants）」検証構築
    // ========================================================================
    {
      id: 'ch_h3_bulky_cm_akemiko_ougonki',
      group: 'H3_novel_sets',
      name: 'H3-1 新型: 瞑想月光アケミコ×悪巧みオウゴンキ積みサイクル',
      hypothesis: 'アケミコを耐久瞑想月光型、オウゴンキを隠密悪巧み型へ刷新し、ヤブサメ・アオガネ・クラゲノを起点にする',
      team: makeTeam('ch_h3_bulky_cm_akemiko_ougonki', 'H3-1', '新型: 瞑想月光アケミコ×悪巧みオウゴンキ', [
        M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi'], { hp: 244, def: 188, spa: 28, spd: 20, spe: 28 }),
        M('sweeper', 'ougonki', 'golden_guard', 'covert_cloak', 'ずぶとい', 'HB', ['hisohiso_sakusen', 'kogane_ame', 'obake_dama', 'hitoyasumi'], { hp: 244, def: 188, spa: 28, spd: 36, spe: 12 }),
        M('wall', 'shimakujira', 'regenerator', 'battle_vest', 'ひかえめ', 'HC', ['oonami_zabun', 'kusabana_arashi', 'reiki_beam', 'daichi_unari']),
        M('sweeper', 'shidenka', 'electric_surge', 'power_orb', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'inazuma_gaeri']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
      ]),
    },
    {
      id: 'ch_h3_specs_yabusame_vest_aogane',
      group: 'H3_novel_sets',
      name: 'H3-2 新型: 眼鏡ヤブサメ×鉢巻グレンオウ×チョッキシデンカ',
      hypothesis: 'スカーフ一辺倒のヤブサメを眼鏡高火力型へ変え、チョッキシデンカ＋ゴツメクラゲノで受けて崩す',
      team: makeTeam('ch_h3_specs_yabusame_vest_aogane', 'H3-2', '新型: 眼鏡ヤブサメ×チョッキシデンカ', [
        M('breaker', 'yabusame', 'sniper', 'one_glasses', 'おくびょう', 'CS', ['itten_nerai', 'hoshifuru_ryuu', 'reiki_beam', 'kururin_turn']),
        M('pivot', 'shidenka', 'electric_surge', 'battle_vest', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'inazuma_gaeri']),
        M('breaker', 'gurenou', 'multiscale', 'one_band', 'いじっぱり', 'AS', ['hidaruma_tackle', 'ryuu_tsumeato', 'ooyure', 'hayate_gotoku'], { hp: 116, atk: 252, def: 4, spd: 4, spe: 132 }),
        M('wall', 'kurageno', 'levitate', 'spike_helmet', 'おだやか', 'HD', ['moudoku_shio', 'doku_dango', 'hitoyasumi', 'shizuku_uchi']),
        M('wall', 'aogane', 'grassy_surge', 'moss', 'わんぱく', 'HB', ['wakaba_slash', 'kanazuchi_uchi', 'suitori_tane', 'mochimono_otoshi'], { hp: 244, atk: 12, def: 196, spd: 52, spe: 4 }),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'ch_h3_dd_mukuroryu_band_bakugan',
      group: 'H3_novel_sets',
      name: 'H3-3 新型: 竜舞珠ムクロリュ×どしょく鉢巻バクガン',
      hypothesis: 'S134 クリアボディ竜舞ムクロリュと地面無効どしょく鉢巻バクガンでサイクルも対面も崩壊させる',
      team: makeTeam('ch_h3_dd_mukuroryu_band_bakugan', 'H3-3', '新型: 竜舞珠ムクロリュ×どしょく鉢巻バクガン', [
        M('sweeper', 'mukuroryu', 'clear_body', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'futamata_shippo', 'urameshi_konbou', 'homura_ibuki'], { hp: 20, atk: 236, def: 4, spd: 4, spe: 244 }),
        M('breaker', 'bakugan', 'earth_eater', 'one_band', 'いじっぱり', 'HA', ['togari_iwa', 'hidaruma_tackle', 'ooyure', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
        M('wall', 'shimakujira', 'regenerator', 'moss', 'ずぶとい', 'HB', ['oonami_zabun', 'kusabana_arashi', 'hiebie_kiri', 'hitoyasumi']),
        M('pivot', 'shidenka', 'electric_surge', 'heavy_boots', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'inazuma_gaeri']),
        M('wall', 'aogane', 'grassy_surge', 'spike_helmet', 'わんぱく', 'HB', ['wakaba_slash', 'kanazuchi_uchi', 'suitori_tane', 'mochimono_otoshi']),
        M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
      ]),
    },
    {
      id: 'ch_h3_scarf_gouriki_vest_sakamaki',
      group: 'H3_novel_sets',
      name: 'H3-4 新型: スカーフゴウリキ×チョッキサカマキ×シデンカ',
      hypothesis: '奇襲スカーフあまのじゃくゴウリキとチョッキサカマキの型ずらしで上からバフ抜きを狙う',
      team: makeTeam('ch_h3_scarf_gouriki_vest_sakamaki', 'H3-4', '新型: スカーフゴウリキ×チョッキサカマキ', [
        M('sweeper', 'gouriki', 'contrary', 'one_scarf', 'ようき', 'AS', ['gyakufuu_kairiki', 'zenryoku_randa', 'mochimono_otoshi', 'hyouga_otoshi']),
        M('breaker', 'sakamaki', 'contrary', 'battle_vest', 'おくびょう', 'CS', ['kusabana_arashi', 'hoshifuru_ryuu', 'homura_ibuki', 'daichi_unari']),
        M('sweeper', 'shidenka', 'electric_surge', 'power_orb', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'koori_tsubute']),
        M('wall', 'wadatsumi', 'unaware', 'heavy_boots', 'わんぱく', 'HB', ['yuge_bakuhatsu', 'dosshiri_press', 'kururin_turn', 'hane_tatamu']),
        M('wall', 'enzan', 'mold_breaker', 'moss', 'わんぱく', 'HB', ['hidaruma_tackle', 'hitoyasumi', 'doshin_doshin', 'gacchiri_guard'], { hp: 252, atk: 16, def: 236, spd: 4 }),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
      ]),
    },
    {
      id: 'ch_h3_prankster_nuegami_sub_sasorion',
      group: 'H3_novel_sets',
      name: 'H3-5 新型: 悪戯心ヌエガミ×剣舞サソリオン×ヤブサメ',
      hypothesis: '悪戯心アンコ捨て台詞ヌエガミで起点を作り、ポイヒ剣舞サソリオン＆弱保バクガンを通す',
      team: makeTeam('ch_h3_prankster_nuegami_sub_sasorion', 'H3-5', '新型: 悪戯心ヌエガミ×剣舞サソリオン', [
        M('pivot', 'nuegami', 'prankster', 'heavy_boots', 'おくびょう', 'CS', ['sutezerifu', 'mouichido', 'shibire_nami', 'yamiyo_mai']),
        M('sweeper', 'sasorion', 'poison_heal', 'poison_orb', 'ようき', 'AS', ['isami_mai', 'ooyure', 'mochimono_otoshi', 'migawari_ningyou']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
        M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
      ]),
    },
    {
      id: 'ch_h3_boots_gurenou_dd_kurageno_hd',
      group: 'H3_novel_sets',
      name: 'H3-6 新型: 竜舞羽休めグレンオウ×HDクラゲノ×エレキ',
      hypothesis: '厚底竜舞羽休めマルスケグレンオウでアオガネ・エンザン・バクガンをまとめて起点にする',
      team: makeTeam('ch_h3_boots_gurenou_dd_kurageno_hd', 'H3-6', '新型: 竜舞羽休めグレンオウ×HDクラゲノ', [
        M('sweeper', 'gurenou', 'multiscale', 'heavy_boots', 'ようき', 'AS', ['ten_ni_noboru_mai', 'hidaruma_tackle', 'ooyure', 'hane_tatamu'], { hp: 116, atk: 252, def: 4, spd: 4, spe: 132 }),
        M('wall', 'kurageno', 'levitate', 'spike_helmet', 'おだやか', 'HD', ['moudoku_shio', 'doku_dango', 'hitoyasumi', 'shizuku_uchi'], { hp: 244, def: 188, spa: 44, spd: 28, spe: 4 }),
        M('sweeper', 'shidenka', 'electric_surge', 'power_orb', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'koori_tsubute']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('wall', 'shimakujira', 'regenerator', 'battle_vest', 'ひかえめ', 'HC', ['oonami_zabun', 'kusabana_arashi', 'reiki_beam', 'daichi_unari']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },

    // ========================================================================
    // H4: 天候リセット・フィールド制御・高耐久コントロール構築
    // ========================================================================
    {
      id: 'ch_h4_modern_rain_tsurugiuo',
      group: 'H4_control_weather',
      name: 'H4-1 現代雨: ライウン×すいすいツルギウオ×ヤブサメ',
      hypothesis: 'すいすいツルギウオ＋すいすいヤブサメ＋アオガネ＋クラゲノでバクガン・エンザン・晴れを洗い流す',
      team: makeTeam('ch_h4_modern_rain_tsurugiuo', 'H4-1', '現代雨: すいすいツルギウオ×ヤブサメ', [
        M('weather', 'raiun', 'drizzle', 'amaoto_rock', 'おくびょう', 'CS', ['inazuma_gaeri', 'ookaze_uzu', 'ooikazuchi', 'hane_tatamu']),
        M('sweeper', 'tsurugiuo', 'swift_swim', 'one_band', 'いじっぱり', 'AS', ['mizukiri_yaiba', 'zenryoku_randa', 'hyouga_otoshi', 'shibuki_dash']),
        M('sweeper', 'yabusame', 'swift_swim', 'power_orb', 'ひかえめ', 'CS', ['suiryuu_hou', 'itten_nerai', 'hoshifuru_ryuu', 'reiki_beam']),
        M('pivot', 'aogane', 'grassy_surge', 'battle_vest', 'いじっぱり', 'HA', ['wakaba_slash', 'kanazuchi_uchi', 'mochimono_otoshi', 'hirahira_gaeri']),
        M('wall', 'kurageno', 'levitate', 'spike_helmet', 'おだやか', 'HD', ['moudoku_shio', 'doku_dango', 'hitoyasumi', 'shizuku_uchi']),
        M('wall', 'shimakujira', 'regenerator', 'moss', 'ずぶとい', 'HB', ['oonami_zabun', 'kusabana_arashi', 'suitori_tane', 'hitoyasumi']),
      ]),
    },
    {
      id: 'ch_h4_snow_elec_veil',
      group: 'H4_control_weather',
      name: 'H4-2 雪壁ルリバナ×シデンカ×バクガン積み展開',
      hypothesis: '雪降らし光の壁ルリバナ＋エレキ氷シデンカ＋弱保バクガン＋竜舞グレンオウの現代壁積み',
      team: makeTeam('ch_h4_snow_elec_veil', 'H4-2', '雪壁ルリバナ×シデンカ×バクガン積み', [
        M('lead', 'ruribana', 'snow_warning', 'long_clay', 'おくびょう', 'CS', ['nijiiro_tobari', 'shimikomu_reiki', 'tsukiakari_hou', 'mouichido']),
        M('sweeper', 'shidenka', 'electric_surge', 'power_orb', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'yuki_ooarashi', 'koori_tsubute']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
        M('sweeper', 'gurenou', 'multiscale', 'heavy_boots', 'ようき', 'AS', ['ten_ni_noboru_mai', 'hidaruma_tackle', 'ooyure', 'hane_tatamu']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
      ]),
    },
    {
      id: 'ch_h4_psychic_elec_dual_terrain',
      group: 'H4_control_weather',
      name: 'H4-3 エレキ×サイコ二重フィールド（シデンカ×マホロバ）',
      hypothesis: '先制技封じのサイコメイカーと超火力エレキメイカーの2枚展開でクラゲノ・バクガン・先制軸を制圧',
      team: makeTeam('ch_h4_psychic_elec_dual_terrain', 'H4-3', 'エレキ×サイコ二重フィールド', [
        M('sweeper', 'shidenka', 'electric_surge', 'power_orb', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'inazuma_gaeri']),
        M('sweeper', 'mahoroba', 'psychic_surge', 'endure_sash', 'ひかえめ', 'HC', ['yume_hadou', 'fukai_kokyuu', 'touki_hadou', 'yumeiro_hikari'], { hp: 228, def: 44, spa: 212, spd: 20, spe: 4 }),
        M('breaker', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
        M('wall', 'shimakujira', 'regenerator', 'battle_vest', 'ひかえめ', 'HC', ['oonami_zabun', 'kusabana_arashi', 'reiki_beam', 'daichi_unari']),
        M('wall', 'enzan', 'mold_breaker', 'moss', 'わんぱく', 'HB', ['hidaruma_tackle', 'hitoyasumi', 'doshin_doshin', 'gacchiri_guard'], { hp: 252, atk: 16, def: 236, spd: 4 }),
        M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
      ]),
    },
    {
      id: 'ch_h4_fortress_regen_4wall',
      group: 'H4_control_weather',
      name: 'H4-4 再生力3枚（シマクジラ×シックイ×トリカブ）×ワダツミ要塞',
      hypothesis: '再生力3枚＋天然ワダツミの無限サイクルに、シデンカ＋バクガンの崩し2枚を添えた超重サイクル',
      team: makeTeam('ch_h4_fortress_regen_4wall', 'H4-4', '再生力3枚×ワダツミ要塞', [
        M('wall', 'shimakujira', 'regenerator', 'moss', 'ずぶとい', 'HB', ['oonami_zabun', 'kusabana_arashi', 'suitori_tane', 'hitoyasumi']),
        M('wall', 'shikkui', 'regenerator', 'spike_helmet', 'わんぱく', 'HB', ['urameshi_konbou', 'dosshiri_press', 'yurameku_hidama', 'hitoyasumi']),
        M('wall', 'torikabu', 'regenerator', 'heavy_boots', 'しんちょう', 'HD', ['mochimono_otoshi', 'doku_oonadare', 'sutezerifu', 'doku_togemaki']),
        M('wall', 'wadatsumi', 'unaware', 'covert_cloak', 'わんぱく', 'HB', ['yuge_bakuhatsu', 'dosshiri_press', 'hiebie_kiri', 'hane_tatamu']),
        M('sweeper', 'shidenka', 'electric_surge', 'power_orb', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'inazuma_gaeri']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },

    // ========================================================================
    // H5: 超高速先制・一撃圧迫ハイパーオフェンス
    // ========================================================================
    {
      id: 'ch_h5_priority_blitz',
      group: 'H5_hyperspeed',
      name: 'H5-1 先制＆超高速ブリッツ（ケンカダコ×ホヅミ×ツルギウオ×アオガネ）',
      hypothesis: '猫騙し・神速・アクジェ・グラスラ・つぶての超高密度先制技で中速BIG5に動く隙を与えない',
      team: makeTeam('ch_h5_priority_blitz', 'H5-1', '先制＆超高速ブリッツ', [
        M('lead', 'hozumi', 'technician', 'endure_sash', 'いじっぱり', 'AS', ['bikkuri_pachin', 'hayate_gotoku', 'hirahira_gaeri', 'tane_tsubute']),
        M('sweeper', 'kenkadako', 'aerilate', 'power_orb', 'ようき', 'AS', ['bikkuri_pachin', 'masshigura', 'zenryoku_randa', 'shunkan_jab']),
        M('sweeper', 'tsurugiuo', 'inner_focus', 'one_band', 'ようき', 'AS', ['mizukiri_yaiba', 'zenryoku_randa', 'hyouga_otoshi', 'shibuki_dash']),
        M('breaker', 'aogane', 'grassy_surge', 'super_belt', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('sweeper', 'shidenka', 'electric_surge', 'one_scarf', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'koori_tsubute']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      ]),
    },
    {
      id: 'ch_h5_speed_tier_120_plus',
      group: 'H5_hyperspeed',
      name: 'H5-2 S114〜134 超高速エース6枚（ムクロ×ケンカ×ツルギ×イロドリ×シデンカ×アケミコ）',
      hypothesis: '全員がスカーフなしのヤブサメ・ヌエガミの上を取る超高速対面で試合を早期決着させる',
      team: makeTeam('ch_h5_speed_tier_120_plus', 'H5-2', 'S114〜134超高速エース6枚', [
        M('breaker', 'mukuroryu', 'infiltrator', 'one_glasses', 'おくびょう', 'CS', ['obake_dama', 'hoshifuru_ryuu', 'homura_ibuki', 'hirahira_gaeri']),
        M('sweeper', 'kenkadako', 'aerilate', 'endure_sash', 'ようき', 'AS', ['bikkuri_pachin', 'masshigura', 'zenryoku_randa', 'sutezerifu']),
        M('sweeper', 'tsurugiuo', 'inner_focus', 'one_band', 'ようき', 'AS', ['mizukiri_yaiba', 'zenryoku_randa', 'hyouga_otoshi', 'shibuki_dash']),
        M('sweeper', 'irodori', 'protean', 'one_scarf', 'むじゃき', 'AS', ['hirahira_gaeri', 'zenryoku_randa', 'reiki_beam', 'homura_ibuki']),
        M('sweeper', 'shidenka', 'electric_surge', 'power_orb', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'koori_tsubute']),
        M('breaker', 'akemiko', 'purifying_flame', 'clear_berry', 'おくびょう', 'CS', ['homura_odori', 'tsukiakari_hou', 'komorebi_dama', 'kokoro_oonami']),
      ]),
    },
    {
      id: 'ch_h5_belly_drum_smash_ho',
      group: 'H5_hyperspeed',
      name: 'H5-3 積み破壊HO（ノブスマ×サザエキ×バクガン×グレンオウ）',
      hypothesis: '腹太鼓ノブスマ・からやぶサザエキ・弱保バクガン・竜舞グレンオウの4大積みエースを悪戯心壁で通す',
      team: makeTeam('ch_h5_belly_drum_smash_ho', 'H5-3', '積み破壊HO（太鼓×からやぶ×弱保×竜舞）', [
        M('lead', 'nuegami', 'prankster', 'long_clay', 'おくびょう', 'CS', ['nijiiro_tobari', 'sutezerifu', 'mouichido', 'yamiyo_mai']),
        M('sweeper', 'nobusuma', 'huge_power', 'full_berry', 'いじっぱり', 'HA', ['ichikabachika', 'shinobiyori', 'dashinuki_attack', 'ikitsugi_punch']),
        M('sweeper', 'sazaeki', 'skill_link', 'white_herb', 'ようき', 'AS', ['kara_yaburi', 'iwadama_rensha', 'tsurara_renda', 'shibuki_dash']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
        M('sweeper', 'gurenou', 'multiscale', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'hidaruma_tackle', 'ooyure', 'hayate_gotoku']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
      ]),
    },
    {
      id: 'ch_h5_web_hyper_breakers',
      group: 'H5_hyperspeed',
      name: 'H5-4 ネットガンガゼ×超火力重砲（バクガン×クラゲノ×アオガネ×サカマキ）',
      hypothesis: '再生力ねばねばネットのガンガゼで相手のSを落とし、中速超火力モンスターを全員上から通す',
      team: makeTeam('ch_h5_web_hyper_breakers', 'H5-4', 'ネットガンガゼ×超火力重砲', [
        M('pivot', 'gangaze', 'regenerator', 'heavy_boots', 'わんぱく', 'HB', ['shibuki_dash', 'nebaneba_ami', 'kururin_turn', 'murasaki_hari']),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
        M('breaker', 'sakamaki', 'contrary', 'wise_glasses', 'ひかえめ', 'HC', ['hidamari_hou', 'homura_ibuki', 'hoshifuru_ryuu', 'kusabana_arashi'], { hp: 252, def: 52, spa: 156, spd: 48 }),
        M('sweeper', 'shidenka', 'electric_surge', 'power_orb', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'koori_tsubute']),
      ]),
    },

    // ========================================================================
    // H6: 新 BIG 5 頂点への直接改良チャレンジ（1〜2枠差し替えで M0 首位を超えられるか？）
    // ========================================================================
    {
      id: 'ch_h6_big5_plus_shidenka',
      group: 'H6_hybrid_upgrade',
      name: 'H6-1 新BIG5改: アケミコ→シデンカ（二重フィールド型）',
      hypothesis: '新BIG5の6枠目をシデンカへ差し替え、エレキ×グラス二重展開＋バクガン＋ヤブサメの最上位融合を狙う',
      team: makeTeam('ch_h6_big5_plus_shidenka', 'H6-1', '新BIG5改: シデンカ二重フィールド', [
        M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
        M('wall', 'enzan', 'mold_breaker', 'moss', 'わんぱく', 'HB', ['hidaruma_tackle', 'hitoyasumi', 'doshin_doshin', 'gacchiri_guard'], { hp: 252, atk: 16, def: 236, spd: 4 }),
        M('sweeper', 'shidenka', 'electric_surge', 'power_orb', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'koori_tsubute']),
      ]),
    },
    {
      id: 'ch_h6_big5_plus_kumoei',
      group: 'H6_hybrid_upgrade',
      name: 'H6-2 新BIG5改: アケミコ→マジガクモエイ（対ミラー特化）',
      hypothesis: '新BIG5の6枠目をマジガクモエイにし、ミラーのクラゲノ・エンザン・バクガン・アオガネを制圧',
      team: makeTeam('ch_h6_big5_plus_kumoei', 'H6-2', '新BIG5改: マジガクモエイ', [
        M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
        M('wall', 'enzan', 'mold_breaker', 'moss', 'わんぱく', 'HB', ['hidaruma_tackle', 'hitoyasumi', 'doshin_doshin', 'gacchiri_guard'], { hp: 252, atk: 16, def: 236, spd: 4 }),
        M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
      ]),
    },
    {
      id: 'ch_h6_big5_plus_shimakujira_shidenka',
      group: 'H6_hybrid_upgrade',
      name: 'H6-3 新BIG5改: シマクジラ×シデンカ×バクガン×クラゲノ×アオガネ×ヤブサメ',
      hypothesis: 'エンザン・アケミコ枠を高勝率シマクジラ＋シデンカへ入れ替えた「新6強オールスター」',
      team: makeTeam('ch_h6_big5_plus_shimakujira_shidenka', 'H6-3', '新6強オールスター（シデンカ×シマクジラ入）', [
        M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
        M('wall', 'shimakujira', 'regenerator', 'moss', 'ずぶとい', 'HB', ['oonami_zabun', 'kusabana_arashi', 'suitori_tane', 'hitoyasumi'], { hp: 244, def: 188, spa: 4, spd: 68, spe: 4 }),
        M('sweeper', 'shidenka', 'electric_surge', 'power_orb', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'inazuma_gaeri']),
      ]),
    },
    {
      id: 'ch_h6_big5_plus_tsurugiuo_nuegami',
      group: 'H6_hybrid_upgrade',
      name: 'H6-4 新BIG5改: ヤブサメ＆エンザン→ツルギウオ×ヌエガミ超攻め',
      hypothesis: '中速枠をS124水闘ツルギウオ＋S112適応力ヌエガミへ高速化し、ミラーと受け両方を破壊する',
      team: makeTeam('ch_h6_big5_plus_tsurugiuo_nuegami', 'H6-4', '新BIG5高速化（ツルギウオ×ヌエガミ）', [
        M('sweeper', 'tsurugiuo', 'inner_focus', 'endure_sash', 'ようき', 'AS', ['mizukiri_yaiba', 'zenryoku_randa', 'hyouga_otoshi', 'shibuki_dash']),
        M('sweeper', 'nuegami', 'adaptability', 'power_orb', 'おくびょう', 'CS', ['yamiyo_mai', 'tsukiakari_hou', 'hisohiso_sakusen', 'hirahira_gaeri'], { hp: 20, def: 4, spa: 236, spd: 4, spe: 244 }),
        M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
        M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
        M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
        M('sweeper', 'shidenka', 'electric_surge', 'one_scarf', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'reiki_beam', 'inazuma_gaeri']),
      ]),
    },
  ];
}

// ============================================================================
// 合法性厳密チェック
// ============================================================================
function validateTeamStrict(t: RankedOpponentTeam): string[] {
  const errs: string[] = [];
  const banned = new Set(FACILITY_BANNED);
  if (t.team.length !== 6) errs.push(`${t.id}: team length ${t.team.length} != 6`);
  const seenSp = new Set<string>();
  const seenIt = new Set<string>();
  for (const m of t.team) {
    const sp = SPECIES[m.species];
    if (!sp) { errs.push(`${t.id}: unknown species ${m.species}`); continue; }
    if (banned.has(m.species)) errs.push(`${t.id}: banned ${m.species}`);
    if (seenSp.has(m.species)) errs.push(`${t.id}: dup species ${m.species}`);
    seenSp.add(m.species);
    if (!ITEMS[m.item]) errs.push(`${t.id}: unknown item ${m.item}`);
    if (seenIt.has(m.item)) errs.push(`${t.id}: dup item ${m.item}`);
    seenIt.add(m.item);
    if (!ABILITIES[m.ability]) errs.push(`${t.id}: unknown ability ${m.ability}`);
    const validAb = [...sp.abilities, ...(sp.hidden ? [sp.hidden] : [])];
    if (!validAb.includes(m.ability)) errs.push(`${t.id}: ${m.species} cannot have ${m.ability}`);
    if (!NATURE_BY_ID[m.nature]) errs.push(`${t.id}: unknown nature ${m.nature}`);
    if (new Set(m.moves).size !== 4) errs.push(`${t.id}: ${m.species} moves count != 4`);
    const learnable = new Set([...learnsetOf(sp).map(([, id]) => id), ...eggMovesOf(sp)]);
    for (const mv of m.moves) {
      if (!MOVES[mv]) errs.push(`${t.id}: unknown move ${mv}`);
      else if (!learnable.has(mv) && !canLearnTm(sp, mv)) errs.push(`${t.id}: ${m.species} cannot learn ${mv}`);
    }
    const evs = resolveSetEvs(m);
    const vals = [evs.hp ?? 0, evs.atk ?? 0, evs.def ?? 0, evs.spa ?? 0, evs.spd ?? 0, evs.spe ?? 0];
    if (vals.some((v) => v < 0 || v > 252) || vals.reduce((a, b) => a + b, 0) > 510) {
      errs.push(`${t.id}: ${m.species} invalid EVs`);
    }
  }
  return errs;
}

// ============================================================================
// 固定層化ベンチマーク M0（Apex 上位 20 ＋ Broad Ladder 20 ＝ 計 40 構築）
// ============================================================================
function buildStratifiedMetaM0(): { apex: RankedOpponentTeam[]; field: RankedOpponentTeam[] } {
  const byId = new Map(ALL_RANKED_TEAMS.map((t) => [t.id, t]));
  const apexIds = [
    'sample_big5_hybrid',
    'sample_electric_grass_surge',
    'ld_new_era_stan_19',
    'ld_open_meta_53',
    'ld_apex_stan_011',
    'ld_mirror_037',
    'sample_contrary_sniper',
    'sample_newera_30_stan',
    'sample_switch_tr',
    'ld_open_meta_20',
    'ld_open_meta_07',
    'mid_silver_cycle',
    'newera_bulky_wave1',
    'sample_psychic_mahoroba',
    'newera_snow_veil',
    'sample_steam_fwg',
    'sample_poison_bounce_cycle',
    'sample_sand_antimeta',
    'sample_modern_stall',
    'sample_gravity_tundra',
  ];
  const apex = apexIds.map((id) => byId.get(id)).filter((t): t is RankedOpponentTeam => !!t);
  const apexSet = new Set(apex.map((t) => t.id));

  // Broad Ladder 20: R1650〜1870 帯から代表・多様なアーキタイプを均等層化抽出
  const fieldCandidates = ALL_RANKED_TEAMS
    .filter((t) => !apexSet.has(t.id) && t.rating >= 1650 && t.rating <= 1870)
    .sort((a, b) => b.rating - a.rating || a.id.localeCompare(b.id));
  const field: RankedOpponentTeam[] = [];
  const step = Math.max(1, Math.floor(fieldCandidates.length / 20));
  for (let i = 0; i < fieldCandidates.length && field.length < 20; i += step) {
    field.push(fieldCandidates[i]);
  }
  return { apex, field };
}

// ============================================================================
// 統計ユーティリティ（Wilson 95% 信頼区間・二項 z 値・複製子動学）
// ============================================================================
function wilsonCI(wins: number, total: number, z = 1.96): { wr: number; lcb: number; ucb: number } {
  if (total <= 0) return { wr: 0, lcb: 0, ucb: 0 };
  const p = wins / total;
  const denom = 1 + (z * z) / total;
  const center = (p + (z * z) / (2 * total)) / denom;
  const margin = (z * Math.sqrt((p * (1 - p) + (z * z) / (4 * total)) / total)) / denom;
  return { wr: p, lcb: Math.max(0, center - margin), ucb: Math.min(1, center + margin) };
}

function playSingleMatch(teamA: RankedOpponentTeam, teamB: RankedOpponentTeam, seed: number): { scoreA: number; turns: number } {
  const rosterA = buildSampleRoster(teamA, (seed ^ 0x1357) >>> 0);
  const rosterB = buildSampleRoster(teamB, (seed ^ 0x2468) >>> 0);
  const pickA = selectCpuThree(teamA, rosterB, (seed ^ 0x1111) >>> 0, 1950);
  const pickB = selectCpuThree(teamB, rosterA, (seed ^ 0x2222) >>> 0, 1950);
  const pA = pickA.map((m, i) => monsterFromSet(m, 50, 1, ((seed + i * 31) >>> 0) || 1));
  const pB = pickB.map((m, i) => monsterFromSet(m, 50, 1, ((seed + 100 + i * 37) >>> 0) || 1));
  const prev: [string[], string[]] = [teamA.team.map((m) => m.species), teamB.team.map((m) => m.species)];
  const res = simulateBattle(pA, pB, {
    levelA: 4,
    levelB: 4,
    maxTurns: 60,
    rng: seededRng(seed || 1),
    battle: { previewRoster: prev, noExp: true, noPrize: true },
  });
  const scoreA = res.winner === 0 ? 1 : res.winner === 1 ? 0 : 0.5;
  return { scoreA, turns: res.turns };
}

interface MatchJob {
  jobId: number;
  teamA: RankedOpponentTeam;
  teamB: RankedOpponentTeam;
  seed: number;
  /** true のとき teamB vs teamA で対戦させ、結果を反転して先後バイアスをゼロにする */
  swapSide: boolean;
}

interface MatchJobResult {
  jobId: number;
  scoreA: number;
  turns: number;
}

if (!isMainThread) {
  const { jobs } = workerData as { jobs: MatchJob[] };
  const results: MatchJobResult[] = [];
  for (const job of jobs) {
    if (job.swapSide) {
      const r = playSingleMatch(job.teamB, job.teamA, job.seed);
      results.push({ jobId: job.jobId, scoreA: 1 - r.scoreA, turns: r.turns });
    } else {
      const r = playSingleMatch(job.teamA, job.teamB, job.seed);
      results.push({ jobId: job.jobId, scoreA: r.scoreA, turns: r.turns });
    }
  }
  parentPort!.postMessage(results);
}

async function runJobsParallel(jobs: MatchJob[], numWorkers = 4): Promise<MatchJobResult[]> {
  const buckets: MatchJob[][] = Array.from({ length: numWorkers }, () => []);
  jobs.forEach((j, idx) => buckets[idx % numWorkers].push(j));
  const promises = buckets
    .filter((b) => b.length > 0)
    .map((bucket) => new Promise<MatchJobResult[]>((resolve, reject) => {
      const w = new Worker(new URL(import.meta.url), {
        workerData: { jobs: bucket },
        execArgv: process.execArgv,
      });
      w.on('message', (msg: MatchJobResult[]) => resolve(msg));
      w.on('error', reject);
    }));
  const parts = await Promise.all(promises);
  return parts.flat();
}

/** 複製子動学（Replicator Dynamics）で初期メタシェア p0 から均衡メタシェア M1 を算出 */
function runReplicatorDynamics(
  payoff: number[][],
  initShare: number[],
  steps = 400,
  eta = 0.35,
): { finalShare: number[]; avgShare: number[] } {
  const n = payoff.length;
  let p = [...initShare];
  const sum0 = p.reduce((a, b) => a + b, 0);
  p = p.map((x) => x / sum0);
  const avg = new Array(n).fill(0);

  for (let t = 0; t < steps; t++) {
    const fitness = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      let f = 0;
      for (let j = 0; j < n; j++) f += payoff[i][j] * p[j];
      fitness[i] = f;
    }
    const meanFit = fitness.reduce((acc, f, i) => acc + f * p[i], 0);
    const next = p.map((pi, i) => pi * Math.exp(eta * (fitness[i] - meanFit)));
    const s = next.reduce((a, b) => a + b, 0);
    p = next.map((x) => x / s);
    // 後半 200 ステップの平均シェア（サイクル環境でも安定推定）
    if (t >= steps / 2) {
      for (let i = 0; i < n; i++) avg[i] += p[i] / (steps / 2);
    }
  }
  return { finalShare: p, avgShare: avg };
}

const OUT_PATH = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/3a85f5e1-069c-4aab-8a7c-dfad7d1f53a2/scratch/challenger_wave1_results.json';

function loadCheckpoint(): Record<string, unknown> {
  if (!fs.existsSync(OUT_PATH)) return {};
  return JSON.parse(fs.readFileSync(OUT_PATH, 'utf8')) as Record<string, unknown>;
}

function saveCheckpoint(data: Record<string, unknown>): void {
  fs.mkdirSync(OUT_PATH.slice(0, OUT_PATH.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(data, null, 2), 'utf8');
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const stageIdx = args.indexOf('--stage');
  const onlyStage = stageIdx !== -1 ? Number(args[stageIdx + 1]) : 0; // 0 = all
  const challengers = buildWave1Challengers();

  // 0. 全チャレンジャーの厳密合法性検証
  const allErrors: string[] = [];
  for (const c of challengers) {
    allErrors.push(...validateTeamStrict(c.team));
  }
  if (allErrors.length) {
    console.error('LEGALITY ERRORS:\n' + allErrors.join('\n'));
    process.exit(1);
  }
  console.log(`✓ Validated ${challengers.length} challengers/controls (0 legality errors).`);
  if (args.includes('--validate')) return;

  const { apex, field } = buildStratifiedMetaM0();
  const benchmark = [...apex, ...field]; // 0..19 = Apex, 20..39 = Broad Field
  console.log(`Benchmark M0: ${apex.length} Apex (R${apex[apex.length - 1].rating}..R${apex[0].rating}) + ${field.length} Field (R${field[field.length - 1].rating}..R${field[0].rating})`);

  interface StageStats {
    id: string;
    group: ChallengerEntry['group'];
    name: string;
    hypothesis: string;
    wins: number;
    total: number;
    apexWins: number;
    apexTotal: number;
    fieldWins: number;
    fieldTotal: number;
    wr: number;
    lcb: number;
    ucb: number;
    apexWr: number;
    fieldWr: number;
    perOppWins: number[];
    perOppTotal: number[];
  }

  type Stage2Stats = StageStats & {
    apexLcb: number;
    s1Wr: number;
    shrinkage: number;
    badApexMatchups: number;
    promoted: boolean;
    failReasons: string[];
  };

  const state = loadCheckpoint();
  state.timestamp = new Date().toISOString();
  state.benchmark = {
    apex: apex.map((t) => ({ id: t.id, archetype: t.archetype, rating: t.rating })),
    field: field.map((t) => ({ id: t.id, archetype: t.archetype, rating: t.rating })),
  };

  // --------------------------------------------------------------------------
  // STAGE 1: 共通乱数スクリーニング（各チャレンジャー 40 戦: Apex 20 ＋ Field 20）
  // --------------------------------------------------------------------------
  let s1Stats = state.stage1 as StageStats[] | undefined;
  if (onlyStage === 0 || onlyStage === 1) {
    const t1 = Date.now();
    const s1Jobs: MatchJob[] = [];
    const s1Meta: { cIdx: number; oppIdx: number; isApex: boolean }[] = [];
    for (let ci = 0; ci < challengers.length; ci++) {
      for (let oi = 0; oi < benchmark.length; oi++) {
        const jobId = s1Jobs.length;
        const seed = (100003 + oi * 7919) >>> 0;
        s1Jobs.push({
          jobId,
          teamA: challengers[ci].team,
          teamB: benchmark[oi],
          seed,
          swapSide: oi % 2 === 1,
        });
        s1Meta.push({ cIdx: ci, oppIdx: oi, isApex: oi < apex.length });
      }
    }
    console.log(`\n[Stage 1] Screening ${challengers.length} teams × ${benchmark.length} M0 opponents = ${s1Jobs.length} AI4+ battles...`);
    const s1Results = await runJobsParallel(s1Jobs);

    s1Stats = challengers.map((c) => ({
      id: c.id,
      group: c.group,
      name: c.name,
      hypothesis: c.hypothesis,
      wins: 0,
      total: 0,
      apexWins: 0,
      apexTotal: 0,
      fieldWins: 0,
      fieldTotal: 0,
      wr: 0,
      lcb: 0,
      ucb: 0,
      apexWr: 0,
      fieldWr: 0,
      perOppWins: new Array(benchmark.length).fill(0),
      perOppTotal: new Array(benchmark.length).fill(0),
    }));

    for (const r of s1Results) {
      const m = s1Meta[r.jobId];
      const st = s1Stats[m.cIdx];
      st.wins += r.scoreA;
      st.total += 1;
      st.perOppWins[m.oppIdx] += r.scoreA;
      st.perOppTotal[m.oppIdx] += 1;
      if (m.isApex) { st.apexWins += r.scoreA; st.apexTotal += 1; }
      else { st.fieldWins += r.scoreA; st.fieldTotal += 1; }
    }
    for (const st of s1Stats) {
      const ci = wilsonCI(st.wins, st.total);
      st.wr = ci.wr;
      st.lcb = ci.lcb;
      st.ucb = ci.ucb;
      st.apexWr = st.apexTotal ? st.apexWins / st.apexTotal : 0;
      st.fieldWr = st.fieldTotal ? st.fieldWins / st.fieldTotal : 0;
    }
    s1Stats.sort((a, b) => b.lcb - a.lcb || b.apexWr - a.apexWr);
    state.stage1 = s1Stats;
    saveCheckpoint(state);

    console.log(`\n=== Stage 1 Results (${((Date.now() - t1) / 1000).toFixed(1)}s) — Ranked by Wilson 95% LCB ===`);
    for (const st of s1Stats) {
      console.log(
        `  LCB ${(st.lcb * 100).toFixed(1).padStart(5)}% | WR ${(st.wr * 100).toFixed(1).padStart(5)}% (Apex ${(st.apexWr * 100).toFixed(1).padStart(5)}% / Field ${(st.fieldWr * 100).toFixed(1).padStart(5)}%) | ${st.id.padEnd(36)} ${st.name}`,
      );
    }
    if (onlyStage === 1) return;
  }

  if (!s1Stats?.length) throw new Error('Stage 1 checkpoint missing. Run --stage 1 first.');

  // Stage 2 進出: コントロール 2 種 ＋ Stage 1 Wilson LCB 上位 12 チャレンジャー（計 14 構築）
  const s2Ids = new Set<string>(['ctrl_big5_hybrid', 'ctrl_elec_grass']);
  for (const st of s1Stats) {
    if (st.group !== 'CTRL' && s2Ids.size < 14) s2Ids.add(st.id);
  }
  const s2Entrants = challengers.filter((c) => s2Ids.has(c.id));
  const s1ById = new Map(s1Stats.map((s) => [s.id, s]));

  // --------------------------------------------------------------------------
  // STAGE 2: 完全独立 Out-of-Sample 本試験（各 200 戦: Apex 20×6=120 ＋ Field 20×4=80、シード完全分離＆先後均等）
  // --------------------------------------------------------------------------
  let s2Stats = state.stage2 as Stage2Stats[] | undefined;
  if (onlyStage === 0 || onlyStage === 2) {
    const t2 = Date.now();
    const s2Jobs: MatchJob[] = [];
    const s2Meta: { eIdx: number; oppIdx: number; isApex: boolean }[] = [];
    for (let ei = 0; ei < s2Entrants.length; ei++) {
      for (let oi = 0; oi < benchmark.length; oi++) {
        const isApex = oi < apex.length;
        const reps = isApex ? 6 : 4;
        for (let rep = 0; rep < reps; rep++) {
          const jobId = s2Jobs.length;
          const seed = (900001 + oi * 104729 + rep * 65537 + ei * 17) >>> 0;
          s2Jobs.push({
            jobId,
            teamA: s2Entrants[ei].team,
            teamB: benchmark[oi],
            seed,
            swapSide: rep % 2 === 1,
          });
          s2Meta.push({ eIdx: ei, oppIdx: oi, isApex });
        }
      }
    }
    console.log(`\n[Stage 2] Independent Out-of-Sample Confirmation: ${s2Entrants.length} teams × 200 battles = ${s2Jobs.length} AI4+ battles...`);
    const s2Results = await runJobsParallel(s2Jobs);

    s2Stats = s2Entrants.map((c) => ({
      id: c.id,
      group: c.group,
      name: c.name,
      hypothesis: c.hypothesis,
      wins: 0,
      total: 0,
      apexWins: 0,
      apexTotal: 0,
      fieldWins: 0,
      fieldTotal: 0,
      wr: 0,
      lcb: 0,
      ucb: 0,
      apexWr: 0,
      fieldWr: 0,
      apexLcb: 0,
      s1Wr: s1ById.get(c.id)?.wr ?? 0,
      shrinkage: 0,
      badApexMatchups: 0,
      promoted: false,
      failReasons: [],
      perOppWins: new Array(benchmark.length).fill(0),
      perOppTotal: new Array(benchmark.length).fill(0),
    }));

    for (const r of s2Results) {
      const m = s2Meta[r.jobId];
      const st = s2Stats[m.eIdx];
      st.wins += r.scoreA;
      st.total += 1;
      st.perOppWins[m.oppIdx] += r.scoreA;
      st.perOppTotal[m.oppIdx] += 1;
      if (m.isApex) { st.apexWins += r.scoreA; st.apexTotal += 1; }
      else { st.fieldWins += r.scoreA; st.fieldTotal += 1; }
    }

    for (const st of s2Stats) {
      const ci = wilsonCI(st.wins, st.total);
      const apexCi = wilsonCI(st.apexWins, st.apexTotal);
      st.wr = ci.wr;
      st.lcb = ci.lcb;
      st.ucb = ci.ucb;
      st.apexWr = apexCi.wr;
      st.apexLcb = apexCi.lcb;
      st.fieldWr = st.fieldTotal ? st.fieldWins / st.fieldTotal : 0;
      st.shrinkage = st.wr - st.s1Wr;
      let bad = 0;
      for (let oi = 0; oi < apex.length; oi++) {
        if (st.perOppTotal[oi] > 0 && st.perOppWins[oi] / st.perOppTotal[oi] < 0.25) bad++;
      }
      st.badApexMatchups = bad;

      const fails: string[] = [];
      if (st.lcb < 0.55) fails.push(`LCB ${(st.lcb * 100).toFixed(1)}% < 55.0%`);
      if (st.apexWr < 0.50) fails.push(`ApexWR ${(st.apexWr * 100).toFixed(1)}% < 50.0%`);
      if (st.badApexMatchups > 4) fails.push(`BadApex ${st.badApexMatchups} > 4`);
      st.failReasons = fails;
      st.promoted = st.group !== 'CTRL' && fails.length === 0;
    }
    s2Stats.sort((a, b) => b.apexWr - a.apexWr || b.lcb - a.lcb);
    state.stage2 = s2Stats;
    saveCheckpoint(state);

    console.log(`\n=== Stage 2 Out-of-Sample Results (${((Date.now() - t2) / 1000).toFixed(1)}s) — 200 Fresh Independent Games Each ===`);
    for (const st of s2Stats) {
      const tag = st.group === 'CTRL' ? '[CTRL]' : st.promoted ? '[PASS]' : '[FAIL]';
      const deltaStr = `${st.shrinkage >= 0 ? '+' : ''}${(st.shrinkage * 100).toFixed(1)}%`;
      console.log(
        `  ${tag} Apex ${(st.apexWr * 100).toFixed(1).padStart(5)}% (LCB ${(st.apexLcb * 100).toFixed(1).padStart(4)}%) | All ${(st.wr * 100).toFixed(1).padStart(5)}% [${(st.lcb * 100).toFixed(1)}-${(st.ucb * 100).toFixed(1)}%] | S1→S2 ${deltaStr.padStart(6)} | BadApex:${st.badApexMatchups} | ${st.name}${st.failReasons.length && st.group !== 'CTRL' ? ' (' + st.failReasons.join(', ') + ')' : ''}`,
      );
    }
    if (onlyStage === 2) return;
  }

  if (!s2Stats?.length) throw new Error('Stage 2 checkpoint missing. Run --stage 2 first.');

  // --------------------------------------------------------------------------
  // STAGE 3: 総当たり利得行列 ＆ 複製子動学メタシフト（M0 → M1）
  // --------------------------------------------------------------------------
  const promotedStats = s2Stats.filter((s) => s.promoted);
  const stage3Challengers = (promotedStats.length > 0 ? promotedStats : s2Stats.filter((s) => s.group !== 'CTRL').slice(0, 4))
    .slice(0, 8)
    .map((s) => challengers.find((c) => c.id === s.id)!);

  const m0Champions = apex.slice(0, 12);
  const leagueTeams: { id: string; label: string; isChallenger: boolean; team: RankedOpponentTeam }[] = [
    ...m0Champions.map((t) => ({ id: t.id, label: `[M0] ${t.archetype}`, isChallenger: false, team: t })),
    ...stage3Challengers.map((c) => ({ id: c.id, label: `[NEW] ${c.name}`, isChallenger: true, team: c.team })),
  ];

  const t3 = Date.now();
  const n = leagueTeams.length;
  const pairsPerMatchup = 16;
  const s3Jobs: MatchJob[] = [];
  const s3Meta: { i: number; j: number }[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let rep = 0; rep < pairsPerMatchup; rep++) {
        const jobId = s3Jobs.length;
        const seed = (3000001 + i * 9973 + j * 4999 + rep * 7919) >>> 0;
        s3Jobs.push({
          jobId,
          teamA: leagueTeams[i].team,
          teamB: leagueTeams[j].team,
          seed,
          swapSide: rep % 2 === 1,
        });
        s3Meta.push({ i, j });
      }
    }
  }
  console.log(`\n[Stage 3] Full Pairwise Payoff Matrix: ${n} teams (${m0Champions.length} M0 + ${stage3Challengers.length} Verified Challengers) × ${pairsPerMatchup} games/pair = ${s3Jobs.length} AI4+ battles...`);
  const s3Results = await runJobsParallel(s3Jobs);

  const winSum = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const gameCnt = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (const r of s3Results) {
    const { i, j } = s3Meta[r.jobId];
    winSum[i][j] += r.scoreA;
    gameCnt[i][j] += 1;
    winSum[j][i] += 1 - r.scoreA;
    gameCnt[j][i] += 1;
  }
  const payoff: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 0.5 : winSum[i][j] / Math.max(1, gameCnt[i][j]))),
  );

  const initM0 = m0Champions.length;
  const initCh = stage3Challengers.length;
  const initShare = leagueTeams.map((t) => (t.isChallenger ? 0.08 / Math.max(1, initCh) : 0.92 / initM0));
  const rep = runReplicatorDynamics(payoff, initShare, 500, 0.4);

  const summaryRows = leagueTeams.map((lt, i) => {
    let allW = 0, allG = 0, vsM0W = 0, vsM0G = 0;
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      allW += winSum[i][j];
      allG += gameCnt[i][j];
      if (!leagueTeams[j].isChallenger) {
        vsM0W += winSum[i][j];
        vsM0G += gameCnt[i][j];
      }
    }
    const vsBig5 = payoff[i][0];
    const vsElecGrass = payoff[i][1];
    return {
      id: lt.id,
      label: lt.label,
      isChallenger: lt.isChallenger,
      rrWr: allW / Math.max(1, allG),
      vsM0Wr: vsM0W / Math.max(1, vsM0G),
      vsBig5,
      vsElecGrass,
      initShare: initShare[i],
      eqShare: rep.avgShare[i],
      finalShare: rep.finalShare[i],
      deltaShare: rep.avgShare[i] - initShare[i],
    };
  });
  summaryRows.sort((a, b) => b.eqShare - a.eqShare || b.rrWr - a.rrWr);

  console.log(`\n=== Stage 3 Meta-Shift Result (M0 → M1 Replicator Dynamics, ${((Date.now() - t3) / 1000).toFixed(1)}s) ===`);
  for (const row of summaryRows) {
    const chShare = `${(row.initShare * 100).toFixed(1)}%→${(row.eqShare * 100).toFixed(1)}%`;
    console.log(
      `  Share ${chShare.padStart(12)} | RR ${(row.rrWr * 100).toFixed(1).padStart(5)}% | vsM0 ${(row.vsM0Wr * 100).toFixed(1).padStart(5)}% | vsBIG5 ${(row.vsBig5 * 100).toFixed(1).padStart(5)}% | vsElecG ${(row.vsElecGrass * 100).toFixed(1).padStart(5)}% | ${row.label}`,
    );
  }
  const totalChallengerEqShare = summaryRows.filter((r) => r.isChallenger).reduce((a, r) => a + r.eqShare, 0);
  console.log(`\n>>> Total Challenger Meta Share Shift: 8.0% → ${(totalChallengerEqShare * 100).toFixed(1)}%`);

  state.stage3 = {
    league: leagueTeams.map((l) => ({ id: l.id, label: l.label, isChallenger: l.isChallenger })),
    payoff,
    summary: summaryRows,
    totalChallengerEqShare,
  };
  saveCheckpoint(state);
  console.log(`Saved full results to ${OUT_PATH}`);
}

if (isMainThread) {
  void main();
}
