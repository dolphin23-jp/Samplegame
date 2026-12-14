/**
 * ベニガラだに（`benigara_dani`。64×80。docs/v2/WORLD.md §4.6・STORY.md §3.9）。
 * 北が 上の ふち（すすきみちから）、南が 谷底（しおかぜみちから）。あいだに 3 つの 段（だん）。
 *  - 段と 段の あいだは 2 行の がけ。段差（v）は 下へ とびおりる だけ、のぼり場（V）は 下から 1 段 ずつ のぼれる（道具 いらない）。
 *    どの 段差の 下にも のぼり場が あるので、とびおりても 谷から 出られなく ならない。
 *  - 内側の 門（M。上の 段から だけ ひらく）: 西の ほそみち（谷底 ↔ 町の 段）と 東の ほそみち（上の ふち ↔ 町の 段）。
 *    いちど ひらけば ずっと ちかみち。
 *  - 谷底の 川床は 雨の 日に 水が でて 通れない（谷に 入った ときの 天気で きまる。BF.flood）。
 *    そのときは 段の 上の 道（L1 の 段差と のぼり場）で 西の 出口へ。うきぐ が あれば 川を くだって 一気に 出口へ。
 *  - 町（ベニガラまち）は まんなかの 段（L2）の 東。坑道は L1 の 西。
 */
import type { MapDef, MapObj } from '../../types';
import { item, prop, sign } from '../hatenashi/common';
import { CAST } from '../cast';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { sp } from '../planned';
import { BF, CAIRN, LM } from './flags';
import {
  cairnScript, floodEnter, haniClimbScript, mesaScript, nestScript, raftScript, rimSocketScript, shirubeScript,
} from './events';

const W = 64;
const H = 80;
const M = 'benigara_dani';

/** 段（y の はんい）と その あいだの がけ（2 行。上の 行 a・下の 行 b） */
export const LEVELS = {
  rim: { y0: 1, y1: 12 },
  l3: { y0: 15, y1: 28 },
  l2: { y0: 31, y1: 44 },
  l1: { y0: 47, y1: 60 },
  floor: { y0: 63, y1: 73 },
} as const;
export const BANDS = [13, 29, 45, 61] as const;

/** 段差（とびおりる）と のぼり場（のぼる）。band は がけの 上の 行 */
const LEDGES: { band: number; x0: number; x1: number }[] = [
  { band: 13, x0: 28, x1: 34 },
  { band: 29, x0: 14, x1: 18 },
  { band: 45, x0: 30, x1: 35 },
  { band: 61, x0: 10, x1: 14 },
  { band: 61, x0: 42, x1: 46 },
];
export const CLIMBS: { band: number; x: number }[] = [
  { band: 13, x: 10 }, { band: 13, x: 46 },
  { band: 29, x: 26 }, { band: 29, x: 50 },
  { band: 45, x: 20 }, { band: 45, x: 44 },
  { band: 61, x: 22 }, { band: 61, x: 52 },
];
/** 内側の 門（上の 段から ひらく） */
export const GATES = [
  { x: 4, y: 45, inside: 'up' as const },
  { x: 60, y: 13, inside: 'up' as const },
];
/** 西の 出口（しおかぜみちへ）・北の 入口・町への 道 */
export const WEST = { x: 0, y: 66 };
export const NORTH = { x: 31, y: 0 };
export const TOWN = { x: 63, y: 36 };
/** 谷底の 川床（雨の 日は 水） */
export const RIVER = { x: 2, y: 74, w: 60, h: 4 };
/** 川くだりの いかだ（うきぐ） */
export const RAFT = { x: 50, y: 73 };
const RAFT_END = { x: 4, y: 72 };

