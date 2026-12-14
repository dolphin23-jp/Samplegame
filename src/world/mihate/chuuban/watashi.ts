/**
 * ヒトスジの わたし（`watashi`。32×32。docs/v2/WORLD.md §4.7・STORY.md §2.3・§5.3 M1〜M2）。
 * ヒトスジがわの みなみぎしの わたしぶねの むら。きたの ふなつきから うきぐで ヒトスジがわ（hitosuji）へ。
 *  - 着くと ゆうがた。むこうぎしの しるべいしが ぬかれ、むこうぎしが きりに きえる（mh_watashi_vanish）
 *  - ふなつきの ボカシ・ニジミと ケイと 組んで ダブル（mh_vs_bokashi1）。まけても また いどめる
 *  - しるべいしが もどると（mh_midpoint_done）わたしぶねが もどり、せんどうが むこうぎしへ はこぶ
 * へや: いこいのいえ・よろずや・せんどうの いえ・ふるい くら（いわわりづち）・ちょうろうの いえ。
 */
import type { MapDef, Script, ScriptCtx } from '../../types';
import { CAST, talk } from '../cast';
import { approach, item, person, prop, sign } from '../hatenashi/common';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { keiTrainerId, MH_FLAGS as F, MH_VARS } from '../story';
import { HEAL_ENTRY, HOUSE_ENTRY, mhHeal, mhHouse, mhShop, SHOP_ENTRY } from './common';
import { LMC, MD, QY } from './flags';

const M = 'watashi';
const ELDER = 'ちょうろう';
const SENDOU = 'せんどう';

function terrain(): string[] {
  const g = new Grid(32, 32, '.');
  g.paint(',', (x, y) => smooth(x, y, 4, 701) > 0.58);
  g.paint('*', (x, y) => noise(x, y, 702) > 0.965, '.,');
  // ふちの 木
  g.paint('T', (x, y) => y >= 9 && (x < 2 || x > 29 || (y > 29 && (x < 14 || x > 17))));
  g.paint('T', (x, y) => y >= 9 && (x < 3 || x > 28) && smooth(x, y, 3, 703) > 0.5);
  // ヒトスジがわ（きた）と すなはま
  g.rect(0, 0, 32, 8, '~').rect(0, 8, 32, 1, 's').rect(2, 9, 28, 1, 's');
  // ふなつき（まんなか）と つりの さんばし（にし）
  g.rect(15, 2, 2, 7, 'b').rect(5, 5, 1, 3, 'b').rect(26, 6, 1, 2, 'b');
  // 道
  g.rect(15, 10, 2, 22, '=');
  g.rect(3, 17, 27, 2, '=');
  g.path([[6, 16], [6, 17]], '=', 1).path([[12, 16], [12, 17]], '=', 1).path([[21, 15], [21, 17]], '=', 1);
  g.path([[27, 16], [27, 17]], '=', 1);
  g.path([[6, 25], [6, 26], [15, 26]], '=', 1).path([[22, 25], [22, 26], [16, 26]], '=', 1);
  // ふるい くらの まえの かこい。入口は ひびの いわ（いわわりづち）
  g.stamp(25, 14, ['#..#', '##k#']);
  // はたけ
  g.rect(9, 20, 4, 3, '*').rect(18, 28, 6, 2, '*');
  return g.rows();
}

// ------------------------------------------------------------ M1: むこうぎしが きえる
/** ゆうがたに する（ほんとうの 時計の ときは そのまま） */
function toEvening(s: ScriptCtx): boolean {
  if (s.time() === 'evening') return false;
  const c = s.clock();
  if (c.real) return false;
  const evening = 17 * 60 + 30;
  s.setClock(c.minute < evening ? c.day : c.day + 1, evening);
  return true;
}

