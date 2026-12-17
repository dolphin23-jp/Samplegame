/**
 * モンスターの絵の大きさ（サイズクラス）。
 *
 * 戦闘の絵はどの種族も「1 ドット = 画面 2 px」でくっきり描く（拡大率は変えない）。
 * そのかわり、種族の大きさに合わせて絵の台紙（ドットの格子）を変える。
 * 元の高解像度の絵（art/monsters/raw/）から、クラスの格子で切り出しなおす（tools/pixelize/build_monsters.sh）。
 *
 *   クラス  目安の高さ   格子   画面
 *   XS      〜0.4m       48     96px
 *   S       〜0.9m       60    120px
 *   M       〜1.6m       72    144px
 *   L       〜3m         84    168px
 *   XL      3m〜          96    192px
 *   XXL     伝説の大物   104    208px
 *
 * - 既定は図鑑の高さ（dex.height）から決める。高さが「長さ」の へび・りゅう、横に広い・平たい体、
 *   まるい かたまり などは、見た目で調べて OVERRIDE で直す。
 * - 進化すると同じか大きいクラスになる（tests/sizes.test.ts で確かめる）。
 * - 正面の絵の高さは FRONT_MAX_H まで（敵の足元から画面の上までに収める）。横に長い絵は格子いっぱいまで広がる。
 * - 背面（味方の側）は BACK_STEP だけ大きいクラスで作り、下の方はメッセージ欄に隠れる（昔の携帯機と同じ見せ方）。
 * - フィールドに姿の見える強い個体（シンボル）と伝説は、一段大きい正面の絵（<id>_front_big.png）も作り、その戦闘で使う。
 */
import { FORM_SPRITES } from './forms';
import { ALL_SPECIES_LIST, SPECIES } from './species';

export type SizeClass = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';

