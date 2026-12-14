/**
 * ほしぞこの ほら（`sokozora_deep`。48×48。まっくら。docs/v2/WORLD.md §4.11・STORY.md §3.9 ユメジ 3）。
 *  - 入口（みなみ）→ ひかりの 間: ひかりの いずみ から 出る 光の すじを、かがみの 結晶（6 つ。しらべると ／ と ＼ が かわる）で
 *    まげて、ひがしの かべの 結晶の とびらへ とどける（game/beam.ts）。もどしいし で かがみを はじめの 向きに もどせる。
 *    とどいた とき とびらが とける（mh_so_door_open。それからは ずっと ひらいている）。
 *  - とびらの むこう: ほりの 広間。ボカシの 一団が 霧晶（きりしょう）を ほっている（てんじょうの「そこの そら」が くもった わけ）。
 *    ヨハク団の できごとの 数で 3 とおり（3: ボカシと ひとりで、4: ハコベと タッグ、5 から: ひとりで）。
 *    そのあと くずれ → 子（ルリ）を ボカシと 2 人で たすける（面が ずれて 素顔が ちらりと 見える）。
 *    ボカシから「ほしの たね」。ぬりてから しるべいし（広間の 台へ もどすと しるべいし 2）。
 *  - 広間の きた: ふるい 地図の いしぶみ（伝承 19）
 *  - にしの ほら: ほしよみの ふたご、ひびの いわ（いわわりづち）、つたの かべ（よじのぼりづな）
 */
import type { BeamDef, MapDef, Script, ScriptCtx } from '../../types';
import { traceBeam } from '../../../game/beam';
import { CAST, talk } from '../cast';
import { approach, item, prop, sign } from '../hatenashi/common';
import { Grid } from '../hatenashi/grid';
import { CAVE_AMB, checkSurvey, CRYSTAL_GROUND, lampSet, rowsWall } from './common';
import { LAMP, LM, MIRROR, SO, VAR_YOHAKU } from './flags';

const M = 'sokozora_deep';
const W = 48;
const H = 48;
const A = 'ぬりてA';
const B = 'ぬりてB';
const RURI = 'ルリ';

/** ひかりの 間（x 10〜29・y 26〜36）。いずみ と 結晶の とびら */
export const SPRING = { x: 10, y: 31 };
export const DOOR = { x: 30, y: 34 };
/** かがみの 結晶（MIRROR[i] の 場所） */
export const MIRRORS: { x: number; y: number }[] = [
  { x: 16, y: 31 }, { x: 16, y: 26 }, { x: 26, y: 26 }, { x: 26, y: 34 }, { x: 16, y: 36 }, { x: 26, y: 36 },
];
export const DEEP_ENTRY = { x: 23, y: 46 };

export function deepRows(): string[] {
  const g = new Grid(W, H, 'X');
  // 入口（みなみ）と 入口の ほら
  g.rect(23, 44, 2, 4, 'c');
  g.ellipse(23, 42, 6, 2, 'c');
  g.set(25, 45, 'c'); // かんばんの くぼみ
  // ひかりの 間へ（みなみの かべの すきま）
  g.rect(20, 37, 1, 4, 'c');
  g.rect(10, 26, 20, 11, 'c');
  // とびら と ほりの 広間
  g.rect(DOOR.x, DOOR.y, 2, 1, 'c');
  g.rect(32, 24, 13, 18, 'c');
  // くずれの おく（子が とじこめられる）
  g.rect(41, 42, 2, 1, 'c');
  g.rect(40, 43, 4, 2, 'c');
  // 広間の きたの へや（ふるい 地図）
  g.rect(37, 22, 2, 2, 'c');
  g.rect(35, 16, 6, 6, 'c');
  // にしの ほら（ふたご）
  g.rect(13, 41, 5, 2, 'c');
  g.ellipse(8, 42, 5, 3, 'c');
  // ひびの いわの おく（いわわりづち）
  g.rect(1, 41, 2, 3, 'c');
  g.set(3, 42, 'k');
  // つたの かべの うえ（よじのぼりづな）
  g.rect(4, 33, 4, 4, 'c');
  g.set(5, 37, 'Z').set(5, 38, 'Z').set(5, 39, 'c');
  // ほりの 広間の いわ
  for (const [x, y] of [[33, 25], [43, 25], [44, 33], [33, 40]]) g.set(x, y, 'o');
  return g.rows();
}

