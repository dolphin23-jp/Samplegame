/**
 * ゲームデータの型。種族・技・特性・道具はこの形で src/data/*.ts に書く。
 * 効果の「仕組み」は現行世代を継承し、名前と説明文はオリジナル（設計書 §2）。
 */
import type { TypeId } from './types';
import type { TimeOfDay, Tide } from '../game/clock';
import type { WeatherKind } from '../game/weather';

export type StatKey = 'atk' | 'def' | 'spa' | 'spd' | 'spe';
export type StatKeyHp = 'hp' | StatKey;
/** 能力ランク（攻撃〜素早さ＋命中・回避） */
export type BoostKey = StatKey | 'acc' | 'eva';
export type Stats = Record<StatKeyHp, number>;
export type MajorStatus = 'brn' | 'par' | 'psn' | 'tox' | 'slp' | 'frz';
/** 戦闘の 天気。fog（霧）は 本編（ミハテ）の 天気（命中 0.9 倍など。battle/engine/mihateAct3.ts）。体験版には 出てこない */
export type Weather = 'sun' | 'rain' | 'sand' | 'snow' | 'fog';
/** フィールド（地面に はたらく 5 ターンの 効果。浮いている モンスターには きかない） */
export type Terrain = 'electric' | 'grassy' | 'psychic' | 'misty';
export type MoveCategory = 'phys' | 'spec' | 'status';

/** 技の性質（特性や持ち物の判定に使う） */
export type MoveFlag =
  | 'contact' // 直接攻撃
  | 'sound' // 音
  | 'punch' // パンチ
  | 'bite' // かみつく
  | 'pulse' // 波動
  | 'slice' // 切る
  | 'wind' // 風
  | 'powder' // 粉
  | 'bullet' // 弾
  | 'thaw' // 使うと自分のこおりが治る
  | 'quake'; // 地面をゆらす（くさの フィールドでは 半分）

/**
 * 1 つの技だけが持つ特別な効果。エンジン（src/battle/engine）が id ごとに処理する。
 * ここにない効果は、下の汎用の項目（status・boosts・drain など）の組み合わせで表す。
 */
