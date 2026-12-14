/**
 * ミツケじま（`mitsuke`。40×40。docs/v2/WORLD.md §4.13・STORY.md §3.9 オトギ・§5.5 C3）と 家の 中。
 * ちずに のって いない 霧の 島の 村。島の 人は「みつけないで」と いう（ふだんは 霧の 日だけ そとに 出る）。
 *  - ひがし: ミシラズの うみへ（森の みち）。はじめて 入ると 島の 人と オトギ（依頼 Q55 みつけて／みつけないで）
 *  - まんなか: ひろばの しるべいし（2）と うたう としより（伝承 22）
 *  - きた: おとぎの にわ（試練）。にし: オトギの いえ・よりあいじょ（ミツケじまの かきかたを えらぶ。変数 mh_mitsuke_choice）
 *  - みなみ: まいごの こ ミオの いえ・いえ 2。ひがし: いこいの いえ・みせ
 *  - えらんだ かきかたで 村の 人の ことばが かわる（choiceLine）
 *  - 試練の あと 試練の 前の みちを 下へ 歩くと 道具の 届け（../toolDelivery.ts）
 */
import { pcScript, reliefScript, restScript } from '../../maps/common';
import type { MapDef, MapObj, SceneryDef, Script, ScriptCtx } from '../../types';
import { CAST, talk } from '../cast';
import { approach, item, lines, person, prop, sign } from '../hatenashi/common';
import { Grid } from '../hatenashi/grid';
import { toolDelivery } from '../toolDelivery';
import { AMB, AREA, BGM_MITSUKE, MAP, stoneScript } from './common';
import { CHOICE, LM, MI, Q, VAR_CHOICE } from './flags';

const W = 40;
const H = 40;
const M = MAP.village;

export const VILLAGE_EAST = { x: 39, y: 20 };
export const TRIAL_DOOR = { x: 19, y: 9 };
/** 試練の 前の みち（上へ 歩くと しらべ、下へ（試練の あと）道具の 届け） */
export const TRIAL_GATE = { x: 19, y: 11 };
export const STONE2 = { x: 22, y: 18 };

/** 建物の 扉（BUILDINGS の door）の マス */
const DOOR = {
  otogi: { x: 7, y: 15 },
  yoriai: { x: 7, y: 27 },
  heal: { x: 29, y: 14 },
  shop: { x: 30, y: 27 },
  house1: { x: 13, y: 32 },
  house2: { x: 24, y: 32 },
};

// ------------------------------------------------------------ 地形
function rows(): string[] {
  const g = new Grid(W, H, '~');
  g.ellipse(19, 20, 18, 17, 's');
  g.ellipse(19, 20, 16, 15, '.');
  // もりの ふち（きりの なかの 村を かこむ）
  g.paint('T', (x, y) => {
    const dx = (x - 19) / 16;
    const dy = (y - 20) / 15;
    const r = dx * dx + dy * dy;
    return r > 0.78 && r <= 1 && !(y >= 18 && y <= 22 && x > 19);
  }, '.');
  // ひろば と みち
  g.ellipse(19, 20, 4, 3, '=');
  g.path([[19, 10], [19, 34]], '=');
  g.path([[7, 20], [39, 20]], '=');
  g.rect(34, 19, 6, 3, '=');
  g.path([[7, 16], [7, 20]], '=');
  g.path([[7, 28], [7, 30], [19, 30]], '=');
  g.path([[29, 15], [29, 20]], '=');
  g.path([[30, 28], [30, 30], [19, 30]], '=');
  g.path([[13, 33], [13, 34], [24, 34], [24, 33]], '=');
  // みなみの はま と ふなつき
  g.rect(17, 36, 5, 2, 's');
  // もりの ふちに かかる 家（オトギの いえ・よりあいじょ）の 下と 扉の まえは ひらく
  g.paint('.', (x, y) => g.get(x, y) === 'T' && ((x >= 5 && x < 10 && y >= 12 && y < 16) || (x >= 4 && x < 10 && y >= 23 && y < 28)));
  for (const d of [...Object.values(DOOR), TRIAL_DOOR]) g.set(d.x, d.y, '=');
  return g.rows();
}