const arrive: Script = async (s) => {
  if (s.flag(F.watashiVanish)) return;
  s.set(MD.watashiArrive);
  if (toEvening(s)) {
    await s.fadeOut(16);
    await s.wait(10);
    await s.fadeIn(16);
    await s.say('…… かわぞいみちを ぬける ころには\nもう ゆうがたに なっていた。');
  }
  s.face('player', 'up');
  await approach(s, 'villager_a', 4, ['up', 'right', 'left']);
  const n = 'むらの ひと';
  await s.say('ようこそ ヒトスジの わたしへ！\nむこうぎしへは わたしぶねで どうぞ。', n);
  await s.say('ほら、 ちょうど さいごの ふねが\nむこうぎしから もどって くる ところ……', n);
  s.sfx('crack');
  await s.shake(10);
  await s.exclaim('villager_a');
  await s.say('―― むこうぎしで なにかが\nしろく ひかった。');
  s.bgm('mh_mystery');
  await s.say('かわの うえを きりが\nはしって くる……！');
  s.sfx('whoosh');
  await s.fadeOut(30);
  await s.wait(20);
  s.set(F.watashiVanish);
  await s.fadeIn(30);
  await s.say('むこうぎしが まっしろな\nきりに きえた……！');
  await s.say('もどって くる はずの わたしぶねも\nきりの なかへ……。', n);
  await s.say('せ、 せんどうさん！\nせんどうさーん！', n);
  await s.move('villager_a', 'uu', { speed: 2 });
  s.hide('villager_a');
  s.show('bokashi', 15, 4);
  s.show('nijimi', 16, 4);
  s.show('sendou_sad', 17, 10);
  s.face('sendou_sad', 'up');
  await s.say('…… ふなつきに だれか いる。\nきりの なかから あらわれた……？');
};

// ------------------------------------------------------------ M2: ふなつきの ダブル
const dock: Script = async (s) => {
  if (!s.flag(F.watashiVanish) || s.flag(F.vsBokashi1)) return;
  s.face('player', 'up');
  s.bgm('mh_yohaku');
  await talk(s, 'nijimi', 'にやにや', 'おやおや～？ みならいくんが\nひとり まよいこんで きたよ？');
  await talk(s, 'bokashi', 'めん', '…… ここは もう ちずに ない ばしょ。\nむこうぎしは きりの なか。');
  await talk(s, 'bokashi', 'めん', 'かえりなさい。 あなたが\nいどむ あいて じゃ ない。');
  await talk(s, 'nijimi', 'ウインク', 'それとも あそんで いく？\nふたり がかりで いいなら ね！');
  // ケイが かけつける
  s.sfx('exclaim');
  await talk(s, 'kei', 'きりっ', '―― ひとりじゃ ない！');
  await approach(s, 'kei_w', 5, ['left', 'right', 'down']);
  await talk(s, 'kei', 'むっ', '{player}、 かってに さきへ いくな。\nふたりなら ふたりで やるぞ。');
  s.face('player', 'up');
  await talk(s, 'bokashi', 'めんたたかう', '…………。');
  const pick = s.getVar(MH_VARS.starter);
  const won = await s.battle('mh_admin_bokashi_nijimi', { canLose: true, partner: keiTrainerId('kei_tag_mid', pick) });
  if (!won) {
    s.restoreBgm();
    await talk(s, 'nijimi', 'わらう', 'あっはっは！ また おいで～。\nぼくら しばらく ここに いるから！');
    await talk(s, 'kei', 'むっ', '…… くそ。 いこいのいえで\nたてなおすぞ。 また いどむ。');
    await s.fadeOut(12);
    s.hide('kei_w');
    await s.fadeIn(12);
    await s.move('player', 'dd');
    return;
  }
  s.bgm('mh_sad');
  await talk(s, 'nijimi', 'ふくれる', 'ちぇー。 きょうは ここまで～。\nしるべいしは もう ぬいたし ね。');
  await talk(s, 'bokashi', 'めん', '…… この かわの むこうは\nもう だれの ちずにも ない。');
  s.face('bokashi', 'down');
  await s.wait(20);
  await talk(s, 'bokashi', 'めん', '……………………');
  await talk(s, 'bokashi', 'めんためらう', '…… おおきく なったね。');
  await talk(s, 'kei', 'がくぜん', '―― え……？');
  s.sfx('whoosh');
  await s.fadeOut(20);
  s.hide('bokashi');
  s.hide('nijimi');
  await s.fadeIn(20);
  s.set(F.vsBokashi1);
  s.face('player', 'right');
  await talk(s, 'kei', 'がくぜん', '…… いまの こえ……\nどこかで……。');
  await talk(s, 'kei', 'かなしい', '………………。');
  await talk(s, 'kei', 'むっ', '…… なんでも ない。\nきに するな。');
  await talk(s, 'kei', 'きりっ', 'きりの むこうの しるべいしを\nたてなおせば、 きりは はれる はずだ。');
  await talk(s, 'kei', 'すまし', 'うきぐで ふなつきから かわへ。\nおまえの はりばこなら みちが わかる。');
  await talk(s, 'kei', 'かなしい', '…… ぼくは すこし\nかんがえたい ことが ある。');
  await s.move('kei_w', 'ddddd', { speed: 2 });
  s.hide('kei_w');
  s.restoreBgm();
  // ちょうろうが むこうぎしの なまえを わすれて いる
  await approach(s, 'elder_dock', 4, ['right', 'left', 'down']);
  await s.say('…… ありがとう、 みならいさん。\nむこうぎしの…… むこうぎしの……', ELDER);
  await s.say('…… はて、 なんと いう\nなまえ じゃったかのう……？', ELDER);
  await s.say('なんども わたった はずなのに……\nおもいだせん。 なまえが きりの なかじゃ。', ELDER);
  await s.fadeOut(12);
  s.hide('elder_dock');
  await s.fadeIn(12);
  await s.say('ふなつきの さきから うきぐで\nきりの かわへ でられそうだ。');
};