export const SIZE_ORDER: readonly SizeClass[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

/** クラスごとの格子（ドット）。画面ではこの 2 倍 */
export const SIZE_GRID: Record<SizeClass, number> = { XS: 48, S: 60, M: 72, L: 84, XL: 96, XXL: 104 };

/** いちばん上のクラスより一段大きい絵（強い個体の XXL）の格子 */
const TOP_BIG_GRID = 112;

/** 正面の絵の高さの上限（ドット）。敵の足元（画面の y=180）から上に 176px */
export const FRONT_MAX_H = 88;
/** 背面の絵の高さの上限（ドット）。敵の HP の枠の下まで */
export const BACK_MAX_H = 108;
/** 背面はクラスをいくつ大きくするか */
export const BACK_STEP = 1;

/** 高さ（m）からの既定のクラス */
export function classFromHeight(h: number): SizeClass {
  if (h <= 0.4) return 'XS';
  if (h <= 0.9) return 'S';
  if (h <= 1.6) return 'M';
  if (h <= 3) return 'L';
  return 'XL';
}

/**
 * 見た目で直したもの（理由つき）。すべての系統の絵を、クラスの大きさで並べて確かめて決めた。
 */
const OVERRIDE: Record<string, SizeClass> = {
  // ── 伝説・幻（シンボルで待ちかまえる大物）
  shimakujira: 'XXL', // 島をせおう くじら。横に長い
  amakakeru: 'XXL', // 空の王。つばさを広げる
  tsuchinomiya: 'XXL', // 大地の王
  kumoei: 'XXL', // 雲のエイ。横に広い
  enzan: 'XL', // 火山のサイ（3.2m）
  ginsetsu: 'XL', // 白い鹿の伝説（2m でも格を上げる）
  kagamimori: 'XL', // 鏡の守り神（2.8m）
  kakehashi: 'L', // 小さな幻（1.2m）。強い個体用の絵は XL
  // ── 高さが「長さ」: へび・りゅう
  uwabami: 'L', // とぐろを巻く大へび（4.2m は全長）
  jaodori: 'L', // 竜の舞い（6m は全長）。立ち姿は L で十分
  // ── 最初の 3 匹: 2 段目は M、最後は L にそろえる（横に広い・低い体でも、進化で大きくなって見えるように）
  bakedanu: 'M',
  oobake: 'L', // はっぱの マントで横に広い
  hiitachi: 'M', // 四つ足で走る細長い体（S だと ホクチより低く見える）
  hibanagiri: 'L',
  // ── 進化で大きくなって見えるように
  korokara: 'S', // ドンムシと同じ XS だと育って見えない
  kirizou: 'L', // 横に広いクワガタ。S・M だと コロカラより低い
  kuwamogu: 'M', // S だと モグタと ほとんど同じ大きさ
  sorakko: 'XS', // 雲の竜の子。クモタツ（L）との差をつける
  oboromusha: 'XL', // 刀と けむりで横に広く、L だと カラムシャより低い
  // ── 平たい・長い体
  hanzaki: 'L', // 1.6m は全長。M だと サンショと ほとんど同じ高さ
  // ── 本編（ミハテ）。地方の姿は 元の 種族と おなじ クラス（下の classOf）
  kitaboshi: 'L', // 3.4m は 全長（よこに 長い いっかく）。最初の 3 匹の 最後は L に そろえる
  // 第 1 幕と なかほど（speciesMihateAct1.ts）
  taniwatari: 'L', // 大きな つばさを 広げた はげわし。M だと 体が 小さく 見える
  // 第 3 幕と クリア後（speciesMihateAct3.ts）の 伝説・幻
  hitoyojima: 'XXL', // 島を かかえる 霧の 主
  ishibumi: 'XXL', // 石碑を せおう 大がめ
  amanoseki: 'XL', // 天の 関の 守り獣（2.4m でも 格を 上げる）
  hoshiyomi: 'L', // 星を よむ 鳥。小さな 幻
  // 第 3 地方（トコハル）: 御三家 2 段目は M・最終は L、看板伝説は XXL、準伝説は XL、幻は L〜XL
  hotarumayu: 'M',
  kagariga: 'L',
  takiwatari: 'L',
  harukaze: 'XL',
  natsuboshi: 'XL',
  akitsuyu: 'XL',
  fuyugane: 'XL',
  tokoharuo: 'XXL',
  meguriboshi: 'XXL',
  utsurigi: 'L',
  kageroi: 'XL',
  suigetsu: 'XL',
  kotowari: 'XL',
  // 新環境 30 傑: 新 600 族・怪物枠は XL
  gurenou: 'XL',
  mukuroryu: 'XL',
  kokuyou: 'XL',
  nuegami: 'XL',
};

/** 種族の クラス（地方の姿は 元の 種族の クラス） */
function classOf(id: string): SizeClass {
  const s = SPECIES[id];
  if (s.regionalOf && SPECIES[s.regionalOf]) return classOf(s.regionalOf);
  return OVERRIDE[id] ?? classFromHeight(s.dex.height);
}

/** 種族 id → サイズクラス（姿の 絵の id は その 種族と おなじ クラス） */
export const SIZE_CLASS: Record<string, SizeClass> = Object.fromEntries([
  ...ALL_SPECIES_LIST.map((s) => [s.id, classOf(s.id)]),
  ...FORM_SPRITES.map((f) => [f.id, classOf(f.species)]),
]);

/**
 * フィールドに姿の見える強い個体（シンボル）と伝説。一段大きい正面の絵（_front_big）を作る。
 * マップに シンボルを足したら ここにも足す（tests/sizes.test.ts が確かめる）。
 */
export const BIG_FRONT: readonly string[] = [
  'henoheno', 'runemask', 'tsuruhashigi', 'fubukimashira', 'tsukigane', 'shiokaze',
  'shimakujira', 'enzan', 'ginsetsu', 'kagamimori', 'kumoei', 'amakakeru', 'tsuchinomiya', 'kakehashi',
  // 本編（ミハテ）: 大草原の 群れの 長（MONSTERS.md §8.8）
  'ashinami',
  // 本編 第 3 幕と クリア後の 伝説・幻（speciesMihateAct3.ts）
  'hitoyojima', 'ishibumi', 'hoshiyomi', 'amanoseki',
  // 第 3 地方（トコハル）の 準伝説・伝説・幻 10 種（speciesTokoharuC.ts）
  'harukaze', 'natsuboshi', 'akitsuyu', 'fuyugane',
  'tokoharuo', 'meguriboshi', 'utsurigi', 'kageroi', 'suigetsu', 'kotowari',
];

function stepGrid(c: SizeClass, step: number): number {
  const i = SIZE_ORDER.indexOf(c) + step;
  return i < SIZE_ORDER.length ? SIZE_GRID[SIZE_ORDER[i]] : TOP_BIG_GRID;
}

export interface MonsterSize {
  cls: SizeClass;
  /** 正面の格子（ドット。高さは FRONT_MAX_H まで） */
  front: number;
  /** 背面の格子（高さは BACK_MAX_H まで） */
  back: number;
  /** 強い個体用の正面の格子（無ければ 0） */
  big: number;
}

/** 種族ごとの絵の格子（切り出しのツールも これを読む: node tools/dev/tsrun.mjs src/data/sizes.ts MONSTER_SIZES） */
export const MONSTER_SIZES: Record<string, MonsterSize> = Object.fromEntries(
  Object.entries(SIZE_CLASS).map(([id, cls]) => {
    return [id, { cls, front: SIZE_GRID[cls], back: stepGrid(cls, BACK_STEP), big: BIG_FRONT.includes(id) ? stepGrid(cls, 1) : 0 }];
  }),
);

/** 絵の台紙の大きさ（画面の px）。読み込み中の仮の絵や、配置の目安に使う */
export function spriteFrame(id: string, view: 'front' | 'back' | 'front_big'): { w: number; h: number } {
  const z = MONSTER_SIZES[id];
  const n = !z ? SIZE_GRID.M : view === 'back' ? z.back : view === 'front_big' && z.big ? z.big : z.front;
  const maxH = view === 'back' ? BACK_MAX_H : FRONT_MAX_H;
  return { w: n * 2, h: Math.min(n, maxH) * 2 };
}
