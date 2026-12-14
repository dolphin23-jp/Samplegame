/**
 * シラカバむら（`shirakaba`。40×40。docs/v2/WORLD.md §4.10・STORY.md §3.9）と 家の 中、森の 小屋の 中。
 * しらかばの 林に かこまれた 雪の むら。しるべもりの ザラメと、たおれた おじいさん（先代の しるべもり）が すむ。
 *  - 西が ネユキの もり、南が こおりの みずうみ。北に こおりあなの しれん（ザラメが ひらくと 入れる）。
 *  - 試練の 前の いっぽんみち（SK_GATE）: 上へ 歩くと しらべ、下へ（試練の あと）道具の 届け（../toolDelivery.ts）。
 */
import type { MapDef, MapObj, Script, ScriptCtx } from '../../types';
import { CAST, talk } from '../cast';
import { HEAL_ENTRY, HOUSE_ENTRY, mhHeal, mhHouse, mhShop, SHOP_ENTRY } from '../chuuban/common';
import { lines, person, prop, sign } from '../hatenashi/common';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { toolDelivery } from '../toolDelivery';
import { auroraGone, cabinJournalScript, hutScript, zarameCabinScript } from './events';
import { NF, Q } from './flags';
import { clearUnder } from './clear';
import { SNOW_GROUND } from './look';

const W = 40;
const H = 40;
const M = 'shirakaba';
const JII = 'ザラメの おじいさん';

/** 試練の 入口・その 前の いっぽんみち */
export const SK_TRIAL_DOOR = { x: 20, y: 8 };
export const SK_GATE = { x: 20, y: 10 };

/** 建物の 扉 */
const DOOR = {
  heal: { x: 8, y: 27 },
  shop: { x: 14, y: 27 },
  zarame: { x: 27, y: 16 },
  house1: { x: 7, y: 15 },
  house2: { x: 29, y: 28 },
};

function terrain(): string[] {
  const g = new Grid(W, H, 'n');
  g.paint('P', (x, y) => {
    const d = Math.min(x, y, W - 1 - x, H - 1 - y);
    return d < 2 || (d < 3 && noise(x, y, 1201) > 0.45);
  });
  g.paint('"', (x, y) => smooth(x, y, 4, 1202) > 0.74 && (x > 33 || y > 33), 'n');
  // 西の ふちは まつで ふさぐ（入口の 道だけ。着いた ときの できごとを かならず 踏む）
  g.rect(0, 0, 3, H, 'P');
  // 道（西の 入口・南の みずうみ・北の しれん）
  g.rect(0, 20, 3, 2, '=');
  g.path([[0, 20], [31, 20]], '=', 2);
  g.path([[19, 12], [19, 39]], '=', 2);
  g.rect(18, 9, 5, 3, 'P').set(SK_GATE.x, 9, '=').set(SK_GATE.x, 10, '=').set(SK_GATE.x, 11, '=');
  g.path([[8, 28], [31, 28]], '=', 1);
  g.path([[DOOR.house1.x, 16], [DOOR.house1.x, 19]], '=', 1);
  g.path([[DOOR.zarame.x, 17], [DOOR.zarame.x, 19]], '=', 1);
  g.path([[DOOR.heal.x, 22], [DOOR.heal.x, 28]], '=', 1);
  return g.rows();
}

// ------------------------------------------------------------ 着いた とき・人の 台本
/** はじめて むらに 入った: ザラメが じっと こちらを 見る */
const arriveScript: Script = async (s) => {
  if (s.flag(NF.zarameMet)) return;
  s.set(NF.zarameMet);
  await s.say('しんと しずかな ゆきの むら。\nどこかで まきを わる おとが する。');
  s.show('zarame_arrive', 5, 18);
  s.face('zarame_arrive', 'down');
  await s.exclaim('zarame_arrive');
  s.face('player', 'up');
  await talk(s, 'zarame', 'むひょうじょう', '…… だれ？');
  await talk(s, 'zarame', 'むひょうじょう', '…… わんしょう。 そくずいん。');
  await talk(s, 'zarame', 'むひょうじょう', 'わたし、 ザラメ。\nここの しるべもり。 …… たぶん。');
  await talk(s, 'zarame', 'ふあん', 'じいちゃんが たおれて、\nわたしが かわり。 まだ、 なにも できない。');
  await talk(s, 'zarame', 'むひょうじょう', '…… じいちゃんに あって。\nいえは むらの まんなかの おく。');
  await s.move('zarame_arrive', 'rrrrrr');
  s.hide('zarame_arrive');
};

