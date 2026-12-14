/**
 * 第3幕の おわりの ノロシの できごと（docs/v2/STORY.md §2.5・§5.5 C5・C6・C7 の よびだし・C8・C10）。
 * noroshi/town.ts・noroshi/rooms.ts の マップから よぶ。
 *  - C5 ツヅリの 寝返り（のろし台 3 かい。よる・証 7）: ボカシ 2 → 素顔 → うらにっしの うつし → ケイが きいて しまう
 *  - C6 ケイ 4（ノロシに 入ると ケイが まっている）: 「あたまを ひやしたい。 しょうぶ しろ」→ モトイへ
 *  - C7 の よびだし（証 8 ＋ C6）: ハコベが「いんちょうが よんでる」（mh_archive_called）
 *  - C8 霧の ノロシ（mh_noroshi_fog の あと、霧の主が しずまる まで）: 天気は ずっと 霧、のろしの 火は きえ、
 *    まちの 人は まちの なまえを おもいだせない。はじめて もどると ハコベ・ツヅリが きりの ね の はなし（mh_cl_fog_arrive）
 *  - 霧が はれた あと（mh_kiri_calmed）: 霧の ノロシを 見て いれば、もどった ときに のろしに 火が もどる（mh_cl_fog_lifted）
 *  - C10 北の 岬（霧の主が しずまった あと）: 岬の 霧が はれ、トオミじまへの どてみちが あらわれる（mh_toomi_revealed）
 */
import type { MapObj, Script, ScriptCtx } from '../../types';
import { CAST, talk } from '../cast';
import { approach } from '../hatenashi/common';
import { keiTrainerId, MH_VARS } from '../story';
import { CL, fogNow } from './flags';

// ------------------------------------------------------------ C5 ツヅリの 寝返り（のろし台 3 かい）
/** C5 の 条件（よる・証 7・まだ） */
export function defectReady(s: ScriptCtx): boolean {
  return s.badges() >= 7 && !s.flag(CL.tsuzuriDefect) && s.time() === 'night';
}

