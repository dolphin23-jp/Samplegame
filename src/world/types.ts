/**
 * 世界（マップ・人・トレーナー・イベント）のデータの形。
 * マップは文字の行で地形を書き、建物・人・道具・出入口などは objects に並べる。
 * イベントは async 関数（ScriptCtx の命令を await しながら順に実行する）。
 */
import type { Facing } from '../save/save';
import type { Game } from '../engine/scene';
import type { FieldScene } from '../overworld/field';
import type { TimeOfDay } from '../game/clock';
import type { EnvCond, WeatherKind } from '../game/weather';
import type { QuestStatus } from '../game/quests';

/** マップの見た目の系統（地面のテクスチャ、木や草むらの絵、戦闘背景、雰囲気） */
export type Theme =
  | 'village' | 'field' | 'forest' | 'mountain' | 'cave' | 'city' | 'beach' | 'sea' | 'volcano' | 'snow' | 'canyon'
  | 'ruins' | 'sky' | 'shrine' | 'indoor' | 'desert' | 'highland' | 'fog_sea';

/** 出現表の 1 行。time・weather を 書くと その 時間帯・天気の ときだけ 出る（ほかの 行だけで 抽選。のこらなければ 出ない） */
export interface EncSlot {
  species: string;
  min: number;
  max: number;
  weight: number;
  time?: TimeOfDay[];
  weather?: WeatherKind[];
}

export interface Encounters {
  /** 草むら（"）を歩いたとき */
  grass?: EncSlot[];
  /** 水の上（うしおボード）を進んだとき */
  water?: EncSlot[];
  /** 洞窟の床（c）を歩いたとき */
  cave?: EncSlot[];
}

/**
 * 出現の 範囲（広い マップで 場所ごとに 出現表を かえる。x・y・w・h は マス）。
 * 範囲の 中では マップの encounters・rate の かわりに これを 使う（重なったら 後に 書いた もの。world/encounters.ts）
 */
export interface EncounterZone {
  x: number;
  y: number;
  w: number;
  h: number;
  encounters: Encounters;
  /** 1 歩ごとの出会う確率（省略時は マップの rate。それも 無ければ 草むら 1/10、洞窟 1/14、水 1/12） */
  rate?: number;
  /** この フラグが 立っていたら 使わない／立っていなければ 使わない（霧の 間だけの 範囲 など） */
  hideIf?: string;
  showIf?: string;
}

/** 出入口（踏むと別のマップへ）。建物の扉・洞窟の入口・階段・屋内の出口マット */
export interface Warp {
  x: number;
  y: number;
  to: string;
  tx: number;
  ty: number;
  /** 着いたときの向き（省略時は移動していた向き） */
  facing?: Facing;
  /** 行き先のマップの entries の名前（指定すると tx・ty・facing より優先。章をまたぐつなぎ目に使う） */
  entry?: string;
  /** この 時間帯・天気の ときだけ ひらく（しまっている ときは 通れず、ぶつかると closedText） */
  when?: EnvCond;
  /** しまっている ときの ことば（省略時「しまっている。」） */
  closedText?: string;
}

/** マップの端からとなりのマップへ歩いて移る。offset は となりのマップでの座標のずれ */
export interface Edge { to: string; offset?: number }

export type Script = (s: ScriptCtx) => Promise<void>;

interface ObjBase {
  x: number;
  y: number;
  /** このフラグが立っていたら出てこない */
  hideIf?: string;
  /** このフラグが立っていなければ出てこない */
  showIf?: string;
  /** この 時間帯・天気の ときだけ 出てくる（かわったら マップを 読みなおさずに 出し入れ。overworld/fieldTime.ts） */
  when?: EnvCond;
}

/** 夜の 灯り（r は 光の 半径（ドット）、color は 色 '#ffc070' など）。置き物・建物に 書くと 表の 灯りより 先 */
export interface LightDef { r: number; color: string }

/** 人（話しかけるとイベント。text だけなら一言しゃべる） */
export interface NpcObj extends ObjBase {
  kind: 'npc';
  /** イベントで動かすときの名前 */
  id?: string;
  /** 歩く絵（assets.ts の NPC_SPRITES） */
  sprite: string;
  facing?: Facing;
  /** still: 動かない / look: ときどき向きを変える / wander: まわりを少し歩く */
  move?: 'still' | 'look' | 'wander';
  /** うろうろ する 広さ（home から この マスまで。省略 2） */
  roam?: number;
  text?: string;
  script?: Script;
  /**
   * 群れの 1 匹（sprite は 'mon:<種族>'）。ぶつかる・話しかけると この 種族と 野生の 勝負（たおす・にげると 群れから はなれる）。
   * level は [最小, 最大]
   */
  herd?: {
    species: string;
    level: [number, number];
    /** 群れの 先がしら: のりくらで 乗って ぶつかると 勝負せずに 群れと 走って (x, y) へ 運ばれる（ふだん 行けない 草の 奥） */
    lead?: { x: number; y: number; facing?: Facing; text?: string };
  };
  /** うしろから 歩くと 1 マス 前へ 押せる（試練の むれおい。MapDef.pens に 入ると フラグ） */
  push?: boolean;
}