export type SpecialEffect =
  | 'protect' // まもる（連続で使うと失敗しやすい）
  | 'endure' // こらえる（HP1 で耐える）
  | 'leech_seed' // やどりぎ（毎ターン 1/8 を吸う。くさタイプには無効）
  | 'rest' // ねむって全回復（2 ターン眠る）
  | 'roar' // 相手を交代させる（野生戦なら戦闘が終わる）
  | 'pivot' // 攻撃のあと交代する
  | 'fixed_level' // 自分のレベルと同じダメージ
  | 'half_hp' // 相手の残り HP の半分のダメージ
  | 'stealth_rock' // 相手の場に岩をまく（交代で出るたびにいわ相性のダメージ）
  | 'spikes' // 相手の場にとげ（3 回まで重ねる。ひこう・浮いている相手には無効）
  | 'toxic_spikes' // 相手の場に毒びし（2 回で猛毒）
  | 'rapid_spin' // 自分の場の設置物を払い、素早さ +1
  | 'reflect' // 5 ターン 物理ダメージ半減
  | 'light_screen' // 5 ターン 特殊ダメージ半減
  | 'tailwind' // 4 ターン 味方の素早さ 2 倍
  | 'trick_room' // 5 ターン 遅い順に動く（もう一度使うと解除）
  | 'haze' // 全員の能力ランクを元に戻す
  | 'focus_energy' // 急所ランク +2
  | 'belly_drum' // HP 半分と引きかえに攻撃最大
  | 'facade' // 状態異常のとき威力 2 倍（やけどの半減もなし）
  | 'hex' // 相手が状態異常なら威力 2 倍
  | 'knock_off' // 相手の持ち物を落とす（持っていれば威力 1.5 倍）
  | 'sucker_punch' // 相手が攻撃技を選んだときだけ成功（優先度は prio で指定）
  | 'fake_out' // 出てすぐのターンだけ成功し、必ずひるませる
  | 'gyro_ball' // 相手が速いほど強い（25×相手の素早さ÷自分の素早さ、最大 150）
  | 'reversal' // 自分の HP が少ないほど強い
  | 'eruption' // 自分の HP が多いほど強い（150×残りHP÷最大HP）
  | 'venoshock' // 相手がどく状態なら威力 2 倍
  | 'brine' // 相手の HP が半分以下なら威力 2 倍
  | 'weather_ball' // 天気でタイプと威力が変わる
  | 'solar_beam' // 1 ターンためて撃つ（晴れならすぐ）
  | 'charge_turn' // 1 ターン目は空や地中に隠れ、2 ターン目に攻撃（隠れている間はほぼ当たらない）
  | 'recharge' // 撃ったあと 1 ターン動けない
  | 'explosion' // 自分は ひんしになる
  | 'pain_split' // 自分と相手の HP を足して半分ずつにする
  | 'heal_bell' // 味方全員の状態異常を治す
  | 'taunt' // 3 ターン 変化技を出せなくする
  | 'yawn' // 次のターンの終わりに眠らせる
  | 'counter' // 受けた物理ダメージを 2 倍で返す
  | 'mirror_coat' // 受けた特殊ダメージを 2 倍で返す
  | 'weather_heal' // 回復量が天気で変わる（晴れ 2/3、雨・砂・雪 1/4、通常 1/2）
  | 'roost' // HP を半分回復し、そのターンはひこうタイプを失う
  | 'freeze_dry' // みずタイプにも効果ばつぐん
  | 'acrobatics' // 持ち物がないと威力 2 倍
  | 'payback' // 相手より後に動くと威力 2 倍
  | 'stored_power' // 自分の能力ランクの上昇 1 段ごとに威力 +20
  | 'foul_play' // 相手の攻撃で計算する
  | 'body_press' // 自分の防御で計算する
  | 'psyshock' // 特殊技だが相手の防御で計算する
  | 'struggle' // わるあがき（技を出せないときに使う。反動 1/4）
  | 'sleep_talk' // ねむっているときだけ、覚えている別の技をランダムに出す
  | 'dream_eater' // ねむっている相手にだけ当たり、半分回復
  | 'thief' // 自分が何も持っていなければ相手の持ち物を奪う
  | 'trick' // 持ち物を入れかえる
  | 'defog' // 両方の場の設置物と壁を払い、相手の回避 -1
  | 'super_fang' // half_hp と同じ（別名）
  | 'terrain_pulse' // フィールドに あわせて タイプが かわり 威力 2 倍（地面に いるときだけ）
  | 'ally_cheer' // ダブル: そのターン 味方の 技の 威力 1.5 倍（味方が もう 動いていたら 失敗）
  | 'draw_fire' // ダブル: そのターン 相手の 1 体を ねらう 技を 自分に ひきつける（シングルでは 失敗）
  | 'spread_guard' // ダブル: そのターン 味方の 場を まとめて ねらう 技から まもる（連続で 使うと 失敗しやすい）
  // ここから 本編（ミハテ）の 技（data/movesMihate.ts。処理は battle/engine/mihate.ts）
  | 'form_type' // 使う者の 姿の タイプ（いまの 1 つめの タイプ）の 技になる
  | 'screen_break' // 相手の 場の かべ（ぶつり・とくしゅ）を こわしてから 攻撃する
  | 'moss_heal' // HP を 1/2 回復（あめ 2/3、はれ 1/4）
  | 'float' // 3 ターン 浮く（じめんの 技・しかけを うけない）
  | 'clear_grassy' // わかばのにわを 消す（消せる ときは cond・condPower で 威力が あがる）
  // 第 1 幕と なかほど（data/movesMihateAct1.ts）
  | 'random_power' // 威力が でたらめ（40/70/100/130/160。出やすさ 20/30/25/15/10%）
  | 'ignore_evasion' // 相手の 回避の 上がりを 無視する
  | 'lock_on' // 相手の 持ち物を 知り、次の ターン 自分の 技が 必ず 当たる
  | 'crack' // 相手の 場に ひびわれ（出てきた 相手に じめんの 相性で 最大 HP の 1/8。浮いている者・ひこうは うけない）
  | 'survey' // 5 ターン 味方の 場の 技の 命中 1.3 倍
  | 'guidepost' // 5 ターン 交代で 出てきた 味方の すばやさ +1
  | 'tidepool' // 5 ターン 味方 全員の HP を 毎ターン 1/16 回復
  // ここから 第 2 幕（砂の海・雪の森・地底の洞窟都市）の 技（data/movesMihateAct2.ts。処理は battle/engine/mihateAct2.ts）
  | 'bloom_type' // 朝・昼は くさ、夕方・夜は フェアリーの 技になる（よいまちのはな）
  | 'end_snow' // 当てたあと ゆきが やむ（ゆきおろし）
  // ここから 第 3 幕と クリア後の 技（data/movesMihateAct3.ts。処理は battle/engine/mihateAct3.ts）
  | 'cleanse' // 自分の どく・やけど・まひを 治す（boosts と いっしょに。たきうたれ）
  | 'erase_map' // 当てたあと 両方の 場の しかけと かべを 消す（ちずけし）
  | 'carve' // 相手の 場の かべと おいかぜを 壊してから 攻撃する（ちずきざみ）
  | 'shimenawa' // 5 ターン 味方は ひるまず こんらんしない（まもりのしめなわ）
  | 'mind_map' // 5 ターン 味方の 場の 急所ランク +1（こころのちず）
  // フロンティア向け 戦術技
  | 'substitute' // HP 1/4 を けずって みがわりを つくる
  | 'encore' // 3 ターン 相手を さいごの 技に 固定する
  | 'parting_shot' // 相手の 攻撃・特攻を 下げて 交代する
  | 'clear_smog' // 当てた 相手の 能力変化を もとに もどす
  | 'sticky_web' // 相手の 場に ネット（出てきた 地面の 相手の すばやさ -1）
  // 第 3 地方（トコハル）の 技（data/movesTokoharu.ts。処理は battle/engine/tokoharu.ts）
  | 'dual_edge' // 自分の こうげき・とくこうの 高い方で、相手の ぼうぎょ・とくぼうの 低い方を 突く
  | 'low_hp_power' // 自分の 最大 HP が 相手より 低いほど 威力アップ（50〜120）
  | 'parry_prio' // そのターン 相手の 先制技を 防ぎ、自分の すばやさ +1
  | 'court_swap' // 両方の 場の 設置技・壁・おいかぜを 入れかえる
  | 'stat_swap_hit' // 攻撃しつつ お互いの 能力変化を 入れかえる
  | 'break_terrain' // フィールドが あると 威力 1.5 倍＆フィールドを 消す
  | 'mire_trap' // 相手の 場に ぬかるみ（交代技 0.5 倍＆出た 接地相手の すばやさ -1）
  | 'delay_foe' // 当てた 相手の 次の 行動順を 遅らせる
  | 'ignore_item' // 相手の 持ち物を 無視し、持ち物持ちには 1.3 倍
  | 'venom_chill' // どく状態の 相手に 威力 1.5 倍
  | 'strip_boosts' // 当てた 相手の プラスの 能力変化を 1 段階ずつ 削る
  | 'steam_hit' // みずタイプにも 等倍で 通る ほのお技
  | 'ignore_def_boost' // 相手の ぼうぎょランクの 上昇を 無視する
  | 'corrode_steel' // はがねタイプにも 等倍で 通る どく技
  | 'shadow_pin' // 後攻なら 威力 1.3 倍＆相手は 次ターン 先制技を 出せない
  | 'shell_pivot' // 攻撃後に 交代し、交代先に 1 ターン ダメージ 0.75 倍の 殻を 渡す
  | 'rain_guard_heal' // HP 1/2 回復（あめの ときは 2/3 回復＋ぼうぎょ +1）
  // ダブルバトル深化 技（data/movesDoubles.ts）
  | 'ally_switch' // ダブル: 味方と立ち位置を入れ替える
  | 'fast_guard' // ダブル: そのターン味方全員への先制技（優先度 > 0）を防ぐ
  | 'coaching' // ダブル: 味方の こうげき・ぼうぎょ +1
  | 'life_dew' // ダブル: 自分と味方の HP を 1/4 回復
  | 'pollen_puff' // ダブル: 味方に当てると HP 1/2 回復、相手には 虫特殊 90
  | 'after_you' // ダブル: まだ動いていない味方を直後に動かす
  | 'psych_up_ally' // ダブル: 味方のプラスの能力ランクを自分にコピー
  | 'focus_fire' // ダブル: 同ターンに味方が攻撃した相手を狙うと 1.3 倍
  // 新環境 30 傑の技（data/movesNewEra.ts。処理は battle/engine/newEra.ts）
  | 'venom_tide' // 相手がどく・もうどく状態なら威力 1.5 倍
  | 'electric_ice' // でんきフィールドなら威力 1.3 倍＋必中
  | 'psychic_pulse' // サイコフィールドなら威力 1.3 倍
  | 'gravity' // 5 ターン重力状態（ひこう・うかぶからだ接地＋命中 5/3 倍）
  | 'grassy_glide' // くさフィールドなら優先度 +1
  | 'adaptive_cat' // 自分の攻撃・特攻の高い方で物理・特殊を自動切替
  | 'ohko'; // 使わない（一撃必殺は採用しない）

