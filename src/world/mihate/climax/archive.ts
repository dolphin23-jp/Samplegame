/**
 * C7 ふうじ しょこ（`motoi_archive`。18×14。docs/v2/STORY.md §2.5・§5.5、WORLD.md §4.2）と C8 の しらせ。
 * モトイの そくずいん 1 かいの にしの かいだん（ばんにんが いる。mh_archive_called で とおす）から おりる。
 * 院長クガが ケイ・ツヅリ・{player} の まえで 封を あける: 2 代目院長の 封印記録（伝承 #29）と 旧測図隊の 本当の 報告。
 * クガは 頭を さげ、ナガメ「きりは きずを ふさぐ ほうたい だったんだ」。そこへ フセンが しらせ（カスレが きりぶえを ふき、
 * ノロシが 霧に のまれた）→ mh_archive_open・mh_noroshi_fog。ケイは のこって きろくを よむ。
 */
import type { MapDef, MapObj, Script, ScriptCtx } from '../../types';
import { CAST, talk } from '../cast';
import { prop } from '../hatenashi/common';
import { CL, LMC } from './flags';
import { ARCHIVE_DARK, ARCHIVE_GROUND, ARCHIVE_LOOK, ARCHIVE_SCENERY } from './look';

const M = 'motoi_archive';
const NEVER = 'mh_cl_never';

/** 1 かいの にしの かいだん（motoi_rooms.ts の INST_1F の (0, 9)） */
export const ARCHIVE_STAIRS = { x: 0, y: 9 } as const;

// ------------------------------------------------------------ 1 かいの かいだんの ばんにん
const archiveGuard: Script = async (s: ScriptCtx) => {
  const n = 'しょこの ばんにん';
  if (s.badges() >= 8 && s.flag(CL.kei4Done)) {
    await s.say('{player}さん。 いんちょうが\nしたで まって おられます。', n);
    await s.say('…… この かいだんを ひとに\nゆるすのは わたしも はじめてです。', n);
    s.set(CL.archiveCalled);
    await s.fadeOut(8);
    s.hide('archive_guard');
    await s.fadeIn(8);
    return;
  }
  await s.say('この したは ふうじ しょこ。\nいんちょうの ゆるしが なければ とおせません。', n);
};

/** INST_1F に 足す もの（かいだんの まえの ばんにん） */
export const INST_1F_ARCHIVE_OBJECTS: MapObj[] = [
  { kind: 'npc', id: 'archive_guard', x: ARCHIVE_STAIRS.x + 1, y: ARCHIVE_STAIRS.y, sprite: 'worker', facing: 'right', move: 'still',
    hideIf: CL.archiveCalled, script: archiveGuard },
];
export const INST_1F_ARCHIVE_WARP = { x: ARCHIVE_STAIRS.x, y: ARCHIVE_STAIRS.y, to: M, tx: 16, ty: 2, facing: 'left' as const };