export const DEEP_ROWS = deepRows();

/** 光の すじ（いずみ → かがみ → とびら） */
export const DEEP_BEAM: BeamDef = {
  from: { x: SPRING.x, y: SPRING.y, dir: 'right' },
  mirrors: MIRRORS.map((p, i) => ({ ...p, flag: MIRROR[i] })),
  target: { x: DOOR.x, y: DOOR.y, flag: SO.doorOpen },
  color: '#c8f6ff',
};

/** いまの かがみの 向きで 光が とびらに とどくか（地形だけで しらべる。置き物は 通り道に おかない） */
export function deepBeamHit(flags: Record<string, boolean>): boolean {
  return traceBeam(DEEP_BEAM, flags, rowsWall(DEEP_ROWS)).hit;
}

function mirrorFlags(s: ScriptCtx): Record<string, boolean> {
  return Object.fromEntries(MIRROR.map((f) => [f, s.flag(f)]));
}

async function openDoor(s: ScriptCtx): Promise<void> {
  await s.wait(20);
  s.sfx('confirm');
  await s.say('ひかりの すじが まがって まがって……\n結晶の とびらに とどいた！');
  await s.shake(20);
  await s.say('とびらの 結晶が ひかりを すって\nゆっくり とけて いく……。');
  s.set(SO.doorOpen);
  await s.landmark(LM.hoshizoko);
}

function mirrorScript(i: number): Script {
  const flag = MIRROR[i];
  return async (s) => {
    await s.say('かがみの ような 結晶が\nだいの うえに のっている。');
    if (!(await s.yesno('結晶を くるっと まわしますか？'))) return;
    s.sfx('select');
    s.set(flag, !s.flag(flag));
    await s.say('かちり。 結晶の むきが かわった。');
    if (!s.flag(SO.doorOpen) && deepBeamHit(mirrorFlags(s))) await openDoor(s);
  };
}

/** もどしいし（かがみを ぜんぶ はじめの 向きに） */
const resetScript: Script = async (s) => {
  await s.say('まるい しるしの ある いし。\n「かがみを もとに もどす いし」');
  if (!(await s.yesno('いしに ふれて かがみを\nはじめの むきに もどしますか？'))) return;
  for (const f of MIRROR) s.set(f, false);
  s.sfx('confirm');
  await s.say('かがみの 結晶が いっせいに\nくるりと まわった。');
};

const springScript: Script = async (s) => {
  await s.say('ひかりの いずみ。 そこから\nまっすぐ ひかりが のびている。');
  await s.say('かべに ほられた え が ある。\nいずみ → かがみ → とびら……。');
  await s.say('ひかりは かがみの 結晶で\nまがる らしい。');
};

// ------------------------------------------------------------ ボカシの できごと
function hideGang(s: ScriptCtx): void {
  s.hide('so_grunt_a');
  s.hide('so_grunt_b');
}

