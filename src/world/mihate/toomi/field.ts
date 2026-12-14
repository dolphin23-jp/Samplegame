/**
 * トオミじま（`toomi`。64×64。docs/v2/WORLD.md §4.15・STORY.md §2.6）。
 * 10 年 霧に きえていた 岩の 島。旧測図隊の あとが のこり、まんなかの 遠見台が ヨハク団の 本拠。
 *  - 南: ノロシの 北の 岬からの 土手道（入口 from_noroshi）。院の 野営（ナガメが 回復・ハコベ）
 *  - 南の 門（旧測図隊の 石垣）: ぬりて 2 人が 道を あける（TO.gruntPass。人に 話しかけても 石垣の 前の 列でも はじまる）
 *  - まんなか: 遠見台（toomidai。本拠 toomi_base_1f へ）。下に ウスズミの メモ（伝承 26）
 *  - 西: しおだまりの いりえ（中の こじまへは うきぐ）。東: 旧測図隊の 野営の あと（いしぶみ・とおめがね）
 *  - 北の はな: 塔への 土手道。F3（TO.tensokuOpen）まで 霧（まよい霧。どこへ ふみだしても もどされる）。
 *    F3 の あとは 塔（tensoku_tower。tensoku_1f へ）が あらわれ、ナガメ・ハコベが たもとへ うつる（塔の 前の 回復）
 * 島の ふちは 岩（うきぐで まわりこめない）。tests/toomi.test.ts で とどく・とじこめ なしを たしかめる。
 */
import type { FogDef, MapDef, MapObj, SceneryDef } from '../../types';
import { CAST } from '../cast';
import { item, prop, sign } from '../hatenashi/common';
import { Grid, noise, smooth } from '../hatenashi/grid';
import {
  arriveScript, campRuinScript, gruntAsideA, gruntAsideB, gruntGateScript, hakobeScript, lore26Script, nagameScript, northCapeScript,
} from './events';
import { LM, TO } from './flags';

export const W = 64;
export const H = 64;
const M = 'toomi';

/** 南の 土手道（ノロシへ）と 北の 土手道（塔へ）の 列 */
export const CAUSE_X = 31;
/** ノロシからの 入口 */
export const ENTRY = { x: 31, y: 61 };
/** 旧測図隊の 石垣（南の 門。x 31・32 が 門） */
export const WALL_Y = 50;
/** 遠見台（本拠。6×8。扉は 下の まんなか） */
export const BASE = { x: 28, y: 22 };
export const BASE_DOOR = { x: BASE.x + 3, y: BASE.y + 7 };
/** 天測の塔（北の こじま。6×8。扉は 下の まんなか） */
export const TOWER = { x: 29, y: 1 };
export const TOWER_DOOR = { x: TOWER.x + 3, y: TOWER.y + 7 };
/** 北の はなの 霧（塔への 土手道と 塔の こじま。地図の そとまで ひろげて 北ほど こく） */
export const NORTH_FOG = { x: 26, y: -3, w: 12, h: 16 };
/** 霧の 手前（もどされる 先） */
export const NORTH_BACK = { x: 31, y: 15 };
/** いりえ（しおだまり）と 中の こじま */
export const LAGOON = { x: 12, y: 37 };
export const LAGOON_ISLET = { x: 12, y: 37 };

/** 道具（かくし: いりえの こじま・石垣の すみ・野営の あと・北の はな（よる）・東の はま） */
const HIDDEN: [number, number][] = [[LAGOON_ISLET.x, LAGOON_ISLET.y], [9, 48], [51, 27], [36, 14], [54, 44]];

