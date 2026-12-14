/**
 * ヒトスジがわ（`hitosuji`。40×64。docs/v2/WORLD.md §4.7・STORY.md §2.3・§5.3 M3）。
 * わたし（みなみ）から うきぐで わたる ひろい かわ。きたぎしは ムカエの ふなつき と しるべいし、その きたが だんだんざか。
 *  - まよい霧の おび（y 22〜41）: ボカシ・ニジミに 勝つ まえは どこを とおっても もどされる。勝った あとは
 *    はりばこの はりが さす ひとすじの みちで ぬけられる。しるべいしを たてなおすと（mh_midpoint_done）霧は きえる
 *  - はやせ（y 50〜51、x 10 から ひがし）: 入ると にしへ ながされる（いっぽう だけ）。にしの すなすで とまる
 *  - もどされる 先・はやせの さき・どの すなすからも わたしへ およいで もどれる（とじこめない。WORLD.md §3.3）
 */
import type { FogDef, MapDef, Script } from '../../types';
import { talk } from '../cast';
import { approach, item, person, prop, sign } from '../hatenashi/common';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { sp } from '../planned';
import { MH_FLAGS as F } from '../story';
import { LMC, MD } from './flags';

const M = 'hitosuji';

/** 霧の おび */
const FOG = { x: 0, y: 22, w: 40, h: 20 };
/** 霧の 入口（みなみ）と 正しい みち（きたへ） */
const FOG_START = { x: 19, y: 41 };
const FOG_ROUTE = 'uuu' + 'lllll' + 'uuuu' + 'rrrrrrrrr' + 'uuuu' + 'llll' + 'uuuuuuuu';
/** もどされる ところ（霧の みなみの 水の 上） */
const FOG_BACK = { x: 19, y: 45, facing: 'up' as const };
/** はやせ */
const CURRENT = { x: 10, y: 50, w: 28, h: 2 };
const LEFT = { morning: 'left', day: 'left', evening: 'left', night: 'left' } as const;

function terrain(): string[] {
  const g = new Grid(40, 64, '~');
  // きたぎし（ムカエの ふなつき）
  g.rect(0, 0, 40, 12, '.');
  g.paint(',', (x, y) => y < 12 && smooth(x, y, 4, 801) > 0.55);
  g.paint('T', (x, y) => y < 12 && (x < 3 || x > 36 || y < 2 || (smooth(x, y, 3, 802) > 0.62 && (x < 12 || x > 28))));
  g.rect(0, 12, 40, 1, 's');
  g.rect(13, 3, 14, 8, '.');
  g.ellipse(31, 7, 3, 2, '"', '.,');
  // みち（きたの 出口 → ふなつき）
  g.rect(19, 0, 2, 12, '=');
  g.rect(17, 0, 1, 2, '.').rect(22, 0, 1, 2, '.');
  // ふなつき
  g.rect(19, 12, 2, 4, 'b');
  // ひびの いわの おく（いわわりづち）
  g.rect(4, 4, 5, 4, '.').frame(3, 3, 7, 6, 'o').set(9, 6, 'k').rect(10, 6, 3, 1, '.');
  // かわの きし（にし・ひがし）
  g.paint('T', (x, y) => y >= 12 && (x < 2 || x > 37));
  g.paint('o', (x, y) => y >= 12 && (x === 2 || x === 37) && noise(x, y, 803) > 0.5);
  // わたしの まわりは きし（わたしの マップの 外に ならない ように）
  g.rect(0, 56, 4, 8, 'T').rect(36, 56, 4, 8, 'T');
  // 霧の 中の いわ（道の 外）
  for (let y = FOG.y; y < FOG.y + FOG.h; y++) {
    for (let x = 4; x < 36; x++) if (noise(x, y, 804) > 0.86) g.set(x, y, 'o');
  }
  // すなす（はやせの さき・ふね の いた）
  g.ellipse(5.5, 50.5, 2, 2.5, 's');
  g.ellipse(30, 45, 2.5, 1.5, 's');
  g.ellipse(9, 30, 1.5, 1.5, 's');
  g.ellipse(31, 16, 2, 1.2, 's');
  // まんなかは ふかい
  g.paint('w', (x, y) => y > 13 && y < 56 && x > 14 && x < 25 && smooth(x, y, 5, 805) > 0.6, '~');
  // 正しい みちと 入口・もどる ところは 水に（いわを どける）
  let x = FOG_START.x;
  let y = FOG_START.y;
  const step: Record<string, [number, number]> = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
  g.set(x, y, '~').set(x, y + 1, '~');
  for (const c of FOG_ROUTE) { x += step[c][0]; y += step[c][1]; g.set(x, y, '~'); }
  g.set(FOG_BACK.x, FOG_BACK.y, '~');
  return g.rows();
}