/**
 * 技の 対象（ダブルバトルで 意味が ある。シングルでは 'self'・場の技 以外は みな 相手 1 体）。
 * foe: となりの 相手 1 体 / any: 自分以外の だれか 1 体（味方も えらべる） / ally: 味方 1 体 / self: 自分
 * allySide: 味方の 場 / foeSide: 相手の 場 / foes: 相手 全員（まとめて） / all: 自分以外 全員（味方も まきこむ）
 * field: 場 全体（天気・フィールドなど） / randomFoe: 相手の だれか 1 体（でたらめ）
 */
export type MoveTarget = 'foe' | 'any' | 'ally' | 'self' | 'allySide' | 'foeSide' | 'foes' | 'all' | 'field' | 'randomFoe';

export interface MoveData {
  id: string;
  /** オリジナルの名前（全角 8 文字以内） */
  name: string;
  type: TypeId;
  cat: MoveCategory;
  /** 威力（変化技・特殊計算は 0） */
  power: number;
  /** 命中（1〜100）。0 は必中 */
  acc: number;
  pp: number;
  /** 優先度（-7〜+5、省略は 0） */
  prio?: number;
  /** 対象（くわしくは MoveTarget）。省略時は targetOf()（src/data/moves.ts）が 効果から きめる */
  target?: MoveTarget;
  /** ダブルバトル向けの技（覚える技の 自動生成と、野生・トレーナーの 技えらびには 入れない） */
  doubles?: boolean;
  flags?: MoveFlag[];
  /** 急所ランクの上乗せ（急所に当たりやすい技は 1） */
  crit?: number;
  /** 連続攻撃の回数（例: [2, 5]、[2, 2]） */
  hits?: [number, number];
  /** 与えたダメージのうち回復する割合（0.5 など） */
  drain?: number;
  /** 与えたダメージのうち反動で受ける割合（0.33 など） */
  recoil?: number;
  /** 自分の最大 HP に対する回復量（0.5 など） */
  heal?: number;
  /** 状態異常にする（変化技なら必ず、攻撃技なら statusChance % で） */
  status?: MajorStatus;
  statusChance?: number;
  /** こんらんさせる確率（%。変化技は 100） */
  confuse?: number;
  /** ひるませる確率（%） */
  flinch?: number;
  /** 能力ランクの変化。boostSelf が true なら自分、false なら相手。boostChance は % （省略で 100） */
  boosts?: Partial<Record<BoostKey, number>>;
  boostSelf?: boolean;
  boostChance?: number;
  /** 天気を変える（5 ターン） */
  weather?: Weather;
  /** フィールドを変える（5 ターン） */
  terrain?: Terrain;
  /** 天気ごとの命中（0 は必中）。例: あめで必中・はれで 50 */
  weatherAcc?: Partial<Record<Weather, number>>;
  special?: SpecialEffect;
  /** わざマシンの番号（ある技だけ） */
  tm?: number;
  /**
   * 本編の 技の 条件（docs/v2/MONSTERS.md §8.4）。すべて みたすと 下の cond〜 が はたらく
   * condPower: 威力の 倍率 / condPrio: 優先度に たす / condHits: 当たる 回数 / condBoosts: boosts の かわり
   */
  cond?: MoveCond;
  condPower?: number;
  condPrio?: number;
  condHits?: [number, number];
  condBoosts?: Partial<Record<BoostKey, number>>;
  /** 条件を みたすと 追加効果の 確率（boostChance・statusChance の かわり。うきしまのかげ: 霧で 60%） */
  condChance?: number;
  /** もう 1 つの タイプの 相性も かける（ゆうれいぶね: ゴースト＋みず） */
  dualType?: TypeId;
  /** 専用技（覚える技の 自動生成に 入れない。learnsets.ts の EXTRA_V2 で 覚えさせる） */
  exclusive?: boolean;
  /**
   * 覚える技の 自動生成に 入れない（専用技では ない が、あとから 足した 技で 本編の ほかの 種族の 覚える技が
   * ずれないように。learnsets.ts の EXTRA_V2 で 覚えさせる。movesMihateAct1.ts）
   */
  extraOnly?: boolean;
  /** 説明文（オリジナル。全角 40 文字程度） */
  desc: string;
}

