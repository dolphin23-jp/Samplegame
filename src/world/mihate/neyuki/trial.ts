/**
 * こおりあなの しれん（`trial_shirakaba`。28×28 の こおった いけ。docs/v2/WORLD.md §4.10・STORY.md §3.9）。
 * 謎は「すべる こおり」: こおりの 上では とまる まで すべる。いわ・ゆきだまりで とまり、つりあなに おちると 入口へ もどる。
 *  入口（下）→ 1だんめの いけ → ゆきの とおりみち（西）→ 2だんめ → とおりみち（東）→ 3だんめ → てっぺん（ザラメ）
 *  どの だんも いわと ゆきだまりを つたえば とどく（tests/neyuki.test.ts で とけることを たしかめる）。
 *  あなに おちたら 入口から やりなおし（いけの すがたは かわらないので なんどでも ためせる）。
 */
import type { MapDef, MapObj, Script, ScriptCtx } from '../../types';
import { CAST, talk } from '../cast';
import { prop, sign } from '../hatenashi/common';
import { BADGE_KOORI, NF } from './flags';

const TW = 28;
const TH = 28;
export const TRIAL_ENTRY = { x: 13, y: 26 };
export const TRIAL_ZARAME = { x: 13, y: 1 };
const GUIDE = 'しれんの あんない';

/** いけの すがた（i こおり・n ゆき（とまる）・o いわ・X かべ） */
export const TRIAL_ROWS: string[] = [
  'XXXXXXXXXXXXXXXXXXXXXXXXXXXX',
  'XXXXXXXXXXXnnnnnnXXXXXXXXXXX',
  'XXiiiiiiiiiiiiiiiiiioiiiiiXX',
  'XXiiiiiiiiiniiiioiiiiiioiiXX',
  'XXiiiiiiiiiiiiiiiiiiiiiiiiXX',
  'XXiiiiiiiioiiiiiiiiiiiiiiiXX',
  'XXiiiiiiiiiiiiiiiiiiiiiiioXX',
  'XXiiiiiiiiiioiioiiiiiiiiiiXX',
  'XXXXXXXXXXXXXXXXXXXXnnXXXXXX',
  'XXXXXXXXXXXXXXXXXXXXnXXXXXXX',
  'XXiiiiiiiiiiiiiiiiioiiiiiiXX',
  'XXiiiiniiiiiiiiiiiiiiiiiiiXX',
  'XXiiiiiiiiiiiiiiiiiiiiiiiiXX',
  'XXiiiiiiiiiiiiioiiiiiiiiiiXX',
  'XXiiiiiiiioiiiiiiiiioiiiiiXX',
  'XXiiiiiioiiiiiiioiiiiiiiioXX',
  'XXXXXnnXXXXXXXXXXXXXXXXXXXXX',
  'XXXXXnXXXXXXXXXXXXXXXXXXXXXX',
  'XXiiiiioiiiiiiiiiiiiiiiiiiXX',
  'XXiiiiiiiiiiiiiiiiioiiiiiiXX',
  'XXioiiiiiiiiiioiiiiiiiiiiiXX',
  'XXiiiniiiiiiiiiiiiiiiiiiiiXX',
  'XXiiiiiioiiiiiiiiiiiiiioiiXX',
  'XXiiiiiiiiiiiiiiiiiiiiiiiiXX',
  'XXXXXXXXXXnnnnnnnXXXXXXXXXXX',
  'XXXXXXXXXXnnnnnnnXXXXXXXXXXX',
  'XXXXXXXXXXnnnnnnnXXXXXXXXXXX',
  'XXXXXXXXXXXXXnXXXXXXXXXXXXXX',
];

/** つりあな（おちると 入口へ もどる）。1だんめ・2だんめ・3だんめ */
export const TRIAL_HOLES: [number, number][] = [
  [13, 20], [9, 21], [16, 22], [11, 19], [21, 21],
  [2, 13], [4, 11], [7, 11], [7, 15], [25, 11],
  [2, 5], [4, 3], [8, 7], [16, 4], [21, 7],
];

const holeScript: Script = async (s) => {
  s.sfx('splash');
  await s.say('つりあなに はまった！\nつめたい！');
  await s.fadeOut(12);
  await s.warp('trial_shirakaba', TRIAL_ENTRY.x, TRIAL_ENTRY.y, 'up');
  await s.fadeIn(12);
  await s.say('……いりぐちまで もどって きた。');
};

const guideScript: Script = async (s) => {
  if (s.flag(NF.trialGuide)) return;
  s.set(NF.trialGuide);
  await s.say('こおりあなの しれんへ ようこそ。', GUIDE);
  await s.say('こおりの うえでは とまれないよ。\nいわか ゆきだまりに ぶつかる まで すべる。', GUIDE);
  await s.say('つりあなに おちたら ここから\nやりなおし。 あせらず いこう。', GUIDE);
  await s.say('いちばん おくで ザラメさんが\nまってるよ。', GUIDE);
};

async function hasBadge(s: ScriptCtx, id: string): Promise<boolean> {
  return s.ext(({ game }) => game.save.badges.includes(id));
}