// ------------------------------------------------------------ M3: しるべいしを たてなおす
const stone: Script = async (s) => {
  if (s.flag(F.midpointDone)) {
    await s.say('ムカエの ふなつきの しるべいし。\nしっかりと たっている。');
    return;
  }
  await s.say('ぬかれた しるべいしが\nきしに ころがっている。');
  await s.say('{player}は しるべいしを\nもとの あなに たてなおした。');
  s.sfx('confirm');
  await s.fadeOut(20);
  s.set(F.midpointDone);
  s.set(MD.crossed);
  await s.wait(20);
  await s.fadeIn(30);
  s.bgm('mh_river');
  await s.say('かわの うえの きりが\nすうっと はれていく……！');
  await s.say('そくずちょうに ムカエの ふなつきが\nかきこまれた！');
  // わたしぶねが もどって くる（せんどう・ハコベ・ケイ）
  s.sfx('splash');
  s.show('ferry_sendou', 21, 12);
  s.face('ferry_sendou', 'left');
  await approach(s, 'ferry_hakobe', 4, ['down', 'right', 'left']);
  await talk(s, 'hakobe', 'にかっ', '{player}ー！ ふねで おいかけて\nきたよー！ きりが はれたね！');
  await s.say('きりの なかで ひと ばん\nまよって おったよ…… たすかった！', 'せんどう');
  await talk(s, 'hakobe', 'しんぱい', '…… あのね。 きりの なかで\nまた あの こを みたの。');
  await talk(s, 'hakobe', 'しんぱい', 'でも きりが はれたら\nまた いなく なっちゃった。');
  await talk(s, 'hakobe', 'きりっ', 'きりの なかでしか いきられない こ。\nせんせいに ちゃんと ほうこく する。');
  await approach(s, 'ferry_kei', 4, ['left', 'up', 'right']);
  await talk(s, 'kei', 'すまし', '…… やったな。');
  await talk(s, 'kei', 'かなしい', '…………。');
  await talk(s, 'hakobe', 'しんぱい', 'ケイくん？ かお いろ わるいよ？');
  await talk(s, 'kei', 'むっ', '…… なんでも ない。\nさきに ヨツツジへ いく。');
  await s.fadeOut(12);
  s.hide('ferry_kei');
  s.hide('ferry_hakobe');
  await s.fadeIn(12);
  s.set(MD.ferryBack);
  await s.say('これからは わしの ふねで\nいつでも わたして やるからな！', 'せんどう');
  await s.landmark(LMC.ishibumi);
};

const ishibumi: Script = async (s) => {
  await s.say('こけむした いしぶみ。\n『こうずいの しるし』');
  await s.say('『そらの さけた ひ、\nかわは うみから やまへ ながれた』');
  await s.landmark(LMC.ishibumi);
};

const hayase: Script = async (s) => {
  await s.say('ながれの はやせ。\nかわの すじが にしへ はしる。');
  await s.landmark(LMC.hayase);
};

/** きたの ふなつきの せんどう（わたしへ もどる） */
const ferryNorth: Script = async (s) => {
  const n = 'せんどう';
  await s.say('わたしへ もどるかい？\nひと こぎ だよ。', n);
  if (!(await s.yesno('わたしへ もどりますか？'))) { await s.say('いつでも こえを かけな。', n); return; }
  await s.fadeOut(16);
  s.sfx('splash');
  await s.wait(20);
  await s.warp('watashi', 15, 8, 'down');
};

/** しるべいしを たてなおす まえは きたへ すすめない（もどる みちは あいている） */
const northStop: Script = async (s) => {
  await s.say('…… きしに ぬかれた しるべいしが\nころがっている。 たてなおさないと。');
  await s.move('player', 'd');
};

const FOGS: FogDef[] = [
  // ボカシ・ニジミに 勝つ まえ: どこを とおっても もどされる
  { ...FOG, start: FOG_START, route: '', slack: 0, back: FOG_BACK, hideIf: F.vsBokashi1,
    lost: ['…… きりの なかで ぐるりと まわり、\nもとの ところに もどされた。'] },
  // 勝った あと: はりばこの はりが ひとすじの みちを さす
  { ...FOG, start: FOG_START, route: FOG_ROUTE, slack: 1, back: FOG_BACK, needle: 'harikobako',
    showIf: F.vsBokashi1, hideIf: F.midpointDone,
    lost: ['…… きりの なかで ぐるりと まわり、\nもとの ところに もどされた。'],
    first: { flag: MD.fogLost, text: ['はりばこの はりが ゆれている。\nはりの さす ほうへ こいで みよう。'] } },
];

