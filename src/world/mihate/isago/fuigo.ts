/**
 * フイゴ（`fuigo`。40×40。docs/v2/WORLD.md §4.9・STORY.md §3.9 ヤスリ）と 家の 中。
 * すなの うみの 西の はしの オアシスの かじやまち。羅針（はり）を うつ かじやが あつまる。
 *  - 東の はし: イサゴの うみ（entry from_fuigo）。しるべの とびさき（fly）
 *  - 北: はりの とけいだい（しれん）。とけいだいの まえの かいだんで しらべ（上へ）・道具の 届け（下へ。試練の あと）
 *  - まんなかの ひろば: くるった おおばり（Q40。きたさしいしを もちかえったら 3 つの わを しるべいしの ことばに あわせる）
 *  - 西の いずみ（オアシス）・ヤスリの 工房（伝承 #15 古地図④）・いこいのいえ・よろずや・いえ
 */
import type { MapDef, MapObj, Script, ScriptCtx } from '../../types';
import { CAST, talk } from '../cast';
import { mhHeal, mhHouse, mhShop, HEAL_ENTRY, HOUSE_ENTRY, SHOP_ENTRY } from '../chuuban/common';
import { lines, person, prop, sign } from '../hatenashi/common';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { toolDelivery } from '../toolDelivery';
import { IS, Q } from './flags';
import { applyRings, compassSolved, DIR_NAME, DIRS, ringDir, ringFlag, turnRing } from './puzzles';

const W = 40;
const H = 40;
const M = 'fuigo';

/** とけいだい（しれん）の 扉・まえの かいだん */
export const TOWER = { x: 17, y: 2 };
export const TOWER_DOOR = { x: 20, y: 9 };
export const FG_GATE = { x: 20, y: 11 };
/** おおばり（3×3）と 3 つの わ */
export const COMPASS = { x: 18, y: 14 };
export const RINGS = [{ x: 17, y: 18 }, { x: 19, y: 18 }, { x: 21, y: 18 }];
const EAST_Y = 24;

// ------------------------------------------------------------ 地形
function terrain(): string[] {
  const g = new Grid(W, H, 's');
  g.paint('g', (x, y) => smooth(x, y, 5, 901) > 0.66);
  // まわりの がけと ヤシ
  g.paint('X', (x, y) => {
    const d = Math.min(x, y, W - 1 - x, H - 1 - y);
    return d < 1 || (d < 2 && noise(x, y, 902) > 0.4);
  });
  // いずみ（オアシス）と まわりの くさ・ヤシ
  g.ellipse(9, 24, 6, 5, ',');
  g.ellipse(9, 24, 4, 3, '~');
  g.ellipse(9, 24, 2, 1, 'w');
  for (const [x, y] of [[3, 20], [4, 28], [14, 20], [15, 27], [8, 18], [11, 30], [3, 24], [16, 23]]) g.set(x, y, 'Y');
  // 道（東の 入口 → ひろば → とけいだい・工房・いこいのいえ）
  g.rect(W - 3, EAST_Y, 3, 2, 'p');
  g.path([[37, EAST_Y], [20, EAST_Y]], 'p', 2);
  g.path([[20, 25], [20, 12]], 'p', 2);
  g.path([[20, 11], [20, 10]], 'p', 1);
  g.rect(15, 12, 11, 9, 'p');
  g.path([[15, 12], [8, 11], [7, 10]], 'p', 1);
  g.path([[29, 25], [29, 31]], 'p', 1);
  g.path([[33, 20], [33, 24]], 'p', 1);
  g.path([[20, 25], [20, 34], [7, 35]], 'p', 1);
  return g.rows();
}

// ------------------------------------------------------------ ヤスリと おおばり（Q40）