// ------------------------------------------------------------ 地形
function terrain(): string[] {
  const g = new Grid(W, H, 'g');
  // 上の ふち: かわいた くさはら
  g.rect(0, 0, W, 13, '.');
  g.paint(',', (x, y) => y <= 12 && smooth(x, y, 4, 301) > 0.6);
  g.paint('"', (x, y) => y <= 12 && smooth(x, y, 5, 302) > 0.62);
  // 段の 地面: あかい つち と すな
  g.paint('s', (x, y) => y > 14 && smooth(x, y, 5, 303) > 0.68, 'g');
  g.paint('o', (x, y) => y > 14 && noise(x, y, 304) > 0.985, 'g');
  // 段の くさむら（かれくさ）
  g.paint('"', (x, y) => y > 14 && y < 74 && smooth(x, y, 4, 305) > 0.7, 'gs');
  // 谷の かべ（東西）
  g.paint('X', (x, y) => {
    if (y <= 12) return false;
    const d = Math.min(x, W - 1 - x);
    return d < 2 || (d < 3 && smooth(x, y, 3, 306) > 0.45);
  });
  // 上の ふちの まわりは 木
  g.paint('T', (x, y) => {
    if (y > 12) return false;
    const d = Math.min(x, y, W - 1 - x);
    return d < 1 || (d < 2 && noise(x, y, 307) > 0.4);
  });
  // がけ（2 行）
  for (const b of BANDS) g.rect(0, b, W, 2, 'X');
  // 谷底: 東西を わける いわの はな と 川床
  g.rect(27, 63, 11, 11, 'X');
  g.rect(28, 63, 9, 1, 'X');
  g.rect(RIVER.x, RIVER.y, RIVER.w, RIVER.h, 's');
  g.paint('o', (x, y) => y >= RIVER.y && y < RIVER.y + RIVER.h && noise(x, y, 308) > 0.93, 's');
  g.rect(0, 78, W, 2, 'X');
  g.rect(0, 74, 2, 4, 'X').rect(62, 74, 2, 4, 'X');
  // 段差・のぼり場（上の 行は 足場、下の 行が v / V）
  for (const l of LEDGES) { g.rect(l.x0, l.band, l.x1 - l.x0 + 1, 1, 'g'); g.rect(l.x0, l.band + 1, l.x1 - l.x0 + 1, 1, 'v'); }
  for (const c of CLIMBS) { g.set(c.x, c.band, 'g'); g.set(c.x, c.band + 1, 'V'); g.set(c.x, c.band - 1, 'g'); g.set(c.x, c.band + 2, 'g'); }
  for (const l of LEDGES) g.rect(l.x0, l.band + 2, l.x1 - l.x0 + 1, 1, 'g', '"so');

  // 西の ほそみち（谷底 ↔ L2。上に 門）
  g.rect(2, 45, 4, 18, 'X');
  g.rect(4, 46, 1, 17, 'g');
  g.set(3, 53, 'g');
  g.set(4, 45, 'M');
  g.rect(3, 41, 4, 4, 'g');
  g.rect(3, 63, 4, 2, 'g');
  // 東の ほそみち（上の ふち ↔ L2。上に 門）
  g.rect(58, 13, 6, 18, 'X');
  g.rect(60, 14, 1, 17, 'g');
  g.set(60, 13, 'M');
  g.rect(58, 9, 4, 4, '.');
  g.rect(57, 31, 5, 3, 'g');

  // 北の 入口からの 道（上の ふち → 段差）
  g.path([[NORTH.x, 0], [NORTH.x, 6], [30, 10], [30, 12]], '=', 1);
  g.rect(30, 0, 3, 2, '.').set(NORTH.x, 0, '=').set(NORTH.x, 1, '=');
  // ひがしの メサ（かざうけで わたる。南の 段差で もどる）
  g.rect(51, 1, 11, 9, 'X');
  g.rect(54, 2, 7, 6, ',');
  g.rect(54, 8, 7, 1, 'X').set(57, 8, 'v');
  g.rect(55, 9, 5, 1, '.');
  g.set(50, 5, 'G');
  g.rect(47, 4, 3, 3, '.');
  // うえの ふちの みはらし（しるべいし 1 の あな）
  g.rect(42, 3, 6, 5, '.');

  // L3: がけの まど（西）・いきどまり
  g.rect(3, 16, 8, 5, 'g');
  g.rect(2, 22, 5, 6, 'X').rect(3, 23, 3, 4, 'g').set(4, 22, 'g');
  // L3: よじのぼりの す（L2 から つたで のぼる 小さな だな）
  g.rect(38, 23, 7, 6, 'X').rect(40, 24, 3, 5, 'g');
  g.set(41, 29, 'Z').set(41, 30, 'Z');
  // L3: 町の 上の いわだな（しるべいし 3）
  g.rect(50, 16, 7, 5, 'g');
  g.rect(52, 21, 5, 1, 'g');

  // L2: 町への 道（東）
  g.rect(40, 36, W - 40, 2, '=');
  g.path([[20, 32], [24, 36], [40, 36]], '=', 1);
  g.path([[33, 44], [33, 40], [26, 38], [24, 36]], '=', 1);
  // L2: いきどまり（南東）
  g.rect(56, 40, 4, 4, 'g');

  // L1: 坑道の 入口（西）と 道
  g.rect(10, 47, 9, 5, 'g');
  g.path([[33, 47], [33, 52], [20, 52], [16, 50]], '=', 1);
  g.path([[22, 60], [22, 56], [26, 52]], '=', 1);
  g.path([[44, 47], [44, 52], [33, 52]], '=', 1);
  // L1: よるに ひかる いしの くぼみ（東）
  g.rect(55, 47, 5, 4, 'g');

  // 谷底: 西の 出口・わかれみち
  g.rect(0, WEST.y, 3, 2, '=');
  g.path([[2, 66], [18, 66], [22, 64]], '=', 1);
  g.path([[18, 66], [18, 72], [24, 73]], '=', 1);
  // 谷底: のりくらの すな（西）
  g.rect(6, 68, 5, 4, 'd').rect(8, 69, 1, 2, 'g');
  // 谷底: たきつぼ（東。うきぐで わたる）
  g.rect(53, 64, 7, 6, '~').rect(55, 66, 2, 2, '~').set(56, 67, 'g');
  g.rect(53, 63, 7, 1, 'g');
  return g.rows();
}