/** のろし台 3 かいに 入った とき（よる・証 7）。ボカシが 火の まえで まっている */
export async function defectScene(s: ScriptCtx): Promise<void> {
  s.bgm('mh_mystery');
  s.show('bokashi_no', 4, 5);
  s.face('bokashi_no', 'up');
  await s.wait(20);
  await s.exclaim('player');
  await talk(s, 'bokashi', 'めん', '…… きたのね、 {player}。');
  await s.move('player', 'rrr');
  await s.move('player', 'd');
  s.face('player', 'down');
  await s.move('bokashi_no', 'u');
  await talk(s, 'bokashi', 'めんつめたい', 'のろしの ひは きりの うみに\nみちを ひく。');
  await talk(s, 'bokashi', 'めんつめたい', 'ヨハクだんが いちばん\nけしたかった ひかり。');
  await talk(s, 'bokashi', 'めんためらう', 'でも こんやは、 この ひの まえで\nあなたと はなしが したかった。');
  await talk(s, 'bokashi', 'めんたたかう', 'その まえに ひとつだけ。\n…… わたしに かって みせて。');
  const won = await s.battle('mh_admin_bokashi_no');
  if (!won) return;
  s.bgm('mh_sad');
  await talk(s, 'bokashi', 'めんかなしい', '…… つよく なったね。\nほんとうに。');
  await s.say('ボカシは ゆっくりと\nしろい めんを はずした。');
  await s.wait(30);
  await talk(s, 'tsuzuri', 'さみしくほほえむ', 'わたしの なまえは ツヅリ。\nスミナワ ツヅリ。');
  await talk(s, 'tsuzuri', 'まじめ', 'スミナワ ハジメの ひまご。\n…… ケイの あね よ。');
  await talk(s, 'tsuzuri', 'まじめ', 'これを わたしたかった。\nハジメの うら にっしの うつし。');
  await s.give('ura_nisshi');
  await s.say('ふるい じで かいて ある。\n『わたしは そらが ほしかった。');
  await s.say('だれより さきに、\nだれより たかく』');
  await talk(s, 'tsuzuri', 'まじめ', 'そらが さけた ひ。 あれを おこしたのは\nきりの まもの じゃ ない。');
  await talk(s, 'tsuzuri', 'まじめ', 'ハジメの そくずたい。\nほんものは ヨハクだんの ほんきょに ある。');
  await talk(s, 'tsuzuri', 'きめたかお', 'カスレは きりぶえ で\nきりの ぬしを したがえる つもり。');
  await talk(s, 'tsuzuri', 'きめたかお', 'そう したら ミハテ じゅうが\nきりに きえる。');
  await talk(s, 'tsuzuri', 'きめたかお', 'それは わたしたちの\nのぞみ じゃ ない。');
  // ケイが かいだんを のぼって きて、きいて しまう
  s.show('kei_beacon', 1, 2);
  s.face('kei_beacon', 'right');
  await s.exclaim('kei_beacon');
  s.face('player', 'left');
  await talk(s, 'kei', 'がくぜん', '…… あね、 さん？');
  await talk(s, 'tsuzuri', 'びっくり', 'ケイ……！');
  await talk(s, 'kei', 'がくぜん', 'ぜんぶ きこえた。 ハジメが……\nスミナワが、 そらを さいた？');
  await talk(s, 'kei', 'むっ', 'うそだ。\nそんなの、 ぼくは しらない！');
  await talk(s, 'tsuzuri', 'なみだ', '…… ごめんね。\nずっと ひとりで せおわせた。');
  await talk(s, 'kei', 'かなしい', '…… いまは なにも ききたく ない。');
  await s.move('kei_beacon', 'l');
  s.hide('kei_beacon');
  s.face('player', 'down');
  await talk(s, 'tsuzuri', 'さみしくほほえむ', 'あの こ、 ちいさい ころから\nああ なの。');
  await talk(s, 'tsuzuri', 'ほっとする', '{player}、 あの こを おねがい。\nわたしは もう ヨハクだんに もどらない。');
  await talk(s, 'tsuzuri', 'さみしくほほえむ', 'しばらく したの やどに いる。\n…… いえに てがみを かきたいの。');
  await s.fadeOut(12);
  s.hide('bokashi_no');
  s.set(CL.tsuzuriDefect);
  await s.fadeIn(12);
  s.restoreBgm();
}

/** のろし台 3 かいに 足す 人（ふだんは いない） */
export const BEACON3_CLIMAX_OBJECTS: MapObj[] = [
  { kind: 'npc', id: 'bokashi_no', x: 4, y: 5, sprite: CAST.bokashi.char, facing: 'up', move: 'still', showIf: 'mh_cl_never' },
  { kind: 'npc', id: 'kei_beacon', x: 2, y: 2, sprite: CAST.kei.char, facing: 'right', move: 'still', showIf: 'mh_cl_never' },
];

// ------------------------------------------------------------ C6 ケイ 4（ノロシ）
async function kei4(s: ScriptCtx): Promise<void> {
  s.bgm('mh_rival_battle');
  await s.exclaim('player');
  await approach(s, 'kei_no', 4, ['up', 'right', 'left', 'down']);
  await talk(s, 'kei', 'むっ', '…… {player}。');
  await talk(s, 'kei', 'きりっ', 'あたまを ひやしたい。\nしょうぶ しろ。');
  const won = await s.battle(keiTrainerId('mh_kei4', s.getVar(MH_VARS.starter)), { canLose: true });
  s.bgm('mh_rival_battle');
  if (won) {
    s.setVar(MH_VARS.keiWins, s.getVar(MH_VARS.keiWins) + 1);
    await talk(s, 'kei', 'かなしい', '…… まけた。\nでも、 すこし あたまが ひえた。');
  } else {
    await talk(s, 'kei', 'すまし', '…… かった。\nそれでも、 なにも かわらない。');
  }
  await talk(s, 'kei', 'かなしい', 'スミナワの なを まもる。\nずっと それだけを かんがえて きた。');
  await talk(s, 'kei', 'がくぜん', 'まもって きた なまえが\nそらを さいた なまえ だった。');
  await talk(s, 'kei', 'きりっ', '…… モトイへ いく。\nいんちょうに ぜんぶ きく。');
  await talk(s, 'kei', 'きりっ', 'いんは なにを しって いて、\nなにを かくして きたのか。');
  await s.fadeOut(12);
  s.hide('kei_no');
  s.set(CL.kei4Done);
  await s.fadeIn(12);
  s.restoreBgm();
  if (summonsReady(s)) await summons(s);
}