const yasuriScript: Script = async (s) => {
  if (!s.flag(IS.asked)) {
    await talk(s, 'yasuri', 'こまる', '…… あ、 すみません。\nいま、 はりを みて いて……。');
    await talk(s, 'yasuri', 'まじめ', 'わたしは ヤスリ。 フイゴの\nしるべもりで、 はりを うつ かじやです。');
    await talk(s, 'yasuri', 'こまる', 'この おおばりは たびの ひとを\nみちびく まちの はり なのですが……');
    await talk(s, 'yasuri', 'こまる', 'ここ すうじつ、 くるって\nまわり つづけて いるのです。');
    await talk(s, 'yasuri', 'まじめ', 'きたにしの うもれた かんそくじょを\nだれかが ほりかえして いる らしい。');
    await talk(s, 'yasuri', 'まじめ', 'ほるたびに さてつの あらしが おき、\nよるは いずみの みずが すなに きえる。');
    await talk(s, 'yasuri', 'めがね', '…… すこし、 ずれて います ね。\nすなの うみ ぜんぶが。');
    await talk(s, 'yasuri', 'まじめ', 'かんそくじょの おくには ほんとうの\nきたを さす いしが あった はず。');
    await talk(s, 'yasuri', 'こまる', 'それが あれば はりを あわせ\nなおせる かも しれません。');
    await talk(s, 'yasuri', 'まじめ', 'しるべいしにも わの むきが\nきざんで あります。 3つ とも。');
    s.set(IS.asked);
    await s.questStart(Q.q40);
    return;
  }
  if (!s.flag(IS.nijimiBeaten)) {
    await talk(s, 'yasuri', 'まじめ', 'かんそくじょは すなの うみの\nきたにし。 にしの すきまから きたへ。');
    return;
  }
  if (!s.flag(IS.lodestone)) {
    await talk(s, 'yasuri', 'こまる', 'ほりかえしは とまった……？\nでは おくの いしを おねがい します。');
    return;
  }
  await talk(s, 'yasuri', 'ほっとする', 'その いし……！ きたさしいし です。\nおおばりの まんなかに おきましょう。');
  if (!s.flag(IS.survey)) {
    await talk(s, 'yasuri', 'まじめ', 'あとは わの むき。 しるべいし\n3つの ことばを たしかめて ください。');
    return;
  }
  await talk(s, 'yasuri', 'まじめ', 'したの 3つの わを しるべいしの\nことばの むきに まわして ください。');
  await talk(s, 'yasuri', 'めがね', 'はりは うそを つかない。\nうそを つくのは よみかた です。');
};

/** わが ぜんぶ あった とき */
async function compassFixed(s: ScriptCtx): Promise<void> {
  s.sfx('sparkle');
  await s.say('かちり。 おおばりの はりが\nぴたりと きたを さして とまった！');
  s.set(IS.compassFixed);
  await talk(s, 'yasuri', 'びっくり', '…… とまった。\nほんとうに とまった……！');
  await talk(s, 'yasuri', 'ほっとする', 'ありがとう ございます。\nこれで たびの ひとが まよわない。');
  await talk(s, 'yasuri', 'ほほえむ', 'ししょうの ことばを おもいだし ました。\nはりは うそを つかない……。');
  await talk(s, 'yasuri', 'まじめ', '…… {player}さん。 とけいだいで\nしれんを うけて ください。 まって います。');
  if (s.quest(Q.q40) === 'done') await s.questClaim(Q.q40);
  await s.fadeOut(12);
  s.hide('yasuri');
  await s.fadeIn(12);
}

function ringScript(i: number): Script {
  return async (s) => {
    if (s.flag(IS.compassFixed)) {
      await s.say(`${['いち', 'に', 'さん'][i]}の わ。 ${DIR_NAME[ringDir(s, i)]}を さして\nしっかり とまっている。`);
      return;
    }
    if (!s.flag(IS.lodestone)) {
      await s.say('おおばりの したの きんの わ。\nまわそうと しても びくとも しない。');
      await s.say('まんなかの はりが ぐるぐる\nまわって いて あわせられない……。');
      return;
    }
    const d = turnRing(s, i);
    s.sfx('confirm');
    await s.say(`${['いち', 'に', 'さん'][i]}の わを まわした。\n（いま ${DIR_NAME[d]}を さしている）`);
    const all = [0, 1, 2].map((k) => ringDir(s, k));
    if (compassSolved(all)) await compassFixed(s);
  };
}

