/**
 * ソコゾラの ちていこ（`sokozora_lake`。32×32。docs/v2/WORLD.md §4.11）と 湖の そこ（`sokozora_lake_bottom`。16×16）。
 *  - 町の ひがしの とおりみちから。湖を ぐるりと まわる きし。くらい（結晶の灯 2 つ）
 *  - きしの しるべいし（3）・つりびと・ふなびと・みずくみ（依頼 Q49）
 *  - 湖の まんなかの ふかい ふち（W）: もぐりめん（証 6）で 湖の そこへ。そこの 壁画（伝承 18）
 *  - 湖の 小島の 道具は うきぐ（証 2）で
 */
import type { MapDef, Script } from '../../types';
import { item, person, prop, sign } from '../hatenashi/common';
import { Grid } from '../hatenashi/grid';
import { CAVE_AMB, checkSurvey, CRYSTAL_GROUND, lampSet } from './common';
import { LAMP, LM, Q, SO } from './flags';

const M = 'sokozora_lake';
const MB = 'sokozora_lake_bottom';
export const LAKE_DIVE = { x: 17, y: 15 };
const MIZUKUMI = 'みずくみ';

export function lakeRows(): string[] {
  const g = new Grid(32, 32, 'X');
  g.ellipse(16, 16, 14, 13, 'c');
  g.ellipse(17, 15, 9, 8, '~');
  g.ellipse(17, 15, 3, 2, 'w');
  g.set(LAKE_DIVE.x, LAKE_DIVE.y, 'W');
  // 小島（うきぐで わたる）
  g.rect(23, 10, 2, 2, 'c');
  // 町への とおりみち（にし）
  g.rect(0, 15, 4, 2, 'c');
  for (const [x, y] of [[6, 7], [27, 21], [10, 27]]) g.set(x, y, 'o');
  return g.rows();
}

const LAMPS = lampSet([
  { flag: LAMP.lake[0], x: 5, y: 10 },
  { flag: LAMP.lake[1], x: 27, y: 24 },
], LAMP.lake);

const stoneScript: Script = async (s) => {
  await s.say('しるべいしだ。 てっぺんに\nそくずいんの しるしが ある。');
  if (s.flag(SO.st3)) return;
  await s.say('{player}は しるべいしに\nてを あてた。');
  s.sfx('confirm');
  await s.say('そくずちょうに ちていこが\nかきこまれた！');
  s.set(SO.st3);
  checkSurvey(s);
};

const mizukumiScript: Script = async (s) => {
  const q = s.quest(Q.q49);
  if (q === 'claimed') {
    await s.say('そこの え、 ふたつの そらの え\nだった んだね。 ふしぎだ ねえ。', MIZUKUMI);
    return;
  }
  await s.say('ちていこの みずは つめたくて\nおいしいの。 まちの みんなの のみみず よ。', MIZUKUMI);
  await s.say('まんなかの ふかい ふち、 そこに\nむかしの え が ある って いいつたえ。', MIZUKUMI);
};

