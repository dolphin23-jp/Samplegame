/**
 * Phase 3: 既存 1,000 構築に追加する「レート帯厚み補強 200 構築」（全体 1,200 構築・7,200 体）。
 * - 既存 1,000 構築（代表 68 ＋公式レンタル 20 ＋多様化ラダー 912）は一切変更せず、そのまま保持する。
 * - 追加内訳（決定論的生成）:
 *   1) チャレンジャー・中堅帯 100 構築（ld_challenger_001〜100）:
 *      ブロンズ〜ゴールド帯の層を厚くするため、施設 Tier 2〜4 の多彩な中堅・一般種族セットを中心に編成。
 *   2) マスター・カスタム EV 最上位帯 100 構築（ld_apex_001〜100）:
 *      プラチナ上位〜グランドマスター帯（R1850〜2100）の層を厚くするため、上位環境コアへ
 *      実戦的なカスタム努力値調整（H 奇数/16n-1・チョッキ耐久振り分け・S 調整）を施して編成。
 */
import { ABILITIES } from './abilities';
import { FACILITY_BANNED, FACILITY_SETS, type EvSpread, type FacilitySet } from './facility';
import { ITEMS } from './items';
import { MOVES } from './moves';
import { EXTRA_COMPETITIVE_SETS } from './rankedSets';
import type { RankedMember, RankedOpponentTeam, RankedRole } from './rankedTeams';
import type { Stats } from './schema';
import { SPECIES } from './species';
import { effectiveness, TYPES } from './types';

function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const EXPANSION_NAMES: readonly string[] = [
  'アオバ', 'イズミ', 'ウタハ', 'エイジ', 'オトハ', 'カノン', 'キサラ', 'クオン', 'ケイゴ', 'コノハ',
  'サナギ', 'シオン', 'スズカ', 'セツナ', 'ソウタ', 'タマキ', 'チトセ', 'ツグミ', 'テルマ', 'トワコ',
  'ナギト', 'ニイナ', 'ヌクミ', 'ネネカ', 'ノア', 'ハルヒ', 'ヒイロ', 'フミヤ', 'ホタル', 'マヒル',
  'ミコト', 'ムツキ', 'メイサ', 'モエギ', 'ヤヨイ', 'ユキト', 'ヨシカ', 'ライキ', 'リツキ', 'ルカ',
  'レイジ', 'ロク', 'ワタル', 'アキト', 'イオリ', 'ウミカ', 'エマ', 'オウガ', 'カズマ', 'キヨミ',
  'クリス', 'ケンゴ', 'コユキ', 'サツキ', 'シホ', 'スオウ', 'セイラ', 'ソラノ', 'タクマ', 'チカゲ',
  'ツバキ', 'テッペイ', 'トモエ', 'ナオヤ', 'ニコラ', 'ノゾム', 'ハヅキ', 'ヒナタ', 'フウガ', 'ホクト',
  'マナト', 'ミズホ', 'ムサシ', 'メグル', 'モトキ', 'ヤスシ', 'ユウリ', 'ヨシノ', 'ラナ', 'リョウコ',
  'ルナ', 'レンカ', 'ワカバ', 'アヤト', 'イッサ', 'エレン', 'カオル', 'キョウ', 'クミコ', 'コウヘイ',
  'サオリ', 'シンゴ', 'スミカ', 'セリナ', 'タイチ', 'チヒロ', 'ツトム', 'トオル', 'ナツコ', 'ハヤテ',
];