const compassScript: Script = async (s) => {
  if (s.flag(IS.compassFixed)) {
    await s.say('フイゴの おおばり。\nはりが まっすぐ きたを さしている。');
    return;
  }
  await s.say('フイゴの おおばり。 おおきな\nきんの はりが ぐるぐる まわっている。');
  if (s.flag(IS.lodestone)) await s.say('まんなかに きたさしいしを おくと\nはりが すこし おちついた。');
};

/** とけいだいの まえの かいだん: 上へ 歩くと しらべ、下へ（試練の あと）道具の 届け */
const gateScript: Script = async (s) => {
  const p = s.pos();
  if (p.facing === 'down') {
    if (s.flag(IS.trialDone) && !s.flag(IS.delivered)) await deliver(s);
    return;
  }
  const n = 'かじやの でし';
  if (!s.flag(IS.compassFixed)) {
    s.faceToPlayer('fg_gate_deshi');
    await s.say('おおばりが くるって いる あいだは\nしれんは おやすみ なんです。', n);
    await s.move('player', 'd');
    return;
  }
  if (!s.flag(IS.survey)) {
    s.faceToPlayer('fg_gate_deshi');
    await s.say('あらまし図が まだ みたいですね。\nすなの うみの しるべいしは 3つ。', n);
    await s.move('player', 'd');
  }
};

async function deliver(s: ScriptCtx): Promise<void> {
  await toolDelivery(s, { doneFlag: IS.delivered, hakobe: 'hakobe_fg', kei: 'kei_fg', from: ['down', 'left', 'right'] });
}

