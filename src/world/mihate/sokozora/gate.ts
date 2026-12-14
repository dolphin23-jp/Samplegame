/**
 * ソコゾラ いりぐちどう（`sokozora_gate`。40×40。docs/v2/WORLD.md §4.11）。
 * だんだんざか（sokusen7）の ほらあなから 地底の 町へ おりる 半分 くらい 洞窟。
 *  - ひがしの 入口は そとの 光が とどく（いつも うすく 明るい）。奥へ いくほど 暗い
 *  - 結晶の灯 4 つ（ともすと まわりが 明るく なり、見える 半径も ひろがる。game/darkness.ts）
 *  - まんなかの 大広間 → きたの とおりみち → ソコゾラ
 *  - にしの とおりみち: すなぞこみち（sokusen9。イサゴの うみ）への 出口。すなが ながれこんだ くぼみに すなの やま
 *  - みなみにしの 暗い すみ: しるべいし 1・ほしよみ・道具
 *  - 大広間の ひがしの すみ: ひびの いわ（いわわりづち。証 4）の おくに 道具
 */
import type { MapDef, Script } from '../../types';
import { item, prop, sign } from '../hatenashi/common';
import { Grid } from '../hatenashi/grid';
import { CAVE_AMB, checkSurvey, CRYSTAL_GROUND, lampSet } from './common';
import { LAMP, LM, SO } from './flags';

const M = 'sokozora_gate';
const W = 40;
const H = 40;

/** ひがしの 入口（だんだんざかの ほらあなから 着く）・きたの 出口・にしの すなの とおりみち */
export const GATE_EAST = { x: 37, y: 30 };
export const GATE_NORTH = { x: 20, y: 0 };
export const GATE_WEST = { x: 3, y: 20 };

export function gateRows(): string[] {
  const g = new Grid(W, H, 'X');
  // ひがしの 入口の ほら（そとの 光）
  g.rect(30, 29, 10, 3, 'c');
  g.rect(26, 26, 8, 9, 'c');
  // きたへ のぼって 大広間
  g.path([[28, 26], [28, 20]], 'c', 2);
  g.ellipse(21, 19, 9, 6, 'c');
  // にしの とおりみち（すなぞこみちへの 出口）と すなの ながれこんだ くぼみ
  g.rect(0, 19, 13, 2, 'c');
  g.rect(1, 17, 4, 6, 'c');
  // みなみにしの 暗い すみ
  g.path([[6, 20], [6, 30]], 'c', 2);
  g.ellipse(6, 33, 5, 4, 'c');
  // きたの とおりみち（ソコゾラへ）と 灯の くぼみ
  g.path([[20, 13], [20, 0]], 'c', 2);
  g.rect(22, 5, 2, 2, 'c');
  g.set(22, 2, 'c'); // かんばんの くぼみ
  // ひびの いわの おく（いわわりづち）
  g.rect(28, 15, 7, 2, 'c');
  g.set(30, 15, 'k').set(30, 16, 'k');
  // ころがった いわ（通り道を ふさがない 所）
  for (const [x, y] of [[16, 15], [25, 22], [4, 36], [31, 33]]) g.set(x, y, 'o');
  return g.rows();
}

const ROWS = gateRows();

const LAMPS = lampSet([
  { flag: LAMP.gate[0], x: 32, y: 27 },
  { flag: LAMP.gate[1], x: 14, y: 16 },
  { flag: LAMP.gate[2], x: 9, y: 31 },
  { flag: LAMP.gate[3], x: 23, y: 5 },
], LAMP.gate);

/** はじめて 入った とき（くらやみの 説明） */
const arriveScript: Script = async (s) => {
  if (s.flag(SO.arrive)) return;
  s.set(SO.arrive);
  await s.say('ひんやり して、 くらい……。\nそとの ひかりが とどくのは ここまで だ。');
  await s.say('おくの ほうで なにかが\nあおく ちらちら ひかっている。');
  await s.say('かべぎわに くもった 結晶の 灯が ある。\nみがけば ともりそうだ。');
  await s.landmark(LM.iriguchi);
};

/** みなみにしの すみの しるべいし（1） */
const stoneScript: Script = async (s) => {
  await s.say('しるべいしだ。 てっぺんに\nそくずいんの しるしが ある。');
  if (s.flag(SO.st1)) return;
  await s.say('{player}は しるべいしに\nてを あてた。');
  s.sfx('confirm');
  await s.say('そくずちょうに いりぐちどうが\nかきこまれた！');
  s.set(SO.st1);
  checkSurvey(s);
};

/** にしの すなの とおりみち（すなぞこみち → イサゴの うみ） */
const sandScript: Script = async (s) => {
  await s.say('すなが どっさり つもって いる。\nにしから かぜと いっしょに ながれこんで くる。');
  await s.say('この さきは すなぞこみち。\nイサゴの うみへ つづいて いる らしい。');
  s.set(SO.sandSeen);
};