/** ほりの 広間に 入った とき */
const gangScript: Script = async (s) => {
  if (s.flag(SO.bokashiBeaten)) return;
  const inc = s.getVar(VAR_YOHAKU);
  s.bgm('mh_mystery');
  await s.say('カーン…… カーン……\nいわを ほる おとが ひびいて いる。');
  await s.say('よし、 この きりしょうも\nいただき だ！', A);
  await s.say('ほれば ほるほど うえの「そら」が\nくもる。 まちの ひとは まよう。', B);
  await s.say('まよえば ちずも いらなく なる。\nよはくに かえる ってわけさ！', A);
  s.faceToPlayer('so_grunt_a');
  s.faceToPlayer('so_grunt_b');
  void s.exclaim('so_grunt_b');
  await s.exclaim('so_grunt_a');
  s.bgm('mh_yohaku');
  await s.say('だれだ！？ とびらを とかして\nはいって きたのか！', A);
  await talk(s, 'bokashi', 'めん', '…… さわがないで。');
  s.faceToPlayer('bokashi_deep');
  await talk(s, 'bokashi', 'めんつめたい', '…… わたしの ところへ くる のは\nいつも あなた ね。');
  await talk(s, 'bokashi', 'めん', 'きりしょうは そこの そらの ね。\nほれば まちの「そら」は くもる。');
  await talk(s, 'bokashi', 'めんつめたい', 'ちずに のった まちは いつか\nほりつくされる。 それより は……');
  if (inc === 4) {
    await talk(s, 'hakobe', 'きりっ', 'まったーーっ！！');
    await approach(s, 'hakobe_deep', 4, ['left', 'down', 'up']);
    await talk(s, 'hakobe', 'しんぱい', 'はあ、 はあ……！ まちの ひとに\nきいて、 おいかけて きたの！');
    await talk(s, 'hakobe', 'ぷくー', 'ねむれない ひとが いっぱい いるの！\nそらを かえして！');
    await talk(s, 'bokashi', 'めん', '…… ふたり なら、\nこちらも ふたりで。');
    await talk(s, 'hakobe', 'きりっ', '{player}、 いっしょに たたかお！\n{sp:tsumujidori}も {sp:kazamidori}に なったんだから！');
    if (!(await s.battle('mh_admin_tag_sokozora', { partner: 'hakobe_tag2' }))) return;
    await talk(s, 'bokashi', 'めんかなしい', '…… いい コンビね。');
  } else {
    if (inc >= 5) {
      await talk(s, 'bokashi', 'めんつめたい', 'カスレも ニジミも あなたに\nやぶれた と きいた。');
      await talk(s, 'bokashi', 'めんためらう', '…… わたしは、 あの ふたりとは\nちがう やりかたを したい の。');
    }
    await s.say('ボカシさまに てを だすな！\nまずは おれたちが あいてだ！', A);
    if (!(await s.battle('mh_grunt_so_a'))) return;
    if (!(await s.battle('mh_grunt_so_b'))) return;
    await talk(s, 'bokashi', 'めんたたかう', '…… さがって。\nわたしが やる。');
    if (!(await s.battle('mh_admin_bokashi_so'))) return;
    await talk(s, 'bokashi', 'めんかなしい', '…… つよく なったのね。\nほんとうに。');
  }
  s.set(SO.bokashiBeaten);
  s.set(SO.inc);
  s.setVar(VAR_YOHAKU, inc + 1);
  if (inc === 4) s.set(SO.tag2);
  await s.say('うう…… この しるべいしも\nもって いけ！', B);
  await s.give('so_shirube');
  await s.say('ひろまの まんなかの だいへ\nもどして あげよう。');
  await caveIn(s, inc === 4);
};