// ------------------------------------------------------------ えらんだ かきかたで かわる ことば
/** よりあいの あと（mh_mitsuke_choice）で ことばを かえる。まだ なら before */
async function choiceLine(s: ScriptCtx, who: string, before: string, after: [string, string, string]): Promise<void> {
  if (!s.flag(MI.meeting)) { await s.say(before, who); return; }
  const c = s.getVar(VAR_CHOICE);
  await s.say(after[c === CHOICE.all ? 0 : c === CHOICE.dotted ? 1 : 2], who);
}

// ------------------------------------------------------------ できごと
/** はじめて 村に 入った とき（「みつけないで」と オトギ） */
const arriveScript: Script = async (s) => {
  if (s.flag(MI.found)) return;
  await s.say('きりが すうっと うすく なった。\nもりの おくに むらが ある……！');
  await s.landmark(LM.mitsuke);
  s.faceToPlayer('mt_isl1');
  await s.exclaim('mt_isl1');
  await s.say('…… みつけないで！', 'しまびと');
  s.faceToPlayer('mt_isl2');
  await s.say('そとの ひと だ……！\nちずの ひと だ！', 'しまびと');
  await s.wait(20);
  await talk(s, 'otogi', 'にんまり', 'これ これ、 おきゃくさんを\nこまらせる もんじゃ ないよ。');
  await approach(s, 'otogi_greet', 4, ['left', 'up', 'down']);
  await talk(s, 'otogi', 'にんまり', 'むかし むかし…… と いっても、\nきのうの はなし だけどね。');
  await talk(s, 'otogi', 'わらう', 'あたしは オトギ。 この ミツケじまの\nはなしや で、 しるべもり さ。');
  await talk(s, 'otogi', 'ないしょ', 'ここは ちずに のって いない しま。\nだから みんな「みつけないで」って いう。');
  await talk(s, 'otogi', 'かなしむ', 'でも ね。 このごろ こどもが\nきりの なかで かえりみちを わすれるんだ。');
  await talk(s, 'otogi', 'みすえる', 'まいごを よぶ しまの うたが\nきえちゃった から さ。');
  await talk(s, 'otogi', 'ないしょ', 'うたは ときの しまの いしに ねむってる。\nあさの しま、 よるの しま、 かがみじま。');
  await talk(s, 'otogi', 'にんまり', 'うたを 3つ ききに いって おくれ。\nしまは じかんで あらわれるからね。');
  s.set(MI.found);
  s.set(MI.asked);
  await s.questStart(Q.q55);
  await s.fadeOut(12);
  s.hide('otogi_greet');
  await s.fadeIn(12);
};

/** ひろばの オトギ（うたを あつめる あいだ） */
const otogiVillageScript: Script = async (s) => {
  const n = [MI.songAsa, MI.songYoru, MI.songKagami].filter((f) => s.flag(f)).length;
  await talk(s, 'otogi', 'にんまり', `うたは いま ${n} つ。\nあと ${3 - n} つ だね。`);
  if (!s.flag(MI.songAsa)) await talk(s, 'otogi', 'ないしょ', 'あさの しまは あさと ひる。\nきたにしの きりの なかさ。');
  if (!s.flag(MI.songYoru)) await talk(s, 'otogi', 'ないしょ', 'よるの しまは ゆうがたと よる。\nみなみにしの うみに でる。');
  if (!s.flag(MI.songKagami)) {
    await talk(s, 'otogi', 'みすえる', 'かがみじまは ひると ゆうがた。\nあめの ひも うみに うつって でる。');
    await talk(s, 'otogi', 'かなしむ', '…… でも この ごろ かがみじまから\nうたが きこえないんだ。 へんだね。');
  }
  await talk(s, 'otogi', 'わらう', 'つかれたら あたしの いえで\nひとやすみ して いきな。');
};

/** ひろばの しるべいし（2） */
const stone2 = stoneScript(MI.st2, 'ミツケじま');