/** トレーナー（目が合うと勝負。勝ったらフラグ trainer_<id> が立つ） */
export interface TrainerObj extends ObjBase {
  kind: 'trainer';
  /** trainers の id（2 人組の ダブルは 2 つの 人が おなじ id。どちらに 見つかっても しょうぶ） */
  trainer: string;
  /** イベントで動かすときの名前（省略時 trainer_<trainer>。2 人組の 2 人目に つける） */
  id?: string;
  sprite: string;
  facing: Facing;
  /** 見える距離（マス）。0 なら話しかけたときだけ */
  sight: number;
  /** 勝負のあとに話しかけたときの言葉（省略時は trainers の after） */
  after?: string;
}

/** 落ちている道具（拾うとフラグが立つ）。hidden なら見えず、調べると見つかる */
export interface ItemObj extends ObjBase {
  kind: 'item';
  item: string;
  count?: number;
  flag: string;
  hidden?: boolean;
}

export interface SignObj extends ObjBase {
  kind: 'sign';
  text: string;
  /** めじるし（調べると そくずちょうに 書きこむ。踏破率。docs/v2/WORLD.md §8） */
  landmark?: string;
  /** 'post': 立て札 / 'board': 掲示板 / 'none': 絵なし（壁の貼り紙など） */
  style?: 'post' | 'board' | 'none';
  /** 依頼板の id（調べると 依頼の 一覧。QuestDef.giver.board。game/quests.ts） */
  questBoard?: string;
}

/** 建物（BUILDINGS の大きさで通れない。door の位置は通れる出入口） */
export interface BuildingObj extends ObjBase {
  kind: 'building';
  /** assets.ts の BUILDINGS */
  sprite: string;
  /** 扉に入ったときの行き先。省略時は入れない（「カギが かかっている」） */
  to?: string;
  tx?: number;
  ty?: number;
  /** 入れないときの言葉 */
  locked?: string;
  /** 夜の 灯り（省略時は 窓の 表 overworld/fieldLight.ts。r: 0 で 消す） */
  light?: LightDef;
}

/** 置き物（たる・ベッド・本棚など）。solid なら通れない。text/script で調べられる */
export interface DecorObj extends ObjBase {
  kind: 'decor';
  /** assets.ts の DECOR */
  sprite: string;
  solid?: boolean;
  /** 大きな置き物の 足もとの広さ（マス。x,y が左上）。絵は この広さの まんなか・下ぞろえで描く。solid なら全部 通れない */
  w?: number;
  h?: number;
  text?: string;
  script?: Script;
  /** めじるし（調べると そくずちょうに 書きこむ。script の ときは s.landmark で 書く） */
  landmark?: string;
  /** 夜の 灯り（省略時は 絵の 名前の 表 overworld/fieldLight.ts。r: 0 で 消す） */
  light?: LightDef;
}

/** シンボル個体（つよい野生。話しかけると勝負。倒すか捕まえるとフラグ） */
export interface SymbolObj extends ObjBase {
  kind: 'symbol';
  species: string;
  level: number;
  flag: string;
  text: string;
  /** 伝説など（にげられない・BGM が変わる） */
  legend?: boolean;
  moves?: string[];
  /** ぬしの 型（オーラ・持ち物など）。省略時は world/nushi.ts の 表（flag ごと） */
  build?: SymbolBuild;
  /** 危ないの 知らせ: 証が badges より 少ない ときは text を 出して 「それでも いどみますか？」と きく */
  warn?: { badges: number; text?: string };
}

/** ぬし・伝説の 型。aura は 戦闘の はじめの 能力ランク（「つよい オーラを まとっている！」） */
export interface SymbolBuild {
  aura?: Partial<Record<'atk' | 'def' | 'spa' | 'spd' | 'spe' | 'acc' | 'eva', number>>;
  item?: string;
  nature?: string;
  ability?: string;
  evs?: Partial<Record<'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe', number>>;
  moves?: string[];
}

/** 踏むと動くイベント（once なら flag を立てて二度と動かない） */
export interface TriggerObj extends ObjBase {
  kind: 'trigger';
  w?: number;
  h?: number;
  script: Script;
}

export type MapObj = NpcObj | TrainerObj | ItemObj | SignObj | BuildingObj | DecorObj | SymbolObj | TriggerObj;

/**
 * 環境音の 1 行（public/audio/amb/<id>.m4a。docs/v2/MUSIC.md §6）。time・weather を 書くと その 時間帯・天気の ときだけ。
 * volume は 0〜1（省略 1。せっていの「かんきょうおん」と かけあわせる）
 */
export interface AmbienceDef extends EnvCond {
  id: string;
  volume?: number;
}