function terrain(): string[] {
  const g = new Grid(W, H, '~');
  // 島（岩の ふち）
  g.ellipse(32, 37, 28, 24, '.');
  g.paint('~', (x, y) => {
    const dx = (x - 32) / 28;
    const dy = (y - 37) / 24;
    const d = dx * dx + dy * dy;
    return d > 0.86 && noise(x, y, 1501) > 0.7;
  }, '.');
  // 北の はな（土手道の たもと）
  g.rect(27, 12, 10, 4, '.');
  // 草むら・木・岩・遺跡
  g.paint('"', (x, y) => smooth(x, y, 5, 1502) > 0.62, '.');
  g.paint('T', (x, y) => smooth(x, y, 4, 1503) > 0.78 && noise(x, y, 1504) > 0.4, '."');
  g.paint('o', (x, y) => noise(x, y, 1505) > 0.985, '."');
  g.paint('R', (x, y) => noise(x, y, 1506) > 0.988, '."');
  // ふちは 岩（うみの となりの 陸）
  const before = g.rows();
  const water = (x: number, y: number) => (before[y]?.[x] ?? '~') === '~';
  g.paint('o', (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([dx, dy]) => water(x + dx, y + dy)), '."TR');

  // いりえ（しおだまり。島の 中の 水。中に こじま）
  g.ellipse(LAGOON.x, LAGOON.y, 7, 6, 's');
  g.ellipse(LAGOON.x, LAGOON.y, 5, 4, '~');
  g.set(LAGOON_ISLET.x, LAGOON_ISLET.y, 's');
  // 東の 野営の あと（くずれた 石の ならび）
  g.rect(43, 25, 11, 10, '.', '"T');
  for (const [x, y] of [[44, 26], [46, 26], [52, 26], [44, 33], [52, 33], [48, 25], [53, 29]] as [number, number][]) g.set(x, y, 'R');

  // 石垣（旧測図隊の 南の 門）
  g.paint('R', (x, y) => y === WALL_Y && before[y][x] !== '~', '."ToR');
  g.rect(CAUSE_X, WALL_Y, 2, 1, '=');

  // 南の 土手道（ノロシへ。両がわは 岩）
  g.rect(CAUSE_X - 1, 56, 4, H - 56, 'o');
  g.rect(CAUSE_X, WALL_Y + 1, 2, H - WALL_Y - 1, '=');
  // 北の 土手道と 塔の こじま
  g.rect(26, 0, 12, 10, 'o');
  g.rect(27, 0, 10, 9, 'p');
  g.rect(CAUSE_X - 1, 9, 4, 4, 'o');
  g.rect(CAUSE_X, 9, 2, 6, '=');

  // 道: 門 → 遠見台 → 北の はな、わかれて いりえ・野営の あと
  g.rect(CAUSE_X, BASE_DOOR.y + 1, 2, WALL_Y - BASE_DOOR.y - 1, '=');
  g.path([[CAUSE_X, BASE_DOOR.y + 2], [25, BASE_DOOR.y + 2], [25, 18], [CAUSE_X, 18]], '=', 1);
  g.rect(CAUSE_X, 14, 2, 5, '=');
  g.path([[CAUSE_X, 40], [20, 40], [20, LAGOON.y]], '=', 1);
  g.path([[CAUSE_X + 1, 36], [42, 36], [42, 30], [47, 30]], '=', 1);
  g.path([[CAUSE_X + 1, 54], [40, 54]], '=', 1);
  // 遠見台の まわりは ひらけた 地面
  g.rect(BASE.x - 2, BASE.y - 1, 10, 10, '.', '"ToR');
  g.rect(BASE.x - 2, BASE_DOOR.y + 1, 10, 3, '.', '"ToR');
  // 野営の まわり
  g.rect(33, 52, 10, 5, '.', '"ToR');
  // 着く ところ・人の 立つ ところ
  for (const [x, y] of [...HIDDEN, [36, 15], [30, 47], [33, 47], [29, 16], [35, 16], [26, 29]] as [number, number][]) {
    if (g.get(x, y) !== '=' && g.get(x, y) !== '~' && g.get(x, y) !== 's') g.set(x, y, '.');
  }
  return g.rows();
}