// ------------------------------------------------------------ 封を あける
const openScene: Script = async (s) => {
  if (s.flag(CL.archiveOpen) || !s.flag(CL.archiveCalled)) return;
  s.bgm('mh_mystery');
  await s.move('player', 'ddddllllllll');
  s.face('player', 'up');
  await talk(s, 'kuga', 'きびしい', '…… きたか、 {player}。');
  await talk(s, 'kuga', 'きびしい', 'ここは ふうじ しょこ。 2だいめの\nいんちょうが ふうじて から 100ねん。');
  await talk(s, 'kei', 'むっ', 'いんちょうは しって いたのか。\nハジメが なにを したか。');
  await talk(s, 'kuga', 'くやむ', '…… うすうす しって いた。\nだが、 ふうを あける ゆうきが なかった。');
  await talk(s, 'kuga', 'くるしむ', 'いんの なまえと、 じぶんの いすを\nまもる ほうを えらんで きた。');
  await talk(s, 'kuga', 'きびしい', 'きょう、 それを あける。\nきみたち 3にんの まえで。');
  s.face('kuga_ar', 'up');
  await s.wait(20);
  s.sfx('door');
  await s.say('―― いんちょうが ふうじの はこの\nふるい ひもを といた。');
  await s.say('『この きろくは いんの めいよの\nため ふうずる』 ―― 2だいめ いんちょう');
  await s.say('その したに、 そくずたいの\nほんとうの ほうこくしょ。');
  await s.say('『てんそくぎで そらの つぎめを\nこじあけた。 そらは さけた。』');
  await s.say('『きりの ぬしが もどり、 さけた そらを\nきりで つつんで ふさいだ。』');
  s.set(CL.sealRecord);
  s.face('kuga_ar', 'down');
  await talk(s, 'kuga', 'くやむ', 'いんは 100ねん、 うそを\nちずに して きた。');
  await talk(s, 'kuga', 'くるしむ', '…… すまなかった。');
  await s.say('クガは ふかく あたまを さげた。');
  await talk(s, 'tsuzuri', 'まじめ', 'わたしが ほんきょで よんだ ものと\nおなじ。 これで ぜんぶ ほんとうに なった。');
  await talk(s, 'kei', 'かなしい', '…………。');
  s.face('player', 'left');
  await talk(s, 'nagame', 'かんがえる', 'きりの まもの なんか じゃ\nなかったんだね。');
  await talk(s, 'nagame', 'まじめ', 'きりは きずを ふさぐ\nほうたい だったんだ。');
  await talk(s, 'hakobe', 'きりっ', 'ぬしは ずっと\nまもって くれて たんだ……！');
  // C8 の しらせ
  s.show('fusen_ar', 16, 2);
  s.face('fusen_ar', 'down');
  await s.move('fusen_ar', 'ddddlllllll', { speed: 2 });
  s.face('fusen_ar', 'left');
  s.face('player', 'right');
  await talk(s, 'fusen', 'びっくり', 'たいへん です！\nノロシから はやばとが！');
  await talk(s, 'fusen', 'しんぱい', 'カスレが きりぶえを ふいた そうです！\nおこった ぬしの きりが ノロシを……。');
  await talk(s, 'fusen', 'しんぱい', 'のろしの ひが きえて、 まちの ひとが\nまちの なまえを おもいだせない と！');
  s.set(CL.archiveOpen);
  s.set(CL.noroshiFog);
  s.face('player', 'up');
  await talk(s, 'tsuzuri', 'きめたかお', 'ぬしを むりやり おこしたのね。\n…… とめに いく。');
  await talk(s, 'kuga', 'きびしい', '{player}、 ノロシへ。\nいんの ちずは わたしが かきなおす。');
  await talk(s, 'kei', 'きりっ', 'ぼくは のこる。 ここの きろくを\nぜんぶ よむ。 …… こんどは にげない。');
  await talk(s, 'hakobe', 'きりっ', 'いこう、 {player}！\nノロシへ！');
  await s.fadeOut(12);
  for (const id of ['kuga_ar', 'kei_ar', 'tsuzuri_ar', 'nagame_ar', 'hakobe_ar', 'fusen_ar']) s.hide(id);
  s.show('kei_reader', 3, 9);
  s.face('kei_reader', 'up');
  await s.fadeIn(12);
  s.restoreBgm();
};

const sealBox: Script = async (s) => {
  if (!s.flag(CL.archiveOpen)) {
    await s.say('ふるい ひもで ふうじられた はこ。\nいんの しるしが おされて いる。');
    return;
  }
  await s.say('ふうの とかれた はこ。\nいちばん うえに 2だいめ いんちょうの かきつけ。');
  await s.say('『この きろくは いんの めいよの\nため ふうずる』');
  s.set(CL.sealRecord);
  await s.landmark(LMC.archive);
};

const trueReport: Script = async (s) => {
  if (!s.flag(CL.archiveOpen)) {
    await s.say('ほこりを かぶった つくえ。');
    return;
  }
  await s.say('そくずたいの ほうこくしょの つづき。\nたいいんの なまえが ならんで いる。');
  await s.say('『とうの うえで ひかりが はじけた。\nわれらは ぬしの せいに した。』');
};

