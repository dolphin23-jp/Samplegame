/**
 * イタダキむら（`itadaki`。40×40。docs/v2/WORLD.md §4.14・STORY.md §3.9 トウゲ）と 家の 中。
 * いただきの かたに ある 乗り手の むら。東と 南は 雲の うみに おちる がけ。しるべもりは 滑空の 乗り手 トウゲ。
 *  - 西が あまのふち（from_amanofuchi）。北に かぜのぼりの どうじょう（トウゲが ひらくと 入れる）。
 *  - 試練の 前の いっぽんみち（GATE）: 上へ 歩くと しらべ、下へ（試練の あと）道具の 届け（../toolDelivery.ts）。
 *  - 古老の 家に のりての 日誌（伝承 25）。
 */
import type { MapDef, MapObj, Script, ScriptCtx } from '../../types';
import { CAST, talk } from '../cast';
import { HEAL_ENTRY, HOUSE_ENTRY, mhHeal, mhHouse, mhShop, SHOP_ENTRY } from '../chuuban/common';
import { lines, person, prop, sign } from '../hatenashi/common';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { toolDelivery } from '../toolDelivery';
import { fogUntilKasure } from './events';
import { AM, LM, Q } from './flags';
import { HIGHLAND_GROUND, HIGHLAND_LOOK, highlandScenery } from './look';

const W = 40;
const H = 40;
const M = 'itadaki';
const ELDER = 'むらの おばば';

/** 試練の 入口・その 前の いっぽんみち */
export const IT_TRIAL_DOOR = { x: 20, y: 8 };
export const IT_GATE = { x: 20, y: 10 };

const DOOR = {
  heal: { x: 8, y: 27 },
  shop: { x: 14, y: 27 },
  touge: { x: 28, y: 16 },
  elder: { x: 7, y: 15 },
  work: { x: 29, y: 28 },
  house: { x: 14, y: 32 },
};

function terrain(): string[] {
  const g = new Grid(W, H, '.');
  // 北と 西は 木、東と 南は 雲の うみへ おちる がけ
  g.paint('T', (x, y) => (y < 2 || x < 2 || (y < 3 && noise(x, y, 1501) > 0.4)) && x < 36);
  g.paint('C', (x, y) => x >= 37 || y >= 37 || (x >= 35 && noise(x, y, 1502) > 0.5) || (y >= 35 && noise(x, y, 1503) > 0.5));
  g.paint('"', (x, y) => smooth(x, y, 4, 1504) > 0.72 && (x > 31 || y > 31), '.');
  // 道（西の 入口・北の 試練・南の 見晴らし）
  g.rect(0, 20, 3, 2, '=');
  g.path([[0, 20], [31, 20]], '=', 2);
  g.path([[19, 12], [19, 33]], '=', 2);
  g.rect(18, 9, 5, 3, 'T').set(IT_GATE.x, 9, '=').set(IT_GATE.x, 10, '=').set(IT_GATE.x, 11, '=');
  g.path([[8, 28], [31, 28]], '=', 1);
  g.path([[DOOR.elder.x, 16], [DOOR.elder.x, 19]], '=', 1);
  g.path([[DOOR.touge.x, 17], [DOOR.touge.x, 19]], '=', 1);
  g.path([[DOOR.house.x, DOOR.house.y + 1], [19, DOOR.house.y + 1]], '=', 1);
  // 南東の みはらし（がけの はし）
  g.rect(28, 31, 6, 4, '.', '"');
  return g.rows();
}