/** 本編の 技の 条件（省略した ものは いつでも） */
export interface MoveCond {
  /** 戦闘の 天気（fog は 本編の 霧） */
  weather?: Weather[];
  /** 時間帯（フィールドの いまの 時間帯。BattleOpts.time か game/weather.ts の worldEnv） */
  time?: TimeOfDay[];
  terrain?: Terrain;
  /** 自分の 場に おいかぜ（そよかぜマーチ）が ふいている */
  sideBreeze?: boolean;
  /** 相手が この タイプを もつ（たかねおとし: ひこう） */
  targetType?: TypeId;
  /** 相手が この ターンに 交代で 場に 出てきた（かんもんらいめい。戦闘の はじめの 1 体目は ふくまない） */
  foeSwitchedIn?: boolean;
}

export interface AbilityData {
  id: string;
  name: string;
  desc: string;
}

export type ItemPocket = 'medicine' | 'balls' | 'battle' | 'held' | 'evolution' | 'key' | 'tm' | 'berries';

export interface ItemData {
  id: string;
  name: string;
  pocket: ItemPocket;
  /** 店での値段（売値は半分）。0 は売っていない */
  price: number;
  desc: string;
  /** 効果のパラメータ（道具の種類ごとにエンジンや UI が読む） */
  heal?: number; // HP を回復する量（9999 は全回復）
  healPct?: number; // 最大 HP に対する割合で回復
  cure?: MajorStatus[] | 'all' | 'conf';
  revive?: number; // ひんしから回復する割合（0.5 / 1）
  pp?: number; // PP を回復する量（99 は全回復）
  ppAll?: boolean; // 全部の技の PP
  ball?: number; // 捕獲の倍率（特別な条件は ballKind）
  ballKind?: 'quick' | 'dusk' | 'net' | 'repeat' | 'timer' | 'heal' | 'level' | 'master' | 'luxury' | 'dive';
  battleBoost?: Partial<Record<BoostKey, number>>; // 戦闘中に使う道具
  ev?: Partial<Record<StatKeyHp, number>>; // 努力値を増やす（マイナスは減らす）
  mint?: string; // 性格補正を変える（性格 id）
  abilityChange?: 'swap' | 'hidden' | 'choose'; // 特性を変える（swap: ふつうの 2 つを入れかえ / hidden: かくれた特性へ / choose: 自由にえらぶ）
  /** 個体値を 0⇔31 で 切りかえる 能力（A0・S0 調整用） */
  ivZero?: StatKey;
  /** 一気に 上げる レベル数（または 50 まで 上げる ときは 50 などの 目標用） */
  levelJump?: number;
  repel?: number; // むしよけの歩数
  evolve?: true; // 進化の石など
  rareCandy?: true;
  tmMove?: string; // わざマシンで覚える技の id
  /** 持ち物としての効果 id（エンジンが処理） */
  held?: string;
  /** 持ち物の効果の対象タイプ（タイプ強化の道具） */
  heldType?: TypeId;
}