/** ザラメの おじいさん（依頼 Q42 はじめての しるべもり） */
const jiiScript: Script = async (s) => {
  if (!s.flag(NF.asked)) {
    await s.say('おお…… そくずいんの みならい さんか。\nこんな かっこうで すまんのう。', JII);
    await s.say('わしは ながく この むらの\nしるべもりを して おった。', JII);
    await s.say('いまは まごの ザラメが あとを ついだが、\nあの こは まだ じしんが なくてのう。', JII);
    await s.say('このごろ、 よるの オーロラが\nでなく なった。', JII);
    await s.say('オーロラは たびびとに きたを おしえる\nそらの しるべ。 それが きえた。', JII);
    await s.say('おまけに みずうみの こおりが\nへんに うすくて、 つりびとが おちた。', JII);
    await s.say('ザラメは こおった おがわへ\nこおりの あつさを はかりに いった。', JII);
    await s.say('どうか、 あの こを\nてつだって やって くれんか。', JII);
    await s.say('おがわは もりの ひがし、\nむらへ くる みちの みなみじゃ。', JII);
    s.set(NF.asked);
    await s.questStart(Q.q42);
    return;
  }
  if (s.flag(NF.trialOpen)) {
    if (s.quest(Q.q42) === 'done') {
      await s.say('ザラメが しれんを ひらいたと？\n…… そうか、 そうか。', JII);
      await s.questClaim(Q.q42);
    }
    if (s.flag(NF.trialDone)) await s.say('ザラメが わらって かえって きた。\nあんな かお、 ひさしぶりに みたわい。', JII);
    else await s.say('しれんの こおりは わしが はった。\nあの こなら うまく つかう じゃろう。', JII);
    return;
  }
  if (!s.flag(NF.iceChecked)) await s.say('ザラメは こおった おがわに おる。\nもりの ひがしじゃ。', JII);
  else if (!s.flag(NF.kasureBeaten)) await s.say('みずうみが へんじゃと？\n…… きを つけて いって おくれ。', JII);
  else if (!s.flag(NF.auroraTalk)) await s.say('ザラメは わしの ちちの こやに\nおるじゃろう。 みずうみの きたの きしじゃ。', JII);
  else await s.say('しるべいしは 3つ。 みずうみと、\nもりの まんなかと、 きたの みちじゃ。', JII);
};

/** 試練の 前の いっぽんみち: 上へ 歩くと しらべ、下へ（試練の あと）道具の 届け */
const gateScript: Script = async (s) => {
  const p = s.pos();
  if (p.facing === 'down') {
    if (s.flag(NF.trialDone) && !s.flag(NF.delivered)) await deliver(s);
    return;
  }
  if (s.flag(NF.trialOpen)) return;
  await s.say('こおりあなの しれん。\nとびらは かたく しまっている。');
  if (s.flag(NF.auroraTalk) && s.flag(NF.survey)) await s.say('となりで ザラメが まっている。');
  await s.move('player', 'd');
};

async function deliver(s: ScriptCtx): Promise<void> {
  await toolDelivery(s, {
    doneFlag: NF.delivered,
    hakobe: 'hakobe_sk',
    kei: 'kei_sk',
    afterNorikura: async (sc) => { await talk(sc, 'zarame', 'あまいもの', '…… のりくら。 ゆきの うえ、\nはやい。 …… いいな。'); },
    afterUkigu: async (sc) => { await talk(sc, 'zarame', 'むひょうじょう', '…… ひるの かわ、 それで わたれる。'); },
  });
}