// ------------------------------------------------------------ わたしぶね（もどった あと）
const ferryman: Script = async (s) => {
  if (!s.flag(MD.ferryBack)) {
    await s.say('ふねが もどった！\nむこうぎしで まっとるよ。', SENDOU);
    return;
  }
  await s.say('わたしぶねは いつでも でるよ。\nむこうぎしへ わたるかい？', SENDOU);
  if (!(await s.yesno('むこうぎしへ わたりますか？'))) { await s.say('いつでも こえを かけな。', SENDOU); return; }
  await s.fadeOut(16);
  s.sfx('splash');
  await s.wait(20);
  await s.warp('hitosuji', 19, 13, 'up');
};

const sendouSad: Script = async (s) => {
  if (s.flag(F.vsBokashi1)) {
    await s.say('ふねが きりの なかに……。\nむこうぎしの しるべいしが もどれば。', SENDOU);
    await s.say('きりの かわは まよう かわ。\nはりの さす ほうへ こぐんだ。', SENDOU);
    return;
  }
  await s.say('ふねが…… わしの ふねが\nきりに のまれて しもうた……！', SENDOU);
};

// ------------------------------------------------------------ むらの ひと
const elderScript: Script = async (s) => {
  if (s.flag(F.midpointDone)) {
    await s.say('おもいだしたぞ！ むこうぎしは\n「ムカエの ふなつき」じゃ！', ELDER);
    await s.say('ばしょが きえると なまえまで\nきえる。 おそろしい ことじゃ。', ELDER);
    return;
  }
  if (s.flag(F.vsBokashi1)) {
    await s.say('むこうぎしの なまえが……\nどうしても でて こん。', ELDER);
    return;
  }
  await s.say('わしは わたしの ちょうろう。\nこの かわと 70ねん くらして おる。', ELDER);
};

