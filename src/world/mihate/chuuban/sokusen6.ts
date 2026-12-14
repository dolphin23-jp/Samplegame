/**
 * 6ばん そくせん かわぞいみち（`sokusen6`。40×64。docs/v2/WORLD.md §4.7）。
 * モトイの きたの もん（みなみ）→ ヒトスジの わたし（きた）。ひがしを ヒトスジがわが ながれ、つつみの 上を みちが くねる。
 * にしの はやしの おくに ふるい すいもんの あと（めじるし）。ひびの いわの むこうに かくれた 道具（いわわりづち）。
 */
import type { MapDef, Script } from '../../types';
import { talk } from '../cast';
import { item, person, prop, sign } from '../hatenashi/common';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { sp } from '../planned';
import { MH_FLAGS as F } from '../story';
import { LMC, MD } from './flags';

const M = 'sokusen6';

function terrain(): string[] {
  const g = new Grid(40, 64, '.');
  g.paint(',', (x, y) => smooth(x, y, 5, 601) > 0.55);
  g.paint('*', (x, y) => noise(x, y, 602) > 0.97, '.,');
  // ふちの 木
  g.paint('T', (x, y) => {
    const d = Math.min(x, y, 39 - x, 63 - y);
    return d < 2 || (d < 3 && smooth(x, y, 3, 603) > 0.5);
  });
  // にしの はやし
  g.paint('T', (x, y) => x < 9 && smooth(x, y, 4, 604) > 0.45);
  // ヒトスジがわ（ひがし。まんなかは ふかい）と すなはま
  g.rect(28, 0, 1, 64, 's').rect(29, 0, 6, 64, '~').rect(31, 0, 2, 64, 'w').rect(35, 0, 1, 64, 's').rect(36, 0, 4, 64, 'T');
  // かわの なかの すなす（うきぐで いける。道具）
  g.ellipse(33, 44, 1.6, 2.2, 's');
  // くさむら
  g.ellipse(14, 46, 4, 3, '"').ellipse(24, 34, 3, 3, '"').ellipse(12, 22, 4, 3, '"').ellipse(24, 10, 3, 2, '"');
  // 道（つつみの 上を くねる）
  g.path([[19, 63], [19, 52], [12, 52], [12, 40], [22, 40], [22, 28], [26, 28], [26, 16], [16, 16], [16, 6], [19, 6], [19, 0]], '=', 2);
  // 出入口の まわり
  g.rect(18, 60, 4, 4, '.').rect(19, 60, 2, 4, '=');
  g.rect(18, 0, 4, 3, '.').rect(19, 0, 2, 3, '=');
  // ふるい すいもんの あと（にしの はやしの おく）
  g.rect(3, 30, 6, 5, '.').rect(4, 30, 4, 1, 'o');
  g.path([[9, 32], [12, 32]], '.', 1);
  // ひびの いわの むこう（いわわりづち）
  g.rect(3, 12, 5, 4, '.').frame(2, 11, 7, 6, 'o').set(8, 13, 'k');
  g.path([[9, 13], [15, 13]], '.', 1);
  return g.rows();
}

const sluice: Script = async (s) => {
  await s.say('ふるい すいもんの いしぶみ。\n『こうずいの とし ここまで みず』');
  await s.say('いしの せの たかさまで\nすじが ついている……。');
  await s.landmark(LMC.kawazoi);
};

/** かわぞいみちの 入口で ハコベが みおくる（ほうこくかいの あと いちど） */
const sendoff: Script = async (s) => {
  if (s.flag(MD.sendoff)) return;
  s.set(MD.sendoff);
  s.show('hakobe6', 21, 58);
  s.face('hakobe6', 'left');
  s.face('player', 'right');
  await talk(s, 'hakobe', 'にかっ', '{player}ー！ まってー！\nこれ、 せんせいから！');
  await s.give('drop_m', 3);
  await talk(s, 'hakobe', 'しんぱい', 'わたしの むこうは ヒトスジの\nわたし。 ふねで わたる むらだよ。');
  await talk(s, 'hakobe', 'きりっ', 'わたしは いきもの はんで\nきりの こを しらべてから いくね！');
  await s.move('hakobe6', 'dddd', { speed: 2 });
  s.hide('hakobe6');
};