/** 試練の 前の ザラメ（オーロラの はなしの あと。しるべいしが そろうと 試練を ひらく） */
const zarameGateScript: Script = async (s) => {
  if (!s.flag(NF.survey)) {
    await talk(s, 'zarame', 'むひょうじょう', '…… しるべいし、 まだ。\nもりの まんなかと、 きたの みち。');
    return;
  }
  await talk(s, 'zarame', 'むひょうじょう', '…… しるべいし、 そろった。\n{player}の ちず、 みせて。');
  await s.say('{player}は そくずちょうを\nザラメに みせた。');
  await talk(s, 'zarame', 'びっくり', '…… こおりの おがわ、 みずうみ、\nとまる ところまで ちゃんと かいて ある。');
  await talk(s, 'zarame', 'ふあん', 'わたし、 まだ こわい。\nしるべもり、 ちゃんと できるか。');
  await talk(s, 'zarame', 'きりっ', '…… でも、 やって みる。\nしれん、 ひらく。');
  await talk(s, 'zarame', 'むひょうじょう', 'こおりあなの いちばん おくで まってる。\n…… すべって、 きて。');
  s.set(NF.trialOpen);
  await s.fadeOut(12);
  s.hide('zarame_gate');
  await s.fadeIn(12);
  await s.say('こおりあなの しれんの とびらが\nひらいた！');
};

/** ザラメ（試練の あと むらに いる） */
const zarameTownScript: Script = async (s) => {
  await talk(s, 'zarame', 'あまいもの', '…… しれんの あと、 じいちゃんが\nはちみつの おかし、 くれた。');
  await talk(s, 'zarame', 'うれしい', '…… さむいの、 へいき。\nでも、 あまいのは もっと へいき。');
};

