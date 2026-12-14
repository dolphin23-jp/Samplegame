/**
 * かがみじま（`kagami_isle`。32×28。ひる・ゆうがた、あめの 日は いつでも あらわれる ときの しま）。
 * ニジミの まぼろしの めいろ（docs/v2/WORLD.md §4.13・STORY.md §4.4）: かがみの かべが 3 重の わ。
 * わの 入口は 「うつらない かがみ」（まぼろし。しらべると きえる）。まんなかで ニジミが 3 つめの うたの いしを もって いる。
 * ヨハク団の できごとの 数（mh_yohaku_inc）が 7（第3幕 2 つめの できごと。ACT3_TAG_INC）なら ハコベが かけつけて タッグ、
 * それ いがいは ニジミ ひとり（エース 57 / 62）。勝つと うたの いしを かえして くれる。
 */
import type { DecorObj, MapDef, MapObj, Script } from '../../types';
import { CAST, talk } from '../cast';
import { approach, prop, sign } from '../hatenashi/common';
import { Grid } from '../hatenashi/grid';
import { AMB, AREA, BGM, BGM_NIGHT, MAP } from './common';
import { ACT3_TAG_INC } from '../amanofuchi/flags';
import { LM, MI, VAR_YOHAKU } from './flags';

const M = MAP.kagami;
/** めいろの 左上（めいろの 中の 座標に 足す） */
const OX = 4;
const OY = 2;
/** まぼろしの かがみ（めいろの 中の 座標） */
export const FAKE = [
  { flag: MI.fake2, x: 19, y: 8 },
  { flag: MI.fake1, x: 11, y: 11 },
] as const;
/** ニジミ・うたの いし（マップの 座標） */
export const NIJIMI = { x: 15, y: 10 };
export const SONG = { x: 16, y: 9 };
export const ENTRY = { x: 16, y: 25 };

const GRUNT = 'ヨハクだん';

function rows(): string[] {
  const g = new Grid(32, 28, '~');
  g.rect(2, 1, 28, 24, 's');
  g.rect(3, 21, 10, 3, '"');
  g.rect(19, 21, 10, 3, '"');
  g.rect(15, 19, 2, 6, 's');
  g.rect(ENTRY.x, 25, 1, 3, 'b');
  return g.rows();
}

/** かがみの かべ（めいろの 中の 座標。まぼろしの かがみ と 入口の すきまは のぞく） */
function mirrorCells(): [number, number][] {
  const out: [number, number][] = [];
  const frame = (x0: number, y0: number, x1: number, y1: number) => {
    for (let x = x0; x <= x1; x++) out.push([x, y0], [x, y1]);
    for (let y = y0 + 1; y < y1; y++) out.push([x0, y], [x1, y]);
  };
  frame(0, 0, 23, 17);
  frame(4, 3, 19, 14);
  frame(8, 6, 15, 11);
  // まよわせる かべ（そとの とおりみち・なかの とおりみち）
  for (let y = 1; y <= 2; y++) out.push([7, y], [16, y]);
  for (let x = 1; x <= 3; x++) out.push([x, 9]);
  for (let y = 4; y <= 5; y++) out.push([12, y]);
  for (let x = 5; x <= 7; x++) out.push([x, 9]);
  const skip = (x: number, y: number) => (y === 17 && (x === 11 || x === 12)) || FAKE.some((f) => f.x === x && f.y === y);
  return out.filter(([x, y]) => !skip(x, y));
}

const realMirror = 'かがみに {player}が うつって いる。\nこれは ほんものの かがみ だ。';

function fakeScript(flag: string): Script {
  return async (s) => {
    await s.say('…… この かがみには\nなにも うつって いない！');
    await s.say('てを のばすと すうっと\nすりぬけた。 まぼろしの かがみ だ！');
    s.sfx('confirm');
    s.set(flag);
  };
}

function mirrors(): DecorObj[] {
  return [
    ...mirrorCells().map(([x, y]) => prop('mirror_wall', OX + x, OY + y, { text: realMirror })),
    ...FAKE.map((f) => prop('mirror_wall', OX + f.x, OY + f.y, { hideIf: f.flag, script: fakeScript(f.flag) })),
  ];
}

