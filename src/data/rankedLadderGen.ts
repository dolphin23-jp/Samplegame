/**
 * 6→3 見せ合いランク対戦の「多様化ラダープール（912 構築 → 全体 1,000 構築）」決定論的ジェネレーター。
 * - 既存 88 代表構築（代表 68＋公式サンプル 20）＋競技セットライブラリ（EXTRA_COMPETITIVE_SETS）から、
 *   1) 既存上位・リベンジ構築に酷似しつつ型（持ち物・特性・努力値・技）を微修正した「微妙な型違い派生」120 構築
 *   2) 勝率・人気・アンチメタ比率に基づく 21 アーキタイプ設計図からの 792 構築
 *   を固定シードで決定論的に生成する（計 912 構築 → 全体 1,000 構築・6,000 体）。
 */
import { MOVES } from './moves';
import { SPECIES } from './species';
import { effectiveness, TYPES, type TypeId } from './types';
import { EXTRA_COMPETITIVE_SETS } from './rankedSets';
import type { RankedMember, RankedOpponentTeam } from './rankedTeams';

interface CandidatePick {
  sp: string;
  w: number;
  /** 特定特性・技・もちものに絞りたい場合のフィルタ（例: 雨すいすい、砂かき、トリル始動など） */
  filter?: (m: RankedMember) => boolean;
}

interface LadderBlueprint {
  id: string;
  /** 表示用アーキタイプ群（集計・フリーマッチ分類用） */
  group: string;
  /** 対戦時に表示する構築アーキタイプ名（複数候補からローテーション） */
  archetypes: readonly string[];
  /** 生成する構築数（勝率・人気に応じたメタ比率） */
  count: number;
  ratingMin: number;
  ratingMax: number;
  cls: string;
  bgm: string;
  sprites: readonly string[];
  intros: readonly string[];
  loses: readonly string[];
  slots: readonly (readonly CandidatePick[])[];
  /** チーム合理性ルールの上書き */
  maxSameWeak?: number;
  minPhys?: number;
  minSpec?: number;
  skipSpeedCheck?: boolean;
}

/** 決定論的 PRNG（mulberry32） */
function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** ラダー対戦相手のトレーナー名プール（多様で自然な名前） */
const TRAINER_NAMES: readonly string[] = [
  'カズキ', 'ユウキ', 'ハルカ', 'リク', 'ミサキ', 'ソラト', 'ナナミ', 'コウタ', 'ヒカル', 'サクラコ',
  'ヤマト', 'アカリ', 'シュン', 'カエデ', 'ダイチ', 'ユイ', 'タクヤ', 'ミナト', 'ケンジ', 'リン',
  'ハヤト', 'モモカ', 'リュウジ', 'コハル', 'ショウタ', 'ノゾミ', 'マサト', 'ユヅキ', 'カケル', 'コトネ',
  'ソウシ', 'ホノカ', 'タイガ', 'アスカ', 'レン', 'マイ', 'ユウト', 'チハル', 'ケント', 'ナギサ',
  'ハルマ', 'スズネ', 'イブキ', 'カナデ', 'ヒナ', 'コウキ', 'ミズキ', 'リョウ', 'サヤカ', 'トウマ',
  'ナオト', 'ユメ', 'セイヤ', 'アマネ', 'シノ', 'キョウヘイ', 'リナ', 'ツバサ', 'ワカナ', 'ジン',
  'コウセイ', 'フウナ', 'アツシ', 'ミオ', 'テツヤ', 'カリン', 'ユウヤ', 'ヒヨリ', 'マコト', 'エミリ',
  'タツキ', 'ナゴミ', 'カンタ', 'ユウナ', 'ダイキ', 'サキ', 'ハルキ', 'ココロ', 'シンジ', 'マナミ',
  'リュウタ', 'アイリ', 'ショウ', 'ツムギ', 'ヨウヘイ', 'ミユ', 'カイト', 'ハヅキ', 'ゲンキ', 'リカ',
  'スバル', 'ナツキ', 'トモヤ', 'ユリカ', 'ユウジ', 'クルミ', 'ケイタ', 'アンナ', 'ヒデキ', 'レイナ',
  'ミツル', 'サトミ', 'ノブ', 'チサト', 'ユキヤ', 'ミドリコ', 'タカシ', 'アヤカ', 'シゲル', 'ユウコ',
  'ヒロト', 'ナナ', 'カズヤ', 'ミキ', 'コウジ', 'エリカ', 'マサキ', 'ユミ', 'ジュン', 'カオリ',
  'アオイ', 'ソウマ', 'メグミ', 'ユウタ', 'シオリ', 'レンヤ', 'ハルナ', 'キョウスケ', 'サナエ', 'トモキ',
  'マオ', 'ヨシキ', 'チアキ', 'カツヤ', 'リホ', 'シュウジ', 'ナツミ', 'アキラ', 'モエカ', 'テツオ',
  'ミク', 'ケンタ', 'ユキノ', 'リョウタ', 'スミレ', 'ダイゴ', 'アヤネ', 'タクミ', 'カスミ', 'マモル',
  'ヒカリ', 'ノボル', 'ユリエ', 'サトル', 'マユミ', 'コタロウ', 'アヤメ', 'シンヤ', 'キョウコ', 'ハジメ',
];

const hasMove = (mv: string) => (m: RankedMember) => m.moves.includes(mv);
const hasAnyMove = (mvs: readonly string[]) => (m: RankedMember) => m.moves.some((x) => mvs.includes(x));
const hasAbility = (ab: string) => (m: RankedMember) => m.ability === ab;
const hasItem = (it: string) => (m: RankedMember) => m.item === it;
const isPivotMove = hasAnyMove(['hirahira_gaeri', 'inazuma_gaeri', 'kururin_turn', 'sutezerifu']);
const isHazardMove = hasAnyMove(['ukiishi_wana', 'doku_togemaki', 'hibiware_no_chi', 'nebaneba_ami']);
const isScreenMove = hasAnyMove(['kagami_tobari', 'nijiiro_tobari']);
const isPriorityMove = hasAnyMove([
  'hayate_gotoku', 'bikkuri_pachin', 'hagane_dekopin', 'shizuku_uchi',
  'subayai_tsurara', 'shibuki_dash', 'shinobiyori', 'dashinuki_attack',
  'shinkuu_no_ya', 'shunkan_jab',
]);

// 共通スロット候補プール（メタ勝率・採用率に応じた重みづけ）
const S_PHYS: readonly CandidatePick[] = [
  { sp: 'sunahayate', w: 18 }, { sp: 'oboromusha', w: 15 }, { sp: 'tsuchihime', w: 14 },
  { sp: 'arashiwashi', w: 13 }, { sp: 'ryuuken', w: 12 }, { sp: 'unryu', w: 11 },
  { sp: 'fuyugane', w: 11 }, { sp: 'shinkaiou', w: 10 }, { sp: 'hauchiwa', w: 10 },
  { sp: 'mizusashi', w: 9 }, { sp: 'kagegatana', w: 9 }, { sp: 'chisouryuu', w: 9 },
  { sp: 'mineoroshi', w: 8 }, { sp: 'ginhime', w: 8 }, { sp: 'ashinami', w: 8 },
  { sp: 'kenkadako', w: 7 }, { sp: 'tonboryu', w: 7 }, { sp: 'ikariika', w: 7 },
  { sp: 'sabiwaka', w: 7 }, { sp: 'enryuu', w: 6 }, { sp: 'kineusa', w: 6 },
  { sp: 'hibanagiri', w: 5 }, { sp: 'takiwatari', w: 5 }, { sp: 'kohakuou', w: 5 },
];

const S_SPEC: readonly CandidatePick[] = [
  { sp: 'kagurabi', w: 18 }, { sp: 'himeikazuchi', w: 16 }, { sp: 'hoshiyomi', w: 13 },
  { sp: 'ryuugane', w: 12 }, { sp: 'nagiuta', w: 12 }, { sp: 'gokousou', w: 11 },
  { sp: 'toudaimori', w: 10 }, { sp: 'tenkuuki', w: 10 }, { sp: 'dengasa', w: 9 },
  { sp: 'kamakuran', w: 9 }, { sp: 'suiryuu', w: 9 }, { sp: 'harukaze', w: 8 },
  { sp: 'kagariga', w: 8 }, { sp: 'natsuboshi', w: 7 }, { sp: 'akitsuyu', w: 7 },
  { sp: 'bugakuhime', w: 7 }, { sp: 'shiokaze', w: 6 }, { sp: 'hoshiryu', w: 6 },
  { sp: 'kageryuu', w: 4 }, { sp: 'ichimatsu', w: 4 },
];

