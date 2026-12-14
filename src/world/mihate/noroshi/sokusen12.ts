/**
 * 12ばん そくせん きりの とうげ（`sokusen12`。40×72。docs/v2/WORLD.md §4.12・STORY.md §5.5）。
 * ヨツツジの きたの もん（みなみ）から 霧の うみの まち ノロシ（きた）へ。高原の くさはらを つづら折りに のぼる。
 *  - だんの かべ（いわ 2 だん）の まんなかは とびおりる だんさ（v。かえりの ちかみち）
 *  - ひがしの かべに つた（よじのぼり）で のぼる くぼみ（道具）、にしの くぼみは ひびの いわ（いわわりづち）の おく（道具）
 *  - 3 だんめの うえに とびだし台（かざうけ）。2 だんめへ ひとっとび
 *  - いちばん うえの くさはらは いつも まよい霧（はりばこで ぬける。mh_no_pass_fog）。ぬけると みはらしと いしぶみ
 */
import type { FogDef, MapDef, MapObj, Script } from '../../types';
import { item, person, prop, sign } from '../hatenashi/common';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { LMN, NO } from './flags';

const W = 40;
const H = 72;
const M = 'sokusen12';

/** だんの かべ（y）と、つづら折りの 口（x） */
const WALLS: [number, number][] = [[57, 30], [45, 9], [33, 28]];

/** とうげの まよい霧（いつも ある。はりばこの はりが 道を さす） */
export const PASS_FOG = { x: 2, y: 7, w: 36, h: 14 };
export const PASS_FOG_START = { x: 19, y: 20 };
export const PASS_FOG_ROUTE = 'uu' + 'lllll' + 'uuu' + 'rrrrrrrrrr' + 'uuu' + 'lllllll' + 'uuuu' + 'rr' + 'u';
/** みなみの 入口（霧の 下）と きたの 出口（霧の 上） */
const PASS_FOG_BACK = { x: 19, y: 22, facing: 'up' as const };
const PASS_FOG_BACK2 = { x: 19, y: 5, facing: 'down' as const };

function terrain(): string[] {
  const g = new Grid(W, H, '.');
  g.paint(',', (x, y) => smooth(x, y, 5, 1201) > 0.55);
  g.paint('g', (x, y) => smooth(x, y, 4, 1202) > 0.68);
  g.paint('*', (x, y) => noise(x, y, 1203) > 0.975, '.,');
  // ふちの いわやま と 木
  g.paint('o', (x, y) => {
    const d = Math.min(x, W - 1 - x);
    return d < 2 || (d < 3 && smooth(x, y, 3, 1204) > 0.5);
  });
  g.paint('T', (x, y) => (x < 4 || x > 35) && noise(x, y, 1205) > 0.6, '.,g');
  g.rect(0, 70, W, 2, 'o').rect(0, 0, W, 2, 'o');
  // だんの かべ。口は 2 マス。まんなかは とびおりる だんさ
  for (const [y, gap] of WALLS) {
    g.rect(2, y - 1, 36, 2, 'o');
    g.rect(14, y - 1, 12, 1, 'g').rect(14, y, 12, 1, 'v');
    g.rect(gap, y - 1, 2, 2, '=');
  }
  // くさむら（だんごと）
  g.ellipse(10, 64, 5, 3, '"', '.,g*').ellipse(27, 66, 4, 2, '"', '.,g*');
  g.ellipse(22, 52, 6, 2, '"', '.,g*');
  g.ellipse(20, 41, 5, 2, '"', '.,g*').ellipse(32, 36, 3, 2, '"', '.,g*');
  g.ellipse(12, 28, 5, 2, '"', '.,g*').ellipse(31, 24, 3, 2, '"', '.,g*');
  // つづら折りの みち
  g.path([[19, 71], [19, 62], [30, 62], [30, 50], [9, 50], [9, 38], [28, 38], [28, 26], [19, 26], [19, 21]], '=', 2);
  // ひがしの くぼみ（2 だんめの かべの うえ。つたで のぼる。おりる ときは だんさ）
  g.rect(32, 39, 6, 1, 'o').rect(32, 40, 1, 4, 'o');
  g.rect(33, 40, 4, 4, '.');
  g.set(34, 44, 'Z').set(34, 45, 'Z');
  g.set(36, 44, 'g').set(36, 45, 'v');
  // にしの くぼみ（ひびの いわの おく。2 だんめの かべの した）
  g.rect(2, 46, 1, 4, 'o').rect(7, 46, 1, 4, 'o').rect(2, 49, 6, 1, 'o');
  g.rect(3, 46, 4, 3, '.');
  g.set(5, 49, 'k');
  // とびだし台（3 だんめの うえの ひがし）
  g.set(33, 27, 'G');
  // 霧の くさはら（みちは 霧の なか には かかない）
  g.rect(PASS_FOG.x, PASS_FOG.y, PASS_FOG.w, PASS_FOG.h, '.', '=g*');
  g.paint('o', (x, y) => y >= PASS_FOG.y && y < PASS_FOG.y + PASS_FOG.h && x > 3 && x < 36 && noise(x, y, 1206) > 0.93);
  // 霧の 正しい みちの 上は あける
  let x = PASS_FOG_START.x;
  let y = PASS_FOG_START.y;
  const step: Record<string, [number, number]> = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
  g.set(x, y, ',');
  for (const c of PASS_FOG_ROUTE) { x += step[c][0]; y += step[c][1]; g.set(x, y, ','); }
  // とうげの いただき（霧の うえ）と ノロシへ くだる みち
  g.rect(3, 2, 34, 5, '.', 'oT"g,*');
  g.path([[19, 6], [19, 0]], '=', 2);
  g.rect(19, 0, 2, 2, '=');
  return g.rows();
}