export type Growth = 'fast' | 'medium_fast' | 'medium_slow' | 'slow' | 'erratic' | 'fluctuating';

/**
 * 進化の しかた。time・weather を 書くと その 時間帯・天気（フィールドの いまの ようす）の ときだけ 進化する
 * （レベル・道具・なつき・技と くみあわせる。docs/v2/FEATURES.md §2・§3。判定は game/monster.ts の evolutionTarget）
 */
export type EvoMethod = (
  | { to: string; level: number }
  | { to: string; item: string }
  | { to: string; friendship: number } // なつき度（0〜255）がこの値以上でレベルアップ
  | { to: string; levelMove: string } // この技を覚えた状態でレベルアップ
  | { to: string; levelUp: true } // どの レベルでも レベルアップ したとき（time・weather・area と くみあわせる）
  | { to: string; trade: true } // 使わない（交換進化はレベルや道具に置き換える）
) & EvoCond;

/** 進化の 条件（省略は いつでも） */
export interface EvoCond {
  time?: TimeOfDay[];
  weather?: WeatherKind[];
  /**
   * エリアの id（MapDef.area。例: 雪の森 snowforest）か マップの id。その エリア・マップで レベルアップ したとき
   * （大草原の 風の道のような エリアの なかの 場所は マップの id で 書く。game/weather.ts の envMatches）
   */
  area?: string[];
  /** この 持ち物を 持たせて レベルアップ（進化すると 持ち物は なくなる。levelUp: true と くみあわせて どの レベルでも） */
  heldItem?: string;
  /**
   * この 地方の 冒険の なかだけ（体験版の 種族から 本編の 種族への 分岐。体験版では はたらかず、体験版の 進化は かわらない）。
   * いまの 地方は game/weather.ts の worldEnv().campaign（フィールドが セーブから 書く）
   */
  campaign?: 'mihate';
}