/** 主要上位種族向けの競技カスタム努力値調整（合計 510 以内・各 0..252） */
const SPECIES_CUSTOM_EVS: Readonly<Record<string, Partial<Record<EvSpread, Partial<Stats>>>>> = {
  sunahayate: {
    AS: { hp: 132, atk: 252, def: 12, spd: 4, spe: 108 },
    HA: { hp: 164, atk: 252, def: 4, spd: 4, spe: 84 },
    HB: { hp: 244, atk: 4, def: 196, spd: 12, spe: 52 },
  },
  kagurabi: {
    CS: { hp: 36, def: 4, spa: 252, spd: 4, spe: 212 },
    HC: { hp: 188, def: 28, spa: 252, spd: 12, spe: 28 },
    HB: { hp: 244, def: 188, spa: 20, spd: 12, spe: 44 },
  },
  himeikazuchi: {
    CS: { hp: 28, def: 4, spa: 228, spd: 4, spe: 244 },
    HC: { hp: 172, def: 20, spa: 252, spd: 20, spe: 44 },
    HD: { hp: 244, def: 28, spa: 12, spd: 188, spe: 36 },
  },
  shimakujira: {
    HB: { hp: 244, def: 188, spa: 4, spd: 68, spe: 4 },
    HD: { hp: 244, def: 76, spa: 4, spd: 180, spe: 4 },
    HC: { hp: 228, def: 60, spa: 188, spd: 28, spe: 4 },
  },
  tsuchihime: {
    AS: { hp: 108, atk: 252, def: 4, spd: 4, spe: 140 },
    HA: { hp: 188, atk: 252, def: 12, spd: 12, spe: 44 },
    HB: { hp: 244, atk: 12, def: 196, spd: 44, spe: 12 },
  },
  oboromusha: {
    AS: { hp: 60, atk: 252, def: 4, spd: 4, spe: 188 },
    HA: { hp: 172, atk: 252, def: 12, spd: 12, spe: 60 },
  },
  gokousou: {
    HC: { hp: 180, def: 28, spa: 252, spd: 28, spe: 20 },
    HB: { hp: 244, def: 172, spa: 44, spd: 36, spe: 12 },
    CS: { hp: 68, def: 4, spa: 252, spd: 4, spe: 180 },
  },
  nagiuta: {
    HC: { hp: 188, def: 44, spa: 252, spd: 20, spe: 4 },
    HB: { hp: 244, def: 180, spa: 28, spd: 52, spe: 4 },
    HD: { hp: 244, def: 60, spa: 20, spd: 180, spe: 4 },
  },
  hibasami: {
    HA: { hp: 236, atk: 196, def: 12, spd: 60, spe: 4 },
    HB: { hp: 244, atk: 28, def: 180, spd: 52, spe: 4 },
    HD: { hp: 244, atk: 28, def: 44, spd: 188, spe: 4 },
  },
  fuyugane: {
    HA: { hp: 220, atk: 252, def: 4, spd: 28, spe: 4 },
    HB: { hp: 244, atk: 36, def: 180, spd: 44, spe: 4 },
  },
  arashiwashi: {
    AS: { hp: 100, atk: 252, def: 4, spd: 4, spe: 148 },
    HA: { hp: 172, atk: 252, def: 12, spd: 12, spe: 60 },
    HB: { hp: 244, atk: 12, def: 196, spd: 28, spe: 28 },
  },
  tenkuuki: {
    HC: { hp: 244, def: 68, spa: 156, spd: 36, spe: 4 },
    HB: { hp: 244, def: 164, spa: 36, spd: 60, spe: 4 },
    HD: { hp: 244, def: 60, spa: 36, spd: 164, spe: 4 },
  },
  minasoko: {
    HB: { hp: 244, atk: 4, def: 204, spd: 52, spe: 4 },
    HD: { hp: 244, atk: 4, def: 68, spd: 188, spe: 4 },
  },
  ryuuken: {
    AS: { hp: 68, atk: 252, def: 4, spd: 4, spe: 180 },
    HA: { hp: 164, atk: 252, def: 12, spd: 12, spe: 68 },
  },
  ryuugane: {
    HC: { hp: 212, def: 28, spa: 252, spd: 12, spe: 4 },
    HB: { hp: 244, def: 188, spa: 28, spd: 44, spe: 4 },
    HD: { hp: 244, def: 52, spa: 28, spd: 180, spe: 4 },
  },
  shiroganezuru: {
    HB: { hp: 244, atk: 12, def: 196, spd: 52, spe: 4 },
    HA: { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 },
  },
  toudaimori: {
    HC: { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 },
    HD: { hp: 244, def: 52, spa: 44, spd: 164, spe: 4 },
  },
  kamakuran_mihate: {
    HB: { hp: 244, atk: 4, def: 172, spd: 84, spe: 4 },
    HD: { hp: 244, atk: 4, def: 84, spd: 172, spe: 4 },
  },
  dengasa: {
    HB: { hp: 244, def: 140, spa: 4, spd: 116, spe: 4 },
    HD: { hp: 244, def: 108, spa: 4, spd: 148, spe: 4 },
  },
  tamategame: {
    HB: { hp: 244, def: 164, spa: 4, spd: 92, spe: 4 },
    HD: { hp: 244, def: 92, spa: 4, spd: 164, spe: 4 },
  },
  unryu: {
    AS: { hp: 116, atk: 252, def: 4, spd: 4, spe: 132 },
    HA: { hp: 196, atk: 252, def: 12, spd: 12, spe: 36 },
  },
  kenkadako: {
    AS: { hp: 84, atk: 252, def: 4, spd: 4, spe: 164 },
    HA: { hp: 180, atk: 252, def: 12, spd: 12, spe: 52 },
  },
  nebukuro_mihate: {
    HA: { hp: 196, atk: 252, def: 28, spd: 28, spe: 4 },
  },
  // ---- 新環境 30 傑カスタム EV ----
  nuegami: {
    CS: { hp: 20, def: 4, spa: 236, spd: 4, spe: 244 },
    AS: { hp: 20, atk: 236, def: 4, spd: 4, spe: 244 },
  },
  gurenou: {
    AS: { hp: 116, atk: 252, def: 4, spd: 4, spe: 132 },
    CS: { hp: 44, def: 4, spa: 252, spd: 4, spe: 204 },
    HB: { hp: 244, def: 196, spa: 12, spd: 28, spe: 28 },
  },
  mukuroryu: {
    CS: { hp: 20, def: 4, spa: 236, spd: 4, spe: 244 },
    AS: { hp: 20, atk: 236, def: 4, spd: 4, spe: 244 },
  },
  kokuyou: {
    HA: { hp: 204, atk: 228, def: 12, spd: 60, spe: 4 },
    HD: { hp: 244, atk: 28, def: 44, spd: 188, spe: 4 },
    HB: { hp: 244, atk: 12, def: 196, spd: 52, spe: 4 },
  },
  wadatsumi: {
    HB: { hp: 244, def: 204, spa: 4, spd: 52, spe: 4 },
    HD: { hp: 244, def: 60, spa: 4, spd: 196, spe: 4 },
  },
  shikkui: {
    HB: { hp: 244, atk: 12, def: 196, spd: 52, spe: 4 },
    HA: { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 },
  },
  kurageno: {
    HC: { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 },
    HB: { hp: 244, def: 188, spa: 44, spd: 28, spe: 4 },
  },
  ougonki: {
    CS: { hp: 36, def: 4, spa: 252, spd: 4, spe: 212 },
    HC: { hp: 212, def: 28, spa: 236, spd: 28, spe: 4 },
    HB: { hp: 244, def: 188, spa: 28, spd: 36, spe: 12 },
  },
  aogane: {
    HB: { hp: 244, atk: 12, def: 196, spd: 52, spe: 4 },
    HA: { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 },
  },
  torikabu: {
    HD: { hp: 244, atk: 12, def: 52, spd: 196, spe: 4 },
    HB: { hp: 244, atk: 12, def: 196, spd: 52, spe: 4 },
  },
  akemiko: {
    CS: { hp: 28, def: 4, spa: 244, spd: 4, spe: 228 },
    HB: { hp: 244, def: 188, spa: 28, spd: 20, spe: 28 },
  },
  kumoei: {
    CS: { hp: 4, def: 4, spa: 248, spd: 4, spe: 248 },
    HC: { hp: 188, def: 28, spa: 252, spd: 20, spe: 20 },
  },
  shinkaiou: {
    AS: { hp: 12, atk: 244, def: 4, spd: 4, spe: 244 },
    HA: { hp: 220, atk: 236, def: 20, spd: 28, spe: 4 },
    HB: { hp: 244, atk: 12, def: 196, spd: 52, spe: 4 },
  },
  hoshiyomi: {
    CS: { hp: 4, def: 4, spa: 248, spd: 4, spe: 248 },
  },
  sasorion: {
    AS: { hp: 4, atk: 252, def: 4, spd: 4, spe: 244 },
    HB: { hp: 244, atk: 12, def: 196, spd: 52, spe: 4 },
  },
  yatatori: {
    CS: { hp: 60, def: 4, spa: 220, spd: 4, spe: 220 },
    HB: { hp: 244, def: 188, spa: 20, spd: 44, spe: 12 },
  },
  // ---- オープンリーグ最終進化で自然発生した実戦カスタム EV ----
  yabusame: {
    CS: { hp: 4, spa: 252, spd: 32, spe: 220 },
    HC: { hp: 152, def: 40, spa: 64, spd: 252 },
  },
  enzan: {
    HB: { hp: 252, atk: 16, def: 236, spd: 4 },
    HA: { hp: 212, atk: 228, def: 44, spd: 20, spe: 4 },
  },
  bakugan: {
    HA: { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 },
  },
  gouriki: {
    AS: { hp: 12, atk: 244, def: 4, spd: 4, spe: 244 },
    HA: { hp: 196, atk: 252, def: 28, spd: 28, spe: 4 },
  },
  sakamaki: {
    HC: { hp: 252, def: 52, spa: 156, spd: 48 },
    CS: { hp: 20, def: 4, spa: 236, spd: 4, spe: 244 },
  },
  kagegatana: {
    HA: { hp: 236, atk: 252, spd: 20 },
    AS: { hp: 44, atk: 252, def: 4, spd: 4, spe: 204 },
  },
  kiraboshi: {
    HC: { hp: 252, def: 132, spd: 124 },
    CS: { hp: 84, spa: 172, spe: 252 },
  },
  gangaze: {
    HA: { hp: 216, atk: 252, spd: 4, spe: 36 },
    HB: { hp: 244, atk: 12, def: 196, spd: 52, spe: 4 },
  },
  namitobi: {
    AS: { hp: 4, atk: 252, spd: 64, spe: 188 },
    HA: { hp: 172, atk: 252, def: 12, spd: 28, spe: 44 },
  },
  mahoroba: {
    HC: { hp: 228, def: 44, spa: 212, spd: 20, spe: 4 },
    HB: { hp: 244, def: 188, spa: 28, spd: 44, spe: 4 },
  },
};