export interface MapDef {
  id: string;
  /** 入ったときに左上に出る地名 */
  name: string;
  theme: Theme;
  bgm: string;
  /** 夜の 曲（入った ときが 夜なら こちら。省略は bgm） */
  bgmNight?: string;
  /**
   * 環境音（BGM の 下で 小さく くり返す。風・波・虫・たき火・雨）。1 つ（'wind_plains'）か、
   * 条件つきの 行の 並び（上から 見て はじめに あう 行。あう 行が なければ 鳴らさない。world/ambience.ts）。
   * 例: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'night_insects', time: ['night'] }, { id: 'wind_plains', volume: 0.7 }]
   */
  ambience?: string | AmbienceDef | readonly AmbienceDef[];
  /** 地形（1 文字 1 マス。文字の意味は tiles.ts の CHARS） */
  rows: string[];
  objects?: MapObj[];
  warps?: Warp[];
  edges?: { n?: Edge; s?: Edge; e?: Edge; w?: Edge };
  encounters?: Encounters;
  /** 1 歩ごとの出会う確率（省略時 草むら 1/10、洞窟 1/14、水 1/12） */
  rate?: number;
  /** 場所ごとの 出現表（広い マップ用。範囲の 中では encounters・rate の かわりに 使う。重なったら 後のもの） */
  zones?: EncounterZone[];
  /**
   * 証の 数で 野生の レベルを あげる（順番 自由の 幕の 区域。キーは 証の 数、値は たす レベル。証の 数 いかで いちばん 大きい キー）。
   * 範囲（zones）の 表にも かかる。あげた ぶんで 進化の レベルを こえた 種族は 進化した すがたで 出る（world/encounters.ts の liftWild）
   */
  wildLift?: Readonly<Record<number, number>>;
  /** 戦闘背景（省略時は theme から） */
  battleBg?: string;
  /** かぜのはねで飛べる町（着く場所） */
  fly?: { x: number; y: number };
  /** 屋内（名前の表示をしない、走れる、天気なし） */
  indoor?: boolean;
  /** つれあるきを 出さない マップ（対戦施設の たいせんしつ など） */
  noFollower?: boolean;
  /** 天気（見た目と戦闘の天気。いつも おなじ。area の 天気より 先） */
  weather?: Exclude<WeatherKind, 'clear'>;
  /** エリアの id（world/weather.ts の AREA_WEATHER。日ごとに 天気が かわる） */
  area?: string;
  /** 暗い（洞窟の奥など。視界がせまくなる） */
  dark?: boolean;
  /** くわしい 暗さ（結晶の灯・時間で かわる 暗さ・光の すじ。game/darkness.ts）。dark より 先 */
  darkness?: DarkDef;
  /**
   * 地面の 絵を かえる（地面の 種類 → public/sprites/field/tex_<名前>.png。例 { cave: 'crystalcave' }）。
   * 草地の まだらは grassDark、道は path。soil を 書くと 水の きしと 雲の 上の 島の 断面を その 絵に する（省略は いままで どおり）
   */
  groundTex?: Record<string, string>;
  /** 区域の 見た目の こまかい えらび（省略は theme の まま。overworld/look.ts） */
  look?: MapLook;
  /** 見るだけの 置き物（当たり判定・しらべる ことは ない。overworld/look.ts） */
  scenery?: SceneryDef[];
  /** 天井の ある 所（基地・神殿の 中など。indoor では ないが 時間帯の 色を かけない。overworld/fieldLight.ts） */
  roofed?: boolean;
  /** マップに入るたびに動くイベント（フラグで分岐して人を出し入れするなど） */
  onEnter?: Script;
  /** 町の地図の上での位置（0〜1）。省略時は地図に出ない */
  townMap?: { x: number; y: number };
  /** この フラグが 立つまで かぜのはね（とべる 町）と メニューの ちずに 出さない（クリア後に 行ける 島など） */
  mapIf?: string;
  /** 名前つきの着く場所（ほかのマップの warps.entry から使う） */
  entries?: Record<string, { x: number; y: number; facing?: Facing }>;
  /** のりくらで 乗れない（せまい 所。屋内・洞窟（theme cave）・水の底は 書かなくても 乗れない） */
  noRide?: boolean;
  /** 水の底の マップ（青く 暗く して あわを 出す。乗れない） */
  underwater?: boolean;
  /** もぐれる ふち（マップの W）と、水の底の うきあがる 所（up）。docs/v2/FEATURES.md §5 */
  dives?: DiveDef[];
  /** とびだし台（G）から 滑空する 先。台の上で facing を 向いて A。着地点は 台から facing の まっすぐ 先 */
  glides?: GlideDef[];
  /** 内側の 門（M）。inside の 側（門から 見た 向き）に 立って 門を 向いて A で ひらく */
  gates?: GateDef[];
  /** かぜみち（乗ると 向きに 運ばれる。時間帯で 向きが かわる。game/wind.ts） */
  winds?: WindDef[];
  /** かぜみちの はじめての ことば（運ばれた あと・花の 輪で とまった あと。flag で 1 回だけ） */
  windText?: { flag: string; ride: string[]; stopFlag?: string; stop?: string[] };
  /** まよい霧（正しい 道から はずれると もどされる。はりの 道具が 道を さす。game/fog.ts） */
  fogs?: FogDef[];
  /** 押して 運ぶ 子（NpcObj.push）を 入れる 囲い。入ると flag が 立ち、script が 動く */
  pens?: PenDef[];
  /** 潮と 水位で 道が 出たり 沈んだり する マス（ひがた・みおすじ・うきあし。game/tide.ts） */
  tides?: TideDef;
  /** 上昇気流（とびだし台からの 滑空が 上を とおると 遠くまで のびる。game/tools.ts の glideFrom） */
  updrafts?: UpdraftDef[];
  /** うきいわ（決まった 横の 線を 時間帯で 行き来する 浮いた 岩。乗ると 向こうの 乗り場まで 運ばれる。game/ukiiwa.ts） */
  ukiiwa?: UkiiwaDef[];
}