const S_BULKY_WATER_GRASS: readonly CandidatePick[] = [
  { sp: 'nagiuta', w: 17 }, { sp: 'shimakujira', w: 16 }, { sp: 'minasoko', w: 12 },
  { sp: 'gokousou', w: 11 }, { sp: 'tamategame', w: 10 }, { sp: 'matsuryu', w: 9 },
  { sp: 'mizutomoshi', w: 9 }, { sp: 'akitsuyu', w: 8 }, { sp: 'suiryuu', w: 8 },
  { sp: 'sabiwaka', w: 8 }, { sp: 'shinkaiou', w: 7 }, { sp: 'kokeyama', w: 6 },
  { sp: 'yadotsukasa', w: 5 },
];

const S_STEEL_ANCHOR: readonly CandidatePick[] = [
  { sp: 'hibasami', w: 17 }, { sp: 'ryuugane', w: 14 }, { sp: 'fuyugane', w: 12 },
  { sp: 'shiroganezuru', w: 12 }, { sp: 'tenkuuki', w: 11 }, { sp: 'toudaimori', w: 11 },
  { sp: 'sabiwaka', w: 9 }, { sp: 'kirizou', w: 8 }, { sp: 'ibaragane', w: 8 },
  { sp: 'ginhime', w: 8 }, { sp: 'kagegatana', w: 8 }, { sp: 'ikariika', w: 7 },
  { sp: 'kagamimori', w: 6 }, { sp: 'akagane', w: 5 },
];

const S_SPEED_CONTROL: readonly CandidatePick[] = [
  { sp: 'himeikazuchi', w: 16 }, { sp: 'kagurabi', w: 15 }, { sp: 'tsuchihime', w: 13 },
  { sp: 'oboromusha', w: 12 }, { sp: 'hoshiyomi', w: 12 }, { sp: 'sunahayate', w: 12 },
  { sp: 'hauchiwa', w: 10 }, { sp: 'mizusashi', w: 9 }, { sp: 'ashinami', w: 9 },
  { sp: 'ryuuken', w: 9 }, { sp: 'mineoroshi', w: 8 }, { sp: 'arashiwashi', w: 8 },
  { sp: 'kenkadako', w: 8 }, { sp: 'suiryuu', w: 7 }, { sp: 'shinkaiou', w: 7 },
  { sp: 'harukaze', w: 6 }, { sp: 'kagegatana', w: 6 }, { sp: 'tsurugiuo', w: 5 },
];

const S_PIVOT: readonly CandidatePick[] = [
  { sp: 'hibasami', w: 14, filter: isPivotMove },
  { sp: 'nagiuta', w: 13, filter: isPivotMove },
  { sp: 'himeikazuchi', w: 13, filter: isPivotMove },
  { sp: 'shimakujira', w: 13, filter: isPivotMove },
  { sp: 'minasoko', w: 11, filter: isPivotMove },
  { sp: 'toudaimori', w: 11, filter: isPivotMove },
  { sp: 'dengasa', w: 10, filter: isPivotMove },
  { sp: 'tenkuuki', w: 10, filter: isPivotMove },
  { sp: 'sabiwaka', w: 10, filter: isPivotMove },
  { sp: 'yamibi', w: 9, filter: isPivotMove },
  { sp: 'mizusashi', w: 9, filter: isPivotMove },
  { sp: 'mizutomoshi', w: 9, filter: isPivotMove },
  { sp: 'arashiwashi', w: 9, filter: isPivotMove },
  { sp: 'shinkaiou', w: 9, filter: isPivotMove },
  { sp: 'ryuugane', w: 9, filter: isPivotMove },
  { sp: 'yuagari', w: 8, filter: isPivotMove },
  { sp: 'kirizou', w: 8, filter: isPivotMove },
  { sp: 'ikariika', w: 8, filter: isPivotMove },
  { sp: 'suiryuu', w: 8, filter: isPivotMove },
  { sp: 'ashinami', w: 7, filter: isPivotMove },
  { sp: 'hauchiwa', w: 7, filter: isPivotMove },
  { sp: 'funtou', w: 5, filter: isPivotMove },
];

const S_WALLS: readonly CandidatePick[] = [
  { sp: 'shimakujira', w: 16 }, { sp: 'mochihime', w: 15 }, { sp: 'minasoko', w: 13 },
  { sp: 'shiroganezuru', w: 13 }, { sp: 'kamakuran_mihate', w: 12 }, { sp: 'tamategame', w: 11 },
  { sp: 'tenkuuki', w: 11 }, { sp: 'ryuugane', w: 11 }, { sp: 'nagiuta', w: 11 },
  { sp: 'toudaimori', w: 10 }, { sp: 'ibaragane', w: 10 }, { sp: 'dokugasa_mihate', w: 9 },
  { sp: 'matsuryu', w: 9 }, { sp: 'hibasami', w: 9 }, { sp: 'yuagari', w: 8 },
  { sp: 'yadotsukasa', w: 8 }, { sp: 'fuyugane', w: 8 }, { sp: 'kamakuran', w: 7 },
  { sp: 'akitsuyu', w: 7 }, { sp: 'kokeyama', w: 6 },
];

const S_FLEX_TOP: readonly CandidatePick[] = [
  { sp: 'sunahayate', w: 16 }, { sp: 'kagurabi', w: 16 }, { sp: 'nagiuta', w: 13 },
  { sp: 'hibasami', w: 13 }, { sp: 'himeikazuchi', w: 13 }, { sp: 'shimakujira', w: 12 },
  { sp: 'tsuchihime', w: 12 }, { sp: 'oboromusha', w: 11 }, { sp: 'ryuugane', w: 11 },
  { sp: 'gokousou', w: 10 }, { sp: 'toudaimori', w: 10 }, { sp: 'tenkuuki', w: 10 },
  { sp: 'kamakuran_mihate', w: 10 }, { sp: 'arashiwashi', w: 10 }, { sp: 'ryuuken', w: 10 },
  { sp: 'fuyugane', w: 9 }, { sp: 'unryu', w: 9 }, { sp: 'sabiwaka', w: 9 },
  { sp: 'hauchiwa', w: 9 }, { sp: 'tamategame', w: 8 }, { sp: 'dengasa', w: 8 },
  { sp: 'yamibi', w: 8 }, { sp: 'kamakuran', w: 8 }, { sp: 'mizusashi', w: 8 },
  { sp: 'hoshiyomi', w: 8 }, { sp: 'shinkaiou', w: 8 }, { sp: 'chisouryuu', w: 8 },
  { sp: 'kagegatana', w: 8 }, { sp: 'harukaze', w: 7 }, { sp: 'suiryuu', w: 7 },
  { sp: 'ashinami', w: 7 }, { sp: 'mineoroshi', w: 7 }, { sp: 'akitsuyu', w: 6 },
  { sp: 'ginhime', w: 6 }, { sp: 'matsuryu', w: 6 }, { sp: 'yuagari', w: 6 },
];

/**
 * 全 19 アーキタイプ設計図（計 220 構築 → 既存 64 構築と合わせて計 284 構築）。
 * 勝率・人気が高い王道スタン／サイクル／雨／雪／設置／対面を厚めに、
 * 異戦術・天候・フィールド・トリル・受けループ・中堅帯までバランスよく網羅。
 */