/** うたう としより（伝承 22）。よりあいの あとは えらんだ かきかたで ことばが かわる */
const elderScript: Script = async (s) => {
  const n = 'うたう としより';
  if (!s.flag(MI.song)) {
    await s.say('♪ みつけないで、 わたしたちを。\n♪ みつけて、 まいごの こ を……', n);
    await s.say('むかしから ある しまの うた じゃ。\nはんぶんは わすれて しもうたがの。', n);
    s.set(MI.song);
    await s.landmark(LM.mitsuke);
    return;
  }
  await choiceLine(s, n, 'うたの つづきは ときの しまの\nいしが おぼえて おる はずじゃ。', [
    'ちずに ぜんぶ のる か……。\nうたも ちずに かいて おいて くれ。',
    'ときどき みえる しま。 ふふ、\nうたの とおりじゃ。 よい かきかた じゃ。',
    'かかずに おいて くれたか。\nうたは わしらで まもって いくよ。',
  ]);
};

/** りょうし（えらんだ かきかたで かわる） */
const fisherScript: Script = async (s) => {
  await choiceLine(s, 'りょうし', 'きりの ひ いがいは うみに でない。\nみつかったら こまる からな。', [
    'ちずに のったら ノロシの ふねが くる。\nさかなを うれる かも しれんな！',
    'てんせんの しま、か。 きりの ひだけ\nあう ともだち みたいで わるくない。',
    'しずかな うみの まま だ。\nあんたが だまって いて くれた おかげ だ。',
  ]);
};

/** ミオの かあさん（まいごの こ） */
const motherScript: Script = async (s) => {
  const n = 'ミオの かあさん';
  if (!s.flag(MI.kidFound)) {
    await s.say('むすめの ミオが きりの なかで\nいなく なったの……！', n);
    await s.say('ふえの おとが にしの こじまの\nほうから きこえた きが する。', n);
    return;
  }
  if (!s.flag(MI.kidHome)) {
    s.set(MI.kidHome);
    await s.say('ミオを つれて かえって くれたのね。\nほんとうに ありがとう……！', n);
    await s.say('これ、 しまの ひとが きりの ひに\nつかう ものよ。 もって いって。', n);
    await s.give('repel_l', 3);
    return;
  }
  await choiceLine(s, n, 'ミオ、 もう ひとりで\nきりの ひに でちゃ だめよ。', [
    'ちずに のったら まいごに なっても\nさがして もらえる かしら。',
    'ときどき みえる しま…… ミオが\nえに かいて いたわ。',
    'ちずに ない しまの まま。\nでも もう まいごは だいじょうぶ。',
  ]);
};

/** ミオ（まいごの こ。かえった あと） */
const mioScript: Script = async (s) => {
  await choiceLine(s, 'ミオ', 'きりの なかで うたが きこえなく\nなって、 みちが わからなく なったの。', [
    'ちずに のったら ほかの しまの\nこと ともだちに なれるかな！',
    'てんせんの しまって、 かくれんぼ\nみたいで たのしい！',
    'ないしょの しま！\n{player}と ミオだけの ひみつ だね！',
  ]);
};

/** しまの こ（依頼 Q54）。依頼の あとの ひとこと */
const shimakoScript: Script = async (s) => {
  if (s.quest(Q.q54) === 'claimed') {
    await s.say('ときの しまの こ、 ぜんぶ みた！\nずかんに かいて いい？ …… ないしょ だよ！', 'しまの こ');
    return;
  }
  await s.say('ときの しまには じかんごとに\nちがう こが いるんだって！', 'しまの こ');
};

/** 試練の 前の みち: 上へ 歩くと しらべ、下へ（試練の あと）道具の 届け */
const gateScript: Script = async (s) => {
  const p = s.pos();
  if (p.facing === 'down') {
    if (s.flag(MI.trialDone) && !s.flag(MI.delivered)) await deliver(s);
    return;
  }
  const n = 'おとぎの でし';
  if (!s.flag(MI.trialOpen)) {
    s.faceToPlayer('mt_trial_deshi');
    await s.say('おとぎの にわは いま しめきり。\nオトギさまが よりあいを まってるの。', n);
    await s.move('player', 'd');
    return;
  }
  if (!s.flag(MI.survey)) {
    s.faceToPlayer('mt_trial_deshi');
    await s.say('あらまし図が まだ みたいね。\nミシラズの しるべいしは 3つ よ。', n);
    await s.say('ブイの こじま、 この ひろば、\nみなみの くろいわ に ひとつ ずつ。', n);
    await s.move('player', 'd');
  }
};