/**
 * 区域の 見た目の こまかい えらび（どれも 省略できる。当たり判定は かわらない）。
 * 置き物の 名前は コードで 描く 絵（overworld/mihateArtLook.ts ほか）。
 */
export interface MapLook {
  /** 木（T）の 絵（この 中から マスごとに えらぶ。省略は theme の 木） */
  trees?: string[];
  /** theme の 木の 色を さらに かえる: fog 霧の しまの あおみどり / sea しおかぜの はいみどり */
  treeTint?: 'fog' | 'sea';
  /** 岩（o）の 絵（この 中から マスごとに えらぶ） */
  rocks?: string[];
  /** 遺跡の 柱（R）の 絵。'masonry' は くずれた 石垣（よこに ならぶと つながる） */
  ruin?: 'masonry';
  /** 草むら（"）の 色: sea しおかぜの はいみどり / alpine 高原の かれ草いろ / cloud 雲の 上の しろっぽい ぎんみどり */
  tall?: 'sea' | 'alpine' | 'cloud';
  /** 道（=）の 上に 描く もの: boardwalk 板の みち */
  path?: 'boardwalk';
  /** 石だたみ（p）の 上に 描く もの: pier 板の さんばし（道の boardwalk と おなじ 板） */
  pave?: 'pier';
  /** 草地の 小さな 花の 色（省略は いろいろ。[] で 描かない） */
  flowers?: [string, string][];
  /** 建物の 絵の 色: weathered しおかぜで 色あせた こけらぶきの やね */
  buildings?: 'weathered';
  /** 画面に うすく ながれる もや（色と こさ 0〜1） */
  haze?: { color: string; alpha: number };
  /**
   * 置き物（decor）の 絵の さしかえ（もとの 絵の 名前 → この マップで 描く 絵の 名前）。絵だけ かわり、
   * 当たり判定・しらべる こと・出る 条件は もとの まま（例 { campfire: 'beacon_brazier' }）
   */
  props?: Record<string, string>;
}

/**
 * 見るだけの 置き物（MapDef.scenery）。objects の 置き物と 同じ ように 描くが、当たり判定も しらべる ことも ない。
 * 立つ 絵は もともと 歩けない マス（木・岩・かべ・水・建物）に だけ 置く。flat の 絵（床の もよう）は どこでも よい。
 * cover なら その マスの 木・岩・柱を 描かない（かわりに この 絵）。tests/scenery.test.ts が たしかめる。
 */
export interface SceneryDef {
  sprite: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  flat?: boolean;
  cover?: boolean;
  /** ずらす（ドット） */
  dx?: number;
  dy?: number;
}

/**
 * 上昇気流（あまのふち。docs/v2/WORLD.md §4.14）。とびだし台からの 滑空が この 四角の マスを とおると、
 * そこから lift マス ぶん 先まで のびる（四角ごとに 1 回。いくつも つづけて のれる）。when の ときだけ ふく。
 * flag を わたすと その フラグが たって いる ときだけ ふく（試練の でしが かぜを おこす など）。
 */
export interface UpdraftDef {
  x: number;
  y: number;
  w: number;
  h: number;
  lift: number;
  when?: EnvCond;
  flag?: string;
}

/**
 * うきいわ（docs/v2/WORLD.md §0.4・§4.14）。y の 行の x0 と x1 が 乗り場（歩ける 地面）で、あいだ（雲）を 岩が 流れる。
 * 流れの 向きは 時間帯で きまる（省略は あさ ひがしへ・ゆう にしへ。ひる・よるは とまる）。
 * 流れて くる がわの 乗り場から 流れの 向きへ 歩くと、岩に 乗って 向こうの 乗り場まで 運ばれる。
 */