/** 役割と種族に応じたカスタム EV 配分を生成する（合計 508・全能力 0..252・4 の倍数） */
function tuneCustomEvs(m: RankedMember): Partial<Stats> {
  const bySp = SPECIES_CUSTOM_EVS[m.species]?.[m.ev];
  if (bySp) return { ...bySp };

  // 汎用チューニング（アイテム・配分に応じて H 奇数/耐久振り分け/S 調整を付与）
  switch (m.ev) {
    case 'AS':
      return m.item === 'one_scarf' || m.item === 'endure_sash'
        ? { hp: 12, atk: 244, def: 4, spd: 4, spe: 244 }
        : { hp: 84, atk: 252, def: 4, spd: 4, spe: 164 };
    case 'CS':
      return m.item === 'one_scarf' || m.item === 'endure_sash'
        ? { hp: 12, def: 4, spa: 244, spd: 4, spe: 244 }
        : { hp: 76, def: 4, spa: 252, spd: 4, spe: 172 };
    case 'HA':
      return m.item === 'battle_vest'
        ? { hp: 212, atk: 228, def: 12, spd: 44, spe: 12 }
        : { hp: 196, atk: 252, def: 12, spd: 12, spe: 36 };
    case 'HC':
      return m.item === 'battle_vest'
        ? { hp: 212, def: 20, spa: 228, spd: 36, spe: 12 }
        : { hp: 196, def: 20, spa: 252, spd: 12, spe: 28 };
    case 'HB':
      return { hp: 244, def: 188, spd: 68, spe: 8 };
    case 'HD':
    default:
      return { hp: 244, def: 68, spd: 188, spe: 8 };
  }
}

