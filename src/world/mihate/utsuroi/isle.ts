/**
 * うつろいじま（`utsuroi_isle`。24×24。docs/v2/WORLD.md §4.13・FEATURES.md §15）。クリア後（mh_game_clear）に ミシラズの うみの
 * みなみの きりが はれて 行ける（おしもどしは mishirazu/sea.ts）。きたの がけに うつろいの いせきの いりぐち。
 *  - うけつけ（いせきの もんの まえ）: きょうの いせき／うつろう いせき と、もちこみ／げんちちょうたつ を えらんで 入る
 *  - いせきもり（あんない・かせきを よみがえらせる）・かけらの こうかんや・きろくの いた
 * 探検から もどると うけつけの まえ（ISLE_SPOT）に 立つ。できごとは flow.ts（動的 import）。
 */
import type { MapDef, Script } from '../../types';
import { prop, sign } from '../hatenashi/common';
import { Grid } from '../hatenashi/grid';
import { AMB, AREA, BLACK_SAND, MAP } from '../mishirazu/common';

/** 探検から もどる 場所（うけつけの まえ）と、全滅の もどり先 */
export const ISLE_SPOT = { x: 12, y: 11, facing: 'up' as const };
/** うけつけ・いせきもり・こうかんや */
export const DESK = { x: 12, y: 10 };
export const GUIDE = { x: 7, y: 13 };
export const TRADER = { x: 17, y: 13 };
export const BOARD = { x: 15, y: 10 };
/** かぜのはねで ついた 場所（ふなつきの うえ） */
export const ISLE_FLY = { x: 12, y: 19 };

const flow = () => import('./flow');
const desk: Script = async (s) => (await flow()).deskScript(s);
const guide: Script = async (s) => (await flow()).guideScript(s);
const trader: Script = async (s) => (await flow()).traderScript(s);
const board: Script = async (s) => (await flow()).boardScript(s);
const enter: Script = async (s) => (await flow()).isleEnter(s);

const rows = (() => {
  const g = new Grid(24, 24, '~');
  g.ellipse(12, 12, 10, 10, 's');
  g.ellipse(12, 11, 8, 7, 'g');
  // きたの がけ（いせきの いりぐち）
  g.rect(7, 2, 10, 5, 'X');
  g.rect(12, 21, 1, 3, 'b');
  return g.rows();
})();

export const UTSUROI_ISLE: MapDef = {
  id: MAP.utsuroi, name: 'うつろいじま', theme: 'fog_sea', bgm: 'mh_fogsea', bgmNight: 'mh_fogsea_night', area: AREA, battleBg: 'ruins',
  ambience: AMB,
  groundTex: BLACK_SAND,
  rows,
  objects: [
    // いせきの もん（はいるのは うけつけで）
    prop('rock_arch', 11, 7, { w: 2, text: 'ふるい いしの もん。 おくで かべが\nゆっくりと うごく おとが する……。' }),
    prop('statue', 9, 7, { text: 'すりへった いしの ぞう。\nかおが どちらを むいて いるのか わからない。' }),
    prop('statue', 14, 7, { text: 'すりへった いしの ぞう。\nあしもとに「ときが うつろう ところ」と ある。' }),
    { kind: 'npc', id: 'ut_desk', x: DESK.x, y: DESK.y, sprite: 'scientist', facing: 'down', move: 'still', script: desk },
    { kind: 'npc', id: 'ut_guide', x: GUIDE.x, y: GUIDE.y, sprite: 'oldman', facing: 'right', move: 'look', script: guide },
    { kind: 'npc', id: 'ut_trader', x: TRADER.x, y: TRADER.y, sprite: 'worker', facing: 'left', move: 'look', script: trader },
    prop('sign_board', BOARD.x, BOARD.y, { script: board }),
    prop('survey_tent', 4, 10, { w: 2, text: 'そくずいんの やえいの テント。\nいせきの きろくが つんである。' }),
    prop('campfire', 7, 16, { solid: false }),
    prop('crate', 18, 11), prop('crate', 19, 12), prop('barrel', 18, 15),
    prop('ruin_broken', 5, 7), prop('ruin_block', 18, 7), prop('stone_tablet', 4, 14, { text: '「ときが うつろう ところ」と\nだけ よめる。' }),
    sign(14, 18, 'うつろいじま\nきたの もん： うつろいの いせき', { style: 'post' }),
  ],
  warps: [{ x: 12, y: 23, to: MAP.sea, tx: 0, ty: 0, entry: 'from_utsuroi' }],
  entries: { from_sea: { x: 12, y: 21, facing: 'up' }, from_ruins: { ...ISLE_SPOT } },
  onEnter: enter,
  // かぜのはねで とべる（クリアの あとに 1 ど 来てから）。地図では ミシラズの うみの みなみ
  fly: { ...ISLE_FLY },
  townMap: { x: 0.12, y: 0.29 },
  mapIf: 'mh_game_clear',
};
