/**
 * ヨツツジ（`yotsutsuji`。60×60。docs/v2/WORLD.md §4.8・STORY.md §2.4・§5.4 B1）。高原の 交易の まち。
 * まんなかの「よつかどの ひろば」で きた・みなみ の おおどおりと にし・ひがし の おおどおりが まじわる。
 * 4 つの だん（区）: 北西 = 院の ぶんしょ・やどや、北東 = いちば と みはりだい（うえの だん）、
 * 南西 = てあわせじょ・ふるい もん、南東 = あずかりや と まきば（まきばの もんの まえに タマゴを しらせる おばさん。chuuban/daycare.ts）。いこいのいえ・よろずやは みなみもんの そば。
 * もん: みなみ → だんだんざか（sokusen7）・にし → かれのみち（sokusen8。イサゴ）・ひがし → しらかばみち（sokusen10。ネユキ）。
 * きた は 証 6 から。いまの 版の おわり（いちど だけ ことわりを 出す。mh_yo_content_end）。
 */
import type { MapDef, Script, ScriptCtx } from '../../types';
import { talk } from '../cast';
import { item, person, prop, sign } from '../hatenashi/common';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { MH_FLAGS as F } from '../story';
import { HEAL_ENTRY, HOUSE_ENTRY, SHOP_ENTRY } from './common';
import { LMC, YO } from './flags';
import { ranchHand } from './daycare';
import { newsBoard } from '../news';

const M = 'yotsutsuji';

function terrain(): string[] {
  const g = new Grid(60, 60, '.');
  g.paint(',', (x, y) => smooth(x, y, 5, 1001) > 0.58);
  g.paint('*', (x, y) => noise(x, y, 1002) > 0.975, '.,');
  // ふちの 木
  g.paint('T', (x, y) => {
    const d = Math.min(x, y, 59 - x, 59 - y);
    return d < 2 || (d < 3 && smooth(x, y, 3, 1003) > 0.55);
  });
  // もんの まわりは ひらけた ところ
  g.rect(2, 26, 4, 8, '.').rect(54, 26, 4, 8, '.').rect(26, 2, 8, 4, '.');
  // おおどおり（きた・みなみ と にし・ひがし）と よつかどの ひろば
  g.rect(29, 0, 2, 60, 'p').rect(0, 29, 60, 2, 'p');
  g.rect(22, 22, 16, 16, 'p');
  // 北西: 院の ぶんしょ・やどや・いえ
  g.rect(4, 14, 25, 2, 'p').rect(10, 14, 1, 1, 'p');
  g.rect(4, 22, 1, 7, 'p').rect(6, 22, 1, 2, 'p').rect(4, 24, 18, 1, 'p');
  // 北東: うえの だん（みはりだい）。だんさで くぎって 階段（p）で のぼる
  g.rect(32, 11, 26, 1, 'v').rect(37, 11, 2, 1, 'p');
  g.rect(32, 18, 26, 2, 'p').rect(44, 18, 1, 1, 'p');
  g.rect(42, 7, 4, 3, 'T');
  g.set(47, 8, 'G');
  // 南西: てあわせじょ・いえ・ふるい もん
  g.rect(4, 40, 25, 2, 'p').rect(10, 40, 1, 1, 'p').rect(18, 39, 1, 1, 'p');
  g.rect(25, 53, 4, 1, 'p');
  // ふるい もんの うらの すきま（ひびの いわ。いわわりづち）
  g.rect(3, 53, 7, 5, 'o').rect(4, 54, 5, 3, '.').set(9, 55, 'k').rect(10, 55, 2, 1, '.');
  // 南東: あずかりや・まきば・いえ・よろずや
  g.rect(31, 41, 27, 2, 'p').rect(42, 39, 1, 2, 'p').rect(42, 50, 1, 3, 'p').rect(31, 52, 12, 1, 'p').rect(34, 52, 1, 1, 'p');
  g.frame(47, 33, 10, 7, '#').rect(51, 39, 2, 1, '.');
  g.rect(48, 34, 8, 5, '"', '.,*');
  // みなみもんの まわり
  g.rect(26, 56, 8, 4, '.').rect(29, 56, 2, 4, 'p');
  return g.rows();
}