export const LADDER_BLUEPRINTS: readonly LadderBlueprint[] = [
  // 1. 王道 BIG6・グッドスタッフ派生（28 構築）
  {
    id: 'ld_stan',
    group: '王道スタン・BIG6派生',
    archetypes: ['王道BIG6スタン', '対面サイクルスタン', '上位グッドスタッフ', '型誤認ハイブリッドスタン'],
    count: 28,
    ratingMin: 1830,
    ratingMax: 1940,
    cls: 'マスターランカー',
    bgm: 'champion_battle',
    sprites: ['ace_m', 'ace_f'],
    intros: [
      'おうどう の 6ひき でも、 もちもの と わざ は おれ りゅう だ！',
      'みせあい の じょうしき を うらがえして みせるわ！',
      'いちばん つよい 6ひき を ならべた。 まっしょうめん から こい！',
    ],
    loses: [
      'かた まで しっかり よまれて いたか…… みごとだ！',
      'おうどう たいけつ で まけたわ…… いい しょうぶ だった！',
    ],
    slots: [
      [{ sp: 'sunahayate', w: 22 }, { sp: 'unryu', w: 12 }, { sp: 'arashiwashi', w: 12 }, { sp: 'shinkaiou', w: 10 }, { sp: 'ryuuken', w: 10 }, { sp: 'chisouryuu', w: 8 }],
      [{ sp: 'kagurabi', w: 22 }, { sp: 'himeikazuchi', w: 16 }, { sp: 'hoshiyomi', w: 12 }, { sp: 'kageryuu', w: 8 }, { sp: 'harukaze', w: 7 }],
      S_BULKY_WATER_GRASS,
      S_STEEL_ANCHOR,
      S_SPEED_CONTROL,
      S_FLEX_TOP,
    ],
  },

  // 2. 高耐久・再生力サイクルバランス（22 構築）
  {
    id: 'ld_cycle',
    group: '高耐久・再生力バランス',
    archetypes: ['再生力サイクルバランス', '受け攻め両立バランス', '鉄壁クッション軸', '中速サイクルスタン'],
    count: 22,
    ratingMin: 1820,
    ratingMax: 1930,
    cls: 'マスターランカー',
    bgm: 'champion_battle',
    sprites: ['ace_f', 'ace_m', 'oldman'],
    intros: [
      'うけて けずって、 さいご に エース で しめる わ！',
      'タイプ ほかん と かいふく で、 じわじわ ゆうり を ひろげる ぞ！',
    ],
    loses: [
      'サイクル を きれいに くずされた…… あっぱれだ！',
      'まもり の かなめ を うちぬかれた わね……！',
    ],
    slots: [
      [{ sp: 'nagiuta', w: 18 }, { sp: 'shimakujira', w: 16 }, { sp: 'minasoko', w: 15 }, { sp: 'tsuchihime', w: 12, filter: hasAbility('regenerator') }],
      S_STEEL_ANCHOR,
      S_WALLS,
      S_PHYS,
      S_SPEC,
      S_SPEED_CONTROL,
    ],
  },

  // 3. とんボルチェン高速サイクル（16 構築）
  {
    id: 'ld_voltturn',
    group: 'とんボルチェン高速サイクル',
    archetypes: ['とんボルチェン高速サイクル', '対面操作サイクル', '交代技リレー構築'],
    count: 16,
    ratingMin: 1790,
    ratingMax: 1910,
    cls: 'サイクル マスター',
    bgm: 'champion_battle',
    sprites: ['ace_m', 'ace_f'],
    intros: [
      'こうたい わざ で ずっと ゆうり たいめん を とりつづける ぜ！',
      'トンボ と ボルチェン の れんけい、 ついて これる かしら？',
    ],
    loses: [
      'こうたい さき を ぴたり と よまれたか……！',
      'サイクル の テンポ を うばわれた わ……！',
    ],
    slots: [
      S_PIVOT,
      S_PIVOT,
      S_PIVOT,
      S_PHYS,
      S_SPEC,
      S_FLEX_TOP,
    ],
  },

  // 4. 対面破壊・先制ビート＆積みHO（16 構築）
  {
    id: 'ld_ho',
    group: '対面破壊・先制ビート＆積みHO',
    archetypes: ['対面破壊ハイパーオフェンス', '先制技縛りビートダウン', '高速積みリレーHO'],
    count: 16,
    ratingMin: 1790,
    ratingMax: 1920,
    cls: 'グランドマスター',
    bgm: 'champion_battle',
    sprites: ['ace_m', 'ace_f'],
    intros: [
      'うけ など いらない！ 1ターンめ から ぜんりょく の おしつけ だ！',
      'せんせい わざ と つみ で、 いっきに 3ひき もっていく わよ！',
    ],
    loses: [
      'おれ の せめ を しのぎきる とは…… さいこう だぜ！',
      'たいめん で うわまわられた か…… くやしい！',
    ],
    slots: [
      [{ sp: 'hoshiyomi', w: 14 }, { sp: 'oboromusha', w: 14 }, { sp: 'kenkadako', w: 12 }, { sp: 'jaodori', w: 10 }, { sp: 'kagurabi', w: 12 }, { sp: 'tsuchihime', w: 10 }],
      [{ sp: 'sunahayate', w: 16 }, { sp: 'unryu', w: 14 }, { sp: 'arashiwashi', w: 12 }, { sp: 'ryuuken', w: 12 }, { sp: 'shinkaiou', w: 10 }, { sp: 'tokowaka', w: 8 }],
      [{ sp: 'hibasami', w: 12, filter: isPriorityMove }, { sp: 'kagegatana', w: 12, filter: isPriorityMove }, { sp: 'takiwatari', w: 10, filter: isPriorityMove }, { sp: 'fuyugane', w: 10, filter: isPriorityMove }, { sp: 'kenkadako', w: 10, filter: isPriorityMove }],
      S_SPEC,
      S_PHYS,
      S_SPEED_CONTROL,
    ],
  },

  // 5. 役割集中（龍鋼・物理過負荷・特殊過負荷）（14 構築）
  {
    id: 'ld_overload',
    group: '役割集中（龍・物理・特殊過負荷）',
    archetypes: ['龍鋼役割集中', '物理役割集中ビート', '特殊役割集中ブレイク'],
    count: 14,
    ratingMin: 1810,
    ratingMax: 1910,
    cls: 'ブレイク せんじゅつか',
    bgm: 'champion_battle',
    sprites: ['ace_m', 'ace_f'],
    intros: [
      'うけ 1ぴき じゃ たりない ぜ！ 2まい がかり で うちぬいて やる！',
      'おなじ じく の こうかりょく で ほかん を まとめて くずす わ！',
    ],
    loses: [
      'やくわり しゅうちゅう を いなしきるとは…… おみごと！',
      'かりょく の なみ を とめられた わね……！',
    ],
    slots: [
      [{ sp: 'unryu', w: 14 }, { sp: 'kageryuu', w: 12 }, { sp: 'enryuu', w: 12 }, { sp: 'ryuuken', w: 12 }, { sp: 'chisouryuu', w: 10 }, { sp: 'ryuugane', w: 12 }],
      [{ sp: 'sunahayate', w: 14 }, { sp: 'oboromusha', w: 14 }, { sp: 'kagurabi', w: 14 }, { sp: 'hoshiyomi', w: 12 }, { sp: 'himeikazuchi', w: 12 }],
      S_STEEL_ANCHOR,
      S_PHYS,
      S_SPEC,
      S_SPEED_CONTROL,
    ],
  },

  // 6. 雨展開・すいすい＆偽装スイッチ雨（14 構築）
  {
    id: 'ld_rain',
    group: '雨展開・スイッチ雨',
    archetypes: ['雨展開・すいすい制圧', '偽装スイッチ雨', '脱出雨×必中雷サイクル'],
    count: 14,
    ratingMin: 1760,
    ratingMax: 1890,
    cls: 'てんこう せんじゅつか',
    bgm: 'leader_battle',
    sprites: ['ace_m', 'ace_f'],
    intros: [
      'あめ が ふれば こっち の ペース だ！ うけきれる かな？',
      'あめ で おす か、 うら せんしゅつ で いく か…… よめる かしら？',
    ],
    loses: [
      'あめ の もうこう を しのぎきった か…… みごとだ！',
      'うら の せんしゅつ まで みぬかれて いたのね！',
    ],
    slots: [
      [{ sp: 'raiun', w: 30, filter: hasAbility('drizzle') }],
      [{ sp: 'suiryuu', w: 14, filter: hasAbility('swift_swim') }, { sp: 'narukamo', w: 16, filter: hasAbility('swift_swim') }, { sp: 'shiokaze', w: 12, filter: hasAbility('swift_swim') }, { sp: 'mizusashi', w: 12, filter: hasAbility('swift_swim') }, { sp: 'tonboryu', w: 10, filter: hasAbility('swift_swim') }],
      [{ sp: 'himeikazuchi', w: 14 }, { sp: 'shiokaze', w: 10 }, { sp: 'suiryuu', w: 10 }, { sp: 'narukamo', w: 10 }, { sp: 'mizusashi', w: 10 }, { sp: 'arashiwashi', w: 9 }, { sp: 'shinkaiou', w: 8 }],
      [{ sp: 'hibasami', w: 16 }, { sp: 'toudaimori', w: 12 }, { sp: 'tenkuuki', w: 10 }, { sp: 'ryuugane', w: 10 }, { sp: 'fuyugane', w: 9 }, { sp: 'shiroganezuru', w: 9 }],
      [{ sp: 'minasoko', w: 13 }, { sp: 'tsuchihime', w: 13 }, { sp: 'sunahayate', w: 12 }, { sp: 'shimakujira', w: 12 }, { sp: 'sabiwaka', w: 9 }],
      [{ sp: 'kagurabi', w: 16 }, { sp: 'hoshiyomi', w: 13 }, { sp: 'oboromusha', w: 12 }, { sp: 'hauchiwa', w: 9 }, { sp: 'ryuuken', w: 9 }],
    ],
  },

  // 7. 雪展開・両壁雪＆しもやけ毒氷（12 構築）
  {
    id: 'ld_snow',
    group: '雪展開・毒氷しもやけ',
    archetypes: ['雪展開・両壁ふぶき軸', '見果て雪×捨て台詞サイクル', '雪＆毒氷『しもやけ』'],
    count: 12,
    ratingMin: 1760,
    ratingMax: 1880,
    cls: 'ひょうせつ の せんじゅつか',
    bgm: 'leader_battle',
    sprites: ['ace_f', 'ace_m'],
    intros: [
      'ゆき と こおり の れんけい、 こごえる まえ に とめられる？',
      'はがね さえ つらぬく どく と ゆき の コンボ よ！',
    ],
    loses: [
      'ふぶき を つきぬけて くる とは…… あっぱれね！',
      'ゆき の まもり を とりこわされた わ……！',
    ],
    slots: [
      [{ sp: 'ginsetsu', w: 16, filter: hasAbility('snow_warning') }, { sp: 'yomiakari_mihate', w: 16, filter: hasAbility('snow_warning') }, { sp: 'muhyouka', w: 10, filter: hasAbility('snow_warning') }],
      [{ sp: 'fuyugane', w: 18 }, { sp: 'kamakuran', w: 15 }, { sp: 'kitaboshi', w: 13 }, { sp: 'nebukuro_mihate', w: 12 }, { sp: 'matsuryu_mihate', w: 10 }],
      [{ sp: 'akitsuyu', w: 14 }, { sp: 'hyoudoku', w: 10 }, { sp: 'nagiuta', w: 12 }, { sp: 'arashiwashi', w: 12 }, { sp: 'suiryuu', w: 10 }, { sp: 'kamakuran_mihate', w: 10 }],
      [{ sp: 'tsuchihime', w: 14 }, { sp: 'sunahayate', w: 14 }, { sp: 'minasoko', w: 12 }, { sp: 'mizutomoshi', w: 10 }, { sp: 'tamategame', w: 10 }],
      S_SPEC,
      S_FLEX_TOP,
    ],
  },

  // 8. ステロ＋まきびし多層設置＆積みリレー（12 構築）
  {
    id: 'ld_hazard',
    group: '多層設置・ステロ積みリレー',
    archetypes: ['ステロ＋まきびし多層設置', 'ステロ展開・積みリレー', '設置×ひかりごけ開花'],
    count: 12,
    ratingMin: 1770,
    ratingMax: 1890,
    cls: 'トラップ マスター',
    bgm: 'champion_battle',
    sprites: ['ace_m', 'oldman', 'scientist'],
    intros: [
      'ば を わな で うめつくし、 つみ エース で いっきに きめる！',
      'こうたい する たび に けずれる わな、 しのげる かな？',
    ],
    loses: [
      'せっち の ペース を くずされたか…… みごとだ！',
      'わな の うえ から せめきられる とは……！',
    ],
    slots: [
      [
        { sp: 'chisouryuu', w: 16, filter: isHazardMove },
        { sp: 'minasoko', w: 15, filter: isHazardMove },
        { sp: 'shiroganezuru', w: 15, filter: isHazardMove },
        { sp: 'sunahayate', w: 12, filter: isHazardMove },
        { sp: 'tsuchihime', w: 12, filter: isHazardMove },
        { sp: 'iouseki', w: 8, filter: isHazardMove },
        { sp: 'akitsuyu', w: 12, filter: isHazardMove },
        { sp: 'haniwaou', w: 10, filter: isHazardMove },
        { sp: 'kuwamogu', w: 10, filter: isHazardMove },
      ],
      [{ sp: 'unryu', w: 14 }, { sp: 'kagariga', w: 12 }, { sp: 'kagurabi', w: 14 }, { sp: 'arashiwashi', w: 12 }, { sp: 'shibireku', w: 8 }, { sp: 'akitsuyu', w: 10 }],
      S_STEEL_ANCHOR,
      S_PHYS,
      S_SPEC,
      S_SPEED_CONTROL,
    ],
  },

  // 9. 攻め駒入り現代版受けループ（10 構築）
  {
    id: 'ld_stall',
    group: '攻め駒入り現代版受けループ',
    archetypes: ['現代版受けループ', '鉄壁再生サイクル', '毒守＋高速締め受け'],
    count: 10,
    ratingMin: 1800,
    ratingMax: 1900,
    cls: 'てっぺき の ばんにん',
    bgm: 'champion_battle',
    sprites: ['ace_f', 'oldman'],
    intros: [
      'すべて の こうげき を うけとめ、 さいご に しずか に しめる わ。',
      'どんな こうかりょく も、 わし の てっぺき は くだかせんぞ！',
    ],
    loses: [
      'うけ も しめ も うちやぶられる とは…… すばらしい わ！',
      'てっぺき を きれいに くずされたな…… あっぱれじゃ！',
    ],
    minPhys: 1,
    minSpec: 1,
    slots: [
      [{ sp: 'mochihime', w: 24 }, { sp: 'tsukimidango', w: 8 }],
      [{ sp: 'minasoko', w: 16 }, { sp: 'shimakujira', w: 16 }, { sp: 'yadotsukasa', w: 12 }, { sp: 'nagiuta', w: 12 }, { sp: 'akitsuyu', w: 10 }],
      [{ sp: 'shiroganezuru', w: 16 }, { sp: 'ibaragane', w: 16 }, { sp: 'ryuugane', w: 14 }, { sp: 'fuyugane', w: 12 }, { sp: 'hibasami', w: 12 }],
      S_WALLS,
      [{ sp: 'sunahayate', w: 12, filter: (m) => m.ev === 'HB' || m.item === 'spike_helmet' || m.item === 'moss' }, { sp: 'unryu', w: 10 }, { sp: 'tsuchihime', w: 12 }, { sp: 'kuchihate', w: 8 }, { sp: 'magatetsu', w: 8 }, { sp: 'kokeyama', w: 8 }],
      [{ sp: 'himeikazuchi', w: 18 }, { sp: 'kagurabi', w: 16 }, { sp: 'hoshiyomi', w: 14 }, { sp: 'oboromusha', w: 12 }, { sp: 'ryuuken', w: 10 }],
    ],
  },

  // 10. トリック＆アンコ・状態異常起点ハメ（10 構築）
  {
    id: 'ld_disrupt',
    group: 'トリック・アンコ・状態異常起点',
    archetypes: ['スカーフトリック＆アンコ起点', '電磁波・鬼火コントロール', 'おいはらいカード＆半減実カウンター'],
    count: 10,
    ratingMin: 1750,
    ratingMax: 1870,
    cls: 'さくせん けんきゅうか',
    bgm: 'leader_battle',
    sprites: ['scientist', 'ace_f', 'ace_m'],
    intros: [
      'わざ を しばり、 じょうたい いじょう で じわじわ ゆうり を とる さ！',
      'あなた の たくらみ は ぜんぶ おみとおし よ！',
    ],
    loses: [
      'きてん を つくらせない たちまわり…… みごとね！',
      'ぼうがい を ものとも せず せめきられた か……！',
    ],
    slots: [
      [
        { sp: 'hoshiyomi', w: 15, filter: hasAnyMove(['torikaekko', 'mouichido', 'sutezerifu']) },
        { sp: 'kagurabi', w: 16, filter: hasAnyMove(['torikaekko', 'mouichido', 'yurameku_hidama']) },
        { sp: 'himeikazuchi', w: 14, filter: hasAnyMove(['shibire_nami', 'mouichido']) },
        { sp: 'harukaze', w: 12, filter: hasAnyMove(['shibire_nami', 'mouichido', 'nenne_kona', 'torikaekko']) },
      ],
      [{ sp: 'mochihime', w: 14 }, { sp: 'shimakujira', w: 12 }, { sp: 'nagiuta', w: 14 }, { sp: 'kagegatana', w: 12, filter: hasAbility('rust_coat') }, { sp: 'mizutomoshi', w: 10 }],
      [{ sp: 'sunahayate', w: 18 }, { sp: 'chisouryuu', w: 12 }, { sp: 'shinkaiou', w: 12 }, { sp: 'unryu', w: 12 }, { sp: 'shiokaze', w: 10 }],
      S_STEEL_ANCHOR,
      S_PHYS,
      S_SPEC,
    ],
  },

  // 11. 晴れ展開＆2天候スイッチ（8 構築）
  {
    id: 'ld_sun',
    group: '晴れ展開・2天候スイッチ',
    archetypes: ['晴れ展開・超高火力突破', '晴れ×砂 2天候スイッチ', '日照りスチームFWG'],
    count: 8,
    ratingMin: 1760,
    ratingMax: 1880,
    cls: 'てんこう マスター',
    bgm: 'leader_battle',
    sprites: ['ace_f', 'ace_m'],
    intros: [
      'まぶしい ひざし の もと で ほのお と くさ が さいこう に かがやくわ！',
      'てんこう を きりかえて あなた の プラン を くずして みせるぜ！',
    ],
    loses: [
      'ひざし を せいあつ された…… つよいのね！',
      'てんこう せん を きれいに しのぎきられた か……！',
    ],
    slots: [
      [{ sp: 'gokousou', w: 20, filter: hasAbility('drought') }, { sp: 'enzan', w: 18, filter: hasAbility('drought') }],
      [{ sp: 'watahime', w: 12, filter: hasAbility('chlorophyll') }, { sp: 'kagariga', w: 13 }, { sp: 'yamibi', w: 12 }, { sp: 'yuagari', w: 11 }, { sp: 'kamakuran_mihate', w: 11 }, { sp: 'natsuboshi', w: 10 }, { sp: 'enryuu', w: 10 }],
      [{ sp: 'shimakujira', w: 14 }, { sp: 'tamategame', w: 12 }, { sp: 'nagiuta', w: 12 }, { sp: 'suiryuu', w: 10 }, { sp: 'toudaimori', w: 10 }, { sp: 'funtou', w: 7 }],
      [{ sp: 'sunahayate', w: 18 }, { sp: 'tsuchihime', w: 13 }, { sp: 'kamakuran_mihate', w: 10 }, { sp: 'haniwaou', w: 7 }],
      [{ sp: 'kagurabi', w: 16 }, { sp: 'himeikazuchi', w: 14 }, { sp: 'hoshiyomi', w: 11 }],
      S_FLEX_TOP,
    ],
  },

  // 12. 砂展開・すなかき＆砂偽装アンチメタ（8 構築）
  {
    id: 'ld_sand',
    group: '砂展開・すなかき＆砂偽装',
    archetypes: ['砂展開・すなかき制圧', '砂偽装アンチメタ', '砂特防×鋼地サイクル'],
    count: 8,
    ratingMin: 1750,
    ratingMax: 1880,
    cls: 'さばく の せんじゅつか',
    bgm: 'leader_battle',
    sprites: ['ace_m', 'oldman'],
    intros: [
      'すなあらし の なか では われら の ペース だ！',
      'すなかき か マルスケ か…… みせあい で よみきれる かな？',
    ],
    loses: [
      'すな の じょうさい を うちくだく とは……！',
      'すな の ターン を かんぺき に かんり されたか……！',
    ],
    slots: [
      [{ sp: 'haniwaou', w: 22, filter: hasAbility('sand_stream') }, { sp: 'sunagumo', w: 12, filter: hasAbility('sand_stream') }],
      [{ sp: 'sunahayate', w: 18, filter: hasAbility('sand_rush') }, { sp: 'kuwamogu', w: 16, filter: hasAbility('sand_rush') }, { sp: 'kuwamogu', w: 12, filter: hasAbility('tough_claws') }, { sp: 'hanasakainu', w: 10, filter: hasAbility('sand_rush') }],
      [{ sp: 'shiroganezuru', w: 14 }, { sp: 'ryuugane', w: 14 }, { sp: 'ginhime', w: 12 }, { sp: 'fuyugane', w: 12 }, { sp: 'hibasami', w: 12 }],
      S_BULKY_WATER_GRASS,
      [{ sp: 'kagurabi', w: 14 }, { sp: 'himeikazuchi', w: 14 }, { sp: 'hoshiryu', w: 10 }, { sp: 'hoshiyomi', w: 12 }],
      [{ sp: 'oboromusha', w: 14 }, { sp: 'chisouryuu', w: 12 }, { sp: 'ryuuken', w: 12 }, { sp: 'tsuchihime', w: 12 }],
    ],
  },

  // 13. スイッチトリル＆ガチトリル重火力（8 構築）
  {
    id: 'ld_tr',
    group: 'スイッチトリル・ガチトリル',
    archetypes: ['偽装スイッチトリル', '6T 捨て台詞トリル重火力', '高速×鈍足ハイブリッドトリル'],
    count: 8,
    ratingMin: 1740,
    ratingMax: 1860,
    cls: 'くうかん けんきゅうか',
    bgm: 'leader_battle',
    sprites: ['scientist', 'ace_f'],
    intros: [
      'はやさ だけが すべて ではない！ さかさま の くうかん で しょうぶ だ！',
      'はやく せめる か、 トリル で ひっくりかえす か…… よめる かしら？',
    ],
    loses: [
      'トリル の ターン を しっかり かんり されたか……！',
      '2つ の じく に りょうほう たいおう された わ……！',
    ],
    skipSpeedCheck: true,
    slots: [
      [{ sp: 'sekihime', w: 18, filter: hasMove('sakasama_heya') }, { sp: 'ichimatsu', w: 16, filter: hasMove('sakasama_heya') }, { sp: 'kintsugi', w: 14, filter: hasMove('sakasama_heya') }],
      [{ sp: 'chisouryuu', w: 16 }, { sp: 'nebukuro_mihate', w: 14 }, { sp: 'matsuryu_mihate', w: 12 }, { sp: 'kokeyama', w: 12 }, { sp: 'jaodori', w: 10 }],
      [{ sp: 'oobora', w: 12 }, { sp: 'shimakujira', w: 14 }, { sp: 'nagiuta', w: 12 }, { sp: 'fuyugane', w: 12 }, { sp: 'ryuugane', w: 12 }],
      [{ sp: 'kagurabi', w: 16 }, { sp: 'himeikazuchi', w: 16 }, { sp: 'hoshiyomi', w: 12 }],
      [{ sp: 'oboromusha', w: 14 }, { sp: 'sunahayate', w: 14 }, { sp: 'tsuchihime', w: 12 }, { sp: 'shinkaiou', w: 10 }],
      S_FLEX_TOP,
    ],
  },

  // 14. かぜよみ壁積み＆マジックガード展開（6 構築）
  {
    id: 'ld_screens',
    group: 'かぜよみ壁積み・マジガ展開',
    archetypes: ['かぜよみ無期限壁積み', '両壁積みリレー', 'マジガ×ほしあつめ壁展開'],
    count: 6,
    ratingMin: 1770,
    ratingMax: 1870,
    cls: 'かべ の せんじゅつか',
    bgm: 'champion_battle',
    sprites: ['ace_f', 'scientist'],
    intros: [
      'りょうかべ の うら から、 ぜんぬき の じゅんび を すすめる わ！',
      'かぜよみ で のびた かべ、 うちぬける かしら？',
    ],
    loses: [
      'かべ ごし に うちぬかれる とは…… おみごとね！',
      'つむ まえ に テンポ を うばわれた わ……！',
    ],
    slots: [
      [{ sp: 'kageegitsune', w: 16, filter: isScreenMove }, { sp: 'oofuku', w: 16, filter: isScreenMove }, { sp: 'ginsetsu', w: 12, filter: isScreenMove }, { sp: 'watahime', w: 10, filter: isScreenMove }],
      [{ sp: 'harukaze', w: 16 }, { sp: 'kumoei', w: 12 }, { sp: 'kagariga', w: 14 }, { sp: 'ichimatsu', w: 10 }],
      [{ sp: 'unryu', w: 16 }, { sp: 'sunahayate', w: 16 }, { sp: 'tokowaka', w: 12 }, { sp: 'shinkaiou', w: 12 }, { sp: 'chisouryuu', w: 12 }],
      [{ sp: 'kagurabi', w: 16 }, { sp: 'hoshiyomi', w: 14 }, { sp: 'akitsuyu', w: 10 }, { sp: 'hoshiryu', w: 10 }],
      S_STEEL_ANCHOR,
      S_FLEX_TOP,
    ],
  },

  // 15. 脱出ボタン＆脱出パック対面操作（6 構築）
  {
    id: 'ld_eject',
    group: '脱出ボタン＆パック対面操作',
    archetypes: ['脱出ボタン＆パック対面操作', '無償着地ブレイクサイクル'],
    count: 6,
    ratingMin: 1780,
    ratingMax: 1870,
    cls: 'せんじゅつ めいじん',
    bgm: 'champion_battle',
    sprites: ['scientist', 'ace_m'],
    intros: [
      'だっしゅつ アイテム で むしょう ちゃくち！ ずっと こちら の ゆうり たいめん だ！',
    ],
    loses: [
      'だっしゅつ の タイミング まで よみきられた か……！',
    ],
    slots: [
      [{ sp: 'jaodori', w: 18, filter: hasItem('eject_button') }, { sp: 'hibasami', w: 16, filter: hasItem('eject_button') }],
      [{ sp: 'ryuugane', w: 16, filter: hasItem('eject_pack') }, { sp: 'natsuboshi', w: 12, filter: hasItem('eject_pack') }, { sp: 'kageryuu', w: 12, filter: hasItem('eject_pack') }, { sp: 'jaodori', w: 12, filter: hasItem('eject_pack') }, { sp: 'sunahayate', w: 12, filter: hasItem('eject_pack') }, { sp: 'himeikazuchi', w: 12, filter: hasItem('eject_pack') }],
      [{ sp: 'shinkaiou', w: 15 }, { sp: 'oboromusha', w: 15 }, { sp: 'sunahayate', w: 16 }, { sp: 'unryu', w: 14 }, { sp: 'fuyugane', w: 12 }],
      [{ sp: 'kagurabi', w: 18 }, { sp: 'himeikazuchi', w: 16 }, { sp: 'hoshiyomi', w: 14 }, { sp: 'suiryuu', w: 10 }],
      [{ sp: 'nagiuta', w: 16 }, { sp: 'shimakujira', w: 14 }, { sp: 'minasoko', w: 14 }, { sp: 'arashiwashi', w: 12 }, { sp: 'tamategame', w: 10 }],
      [{ sp: 'hibasami', w: 14 }, { sp: 'tsuchihime', w: 15 }, { sp: 'fuyugane', w: 12 }, { sp: 'ryuuken', w: 12 }, { sp: 'sabiwaka', w: 10 }],
    ],
  },

  // 16. ねばねばネット＆うつせみ高速制圧（6 構築）
  {
    id: 'ld_web',
    group: 'ねばねばネット＆うつせみ制圧',
    archetypes: ['S138 ネット×うつせみ対面', 'ねばねばネット中速重火力', 'しるべいし＆ネット高速制圧'],
    count: 6,
    ratingMin: 1750,
    ratingMax: 1860,
    cls: 'トラップ せんじゅつか',
    bgm: 'leader_battle',
    sprites: ['ace_m', 'ace_f'],
    intros: [
      'あしもと に ネット を はれば、 じゅうかりょく が ぜんぶ せんせい する のよ！',
    ],
    loses: [
      'ネット の うえ から おしきられる とは……！',
    ],
    slots: [
      [{ sp: 'sakigake', w: 20, filter: hasMove('nebaneba_ami') }, { sp: 'kohakuou', w: 14, filter: hasAnyMove(['nebaneba_ami', 'shirube_ishi']) }],
      [{ sp: 'kamakaze', w: 14 }, { sp: 'kagegatana', w: 14 }, { sp: 'ryuuken', w: 14 }, { sp: 'takiwatari', w: 12 }],
      [{ sp: 'arashiwashi', w: 14 }, { sp: 'chisouryuu', w: 12 }, { sp: 'shinkaiou', w: 14 }, { sp: 'fuyugane', w: 12 }, { sp: 'enryuu', w: 12 }],
      [{ sp: 'kagurabi', w: 16 }, { sp: 'hoshiyomi', w: 14 }, { sp: 'himeikazuchi', w: 14 }, { sp: 'nagiuta', w: 12 }],
      S_PHYS,
      S_FLEX_TOP,
    ],
  },

  // 17. フィールド展開（エレキ／グラス／ミスト／サイコ）（8 構築）
  {
    id: 'ld_terrain',
    group: 'フィールド展開（電・草・霧・超）',
    archetypes: ['エレキフィールド超火力', 'グラスフィールド回復サイクル', 'ミスト状態異常拒否積み', 'サイコフィールド先制封じ'],
    count: 8,
    ratingMin: 1740,
    ratingMax: 1850,
    cls: 'にわ の けんじゃ',
    bgm: 'leader_battle',
    sprites: ['ace_f', 'ace_m'],
    intros: [
      'にわ の ちから で フィールド を せいあつ する わ！',
      'エレキ・グラス・ミスト・サイコ、 にわ の おんけい を うけて みろ！',
    ],
    loses: [
      'にわ を こえて せめきられる とは…… たいしたものね！',
    ],
    slots: [
      [{ sp: 'naridaiko', w: 14 }, { sp: 'watahime', w: 14, filter: hasAbility('misty_surge') }, { sp: 'daikichi', w: 12 }, { sp: 'matsuryu', w: 10 }, { sp: 'nishikimori', w: 4 }],
      [{ sp: 'himeikazuchi', w: 14 }, { sp: 'toudaimori', w: 14 }, { sp: 'ibaragane', w: 11 }, { sp: 'tokowaka', w: 11 }, { sp: 'natsuboshi', w: 10 }, { sp: 'dengasa', w: 10 }],
      S_STEEL_ANCHOR,
      S_BULKY_WATER_GRASS,
      S_PHYS,
      S_SPEC,
    ],
  },

  // 18. 毒菱×祟り目＆さびつき崩壊サイクル（6 構築）
  {
    id: 'ld_poison_rust',
    group: '毒菱祟り目・さびつき崩壊',
    archetypes: ['毒菱×祟り目サイクル', 'さびつき防御崩壊×鋼毒', 'しもやけ毒サイクル'],
    count: 6,
    ratingMin: 1750,
    ratingMax: 1850,
    cls: 'かげ の せんじゅつか',
    bgm: 'leader_battle',
    sprites: ['scientist', 'ace_f'],
    intros: [
      'どく と さびつき で じわじわ よろい を くずして やろう！',
    ],
    loses: [
      'どく も さび も ものとも せず きりぬける とは……！',
    ],
    slots: [
      [{ sp: 'sabiwaka', w: 16 }, { sp: 'dengasa', w: 16 }, { sp: 'akitsuyu', w: 14 }, { sp: 'dokugasa_mihate', w: 10 }, { sp: 'bugakuhime', w: 10 }],
      [{ sp: 'tenkuuki', w: 16 }, { sp: 'kirizou', w: 14 }, { sp: 'kagurabi', w: 14 }, { sp: 'hoshiyomi', w: 12 }, { sp: 'kageryuu', w: 5 }],
      [{ sp: 'ryuugane', w: 16 }, { sp: 'fuyugane', w: 12 }, { sp: 'hibasami', w: 14 }, { sp: 'toudaimori', w: 10 }],
      S_BULKY_WATER_GRASS,
      S_PHYS,
      S_SPEED_CONTROL,
    ],
  },

  // 19. シルバー〜ゴールド帯・王道入門スタン＆サイクル
  {
    id: 'ld_mid',
    group: '中堅帯・王道入門スタン＆サイクル',
    archetypes: ['ゴールド帯・バランススタン', 'シルバー帯・対面ビート', '中堅帯・タイプ補完サイクル'],
    count: 8,
    ratingMin: 1560,
    ratingMax: 1730,
    cls: 'ゴールドランカー',
    bgm: 'leader_battle',
    sprites: ['ace_m', 'ace_f'],
    intros: [
      'タイプ ほかん を たいせつ に して くんだ パーティ だ！ よろしく！',
      'これから マスター を めざす わ！ ぜんりょく で いどむ わよ！',
    ],
    loses: [
      'すごく いい べんきょう に なった！ また たたかおう ぜ！',
      'つよい わね！ もっと パーティ を みがいて くる わ！',
    ],
    slots: [
      S_PHYS,
      S_SPEC,
      S_BULKY_WATER_GRASS,
      S_STEEL_ANCHOR,
      S_SPEED_CONTROL,
      S_FLEX_TOP,
    ],
  },

  // 20. 対環境トップ・アンチメタハンター（対高耐久・対妖龍・対設置＆壁）
  {
    id: 'ld_antimeta',
    group: '対上位アンチメタ（サイクル破壊・妖龍狩り・コートチェンジ）',
    archetypes: ['対高耐久サイクル粉砕メタ', '対BIG6逆張りハンター', '対妖龍・鋼毒メタ', '対設置＆壁コートチェンジ軸'],
    count: 26,
    ratingMin: 1840,
    ratingMax: 1940,
    cls: 'メタハンター',
    bgm: 'champion_battle',
    sprites: ['ace_m', 'ace_f'],
    intros: [
      'じょうい かんきょう の じょうしき、 ぜんぶ メタりきって あるぜ！',
      'サイクル も せっち も フェアリー も、 まとめて くずして みせるわ！',
    ],
    loses: [
      'メタ の うえ を いく プレイング か…… あっぱれだ！',
      'たいさく の さら に うら を かかれた わね……！',
    ],
    slots: [
      [
        { sp: 'akitsuyu', w: 16 },
        { sp: 'kohakuou', w: 14 },
        { sp: 'harukaze', w: 12, filter: hasMove('kazamuki_gaeshi') },
        { sp: 'hoshiryu', w: 10, filter: hasAnyMove(['kazamuki_gaeshi', 'niwa_kuzushi']) },
        { sp: 'daikichi', w: 8 },
        { sp: 'funtou', w: 8 },
      ],
      [
        { sp: 'oboromusha', w: 18 },
        { sp: 'fuyugane', w: 16 },
        { sp: 'akagane', w: 10 },
        { sp: 'hibanagiri', w: 10 },
        { sp: 'kagegatana', w: 12 },
      ],
      [
        { sp: 'ryuugane', w: 16 },
        { sp: 'hibasami', w: 16 },
        { sp: 'ginhime', w: 10 },
        { sp: 'shiroganezuru', w: 10 },
      ],
      [
        { sp: 'himeikazuchi', w: 16 },
        { sp: 'kagurabi', w: 16 },
        { sp: 'hoshiyomi', w: 14 },
      ],
      [
        { sp: 'shinkaiou', w: 14 },
        { sp: 'nagiuta', w: 14 },
        { sp: 'shimakujira', w: 12 },
        { sp: 'yadotsukasa', w: 10 },
        { sp: 'minasoko', w: 10 },
      ],
      [
        { sp: 'sunahayate', w: 18 },
        { sp: 'tsuchihime', w: 14 },
        { sp: 'arashiwashi', w: 12 },
        { sp: 'unryu', w: 10 },
        { sp: 'ryuuken', w: 10 },
      ],
    ],
  },

  // 21. 身代わり×アンコール・最上位ミラー対策スタン
  {
    id: 'ld_sub_encore',
    group: '身代わり×アンコール最上位ミラー対策',
    archetypes: ['身代わり×アンコール上位メタ', '挑発＆身代わりサイクル崩し', '半減実＆隠密マント上位スタン'],
    count: 18,
    ratingMin: 1830,
    ratingMax: 1940,
    cls: 'グランドマスター',
    bgm: 'champion_battle',
    sprites: ['ace_m', 'ace_f'],
    intros: [
      'みがわり と アンコール で、 うけ にも ミラー にも ゆうり を とる ぜ！',
      'ちょこざいな ほじょ わざ は、 ぜんぶ みがわり の きてん よ！',
    ],
    loses: [
      'みがわり の まえ でも ぶれない たちまわり…… みごとだ！',
    ],
    slots: [
      [
        { sp: 'kagurabi', w: 20, filter: hasAnyMove(['migawari_ningyou', 'akkanbee', 'mouichido', 'torikaekko']) },
        { sp: 'sunahayate', w: 18, filter: hasAnyMove(['migawari_ningyou', 'kazamuki_gaeshi', 'sutezerifu', 'ukiishi_wana']) },
        { sp: 'harukaze', w: 14, filter: hasAnyMove(['mouichido', 'kazamuki_gaeshi']) },
      ],
      [
        { sp: 'oboromusha', w: 16 },
        { sp: 'hibasami', w: 16 },
        { sp: 'himeikazuchi', w: 16 },
        { sp: 'hoshiyomi', w: 14 },
      ],
      S_BULKY_WATER_GRASS,
      S_STEEL_ANCHOR,
      S_PHYS,
      S_SPEC,
    ],
  },
];