const deliverScript: Script = async (s) => {
  if (s.flag(MI.trialDone) && !s.flag(MI.delivered)) await deliver(s);
};

async function deliver(s: ScriptCtx): Promise<void> {
  await toolDelivery(s, {
    doneFlag: MI.delivered,
    hakobe: 'hakobe_mt',
    kei: 'kei_mt',
    from: ['down', 'left', 'right'],
  });
  s.set(MI.delivered); // toolDelivery が doneFlag で 立てる（ここでも 立てて おく）
  await talk(s, 'otogi', 'わらう', 'おやおや、 にぎやか だね。\nこれも あとで おはなしに しよう。');
}

// ------------------------------------------------------------ 物
function objects(): MapObj[] {
  return [
    // ---- ひがしの いりぐち
    sign(35, 18, 'ミツケじま\nちずに ない しまの むら', { style: 'board' }),
    { kind: 'trigger', x: 36, y: 19, w: 1, h: 3, hideIf: MI.found, script: arriveScript },
    person(33, 18, 'oldwoman', { id: 'mt_isl1', facing: 'right', move: 'look', text: '…… みつかって しまったら\nしかたないね。 ゆっくり して おいき。' }),
    person(32, 22, 'man', { id: 'mt_isl2', facing: 'right', move: 'look', text: 'オトギさまが いいって いうなら\nいいんだ。 …… たぶん。' }),
    { kind: 'npc', id: 'otogi_greet', x: 30, y: 20, sprite: CAST.otogi.char, facing: 'right', move: 'still', showIf: 'mh_mi_never' },
    // ---- ひろば
    prop('shirube_stone', STONE2.x, STONE2.y, { script: stone2 }),
    { kind: 'npc', id: 'otogi_village', x: 19, y: 18, sprite: CAST.otogi.char, facing: 'down', move: 'look', showIf: MI.found, hideIf: MI.songsDone,
      script: otogiVillageScript },
    { kind: 'npc', id: 'mt_elder', x: 16, y: 18, sprite: 'oldman', facing: 'right', move: 'still', script: elderScript },
    { kind: 'npc', id: 'mt_shima_ko', x: 23, y: 22, sprite: 'boy', facing: 'left', move: 'look', script: shimakoScript },
    prop('lantern', 15, 17), prop('lantern', 23, 17), prop('lantern', 15, 23), prop('lantern', 23, 23),
    prop('tale_board', 17, 23),
    // ---- きた: おとぎの にわ（試練）
    { kind: 'building', x: 15, y: 4, sprite: 'trial', to: MAP.trial, tx: 13, ty: 26 },
    { kind: 'npc', id: 'mt_trial_deshi', x: 17, y: 10, sprite: 'lass', facing: 'right', move: 'still', script: async (s) => {
      if (!s.flag(MI.trialOpen)) await s.say('おとぎの にわは いま しめきり。\nオトギさまが よりあいを まってるの。', 'おとぎの でし');
      else if (!s.flag(MI.survey)) await s.say('あらまし図が まだ みたいね。\nミシラズの しるべいしは 3つ よ。', 'おとぎの でし');
      else await s.say('どうぞ。 オトギさまは\nにわの いちばん おくよ。', 'おとぎの でし');
    } },
    sign(21, 10, 'おとぎの にわ\nしるべもり オトギ', { style: 'post' }),
    { kind: 'trigger', x: TRIAL_GATE.x, y: TRIAL_GATE.y, w: 1, h: 1, script: gateScript },
    // 試練の あと: 試練の まえの ひろばを ぬける 列（どこを とおっても 届けに あう。もりに かこまれて いて よけられない）
    { kind: 'trigger', x: 9, y: TRIAL_GATE.y, w: TRIAL_GATE.x - 9, h: 1, showIf: MI.trialDone, hideIf: MI.delivered, script: deliverScript },
    { kind: 'trigger', x: TRIAL_GATE.x + 1, y: TRIAL_GATE.y, w: 10, h: 1, showIf: MI.trialDone, hideIf: MI.delivered, script: deliverScript },
    // 道具の 届けの 人（ふだんは いない）
    { kind: 'npc', id: 'hakobe_mt', x: 19, y: 13, sprite: CAST.hakobe.char, facing: 'up', move: 'still', showIf: 'mh_mi_never' },
    { kind: 'npc', id: 'kei_mt', x: 20, y: 13, sprite: CAST.kei.char, facing: 'up', move: 'still', showIf: 'mh_mi_never' },
    // ---- にし: オトギの いえ・よりあいじょ
    { kind: 'building', x: 5, y: 12, sprite: 'house_green', to: 'mitsuke_otogi', tx: 4, ty: 6 },
    { kind: 'building', x: 4, y: 23, sprite: 'shrine', to: 'mitsuke_yoriai', tx: 4, ty: 6 },
    sign(9, 28, 'よりあいじょ', { style: 'post' }),
    prop('tale_board', 10, 16),
    // ---- ひがし: いこいの いえ・みせ
    { kind: 'building', x: 26, y: 10, sprite: 'heal', to: 'mitsuke_heal', tx: 4, ty: 6 },
    { kind: 'building', x: 28, y: 24, sprite: 'shop', to: 'mitsuke_shop', tx: 4, ty: 6 },
    // ---- みなみ: ミオの いえ・いえ 2・はま
    { kind: 'building', x: 11, y: 29, sprite: 'house_blue', to: 'mitsuke_house1', tx: 4, ty: 6 },
    { kind: 'building', x: 22, y: 29, sprite: 'house_yellow', to: 'mitsuke_house2', tx: 4, ty: 6 },
    { kind: 'npc', id: 'mt_mother', x: 15, y: 34, sprite: 'woman', facing: 'down', move: 'look', script: motherScript },
    { kind: 'npc', id: 'mt_mio', x: 16, y: 34, sprite: 'girl', facing: 'left', move: 'look', showIf: MI.kidFound, script: mioScript },
    { kind: 'npc', id: 'mt_fisher', x: 22, y: 36, sprite: 'fisher', facing: 'down', move: 'look', script: fisherScript },
    prop('boat', 19, 38), prop('net_rack', 25, 35), prop('net_rack', 9, 33),
    // きりの ひだけ そとに いる 人
    person(26, 18, 'woman', { when: { weather: ['fog'] }, text: 'きりの ひは ほっと するの。\nそとから だれも みつけに こない から。' }),
    person(11, 21, 'boy', { when: { weather: ['fog'] }, text: 'きりの ひだけ そとで あそべるんだ！\nはれの ひは いえの なか。' }),
    person(31, 30, 'oldman', { when: { weather: ['clear', 'cloudy'] }, script: async (s) => {
      await choiceLine(s, 'しまの としより', 'はれの ひは しまが みえて しまう。\nはやく きりが でると いいがの。', [
        'ちずに のる なら、 はれの ひも\nかくれなくて いいのかの。',
        'ときどき みえる。 それで ええ。\nはれの ひは ひなたぼっこじゃ。',
        'ちずに ない しま。 はれの ひも\nこっそり ひなたぼっこ じゃ。',
      ]);
    } }),
    item(M, 1, 4, 18, 'pp_all', { hidden: true }),
    item(M, 2, 30, 32, 'net_capsule'),
  ];
}