// ------------------------------------------------------------ 人の 台本
/** はじめて むらに 入った: トウゲが こどもたちに 滑空を おしえて いる → たのみ（依頼 Q57） */
const arriveScript: Script = async (s) => {
  if (s.flag(AM.met)) return;
  s.set(AM.met);
  s.dismount();
  await s.say('かぜぐるまが からから まわる\nたかい ところの むら。');
  await talk(s, 'touge', 'きあい', 'ほら そこ！ ほを たたむのが\nおそい！ もう いっかい！');
  s.show('touge_arrive', 5, 18);
  s.face('touge_arrive', 'down');
  await s.exclaim('touge_arrive');
  s.face('player', 'up');
  await talk(s, 'touge', 'びっくり', 'お？ みない かおだね。\n…… その うでの しるし、 そくずいん？');
  await talk(s, 'touge', 'にかっ', 'あたしは トウゲ！ ここの しるべもりで\nかざうけの せんせいさ！');
  await talk(s, 'touge', 'むすっ', '…… なのに いま、 こまってる。\nうきいわの ながれが めちゃくちゃ なんだ。');
  await talk(s, 'touge', 'むすっ', 'どこかで ふえみたいな おとが すると、\nかぜが ぐるっと まわる。');
  if (s.flag(AM.childFound)) {
    await s.say('{player}は ながされた うきいわの\nうえの ソヨの ことを はなした。');
    await talk(s, 'touge', 'なみだ', 'ソヨを みたの！？ よかった……\nあさから かえって こないんだ。');
  } else {
    await talk(s, 'touge', 'なみだ', 'それに でしの ソヨが あさから\nもどらない。 いわごと ながされたかも。');
  }
  await talk(s, 'touge', 'きあい', 'たのむ！ てを かして くれ！\n…… でも その まえに。');
  await talk(s, 'touge', 'にかっ', 'ふもとの れんしゅうの だいから\nみなみの まとまで とんで みせな。');
  await talk(s, 'touge', 'にかっ', 'くもの うえを とべる やつ じゃなきゃ\nソヨの ところには いけない からね！');
  await talk(s, 'touge', 'むすっ', 'ソヨは にしの くもの うえ。 ふもとの\nにしの はなの だいから みえる はずだ。');
  s.set(AM.asked);
  await s.questStart(Q.q57);
  // おばあさん（10,18）の てまえまで あるいて いく
  await s.move('touge_arrive', 'rrrr');
  s.hide('touge_arrive');
  // どうじょうの 前で まつ（showIf は 入りなおす まで かわらないので ここで 出す）
  s.show('touge_gate', 22, 12);
};

/** 試練の 前の トウゲ（たのみの あと。しるべいしが そろって いただきを 見たら 試練を ひらく） */
const tougeGateScript: Script = async (s) => {
  if (!s.flag(AM.course) && !s.flag(AM.childSaved)) {
    await talk(s, 'touge', 'にかっ', 'ふもとの れんしゅうの だいから\nみなみへ とんで、 はたに さわりな！');
    await talk(s, 'touge', 'むすっ', 'ソヨは にしの くもの うえ……\nはやく みつけて やりたい。');
    return;
  }
  if (!s.flag(AM.childSaved)) {
    await talk(s, 'touge', 'にかっ', 'いい とびっぷり だったよ！\nつぎは ソヨだ。 にしの くもの うえ！');
    return;
  }
  if (!s.flag(AM.kasureBeaten)) {
    await talk(s, 'touge', 'むすっ', 'ソヨは うちで ねてる。 ありがとな。\n…… あの やぐら、 ゆるせない。');
    await talk(s, 'touge', 'きあい', 'たかだいの みなみの やぐら！\nあたしも あとから いく！');
    return;
  }
  if (!s.flag(AM.peakView)) {
    await talk(s, 'touge', 'にかっ', 'ふえも やぐらも かたづいた！\nいただきに いって ごらん。');
    await talk(s, 'touge', 'にかっ', 'きりが はれた ひの いただきは\nとくべつ なんだ。');
    return;
  }
  if (!s.flag(AM.survey)) {
    await talk(s, 'touge', 'にかっ', 'しるべいしは やぐらの した、\nかぜみの おか、 いただきの 3つ。');
    return;
  }
  await talk(s, 'touge', 'にかっ', 'しるべいし、 そろった みたいだね！\nちず、 みせて ごらん。');
  await s.say('{player}は そくずちょうを\nトウゲに みせた。');
  await talk(s, 'touge', 'びっくり', 'うきいわの みちまで かいて ある。\nあさと ゆうがたの ながれ まで！');
  await talk(s, 'touge', 'なみだ', 'いただきで とうの かげを みたって？\n…… あたしも ちいさい ころ みた。');
  await talk(s, 'touge', 'なみだ', 'だれも しんじて くれなかった けど、\n…… うそじゃ なかったんだ。');
  await talk(s, 'touge', 'きあい', 'よし！ どうじょうを ひらく！\nいちばん うえまで とんで きな！');
  s.set(AM.trialOpen);
  // 依頼 Q57（そらの はしり）の さいごの 段も ここで おわる。ほかの しるべ守と おなじく その場で ほうこく
  if (s.quest(Q.q57) === 'done') await s.questClaim(Q.q57);
  await s.fadeOut(12);
  s.hide('touge_gate');
  await s.fadeIn(12);
  await s.say('かぜのぼりの どうじょうの とびらが\nひらいた！');
};