export const SOKOZORA_LAKE: MapDef = {
  id: M, name: 'ソコゾラ ちていこ', theme: 'cave', area: 'undercity', battleBg: 'cave',
  bgm: 'mh_cavern',
  ambience: CAVE_AMB,
  groundTex: CRYSTAL_GROUND,
  rows: lakeRows(),
  darkness: {
    radius: 64, grow: 18, max: 140, depth: 0.88, stars: true,
    lamps: [
      ...LAMPS.lamps,
      // ひげの あかりの ような 湖の かすかな ひかり
      { x: 17, y: 15, r: 60, color: '#9ad8ff', small: true },
    ],
  },
  objects: [
    ...LAMPS.objs,
    sign(3, 13, 'ソコゾラ ちていこ\nまちの のみみずの みずうみ', { style: 'post', landmark: LM.chiteiko }),
    person(4, 18, 'oldwoman', { id: 'mizukumi', facing: 'right', script: mizukumiScript }),
    prop('barrel', 3, 19), prop('boat', 12, 21, { solid: false, text: 'ちいさな こぶね。\nひげの ひかる さかなを おうのに つかう。' }),
    prop('shirube_stone', 9, 26, { script: stoneScript }),
    { kind: 'trainer', x: 14, y: 26, trainer: 'mh_so_l_nagi', sprite: 'fisher', facing: 'up', sight: 2 },
    { kind: 'trainer', x: 22, y: 5, trainer: 'mh_so_l_suzu', sprite: 'sailor', facing: 'down', sight: 2 },
    item(M, 1, 24, 10, 'water_stone'),
    item(M, 2, 29, 16, 'drop_l', { hidden: true }),
    item(M, 3, 20, 28, 'dive_capsule', { count: 3 }),
    prop('crystal_cluster', 20, 4), prop('crystal_cluster', 9, 5), prop('crystal_cluster', 29, 12),
    sign(13, 7, 'みずの そこが あおく ひかっている。\nふかい ふちだ。', { style: 'none' }),
  ],
  warps: [
    { x: 0, y: 15, to: 'sokozora', tx: 57, ty: 29, entry: 'from_lake' },
    { x: 0, y: 16, to: 'sokozora', tx: 57, ty: 30, entry: 'from_lake' },
  ],
  entries: {
    from_town: { x: 1, y: 15, facing: 'right' },
    dive: { x: LAKE_DIVE.x, y: LAKE_DIVE.y, facing: 'down' },
  },
  dives: [{ x: LAKE_DIVE.x, y: LAKE_DIVE.y, to: MB, entry: 'drop' }],
  rate: 1 / 14,
  encounters: {
    cave: [
      { species: 'dokumi', min: 30, max: 33, weight: 30 },
      { species: 'itoboshi', min: 30, max: 33, weight: 25, time: ['evening', 'night'] },
      { species: 'kiraseki', min: 31, max: 34, weight: 20 },
      { species: 'mowatake_mihate', min: 30, max: 33, weight: 25 },
    ],
    water: [
      { species: 'pirihige', min: 32, max: 35, weight: 60 },
      { species: 'higeakari', min: 35, max: 37, weight: 15 },
      { species: 'higeakari', min: 35, max: 38, weight: 25, time: ['evening', 'night'] },
    ],
  },
};

// ------------------------------------------------------------ 湖の そこ（もぐりめん）
function bottomRows(): string[] {
  const g = new Grid(16, 16, 'X');
  g.rect(1, 2, 14, 12, 's');
  for (const [x, y] of [[3, 10], [12, 6], [2, 6], [13, 11], [10, 12]]) g.set(x, y, 'o');
  return g.rows();
}

/** 湖の そこの 壁画（伝承 18） */
const muralScript: Script = async (s) => {
  await s.say('いわの かべに ふるい え が\nほられて いる……。');
  await s.say('うえに ひとつの そら。\nしたにも ひとつの そら。');
  await s.say('ひだりに うねる きりの ぬし、\nみぎに かくばった きざみの ぬし。');
  await s.say('ふたつの ぬしは むかいあい、\nあいだに 1ぽんの みちが ある。');
  s.set(SO.mural);
  await s.landmark(LM.hekiga);
};

export const SOKOZORA_LAKE_BOTTOM: MapDef = {
  id: MB, name: 'ちていこの そこ', theme: 'cave', area: 'undercity', bgm: 'mh_cavern', underwater: true,
  rows: bottomRows(),
  objects: [
    prop('mural', 6, 2, { w: 2, h: 1, script: muralScript }),
    sign(5, 12, 'ひかりの さす ところで しらべると\nうきあがれる。', { style: 'post' }),
    item(MB, 1, 13, 3, 'revive_max'),
    item(MB, 2, 2, 12, 'pp_all', { hidden: true }),
    prop('crystal_cluster', 3, 3), prop('crystal_cluster', 12, 3),
  ],
  entries: { drop: { x: 8, y: 8, facing: 'down' } },
  dives: [{ x: 8, y: 8, to: M, entry: 'dive', up: true }],
};