/**
 * 見るだけの 置き物（霧の しまの りょうしの むら）: もりの ふちの 木の かわりに さかなの ほしだなと うきの やま
 * （もともと 木で 歩けない マス。cover で 木は 描かない）、はまと 草に ほした あみと まいた なわ（地面に はりつく）
 */
const SCENERY: SceneryDef[] = [
  { sprite: 'fish_rack', x: 4, y: 17, w: 2, cover: true },
  { sprite: 'fish_rack', x: 33, y: 24, w: 2, cover: true },
  { sprite: 'fish_rack', x: 14, y: 33, w: 2, cover: true },
  { sprite: 'fish_rack', x: 22, y: 33, w: 2, cover: true },
  { sprite: 'fish_rack', x: 15, y: 7, w: 2, cover: true },
  ...([[12, 33], [19, 35], [6, 28], [31, 29], [26, 33], [27, 9], [4, 15]] as [number, number][]).map(([x, y]) => ({ sprite: 'float_heap', x, y, cover: true })),
  { sprite: 'net_spread', x: 14, y: 36, w: 2, flat: true },
  { sprite: 'net_spread', x: 23, y: 35, w: 2, flat: true },
  { sprite: 'net_spread', x: 25, y: 26, w: 2, flat: true },
  { sprite: 'net_spread', x: 9, y: 9, w: 2, flat: true },
  { sprite: 'rope_coil', x: 18, y: 37, flat: true },
  { sprite: 'rope_coil', x: 35, y: 22, flat: true },
  { sprite: 'rope_coil', x: 6, y: 13, flat: true },
];