// ------------------------------------------------------------ 着いた とき（B1）
const arrive: Script = async (s) => {
  if (s.flag(F.hub2Arrived)) return;
  s.set(F.hub2Arrived);
  s.face('player', 'up');
  await s.say('―― にぎやかな こえが\nきこえて くる。');
  await s.say('ここは ヨツツジ。 よっつの みちが\nまじわる 高原の まち。');
  await talk(s, 'hakobe', 'にかっ', '{player}ー！ こっち こっち！\nさきに ついちゃった！');
  s.show('hakobe_yo', 30, 54);
  s.face('hakobe_yo', 'down');
  await talk(s, 'hakobe', 'きらきら', 'すごいよ ここ！ いちばに ひとが\nいっぱい！ いきものも いっぱい！');
  await talk(s, 'hakobe', 'にかっ', 'ナガメせんせいも いんの ぶんしょに\nいるよ。 きたにしの おおきな たてもの！');
  await talk(s, 'hakobe', 'ふつう', 'わたしは まきばの こたちを\nみて くるね！');
  await s.move('hakobe_yo', 'uuuu', { speed: 2 });
  s.hide('hakobe_yo');
  s.set(YO.welcome);
};

// ------------------------------------------------------------ もんの ばん（いまの 版の おわり）
/** いまの 版は ここまで（きたの もんで いちど だけ） */
async function contentEnd(s: ScriptCtx): Promise<void> {
  if (s.flag(YO.contentEnd)) return;
  s.set(YO.contentEnd);
  await s.say('―― ミハテの たびは\nいまは ヨツツジまで です。');
  await s.say('いちばや てあわせじょ、 いらいばんや\nしるべの すずで このまま あそべます。');
  await s.say('つづきの くいきは\nこれから とどきます。 おたのしみに！');
}

const westGuard: Script = async (s) => {
  const n = 'もんばん';
  await s.say('にしの かれのみちの さきは\nイサゴの すなの うみ だ。', n);
  await s.say('ながれずなに すなあらし……\nみずと きずぐすりを わすれずにな。', n);
};
const eastGuard: Script = async (s) => {
  const n = 'もんばん';
  await s.say('ひがしの しらかばみちの ゆきかき、\nやっと おわったよ。', n);
  await s.say('この さきは ネユキの もり。\nさむいから きを つけてな。', n);
};
const northGuard: Script = async (s) => {
  const n = 'もんばん';
  if (s.badges() < 6) {
    await s.say('きたの もんの さきは てんの ふち。\nあかし 6つの みならいしか とおせない。', n);
  } else {
    await s.say('あかし 6つ！ …… でも きたの みちは\nいま しらべなおして いる ところ。', n);
  }
  await contentEnd(s);
};
const stop = (guard: Script, back: 'l' | 'r' | 'd', face: 'left' | 'right' | 'up'): Script => async (s) => {
  s.face('player', face);
  await guard(s);
  await s.move('player', back);
};

// ------------------------------------------------------------ めじるし・いしぶみ（Q33）
async function tablet(s: ScriptCtx, flag: string, mark: () => void, lines: string[]): Promise<void> {
  for (const l of lines) await s.say(l);
  if (!s.flag(flag)) {
    mark();
    s.sfx('sparkle');
    await s.say('いしぶみの ことばを\nそくずちょうに うつした。');
  }
}

const tabletN: Script = (s) => tablet(s, YO.tablet1, () => s.set(YO.tablet1), ['きたもんの いしぶみ。\n『てんの ふちへ つづく みち』']);
const tabletW: Script = (s) => tablet(s, YO.tablet2, () => s.set(YO.tablet2), ['にしもんの いしぶみ。\n『すなの うみの みなと へ』']);
const tabletE: Script = (s) => tablet(s, YO.tablet3, () => s.set(YO.tablet3), ['ひがしもんの いしぶみ。\n『しらかばの もり の むら へ』']);
const tabletOld: Script = (s) => tablet(s, YO.tablet4, () => s.set(YO.tablet4), [
  'ふるい もんの いしぶみ。\nうらに ちいさく ほってある。',
  '『よっつめの みちは そらへ。\nいまは きりの なか』',
]);