export const SOKOZORA_GATE: MapDef = {
  id: M, name: 'ソコゾラ いりぐちどう', theme: 'cave', area: 'undercity', battleBg: 'cave',
  bgm: 'mh_cavern',
  ambience: CAVE_AMB,
  groundTex: CRYSTAL_GROUND,
  rows: ROWS,
  darkness: {
    radius: 60, grow: 14, max: 140, depth: 0.86, stars: true,
    lamps: [
      // ひがしの 入口から さしこむ そとの 光
      { x: 39, y: 30, r: 150, color: '#ffe2b8' },
      { x: 34, y: 30, r: 70, color: '#ffe2b8', small: true },
      ...LAMPS.lamps,
    ],
  },
  objects: [
    sign(35, 29, 'ソコゾラ いりぐちどう\nきた ソコゾラ ・ ひがし だんだんざか'),
    { kind: 'trigger', x: 35, y: 30, w: 1, h: 2, hideIf: SO.arrive, script: arriveScript },
    ...LAMPS.objs,
    prop('crystal_cluster', 27, 33), prop('crystal_cluster', 33, 33), prop('crystal_cluster', 25, 14), prop('crystal_cluster', 13, 21),
    prop('crystal_cluster', 3, 30), prop('cart', 29, 34, { text: 'ふるい トロッコ。\nけっしょうの かけらが すこし のこっている。' }),
    // みなみにしの すみ
    prop('shirube_stone', 4, 34, { script: stoneScript }),
    { kind: 'trainer', x: 9, y: 35, trainer: 'mh_so_t_hoshino', sprite: 'mh_starreader', facing: 'left', sight: 3 },
    item(M, 1, 2, 33, 'dusk_capsule', { count: 2 }),
    item(M, 2, 10, 33, 'drop_l', { hidden: true }),
    // 大広間
    { kind: 'trainer', x: 17, y: 22, trainer: 'mh_so_t_kaneto', sprite: 'mh_miner', facing: 'right', sight: 3 },
    item(M, 3, 13, 18, 'repel_m'),
    item(M, 4, 26, 23, 'pp_drop', { hidden: true }),
    // ひびの いわの おく（いわわりづち）
    item(M, 5, 33, 15, 'ex_spa'),
    sign(29, 14, 'いわに ひびが はいっている。\nつちで たたけば くずれそうだ。', { style: 'none' }),
    // にしの すなの とおりみち
    prop('sand_pile', 1, 21, { w: 2, h: 2, script: sandScript }),
    // きたの とおりみち
    sign(22, 2, 'この さき ソコゾラ\nそこの そらの まち', { style: 'post' }),
  ],
  warps: [
    { x: 39, y: 29, to: 'sokusen7', tx: 33, ty: 32, entry: 'from_sokozora' },
    { x: 39, y: 30, to: 'sokusen7', tx: 33, ty: 32, entry: 'from_sokozora' },
    { x: 39, y: 31, to: 'sokusen7', tx: 33, ty: 32, entry: 'from_sokozora' },
    { x: GATE_NORTH.x, y: 0, to: 'sokozora', tx: 29, ty: 53, entry: 'from_gate' },
    { x: GATE_NORTH.x + 1, y: 0, to: 'sokozora', tx: 30, ty: 53, entry: 'from_gate' },
    // にし: すなぞこみち（sokusen9）の ひがしの はし
    { x: 0, y: GATE_WEST.y - 1, to: 'sokusen9', tx: 38, ty: 40, entry: 'from_sokozora' },
    { x: 0, y: GATE_WEST.y, to: 'sokusen9', tx: 38, ty: 40, entry: 'from_sokozora' },
  ],
  entries: {
    from_sokusen7: { x: GATE_EAST.x, y: GATE_EAST.y, facing: 'left' },
    from_sokozora: { x: GATE_NORTH.x, y: 1, facing: 'down' },
    from_sokusen9: { x: GATE_WEST.x, y: GATE_WEST.y, facing: 'right' },
  },
  townMap: { x: 0.5, y: 0.57 },
  rate: 1 / 12,
  encounters: {
    cave: [
      { species: 'dokumi', min: 28, max: 31, weight: 25 },
      { species: 'itoboshi', min: 28, max: 31, weight: 12 },
      { species: 'itoboshi', min: 29, max: 32, weight: 18, time: ['evening', 'night'] },
      { species: 'mowatake_mihate', min: 29, max: 31, weight: 15 },
      { species: 'kiraseki', min: 29, max: 32, weight: 12 },
      { species: 'kujiko', min: 29, max: 31, weight: 10, time: ['morning', 'day'] },
      { species: 'koumorigasa', min: 30, max: 32, weight: 10, time: ['night'] },
      { species: 'chikaboshi', min: 32, max: 33, weight: 3, time: ['night'] },
      // まだ わかい カワホリ（進化 27 の まえ。ミハテ図鑑の たね。クリア後 B で 足した）
      { species: 'kawahori', min: 25, max: 26, weight: 6 },
    ],
  },
};