// ------------------------------------------------------------ 物
function objects(): MapObj[] {
  return [
    sign(3, 18, 'シラカバむら\nしるべもりの むら'),
    sign(21, 36, 'この さき こおりの みずうみ'),
    { kind: 'trigger', x: 2, y: 20, w: 1, h: 2, hideIf: NF.zarameMet, script: arriveScript },
    { kind: 'npc', id: 'zarame_arrive', x: 5, y: 18, sprite: CAST.zarame.char, facing: 'down', move: 'still', showIf: 'mh_ne_never' },
    // こおりあなの しれん（北）
    { kind: 'building', x: 16, y: 3, sprite: 'trial', to: 'trial_shirakaba', tx: 13, ty: 26 },
    sign(17, 12, 'こおりあなの しれん\nしるべもり ザラメ', { style: 'post' }),
    prop('snow_lantern', 17, 9, { light: { r: 50, color: '#ffc870' } }),
    prop('snow_lantern', 23, 9, { light: { r: 50, color: '#ffc870' } }),
    { kind: 'trigger', x: SK_GATE.x, y: SK_GATE.y, w: 1, h: 1, script: gateScript },
    { kind: 'npc', id: 'zarame_gate', x: 22, y: 12, sprite: CAST.zarame.char, facing: 'left', move: 'still',
      showIf: NF.auroraTalk, hideIf: NF.trialOpen, script: zarameGateScript },
    { kind: 'npc', id: 'zarame_town', x: 22, y: 13, sprite: CAST.zarame.char, facing: 'left', move: 'look',
      showIf: NF.trialDone, script: zarameTownScript },
    // 道具の 届けの 人（ふだんは いない）
    { kind: 'npc', id: 'hakobe_sk', x: 20, y: 13, sprite: CAST.hakobe.char, facing: 'up', move: 'still', showIf: 'mh_ne_never' },
    { kind: 'npc', id: 'kei_sk', x: 21, y: 13, sprite: CAST.kei.char, facing: 'up', move: 'still', showIf: 'mh_ne_never' },
    // 家
    { kind: 'building', x: 5, y: 23, sprite: 'heal', to: 'shirakaba_heal', ...HEAL_ENTRY },
    { kind: 'building', x: 12, y: 24, sprite: 'shop', to: 'shirakaba_shop', ...SHOP_ENTRY },
    { kind: 'building', x: 25, y: 13, sprite: 'hut_snow', to: 'shirakaba_zarame', ...HOUSE_ENTRY },
    { kind: 'building', x: 5, y: 12, sprite: 'hut_snow', to: 'shirakaba_house1', ...HOUSE_ENTRY },
    { kind: 'building', x: 27, y: 25, sprite: 'cabin', to: 'shirakaba_house2', ...HOUSE_ENTRY },
    sign(24, 16, 'しるべもりの いえ', { style: 'post' }),
    // むらの ようす
    prop('snowman', 12, 18, { text: 'まんまるの ゆきだるま。\nあたまに ちいさな つりざおが ささっている。' }),
    prop('firewood', 31, 14), prop('firewood', 32, 14), prop('sled', 11, 22, { solid: false }),
    prop('drying_rack', 33, 17, { w: 2, text: 'さかなの ひもの。\nこおりつりの えものだ。' }),
    prop('snow_lantern', 16, 22, { light: { r: 50, color: '#ffc870' } }),
    prop('snow_lantern', 23, 22, { light: { r: 50, color: '#ffc870' } }),
    prop('campfire', 24, 31, { light: { r: 80, color: '#ffb060' } }),
    prop('stump', 23, 32), prop('stump', 26, 32),
    ...([[3, 9], [10, 7], [13, 15], [30, 10], [35, 22], [35, 30], [4, 33], [14, 35], [28, 35], [11, 30]] as [number, number][])
      .map(([x, y]) => prop('birch', x, y)),
    // むらの 人（依頼）
    person(32, 21, 'worker', { id: 'kikori', facing: 'left', script: async (s) => {
      await s.say('きこりの しごとは ふゆも やすみなし。\nもりの ことなら なんでも きいてくれ。', 'きこり');
    } }),
    person(10, 31, 'hiker', { id: 'moribito', facing: 'right', script: async (s) => {
      await s.say('わしは もりびと。 ネユキの もりを\nみまわって おる。', 'もりびと');
    } }),
    person(25, 29, 'girl', { id: 'muranoko', move: 'wander', script: async (s) => {
      await s.say('ねえねえ、 オーロラって\nどうして きえちゃったの？', 'むらの こ');
    } }),
    // むらの 人
    person(15, 31, 'oldwoman', { script: async (s) => {
      await lines(s, 'おばあさん', [
        'ザラメちゃんは くちかずは すくない けど、\nほんとうは やさしい こ なのよ。',
        'あまい ものに めが ないの。\nないしょ だけどね。',
      ]);
    } }),
    person(30, 33, 'boy', { move: 'wander', text: 'みずうみの こおりの うえ、\nいっきに すべると たのしいんだ！' }),
    person(9, 20, 'man', { facing: 'right', when: { time: ['night'] }, text: 'よるの むらは しずかで いい。\nはれた よるは オーロラが みえる…… はずなんだが。' }),
  ];
}

const OBJS = objects();
export const SHIRAKABA: MapDef = {
  id: M, name: 'シラカバむら', theme: 'snow', area: 'snowforest',
  bgm: 'mh_shirakaba',
  ambience: [{ id: 'wind_plains', weather: ['blizzard'] }, { id: 'campfire', time: ['evening', 'night'], volume: 0.5 }, { id: 'wind_plains', volume: 0.3 }],
  rows: clearUnder(terrain(), OBJS),
  groundTex: SNOW_GROUND,
  objects: OBJS,
  onEnter: auroraGone,
  warps: [
    { x: 0, y: 20, to: 'neyuki', tx: 86, ty: 20, entry: 'from_shirakaba' },
    { x: 0, y: 21, to: 'neyuki', tx: 86, ty: 21, entry: 'from_shirakaba' },
    { x: 19, y: H - 1, to: 'neyuki_lake', tx: 19, ty: 1, entry: 'from_shirakaba' },
    { x: 20, y: H - 1, to: 'neyuki_lake', tx: 20, ty: 1, entry: 'from_shirakaba' },
  ],
  entries: {
    from_neyuki: { x: 1, y: 20, facing: 'right' },
    from_lake: { x: 19, y: H - 2, facing: 'up' },
    from_trial: { x: SK_TRIAL_DOOR.x, y: SK_TRIAL_DOOR.y + 1, facing: 'down' },
  },
  fly: { x: 17, y: 21 },
  townMap: { x: 0.9, y: 0.32 },
};