/**
 * 1,000 構築環境（代表 68 ＋サンプル 20 ＋微妙な型違い派生 120 ＋設計図 792 ＝ 計 1,000）のアーキタイプ別生成数。
 * 既存構築の微修正（持ち物・特性・技のマイナーチェンジ）120 構築と 21 アーキタイプ設計図 792 構築で 912 構築を生成。
 */
export const LADDER_MIRROR_VARIANT_COUNT = 120;
export const LADDER_COUNTS: Readonly<Record<string, number>> = {
  ld_stan: 92,
  ld_cycle: 76,
  ld_antimeta: 54,
  ld_voltturn: 52,
  ld_ho: 48,
  ld_overload: 42,
  ld_rain: 44,
  ld_hazard: 42,
  ld_snow: 40,
  ld_sub_encore: 36,
  ld_stall: 34,
  ld_disrupt: 32,
  ld_sun: 30,
  ld_sand: 30,
  ld_tr: 26,
  ld_terrain: 28,
  ld_screens: 20,
  ld_eject: 18,
  ld_web: 16,
  ld_poison_rust: 16,
  ld_mid: 16,
};

/** 既存上位・未開拓・リベンジ構築の「微妙な型違い（同じ 6 体 or 5 体一致＋持ち物/技/特性変更）」元ネタ 30 構築 */
const MIRROR_SEED_IDS: readonly string[] = [
  'sleeper_dokugasa_kamakuran_sun',
  'sleeper_sabiwaka_dengasa_tenkuu',
  'sleeper_yamibi_gokousou_tamate',
  'sleeper_dengasa_kamakuran_ice',
  'sleeper_gokousou_yuagari_sun',
  'sleeper_tamate_tenkuu_fortress',
  'sleeper_hauchiwa_mizusashi_volt',
  'sleeper_mine_kine_bugaku_beat',
  'revenge_snow_anti_sun',
  'revenge_kuwamogu_sand_claws',
  'revenge_suiryuu_steam_dragon',
  'revenge_harukaze_hoshiryu_star',
  'revenge_jaodori_kagegatana_prio',
  'revenge_matsuryu_tamate_regen',
  'revenge_sabiwaka_kineusa_core',
  'revenge_terrain_misty_tokowaka',
  'mid_silver_cycle',
  'bulky_balance',
  'sample_big6',
  'stan_priority_beat',
  'ace_kohakuou_tinted',
  'tactic_trick_encore_lock',
  'stan_royal',
  'weather_snow_veil_offense',
  'stan_tsuwamono',
  'rain_tempest',
  'stan_balance_bulky',
  'anti_big6_mirror_trap',
  'anti_stall_toxic_breaker',
  'anti_fairy_dragon_steel',
];