export interface UkiiwaDef {
  y: number;
  x0: number;
  x1: number;
  flow?: Partial<Record<TimeOfDay, 'east' | 'west'>>;
}

/**
 * 暗さの 仕掛け（docs/v2/WORLD.md §4.11 ソコゾラ）。見える ところは 主人公の まわりと、ともった 灯りの まわりだけ。
 *  - 灯り（lamps）: flag の ない 灯りは いつも ともる（入口の 外の 光など）。flag の ある 灯り（結晶の灯）は
 *    その フラグが 立つと ともり、ずっと のこる。ともった 灯り 1 つ ごとに 主人公の 見える 半径も grow だけ ひろがる
 *  - depth: 暗さの こさ（0〜1）。時間帯ごとに かえられる（地上の 時間を うつす 天井の 町）。dim の フラグで 足す
 *  - stars: 岩の かべ（X）の 結晶が 星の ように またたく（暗い ほど よく 見える）
 *  - beams: 光の すじ（向きを かえる 結晶で はねかえる。game/beam.ts）
 */
export interface DarkDef {
  /** 主人公の まわりの 見える 半径（ドット。省略 64） */
  radius?: number;
  /** ともった 灯り 1 つ ごとに 広がる 半径（ドット。省略 10） */
  grow?: number;
  /** 半径の 上限（省略 150） */
  max?: number;
  lamps?: DarkLamp[];
  depth?: number | Partial<Record<TimeOfDay, number>>;
  /** この フラグが 立っている（showIf）／立っていない（hideIf）あいだ 暗さを add だけ 足す */
  dim?: { add: number; showIf?: string; hideIf?: string }[];
  stars?: boolean;
  beams?: BeamDef[];
}

export interface DarkLamp {
  x: number;
  y: number;
  /** この フラグが 立つと ともる（省略は いつも） */
  flag?: string;
  /** 灯りの まわりの 見える 半径（ドット。省略 72） */
  r?: number;
  /** 灯りの 色（省略 '#a8e0ff'） */
  color?: string;
  /** 主人公の 見える 半径を ひろげない（星の いしなど 小さな 灯り） */
  small?: boolean;
}

/**
 * 光の すじ: from から dir へ まっすぐ 進み、かがみの 結晶（mirrors）で 90 度 まがる。
 * かがみは flag が 立っていれば '\\'、立っていなければ '/'（fixed なら いつも その 向き）。
 * 通れない マス（かべ・置き物）で とまる。target に とどくと target.flag を 立てる（台本が game/beam.ts の traceBeam で しらべる）
 */
export interface BeamDef {
  from: { x: number; y: number; dir: Facing };
  mirrors: { x: number; y: number; flag?: string; fixed?: '/' | '\\' }[];
  target: { x: number; y: number; flag: string };
  color?: string;
  showIf?: string;
  hideIf?: string;
}

/**
 * 潮と 水位の 層（docs/v2/WORLD.md §0.4・§4.4）。layer は rows と おなじ 大きさの 文字の 図:
 *   f ひがた   … ひきしおで 歩ける（地面は rows の まま）／みちしおで 浅い 水（うきぐで わたる）
 *   c みおすじ … ひきしおで ふかい どろ（通れない）／みちしおで 水
 *   r うきあし … ひきしおで どろに しずむ（通れない）／みちしおで 浮いて 橋に なる
 *   ほかの 文字は 潮に かかわらない。水が ひいた（dry）所は f・c・r とも 歩ける
 * 水位は 海の 潮（時計。雨・あらしの 日は 一日中 みちしお）。basins（後に 書いた ものが 先）で 四角ごとに きめられる
 * （水門で ひあがった みおすじ、試練の 池の ハンドルなど。flag が 立つと flagLevel）。
 */
export interface TideDef {
  layer: string[];
  basins?: TideBasin[];
}

export type WaterLevel = 'low' | 'high' | 'dry';

export interface TideBasin {
  x: number;
  y: number;
  w: number;
  h: number;
  /** ふだんの 水位（'tide' は 海の 潮の まま。省略も おなじ。ただし flag の ある 四角で 省略すると フラグが 立つ まで きかない） */
  level?: WaterLevel | 'tide';
  /** この フラグが 立つと flagLevel */
  flag?: string;
  flagLevel?: WaterLevel | 'tide';
}

/**
 * かぜみち: 四角の 範囲の マスに 乗ると dir の 向きに 1 マスずつ 運ばれる（主人公も 押して 運ぶ 子も）。
 * dir に 書いて いない 時間帯は 風が ない（ふつうに 歩ける）。stops（花の 輪）の マスで 風が ゆるんで とまる。
 * 運ばれる 先が ふさがって いたら そこで とまる。
 */
export interface WindDef {
  x: number;
  y: number;
  w: number;
  h: number;
  dir: Partial<Record<TimeOfDay, Facing>>;
  stops?: { x: number; y: number; w?: number; h?: number }[];
  /** 水の 上の はやせ（川の 流れ）。絵が 風の すじ でなく 水の すじに なる（草の なびきも かかない） */
  water?: boolean;
  hideIf?: string;
  showIf?: string;
}