// ------------------------------------------------------------ C7 の よびだし
function summonsReady(s: ScriptCtx): boolean {
  return s.badges() >= 8 && s.flag(CL.kei4Done) && !s.flag(CL.archiveCalled) && !s.flag(CL.archiveOpen);
}

/** ハコベが「いんちょうが よんでる」と しらせに くる（証 8 ＋ C6） */
async function summons(s: ScriptCtx): Promise<void> {
  await approach(s, 'hakobe_no', 4, ['down', 'right', 'left', 'up']);
  await talk(s, 'hakobe', 'しんぱい', '{player}ー！\nたいへん、 いんちょうが よんでる！');
  await talk(s, 'hakobe', 'しんぱい', 'ケイが いんに のりこんで きて、\nいんちょうと はなしこんでた って。');
  await talk(s, 'hakobe', 'きりっ', 'モトイの いんの ちか、\nふうじ しょこ だって！');
  await talk(s, 'hakobe', 'しんぱい', 'あそこ、 だれも はいった こと\nない んだよ。 …… いそごう！');
  s.set(CL.archiveCalled);
  await s.fadeOut(12);
  s.hide('hakobe_no');
  await s.fadeIn(12);
}

// ------------------------------------------------------------ C8 霧の ノロシ
async function fogArriveScene(s: ScriptCtx): Promise<void> {
  s.bgm('mh_sad');
  await s.say('―― ノロシは まっしろな きりに\nのみこまれて いた。');
  await s.say('のろしだいの ひが\nきえて いる……。');
  await approach(s, 'hakobe_no', 4, ['up', 'right', 'left', 'down']);
  await talk(s, 'hakobe', 'しんぱい', '{player}！\nまちの ひとが へんなの。');
  await talk(s, 'hakobe', 'しんぱい', 'ここが なんて まちか\nおもいだせない って……。');
  await approach(s, 'tsuzuri_no', 4, ['right', 'left', 'down', 'up']);
  await talk(s, 'tsuzuri', 'まじめ', 'ぬしが おこってる。\nきりぶえで むりやり おこされたの。');
  await talk(s, 'tsuzuri', 'まじめ', 'きりは わすれさせる。\nばしょも、 なまえも。');
  await talk(s, 'hakobe', 'きりっ', 'でも ぬしは わるく ない！\nきりは ほうたい なんでしょ？');
  await talk(s, 'hakobe', 'きりっ', 'ぬしは まもる もの だよ。\nこわい もの じゃ ない！');
  await talk(s, 'tsuzuri', 'さみしくほほえむ', '…… そうね。\nあなた、 ナガメの でし ね。');
  await talk(s, 'tsuzuri', 'きめたかお', 'ミシラズの うみの きたの はて。\nきりの かべが ひらいて いる はず。');
  await talk(s, 'tsuzuri', 'きめたかお', 'その おくが きりの ね。\nぬしの ねどこ よ。 さきに いく。');
  await talk(s, 'hakobe', 'きりっ', 'わたしも いく！\nみなとの さんばしから だね！');
  s.set(CL.fogArrive);
  await s.fadeOut(12);
  s.hide('hakobe_no');
  s.hide('tsuzuri_no');
  await s.fadeIn(12);
  s.restoreBgm();
}