export const MITSUKE: MapDef = {
  id: M, name: 'ミツケじま', theme: 'fog_sea', bgm: BGM_MITSUKE, area: AREA, battleBg: 'beach',
  ambience: AMB,
  townMap: { x: 0.19, y: 0.14 },
  rows: rows(),
  objects: objects(),
  // 霧の しまの りょうしの むら: あおみどりの はまくさ・砂に はった 板の みち・色あせた こけらぶきの やね
  groundTex: { grass: 'dunegrass', grassDark: 'dunegrass_dark', path: 'sand' },
  look: {
    path: 'boardwalk',
    buildings: 'weathered',
    treeTint: 'fog',
    flowers: [['#eef4f2', '#b8c8c8'], ['#f0e8c8', '#c8b890']],
  },
  scenery: SCENERY,
  warps: [
    { x: VILLAGE_EAST.x, y: VILLAGE_EAST.y - 1, to: MAP.sea, tx: 0, ty: 0, entry: 'from_mitsuke' },
    { x: VILLAGE_EAST.x, y: VILLAGE_EAST.y, to: MAP.sea, tx: 0, ty: 0, entry: 'from_mitsuke' },
    { x: VILLAGE_EAST.x, y: VILLAGE_EAST.y + 1, to: MAP.sea, tx: 0, ty: 0, entry: 'from_mitsuke' },
  ],
  entries: {
    from_sea: { x: 37, y: 20, facing: 'left' },
    from_trial: { x: TRIAL_DOOR.x, y: TRIAL_DOOR.y + 1, facing: 'down' },
  },
  fly: { x: 34, y: 20 },
};

// ------------------------------------------------------------ 家の 中
/** 家の 中（10×8。出口の マットは (4, 6)。外は 扉の 1 つ 下） */
function room(id: string, name: string, door: { x: number; y: number }, objs: MapObj[], bgm = 'mh_home'): MapDef {
  return {
    id, name, theme: 'indoor', bgm, indoor: true,
    rows: [
      '||||||||||',
      '||||||||||',
      '|ffffffff|',
      '|ffffffff|',
      '|ffffffff|',
      '|ffffffff|',
      '|fffmffff|',
      '||||||||||',
    ],
    objects: [prop('rug', 3, 3, { solid: false }), ...objs],
    // かべの あみと ガラスの うき・かい（見るだけ。かべの マス）
    scenery: [{ sprite: 'wall_net', x: 5, y: 1, w: 2 }, { sprite: 'wall_oars', x: 8, y: 1 }],
    warps: [{ x: 4, y: 6, to: M, tx: door.x, ty: door.y + 1, facing: 'down' }],
  };
}

const healScript: Script = async (s) => {
  await s.say('いこいの いえへ ようこそ。\nモンスターを やすませますか？', 'うけつけ');
  if (!(await s.yesno('モンスターを やすませますか？'))) { await s.say('また いつでも どうぞ。', 'うけつけ'); return; }
  await s.heal();
  await s.say('はい、 げんきいっぱい！\nきりの うみに きを つけてね。', 'うけつけ');
  await reliefScript(s);
};

const shopScript: Script = async (s) => {
  await s.say('いらっしゃい。\n…… この みせの こと、 ないしょ ね。', 'てんいん');
  await s.shop(['good_capsule', 'high_capsule', 'net_capsule', 'timer_capsule', 'drop_m', 'drop_l', 'drop_max', 'cure_all', 'revive', 'repel_l', 'return_thread']);
};