/** 試練の 前の いっぽんみち: 上へ 歩くと しらべ、下へ（試練の あと）道具の 届け */
const gateScript: Script = async (s) => {
  const p = s.pos();
  if (p.facing === 'down') {
    if (s.flag(AM.trialDone) && !s.flag(AM.delivered)) await deliver(s);
    return;
  }
  if (s.flag(AM.trialOpen)) return;
  await s.say('かぜのぼりの どうじょう。\nとびらは かたく しまっている。');
  if (s.flag(AM.asked)) await s.say('となりで トウゲが うでを くんでいる。');
  await s.move('player', 'd');
};

async function deliver(s: ScriptCtx): Promise<void> {
  await toolDelivery(s, {
    doneFlag: AM.delivered,
    hakobe: 'hakobe_it',
    kei: 'kei_it',
    afterNorikura: async (sc) => { await talk(sc, 'touge', 'にかっ', 'のりくらか！ はしるのも\nいい もんだよ！'); },
    afterUkigu: async (sc) => { await talk(sc, 'touge', 'にかっ', 'みずは にがて なんだ。\nうらやましいね！'); },
  });
}

/** トウゲ（試練の あと むらに いる） */
const tougeTownScript: Script = async (s) => {
  await talk(s, 'touge', 'おおわらい', 'あっはっは！ あんたの とびかた、\nむらじゅうの こに じまん したよ！');
  await talk(s, 'touge', 'にかっ', 'はしって、 とんで、 なぐる！\nそれで ぜんぶ！ …… また おいで！');
};

/** ソヨ（たすけた あと。トウゲの いえの まえ） */
const soyoScript: Script = async (s) => {
  const n = 'ソヨ';
  if (!s.flag(AM.soyoThanks)) {
    await s.say('{player}さん！ たすけて くれて\nほんとうに ありがとう！', n);
    await s.say('これ、 わたしの たからもの。\nかぜの つよい ひに ひろったの。', n);
    await s.give('charm_flying');
    s.set(AM.soyoThanks);
    return;
  }
  if (s.flag(AM.trialDone)) await s.say('せんせいに かつ なんて すごい！\nわたしも はやく いちにんまえに なる！', n);
  else await s.say('あたらしい ほ、 せんせいが\nぬって くれるって！', n);
};

/** 古老の 家の のりての 日誌（伝承 25） */
const journalScript: Script = async (s) => {
  await s.say('ふるい のりての にっし。\nひらいた ページに こう ある。');
  await s.say('「そらが さけた ひ。\nわたしは くもの うえを とんでいた」');
  await s.say('「とうの うえで ひかりが はじけ、\nそらに ひびが はしった」');
  await s.say('「ひびは すぐに きりで うまった。\nあれは なんだったのか」');
  s.set(AM.riderJournal);
  await s.landmark(LM.noriteIe);
};

const elderScript: Script = async (s) => {
  await lines(s, ELDER, [
    'わしは むかし、 くもの うえを\nとびまわる のりて だった。',
    'その にっしは わかい ころの もの。\nそらが さけた ひの ことも かいて ある。',
  ]);
  if (s.flag(AM.peakView)) await s.say('いただきで とうを みた？\n…… そうかい。 まだ たって おったか。', ELDER);
  else await s.say('きりの むこうには なにかが ある。\nわしは そう しんじとるよ。', ELDER);
};

