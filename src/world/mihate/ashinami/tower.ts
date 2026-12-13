/**
 * しずみ みはりとう（`ashinami_tower`。docs/v2/WORLD.md §4.4）。
 * むかしの そくずたいの みはりば。ひきしおの ときだけ すなの みちで 島へ わたれる（みちしおは わたしもり）。
 *  - 1F（20×20）: 入口の ひろま。西の 床は 潮で 水に つかる（ひきしおで 道具）。
 *    北の かべの つた（Z）を よじのぼりづなで のぼると 上の ひろまと 2F への かいだん。
 *    東の ふかい ふち（W）から もぐりめんで B1 へ。
 *  - 2F（16×16）: くずれた 見張りの へや。タカユカの おかみさんが さがす「みはりの にっし」（Q18）。
 *  - B1（16×16）: 水に しずんだ むかしの 1F。あおい いしの いりぐちの 字と 道具。
 */
import type { MapDef, MapObj } from '../../types';
import { item, sign, prop } from '../hatenashi/common';
import { Grid } from '../hatenashi/grid';
import { TOWER_DOOR } from './marsh';

export const T1 = 'ashinami_tower';
export const T2 = 'ashinami_tower_2f';
export const TB = 'ashinami_tower_b1';
const BGM = 'mh_institute'; // TODO(bgm): mh_mystery

/** 1F の 入口・つた・かいだん・ふち */
export const T1_ENTRY = { x: 9, y: 18 };
export const T1_VINE = { x: 9, y: 6 };
export const T1_STAIRS = { x: 14, y: 2 };
export const T1_DIVE = { x: 13, y: 13 };

interface Floor { rows: string[]; layer?: string[] }

function floor1(): Floor {
  const g = new Grid(20, 20, 'X');
  const t = new Grid(20, 20, ' ');
  // 上の ひろま（つたで のぼった 先）
  g.rect(2, 2, 16, 4, 'p');
  g.set(T1_STAIRS.x, T1_STAIRS.y, '^');
  g.set(4, 3, 'R').set(16, 3, 'R');
  // かべと つた（2 マス）
  g.set(T1_VINE.x, 6, 'Z').set(T1_VINE.x, 7, 'Z');
  // 下の ひろま
  g.rect(2, 8, 16, 10, 'p');
  g.set(T1_ENTRY.x, 18, 'p').set(T1_ENTRY.x, 19, 'm');
  g.set(5, 10, 'R').set(5, 15, 'R');
  // 西の 床: 潮で つかる（みちしおで 水・ひきしおで 床）
  t.rect(2, 9, 5, 8, 'f');
  t.rect(2, 9, 2, 3, ' ');
  t.set(5, 10, ' ').set(5, 15, ' ');
  // 東の ふかい ふち
  g.rect(13, 11, 4, 5, '~');
  g.set(14, 12, 'w').set(15, 12, 'w').set(14, 13, 'w').set(15, 13, 'w').set(14, 14, 'w').set(15, 14, 'w');
  g.set(T1_DIVE.x, T1_DIVE.y, 'W');
  return { rows: g.rows(), layer: t.rows() };
}

function floor2(): Floor {
  const g = new Grid(16, 16, 'X');
  g.rect(2, 2, 12, 12, 'p');
  g.set(8, 14, 'p');
  g.set(T1_STAIRS.x - 6, 14, '^');
  // くずれた 床
  g.rect(4, 6, 3, 2, ' ').rect(10, 9, 2, 3, ' ').set(6, 11, ' ');
  g.set(3, 3, 'R').set(12, 3, 'R');
  return { rows: g.rows() };
}

function floorB(): Floor {
  const g = new Grid(16, 16, 'X');
  g.rect(1, 2, 14, 12, 's');
  g.set(3, 4, 'o').set(12, 5, 'o').set(5, 11, 'R').set(10, 11, 'R').set(13, 10, 'o').set(2, 9, 'o');
  g.rect(6, 4, 4, 1, 'R');
  return { rows: g.rows() };
}

const F1 = floor1();
const F2 = floor2();
const FB = floorB();