const zarameScript: Script = async (s) => {
  if (s.flag(NF.trialDone)) {
    await talk(s, 'zarame', 'うれしい', '……また すべりに おいで。\nこおりは まってて くれる。');
    if (await s.yesno('そとまで ザラメに\nあんない して もらいますか？')) await toOutside(s);
    return;
  }
  await talk(s, 'zarame', 'むひょうじょう', '……きた。\nすべって、 とまって、 ここまで。');
  await talk(s, 'zarame', 'むひょうじょう', 'こおりの うえでは\nいきたい ほうへ いけない。');
  await talk(s, 'zarame', 'むひょうじょう', 'だから とまる ばしょを\nさきに みる。 じいちゃんの おしえ。');
  if (s.badges() >= 5 && await hasBadge(s, 'mb_hoshizoko')) {
    await talk(s, 'zarame', 'あまいもの', '……ほしぞこの あかし。\nあそこの あまい みず、 すき。');
  }
  await talk(s, 'zarame', 'きりっ', 'ネユキの しるべもり ザラメ。\nとまる ばしょを まちがえないで。');
  if (!(await s.battle('mh_leader_zarame'))) return;
  await talk(s, 'zarame', 'びっくり', '……まけた。\nあなたの {sp:lead}、 ぜんぜん すべらない。');
  await talk(s, 'zarame', 'むひょうじょう', 'ちず、 みせて。');
  await s.say('{player}は そくずちょうを\nザラメに みせた。');
  await talk(s, 'zarame', 'むひょうじょう', 'しらかばみち、 こおりがわ、\nみずうみの しま…… ちゃんと ある。');
  await talk(s, 'zarame', 'うれしい', 'ネユキの しるべもりと して、\nこの ちずを みとめる。');
  await s.badge(BADGE_KOORI);
  await s.say('{player}は ザラメから\nこおりあなの あかしを もらった！');
  await talk(s, 'zarame', 'むひょうじょう', 'それと、 これ。\nこおりの わざの まきもの。');
  await s.give('tm_ice');
  await talk(s, 'zarame', 'むひょうじょう', 'つめたい ひかりを うつ わざ。\nあいての あしを とめる ことも ある。');
  await talk(s, 'zarame', 'ふあん', '……そとで だれか まってた。\nにもつ、 おもそう だった。');
  s.set(NF.trialDone);
  await talk(s, 'zarame', 'むひょうじょう', 'そとまで あんない する。\nこおりの ふちを あるけば すぐ。');
  await toOutside(s);
};

/** ザラメの あんないで しれんの そとへ（こおりの ふちの ぬけみち。かえりに つり穴を つかわなくて いい） */
async function toOutside(s: ScriptCtx): Promise<void> {
  await s.fadeOut(16);
  await s.warp('shirakaba', 20, 9, 'down');
  await s.fadeIn(16);
}

function holes(): MapObj[] {
  const out: MapObj[] = [];
  for (const [x, y] of TRIAL_HOLES) {
    out.push({ kind: 'decor', x, y, sprite: 'ice_hole' });
    out.push({ kind: 'trigger', x, y, w: 1, h: 1, script: holeScript });
  }
  return out;
}

export const TRIAL_SHIRAKABA: MapDef = {
  id: 'trial_shirakaba', name: 'こおりあなの しれん', theme: 'snow', bgm: 'mh_trial', battleBg: 'snow', noRide: true,
  ambience: { id: 'wind_plains', volume: 0.4 },
  rows: TRIAL_ROWS,
  objects: [
    { kind: 'npc', id: 'zarame_tr', x: TRIAL_ZARAME.x, y: TRIAL_ZARAME.y, sprite: CAST.zarame.char, facing: 'down', move: 'still', script: zarameScript },
    sign(15, 25, 'こおりあなの しれん\nしるべもり ザラメ「とまる ばしょを さきに みる」'),
    prop('snow_lantern', 16, 1), prop('sled', 10, 24),
    ...holes(),
    // 入口
    { kind: 'npc', x: 11, y: 25, sprite: 'skier', facing: 'right', move: 'still', script: async (s) => {
      await s.say('いわと ゆきだまりが とまる ばしょ。\nあなは さけて すべろう。', GUIDE);
      await s.say('すべる まえに とまる ばしょを\nたしかめるのが こつ だよ。', GUIDE);
    } },
    { kind: 'trigger', x: TRIAL_ENTRY.x, y: TRIAL_ENTRY.y - 1, w: 1, h: 1, hideIf: NF.trialGuide, script: guideScript },
    // しるべの でし（ゆきの とおりみちに 立つ。よこを すべって ぬければ さけられる）
    { kind: 'trainer', x: 16, y: 24, trainer: 'mh_tr_shirakaba_1', sprite: 'fisher', facing: 'left', sight: 2 },
    { kind: 'trainer', x: 6, y: 16, trainer: 'mh_tr_shirakaba_2', sprite: 'skier', facing: 'left', sight: 1 },
    { kind: 'trainer', x: 21, y: 8, trainer: 'mh_tr_shirakaba_3', sprite: 'ace_m', facing: 'left', sight: 1 },
  ],
  warps: [{ x: TRIAL_ENTRY.x, y: TH - 1, to: 'shirakaba', tx: 20, ty: 9, entry: 'from_trial' }],
  entries: { from_shirakaba: { x: TRIAL_ENTRY.x, y: TRIAL_ENTRY.y, facing: 'up' } },
};

export const TRIAL_SIZE = { w: TW, h: TH };