function setKey(m: RankedMember): string {
  return `${m.species}|${m.ability}|${m.item}|${m.ev}|${[...m.moves].sort().join(',')}`;
}

function inferRole(s: FacilitySet): RankedRole {
  if (s.ability === 'drizzle' || s.ability === 'drought' || s.ability === 'sand_stream' || s.ability === 'snow_warning') return 'weather';
  if (s.moves.some((mv) => mv === 'ukiishi_wana' || mv === 'doku_togemaki' || mv === 'nebaneba_ami' || mv === 'sakasama_heya')) return 'lead';
  if (s.moves.some((mv) => mv === 'inazuma_gaeri' || mv === 'hirahira_gaeri' || mv === 'kururin_turn' || mv === 'sutezerifu')) return 'pivot';
  if (s.ev === 'HB' || s.ev === 'HD') return 'wall';
  if (s.ev === 'AS' || s.ev === 'CS') return 'sweeper';
  return 'breaker';
}

function isBalancedSix(team: readonly RankedMember[], maxSameWeak = 3): boolean {
  for (const atk of TYPES) {
    let weak = 0;
    for (const m of team) {
      const sp = SPECIES[m.species];
      if (!sp) return false;
      if (effectiveness(atk, sp.types) >= 2) weak++;
    }
    if (weak > maxSameWeak) return false;
  }
  let phys = 0;
  let spec = 0;
  for (const m of team) {
    const sp = SPECIES[m.species];
    if (!sp) return false;
    let p = 0;
    let s = 0;
    for (const id of m.moves) {
      const mv = MOVES[id];
      if (!mv || !mv.power) continue;
      if (mv.cat === 'phys') p++;
      else if (mv.cat === 'spec') s++;
    }
    if (p >= 1) phys++;
    if (s >= 1) spec++;
  }
  return phys >= 2 && spec >= 2;
}