/**
 * まよい霧: 範囲（x, y, w, h）の 中では 見通しが わるく、正しい 道（start から route の 向きの 並び。まわり slack マスまで）
 * から はずれると back へ もどされる。clear の 中（霧の まんなかの 晴れた 所）は もどされない。
 * needle の だいじなものを 持っていると 画面の すみに はりが 出て 道の 先を さす。
 */
export interface FogDef {
  x: number;
  y: number;
  w: number;
  h: number;
  start: { x: number; y: number };
  route: string;
  slack?: number;
  clear?: { x: number; y: number; w: number; h: number };
  back: { x: number; y: number; facing?: Facing };
  /** 道の 後ろ半分で まよった ときの もどり先（省略は back。両はしから 入れる 道の 出口がわ） */
  back2?: { x: number; y: number; facing?: Facing };
  needle?: string;
  /** もどされた ときの ことば（first は はじめて の ときだけ つづけて 出す。flag で 1 回） */
  lost: string[];
  first?: { flag: string; text: string[] };
  hideIf?: string;
  showIf?: string;
  /** この 時間帯・天気の ときだけ ある 霧（ノロシの したの だんは 霧の 日だけ、ミシラズの みちあかりの 道は ゆうがた〜よる。省略は いつでも） */
  when?: EnvCond;
  /**
   * 見た目（省略は 白い 霧）。'sand' は ながれずな: 霧の もやは 出さず、道を はずれた マスに うずまく すなを 描く。
   * 道は 時間帯で 見える（あさ〜ゆうがたは 道の 上に 長い かげ、ゆうがた〜よるは 道の すなてつが ひかる。game/desert.ts）
   */
  look?: 'sand';
}

/** 押して 運ぶ 子の 囲い */
export interface PenDef {
  x: number;
  y: number;
  w: number;
  h: number;
  flag: string;
  script?: Script;
}

/** もぐれる ふち: (x, y) で もぐる（up なら うきあがる）と to の entry（か tx, ty）へ */
export interface DiveDef {
  x: number;
  y: number;
  to: string;
  entry?: string;
  tx?: number;
  ty?: number;
  /** 水の底から 水面へ うきあがる 所（光の さす 所） */
  up?: boolean;
}

/** とびだし台からの 滑空 */
export interface GlideDef {
  x: number;
  y: number;
  facing: Facing;
  /** 着地点（台から facing の まっすぐ 先） */
  tx: number;
  ty: number;
}

/** 内側の 門 */
export interface GateDef {
  x: number;
  y: number;
  /** 内側（かんぬきの ある 側）。門から 見て どちらか */
  inside: Facing;
}

/** トレーナーの手持ち 1 匹 */
export interface TrainerMon {
  species: string;
  level: number;
  moves?: string[];
  item?: string;
  ability?: string;
  nature?: string;
  evs?: Partial<Record<'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe', number>>;
}

export interface TrainerDef {
  id: string;
  /** 肩書き（「むしあつめ」「やまあるき」「試練の主」など） */
  cls: string;
  name: string;
  /** 戦闘の絵（assets.ts の TRAINER_SPRITES） */
  sprite: string;
  /**
   * 顔絵の id（public/sprites/faces/<id>.png。例 'mh_kei_determined'）。ある ときは 勝負の 前に 名前の 帯と 顔絵の
   * カットイン（ui/cutIn.ts）を 出し、目が 合った ときの 言葉にも 顔絵を つける。ライバル・試練の主・幹部 など
   */
  face?: string;
  /** 手持ち（tiers が あるときは どの 段にも あてはまらない ときの 予備） */
  party: TrainerMon[];
  /**
   * 証の 数で かわる 手持ち（証の 数 → 手持ち）。挑んだ ときの 証の 数 n について、n 以下で いちばん 大きい 段を つかう
   * （無ければ party）。むずかしさの 補正は 段を えらんだ あとに かける（battle/party.ts の buildTrainerParty）
   */
  tiers?: Record<number, TrainerMon[]>;
  /** 0〜4（ai.ts / aiTactical.ts） */
  ai?: 0 | 1 | 2 | 3 | 4;
  /** 賞金の基準（最後の 1 匹のレベル × これ） */
  prize?: number;
  /** 目が合ったとき／話しかけたときの言葉 */
  intro: string;
  /** 証の 数で かわる 言葉（tiers と おなじ えらびかた。無ければ intro） */
  introByTier?: Record<number, string>;
  /** 負けたときに戦闘画面で言う言葉 */
  lose: string;
  /** 勝負のあとフィールドで話しかけたときの言葉 */
  after: string;
  /** 回復の道具（AI レベル 2 以上が使う） */
  items?: string[];
  /** 戦闘曲（省略時 trainer_battle） */
  bgm?: string;
  /** 目が合ったときの曲（省略時 なし） */
  eyeBgm?: string;
  /**
   * ダブルバトル（2 対 2）。手持ちの 先頭 2 体を いっしょに 出す。こちらの たたかえる モンスターが 1 体だけなら
   * しょうぶを ことわる（overworld/field.ts）。2 人組は 1 つの TrainerDef に まとめ、sprite2 に 2 人目の 絵。
   */
  format?: 'single' | 'double';
  /** 2 人組の 2 人目の 戦闘の絵（ダブル。省略なら 1 人） */
  sprite2?: string;
  /** ダブルを ことわる ときの ことば（省略時は battle/launch.ts の DOUBLE_DECLINE） */
  decline?: string;
}