// ------------------------------------------------------------ 物
function objects(): MapObj[] {
  return [
    sign(3, 18, 'イタダキむら\nのりての むら'),
    { kind: 'trigger', x: 2, y: 20, w: 1, h: 2, hideIf: AM.met, script: arriveScript },
    { kind: 'npc', id: 'touge_arrive', x: 5, y: 18, sprite: CAST.touge.char, facing: 'down', move: 'still', showIf: 'mh_am_never' },
    // かぜのぼりの どうじょう（北）
    { kind: 'building', x: 16, y: 3, sprite: 'trial', to: 'trial_itadaki', tx: 13, ty: 29 },
    sign(17, 12, 'かぜのぼりの どうじょう\nしるべもり トウゲ', { style: 'post' }),
    prop('windsock', 17, 9), prop('windsock', 23, 9),
    { kind: 'trigger', x: IT_GATE.x, y: IT_GATE.y, w: 1, h: 1, script: gateScript },
    { kind: 'npc', id: 'touge_gate', x: 22, y: 12, sprite: CAST.touge.char, facing: 'left', move: 'still',
      showIf: AM.asked, hideIf: AM.trialOpen, script: tougeGateScript },
    { kind: 'npc', id: 'touge_town', x: 22, y: 13, sprite: CAST.touge.char, facing: 'left', move: 'look',
      showIf: AM.trialDone, script: tougeTownScript },
    // 道具の 届けの 人（ふだんは いない）
    { kind: 'npc', id: 'hakobe_it', x: 20, y: 13, sprite: CAST.hakobe.char, facing: 'up', move: 'still', showIf: 'mh_am_never' },
    { kind: 'npc', id: 'kei_it', x: 21, y: 13, sprite: CAST.kei.char, facing: 'up', move: 'still', showIf: 'mh_am_never' },
    // 家
    { kind: 'building', x: 5, y: 23, sprite: 'heal', to: 'itadaki_heal', ...HEAL_ENTRY },
    { kind: 'building', x: 12, y: 24, sprite: 'shop', to: 'itadaki_shop', ...SHOP_ENTRY },
    { kind: 'building', x: 26, y: 13, sprite: 'house_red', to: 'itadaki_touge', ...HOUSE_ENTRY },
    { kind: 'building', x: 5, y: 12, sprite: 'house_blue', to: 'itadaki_elder', ...HOUSE_ENTRY },
    { kind: 'building', x: 27, y: 25, sprite: 'cabin', to: 'itadaki_work', ...HOUSE_ENTRY },
    { kind: 'building', x: DOOR.house.x - 2, y: DOOR.house.y - 3, sprite: 'house_green', to: 'itadaki_house', ...HOUSE_ENTRY },
    sign(25, 17, 'トウゲの いえ\nかざうけ おしえます', { style: 'post' }),
    sign(26, 29, 'ほの したてや', { style: 'post' }),
    // むらの ようす（かざぐるま・ほの たな）
    prop('windmill', 33, 12, { text: 'おおきな かざぐるま。\nむらの こなを ひいている。', landmark: LM.kazaguruma }),
    prop('windmill_small', 10, 9), prop('windmill_small', 31, 22),
    prop('glider_rack', 23, 24, { w: 2, text: 'こどもたちの れんしゅう よう の ほ。\nどれも つぎはぎ だらけ だ。' }),
    prop('firewood', 3, 30), prop('barrel', 24, 30), prop('barrel', 25, 30),
    prop('cairn', 32, 33, { text: 'がけの はしの つみいし。\nくもの うみが どこまでも ひろがる。' }),
    // むらの 人
    { kind: 'npc', id: 'soyo_v', x: 30, y: 18, sprite: 'girl', facing: 'left', move: 'look', showIf: AM.childSaved, script: soyoScript },
    person(24, 26, 'girl', { id: 'kazauke_ko', facing: 'down', script: async (s) => {
      await s.say('かっくう きょうそう、 だれか\nいっしょに やって くれないかなあ。', 'かざうけの こ');
    } }),
    person(22, 23, 'boy', { move: 'wander', script: async (s) => {
      if (!s.flag(AM.childSaved)) await s.say('ソヨねえちゃん、 まだ かえって こない。\n…… だいじょうぶ かな。', 'むらの こ');
      else await s.say('ソヨねえちゃんが かえって きた！\nそくずいんの ひと、 ありがとう！', 'むらの こ');
    } }),
    person(10, 18, 'oldwoman', { script: async (s) => {
      await s.say('トウゲは こえが おおきくて ね。\nむらじゅう どこに いても きこえるよ。', 'おばあさん');
      await s.say('でも うそを つくと すぐ わかるの。\nだまって むすっと するからね。', 'おばあさん');
    } }),
    person(30, 33, 'hiker', { facing: 'right', script: async (s) => {
      if (!s.flag(AM.kasureBeaten)) await s.say('くもの うみの むこうに のろしの けむり。\n…… きょうは きりで みえないな。', 'たびびと');
      else await s.say('はれた ひは ノロシの のろしが\nよく みえる。 いい ながめ だろう？', 'たびびと');
    } }),
    person(9, 20, 'man', { facing: 'right', when: { time: ['night'] }, text: 'よるの むらは かぜが やむ。\nうきいわも ひと やすみ さ。' }),
  ];
}