/** 人・看板・置き物の 下の 木・いわ・草を どける */
function clearUnder(rows: string[], objs: readonly MapObj[]): string[] {
  const g = rows.map((r) => [...r]);
  for (const o of objs) {
    if (o.kind === 'building' || o.kind === 'trigger') continue;
    if (o.kind === 'item' && o.hidden) continue;
    if (o.kind === 'sign' && o.style === 'none') continue;
    if ('To"R'.includes(g[o.y]?.[o.x] ?? '')) g[o.y][o.x] = '.';
  }
  return g.map((r) => r.join(''));
}

function objects(): MapObj[] {
  return [
    // 南の 土手道
    sign(CAUSE_X + 2, 57, 'トオミじま\nふるい そくずたいの とおみの しま', { style: 'post' }),
    { kind: 'trigger', x: CAUSE_X, y: 59, w: 2, h: 1, hideIf: TO.arrive, script: arriveScript },
    // 院の 野営（F3 まで）
    prop('survey_tent', 36, 52, { w: 2, text: 'いんの やえいの テント。\nちずと きろくの はこが つんである。' }),
    prop('campfire', 39, 53),
    { kind: 'npc', id: 'nagame_to', x: 35, y: 54, sprite: CAST.nagame.char, facing: 'down', move: 'look', hideIf: TO.tensokuOpen, script: nagameScript },
    { kind: 'npc', id: 'hakobe_to', x: 38, y: 55, sprite: CAST.hakobe.char, facing: 'left', move: 'look', hideIf: TO.tensokuOpen, script: hakobeScript },
    // 南の 門（ぬりて 2 人。道を あけた あとは よこに）
    { kind: 'trigger', x: 4, y: WALL_Y + 1, w: 56, h: 1, hideIf: TO.gruntPass, script: gruntGateScript },
    { kind: 'npc', id: 'grunt_gate_a', x: CAUSE_X, y: WALL_Y, sprite: CAST.yohaku_m.char, facing: 'down', move: 'still', hideIf: TO.gruntPass, script: gruntGateScript },
    { kind: 'npc', id: 'grunt_gate_b', x: CAUSE_X + 1, y: WALL_Y, sprite: CAST.yohaku_f.char, facing: 'down', move: 'still', hideIf: TO.gruntPass, script: gruntGateScript },
    { kind: 'npc', x: CAUSE_X - 1, y: WALL_Y - 3, sprite: CAST.yohaku_m.char, facing: 'right', move: 'still', showIf: TO.gruntPass, script: gruntAsideA },
    { kind: 'npc', x: CAUSE_X + 2, y: WALL_Y - 3, sprite: CAST.yohaku_f.char, facing: 'left', move: 'still', showIf: TO.gruntPass, script: gruntAsideB },
    sign(CAUSE_X - 2, WALL_Y + 2, 'そくずたいの いしがき\n―― しろい ペンキで「よはくに かえれ」', { style: 'post' }),
    // 遠見台（ヨハク団の 本拠）
    { kind: 'building', x: BASE.x, y: BASE.y, sprite: 'toomidai', to: 'toomi_base_1f', tx: 15, ty: 30 },
    prop('yohaku_banner', BASE.x - 2, BASE_DOOR.y),
    prop('yohaku_banner', BASE.x + 7, BASE_DOOR.y),
    sign(BASE.x + 7, BASE_DOOR.y + 2, 'ふるい とおみだい\n―― いまは ヨハクだんの いえ', { style: 'post' }),
    prop('old_journal', BASE.x - 2, BASE_DOOR.y - 2, { script: lore26Script }),
    // 西: いりえ
    sign(20, LAGOON.y - 1, 'しおだまりの いりえ\nしおが ひくと こじまが みえる。', { style: 'post', landmark: LM.irie }),
    // 東: 旧測図隊の 野営の あと
    prop('stone_tablet', 48, 28, { script: campRuinScript }),
    prop('old_telescope', 50, 31, { text: 'さびた とおめがね。 レンズは\nきたの うみを むいた まま。' }),
    prop('ruin_block', 45, 31), prop('ruin_broken', 51, 34),
    // 北の はな（塔への 土手道の たもと）
    sign(CAUSE_X - 2, 14, 'きたの はな\nこの さき てんそくの とう', { style: 'post' }),
    prop('lantern', CAUSE_X + 3, 14, { script: northCapeScript }),
    { kind: 'npc', id: 'nagame_n', x: 29, y: 16, sprite: CAST.nagame.char, facing: 'right', move: 'look', showIf: TO.tensokuOpen, script: nagameScript },
    { kind: 'npc', id: 'hakobe_n', x: 35, y: 16, sprite: CAST.hakobe.char, facing: 'left', move: 'look', showIf: TO.tensokuOpen, script: hakobeScript },
    // 天測の塔（F3 で あらわれる）
    { kind: 'building', x: TOWER.x, y: TOWER.y, sprite: 'tensoku_tower', to: 'tensoku_1f', tx: 12, ty: 21, showIf: TO.tensokuOpen },
    // トレーナー
    { kind: 'trainer', x: 24, y: 53, trainer: 'mh_to_t_hagure', sprite: 'ace_m', facing: 'right', sight: 2 },
    { kind: 'trainer', x: 22, y: 42, trainer: 'mh_to_t_shizuku', sprite: 'mystic', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 40, y: 39, trainer: 'mh_to_t_nagisa', sprite: 'sailor', facing: 'left', sight: 2 },
    { kind: 'trainer', x: 46, y: 22, trainer: 'mh_to_t_kakeru', sprite: 'hiker', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 22, y: 20, trainer: 'mh_to_t_hoshino', sprite: 'ace_f', facing: 'right', sight: 2 },
    // 道具
    item(M, 1, 16, 26, 'drop_l', { count: 2 }),
    item(M, 2, 52, 42, 'revive', { count: 2 }),
    item(M, 3, 38, 18, 'high_capsule', { count: 3 }),
    item(M, 4, 10, 44, 'pp_drop'),
    item(M, 5, 48, 52, 'full_berry', { count: 2 }),
    item(M, 6, ...HIDDEN[0], 'grow_candy', { hidden: true }),
    item(M, 7, ...HIDDEN[1], 'cure_all', { hidden: true, count: 2 }),
    item(M, 8, ...HIDDEN[2], 'drop_l', { hidden: true }),
    item(M, 9, ...HIDDEN[3], 'moon_stone', { hidden: true, when: { time: ['night'] } }),
    item(M, 10, ...HIDDEN[4], 'revive', { hidden: true }),
  ];
}