// ------------------------------------------------------------ めじるし・人
const tougeStone: Script = async (s) => {
  await s.say('きりの とうげの いしぶみ。\n『ここより きた のろしの さと』');
  await s.say('うらに ちいさく ほって ある。');
  await s.say('『きりは みちを かくす。\nひが みちを ひく』');
  await s.landmark(LMN.touge);
};

const passView: Script = async (s) => {
  await s.say('とうげの みはらし。\nきたに しろい うみが ひろがっている。');
  await s.say('…… みずの うみ じゃない。\nぜんぶ きりだ。');
  await s.say('きりの うみの ふちに\nのろしだいの とうが みえる。');
  s.set(NO.passView);
  await s.landmark(LMN.passView);
};

const fogHint: Script = async (s) => {
  const n = 'とうげの ばあさん';
  await s.say('この さきの くさはらは いつも\nきりが かかって おる。', n);
  await s.say('はりばこの はりの さす ほうへ\nあるけば ぬけられる よ。', n);
};

function objects(): MapObj[] {
  return [
    sign(22, 68, 'きりの とうげ\nきた ノロシ ・ みなみ ヨツツジ'),
    sign(22, 23, 'この さき まよいぎり。\nはりばこを わすれずに。'),
    prop('stone_tablet', 23, 3, { script: tougeStone }),
    prop('sign_board', 14, 3, { script: passView }),
    prop('lone_tree', 9, 4),
    prop('big_rock', 29, 4),
    prop('campfire', 14, 23), prop('firewood', 13, 23),
    // 人
    person(16, 23, 'oldwoman', { facing: 'right', script: fogHint }),
    person(23, 67, 'hiker', { facing: 'left', text: 'ノロシの のろしだいは\nよるに なると ひが はいるんだ。' }),
    // トレーナー（道の そば。よけて とおれる）
    { kind: 'trainer', x: 25, y: 60, trainer: 'mh_s12_iwao', sprite: 'hiker', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 20, y: 48, trainer: 'mh_s12_kazane', sprite: 'mh_glider', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 14, y: 36, trainer: 'mh_s12_tsumugi', sprite: 'mh_merchant', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 24, y: 24, trainer: 'mh_s12_sen', sprite: 'mh_apprentice_m', facing: 'down', sight: 2 },
    // 道具
    item(M, 1, 35, 41, 'pp_spring'),
    item(M, 2, 4, 47, 'revive_max'),
    item(M, 3, 12, 64, 'high_capsule', { count: 2 }),
    item(M, 4, 33, 58, 'drop_l', { hidden: true }),
    item(M, 5, 7, 3, 'cure_all', { hidden: true }),
    item(M, 6, 15, 17, 'repel_l'),
  ];
}

const FOGS: FogDef[] = [{
  ...PASS_FOG, start: PASS_FOG_START, route: PASS_FOG_ROUTE, slack: 1,
  back: PASS_FOG_BACK, back2: PASS_FOG_BACK2, needle: 'harikobako',
  lost: ['…… きりの なかで ぐるりと まわり、\nもとの ところに もどされた。'],
  first: { flag: NO.passFogLost, text: ['はりばこの はりが ゆれている。\nはりの さす ほうへ あるいて みよう。'] },
}];

export const SOKUSEN12: MapDef = {
  id: M, name: 'きりの とうげ', theme: 'mountain', area: 'highland', battleBg: 'mountain',
  // MUSIC.md「4 回目」: 第3幕の 道の 曲（mh_route_c）は まだ ないので 高原の 曲
  bgm: 'mh_highland',
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'wind_plains', volume: 0.6 }],
  townMap: { x: 0.49, y: 0.33 },
  rows: terrain(),
  objects: objects(),
  warps: [
    { x: 19, y: H - 1, to: 'yotsutsuji', tx: 29, ty: 1, entry: 'from_sokusen12' },
    { x: 20, y: H - 1, to: 'yotsutsuji', tx: 30, ty: 1, entry: 'from_sokusen12' },
    { x: 19, y: 0, to: 'noroshi', tx: 28, ty: 50, entry: 'from_sokusen12' },
    { x: 20, y: 0, to: 'noroshi', tx: 29, ty: 50, entry: 'from_sokusen12' },
  ],
  entries: {
    from_yotsutsuji: { x: 19, y: H - 2, facing: 'up' },
    from_noroshi: { x: 19, y: 1, facing: 'down' },
  },
  glides: [{ x: 33, y: 27, facing: 'down', tx: 33, ty: 35 }],
  fogs: FOGS,
  encounters: {
    grass: [
      { species: 'hakuunseki', min: 40, max: 44, weight: 25 },
      { species: 'agehibari', min: 40, max: 43, weight: 20, time: ['morning', 'day'] },
      { species: 'mineoroshi', min: 42, max: 45, weight: 12, time: ['morning', 'evening'] },
      { species: 'takaneko', min: 40, max: 42, weight: 12 },
      { species: 'fuwaishi', min: 40, max: 42, weight: 12 },
      { species: 'kiriga', min: 41, max: 44, weight: 18, time: ['evening', 'night'] },
      { species: 'kiriga', min: 42, max: 45, weight: 20, weather: ['fog'] },
      { species: 'moyamushi', min: 40, max: 42, weight: 10, weather: ['fog', 'rain'] },
      { species: 'sorautai', min: 44, max: 46, weight: 4 },
    ],
  },
};