const flood: Script = async (s) => {
  await s.say('わたしの ふなつきの はしら。\nむかしの みずの たかさが ほってある。');
  await s.say('『そらの さけた ひ、\nかわは うみから やまへ ながれた』');
  await s.landmark(LMC.funatsuki);
};

export const WATASHI: MapDef = {
  id: M, name: 'ヒトスジの わたし', theme: 'village', bgm: 'mh_watashi', area: 'hub1',
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'night_insects', time: ['night'] }, { id: 'waves_shore', volume: 0.5 }],
  fly: { x: 15, y: 20 }, townMap: { x: 0.46, y: 0.63 },
  rows: terrain(),
  objects: [
    // たてもの
    { kind: 'building', x: 3, y: 11, sprite: 'heal', to: 'watashi_heal', ...HEAL_ENTRY },
    { kind: 'building', x: 10, y: 12, sprite: 'shop', to: 'watashi_shop', ...SHOP_ENTRY },
    { kind: 'building', x: 19, y: 11, sprite: 'house_blue', to: 'watashi_sendou', ...HOUSE_ENTRY },
    { kind: 'building', x: 25, y: 10, sprite: 'cabin', to: 'watashi_kura', tx: 4, ty: 6 },
    { kind: 'building', x: 4, y: 21, sprite: 'house_red', to: 'watashi_elder', ...HOUSE_ENTRY },
    { kind: 'building', x: 20, y: 21, sprite: 'house_green', to: 'watashi_house', ...HOUSE_ENTRY },
    // たてふだ・めじるし
    sign(17, 27, 'ヒトスジの わたし\nわたしぶねの むら'),
    sign(26, 16, 'ふるい くら\nむかしの わたしぶねの どうぐ'),
    prop('sign_board', 14, 9, { script: flood }),
    prop('lantern', 14, 8, { light: { r: 36, color: '#ffcf7a' } }),
    prop('lantern', 17, 8, { light: { r: 36, color: '#ffcf7a' } }),
    prop('barrel', 18, 9), prop('crate', 19, 9), prop('crate', 12, 9),
    prop('well', 9, 14),
    prop('cart', 24, 19, { text: 'わたしぶねに のせる にぐるま。\nむこうぎしの なまえの にふだ…… が かすれている。' }),
    { kind: 'decor', x: 6, y: 4, sprite: 'boat', solid: true },
    { kind: 'decor', x: 17, y: 3, sprite: 'boat', solid: true, showIf: F.midpointDone },
    { kind: 'decor', x: 22, y: 5, sprite: 'buoy', solid: true },
    // むらの ひと
    { kind: 'npc', id: 'villager_a', x: 16, y: 24, sprite: 'woman', facing: 'down', move: 'still', showIf: 'mh_md_never' },
    { kind: 'npc', id: 'bokashi', x: 15, y: 4, sprite: CAST.bokashi.char, facing: 'down', move: 'still', showIf: F.watashiVanish, hideIf: F.vsBokashi1,
      script: dock },
    { kind: 'npc', id: 'nijimi', x: 16, y: 4, sprite: CAST.nijimi.char, facing: 'down', move: 'still', showIf: F.watashiVanish, hideIf: F.vsBokashi1,
      script: dock },
    { kind: 'npc', id: 'kei_w', x: 15, y: 14, sprite: CAST.kei.char, facing: 'up', move: 'still', showIf: 'mh_md_never' },
    { kind: 'npc', id: 'elder_dock', x: 13, y: 12, sprite: 'oldman', facing: 'up', move: 'still', showIf: 'mh_md_never' },
    { kind: 'npc', id: 'sendou_sad', x: 17, y: 10, sprite: 'sailor', facing: 'up', move: 'still', showIf: F.watashiVanish, hideIf: F.midpointDone,
      script: sendouSad },
    { kind: 'npc', id: 'sendou', x: 16, y: 8, sprite: 'sailor', facing: 'left', move: 'still', showIf: F.midpointDone, script: ferryman },
    person(8, 27, 'oldman', { id: 'elder', facing: 'up', script: elderScript }),
    person(23, 16, 'fisher', { facing: 'up', script: async (s) => {
      if (s.flag(F.midpointDone)) { await s.say('はやせの すじは にしへ ながす。\nさからわずに のって いけば いい。', 'つりびと'); return; }
      await s.say('きりの かわで まよっても\nこっちの きしに もどされる だけ。', 'つりびと');
      await s.say('かわは ひとすじ。 みちも\nひとすじ。 はりを しんじな。', 'つりびと');
    } }),
    person(10, 24, 'girl', { move: 'wander', script: async (s) => {
      if (!s.flag(F.midpointDone) && s.flag(F.watashiVanish)) { await s.say('むこうぎしに おばあちゃんが\nいるの。 …… いた、 よね？', 'おんなのこ'); return; }
      await s.say('むこうぎしの おばあちゃんちに\nあそびに いくの！', 'おんなのこ');
    } }),
    person(5, 9, 'boy', { facing: 'up', script: async (s) => {
      await s.say('この さんばしで つりを するんだ。\nよるは ひかる さかなが くるよ！', 'こども');
    } }),
    // 道具
    item(M, 1, 28, 25, 'good_capsule', { count: 2 }),
    item(M, 2, 3, 27, 'drop_m', { hidden: true }),
    item(M, 3, 26, 7, 'pp_drop', { hidden: true }),
    // できごと
    { kind: 'trigger', x: 14, y: 29, w: 4, h: 1, hideIf: F.watashiVanish, script: arrive },
    { kind: 'trigger', x: 15, y: 9, w: 2, h: 1, showIf: F.watashiVanish, hideIf: F.vsBokashi1, script: dock },
  ],
  warps: [
    { x: 15, y: 31, to: 'sokusen6', tx: 19, ty: 1, entry: 'from_watashi' },
    { x: 16, y: 31, to: 'sokusen6', tx: 20, ty: 1, entry: 'from_watashi' },
  ],
  // むこうぎしが きえた あと、かわの うえに きりが かかる（見た目だけ。まよわない。しるべいしが もどると はれる）
  fogs: [{
    x: 0, y: 0, w: 32, h: 5, start: { x: 15, y: 4 }, route: '', slack: 99, back: { x: 15, y: 9, facing: 'down' }, lost: [],
    showIf: F.watashiVanish, hideIf: F.midpointDone,
  }],
  edges: { n: { to: 'hitosuji', offset: 4 } },
  entries: {
    from_sokusen6: { x: 15, y: 30, facing: 'up' },
    ferry: { x: 15, y: 8, facing: 'down' },
  },
  encounters: {
    water: [
      { species: 'tobiko', min: 23, max: 26, weight: 40 },
      { species: 'numapyon', min: 23, max: 26, weight: 35 },
      { species: 'yadomochi', min: 24, max: 26, weight: 25 },
    ],
  },
};