const OBJS = objects();
const ROWS = (() => {
  // 人・看板・置き物の 下の 木と 草を どける
  const g = terrain().map((r) => [...r]);
  for (const o of OBJS) if (o.kind !== 'building' && o.kind !== 'trigger' && 'T"'.includes(g[o.y]?.[o.x] ?? '')) g[o.y][o.x] = '.';
  return g.map((r) => r.join(''));
})();
export const ITADAKI: MapDef = {
  id: M, name: 'イタダキむら', theme: 'highland', area: 'highland',
  bgm: 'mh_highland',
  ambience: [{ id: 'wind_plains', weather: ['storm'] }, { id: 'wind_plains', volume: 0.35 }],
  rows: ROWS,
  objects: OBJS,
  groundTex: HIGHLAND_GROUND,
  look: HIGHLAND_LOOK,
  // むらの ふちの もりに かざぬのの さおと いしづみ（木の マス。見るだけ）
  scenery: [
    ...highlandScenery(ROWS, 2711, 0.5),
    ...([[1, 4], [1, 18], [1, 31], [4, 2], [24, 2], [34, 2]] as [number, number][]).map(([x, y]) => ({ sprite: 'streamer_pole', x, y, cover: true })),
    ...([[1, 8], [1, 25], [9, 2], [29, 2]] as [number, number][]).map(([x, y]) => ({ sprite: 'cairn_grey', x, y, cover: true })),
  ],
  onEnter: fogUntilKasure,
  warps: [
    { x: 0, y: 20, to: 'amanofuchi', tx: 94, ty: 10, entry: 'from_itadaki' },
    { x: 0, y: 21, to: 'amanofuchi', tx: 94, ty: 11, entry: 'from_itadaki' },
  ],
  entries: {
    from_amanofuchi: { x: 1, y: 20, facing: 'right' },
    from_trial: { x: IT_TRIAL_DOOR.x, y: IT_TRIAL_DOOR.y + 1, facing: 'down' },
  },
  fly: { x: 17, y: 21 },
  townMap: { x: 0.9, y: 0.16 },
};

// ------------------------------------------------------------ 家の 中
const out = (d: { x: number; y: number }, to = M) => ({ to, x: d.x, y: d.y + 1 });

const HEAL = mhHeal('itadaki_heal', 'イタダキの いこいのいえ', out(DOOR.heal), [
  person(2, 5, 'hiker', { facing: 'right', text: 'あらしの ひは とびだしだいに\nちかよるなよ。 ほが やぶける。' }),
]);
const SHOP = mhShop('itadaki_shop', 'イタダキの よろずや', out(DOOR.shop),
  ['good_capsule', 'high_capsule', 'drop_m', 'drop_l', 'cure_all', 'revive', 'repel_l', 'return_thread'],
  [{ badges: 7, items: ['pp_drop'] }]);

const TOUGE_HOME = mhHouse('itadaki_touge', 'トウゲの いえ', out(DOOR.touge), [
  sign(4, 2, 'かべに かざった おおきな ほ。\nあかい しまの まんなかに やぶれた あと。', { style: 'none' }),
  person(6, 4, 'woman', { facing: 'left', script: async (s) => {
    await s.say('トウゲの あね です。 あの こ、\nむかし くもの うみに おちかけて ね。', 'トウゲの あね');
    await s.say('きりの むこうに とうを みたって\nいったけど、 だれも しんじなかったの。', 'トウゲの あね');
  } }),
], 'b');

const ELDER_HOME = mhHouse('itadaki_elder', 'むらの おばばの いえ', out(DOOR.elder), [
  person(6, 3, 'oldwoman', { id: 'elder', facing: 'down', script: elderScript }),
  prop('desk', 3, 4, { script: journalScript }),
]);

const WORKSHOP = mhHouse('itadaki_work', 'ほの したてや', out(DOOR.work), [
  person(4, 3, 'worker', { facing: 'down', script: async (s) => {
    if (s.flag(AM.sailBlue)) {
      await s.say('あおい しまの ほ、 にあってるよ！\nくもの いろに よく はえる。', 'したてや');
      return;
    }
    await s.say('ほの つくろいなら まかせな。\nかっくう きょうそうで かったら、', 'したてや');
    await s.say('あんたの ほの しまを\nそめなおして やるよ。', 'したてや');
  } }),
  prop('glider_rack', 6, 2, { w: 2 }),
], 'b');

const HOUSE = mhHouse('itadaki_house', 'イタダキの いえ', out(DOOR.house), [
  person(3, 4, 'man', { facing: 'right', text: 'うきいわは あさ ひがし、 ゆうがた にし。\nむらの こは みんな うたで おぼえる。' }),
  person(6, 3, 'boy', { facing: 'left', text: 'うきいわの のりつぎ、 あさに やると\nにしから ひがしまで いっきに いけるんだ！' }),
]);

export const ITADAKI_ROOMS: MapDef[] = [HEAL, SHOP, TOUGE_HOME, ELDER_HOME, WORKSHOP, HOUSE];