// ------------------------------------------------------------ ニジミ
const nijimiScript: Script = async (s) => {
  if (s.flag(MI.nijimiBeaten)) return;
  const inc = s.getVar(VAR_YOHAKU);
  s.face('player', 'up');
  await s.say('―― ぽろん、 ぽろん。\nかがみの まんなかで うたが きこえる。');
  await talk(s, 'nijimi', 'にやにや', 'この うた、 いい うた だねえ。\nでも きょうから わたしの もの！');
  await s.say('ニジミさま、 この いし\nどう するんです？', GRUNT);
  await talk(s, 'nijimi', 'まじめ', 'かがみの なかに しまう。\nにどと だれにも きこえない ように。');
  s.faceToPlayer('kg_nijimi');
  await s.exclaim('kg_nijimi');
  s.bgm('mh_yohaku');
  if (inc === ACT3_TAG_INC) {
    // 第3幕 2 つめの できごと: ハコベと タッグ（第1幕 inc 0・第2幕 inc 4 と おなじ「ふやす まえの 数」で みる）
    await talk(s, 'nijimi', 'にやにや', 'おや、 うわさの みならい！\nまぼろしを ぬけて くるとは ねえ。');
    await talk(s, 'nijimi', 'ウインク', 'じゃあ こんどは ふたりで\nあそんで あげよう！');
    await s.say('ぬりつぶせー！', GRUNT);
    s.show('kg_grunt', NIJIMI.x + 1, NIJIMI.y);
    await talk(s, 'hakobe', 'きりっ', 'まったーーっ！！');
    await approach(s, 'kg_hakobe', 4, ['left', 'right', 'down']);
    await talk(s, 'hakobe', 'しんぱい', 'はあ、 はあ……！ ノロシの のろしで\nかがみじまが ひかって みえたの！');
    await talk(s, 'hakobe', 'きりっ', 'ふたり なら こっちも ふたり！\nいっしょに たたかお！');
    if (!(await s.battle('mh_tag_mishirazu', { partner: 'hakobe_tag3' }))) return;
    s.set(MI.tagAct3);
    await talk(s, 'hakobe', 'きらきら', 'やった！ かがみの なかでも\nわたしたち、 ちゃんと うつってた！');
  } else {
    await talk(s, 'nijimi', 'つまらない', 'あー、 きみ か。 カスレも\nボカシも きみの はなし ばかり。');
    await talk(s, 'nijimi', 'にやり', 'かがみの めいろの ショー、\nさいごまで みて いって よ！');
    if (!(await s.battle('mh_admin_nijimi_mi'))) return;
  }
  await talk(s, 'nijimi', 'おどろく', 'あれれ…… たねも しかけも\nばれちゃった？');
  await talk(s, 'nijimi', 'まじめ', '…… ねえ。 しまの ひとが なんで\n「みつけないで」って うたうか しってる？');
  await talk(s, 'nijimi', 'まじめ', 'むかし ちずに かかれた しまは\nみんな そくずたいに しらべつくされた。');
  await talk(s, 'nijimi', 'まじめ', 'うたが あるから まいごは かえれる。\nでも うたが あるから しまは みつかる。');
  await talk(s, 'nijimi', 'にやにや', 'だから けして あげようと おもった のに。\n…… ま、 よけいな おせわ だったかな！');
  await talk(s, 'nijimi', 'ウインク', 'うたの いしは かえすよ。\nまた どこかの まぼろしで あおう！');
  await s.fadeOut(16);
  s.hide('kg_nijimi');
  s.hide('kg_grunt');
  s.set(MI.nijimiBeaten);
  s.set(MI.inc);
  s.setVar(VAR_YOHAKU, inc + 1);
  await s.fadeIn(16);
  s.restoreBgm();
  await s.say('かがみの めいろが すこし\nうすく なった きが する。');
  if (inc === ACT3_TAG_INC) {
    await talk(s, 'hakobe', 'しんぱい', 'ニジミ、 なんだか さみしそう\nだったね……。 せんせいに しらせる！');
    await s.fadeOut(12);
    s.hide('kg_hakobe');
    await s.fadeIn(12);
  }
  await s.say('まんなかの うたの いしを\nしらべて みよう。');
};

