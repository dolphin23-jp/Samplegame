/**
 * かぜのぼりの どうじょう（`trial_itadaki`。28×32。docs/v2/WORLD.md §4.14・STORY.md §3.9 トウゲ）。
 * 雲の うえの 7 つの 台を とびだし台で とびうつる 試練。うえへ とぶ 台は 下に 雲しか ないので、のぼりかぜが いる。
 * のぼりかぜは 弟子（かぜばん）に かつと おこして くれる（MapDef.updrafts の flag ＝ trainer_<id>）。
 *   入口の 台 E ─ 左 L1（でし 1）→ 上 L2 ─┐
 *              └ 右 R1（でし 2）→ 上 R2 ─┴→ まんなか M（でし 3）→ 上 T（トウゲ）
 *  どの 台にも 下へ もどる 台が あり、とじこめられない（tests/amanofuchi.test.ts）。
 */
import type { GlideDef, MapDef, MapObj, Script, ScriptCtx, UpdraftDef } from '../../types';
import { CAST, talk } from '../cast';
import { prop, sign } from '../hatenashi/common';
import { Grid } from '../hatenashi/grid';
import { AM, BADGE_ITADAKI } from './flags';
import { HIGHLAND_GROUND, HIGHLAND_LOOK } from './look';

const TW = 28;
const TH = 32;
export const TRIAL_ENTRY = { x: 13, y: 29 };
export const TRIAL_TOUGE = { x: 13, y: 3 };
const GUIDE = 'どうじょうの あんない';

/** 台（x, y, w, h） */
export const ISLES = {
  T: { x: 9, y: 2, w: 10, h: 5 },
  L2: { x: 1, y: 13, w: 6, h: 6 },
  M: { x: 10, y: 13, w: 8, h: 6 },
  R2: { x: 21, y: 13, w: 6, h: 6 },
  L1: { x: 1, y: 24, w: 6, h: 6 },
  E: { x: 10, y: 24, w: 8, h: 6 },
  R1: { x: 21, y: 24, w: 6, h: 6 },
} as const;

const T1 = 'trainer_mh_tr_itadaki_1';
const T2 = 'trainer_mh_tr_itadaki_2';
const T3 = 'trainer_mh_tr_itadaki_3';

export const TRIAL_GLIDES: GlideDef[] = [
  { x: 10, y: 26, facing: 'left', tx: 6, ty: 26 },
  { x: 6, y: 27, facing: 'right', tx: 10, ty: 27 },
  { x: 17, y: 26, facing: 'right', tx: 21, ty: 26 },
  { x: 21, y: 27, facing: 'left', tx: 17, ty: 27 },
  // うえへ（のぼりかぜが いる）
  { x: 3, y: 24, facing: 'up', tx: 3, ty: 21 },
  { x: 24, y: 24, facing: 'up', tx: 24, ty: 21 },
  { x: 13, y: 13, facing: 'up', tx: 13, ty: 10 },
  // よこへ（まんなかへ）
  { x: 6, y: 15, facing: 'right', tx: 10, ty: 15 },
  { x: 21, y: 15, facing: 'left', tx: 17, ty: 15 },
  // したへ（もどる）
  { x: 3, y: 18, facing: 'down', tx: 3, ty: 24 },
  { x: 24, y: 18, facing: 'down', tx: 24, ty: 24 },
  { x: 13, y: 18, facing: 'down', tx: 13, ty: 24 },
  { x: 10, y: 6, facing: 'down', tx: 10, ty: 13 },
];

export const TRIAL_UPDRAFTS: UpdraftDef[] = [
  { x: 2, y: 20, w: 3, h: 3, lift: 4, flag: T1 },
  { x: 23, y: 20, w: 3, h: 3, lift: 4, flag: T2 },
  { x: 12, y: 9, w: 3, h: 3, lift: 4, flag: T3 },
];

function terrain(): string[] {
  const g = new Grid(TW, TH, 'C');
  g.rect(0, 0, TW, 2, 'X').rect(0, 0, 1, TH, 'X').rect(TW - 1, 0, 1, TH, 'X');
  for (const b of Object.values(ISLES)) g.rect(b.x, b.y, b.w, b.h, 'p');
  g.rect(13, 30, 2, 2, 'p');
  for (const p of TRIAL_GLIDES) g.set(p.x, p.y, 'G');
  return g.rows();
}

const guideScript: Script = async (s) => {
  if (s.flag(AM.trialGuide)) return;
  s.set(AM.trialGuide);
  await s.say('かぜのぼりの どうじょうへ ようこそ！', GUIDE);
  await s.say('うえへ とぶには したからの\nのぼりかぜが いるよ。', GUIDE);
  await s.say('かぜを おこすのは かぜばんの でし。\nしょうぶに かてば おこして くれる！', GUIDE);
  await s.say('いちばん うえで トウゲせんせいが\nまってるよ。', GUIDE);
};

async function hasBadge(s: ScriptCtx, id: string): Promise<boolean> {
  return s.ext(({ game }) => game.save.badges.includes(id));
}