/** 霧が はれた ノロシに もどった（霧の ノロシを 見て いれば） */
async function fogLiftScene(s: ScriptCtx): Promise<void> {
  await s.say('―― ノロシの きりが\nうすく なって いく。');
  await s.say('のろしだいに、\nふたたび ひが ともった！');
  await approach(s, 'keeper_no', 4, ['up', 'right', 'left', 'down']);
  const n = 'のろしもり';
  await s.say('おもいだした……！\nここは ノロシ。 のろしの まち じゃ。', n);
  await s.say('ひを ともしなおしたら、\nまちの みなも なまえを おもいだした。', n);
  await s.say('それに、 きたの みさきの ほうが\nなにやら あかるい。 いって みなされ。', n);
  s.set(CL.fogLifted);
  await s.fadeOut(12);
  s.hide('keeper_no');
  await s.fadeIn(12);
}

/**
 * ノロシの onEnter（C1 の あと）。霧の あいだは 天気を 霧に する（マップを 出ると もどる ので 入る たびに）。
 * できごとは 1 つずつ（霧 → 霧が はれた → ケイ 4 → よびだし）
 */
export async function noroshiClimaxEnter(s: ScriptCtx): Promise<void> {
  if (fogNow(s)) {
    s.weather('fog');
    if (!s.flag(CL.fogArrive)) await fogArriveScene(s);
    return;
  }
  if (s.flag(CL.kiriCalmed) && s.flag(CL.fogArrive) && !s.flag(CL.fogLifted)) { await fogLiftScene(s); return; }
  if (s.flag(CL.tsuzuriDefect) && !s.flag(CL.kei4Done)) { await kei4(s); return; }
  if (summonsReady(s)) await summons(s);
}

// ------------------------------------------------------------ C10 北の 岬
/** 岬の 霧の てまえ（霧の主が しずまった あと、はじめて ふむと 霧が はれる） */
export const capeClear: Script = async (s) => {
  s.bgm('mh_mystery');
  await s.say('―― きたの みさきの きりが\nゆっくりと ほどけて いく。');
  await s.shake(20);
  await s.say('しおが ひいて、 うみの なかから\nいしの どてみちが あらわれた！');
  await s.say('その さき、 10ねん ぶりに\nトオミじまの かげが みえる……！');
  s.set(CL.toomiRevealed);
  await approach(s, 'hakobe_no', 3, ['down', 'right', 'left']);
  await talk(s, 'hakobe', 'きらきら', 'トオミじま……！\nほんとに あったんだ！');
  await talk(s, 'hakobe', 'きりっ', 'ヨハクだんの ほんきょも\nあの しまに ある はず。');
  await talk(s, 'hakobe', 'にかっ', 'じゅんびが できたら いこう、\n{player}！');
  await s.fadeOut(12);
  s.hide('hakobe_no');
  await s.fadeIn(12);
  s.restoreBgm();
};

/** C8 の 霧の あいだ ノロシに いる ツヅリ（ふだんは いない。できごとで 出す） */
export const NOROSHI_CLIMAX_OBJECTS: MapObj[] = [
  { kind: 'npc', id: 'kei_no', x: 28, y: 44, sprite: CAST.kei.char, facing: 'down', move: 'still', showIf: 'mh_cl_never' },
  { kind: 'npc', id: 'tsuzuri_no', x: 30, y: 44, sprite: CAST.tsuzuri.char, facing: 'down', move: 'still', showIf: 'mh_cl_never' },
  // C10: 岬の 霧の てまえ（霧の主が しずまって から、トオミじまが あらわれる まで）
  { kind: 'trigger', x: 28, y: 5, w: 4, h: 1, showIf: CL.kiriCalmed, hideIf: CL.toomiRevealed, script: capeClear },
];