// ------------------------------------------------------------ 物
function objects(): MapObj[] {
  return [
    sign(35, 22, 'フイゴ\nはりと いずみの まち'),
    { kind: 'trigger', x: 37, y: EAST_Y, w: 1, h: 2, hideIf: IS.fuigoArrive, script: async (s) => {
      s.set(IS.fuigoArrive);
      await s.say('―― かなづちの おとが ひびく。\nオアシスの かじやまち、 フイゴ だ。');
      await s.say('ひろばの おおきな はりが\nぐるぐる まわっている……。');
    } },
    // とけいだい（しれん）。扉の まえは かいだん（FG_GATE）からだけ 入れる
    { kind: 'building', x: TOWER.x, y: TOWER.y, sprite: 'tower', to: 'trial_fuigo_1f', tx: 11, ty: 22 },
    prop('lantern', 19, 10), prop('lantern', 21, 10),
    sign(19, 11, 'はりの とけいだい\nしるべもり ヤスリ', { style: 'post' }),
    { kind: 'npc', id: 'fg_gate_deshi', x: 21, y: 11, sprite: 'worker', facing: 'left', move: 'still', script: async (s) => {
      const n = 'かじやの でし';
      if (!s.flag(IS.compassFixed)) await s.say('おおばりが くるって いる あいだは\nしれんは おやすみ なんです。', n);
      else if (!s.flag(IS.survey)) await s.say('あらまし図が まだ みたいですね。\nすなの うみの しるべいしは 3つ。', n);
      else await s.say('どうぞ！ とけいだいの うえで\nヤスリさんが まって います。', n);
    } },
    { kind: 'trigger', x: FG_GATE.x, y: FG_GATE.y, w: 1, h: 1, script: gateScript },
    // おおばり と 3 つの わ
    prop('great_compass', COMPASS.x, COMPASS.y, { w: 3, h: 3, hideIf: IS.compassFixed, script: compassScript }),
    prop('great_compass_ok', COMPASS.x, COMPASS.y, { w: 3, h: 3, showIf: IS.compassFixed, script: compassScript }),
    ...RINGS.flatMap((r, i) => DIRS.map((d): MapObj => prop(`ring_${d}`, r.x, r.y, { showIf: ringFlag(i, d), script: ringScript(i) }))),
    sign(23, 19, 'おおばりの わ\n『いち・に・さん の わを しるべに あわせよ』', { style: 'post' }),
    { kind: 'npc', id: 'yasuri', x: 22, y: 15, sprite: CAST.yasuri.char, facing: 'left', move: 'still', hideIf: IS.compassFixed, script: yasuriScript },
    // 工房・いこいのいえ・よろずや・いえ
    { kind: 'building', x: 5, y: 6, sprite: 'house_yellow', to: 'fuigo_kobo', ...HOUSE_ENTRY },
    prop('forge', 10, 8, { w: 2, light: { r: 48, color: '#ffa050' } }), prop('anvil', 12, 9), prop('barrel', 4, 10), prop('crate', 13, 7),
    { kind: 'building', x: 26, y: 26, sprite: 'heal', to: 'fuigo_heal', ...HEAL_ENTRY },
    { kind: 'building', x: 31, y: 16, sprite: 'shop', to: 'fuigo_shop', ...SHOP_ENTRY },
    { kind: 'building', x: 4, y: 31, sprite: 'house_red', to: 'fuigo_house', ...HOUSE_ENTRY },
    { kind: 'building', x: 28, y: 6, sprite: 'tent', locked: 'たびの しょうにんの テント。\nさてつと はりが ならんでいる。' },
    prop('awning', 24, 21, { w: 2 }), prop('awning', 34, 27, { w: 2 }), prop('camel_pack', 26, 22), prop('crate', 23, 22),
    prop('well', 13, 15), prop('lantern', 15, 24), prop('lantern', 25, 12), prop('lantern', 32, 23), prop('cactus', 36, 33),
    prop('cactus', 24, 35), prop('bench', 16, 21, { solid: false }), prop('bench', 23, 26, { solid: false }),
    // 依頼の 人
    { kind: 'npc', id: 'kaji_deshi', x: 12, y: 11, sprite: 'girl', facing: 'down', move: 'look',
      text: 'あたらしい はりを うつ には\nいい さてつが いるの。' },
    { kind: 'npc', id: 'idomori', x: 15, y: 26, sprite: 'oldwoman', facing: 'left', move: 'look',
      text: 'いずみは まちの いのち。\nよるに なると みずが へるんだよ。' },
    { kind: 'npc', id: 'sunawatari', x: 31, y: 28, sprite: 'hiker', facing: 'down', move: 'look',
      text: 'すなあらしの あとは\nすなの うみの かたちが かわる。' },
    // まちの 人
    person(27, 14, 'man', { move: 'wander', script: async (s) => {
      if (s.flag(IS.compassFixed)) await s.say('おおばりが なおった！\nこれで キャラバンが だせる！', 'しょうにん');
      else await s.say('おおばりが くるって キャラバンが\nだせない。 しょうばい あがったりだ。', 'しょうにん');
    } }),
    person(10, 15, 'boy', { move: 'wander', text: 'ヤスリさんは はりの ことに なると\nごはんも わすれちゃうんだ。' }),
    person(33, 31, 'woman', { when: { time: ['night'] }, text: 'よるの すなの うみ、 みた？\nあおい すじが きれいなの。' }),
    person(6, 13, 'oldman', { facing: 'right', script: async (s) => {
      await lines(s, 'ろうじん', [
        'むかし そくずたいが ここに\nきた ことが ある。',
        'かんそくじょを たてて、 くろい くいを\nたくさん うって いったそうじゃ。',
      ]);
    } }),
    // 道具の 届けの 人（ふだんは いない）
    { kind: 'npc', id: 'hakobe_fg', x: 20, y: 13, sprite: CAST.hakobe.char, facing: 'up', move: 'still', showIf: 'mh_is_never' },
    { kind: 'npc', id: 'kei_fg', x: 21, y: 13, sprite: CAST.kei.char, facing: 'up', move: 'still', showIf: 'mh_is_never' },
  ];
}