export const HITOSUJI: MapDef = {
  id: M, name: 'ヒトスジがわ', theme: 'field', bgm: 'mh_river', area: 'hub1', battleBg: 'sea',
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'waves_shore', volume: 0.8 }],
  townMap: { x: 0.47, y: 0.58 },
  rows: terrain(),
  objects: [
    sign(22, 10, 'ムカエの ふなつき\nきた だんだんざか ・ ヨツツジ'),
    // しるべいし（ぬかれて だいだけ → たてなおすと いしが もどる）
    prop('shirube_base', 24, 6, { hideIf: F.midpointDone, script: stone }),
    prop('shirube_stone', 24, 6, { showIf: F.midpointDone, script: stone }),
    prop('stone_tablet', 15, 5, { script: ishibumi }),
    prop('sign_board', 5, 50, { script: hayase }),
    prop('lantern', 18, 11, { light: { r: 36, color: '#ffcf7a' } }),
    prop('lantern', 21, 11, { light: { r: 36, color: '#ffcf7a' } }),
    prop('crate', 23, 11), prop('barrel', 16, 11),
    { kind: 'decor', x: 22, y: 14, sprite: 'boat', solid: true, showIf: F.midpointDone },
    { kind: 'decor', x: 12, y: 47, sprite: 'buoy', solid: true },
    { kind: 'decor', x: 27, y: 53, sprite: 'buoy', solid: true },
    { kind: 'npc', id: 'ferry_sendou', x: 21, y: 12, sprite: 'sailor', facing: 'left', move: 'still', showIf: F.midpointDone, script: ferryNorth },
    { kind: 'npc', id: 'ferry_hakobe', x: 20, y: 9, sprite: 'mh_hakobe', facing: 'up', move: 'still', showIf: 'mh_md_never' },
    { kind: 'npc', id: 'ferry_kei', x: 21, y: 9, sprite: 'mh_kei', facing: 'up', move: 'still', showIf: 'mh_md_never' },
    person(27, 5, 'oldwoman', { showIf: F.midpointDone, script: async (s) => {
      await s.say('きりの なかで ずっと\nふねの おとを まって おったよ。', 'おばあさん');
      await s.say('わたしの まごに あいに\nいかなくちゃ。 ありがとうね。', 'おばあさん');
    } }),
    { kind: 'trainer', x: 30, y: 45, trainer: 'mh_hs_sendou', sprite: 'mh_boatman', facing: 'left', sight: 3 },
    // わたしぶねの いた（Q29。霧が はれた あと 3 まい）
    item(M, 1, 31, 16, 'fune_ita', { showIf: F.midpointDone }),
    item(M, 2, 9, 30, 'fune_ita', { showIf: F.midpointDone }),
    item(M, 3, 6, 52, 'fune_ita', { showIf: F.midpointDone }),
    item(M, 4, 29, 45, 'good_capsule', { count: 2 }),
    item(M, 5, 5, 5, 'drop_l'),
    item(M, 6, 4, 49, 'pp_drop', { hidden: true }),
    item(M, 7, 25, 9, 'high_capsule', { hidden: true }),
    // しるべいしを たてなおす まえは きたへ ぬけない
    { kind: 'trigger', x: 19, y: 2, w: 2, h: 1, hideIf: F.midpointDone, script: northStop },
  ],
  warps: [
    { x: 19, y: 0, to: 'sokusen7', tx: 19, ty: 62, entry: 'from_hitosuji' },
    { x: 20, y: 0, to: 'sokusen7', tx: 20, ty: 62, entry: 'from_hitosuji' },
  ],
  edges: { s: { to: 'watashi', offset: -4 } },
  entries: {
    from_sokusen7: { x: 19, y: 1, facing: 'down' },
    ferry: { x: 19, y: 13, facing: 'up' },
  },
  fogs: FOGS,
  winds: [{ ...CURRENT, dir: LEFT, water: true }],
  windText: { flag: MD.currentRide, ride: ['ザザァ……！\n{player}は はやせに ながされた！'] },
  rate: 1 / 12,
  encounters: {
    grass: [
      { species: 'numapyon', min: 25, max: 28, weight: 40 },
      { species: 'hozumi', min: 25, max: 28, weight: 30 },
      { species: 'karasuke', min: 25, max: 28, weight: 30, time: ['night', 'evening'] },
    ],
    water: [
      { species: 'tobiko', min: 24, max: 28, weight: 30 },
      { species: 'namitobi', min: 29, max: 29, weight: 5 },
      { species: 'numapyon', min: 24, max: 27, weight: 25 },
      { species: 'yadomochi', min: 25, max: 28, weight: 20 },
      { species: 'mizusashi', min: 25, max: 29, weight: 15 },
      { species: 'orifune', min: 26, max: 29, weight: 5, time: ['evening', 'night'] },
    ],
  },
  zones: [
    // 霧の 中（霧の 間だけ。霧の 中にしか いない 子）
    { ...FOG, rate: 1 / 8, hideIf: F.midpointDone, encounters: { water: [
      { species: 'hanegai', min: 25, max: 28, weight: 50 },
      { species: sp('kiriga', 'hanegai'), min: 25, max: 28, weight: 30 },
      { species: 'mizusashi', min: 25, max: 28, weight: 20 },
    ] } },
  ],
};