const objects1: MapObj[] = [
  sign(10, 17, 'しずみ みはりとう\n「しおを みはり、 みちを しるす」', { style: 'board' }),
  sign(8, 8, 'かべに すじが きざまれて いる。\nむかしの みちしおの たかさ らしい。', { style: 'none' }),
  sign(11, 8, 'つたが かべを はって いる。\nよじのぼりづなが あれば のぼれそう。', { style: 'none' }),
  sign(12, 16, 'ふかい ふちだ。 そこの ほうに\nむかしの へやが みえる。', { style: 'none' }),
  prop('crate', 16, 9), prop('barrel', 16, 10), prop('reeds', 2, 17), prop('reeds2', 17, 17),
  // ひきしおの ときだけ 歩ける 西の 床の 奥
  item(T1, 1, 3, 13, 'drop_m'),
  item(T1, 2, 2, 16, 'cure_psn', { count: 2, hidden: true }),
  // 上の ひろま
  sign(6, 2, 'みはりの まど。 とおくに\nしおみばしらが みえる。', { style: 'none' }),
  item(T1, 3, 16, 5, 'good_capsule', { count: 2 }),
  prop('lamp', 12, 2), prop('lamp', 16, 2),
];

const objects2: MapObj[] = [
  sign(7, 2, 'みはりの つくえ。\nちずを ひろげた あとが ある。', { style: 'none' }),
  item(T2, 1, 8, 3, 'tower_journal'),
  prop('bookshelf', 2, 2), prop('crate', 13, 12), prop('barrel', 2, 12),
  sign(3, 8, 'ゆかが くずれて した が みえる。\nあぶない あぶない。', { style: 'none' }),
  item(T2, 2, 12, 6, 'repel_m'),
  item(T2, 3, 4, 12, 'ex_spd', { hidden: true }),
];

const objectsB: MapObj[] = [
  sign(7, 3, 'みずの そこに しずんだ むかしの いりぐち。\nいしに「アシナミ だい 3 みはりば」と ある。', { style: 'none' }),
  sign(3, 12, 'ひかりの さす ところで しらべると\nうきあがれる。', { style: 'post' }),
  item(TB, 1, 13, 3, 'dive_capsule', { count: 2 }),
  item(TB, 2, 2, 5, 'water_stone'),
  item(TB, 3, 12, 12, 'pp_drop', { hidden: true }),
];

const ENC_TOWER = {
  cave: [
    { species: 'yagori_mihate', min: 13, max: 16, weight: 40 },
    { species: 'shiomachi', min: 13, max: 16, weight: 35 },
    { species: 'sansho_mihate', min: 14, max: 16, weight: 25 },
  ],
  water: [
    { species: 'umimou', min: 14, max: 17, weight: 50 },
    { species: 'tobiko', min: 14, max: 17, weight: 50 },
  ],
};

export const TOWER_MAPS: MapDef[] = [
  {
    id: T1, name: 'しずみ みはりとう', theme: 'ruins', bgm: BGM, battleBg: 'ruins', roofed: true, area: 'marsh',
    rows: F1.rows,
    objects: objects1,
    tides: { layer: F1.layer ?? [] },
    warps: [
      { x: T1_ENTRY.x, y: 19, to: 'ashinami', tx: TOWER_DOOR.x, ty: TOWER_DOOR.y + 1, facing: 'down' },
      { x: T1_STAIRS.x, y: T1_STAIRS.y, to: T2, tx: 8, ty: 13, facing: 'up' },
    ],
    entries: {
      from_ashinami: { x: T1_ENTRY.x, y: T1_ENTRY.y, facing: 'up' },
      dive: { x: T1_DIVE.x, y: T1_DIVE.y, facing: 'left' },
    },
    dives: [{ x: T1_DIVE.x, y: T1_DIVE.y, to: TB, entry: 'drop' }],
    encounters: { water: ENC_TOWER.water }, rate: 0.05,
  },
  {
    id: T2, name: 'しずみ みはりとう 2かい', theme: 'ruins', bgm: BGM, battleBg: 'ruins', roofed: true, area: 'marsh',
    rows: F2.rows,
    objects: objects2,
    warps: [{ x: 8, y: 14, to: T1, tx: T1_STAIRS.x, ty: T1_STAIRS.y + 1, facing: 'down' }],
    encounters: { cave: ENC_TOWER.cave }, rate: 0.04,
  },
  {
    id: TB, name: 'しずみ みはりとう ちか', theme: 'cave', bgm: BGM, underwater: true, area: 'marsh',
    rows: FB.rows,
    objects: objectsB,
    entries: { drop: { x: 8, y: 8, facing: 'down' } },
    dives: [{ x: 8, y: 8, to: T1, entry: 'dive', up: true }],
  },
];