/**
 * タッグバトルの 味方トレーナー（こちらの 2 枠めで いっしょに たたかう。src/world/trainers/partners.ts）。
 * 手持ちは 戦いの たびに 作りなおす（セーブには 入らない。経験値も もらわない。むずかしさの 補正も かけない）。
 */
export interface PartnerDef {
  id: string;
  /** 肩書き（「みならい」など。いまは 画面に 出さない） */
  cls: string;
  /** 名前（「ハコベ」。戦闘の ことば「ハコベの ○○の ××！」に つかう） */
  name: string;
  /** 戦闘の絵（正面。back が なければ こちらの 側にも これを 出す） */
  sprite: string;
  /** こちらの 側に 出す 背中の 絵（省略なら sprite） */
  back?: string;
  /** 手持ち（tiers が あるときは どの 段にも あてはまらない ときの 予備） */
  party: TrainerMon[];
  /** 証の 数で かわる 手持ち（TrainerDef.tiers と おなじ えらびかた） */
  tiers?: Record<number, TrainerMon[]>;
  /** 0〜3（engine/aiDouble.ts） */
  ai: 0 | 1 | 2 | 3;
}

/** 会話の 出しかた（s.say の 3 つめ） */
export interface SayOpts {
  /**
   * 顔絵の id（public/sprites/faces/<id>.png。例 'mh_nagame_smile'）。窓の 左に 96×96 で 出す。
   * 絵が 無ければ 顔絵なしで 出す（エラーに しない）。人物の 会話は ふつう world/mihate/cast.ts の talk() が わたす
   */
  face?: string;
}