/** くずれ → 子を 2 人で たすける */
async function caveIn(s: ScriptCtx, hakobe: boolean): Promise<void> {
  s.sfx('thud');
  await s.shake(40);
  await s.say('ゴゴゴゴ……！\nひろまの おくで いわが くずれた！');
  await s.say('…… たすけてー！\nだれかー！', RURI);
  await talk(s, 'bokashi', 'めんびっくり', '…… こども！？\nどうして こんな ところに……！');
  if (hakobe) await talk(s, 'hakobe', 'しんぱい', 'たいへん！ わたし、 まちの\nひとを よんで くる！');
  await s.fadeOut(16);
  hideGang(s);
  if (hakobe) s.hide('hakobe_deep');
  // おなじ マップへ とぶ（人は 出なおす: ぬりて・ボカシは フラグで きえる → ボカシだけ 出す）
  await s.warp(M, 42, 40, 'down');
  s.show('bokashi_deep', 41, 40);
  s.face('bokashi_deep', 'down');
  s.bgm('mh_sad');
  await s.fadeIn(16);
  await s.say('ほそい すきまの むこうに\nちいさな こが うずくまって いる！');
  await talk(s, 'bokashi', 'めんたたかう', 'わたしが うえの いわを ささえる。\nあなたは したの いわを どけて！');
  s.sfx('thud');
  await s.shake(20);
  await s.say('{player}と {sp:lead}は\nいわを ひとつ ずつ どけた！');
  s.sfx('thud');
  await s.shake(24);
  await s.say('…… ぱらぱら と すなが ふって きた。\nボカシの めんの ひもが きれた……！');
  s.face('player', 'left');
  s.face('bokashi_deep', 'right');
  await talk(s, 'tsuzuri', 'びっくり', '……！');
  await s.say('こい あおい かみ。 するどい のに\nどこか かなしそうな め……。');
  await s.say('…… だれかに にている？');
  await talk(s, 'bokashi', 'めんためらう', '…… みなかった ことに して。');
  await s.say('ボカシは すばやく めんを つけなおした。');
  s.set(SO.childSaved);
  s.show('ruri_deep', 41, 44);
  await s.move('ruri_deep', 'uu');
  s.face('ruri_deep', 'up');
  await s.say('くずれた いわの すきまから\nちいさな こが はいだして きた！');
  await s.say('うわーん……！\nこわかったよう……！', RURI);
  await talk(s, 'bokashi', 'めん', '…… もう だいじょうぶ。\nけが、 ない？');
  await s.say('…… うん。 ほしの いしを\nみに きたら、 まよっちゃって……。', RURI);
  await talk(s, 'bokashi', 'めんかなしい', 'わたしは、 ひとを きずつけたい\nわけじゃ ない。');
  await talk(s, 'bokashi', 'めん', 'ちずから けしたい だけ。\n…… でも、 これは ちがった。');
  await talk(s, 'bokashi', 'めんためらう', 'わたしにも まけずぎらいの\nおとうとが いたの。');
  await talk(s, 'bokashi', 'めんかなしい', 'この こ くらいの ころ、 よく\nほしを みに つれだした。 …… むかしの はなし。');
  await talk(s, 'bokashi', 'めん', 'これを。 ほった きりしょうの\nねもとに あった。');
  await s.give('hoshidane');
  await talk(s, 'bokashi', 'めんつめたい', 'しるべもりに わたして。\n…… つぎは、 てかげん しない。');
  await s.fadeOut(16);
  s.hide('bokashi_deep');
  await s.fadeIn(16);
  s.restoreBgm();
  await s.say('ありがとう！ わたし、 ルリ！\nまちへ かえるね！', RURI);
  await s.say('…… あの めんの おねえちゃん、\nほんとは やさしい ひと だよね？', RURI);
  await s.fadeOut(12);
  s.hide('ruri_deep');
  await s.fadeIn(12);
  await s.say('ほしの たねを ユメジに\nみせよう。');
}

/** 広間の しるべいしの 台（2） */
const socketScript: Script = async (s) => {
  if (s.flag(SO.st2)) {
    await s.say('ソコゾラの しるべいし。\nほしぞこの ほらを みまもっている。');
    return;
  }
  await s.say('しるべいしの だいだけが のこって いる。\nしろい まるの しるしが かかれている……。');
  if (!s.has('so_shirube')) return;
  if (!(await s.yesno('とりもどした しるべいしを\nだいに たてますか？'))) return;
  s.take('so_shirube');
  s.sfx('confirm');
  await s.say('{player}は しるべいしを\nだいに たてなおした。');
  s.set(SO.st2);
  await s.say('そくずちょうに ほしぞこの ほらが\nかきこまれた！');
  checkSurvey(s);
};