const hiroba: Script = async (s) => {
  await s.say('よつかどの ひろばの ふんすい。\nよっつの みちの まんなか。');
  await s.landmark(LMC.hiroba);
};
const furuimon: Script = async (s) => {
  await s.say('ふるい もん。 まちが いまより\nちいさかった ころの いりぐち。');
  await s.say('うらに まわれる すきまが\nある みたいだ……。');
  await s.landmark(LMC.furuimon);
};
const miharidai: Script = async (s) => {
  await s.say('みはりだい。 まちと いちばを\nうえから みおろせる。');
  await s.landmark(LMC.miharidai);
};
const ooyane: Script = async (s) => {
  await s.say('いちばの おおやね。 あさから\nばんまで ひとの こえが たえない。');
  await s.landmark(LMC.ooyane);
};
const makiba: Script = async (s) => {
  await s.say('あずかりやの まきば。\nあずけられた こたちが のんびり あそぶ。');
  await s.landmark(LMC.makiba);
};

/** さがしもの ずき（町の かくれた 道具の ヒント） */
const seeker: Script = async (s) => {
  const n = 'さがしもの ずき';
  await s.say('ヨツツジの さがしもの ずきの わたし。\nヒントを ひとつ あげよう。', n);
  const day = s.clock().day % 3;
  if (day === 0) await s.say('『まきばの さくの ひがし、\nくさの ないしょの すみっこ』', n);
  else if (day === 1) await s.say('『ふんすいの みなみがわ、\nベンチと ベンチの あいだ』', n);
  else await s.say('『みはりだいの うえの だん、\nにしの はじっこ』', n);
};