function abilityTypeMult(ability: string, atk: TypeId): number {
  if (atk === 'ground' && ability === 'levitate') return 0;
  if (atk === 'fire' && ability === 'flash_fire') return 0;
  if (atk === 'water' && (ability === 'water_absorb' || ability === 'dry_skin' || ability === 'storm_drain' || ability === 'steam_veil')) return 0;
  if (atk === 'electric' && (ability === 'volt_absorb' || ability === 'lightning_rod')) return 0;
  if (atk === 'grass' && ability === 'sap_sipper') return 0;
  if (atk === 'ice' && ability === 'hatsunetsu') return 0;
  if (atk === 'poison' && ability === 'dokumi') return 0;
  if ((atk === 'fire' || atk === 'ice') && ability === 'thick_fat') return 0.5;
  return 1;
}

function setKey(m: RankedMember): string {
  return `${m.species}|${m.ability}|${m.item}|${m.ev}|${[...m.moves].sort().join(',')}`;
}

function isRationalTeam(team: readonly RankedMember[], bp?: Pick<LadderBlueprint, 'maxSameWeak' | 'minPhys' | 'minSpec' | 'skipSpeedCheck'>): boolean {
  const maxSameWeak = bp?.maxSameWeak ?? 3;
  // 1) 同タイプ弱点の偏りチェック（4 体以上同じタイプに弱い構成は弾く）
  for (const atk of TYPES) {
    let weak = 0;
    for (const m of team) {
      const sp = SPECIES[m.species];
      if (!sp) return false;
      const mult = effectiveness(atk, sp.types) * abilityTypeMult(m.ability, atk);
      if (mult >= 2) weak++;
    }
    if (weak > maxSameWeak) return false;
  }

  // 2) 物理・特殊の攻撃バランスチェック
  let phys = 0;
  let spec = 0;
  let speedCtrl = 0;
  for (const m of team) {
    const sp = SPECIES[m.species];
    if (!sp) return false;
    let pCnt = 0;
    let sCnt = 0;
    for (const mvId of m.moves) {
      const mv = MOVES[mvId];
      if (!mv || !mv.power) continue;
      if (mv.cat === 'phys') pCnt++;
      if (mv.cat === 'spec') sCnt++;
    }
    if (pCnt >= 2 || (pCnt >= 1 && sp.base[1] >= 100)) phys++;
    if (sCnt >= 2 || (sCnt >= 1 && sp.base[3] >= 100)) spec++;
    if (
      sp.base[5] >= 100
      || m.item === 'one_scarf'
      || isPriorityMove(m)
      || m.ability === 'swift_swim'
      || m.ability === 'sand_rush'
      || m.ability === 'slush_rush'
      || m.ability === 'chlorophyll'
      || hasAnyMove(['sakasama_heya', 'nebaneba_ami', 'soyokaze_march', 'shirube_ishi'])(m)
    ) {
      speedCtrl++;
    }
  }
  const minPhys = bp?.minPhys ?? 2;
  const minSpec = bp?.minSpec ?? 2;
  if (phys < minPhys || spec < minSpec) return false;
  if (!bp?.skipSpeedCheck && speedCtrl < 2) return false;
  return true;
}