// ------------------------------------------------------------ へや
const HEAL = mhHeal('watashi_heal', 'わたしの いこいのいえ', { to: M, x: 6, y: 16 }, [
  person(9, 6, 'sailor', { facing: 'left', script: async (s) => {
    await s.say('きりの かわで まよった ときは\nここで やすむのが いちばん だ。', 'ふなのり');
  } }),
]);

const SHOP = mhShop('watashi_shop', 'わたしの よろずや', { to: M, x: 12, y: 16 },
  ['capsule', 'good_capsule', 'drop_s', 'drop_m', 'cure_psn', 'cure_par', 'repel_s'],
  [{ badges: 3, items: ['high_capsule', 'drop_l', 'revive', 'cure_all'] }],
);

/** せんどうの いえ（依頼 Q29 の せんどう。ふねが もどったら ここに いる） */
const SENDOU_HOUSE = mhHouse('watashi_sendou', 'せんどうの いえ', { to: M, x: 21, y: 15 }, [
  { kind: 'npc', id: 'sendou_q', x: 3, y: 3, sprite: 'sailor', facing: 'down', move: 'still', showIf: F.midpointDone, script: async (s) => {
    await s.say('ふねは もどったが、 きりの なかで\nいたが なんまいか はがれて しもうた。', SENDOU);
  } },
  { kind: 'npc', x: 6, y: 4, sprite: 'woman', facing: 'left', move: 'look', script: async (s) => {
    if (s.flag(F.midpointDone)) { await s.say('うちの ひとが ぶじで よかった……。\nほんとうに ありがとう。', 'おかみさん'); return; }
    await s.say('うちの ひと、 きりの なかで\nどう して いるかしら……。', 'おかみさん');
  } },
  { kind: 'decor', x: 7, y: 5, sprite: 'anchor', solid: true, text: 'ふるい いかり。 わたしぶねの\nさいしょの ふねの もの らしい。' },
], 'b');