/** よりあい: ミツケじまの かきかたを えらぶ（STORY.md §5.5 C3） */
const meetingScript: Script = async (s) => {
  if (s.flag(MI.meeting)) {
    await talk(s, 'otogi', 'にんまり', 'きまった ことは きまった こと。\nにわで まって いるよ。');
    return;
  }
  const elder = 'しまの としより';
  await talk(s, 'otogi', 'にんまり', 'よく きたね。 うた、 ぜんぶ\nききとって きた ようだ。');
  await s.say('{player}は ときの しまで きいた\nうたを はなした。');
  await talk(s, 'otogi', 'わらう', 'あさの ぬの、 よるの ぬの、\nかがみの もうひとり。 そろった ね。');
  await s.say('♪ みつけないで、 わたしたちを。\n♪ みつけて、 まいごの こ を……', 'しまの みんな');
  await talk(s, 'otogi', 'ないしょ', 'さあ、 よりあい だ。 この しまを\nそくずちょうに どう かく か。');
  await s.say('ちずに のれば ふねも くる。\nでも しらべやも くる。', elder);
  await s.say('かかなければ しずか じゃ。\nでも まいごは さがして もらえん。', 'しまの おかみさん');
  await talk(s, 'otogi', 'みすえる', 'きめるのは あんた だよ、 {player}。\nそくずちょうを もって いる のは あんた だ。');
  const i = await s.choose('ミツケじまを どう かく？', ['ぜんぶ かく', 'てんせんで かく', 'かかない（よはく）']);
  const c = i === 0 ? CHOICE.all : i === 1 ? CHOICE.dotted : CHOICE.blank;
  s.setVar(VAR_CHOICE, c);
  s.set(MI.meeting);
  if (c === CHOICE.all) {
    await s.say('{player}は そくずちょうに\nミツケじまを くっきり かきこんだ。');
    await s.say('…… そうか。 これで ふねが くる。\nわしらも そとを みる ときか。', elder);
    await talk(s, 'otogi', 'わらう', 'みつけて もらった しまの おはなし。\nそれも わるく ない ね。');
  } else if (c === CHOICE.dotted) {
    await s.say('{player}は そくずちょうに\nミツケじまを てんせんで かいた。');
    await s.say('てんせん…… きりの ひは きえて、\nはれた ひに だけ みえる しま か。', elder);
    await talk(s, 'otogi', 'わらう', '『ときどき みえる しま』。\nうまい こと かいたね！');
  } else {
    await s.say('{player}は ミツケじまの ところを\nしろい まま のこした。');
    await s.say('…… かかないで くれるのか。\nありがたい。', elder);
    await talk(s, 'otogi', 'かなしむ', 'よはく、 か。 …… ヨハクだんと\nおなじ ことば だけど、 ちがう ね。');
    await talk(s, 'otogi', 'にんまり', 'あんたは けしたんじゃ ない。\nえらんで のこした んだ。');
  }
  await talk(s, 'otogi', 'みすえる', 'さて。 しるべもりの しごとも\nしなくちゃ ね。 にわを ひらいて おくよ。');
  if (!s.flag(MI.survey)) await talk(s, 'otogi', 'ないしょ', 'その まえに ミシラズの しるべいしを\n3つ さわって おいで。');
  s.set(MI.trialOpen);
  if (s.quest(Q.q55) === 'done') await s.questClaim(Q.q55);
  await talk(s, 'otogi', 'にんまり', 'おとぎの にわの いちばん おくで\nまって いるよ。');
  await s.fadeOut(12);
  s.hide('otogi_yoriai');
  await s.fadeIn(12);
};