interface ApexBlueprint {
  id: string;
  archetype: string;
  count: number;
  slots: readonly (readonly string[])[];
}

const APEX_BLUEPRINTS: readonly ApexBlueprint[] = [
  {
    id: 'stan',
    archetype: '極致カスタムEV・M*王道オボロ×フユガネ×BIG5軸',
    count: 25,
    slots: [
      ['oboromusha', 'fuyugane', 'bakugan', 'aogane'],
      ['shimakujira', 'kurageno', 'wadatsumi', 'gangaze'],
      ['akemiko', 'kumoei', 'yabusame', 'himeikazuchi'],
      ['yabusame', 'fuyugane', 'enzan', 'mahoroba'],
      ['bakugan', 'aogane', 'ougonki', 'shiroganezuru'],
      ['kumoei', 'nuegami', 'sakamaki', 'gouriki', 'kagegatana'],
    ],
  },
  {
    id: 'antimeta',
    archetype: '極致カスタムEV・M*あまのじゃく×クモエイ×悪戯心崩し',
    count: 25,
    slots: [
      ['sakamaki', 'yabusame', 'kumoei', 'shidenka'],
      ['gouriki', 'kagegatana', 'oboromusha', 'sasorion'],
      ['kumoei', 'nuegami', 'ougonki', 'akemiko'],
      ['bakugan', 'enzan', 'fuyugane', 'mahoroba'],
      ['aogane', 'kurageno', 'shimakujira', 'shiroganezuru'],
      ['nuegami', 'yabusame', 'himeikazuchi', 'mukuroryu', 'hoshiyomi'],
    ],
  },
  {
    id: 'cycle',
    archetype: '極致カスタムEV・M*悪戯心サソリオン×再生力要塞',
    count: 20,
    slots: [
      ['nuegami', 'shimakujira', 'enzan', 'wadatsumi'],
      ['sasorion', 'shikkui', 'kurageno', 'torikabu'],
      ['ougonki', 'akemiko', 'aogane', 'mahoroba'],
      ['kumoei', 'yabusame', 'himeikazuchi', 'yatatori'],
      ['bakugan', 'fuyugane', 'oboromusha', 'kagegatana'],
      ['shimakujira', 'wadatsumi', 'aogane', 'kurageno', 'sakamaki'],
    ],
  },
  {
    id: 'offense',
    archetype: '極致カスタムEV・M*龍舞シンカイオウ×天測ホシヨミ×サイコ軸',
    count: 20,
    slots: [
      ['shinkaiou', 'oboromusha', 'gurenou', 'ryuuken'],
      ['fuyugane', 'mahoroba', 'aogane', 'ougonki'],
      ['hoshiyomi', 'kumoei', 'shidenka', 'mukuroryu'],
      ['akemiko', 'yabusame', 'sakamaki', 'himeikazuchi'],
      ['bakugan', 'gouriki', 'kagegatana', 'sasorion'],
      ['shimakujira', 'kurageno', 'nuegami', 'enzan', 'aogane'],
    ],
  },
  {
    id: 'weather',
    archetype: '極致カスタムEV・M*天候＆重力メタ奪取',
    count: 10,
    slots: [
      ['gokousou', 'banjaku', 'kokuyou', 'raiun', 'ginsetsu', 'ruribana'],
      ['fuyugane', 'bakugan', 'tsundora', 'shinkaiou', 'yabusame'],
      ['kumoei', 'akemiko', 'shidenka', 'hoshiyomi'],
      ['aogane', 'kurageno', 'shimakujira', 'enzan'],
      ['oboromusha', 'gouriki', 'sakamaki', 'kagegatana'],
      ['ougonki', 'wadatsumi', 'nuegami', 'mahoroba'],
    ],
  },
];