/** ふるい くら（いわわりづちで ひびの いわを こわすと 入れる。Q29 の かじ） */
const KURA: MapDef = {
  ...mhHouse('watashi_kura', 'ふるい くら', { to: M, x: 27, y: 14 }, [
    { kind: 'decor', x: 1, y: 2, sprite: 'crate', solid: true },
    { kind: 'decor', x: 2, y: 2, sprite: 'crate', solid: true },
    { kind: 'decor', x: 7, y: 2, sprite: 'barrel', solid: true },
    { kind: 'decor', x: 8, y: 2, sprite: 'barrel', solid: true },
    { kind: 'decor', x: 1, y: 5, sprite: 'boat', solid: true, text: 'ほこりを かぶった ちいさな ふね。\nなまえの ところが けずれている。' },
    { kind: 'item', x: 6, y: 3, item: 'fune_kaji', flag: 'item_watashi_kura_1' },
    { kind: 'item', x: 3, y: 4, item: 'high_capsule', flag: 'item_watashi_kura_2', hidden: true },
  ]),
};
KURA.objects = KURA.objects!.filter((o) => o.kind !== 'decor' || !['bookshelf', 'tv', 'table', 'plant', 'window'].includes(o.sprite));

const ELDER_HOUSE = mhHouse('watashi_elder', 'ちょうろうの いえ', { to: M, x: 6, y: 25 }, [
  { kind: 'npc', x: 3, y: 3, sprite: 'oldwoman', facing: 'down', move: 'still', script: async (s) => {
    await s.say('うちの ひとは ふなつきの そばが\nすきでね。 いつも そとに いるのよ。', 'おばあさん');
    await s.say('むかしの こうずいの ことは\nはしらの もじに のこって いるわ。', 'おばあさん');
  } },
]);

const HOUSE = mhHouse('watashi_house', 'わたしの いえ', { to: M, x: 22, y: 25 }, [
  { kind: 'npc', x: 3, y: 3, sprite: 'man', facing: 'down', move: 'look', script: async (s) => {
    await s.say('かわの きたは たかい だいち。\nだんだんざかを のぼると ヨツツジだ。', 'おじさん');
    await s.say('よっつの みちが まじわる\nにぎやかな いちばの まち さ。', 'おじさん');
  } },
  { kind: 'npc', x: 6, y: 5, sprite: 'boy', move: 'wander', text: 'ヨツツジの いちばで あまい もの\nかって もらうんだ！' },
], 'b');

export const WATASHI_ROOMS: MapDef[] = [HEAL, SHOP, SENDOU_HOUSE, KURA, ELDER_HOUSE, HOUSE];

/** 依頼 Q29 の 人（せんどうの いえ） */
export const Q29_GIVER = { map: 'watashi_sendou', npc: 'sendou_q', name: SENDOU };
export { QY };