const tougeScript: Script = async (s) => {
  if (s.flag(AM.trialDone)) {
    await talk(s, 'touge', 'にかっ', 'また とびに おいで！\nかぜは いつでも ふいてる！');
    if (await s.yesno('そとまで トウゲに\nあんない して もらいますか？')) await toOutside(s);
    return;
  }
  await talk(s, 'touge', 'にかっ', 'きたね！ ここまで とんで\nこれたなら もう いちにんまえ だ！');
  await talk(s, 'touge', 'むすっ', 'あたしは うそが きらい。\nだから ちずも うそが ない のが いい。');
  if (await hasBadge(s, 'mb_kooriana')) await talk(s, 'touge', 'にかっ', 'ザラメの あかしも あるね！\nあの こ、 げんき だった？');
  await talk(s, 'touge', 'きあい', 'イタダキの しるべもり トウゲ！\nはしって、 とんで、 なぐる！ いくよ！');
  if (!(await s.battle('mh_leader_touge'))) return;
  await talk(s, 'touge', 'おおわらい', 'あっはっは！ まけた まけた！\nあんたの {sp:lead}、 いい めを してる！');
  await talk(s, 'touge', 'にかっ', 'ちず、 みせて ごらん。');
  await s.say('{player}は そくずちょうを\nトウゲに みせた。');
  await talk(s, 'touge', 'なみだ', 'くもの うみ、 うきいわの みち、\nいただきの とうの かげ……');
  await talk(s, 'touge', 'なみだ', 'うそ ひとつ ない ちずだ。\n…… なんだか なけて くるね。');
  await talk(s, 'touge', 'にかっ', 'イタダキの しるべもりと して、\nこの ちずを みとめる！');
  await s.badge(BADGE_ITADAKI);
  await s.say('{player}は トウゲから\nいただきの あかしを もらった！');
  await talk(s, 'touge', 'にかっ', 'それと これ！ かくとうの わざの\nまきもの だ。');
  await s.give('tm_fighting');
  await talk(s, 'touge', 'にかっ', 'なぐりながら いきを ととのえる わざ。\nながい たびには もって こい！');
  await talk(s, 'touge', 'むすっ', '…… そとで だれか まってたよ。\nにもつを かかえてた。');
  s.set(AM.trialDone);
  await talk(s, 'touge', 'にかっ', 'そとまで おくるよ！\nつかまりな！');
  await toOutside(s);
};

/** トウゲが ほで そとまで はこぶ（かえりに 台を とびなおさなくて いい） */
async function toOutside(s: ScriptCtx): Promise<void> {
  await s.fadeOut(16);
  await s.warp('itadaki', 20, 9, 'down');
  await s.fadeIn(16);
}

function objects(): MapObj[] {
  return [
    { kind: 'npc', id: 'touge_tr', x: TRIAL_TOUGE.x, y: TRIAL_TOUGE.y, sprite: CAST.touge.char, facing: 'down', move: 'still', script: tougeScript },
    sign(15, 28, 'かぜのぼりの どうじょう\n「はしって、 とんで、 なぐる！」'),
    { kind: 'trigger', x: TRIAL_ENTRY.x, y: TRIAL_ENTRY.y - 1, w: 1, h: 1, hideIf: AM.trialGuide, script: guideScript },
    { kind: 'npc', x: 11, y: 28, sprite: 'boy', facing: 'right', move: 'still', script: async (s) => {
      await s.say('かぜの すじが みえる だいから\nうえへ とべるよ。', GUIDE);
      await s.say('かぜが ないときは かぜばんの でしに\nかって おこして もらおう！', GUIDE);
    } },
    prop('windsock', 16, 2), prop('glider_rack', 9, 2, { w: 2 }), prop('windmill_small', 1, 13), prop('windmill_small', 26, 13),
    // かぜばんの でし（かつと のぼりかぜが ふく）
    { kind: 'trainer', x: 2, y: 27, trainer: 'mh_tr_itadaki_1', sprite: 'boy', facing: 'up', sight: 2 },
    { kind: 'trainer', x: 25, y: 27, trainer: 'mh_tr_itadaki_2', sprite: 'lass', facing: 'up', sight: 2 },
    { kind: 'trainer', x: 15, y: 14, trainer: 'mh_tr_itadaki_3', sprite: 'ace_m', facing: 'left', sight: 2 },
  ];
}

export const TRIAL_ITADAKI: MapDef = {
  id: 'trial_itadaki', name: 'かぜのぼりの どうじょう', theme: 'highland', bgm: 'mh_trial', battleBg: 'mountain', noRide: true,
  ambience: { id: 'wind_plains', volume: 0.5 },
  rows: terrain(),
  objects: objects(),
  groundTex: HIGHLAND_GROUND,
  look: HIGHLAND_LOOK,
  glides: TRIAL_GLIDES,
  updrafts: TRIAL_UPDRAFTS,
  warps: [
    { x: 13, y: TH - 1, to: 'itadaki', tx: 20, ty: 9, entry: 'from_trial' },
    { x: 14, y: TH - 1, to: 'itadaki', tx: 20, ty: 9, entry: 'from_trial' },
  ],
  entries: { from_itadaki: { x: TRIAL_ENTRY.x, y: TRIAL_ENTRY.y, facing: 'up' } },
};

export const TRIAL_SIZE = { w: TW, h: TH };