export const MITSUKE_ROOMS: MapDef[] = [
  room('mitsuke_heal', 'ミツケじまの いこいの いえ', DOOR.heal, [
    { kind: 'npc', id: 'mt_nurse', x: 4, y: 2, sprite: 'nurse', facing: 'down', move: 'still', script: healScript },
    prop('bed', 7, 2, { script: async (s) => {
      await s.say('しおの においの する ふとん。');
      if (await s.yesno('やすみますか？')) await restScript(s);
    } }),
    prop('pc_terminal', 1, 2, { script: pcScript }),
    prop('plant', 8, 5),
  ], 'heal'),
  room('mitsuke_shop', 'ミツケじまの みせ', DOOR.shop, [
    { kind: 'npc', id: 'mt_clerk', x: 2, y: 2, sprite: 'clerk', facing: 'down', move: 'still', script: shopScript },
    prop('shelf_goods', 5, 2), prop('shelf_goods', 6, 2), prop('barrel', 8, 2), prop('crate', 8, 4),
  ], 'shop'),
  room('mitsuke_otogi', 'オトギの いえ', DOOR.otogi, [
    prop('bookshelf', 1, 2), prop('bookshelf', 2, 2), prop('bookshelf', 3, 2),
    prop('desk', 6, 2, { script: async (s) => {
      await s.say('かきかけの おはなしの たば。\n「きりの なかの まいごの こ」……');
      await s.say('すみに ちいさく 「おわりは\nまだ きめて いない」 と ある。');
    } }),
    prop('bed', 8, 4, { script: async (s) => {
      await s.say('オトギの ふとん。 「ひとやすみ\nして おいき」と いって いた。');
      if (await s.yesno('やすみますか？')) await restScript(s);
    } }),
    person(5, 4, 'girl', { facing: 'down', script: async (s) => {
      await choiceLine(s, 'オトギの まご', 'おばあちゃんの おはなし、\nどこまで ほんとか わからないの。', [
        'ちずに のったら おばあちゃんの はなし、\nそとの こにも きかせて あげられるね。',
        'てんせんの しま。 おばあちゃん、\n「つづきは きりの ひに」 だって。',
        'よはくの しま。 おばあちゃん、\n「おはなしの なかだけ の しま」 だって。',
      ]);
    } }),
  ]),
  room('mitsuke_yoriai', 'ミツケじまの よりあいじょ', DOOR.yoriai, [
    { kind: 'npc', id: 'otogi_yoriai', x: 4, y: 2, sprite: CAST.otogi.char, facing: 'down', move: 'still', showIf: MI.songsDone, hideIf: MI.meeting,
      script: meetingScript },
    person(2, 3, 'oldman', { facing: 'right', script: async (s) => {
      await choiceLine(s, 'しまの としより', 'よりあいは オトギさまが\nうたを そろえて から じゃ。', [
        'ちずに のる。 こわいが、\nわくわくも する のう。',
        'てんせん とは よう いった。\nきりと なかよく やって いける。',
        'よはく か。 けされたんじゃ ない、\nのこされた んじゃ。 ありがとう。',
      ]);
    } }),
    person(6, 3, 'oldwoman', { facing: 'left', text: 'よりあいの ひは しまじゅうの\nひとが ここに あつまるのよ。' }),
    prop('table', 4, 4), prop('cushion', 3, 5), prop('cushion', 5, 5), prop('vase', 8, 2),
  ]),
  room('mitsuke_house1', 'ミオの いえ', DOOR.house1, [
    prop('bed', 1, 2), prop('table', 6, 3), prop('plant', 8, 2),
    prop('tale_board', 3, 2, { text: 'こどもの え。 きりの なかに\nしまが ぽつんと うかんで いる。' }),
  ]),
  room('mitsuke_house2', 'ミツケじまの いえ', DOOR.house2, [
    prop('bed', 8, 2), prop('kotatsu', 4, 3),
    person(5, 4, 'oldwoman', { facing: 'up', script: async (s) => {
      await lines(s, 'しまの おばあさん', [
        'むかし そくずたいの ひとが\nこの しまに きた ことが あってね。',
        'ちずに かいて いいか ときかれて、\nだれも こたえられなかった。',
      ]);
      await choiceLine(s, 'しまの おばあさん', 'こんどは だれが こたえるん だろうね。', [
        'あんたが こたえて くれたね。\n「ぜんぶ かく」。 ふふ、 いさぎよい。',
        'あんたが こたえて くれたね。\n「てんせん」。 やさしい こたえ だ。',
        'あんたが こたえて くれたね。\n「かかない」。 しずかな こたえ だ。',
      ]);
    } }),
  ]),
];