/** 生息地。出現表と図鑑の分布表示に使う */
export type Habitat =
  | 'village' | 'field' | 'forest' | 'cave' | 'mountain' | 'river' | 'city' | 'beach' | 'sea' | 'deepsea'
  | 'volcano' | 'snow' | 'ruins' | 'sky' | 'special';

export interface SpeciesForm {
  /** 姿の名前（「〜のすがた」） */
  name: string;
  types?: [TypeId] | [TypeId, TypeId];
  base?: [number, number, number, number, number, number];
  ability?: string;
  /**
   * ここから 本編（ミハテ）の 姿変化（game/forms.ts）。key は 姿の id（Monster.formKey に 入る）。
   * trigger: fieldWeather はフィールドの 天気・tide は 潮・time は 時間帯で きまる（出会った とき・戦闘の はじめに きめなおす）
   */
  key?: string;
  trigger?: 'fieldWeather' | 'tide' | 'time';
  weather?: WeatherKind[];
  tide?: Tide;
  time?: TimeOfDay[];
  /** 姿の 画像の id（省略で 種族の id の 画像） */
  sprite?: string;
  /** 姿の 絵の ちがい（英語。種族の art に たして 絵を 作る） */
  art?: string;
}

export interface SpeciesData {
  /** 英小文字の id（画像ファイル名にも使う） */
  id: string;
  /** 図鑑番号（体験版は 1〜150、本編の 新種は 151〜。地方の姿は 元の 種族と おなじ） */
  num: number;
  /** 地方の姿なら 元の 種族の id（id は <元の id>_mihate。docs/v2/MONSTERS.md §8.2） */
  regionalOf?: string;
  /** 地方の姿の 名前（「ミハテのすがた」） */
  formName?: string;
  /** オリジナルの名前（カタカナ 6 文字以内） */
  name: string;
  types: [TypeId] | [TypeId, TypeId];
  /** 種族値 [HP, 攻撃, 防御, 特攻, 特防, 素早さ] */
  base: [number, number, number, number, number, number];
  /** 通常の特性（1〜2 個） */
  abilities: string[];
  /** 隠れ特性（シンボル個体は必ずこれ） */
  hidden?: string;
  /** 捕まえやすさ（3〜255） */
  catchRate: number;
  /** 倒したときの基礎経験値 */
  expYield: number;
  growth: Growth;
  /** 倒したときにもらえる努力値 */
  evYield: Partial<Record<StatKeyHp, number>>;
  evo?: EvoMethod[];
  /** 進化前（図鑑の並びや卵の計算用） */
  prevo?: string;
  /** レベルで覚える技 [レベル, 技 id]。空なら自動生成（src/data/learnsets.ts） */
  learnset?: [number, string][];
  /** 自動生成の手がかり: 戦い方と、タイプ以外に覚えやすいタイプ */
  style?: 'physical' | 'special' | 'mixed' | 'defensive' | 'support';
  coverage?: TypeId[];
  /** オス・メスの比率は扱わない（性別なし） */
  habitat: Habitat[];
  /** 出現しやすさ（common / uncommon / rare / special） */
  rarity: 'common' | 'uncommon' | 'rare' | 'special';
  dex: {
    /** 分類（「〜モンスター」） */
    category: string;
    height: number; // m
    weight: number; // kg
    text: string; // 図鑑の説明（全角 60 文字程度）
  };
  /** 画像を描くときの指示（英語。既存作品の名前は書かない） */
  art: string;
  /** 一時的な姿変化（メガ進化相当）を後から足すための枠 */
  forms?: SpeciesForm[];
  /** 鳴き声の調整（省略で id から自動） */
  cry?: Record<string, number | number[]>;
  /**
   * のりくらで 背に 乗れる（陸を 走る 大きな 四つ足・とべない 大きな 鳥 など。docs/v2/FEATURES.md §4）。
   * 手持ちの 先頭が これを もたないときは かしだしの モンスター（game/ride.ts の LOANER_MOUNT）に 乗る
   */
  ride?: boolean;
  /**
   * タマゴグループ（docs/v2/FEATURES.md §7）。2 匹が 1 つでも 同じなら タマゴが できる。'none' は できない（伝説・幻）。
   * 省略は タイプから きめる（game/daycare.ts の eggGroupsOf）
   */
  eggGroups?: string[];
  /** タマゴ技（親の どちらかが 覚えていれば 子が 生まれつき 覚える。省略は なし） */
  eggMoves?: string[];
}