const keiReader: Script = async (s) => {
  if (s.flag(CL.kiriCalmed)) {
    await talk(s, 'kei', 'ほほえむ', '…… ぬしを しずめたか。\nさすがだな、 {player}。');
    await talk(s, 'kei', 'きりっ', 'ぼくも よみおわったら いく。\nてんそくの とうで まってろ。');
    return;
  }
  await talk(s, 'kei', 'かなしい', 'ハジメの じは ぼくの じに\nにてる。 …… いやに なる。');
  await talk(s, 'kei', 'きりっ', 'ぜんぶ よむ。 うその ない ちずを\nかく には、 まず しらないと。');
};

export const MOTOI_ARCHIVE: MapDef = {
  id: M, name: 'ふうじ しょこ', theme: 'indoor', bgm: 'mh_mystery', indoor: true,
  groundTex: ARCHIVE_GROUND, look: ARCHIVE_LOOK, scenery: ARCHIVE_SCENERY, darkness: ARCHIVE_DARK,
  rows: [
    '||||||||||||||||||',
    '||||||||||||||||||',
    '|tttttttttttttttt^',
    '|tttttttttttttttt|',
    '|tttttttttttttttt|',
    '|tttttttttttttttt|',
    '|tttttttttttttttt|',
    '|tttttttttttttttt|',
    '|tttttttttttttttt|',
    '|tttttttttttttttt|',
    '|tttttttttttttttt|',
    '|tttttttttttttttt|',
    '|tttttttttttttttt|',
    '||||||||||||||||||',
  ],
  objects: [
    // ふうの はこ と たな
    prop('altar', 8, 2, { script: sealBox }),
    prop('lantern', 6, 2), prop('lantern', 10, 2),
    ...[1, 2, 3, 4, 11, 12, 13, 14, 15].map((x) => prop('bookshelf', x, 2, { text: 'ほこりを かぶった きろくの たば。\nどれも いんの ふうが おされて いる。' })),
    ...[1, 2, 3, 4, 5, 12, 13, 14, 15, 16].map((x) => prop('bookshelf', x, 12, { text: 'ふるい そくりょう にっし。\nひづけは 100ねん まえで とまって いる。' })),
    prop('desk', 3, 8, { text: 'ほこりの うすい ところ。\nだれかが さいきん ここで よんで いた。' }),
    prop('old_journal', 4, 8, { script: trueReport }),
    prop('rug', 8, 6, { solid: false }),
    // 封を あける ときの 人（mh_archive_called 〜 mh_archive_open）
    { kind: 'npc', id: 'kuga_ar', x: 8, y: 4, sprite: CAST.kuga.char, facing: 'down', move: 'still', showIf: CL.archiveCalled, hideIf: CL.archiveOpen },
    { kind: 'npc', id: 'kei_ar', x: 6, y: 5, sprite: CAST.kei.char, facing: 'right', move: 'still', showIf: CL.archiveCalled, hideIf: CL.archiveOpen },
    { kind: 'npc', id: 'tsuzuri_ar', x: 10, y: 5, sprite: CAST.tsuzuri.char, facing: 'left', move: 'still', showIf: CL.archiveCalled, hideIf: CL.archiveOpen },
    { kind: 'npc', id: 'nagame_ar', x: 5, y: 7, sprite: CAST.nagame.char, facing: 'right', move: 'still', showIf: CL.archiveCalled, hideIf: CL.archiveOpen },
    { kind: 'npc', id: 'hakobe_ar', x: 11, y: 7, sprite: CAST.hakobe.char, facing: 'left', move: 'still', showIf: CL.archiveCalled, hideIf: CL.archiveOpen },
    { kind: 'npc', id: 'fusen_ar', x: 16, y: 3, sprite: CAST.fusen.char, facing: 'down', move: 'still', showIf: NEVER },
    // あとで のこって きろくを よむ ケイ
    { kind: 'npc', id: 'kei_reader', x: 3, y: 9, sprite: CAST.kei.char, facing: 'up', move: 'still', showIf: CL.archiveOpen, script: keiReader },
  ],
  warps: [{ x: 17, y: 2, to: 'motoi_institute_1f', tx: 1, ty: 9, facing: 'right' }],
  entries: { from_institute: { x: 16, y: 2, facing: 'left' } },
  onEnter: openScene,
};