/** 3 つめの うたの いし（ニジミに 勝つと きこえる） */
const songScript: Script = async (s) => {
  await s.landmark(LM.kagami);
  if (!s.flag(MI.nijimiBeaten)) {
    await s.say('うたの いし。 かがみに かこまれて\nうたが はねかえって よく きこえない。');
    return;
  }
  if (s.flag(MI.songKagami)) {
    await s.say('うたの いし。 かがみに うつって\nうたが いくえにも きこえる。');
    return;
  }
  await s.say('てを あてると……');
  s.sfx('confirm');
  await s.say('「みつけて、 まいごの こ を」');
  await s.say('「かがみの なかの もうひとりも」');
  s.set(MI.songKagami);
  const n = [MI.songAsa, MI.songYoru, MI.songKagami].filter((f) => s.flag(f)).length;
  await s.say(`なくした うたを ひとつ みつけた！\n（${n} / 3）`);
  if (n === 3 && !s.flag(MI.songsDone)) {
    s.set(MI.songsDone);
    await s.say('うたが 3つ そろった。\nオトギに しらせよう。');
  }
};

function objects(): MapObj[] {
  return [
    sign(18, 23, 'かがみじま\nほんものの かがみには じぶんが うつる', { style: 'post' }),
    ...mirrors(),
    prop('song_stone', SONG.x, SONG.y, { script: songScript }),
    // まんなかへ 入ると ニジミ
    { kind: 'trigger', x: OX + 9, y: OY + 10, w: 6, h: 1, hideIf: MI.nijimiBeaten, script: nijimiScript },
    { kind: 'npc', id: 'kg_nijimi', x: NIJIMI.x, y: NIJIMI.y, sprite: CAST.nijimi.char, facing: 'up', move: 'still', hideIf: MI.nijimiBeaten,
      script: nijimiScript },
    { kind: 'npc', id: 'kg_grunt', x: NIJIMI.x + 1, y: NIJIMI.y, sprite: CAST.yohaku_m.char, facing: 'down', move: 'still', showIf: 'mh_mi_never' },
    { kind: 'npc', id: 'kg_hakobe', x: NIJIMI.x, y: NIJIMI.y + 2, sprite: CAST.hakobe.char, facing: 'up', move: 'still', showIf: 'mh_mi_never' },
    // めいろの ぬりて（よけて とおれる）
    { kind: 'trainer', x: 25, y: 14, trainer: 'mh_grunt_mi_a', sprite: CAST.yohaku_m.trainer, facing: 'down', sight: 3 },
    { kind: 'trainer', x: 21, y: 14, trainer: 'mh_grunt_mi_b', sprite: CAST.yohaku_f.trainer, facing: 'left', sight: 3 },
    prop('ink_drip', 14, 18, { solid: false }), prop('ink_drip', 26, 6, { solid: false }), prop('ink_drip', 9, 14, { solid: false }),
  ];
}

export const KAGAMI_ISLE: MapDef = {
  id: M, name: 'かがみじま', theme: 'fog_sea', bgm: BGM, bgmNight: BGM_NIGHT, area: AREA, battleBg: 'beach', noRide: true,
  ambience: AMB,
  rows: rows(),
  objects: objects(),
  rate: 1 / 10,
  encounters: { grass: [
    { species: 'kokeshin', min: 57, max: 60, weight: 45 },
    { species: 'ichimatsu', min: 60, max: 62, weight: 5 },
    { species: 'fuwaishi', min: 57, max: 60, weight: 25 },
    { species: 'tekage', min: 56, max: 59, weight: 25, time: ['evening'] },
    { species: 'minawa', min: 57, max: 60, weight: 15, weather: ['rain', 'fog'] },
  ] },
  warps: [{ x: ENTRY.x, y: 27, to: MAP.sea, tx: 0, ty: 0, entry: 'from_kagami' }],
  entries: { from_sea: { x: ENTRY.x, y: ENTRY.y, facing: 'up' } },
};