export const SOKUSEN6: MapDef = {
  id: M, name: '6ばん そくせん かわぞいみち', theme: 'field', bgm: 'mh_route_a', area: 'hub1',
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'night_insects', time: ['night', 'evening'] }, { id: 'waves_shore', volume: 0.35 }],
  rows: terrain(),
  objects: [
    sign(22, 61, '6ばん そくせん かわぞいみち\nみなみ モトイ ・ きた ヒトスジの わたし'),
    sign(21, 3, 'この さき ヒトスジの わたし\nわたしぶねの むら'),
    prop('stone_tablet', 5, 32, { script: sluice }),
    prop('waterwheel', 27, 46, { w: 2, h: 1, text: 'つつみの すいしゃ。\nかわの みずを はたけへ くみあげて いる。' }),
    prop('bench', 25, 21, { text: 'つつみの ベンチ。\nかわの おとが ここちよい。' }),
    prop('lone_tree', 17, 24),
    prop('boulder', 10, 13),
    { kind: 'decor', x: 31, y: 20, sprite: 'buoy', solid: true },
    { kind: 'decor', x: 30, y: 52, sprite: 'boat', solid: true },
    { kind: 'npc', id: 'hakobe6', x: 21, y: 58, sprite: 'mh_hakobe', facing: 'left', move: 'still', showIf: 'mh_md_never' },
    { kind: 'trigger', x: 19, y: 59, w: 2, h: 1, showIf: F.act1Report, hideIf: MD.sendoff, script: sendoff },
    person(27, 40, 'fisher', { facing: 'right', move: 'still', script: async (s) => {
      await s.say('この かわ、 わたしの あたりで\nむきを かえて ひがしへ まがる。', 'つりびと');
      await s.say('さかなも そこで まよう らしい。\nつりびとの あいだの はなし だがね。', 'つりびと');
    } }),
    person(14, 34, 'oldwoman', { script: async (s) => {
      await s.say('むかしの こうずいの とき、\nこの つつみが まちを まもったの。', 'おばあさん');
      await s.say('はやしの おくに その ときの\nいしぶみが あるわ。 みて おいで。', 'おばあさん');
    } }),
    person(23, 8, 'boy', { move: 'wander', text: 'わたしぶねに のると\nむこうぎしまで すぐ なんだよ！' }),
    { kind: 'trainer', x: 26, y: 50, trainer: 'mh_s6_mio', sprite: 'fisher', facing: 'left', sight: 3 },
    { kind: 'trainer', x: 10, y: 44, trainer: 'mh_s6_kosuke', sprite: 'hiker', facing: 'right', sight: 2 },
    { kind: 'trainer', x: 20, y: 30, trainer: 'mh_s6_nono', sprite: 'mh_flowergirl', facing: 'down', sight: 3 },
    { kind: 'trainer', x: 14, y: 11, trainer: 'mh_s6_jin', sprite: 'mh_apprentice_m', facing: 'right', sight: 2 },
    item(M, 1, 33, 44, 'good_capsule', { count: 2 }),
    item(M, 2, 13, 57, 'drop_m'),
    item(M, 3, 4, 13, 'pp_drop'),
    item(M, 4, 24, 13, 'drop_s', { hidden: true }),
    item(M, 5, 6, 34, 'repel_s', { hidden: true }),
    item(M, 6, 28, 60, 'capsule', { count: 3, hidden: true }),
  ],
  warps: [
    { x: 19, y: 63, to: 'motoi', tx: 29, ty: 1, entry: 'from_sokusen6' },
    { x: 20, y: 63, to: 'motoi', tx: 30, ty: 1, entry: 'from_sokusen6' },
    { x: 19, y: 0, to: 'watashi', tx: 15, ty: 30, entry: 'from_sokusen6' },
    { x: 20, y: 0, to: 'watashi', tx: 16, ty: 30, entry: 'from_sokusen6' },
  ],
  entries: {
    from_motoi: { x: 19, y: 62, facing: 'up' },
    from_watashi: { x: 19, y: 1, facing: 'down' },
  },
  townMap: { x: 0.4, y: 0.66 },
  rate: 1 / 10,
  encounters: {
    grass: [
      { species: 'kayane', min: 23, max: 26, weight: 15, time: ['morning', 'day'] },
      { species: 'hozumi', min: 25, max: 27, weight: 10, time: ['day', 'evening'] },
      { species: 'yuukage', min: 23, max: 26, weight: 15, time: ['evening', 'night'] },
      { species: 'numapyon', min: 23, max: 26, weight: 20 },
      { species: 'samidare', min: 27, max: 28, weight: 6, weather: ['rain', 'storm'] },
      { species: 'mizusashi', min: 24, max: 27, weight: 15, time: ['morning', 'day', 'evening'] },
      { species: 'karasuke', min: 23, max: 26, weight: 12, time: ['night'] },
      { species: sp('moyamushi', 'mizugomori'), min: 23, max: 25, weight: 8, time: ['morning'] },
      { species: 'orifune', min: 25, max: 27, weight: 4 },
    ],
    water: [
      { species: 'tobiko', min: 23, max: 27, weight: 40 },
      { species: 'numapyon', min: 23, max: 26, weight: 30 },
      { species: 'yadomochi', min: 24, max: 27, weight: 20 },
      { species: 'mizusashi', min: 25, max: 28, weight: 10 },
    ],
  },
};