// ------------------------------------------------------------ 物
function floodTiles(): MapObj[] {
  const o: MapObj[] = [];
  for (let x = RIVER.x; x < RIVER.x + RIVER.w; x += 10) {
    o.push({ kind: 'decor', x, y: RIVER.y, w: 10, h: RIVER.h, sprite: 'flood', solid: true, showIf: BF.flood, when: { weather: ['rain', 'storm'] },
      text: 'あかい にごりみずが ごうごうと\nながれている。 とても わたれない。' });
  }
  return o;
}

/** つみいし（たおれた ものと たてなおした もの） */
function cairn(n: number, x: number, y: number): MapObj[] {
  return [
    prop('cairn_fallen', x, y, { hideIf: CAIRN[n], script: cairnScript(n) }),
    prop('cairn', x, y, { showIf: CAIRN[n], script: cairnScript(n) }),
  ];
}

function objects(): MapObj[] {
  return [
    sign(32, 2, 'ベニガラだに\nきた すすきみち ・ ひがし ベニガラまち ・ にし しおかぜみち'),
    sign(3, 65, 'ベニガラだに\nひがし ベニガラまち ・ がけの だんさに ちゅうい'),
    sign(55, 37, 'この さき ベニガラまち\nべにの いろの まち'),
    // ハニ（はじめて 谷に 入った とき、がけを すでで のぼって くる）
    { kind: 'npc', id: 'hani_climb', x: 30, y: 9, sprite: CAST.hani.char, facing: 'up', move: 'still', showIf: 'mh_be_never' },
    { kind: 'trigger', x: 29, y: 4, w: 5, h: 1, hideIf: BF.haniSeen, script: haniClimbScript },
    { kind: 'trigger', x: 3, y: WEST.y, w: 1, h: 2, hideIf: BF.haniSeen, script: haniClimbScript },
    // しるべいし 1（上の ふちの みはらし。ぬかれて いる → 坑道で とりかえす）
    prop('shirube_base', 45, 4, { hideIf: BF.st1, script: rimSocketScript }),
    prop('shirube_stone', 45, 4, { showIf: BF.st1, script: rimSocketScript }),
    // しるべいし 2（谷底の わかれみち）・3（町の 上の いわだな）
    prop('shirube_stone', 19, 65, { script: shirubeScript(2) }),
    prop('shirube_stone', 54, 17, { script: shirubeScript(3) }),
    sign(52, 19, 'つきでた いわだな。\nしたに ベニガラまちの やねが みえる。', { style: 'none', landmark: LM.iwadana }),
    // つみいし 5
    ...cairn(0, 16, 8),
    ...cairn(1, 4, 24),
    ...cairn(2, 29, 39),
    ...cairn(3, 57, 49),
    ...cairn(4, 3, 53),
    // めじるし
    prop('rock_arch', 6, 17, { w: 2, h: 1, text: 'がけに あいた まるい あな。\nむこうに あかい たにが みえる。', landmark: LM.gakemado }),
    { kind: 'building', x: 10, y: 47, sprite: 'cave_mouth', to: 'benigara_mine_1f', tx: 20, ty: 38 },
    sign(14, 50, 'べにの こうどう\nあかい いわを ほる ふるい こうどう', { landmark: LM.kodo }),
    prop('red_falls', 55, 63, { w: 2, h: 1, when: { weather: ['rain', 'storm'] },
      text: 'がけの うえから あかい みずが\nたきに なって おちている。', landmark: LM.benitaki }),
    // ひがしの メサ（かざうけ）
    { kind: 'decor', x: 57, y: 3, sprite: 'stone_tablet', solid: true, script: mesaScript },
    // よじのぼりの す（依頼 Q27）
    prop('nest', 41, 25, { script: nestScript }),
    // 谷底の 川くだり（うきぐ）
    prop('raft', RAFT.x, RAFT.y, { script: raftScript(RAFT_END) }),
    // 谷の 人
    { kind: 'npc', x: 33, y: 8, sprite: 'hiker', facing: 'left', move: 'look', text: 'うえの ふちから みると\nたにの だんが よく わかるだろ。' },
    { kind: 'npc', x: 24, y: 67, sprite: 'worker', facing: 'down', move: 'look', script: async (s) => {
      await s.say('あめの ひは この かわどこに\nみずが でる。 とおれなく なるぞ。', 'べにほり');
      await s.say('そういう ひは うえの だんを\nまわって いきな。', 'べにほり');
    } },
    { kind: 'npc', x: 37, y: 33, sprite: 'oldman', facing: 'down', move: 'look', script: async (s) => {
      await s.say('だんの あいだの「もん」は\nうえから しか あかん。', 'おじいさん');
      await s.say('いちど あければ ずっと\nちかみちに なるぞい。', 'おじいさん');
    } },
    // トレーナー
    { kind: 'trainer', x: 22, y: 5, trainer: 'mh_be_t_sora', sprite: 'mh_climber', facing: 'down', sight: 3 },
    { kind: 'trainer', x: 12, y: 19, trainer: 'mh_be_t_kanta', sprite: 'mh_miner', facing: 'right', sight: 3 },
    { kind: 'trainer', x: 46, y: 20, trainer: 'mh_be_t_iwana', sprite: 'mh_climber', facing: 'left', sight: 2 },
    { kind: 'trainer', x: 16, y: 40, trainer: 'mh_be_t_tetsu', sprite: 'mh_miner', facing: 'up', sight: 3 },
    { kind: 'trainer', x: 38, y: 56, trainer: 'mh_be_t_hikari', sprite: 'mh_climber', facing: 'left', sight: 3 },
    { kind: 'trainer', x: 47, y: 50, trainer: 'mh_be_t_bros', sprite: 'mh_miner', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 48, y: 50, trainer: 'mh_be_t_bros', id: 'bros2', sprite: 'boy', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 13, y: 71, trainer: 'mh_be_t_goro', sprite: 'hiker', facing: 'right', sight: 3 },
    { kind: 'trainer', x: 45, y: 68, trainer: 'mh_be_t_beni', sprite: 'mh_miner', facing: 'left', sight: 3 },
    // あかい いしの かけら（依頼 Q26。段の いきどまりに 5）
    item(M, 1, 3, 3, 'beni_kakera'),
    item(M, 2, 4, 26, 'beni_kakera'),
    item(M, 3, 58, 42, 'beni_kakera'),
    item(M, 4, 34, 59, 'beni_kakera'),
    item(M, 5, 60, 72, 'beni_kakera'),
    // かくし（段の いきどまり 4・雨の 日だけ 1・夜だけ 光る 1）
    item(M, 6, 10, 3, 'drop_m', { hidden: true }),
    item(M, 7, 5, 18, 'good_capsule', { hidden: true }),
    item(M, 8, 3, 63, 'repel_m', { hidden: true }),
    item(M, 9, 59, 43, 'revive', { hidden: true }),
    item(M, 10, 60, 64, 'water_stone', { hidden: true, when: { weather: ['rain', 'storm'] } }),
    prop('glow_ore', 58, 47, { solid: true, when: { time: ['night'] }, light: { r: 40, color: '#ff8a70' },
      text: 'いわの すきまで あかい いしが\nぼうっと ひかっている。' }),
    item(M, 11, 57, 48, 'moon_stone', { hidden: true, when: { time: ['night'] } }),
    // 道具の いる かくし（のりくら・うきぐ・よじのぼりづな・かざうけ）
    item(M, 12, 8, 69, 'charm_ground', { hidden: true }),
    item(M, 13, 56, 67, 'drop_l', { hidden: true }),
    item(M, 14, 42, 27, 'pp_drop', { hidden: true }),
    item(M, 15, 59, 6, 'charm_rock', { hidden: true }),
    // ふつうの 道具
    item(M, 16, 40, 10, 'capsule', { count: 3 }),
    item(M, 17, 21, 24, 'drop_s', { count: 2 }),
    item(M, 18, 50, 57, 'cure_par'),
    ...floodTiles(),
  ];
}

