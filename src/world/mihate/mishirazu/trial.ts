/**
 * おとぎの にわ（`trial_mitsuke`。28×28。オトギの 試練。docs/v2/WORLD.md §4.13・STORY.md §3.9）。
 * 3 つの おはなしの にわ（下から 1・2・3）は どれも まよい霧（FogDef。はりは ささない）。
 * にわの 入口の おはなしの いた が「まいごの こが あるいた みち」を ことばで おしえる。
 * その とおりに あるけば ぬけられ、はずれると にわの 入口へ もどされる。
 * にわの あいだの いけがきの すきまに 弟子が 1 人ずつ。いちばん おくの いずみの そばで オトギ。
 */
import type { FogDef, MapDef, Script } from '../../types';
import { CAST, talk } from '../cast';
import { prop, sign } from '../hatenashi/common';
import { Grid } from '../hatenashi/grid';
import { AMB, AREA, MAP } from './common';
import { BADGE_OTOGI, MI } from './flags';

const M = MAP.trial;
export const TRIAL_ENTRY = { x: 13, y: 26 };
export const OTOGI = { x: 13, y: 2 };
/** いけがきの すきま（にわ 1 → 2 → 3 → オトギ） */
export const GAPS = [{ x: 13, y: 18 }, { x: 13, y: 11 }, { x: 13, y: 4 }] as const;
/** 弟子（すきまの となりで すきまを むいて 立つ） */
export const DISCIPLES = [
  { x: 12, y: 18, trainer: 'mh_tr_mitsuke_1', sprite: 'oldwoman', facing: 'right' },
  { x: 14, y: 11, trainer: 'mh_tr_mitsuke_2', sprite: 'lass', facing: 'left' },
  { x: 12, y: 4, trainer: 'mh_tr_mitsuke_3', sprite: 'mystic', facing: 'right' },
] as const;

/** おはなしの にわ（start から route。おはなしの いたの ことばと おなじ） */
export const GARDENS = [
  { flag: MI.garden1, rect: { x: 4, y: 19, w: 20, h: 6 }, start: { x: 13, y: 24 }, route: 'u' + 'lllll' + 'uu' + 'rrrrrrrrr' + 'uu' + 'llll',
    back: { x: 13, y: 25 },
    tale: [
      'むかし むかし、 まいごの こが\nきりの にわへ まよいこんだ。',
      'こは うえへ ひとつ、 ひだりへ いつつ、\nうえへ ふたつ あるいた。',
      'それから みぎへ ここのつ、\nうえへ ふたつ、 ひだりへ よっつ。',
      'すると いけがきの すきまが\nみえた とさ。',
    ] },
  { flag: MI.garden2, rect: { x: 4, y: 12, w: 20, h: 6 }, start: { x: 13, y: 17 }, route: 'u' + 'rrrrrr' + 'uuu' + 'llllllllll' + 'u' + 'rrrr',
    back: { x: 13, y: 18 },
    tale: [
      'つぎの にわで まいごの こは\nうえへ ひとつ、 みぎへ むっつ。',
      'うえへ みっつ のぼって、\nひだりへ とお（10）も あるいた。',
      'くたびれた こは うえへ ひとつ、\nさいごに みぎへ よっつ。',
    ] },
  { flag: MI.garden3, rect: { x: 4, y: 5, w: 20, h: 6 }, start: { x: 13, y: 10 }, route: 'llll' + 'uu' + 'rrrrrrrr' + 'uu' + 'lll' + 'u' + 'l',
    back: { x: 13, y: 11 },
    tale: [
      'さいごの にわ。 まいごの こは\nひだりへ よっつ、 うえへ ふたつ。',
      'みぎへ やっつ はしって、\nうえへ ふたつ。',
      'ひだりへ みっつ、 うえへ ひとつ、\nひだりへ ひとつ。 うちに ついた とさ。',
    ] },
] as const;

function rows(): string[] {
  const g = new Grid(28, 28, 'X');
  g.rect(3, 1, 22, 26, 'T');
  g.rect(4, 1, 20, 3, '.');
  for (const gd of GARDENS) g.rect(gd.rect.x, gd.rect.y, gd.rect.w, gd.rect.h, '.');
  g.paint('*', (x, y) => (x * 7 + y * 3) % 11 === 0, '.');
  // すきまは 1 マス。弟子の 立つ マスだけ わきを ひらく（よけて とおれない）
  for (const gp of GAPS) g.set(gp.x, gp.y, '.');
  for (const d of DISCIPLES) g.set(d.x, d.y, '.');
  g.rect(12, 25, 3, 3, '.');
  g.rect(TRIAL_ENTRY.x, 27, 1, 1, 'm');
  // いずみ
  g.ellipse(18, 2, 2, 1, '~');
  return g.rows();
}

const LOST = ['…… きりが ぐるりと うずまき、\nにわの いりぐちに もどされた。'];

export const FOGS: FogDef[] = GARDENS.map((gd) => ({
  ...gd.rect, start: gd.start, route: gd.route, slack: 0,
  back: { ...gd.back, facing: 'up' as const },
  lost: [...LOST, 'おはなしの いたを もう いちど\nよんで みよう。'],
}));