/** ふるい 地図の いしぶみ（伝承 19） */
const oldMapScript: Script = async (s) => {
  await s.say('かべに ふるい ちずが\nほりこまれている。');
  await s.say('ちの そこから みあげた\nしまじまの「ね」の え……。');
  await s.say('しまの ねは どれも うみの そこで\nとぎれて いる。');
  await s.say('「しまは うみの そこで\nつながって いない」……。');
  s.set(SO.oldMap);
};

const LAMPS = lampSet([
  { flag: LAMP.deep[0], x: 11, y: 40 },
  { flag: LAMP.deep[1], x: 34, y: 38 },
], LAMP.deep);

export const SOKOZORA_DEEP: MapDef = {
  id: M, name: 'ほしぞこの ほら', theme: 'cave', area: 'undercity', battleBg: 'cave',
  bgm: 'mh_mystery',
  ambience: CAVE_AMB,
  groundTex: CRYSTAL_GROUND,
  rows: DEEP_ROWS,
  darkness: {
    radius: 64, grow: 16, max: 128, depth: 0.93, stars: true,
    lamps: [
      { x: SPRING.x, y: SPRING.y, r: 96, color: '#c8f6ff' },
      ...LAMPS.lamps,
      // きりしょう（しろく けむる）
      { x: 36, y: 27, r: 40, color: '#e8eef8', small: true },
      { x: 40, y: 27, r: 40, color: '#e8eef8', small: true },
      // かがみの 結晶と とびらは うすく ひかる（暗くても さがせる）
      ...MIRRORS.map((p) => ({ x: p.x, y: p.y, r: 36, color: '#bfe8ff', small: true })),
      { x: DOOR.x, y: DOOR.y, r: 40, color: '#bfe8ff', small: true },
    ],
    beams: [DEEP_BEAM],
  },
  objects: [
    ...LAMPS.objs,
    // ---- ひかりの 間
    prop('light_spring', SPRING.x, SPRING.y, { script: springScript }),
    ...MIRRORS.flatMap((p, i) => [
      prop('crystal_mirror_a', p.x, p.y, { hideIf: MIRROR[i], script: mirrorScript(i) }),
      prop('crystal_mirror_b', p.x, p.y, { showIf: MIRROR[i], script: mirrorScript(i) }),
    ]),
    prop('reset_stone', 12, 27, { script: resetScript }),
    prop('crystal_door', DOOR.x, DOOR.y, { hideIf: SO.doorOpen, text: '結晶で ふさがれた とおりみち。\nひかりを あてれば とけそうだ。' }),
    sign(20, 25, 'かべの え: いずみの ひかりが\nかがみで まがり、 とびらを とかす。', { style: 'none' }),
    { kind: 'trainer', x: 12, y: 35, trainer: 'mh_so_d_gen', sprite: 'mh_miner', facing: 'up', sight: 2 },
    item(M, 1, 28, 27, 'high_capsule', { count: 2 }),
    // ---- 入口の ほら
    { kind: 'trainer', x: 28, y: 41, trainer: 'mh_so_d_kagami', sprite: 'mh_starreader', facing: 'left', sight: 2 },
    sign(25, 45, 'ほしぞこの ほら\n「ほしが おちて ねむる ところ」', { style: 'post' }),
    // ---- にしの ほら
    { kind: 'trainer', x: 6, y: 41, trainer: 'mh_so_d_futago', sprite: 'mh_starreader', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 7, y: 41, trainer: 'mh_so_d_futago', id: 'mh_so_d_futago_2', sprite: 'mh_starreader', facing: 'down', sight: 2 },
    item(M, 2, 10, 44, 'drop_l'),
    item(M, 3, 1, 42, 'revive_max'),
    item(M, 4, 5, 34, 'moon_stone'),
    sign(6, 39, 'かべに つたが はって いる。\nつなが あれば のぼれそうだ。', { style: 'none' }),
    // ---- ほりの 広間（ボカシの 一団）
    prop('fog_crystal', 36, 26), prop('fog_crystal', 40, 26), prop('fog_crystal', 38, 25), prop('fog_crystal', 42, 29),
    prop('pickaxe_rack', 34, 26), prop('cart', 43, 30, { text: 'しろい ぬのを かけた トロッコ。\nきりしょうが つまれている。' }),
    { kind: 'npc', id: 'so_grunt_a', x: 36, y: 28, sprite: CAST.yohaku_m.char, facing: 'up', move: 'still', hideIf: SO.bokashiBeaten },
    { kind: 'npc', id: 'so_grunt_b', x: 40, y: 28, sprite: CAST.yohaku_f.char, facing: 'up', move: 'still', hideIf: SO.bokashiBeaten },
    { kind: 'npc', id: 'bokashi_deep', x: 38, y: 29, sprite: CAST.bokashi.char, facing: 'up', move: 'still', hideIf: SO.bokashiBeaten },
    { kind: 'npc', id: 'hakobe_deep', x: 33, y: 34, sprite: CAST.hakobe.char, facing: 'right', move: 'still', showIf: 'mh_so_never' },
    { kind: 'trigger', x: 31, y: 34, w: 1, h: 1, hideIf: SO.bokashiBeaten, script: gangScript },
    prop('shirube_base', 38, 33, { hideIf: SO.st2, script: socketScript }),
    prop('shirube_stone', 38, 33, { showIf: SO.st2, script: socketScript }),
    // くずれ と とじこめられた 子
    prop('boulder', 41, 42, { hideIf: SO.childSaved, text: 'くずれた いわが すきまを\nふさいでいる。' }),
    prop('boulder', 42, 42, { hideIf: SO.childSaved, text: 'くずれた いわが すきまを\nふさいでいる。' }),
    // 子は できごとの 中で だけ 出す（s.show）
    { kind: 'npc', id: 'ruri_deep', x: 41, y: 44, sprite: 'girl', facing: 'up', move: 'still', showIf: 'mh_so_never' },
    item(M, 5, 43, 44, 'grow_candy', { hidden: true }),
    item(M, 6, 44, 39, 'dusk_capsule', { count: 3 }),
    // ---- きたの へや
    prop('stone_tablet', 37, 16, { script: oldMapScript }),
    { kind: 'trainer', x: 39, y: 19, trainer: 'mh_so_d_yomi', sprite: 'mh_starreader', facing: 'left', sight: 2 },
    item(M, 7, 35, 17, 'pp_spring', { hidden: true }),
    prop('crystal_cluster', 40, 16), prop('crystal_cluster', 35, 21),
  ],
  warps: [
    { x: DEEP_ENTRY.x, y: 47, to: 'sokozora', tx: 8, ty: 2, entry: 'from_deep' },
    { x: DEEP_ENTRY.x + 1, y: 47, to: 'sokozora', tx: 9, ty: 2, entry: 'from_deep' },
  ],
  entries: { from_town: { x: DEEP_ENTRY.x, y: DEEP_ENTRY.y, facing: 'up' } },
  rate: 1 / 14,
  encounters: {
    cave: [
      { species: 'itoboshi', min: 36, max: 39, weight: 10 },
      { species: 'itoboshi', min: 37, max: 40, weight: 15, time: ['evening', 'night'] },
      { species: 'chikaboshi', min: 38, max: 40, weight: 10 },
      { species: 'dokumidori', min: 37, max: 39, weight: 15 },
      { species: 'kiraseki', min: 38, max: 41, weight: 15 },
      { species: 'mowatake_mihate', min: 37, max: 39, weight: 12 },
      { species: 'dokugasa_mihate', min: 39, max: 41, weight: 6 },
      { species: 'koumorigasa', min: 38, max: 41, weight: 12, time: ['night'] },
      { species: 'kujiko', min: 37, max: 39, weight: 8, time: ['morning', 'day'] },
    ],
  },
};