const W_DAY = ['morning', 'day'] as const;
export const BENIGARA_DANI: MapDef = {
  id: M, name: 'ベニガラだに', theme: 'canyon', area: 'canyon', battleBg: 'mountain',
  bgm: 'mh_canyon',
  ambience: [
    { id: 'rain_light', weather: ['rain', 'storm'] },
    { id: 'wind_plains', volume: 0.7 },
    { id: 'night_insects', time: ['night'] },
  ],
  rows: terrain(),
  objects: objects(),
  warps: [
    { x: NORTH.x, y: NORTH.y, to: 'sokusen5', tx: 20, ty: 54, entry: 'from_benigara_dani' },
    { x: WEST.x, y: WEST.y, to: 'sokusen1', tx: 30, ty: 33, entry: 'from_benigara_dani' },
    { x: WEST.x, y: WEST.y + 1, to: 'sokusen1', tx: 30, ty: 34, entry: 'from_benigara_dani' },
    { x: TOWN.x, y: TOWN.y, to: 'benigara', tx: 1, ty: 38, entry: 'from_dani' },
    { x: TOWN.x, y: TOWN.y + 1, to: 'benigara', tx: 1, ty: 39, entry: 'from_dani' },
  ],
  entries: {
    from_sokusen5: { x: NORTH.x, y: 1, facing: 'down' },
    from_sokusen1: { x: 1, y: WEST.y, facing: 'right' },
    from_benigara: { x: 62, y: TOWN.y, facing: 'left' },
    raft_end: { x: RAFT_END.x, y: RAFT_END.y, facing: 'left' },
    from_mine: { x: 11, y: 50, facing: 'down' },
  },
  gates: GATES,
  glides: [{ x: 50, y: 5, facing: 'right', tx: 56, ty: 5 }],
  onEnter: floodEnter,
  townMap: { x: 0.5, y: 0.82 },
  encounters: {
    grass: [
      { species: sp('gakeko', 'onikko'), min: 10, max: 13, weight: 25, time: [...W_DAY] },
      { species: 'hashiriko', min: 10, max: 12, weight: 20 },
      { species: 'chibihebi', min: 10, max: 13, weight: 20, time: ['evening', 'night'] },
      { species: 'kosodoro', min: 10, max: 12, weight: 10, time: ['night'] },
      { species: 'karasuke', min: 10, max: 12, weight: 15 },
    ],
  },
  zones: [
    // 段の なか（Lv 12〜16）
    { x: 0, y: 15, w: W, h: 46, encounters: { grass: [
      { species: sp('gakeko', 'onikko'), min: 12, max: 15, weight: 25, time: [...W_DAY] },
      { species: 'moguta', min: 12, max: 15, weight: 20 },
      { species: 'jariko', min: 12, max: 15, weight: 20 },
      { species: 'chibihebi', min: 12, max: 15, weight: 15, time: ['evening', 'night'] },
      { species: 'tsuruhashigi', min: 13, max: 16, weight: 10, time: [...W_DAY] },
      { species: sp('kazebukuro_mihate', 'kazebukuro'), min: 13, max: 16, weight: 12, weather: ['sand', 'sun'] },
      { species: sp('taniwatari', 'hauchiwa'), min: 15, max: 16, weight: 3, time: ['day'], weather: ['sun', 'clear'] },
      { species: sp('zeppeki', 'kanabou'), min: 15, max: 16, weight: 2, time: [...W_DAY] },
    ] } },
    // 谷底（Lv 13〜16・たきつぼ）
    { x: 0, y: 61, w: W, h: 19, encounters: {
      grass: [
        { species: 'moguta', min: 13, max: 16, weight: 25 },
        { species: 'chibihebi', min: 13, max: 16, weight: 20 },
        { species: 'jariko', min: 13, max: 15, weight: 20 },
        { species: sp('akatsuchi', 'sorakko'), min: 14, max: 16, weight: 2 },
        { species: 'kosodoro', min: 13, max: 15, weight: 10, time: ['night'] },
      ],
      water: [
        { species: 'mizugomori', min: 13, max: 16, weight: 60 },
        { species: 'chibihebi', min: 13, max: 15, weight: 40 },
      ],
    } },
  ],
};