function taleScript(i: number): Script {
  return async (s) => {
    await s.say('おはなしの いた。 きりの なかの\nまいごの こ の はなしが かいて ある。');
    for (const l of GARDENS[i].tale) await s.say(l);
  };
}

/** いけがきの すきまを ぬけた（にわの おはなしを とおりきった） */
function passScript(i: number): Script {
  return async (s) => {
    if (s.flag(GARDENS[i].flag)) return;
    s.set(GARDENS[i].flag);
    await s.say('きりが うしろで そっと とじた。\nおはなしの ページを ひとつ めくった。');
  };
}

const guideScript: Script = async (s) => {
  if (s.flag(MI.trialGuide)) return;
  s.set(MI.trialGuide);
  const n = 'しれんの あんない';
  await s.say('ようこそ、 おとぎの にわへ。', n);
  await s.say('にわは きりの なか。 はりも\nブイも ここでは やくに たたないの。', n);
  await s.say('にわの いりぐちの おはなしの いたを\nよんで、 まいごの こと おなじ みちを。', n);
};

const otogiScript: Script = async (s) => {
  if (s.flag(MI.trialDone)) {
    await talk(s, 'otogi', 'にんまり', 'めでたし めでたし……\nと いいたい ところ だけど、 つづきが あるのさ。');
    return;
  }
  await talk(s, 'otogi', 'にんまり', 'おや、 みっつの にわを ぬけて\nきたのかい。 おはなし、 よく きいてたね。');
  await talk(s, 'otogi', 'ないしょ', 'あたしの おはなしは ね、\nぜんぶ ほんとうの ことさ。');
  await talk(s, 'otogi', 'わらう', '…… ちょっとだけ ちがう ところも\nあるけどね！');
  await talk(s, 'otogi', 'みすえる', 'ミツケじまの しるべもり オトギ。\nかくし ものと さがし ものの しょうぶ だよ。');
  if (!(await s.battle('mh_leader_otogi'))) return;
  await talk(s, 'otogi', 'びっくり', 'おやおや！ おはなしの\nおわりかたを かえられちゃった。');
  await talk(s, 'otogi', 'にんまり', 'ちず、 みせて おくれ。');
  await s.say('{player}は そくずちょうを\nオトギに みせた。');
  await talk(s, 'otogi', 'わらう', 'ブイの みち、 ときの しま、\nかがみの めいろ…… よく あるいた。');
  await talk(s, 'otogi', 'みすえる', 'かく ことも かかない ことも\nえらんで かいた ちずだ。 みとめるよ。');
  await s.badge(BADGE_OTOGI);
  await s.say('{player}は オトギから\nおとぎの あかしを もらった！');
  await talk(s, 'otogi', 'にんまり', 'それと これ。 フェアリーの\nわざの まきもの。');
  await s.give('tm_fairy');
  await talk(s, 'otogi', 'ないしょ', 'ゆめいろの ひかりで つつむ わざ。\nまぼろしも ほんとうも いっしょに ね。');
  await talk(s, 'otogi', 'みすえる', '…… そとで だれかが まってるよ。\nいきを きらして はしって きた ようだ。');
  s.set(MI.trialDone);
};

export const TRIAL_MITSUKE: MapDef = {
  id: M, name: 'おとぎの にわ', theme: 'fog_sea', bgm: 'mh_trial', area: AREA, battleBg: 'beach', noRide: true,
  ambience: AMB,
  rows: rows(),
  fogs: FOGS,
  objects: [
    { kind: 'npc', id: 'otogi_tr', x: OTOGI.x, y: OTOGI.y, sprite: CAST.otogi.char, facing: 'down', move: 'still', script: otogiScript },
    sign(15, 1, 'しるべもり オトギ\n「むかし むかし…… きのうの はなし」', { style: 'none' }),
    prop('lantern', 10, 2), prop('lantern', 16, 3),
    { kind: 'trigger', x: TRIAL_ENTRY.x, y: 25, w: 1, h: 1, hideIf: MI.trialGuide, script: guideScript },
    // おはなしの いた（にわの 入口の わき。にわ 2・3 は すきまを ぬけた すぐ よこ）
    prop('tale_board', 12, 25, { script: taleScript(0) }),
    prop('tale_board', 14, 17, { script: taleScript(1) }),
    prop('tale_board', 14, 10, { script: taleScript(2) }),
    // すきまを ぬけた 1 マス さき（すきまの マスでは 弟子が さきに 目を とめる）
    ...GAPS.map((gp, i) => ({ kind: 'trigger' as const, x: gp.x, y: gp.y - 1, w: 1, h: 1, hideIf: GARDENS[i].flag, script: passScript(i) })),
    // 弟子（いけがきの すきまの わき）
    ...DISCIPLES.map((d) => ({ kind: 'trainer' as const, ...d, sight: 1 })),
  ],
  warps: [{ x: TRIAL_ENTRY.x, y: 27, to: MAP.village, tx: 0, ty: 0, entry: 'from_trial' }],
  entries: { from_town: { x: TRIAL_ENTRY.x, y: TRIAL_ENTRY.y, facing: 'up' } },
};