/**
 * 既存 88 構築＋拡張セットライブラリから、912 構築の多様化ラダープールを決定論的に生成する（計 1,000 構築）。
 */
export function buildRankedLadderPool(baseTeams: readonly RankedOpponentTeam[]): RankedOpponentTeam[] {
  // 1) 既存 88 構築＋EXTRA_COMPETITIVE_SETS から全有効セットを種族別に収集（重複排除）
  const bySpecies = new Map<string, RankedMember[]>();
  const seenSetKey = new Set<string>();
  const register = (m: RankedMember) => {
    const k = setKey(m);
    if (seenSetKey.has(k)) return;
    seenSetKey.add(k);
    if (!bySpecies.has(m.species)) bySpecies.set(m.species, []);
    bySpecies.get(m.species)!.push(m);
  };
  for (const t of baseTeams) for (const m of t.team) register(m);
  for (const m of EXTRA_COMPETITIVE_SETS) register(m);

  // 既存構築の完全クローン・同一6種族の過剰重複を管理
  const usedExactSigs = new Set<string>();
  const rosterCounts = new Map<string, number>();
  for (const t of baseTeams) {
    usedExactSigs.add(t.team.map(setKey).sort().join('##'));
    const rSig = t.team.map((m) => m.species).sort().join('|');
    rosterCounts.set(rSig, (rosterCounts.get(rSig) ?? 0) + 1);
  }

  const rng = makeRng(20261217);
  const out: RankedOpponentTeam[] = [];
  let nameIdx = 0;

  const pickWeighted = <T extends { w: number }>(list: readonly T[]): T => {
    let total = 0;
    for (const x of list) total += x.w;
    let r = rng() * total;
    for (const x of list) {
      r -= x.w;
      if (r <= 0) return x;
    }
    return list[list.length - 1];
  };

  // 2) フェーズ1: 既存上位・未開拓・リベンジ 30 構築の「微妙な型違い」派生（計 120 構築）
  //    同じ 6 体（または 5 体一致＋1 枠差し替え）のまま、1〜4 体の持ち物・特性・努力値・技構成を微調整
  const baseById = new Map(baseTeams.map((t) => [t.id, t]));
  const mirrorTargets = MIRROR_SEED_IDS.map((id) => baseById.get(id)).filter((t): t is RankedOpponentTeam => Boolean(t));
  let mirrorMade = 0;
  for (let pass = 0; pass < 10 && mirrorMade < LADDER_MIRROR_VARIANT_COUNT; pass++) {
    for (const src of mirrorTargets) {
      if (mirrorMade >= LADDER_MIRROR_VARIANT_COUNT) break;
      let built = false;
      for (let att = 0; att < 180 && !built; att++) {
        const picked: RankedMember[] = [];
        const usedSp = new Set<string>();
        const usedItems = new Set<string>();
        // 30% の確率で 1 枠だけ上位メタの近縁枠へ差し替え、70% は完全同一 6 種族の微細型違いにする
        const swapSlot = rng() < 0.3 ? Math.floor(rng() * 6) : -1;
        let ok = true;
        let changedSets = 0;

        for (let idx = 0; idx < 6; idx++) {
          const orig = src.team[idx];
          let candSpecies = orig.species;
          if (idx === swapSlot) {
            const availPeers = S_FLEX_TOP.filter((c) => !usedSp.has(c.sp) && !src.team.some((x) => x.species === c.sp));
            if (availPeers.length) candSpecies = pickWeighted(availPeers).sp;
          }
          const pool = (bySpecies.get(candSpecies) ?? []).filter((s) => !usedItems.has(s.item));
          if (!pool.length) { ok = false; break; }
          // 元と違うセットを優先的に選ぶ（1〜4 体の型・持ち物マイナーチェンジを生み出す）
          const origKey = setKey(orig);
          const diffSets = pool.filter((s) => setKey(s) !== origKey);
          const chooseDiff = diffSets.length > 0 && (changedSets < 2 || rng() < 0.55);
          const choices = chooseDiff ? diffSets : pool;
          const set = choices[Math.floor(rng() * choices.length)];
          if (setKey(set) !== origKey) changedSets++;
          usedSp.add(set.species);
          usedItems.add(set.item);
          picked.push(set);
        }
        if (!ok || picked.length !== 6 || changedSets < 1) continue;
        if (!isRationalTeam(picked, { maxSameWeak: 3, minPhys: 1, minSpec: 1 })) continue;

        const exactSig = picked.map(setKey).sort().join('##');
        if (usedExactSigs.has(exactSig)) continue;
        const rSig = picked.map((m) => m.species).sort().join('|');
        const curRosterCount = rosterCounts.get(rSig) ?? 0;
        if (curRosterCount >= 6) continue;

        usedExactSigs.add(exactSig);
        rosterCounts.set(rSig, curRosterCount + 1);
        mirrorMade++;
        const num = String(mirrorMade).padStart(3, '0');
        const rating = Math.max(1820, Math.min(1940, src.rating + (rng() < 0.5 ? -10 : 10)));
        const trainerName = TRAINER_NAMES[nameIdx % TRAINER_NAMES.length];
        nameIdx++;
        out.push({
          id: `ld_mirror_${num}`,
          cls: rating >= 1900 ? 'グランドマスター' : 'マスターランカー',
          name: trainerName,
          archetype: `${src.archetype}（異型）`,
          concept: `「${src.archetype}」の型違い派生（${changedSets}体の型を変更）`,
          sprite: src.sprite,
          bgm: 'champion_battle',
          rating,
          intro: 'おなじ ならび に みえても、 なかみ の 型 は ぜんぜん ちがう ぜ！',
          lose: 'かた の ちがい まで しっかり みぬかれた な…… みごとだ！',
          team: picked as unknown as RankedOpponentTeam['team'],
        });
        built = true;
      }
    }
  }

  // 3) フェーズ2: 21 アーキタイプ設計図から計 792 構築を生成
  for (const bp of LADDER_BLUEPRINTS) {
    const targetCount = LADDER_COUNTS[bp.id] ?? bp.count;
    let made = 0;
    let attempts = 0;
    const maxAttempts = targetCount * 180;

    while (made < targetCount && attempts < maxAttempts) {
      attempts++;
      const picked: RankedMember[] = [];
      const usedSp = new Set<string>();
      const usedItems = new Set<string>();
      let ok = true;

      for (const slot of bp.slots) {
        const avail: { pick: CandidatePick; sets: RankedMember[]; w: number }[] = [];
        for (const c of slot) {
          if (usedSp.has(c.sp)) continue;
          const allSets = bySpecies.get(c.sp);
          if (!allSets?.length) continue;
          const sets = allSets.filter((s) => !usedItems.has(s.item) && (!c.filter || c.filter(s)));
          if (sets.length) avail.push({ pick: c, sets, w: c.w });
        }
        if (!avail.length) {
          ok = false;
          break;
        }
        const chosen = pickWeighted(avail);
        const set = chosen.sets[Math.floor(rng() * chosen.sets.length)];
        usedSp.add(set.species);
        usedItems.add(set.item);
        picked.push(set);
      }

      if (!ok || picked.length !== 6) continue;
      if (!isRationalTeam(picked, bp)) continue;

      const exactSig = picked.map(setKey).sort().join('##');
      if (usedExactSigs.has(exactSig)) continue;

      // 同じ 6 種族構成は最大 6 パターンまで許容（1,000 構築環境における微細な型違いバリエーション）
      const rSig = picked.map((m) => m.species).sort().join('|');
      const curRosterCount = rosterCounts.get(rSig) ?? 0;
      if (curRosterCount >= 6) continue;

      usedExactSigs.add(exactSig);
      rosterCounts.set(rSig, curRosterCount + 1);

      const tIdx = made;
      const num = String(tIdx + 1).padStart(2, '0');
      const span = Math.max(0, bp.ratingMax - bp.ratingMin);
      const rawRating = bp.ratingMin + Math.round((rng() * span) / 10) * 10;
      const cls = rawRating >= 1900 ? 'グランドマスター' : rawRating >= 1800 ? bp.cls : rawRating >= 1650 ? 'プラチナランカー' : 'ゴールドランカー';
      const trainerName = TRAINER_NAMES[nameIdx % TRAINER_NAMES.length];
      nameIdx++;

      out.push({
        id: `${bp.id}_${num}`,
        cls,
        name: trainerName,
        archetype: bp.archetypes[tIdx % bp.archetypes.length],
        concept: `${bp.group}の多様化ラダー構築（型バリエーション #${tIdx + 1}）`,
        sprite: bp.sprites[tIdx % bp.sprites.length],
        bgm: rawRating >= 1800 ? 'champion_battle' : bp.bgm,
        rating: rawRating,
        intro: bp.intros[tIdx % bp.intros.length],
        lose: bp.loses[tIdx % bp.loses.length],
        team: picked as unknown as RankedOpponentTeam['team'],
      });
      made++;
    }
  }

  return out;
}