const CHALLENGER_ARCHETYPES: readonly string[] = [
  'チャレンジャー対面バランス',
  '地方めぐり相棒スタン',
  '中堅アタッカー連撃軸',
  'タイプ補完サイクル入門',
  '異色エース切り返し軸',
  'バランス型スタンダード',
];

/**
 * 既存 1,000 構築と重複しない 200 構築（チャレンジャー帯 100 ＋カスタム EV 最上位帯 100）を決定論的に生成する。
 */
export function buildRankedExpansionTeams(existingTeams: readonly RankedOpponentTeam[]): RankedOpponentTeam[] {
  const banned = new Set(FACILITY_BANNED);
  const usedExactSigs = new Set<string>();
  const rosterCounts = new Map<string, number>();

  // 既存 1,000 構築の署名・ロスター数と全競技セットを収集
  const bySpecies = new Map<string, RankedMember[]>();
  const seenSet = new Set<string>();
  const register = (m: RankedMember) => {
    const k = setKey(m);
    if (seenSet.has(k)) return;
    seenSet.add(k);
    if (!bySpecies.has(m.species)) bySpecies.set(m.species, []);
    bySpecies.get(m.species)!.push(m);
  };

  for (const t of existingTeams) {
    usedExactSigs.add(t.team.map(setKey).sort().join('##'));
    const rSig = t.team.map((m) => m.species).sort().join('|');
    rosterCounts.set(rSig, (rosterCounts.get(rSig) ?? 0) + 1);
    for (const m of t.team) register(m);
  }
  for (const m of EXTRA_COMPETITIVE_SETS) register(m);

  // 施設 Tier 2〜4 の合法セットを収集（低〜中レート帯の多彩な種族プール）
  const validFacility = (s: FacilitySet): boolean =>
    !banned.has(s.species)
    && !!SPECIES[s.species]
    && !!ITEMS[s.item]
    && !!ABILITIES[s.ability]
    && s.moves.length === 4
    && new Set(s.moves).size === 4
    && s.moves.every((mv) => !!MOVES[mv]);

  const entryPool: RankedMember[] = FACILITY_SETS
    .filter((s) => (s.tier === 2 || s.tier === 3) && validFacility(s))
    .map((s) => ({ ...s, role: inferRole(s) }));

  const midPool: RankedMember[] = FACILITY_SETS
    .filter((s) => (s.tier === 3 || s.tier === 4) && validFacility(s))
    .map((s) => ({ ...s, role: inferRole(s) }));

  const rng = makeRng(20261219);
  const out: RankedOpponentTeam[] = [];
  let nameIdx = 0;
  const sprites = ['ace_m', 'ace_f', 'youngster', 'lass', 'hiker', 'scientist', 'oldman'] as const;

  // ------------------------------------------------------------ 1) チャレンジャー・中堅帯 100 構築
  let chalMade = 0;
  for (let att = 0; att < 15000 && chalMade < 100; att++) {
    const isEntry = chalMade < 45;
    const pool = isEntry ? entryPool : midPool;
    const picked: RankedMember[] = [];
    const usedSp = new Set<string>();
    const usedItems = new Set<string>();

    for (let guard = 0; guard < 120 && picked.length < 6; guard++) {
      const cand = pool[Math.floor(rng() * pool.length)];
      if (!cand || usedSp.has(cand.species) || usedItems.has(cand.item)) continue;
      usedSp.add(cand.species);
      usedItems.add(cand.item);
      picked.push(cand);
    }
    if (picked.length !== 6) continue;
    if (!isBalancedSix(picked, 3)) continue;

    const exactSig = picked.map(setKey).sort().join('##');
    if (usedExactSigs.has(exactSig)) continue;
    const rSig = picked.map((m) => m.species).sort().join('|');
    const rc = rosterCounts.get(rSig) ?? 0;
    if (rc >= 6) continue;

    usedExactSigs.add(exactSig);
    rosterCounts.set(rSig, rc + 1);
    chalMade++;
    const num = String(chalMade).padStart(3, '0');
    const rating = isEntry ? 1420 + Math.floor(rng() * 11) * 10 : 1500 + Math.floor(rng() * 14) * 10;
    const name = EXPANSION_NAMES[nameIdx++ % EXPANSION_NAMES.length];
    out.push({
      id: `ld_challenger_${num}`,
      cls: isEntry ? 'ブロンズチャレンジャー' : 'シルバーランカー',
      name,
      archetype: CHALLENGER_ARCHETYPES[chalMade % CHALLENGER_ARCHETYPES.length],
      concept: isEntry
        ? '多彩な相棒種族で挑むチャレンジャー帯バランス構築'
        : '中堅種族のタイプ補完を活かしたステップアップ構築',
      sprite: sprites[chalMade % sprites.length],
      bgm: 'trainer_battle',
      rating,
      intro: 'お気に入りの 6ひきで ランクバトルに ちょうせんだ！\nよろしく おねがいします！',
      lose: 'まだまだ べんきょう が たりないな…… いい しょうぶ だった！',
      team: picked as unknown as RankedOpponentTeam['team'],
    });
  }

  // ------------------------------------------------------------ 2) マスター・カスタム EV 最上位帯 100 構築
  let apexMade = 0;
  for (const bp of APEX_BLUEPRINTS) {
    let made = 0;
    for (let att = 0; att < 5000 && made < bp.count; att++) {
      const picked: RankedMember[] = [];
      const usedSp = new Set<string>();
      const usedItems = new Set<string>();
      let ok = true;

      for (const slotSpecies of bp.slots) {
        const avail: RankedMember[] = [];
        for (const sp of slotSpecies) {
          if (usedSp.has(sp)) continue;
          const sets = bySpecies.get(sp);
          if (!sets?.length) continue;
          for (const s of sets) {
            if (!usedItems.has(s.item)) avail.push(s);
          }
        }
        if (!avail.length) { ok = false; break; }
        const chosen = avail[Math.floor(rng() * avail.length)];
        usedSp.add(chosen.species);
        usedItems.add(chosen.item);
        // カスタム努力値配分を適用（元のセットは破壊しない）
        picked.push({
          ...chosen,
          customEvs: tuneCustomEvs(chosen),
        });
      }
      if (!ok || picked.length !== 6) continue;
      if (!isBalancedSix(picked, 3)) continue;

      const exactSig = picked.map(setKey).sort().join('##');
      if (usedExactSigs.has(exactSig)) continue;
      const rSig = picked.map((m) => m.species).sort().join('|');
      const rc = rosterCounts.get(rSig) ?? 0;
      if (rc >= 6) continue;

      usedExactSigs.add(exactSig);
      rosterCounts.set(rSig, rc + 1);
      made++;
      apexMade++;
      const num = String(apexMade).padStart(3, '0');
      const rating = 1880 + Math.floor(rng() * 14) * 10;
      const name = EXPANSION_NAMES[nameIdx++ % EXPANSION_NAMES.length];
      out.push({
        id: `ld_apex_${bp.id}_${num}`,
        cls: 'グランドマスター',
        name,
        archetype: bp.archetype,
        concept: `${bp.archetype}（全 6 体カスタム努力値調整済み）`,
        sprite: apexMade % 2 === 0 ? 'ace_f' : 'ace_m',
        bgm: 'champion_battle',
        rating,
        intro: 'じっすうち ちょうせい まで つめた 6ひきだ。\nさいじょうい の よみあい を たのしもう！',
        lose: 'ちょうせい の うえ を いかれたか…… みごとな プレイング だ！',
        team: picked as unknown as RankedOpponentTeam['team'],
      });
    }
  }

  return out;
}