export const YOTSUTSUJI: MapDef = {
  id: M, name: 'ヨツツジ', theme: 'city', bgm: 'mh_yotsutsuji', bgmNight: 'mh_yotsutsuji_night', area: 'hub2',
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'night_insects', time: ['night'] }, { id: 'wind_plains', volume: 0.3 }],
  fly: { x: 30, y: 46 }, townMap: { x: 0.48, y: 0.44 },
  rows: terrain(),
  objects: [
    // たてもの
    { kind: 'building', x: 8, y: 8, sprite: 'city_b', to: 'yotsutsuji_branch', tx: 7, ty: 9 },
    { kind: 'building', x: 16, y: 8, sprite: 'city_a', to: 'yotsutsuji_inn', ...HOUSE_ENTRY },
    { kind: 'building', x: 4, y: 18, sprite: 'house_red', to: 'yotsutsuji_house1', ...HOUSE_ENTRY },
    { kind: 'building', x: 40, y: 14, sprite: 'market', to: 'yotsutsuji_market', tx: 7, ty: 9 },
    { kind: 'building', x: 50, y: 3, sprite: 'tower', locked: 'みはりだいの とびらは しまっている。\n「みはりばん しか はいれません」' },
    { kind: 'building', x: 33, y: 14, sprite: 'tent', locked: 'やおやの テント。\nたかはらの まめが やまづみ。' },
    { kind: 'building', x: 51, y: 14, sprite: 'tent', locked: 'ぬのやの テント。\nいろとりどりの ぬのが ゆれている。' },
    { kind: 'building', x: 6, y: 34, sprite: 'trial', to: 'yotsutsuji_dojo', tx: 7, ty: 12 },
    { kind: 'building', x: 16, y: 35, sprite: 'house_blue', to: 'yotsutsuji_house2', ...HOUSE_ENTRY },
    { kind: 'building', x: 4, y: 47, sprite: 'ruin_gate', locked: 'ふるい もんは とじられている。' },
    { kind: 'building', x: 22, y: 48, sprite: 'heal', to: 'yotsutsuji_heal', ...HEAL_ENTRY },
    { kind: 'building', x: 40, y: 35, sprite: 'house_green', to: 'yotsutsuji_daycare', ...HOUSE_ENTRY },
    { kind: 'building', x: 40, y: 46, sprite: 'house_yellow', to: 'yotsutsuji_house3', ...HOUSE_ENTRY },
    { kind: 'building', x: 32, y: 48, sprite: 'shop', to: 'yotsutsuji_shop', ...SHOP_ENTRY },
    // たてふだ
    sign(27, 56, 'ヨツツジ\nよっつの みちの まじわる まち'),
    sign(12, 15 + 1, 'そくずいん ヨツツジ ぶんしょ\nとなり やどや'),
    sign(46, 20, 'ヨツツジ いちば\nまいにち ならぶ しなが かわります'),
    sign(13, 42, 'つじの てあわせじょ\nまいしゅう ちがう 5にん'),
    sign(44, 40, 'あずかりや\nモンスター 2ひきまで おあずかり します'),
    sign(4, 31, 'にし かれのみち\nイサゴの うみ ゆき'),
    sign(55, 31, 'ひがし しらかばみち\nネユキの もり ゆき'),
    sign(32, 4, 'きた てんの ふち\nあかし 6つから'),
    // めじるし
    prop('fountain', 26, 26, { script: hiroba }),
    prop('sign_board', 10, 52, { script: furuimon }),
    // けいじばん（きょうの 大量発生。mihate/news.ts）
    prop('sign_board', 32, 24, { script: newsBoard('ヨツツジ') }),
    prop('sign_board', 49, 12, { script: miharidai }),
    prop('sign_board', 39, 18, { script: ooyane }),
    prop('sign_board', 46, 40, { script: makiba }),
    // いしぶみ（Q33）
    prop('stone_tablet', 27, 4, { script: tabletN }),
    prop('stone_tablet', 5, 27, { script: tabletW }),
    prop('stone_tablet', 55, 27, { script: tabletE }),
    prop('stone_tablet', 6, 55, { script: tabletOld }),
    // ひろば
    prop('flowerbed', 33, 26), prop('flowerbed', 26, 33), prop('flowerbed', 33, 33),
    prop('bench', 24, 35), prop('bench', 27, 35), prop('statue', 35, 35, { text: 'たびびとの ぞう。 よっつの みちを\nゆびさして いる。' }),
    prop('lamp', 23, 23), prop('lamp', 36, 23), prop('lamp', 23, 36), prop('lamp', 36, 36),
    // いちばの にぎわい
    prop('cart', 35, 20), prop('wagon', 49, 21, { w: 2 }), prop('crate', 38, 21), prop('barrel', 39, 21), prop('crate', 53, 18 + 3),
    prop('haystack', 46, 36), prop('well', 37, 44),
    // まきばの おばさん（タマゴの しらせ。chuuban/daycare.ts）
    person(53, 40, 'woman', { id: 'ranch_hand', facing: 'down', script: ranchHand }),
    // まきばの こ
    { kind: 'npc', x: 50, y: 35, sprite: 'mon:hanekoma', facing: 'down', move: 'wander', roam: 2, text: 'ハネコマが のんびり くさを はんでいる。' },
    { kind: 'npc', x: 53, y: 37, sprite: 'mon:pettan', facing: 'left', move: 'wander', roam: 2, text: 'ペッタンが ぴょんと はねた。' },
    { kind: 'npc', x: 49, y: 37, sprite: 'mon:watabo', facing: 'right', move: 'wander', roam: 2, text: 'ワタボウシが ふわふわ ゆれている。' },
    // もんばん
    { kind: 'npc', x: 2, y: 28, sprite: 'guard', facing: 'down', move: 'still', script: westGuard },
    { kind: 'npc', x: 57, y: 28, sprite: 'guard', facing: 'down', move: 'still', script: eastGuard },
    { kind: 'npc', x: 31, y: 2, sprite: 'guard', facing: 'left', move: 'still', script: northGuard },
    { kind: 'trigger', x: 29, y: 1, w: 2, h: 1, script: stop(northGuard, 'd', 'up') },
    // できごと
    { kind: 'npc', id: 'hakobe_yo', x: 30, y: 54, sprite: 'mh_hakobe', facing: 'down', move: 'still', showIf: 'mh_yo_never' },
    { kind: 'trigger', x: 29, y: 57, w: 2, h: 1, hideIf: F.hub2Arrived, script: arrive },
    // まちの ひと
    person(34, 27, 'lass', { id: 'seeker', move: 'wander', script: seeker }),
    person(24, 28, 'oldman', { facing: 'right', script: async (s) => {
      await s.say('ヨツツジは むかしから あきないの まち。\nよっつの みちから ひとが あつまる。', 'ろうじん');
      await s.say('きたの みちだけは ながく\nとじた まま じゃがのう。', 'ろうじん');
    } }),
    person(36, 31, 'boy', { move: 'wander', text: 'たびの がくだんが ひろばで\nえんそう するんだって！' }),
    person(19, 25, 'woman', { move: 'wander', script: async (s) => {
      await s.say('やどやで ひと やすみ したら\nいちばへ いって ごらん。', 'おねえさん');
      await s.say('まいあさ ならぶ ものが\nかわるのよ。', 'おねえさん');
    } }),
    person(44, 22, 'man', { facing: 'down', script: async (s) => {
      await s.say('いちばの ふるい ちょうめんを\nみた ことが あるかい？', 'しょうにん');
      await s.say('そくずたいの なまえが\nのってる らしいぜ。', 'しょうにん');
    } }),
    person(36, 8, 'hiker', { facing: 'right', script: async (s) => {
      await s.say('うえの だんから みると\nいちばの やねが ぜんぶ みえる。', 'たびびと');
      await s.say('かざうけの ほ が あれば\nここから とびおりられる のになあ。', 'たびびと');
    } }),
    person(15, 45, 'bugkid', { move: 'wander', text: 'てあわせじょの しはん、\nめちゃくちゃ つよいんだ！' }),
    person(20, 52, 'oldwoman', { script: async (s) => {
      await s.say('ふるい もんの うらには\nいしぶみが あるって はなしだよ。', 'おばあさん');
      await s.say('ひびの いわが ふさいで いてね。\nだれも みた ことが ないの。', 'おばあさん');
    } }),
    person(45, 44, 'girl', { move: 'wander', text: 'あずかりやに なかよしの 2ひきを\nあずけると タマゴが みつかるんだって！' }),
    // 道具（ふつう・かくし・道具の いる 所）
    item(M, 1, 56, 9, 'high_capsule', { count: 2 }),
    item(M, 2, 5, 56, 'pp_spring'),
    item(M, 3, 57, 41, 'drop_l', { hidden: true }),
    item(M, 4, 25, 35, 'repel_m', { hidden: true }),
    item(M, 5, 33, 9, 'good_capsule', { count: 3, hidden: true }),
    item(M, 6, 14, 4, 'cure_all'),
  ],
  warps: [
    { x: 29, y: 59, to: 'sokusen7', tx: 19, ty: 1, entry: 'from_yotsutsuji' },
    { x: 30, y: 59, to: 'sokusen7', tx: 20, ty: 1, entry: 'from_yotsutsuji' },
    { x: 0, y: 29, to: 'sokusen8', tx: 46, ty: 20, entry: 'from_yotsutsuji' },
    { x: 0, y: 30, to: 'sokusen8', tx: 46, ty: 21, entry: 'from_yotsutsuji' },
    // ひがしの もん（しらかばみち。第2幕 東）
    { x: 59, y: 29, to: 'sokusen10', tx: 1, ty: 27, entry: 'from_yotsutsuji' },
    { x: 59, y: 30, to: 'sokusen10', tx: 1, ty: 28, entry: 'from_yotsutsuji' },
  ],
  entries: {
    from_sokusen7: { x: 29, y: 58, facing: 'up' },
    from_sokusen8: { x: 1, y: 29, facing: 'right' },
    from_sokusen10: { x: 58, y: 29, facing: 'left' },
  },
  glides: [{ x: 47, y: 8, facing: 'left', tx: 40, ty: 8 }],
};