/** イベントの命令（src/script/runner.ts が実装する） */
export interface ScriptCtx {
  /** 会話を出す（name を付けると「名前『…』」の形）。{player} {rival} は名前に置き換わる。opts.face で 顔絵 */
  say(text: string, name?: string, opts?: SayOpts): Promise<void>;
  /** はい／いいえ */
  yesno(text: string): Promise<boolean>;
  /** 選択肢（えらんだ番号。B でやめたら -1）。start は はじめの カーソルの 位置 */
  choose(text: string, options: string[], cancel?: boolean, start?: number): Promise<number>;
  /** フラグ */
  flag(f: string): boolean;
  set(f: string, v?: boolean): void;
  getVar(k: string): number;
  setVar(k: string, v: number): void;
  /** 道具をもらう（ジングルと「○○を てにいれた！」） */
  give(item: string, count?: number): Promise<void>;
  /** 道具を持っているか・減らす */
  has(item: string): boolean;
  take(item: string, count?: number): boolean;
  /** モンスターをもらう（手持ちかボックスへ）。ニックネームはつけない */
  giveMon(species: string, level: number, opts?: { moves?: string[]; item?: string; hidden?: boolean; shiny?: boolean }): Promise<void>;
  /** 手持ちを全回復（いこいのいえの演出つき） */
  heal(): Promise<void>;
  /** お金を足す（マイナスで払う） */
  money(n: number): void;
  moneyNow(): number;
  /** 試練の証をもらう（ジングルつき） */
  badge(id: string): Promise<void>;
  badges(): number;
  /**
   * トレーナー戦。勝てば true（負けたら全滅の処理をして false）。
   * partner: タッグバトル（PartnerDef の id。相手は ダブルの TrainerDef。味方トレーナーと 2 対 2）。
   * heal: 勝ったあと 手持ちを 全回復（タッグの あとの ねぎらい など）。
   */
  battle(trainerId: string, opts?: { canLose?: boolean; partner?: string; heal?: boolean }): Promise<boolean>;
  /**
   * 野生のモンスターとの戦い（イベント戦）。倒した・捕まえた: 'win' | 'caught'、逃げた: 'run'、負けた: 'lose'。
   * bgm: 戦いの 曲（省略は legend なら 'legend_battle'、ほかは 'wild_battle'。本編の 伝説は 'mh_legend_battle'）
   * noCatch: カプセルを つかえない（伝説の 試しの 戦い。docs/v2/FEATURES.md §19）
   */
  wild(species: string, level: number, opts?: { legend?: boolean; moves?: string[]; noRun?: boolean; build?: SymbolBuild; bgm?: string; noCatch?: boolean }): Promise<'win' | 'caught' | 'run' | 'lose'>;
  /** 人を動かす（'u' 'd' 'l' 'r' の並び。例 'uull'）。id は NpcObj の id、'player' で主人公 */
  move(id: string, path: string, opts?: { speed?: 1 | 2 }): Promise<void>;
  face(id: string, dir: Facing): void;
  /** 人を出す・消す（hideIf/showIf と別に、マップにいる間だけ） */
  show(id: string, x?: number, y?: number): void;
  hide(id: string): void;
  /** 人が主人公のほうを向く */
  faceToPlayer(id: string): void;
  /** びっくりマーク */
  exclaim(id: string): Promise<void>;
  /** 別のマップへ */
  warp(map: string, x: number, y: number, facing?: Facing): Promise<void>;
  /** 待つ（フレーム） */
  wait(frames: number): Promise<void>;
  /** 画面を暗くする・明るくする */
  fadeOut(frames?: number): Promise<void>;
  fadeIn(frames?: number): Promise<void>;
  /** 画面をゆらす */
  shake(frames?: number): Promise<void>;
  /** 曲を変える（null で止める）。restore でマップの曲に戻す */
  bgm(id: string | null): void;
  restoreBgm(): void;
  jingle(name: 'victory' | 'heal' | 'item' | 'save' | 'badge' | 'evolve' | 'catch'): Promise<void>;
  sfx(name: string): void;
  /** モンスターの鳴き声 */
  cry(species: string): Promise<void>;
  /** 店 */
  shop(stock: string[]): Promise<void>;
  /** ボックス（いこいのいえのパソコン） */
  pc(): Promise<void>;
  /** 名前を入れる（主人公・ライバル） */
  nameInput(kind: 'player' | 'rival'): Promise<void>;
  /** 最初の 1 匹をえらぶ（3 匹から） */
  starter(choices: string[]): Promise<string>;
  /** 手持ちから 1 匹えらぶ（-1 はやめた） */
  pickMon(text: string): Promise<number>;
  /** 主人公の名前・ライバルの名前 */
  readonly player: string;
  readonly rival: string;
  /** 主人公の位置と向き */
  pos(): { x: number; y: number; facing: Facing; map: string };
  /** 手持ちの数 */
  partyCount(): number;
  /** 図鑑でつかまえた数 */
  caughtCount(): number;
  /** エンディング（スタッフロール。本編（ミハテ）は 場面の ある エンディング scenes/mihateCredits.ts） */
  credits(): Promise<void>;
  /** 技の思い出し */
  relearn(): Promise<void>;
  /** のりくらから おりる（歩かせる イベントの 前に。乗っていなければ なにも しない）。move('player') も 自動で おりる */
  dismount(): void;
  /** めじるしを そくずちょうに 書きこむ（はじめてなら 知らせて true） */
  landmark(id: string): Promise<boolean>;
  /** 押して 運ぶ 子（NpcObj.push）を はじめの 場所へ もどす（試練の やりなおしの かね） */
  resetPushables(): void;
  /** 天気を変える（見た目と 戦闘。null は はれ。マップを 出ると もどる） */
  weather(w: Exclude<WeatherKind, 'clear'> | null): void;
  /** いまの 時間帯 */
  time(): TimeOfDay;
  /** いまの 時刻（day は 0 から、minute は 0〜1439）。real: ほんものの とけいを つかっている（setClock は きかない） */
  clock(): { day: number; minute: number; real: boolean };
  /** 時刻を かえる（ゲームの とけいの とき。ねむる イベントなど） */
  setClock(day: number, minute: number): void;
  /** 天気（area 省略: いまの マップの 天気。area: その エリアの きょうの 天気（掲示板の 天気予報など）） */
  areaWeather(area?: string): WeatherKind;
  /** むずかしさを きめる（game/difficulty.ts） */
  setDifficulty(d: 'normal' | 'hard' | 'extreme'): void;
  /** 依頼の ようす（受けられない locked・受けられる available・受けている active・おわった done・ほうこくした claimed） */
  quest(id: string): QuestStatus;
  /** 依頼を 受ける（あずかる 道具は ジングルつきで わたす）。受けられない ときは false */
  questStart(id: string): Promise<boolean>;
  /** 依頼の ごほうびを わたす（おわっている ときだけ。ジングルつき）。わたせたら true */
  questClaim(id: string): Promise<boolean>;
  /** 受けている 依頼の いまの 段（0 から。受けていない ときは -1、おわったら 段の 数） */
  questStep(id: string): number;
  /**
   * ここに無い 大きな しかけ（バトル施設の 画面・連戦 など）を 動かす 出口。ゲームと フィールドを そのまま わたす。
   * ふつうの イベントでは つかわない（命令を ふやす ほうが 読みやすい）。
   */
  ext<T>(fn: (env: { game: Game; field: FieldScene }) => Promise<T> | T): Promise<T>;
}