export const FUIGO: MapDef = {
  id: M, name: 'フイゴ', theme: 'desert', area: 'desert', battleBg: 'desert',
  bgm: 'mh_yotsutsuji', // TODO(bgm): mh_fuigo
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'night_insects', time: ['night'], volume: 0.4 }, { id: 'wind_plains', volume: 0.4 }],
  rows: terrain(),
  objects: objects(),
  onEnter: async (s) => applyRings(s),
  warps: [
    { x: W - 1, y: EAST_Y, to: 'isago', tx: 1, ty: 50, entry: 'from_fuigo' },
    { x: W - 1, y: EAST_Y + 1, to: 'isago', tx: 1, ty: 51, entry: 'from_fuigo' },
  ],
  entries: {
    from_isago: { x: W - 2, y: EAST_Y, facing: 'left' },
    from_trial: { x: TOWER_DOOR.x, y: TOWER_DOOR.y + 1, facing: 'down' },
  },
  fly: { x: 30, y: 24 },
  townMap: { x: 0.18, y: 0.5 },
};

// ------------------------------------------------------------ 家の 中
const HEAL = mhHeal('fuigo_heal', 'フイゴの いこいのいえ', { to: M, x: 29, y: 31 }, [
  person(9, 6, 'hiker', { facing: 'left', text: 'すなあらしの ひは ここで\nやすむのが いちばん だ。' }),
]);

const SHOP = mhShop('fuigo_shop', 'フイゴの よろずや', { to: M, x: 33, y: 20 },
  ['good_capsule', 'high_capsule', 'drop_m', 'drop_l', 'cure_all', 'revive', 'repel_m', 'return_thread'],
  [{ badges: 5, items: ['drop_max', 'repel_l'] }],
);

const KOBO = mhHouse('fuigo_kobo', 'ヤスリの こうぼう', { to: M, x: 7, y: 10 }, [
  prop('anvil', 2, 3), prop('desk', 6, 2, { script: async (s) => {
    await s.say('つくえの うえに ふるい ちずが\nひろげて ある。 ほうがくの ず だ。');
    await s.say('きたを さす やじるしが\nふたつ かいて ある……。');
    await s.say('ひとつは「きたの ほし」。\nもうひとつは「そらの つぎめ」。');
    s.set(IS.oldMap);
  } }),
  { kind: 'npc', id: 'yasuri_kobo', x: 4, y: 3, sprite: CAST.yasuri.char, facing: 'down', move: 'still', showIf: IS.trialDone, script: async (s) => {
    await talk(s, 'yasuri', 'ほほえむ', 'ししょうの ちず、 みましたか？\nきたが ふたつ ある ちず です。');
    await talk(s, 'yasuri', 'まじめ', 'そらの つぎめ…… なにを\nさして いるのか、 わたしにも まだ。');
  } },
  person(7, 5, 'worker', { facing: 'left', script: async (s) => {
    if (s.flag(IS.trialDone)) await s.say('ヤスリさん、 しれんの あと\nずっと ちずを みて いるんです。', 'でし');
    else await s.say('ここは ヤスリさんの こうぼう。\nはりの においが するでしょう？', 'でし');
  } }),
]);

const HOUSE = mhHouse('fuigo_house', 'フイゴの いえ', { to: M, x: 6, y: 35 }, [
  person(3, 3, 'woman', { text: 'キャラバンの ひとたちは\nおおばりを みて しゅっぱつ するの。' }),
  person(6, 5, 'girl', { move: 'wander', text: 'あめの ひだけ すなの うみに\nみずうみが できるんだよ！' }),
], 'b');

export const FUIGO_ROOMS: MapDef[] = [HEAL, SHOP, KOBO, HOUSE];