/** 北の はなの 霧（F3 まで。どこへ ふみだしても もどされる） */
const NORTH_FOGS: FogDef[] = [{
  ...NORTH_FOG, start: { x: CAUSE_X, y: NORTH_FOG.y + NORTH_FOG.h }, route: '', slack: 0,
  back: { ...NORTH_BACK, facing: 'down' },
  hideIf: TO.tensokuOpen,
  lost: ['…… きりの なかで みちを みうしない、\nもとの はなに もどって きた。'],
  first: { flag: TO.northFog, text: ['きりの おくで しろい まるの ランタンが\nゆれている。 だれかが たもつ きりだ。'] },
}];

/**
 * 見るだけの 置き物: 草に うもれた 旧測図隊の 土台（2×2）と かけた しきいし。どれも 地面に はりつく（歩ける まま）。
 * 草地（. ,）の 上だけに、道から はなして おく
 */
function scenery(rows: string[]): SceneryDef[] {
  const out: SceneryDef[] = [];
  const grass = (x: number, y: number) => '.,'.includes(rows[y]?.[x] ?? '~');
  const used = new Set<string>();
  for (let y = 2; y < H - 2; y++) {
    for (let x = 2; x < W - 2; x++) {
      const h = noise(x, y, 1531);
      if (h < 0.022 && grass(x, y) && grass(x + 1, y) && grass(x, y + 1) && grass(x + 1, y + 1)
        && ![[0, 0], [1, 0], [0, 1], [1, 1]].some(([dx, dy]) => used.has(`${x + dx},${y + dy}`))) {
        out.push({ sprite: 'old_foundation', x, y, w: 2, h: 2, flat: true });
        for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) used.add(`${x + dx},${y + dy}`);
      } else if (h > 0.955 && grass(x, y) && !used.has(`${x},${y}`)) {
        out.push({ sprite: 'moss_slab', x, y, flat: true });
        used.add(`${x},${y}`);
      }
    }
  }
  return out;
}