// ------------------------------------------------------------ 家の 中
const out = (d: { x: number; y: number }, to = M) => ({ to, x: d.x, y: d.y + 1 });

const HEAL = mhHeal('shirakaba_heal', 'シラカバの いこいのいえ', out(DOOR.heal), [
  person(2, 5, 'skier', { facing: 'right', text: 'ふぶきの ひは まえが みえない。\nむりに すすまない ことだよ。' }),
]);
const SHOP = mhShop('shirakaba_shop', 'シラカバの よろずや', out(DOOR.shop),
  ['capsule', 'good_capsule', 'drop_s', 'drop_m', 'cure_frz', 'cure_par', 'cure_all', 'repel_m', 'return_thread'],
  [{ badges: 4, items: ['high_capsule', 'drop_l'] }]);

const ZARAME_HOME = mhHouse('shirakaba_zarame', 'しるべもりの いえ', out(DOOR.zarame), [
  { kind: 'npc', id: 'zarame_jii', x: 7, y: 3, sprite: 'oldman', facing: 'left', move: 'still', script: jiiScript },
  { kind: 'npc', id: 'zarame_home', x: 3, y: 4, sprite: CAST.zarame.char, facing: 'right', move: 'still',
    showIf: NF.zarameMet, hideIf: NF.asked, script: async (s) => {
      await talk(s, 'zarame', 'むひょうじょう', '…… じいちゃん、 ねてる。\nはなし、 きいて あげて。');
    } },
  sign(4, 2, 'かべに かかった ふるい つりざお。\nえに「しるべもり」と ほって ある。', { style: 'none' }),
], 'b');

const HOUSE1 = mhHouse('shirakaba_house1', 'シラカバの いえ', out(DOOR.house1), [
  person(3, 4, 'woman', { facing: 'right', script: async (s) => {
    await s.say('おとなりの ザラメちゃん、 まいばん\nこおりの うえで すべる れんしゅう してるの。', 'おかあさん');
  } }),
  person(6, 3, 'girl', { facing: 'left', text: 'オーロラの よるは みずうみの しまに\nいくと いちばん よく みえるんだって！' }),
]);

const HOUSE2 = mhHouse('shirakaba_house2', 'きこりの いえ', out(DOOR.house2), [
  person(4, 3, 'oldman', { facing: 'down', script: async (s) => {
    await s.say('みずうみの きたの きしの こやは\nザラメの ひいじいさんの ものじゃ。', 'おじいさん');
    await s.say('くすしでも あった ひとでな。\nふしぎな ことを かきのこして おった。', 'おじいさん');
  } }),
], 'b');

/** 先代の しるべもりの 小屋（みずうみの きたの きし） */
const CABIN = mhHouse('neyuki_cabin', 'せんだいの しるべもりの こや', { to: 'neyuki_lake', x: 29, y: 8 }, [
  { kind: 'npc', id: 'zarame_cabin', x: 6, y: 3, sprite: CAST.zarame.char, facing: 'down', move: 'still',
    showIf: NF.st1, hideIf: NF.trialOpen, script: zarameCabinScript },
  prop('desk', 5, 2, { script: cabinJournalScript }),
  prop('stove', 8, 2),
]);
/** 森の おくの りょうしの こや（依頼 Q45） */
const HUT = mhHouse('neyuki_hut', 'りょうしの こや', { to: 'neyuki', x: 8, y: 11 }, [
  prop('desk', 4, 2, { script: hutScript }),
  prop('firewood', 7, 2),
], 'b');

export const SHIRAKABA_ROOMS: MapDef[] = [HEAL, SHOP, ZARAME_HOME, HOUSE1, HOUSE2, CABIN, HUT];