const OBJS = objects();
const ROWS = clearUnder(terrain(), OBJS);
const DAY = ['morning', 'day'] as const;
export const TOOMI: MapDef = {
  id: M, name: 'トオミじま', theme: 'ruins', battleBg: 'ruins', bgm: 'mh_mystery',
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'waves_shore', volume: 0.6 }, { id: 'wind_plains', volume: 0.35 }],
  rows: ROWS,
  objects: OBJS,
  fogs: NORTH_FOGS,
  // 10 年 霧に きえていた 遺跡の 島: はいみどりの しおくさ・すりへった しきいし・しおかぜに まがった 木・くずれた 石垣・うすい もや
  groundTex: { grass: 'seagrass', grassDark: 'seagrass_dark', ruinfloor: 'seagrass_dark', path: 'flagstone', sand: 'shingle', soil: 'shingle' },
  look: {
    trees: ['tree_windbent', 'tree_windbent', 'tree_windbent_s', 'tree_bare'],
    rocks: ['rock', 'rock', 'rock', 'ruin_rubble'],
    ruin: 'masonry',
    tall: 'sea',
    flowers: [['#eef0ee', '#b8c0c0'], ['#d8c8d8', '#a090a8']],
    haze: { color: '#dfe8ea', alpha: 0.14 },
  },
  scenery: scenery(ROWS),
  warps: [
    { x: CAUSE_X, y: H - 1, to: 'noroshi', tx: 29, ty: 1, entry: 'from_toomi' },
    { x: CAUSE_X + 1, y: H - 1, to: 'noroshi', tx: 30, ty: 1, entry: 'from_toomi' },
  ],
  entries: {
    from_noroshi: { x: ENTRY.x, y: ENTRY.y, facing: 'up' },
    from_base: { x: BASE_DOOR.x, y: BASE_DOOR.y + 1, facing: 'down' },
    from_tensoku: { x: TOWER_DOOR.x, y: TOWER_DOOR.y + 1, facing: 'down' },
  },
  townMap: { x: 0.5, y: 0.05 },
  encounters: {
    grass: [
      { species: 'nuritsubushi', min: 67, max: 70, weight: 18 },
      { species: 'kagehakari', min: 67, max: 70, weight: 16 },
      { species: 'meiseki', min: 68, max: 71, weight: 12 },
      { species: 'hitsujigumo', min: 67, max: 70, weight: 14, time: [...DAY] },
      { species: 'sorautai', min: 69, max: 72, weight: 6, time: ['day'], weather: ['clear'] },
      { species: 'taniwatari', min: 69, max: 72, weight: 10, time: ['evening', 'night'] },
      { species: 'shinkirou', min: 68, max: 71, weight: 12, time: ['evening', 'night'] },
      { species: 'kiraboshi', min: 70, max: 73, weight: 4, time: ['night'], weather: ['clear'] },
      { species: 'kiriga', min: 68, max: 71, weight: 8, weather: ['fog', 'cloudy', 'rain'] },
    ],
    water: [
      { species: 'tsurugiuo', min: 68, max: 71, weight: 50 },
      { species: 'kitaboshi', min: 69, max: 72, weight: 20 },
      { species: 'minawa', min: 67, max: 70, weight: 30 },
    ],
  },
};
