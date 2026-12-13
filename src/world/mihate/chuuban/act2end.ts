/**
 * 第2幕の おわり（docs/v2/STORY.md §2.4 の おわり・§5.4 B6・B7）。ヨツツジの マップ・ぶんしょから よぶ。
 *  - ケイ 3: 証 5 の 道具の 届け（mh_kei3_called。../toolDelivery.ts）の あと、ヨツツジの ひろばに 入ると ケイが まっている。
 *    勝負の あと「あねが いる。3 ねん まえに いなく なった」（mh_kei3_done）
 *  - 院長の 北の ゆるし: 証 6 の 届け（mh_act2_called）の あと ぶんしょに 入ると 院長クガ・ハコベ・ナガメ。
 *    もぐりめん・かざうけの ほ は 届けで もう わたして あるので、ない ときだけ わたす（mh_tool_dive_glide）。
 *    クガは「ふうじしょこの ふうを、 わたしは いちども あけて いない」と つぶやく。北の とうげが ひらく（mh_act2_report）
 *  - きたの もん（きりの とうげ sokusen12 へ）と、きたのねみちの みはり（neyuki/events.ts）は mh_act2_report で とおす
 */
import type { GoalDef } from '../../../game/quests';
import type { MapObj, Script, ScriptCtx } from '../../types';
import { CAST, talk } from '../cast';
import { approach } from '../hatenashi/common';
import { keiTrainerId, MH_FLAGS as F, MH_VARS } from '../story';
import { TOOL_FLAGS } from '../toolDelivery';

/** ケイが まつ ひろば（よつかどの ひろば。yotsutsuji.ts の 16×16 の いしだたみ） */
export const KEI3_PLAZA = { x: 22, y: 22, w: 16, h: 16 } as const;

// ------------------------------------------------------------ ケイ 3（ひろば）
const kei3: Script = async (s) => {
  if (s.flag(F.kei3Done) || !(s.flag(TOOL_FLAGS.kei3Called) || s.badges() >= 5)) return;
  s.bgm('mh_rival_battle');
  await s.exclaim('player');
  await approach(s, 'kei_yo', 4, ['up', 'right', 'left', 'down']);
  await talk(s, 'kei', 'すまし', '…… きたか、 {player}。');
  await talk(s, 'kei', 'きりっ', 'あかし いつつ。 ぼくも いつつ だ。\nここで しょうぶ しろ。');
  const won = await s.battle(keiTrainerId('mh_kei3', s.getVar(MH_VARS.starter)), { canLose: true });
  s.bgm('mh_rival_battle');
  if (won) {
    s.setVar(MH_VARS.keiWins, s.getVar(MH_VARS.keiWins) + 1);
    await talk(s, 'kei', 'かなしい', '…… また まけた。\nいや、 いい。 わかってた。');
  } else {
    await talk(s, 'kei', 'すまし', '…… かった。\nでも、 すこしも うれしく ない。');
  }
  await talk(s, 'kei', 'かなしい', '{player}。\nひとつ きいて くれ。');
  await talk(s, 'kei', 'がくぜん', 'わたしで あった めんの おんな。\nあいつ、 ぼくの なまえを よんだ。');
  await talk(s, 'kei', 'がくぜん', '「ケイ、 おおきく なったね」って。\nむかしから しってる みたいに。');
  await talk(s, 'kei', 'むっ', 'ヨハクだんに しりあい なんて\nいない。 いる はずが ない。');
  await talk(s, 'kei', 'かなしい', '…… ぼくには あねが いる。\nツヅリ って いうんだ。');
  await talk(s, 'kei', 'かなしい', '3ねん まえに いなく なった。\nてがみ ひとつ のこさずに。');
  await talk(s, 'kei', 'かなしい', 'スミナワの なを まもるのは ぼくだけ。\nずっと そう おもって きた。');
  await talk(s, 'kei', 'むっ', '…… わすれろ。\nしゃべりすぎた。');
  await talk(s, 'kei', 'きりっ', 'むっつめを とったら きたへ いく。\nノロシで まってろ。');
  await s.fadeOut(12);
  s.hide('kei_yo');
  await s.fadeIn(12);
  s.set(F.kei3Done);
  s.restoreBgm();
};

// ------------------------------------------------------------ 院長の 北の ゆるし（ぶんしょ）
/** ぶんしょに 入った とき: 証 6 の 届けの あとで 院長が まっている */
export const branchEnter: Script = async (s) => {
  if (s.flag(F.act2Report) || !(s.flag(TOOL_FLAGS.act2Called) || s.badges() >= 6)) return;
  s.show('kuga_yo', 7, 6);
  s.face('kuga_yo', 'down');
  s.show('hakobe_br', 5, 7);
  s.face('hakobe_br', 'right');
  s.face('nagame_yo', 'left');
  await s.move('player', 'uu');
  s.face('player', 'up');
  await talk(s, 'kuga', 'きびしい', '…… きたか、 {player}。');
  await talk(s, 'kuga', 'きびしい', 'あかし むっつ。 イサゴ・ネユキ・\nソコゾラ。 よく あるいた。');
  await talk(s, 'kuga', 'ほほえむ', 'ぶんしょの きろくも よんだ。\nていねいな ちずだ。');
  await talk(s, 'kuga', 'きびしい', 'きたの とうげを ゆるす。\nきりの とうげを こえ、 ノロシへ。');
  await talk(s, 'kuga', 'きびしい', 'ノロシは きりの うみの まち。\nいんの ぜんせんじょが ある。');
  s.face('player', 'left');
  await talk(s, 'hakobe', 'にかっ', '{player}、 もぐりめんと\nかざうけの ほ、 もう つかった？');
  await handTools(s);
  await talk(s, 'hakobe', 'きらきら', 'きりの うみには もぐれる ふちも、\nとびだしだいも いっぱい だって！');
  await talk(s, 'hakobe', 'にかっ', 'わたしも せんせいと いっしょに\nノロシへ いくね！');
  s.set(F.toolDiveGlide);
  s.set(F.act2Report);
  s.face('player', 'right');
  await talk(s, 'nagame', 'わくわく', 'ノロシの さきは まだ だれも\nかいて いない ちず ばかり！');
  s.face('player', 'up');
  await talk(s, 'kuga', 'きびしい', '…… いじょうだ。\nいきなさい。');
  s.face('kuga_yo', 'left');
  await s.wait(30);
  await talk(s, 'kuga', 'くやむ', '…… ふうじしょこの ふうを、\nわたしは いちども あけて いない。');
  await talk(s, 'nagame', 'しんぱい', '…… いんちょう？');
  s.face('kuga_yo', 'down');
  await talk(s, 'kuga', 'きびしい', '…… なんでも ない。\nとうげは きりが こい。 きを つけて。');
  await s.fadeOut(12);
  s.hide('kuga_yo');
  s.hide('hakobe_br');
  await s.fadeIn(12);
};

/** もぐりめん・かざうけの ほ（ふつうは 6 つめの 届けで もう もっている。ないときだけ ハコベが わたす） */
async function handTools(s: ScriptCtx): Promise<void> {
  if (s.has('mogurimen') && s.has('kazauke')) {
    await talk(s, 'hakobe', 'きらきら', 'いんちょうにも みせたんだ。\nちゃんと とどいたって！');
    return;
  }
  await talk(s, 'hakobe', 'びっくり', 'あれっ、 まだ わたして なかった！？\nはい、 これ！');
  if (!s.has('mogurimen')) {
    await s.give('mogurimen');
    await s.say('ふかい ふちの うえで しらべると、\nもぐりめんで みずの そこへ いける。');
  }
  if (!s.has('kazauke')) {
    await s.give('kazauke');
    await s.say('とびだしだいの うえで しらべると、\nかざうけの ほで ひくい ところへ とべる。');
  }
  s.set('mh_tool_mogurimen');
}

/** ぶんしょちょう（北の ゆるしの まえ と あと） */
export const branchChief: Script = async (s) => {
  const n = 'ぶんしょちょう';
  if (s.flag(F.act2Report)) {
    await s.say('きたの とうげは ひらいた。\nノロシの ぜんせんじょへ むかいなさい。', n);
    await s.say('とうげの きりは はりばこで\nぬけられる と きいて いるよ。', n);
    return;
  }
  await s.say('ようこそ、 みならいさん。\nヨツツジ ぶんしょへ。', n);
  await s.say('この まわりの 3くいきは にし・\nひがし・みなみ。 すきな じゅんで いい。', n);
  await s.say('あかしが 6つ そろったら\nきたの はなしを しよう。', n);
};

/** ぶんしょに 足す 人（ふだんは いない 院長と ハコベ） */
export const BRANCH_ACT2_OBJECTS: MapObj[] = [
  { kind: 'npc', id: 'kuga_yo', x: 7, y: 6, sprite: CAST.kuga.char, facing: 'down', move: 'still', showIf: 'mh_yo_never' },
  { kind: 'npc', id: 'hakobe_br', x: 5, y: 7, sprite: CAST.hakobe.char, facing: 'right', move: 'still', showIf: 'mh_yo_never' },
];

// ------------------------------------------------------------ きたの もん
export const yoNorthGuard: Script = async (s) => {
  const n = 'もんばん';
  if (s.flag(F.act2Report)) {
    await s.say('いんちょうの ゆるしが でたね。\nきりの とうげへ どうぞ！', n);
    await s.say('とうげは きりが こい。\nはりばこを わすれずにな。', n);
    return;
  }
  if (s.badges() < 6) {
    await s.say('きたの もんの さきは きりの とうげ。\nあかし 6つの みならいしか とおせない。', n);
    return;
  }
  await s.say('あかし 6つ！ いんちょうさんが\nぶんしょで まって いるよ。', n);
  await s.say('きたの ゆるしは いんちょうさん\nから もらって おいで。', n);
};

/** ヨツツジに 足す 人・できごと（ひろばの ケイ） */
export const YOTSU_ACT2_OBJECTS: MapObj[] = [
  { kind: 'npc', id: 'kei_yo', x: 30, y: 26, sprite: CAST.kei.char, facing: 'down', move: 'still', showIf: 'mh_yo_never', script: kei3 },
  { kind: 'trigger', ...KEI3_PLAZA, showIf: TOOL_FLAGS.kei3Called, hideIf: F.kei3Done, script: kei3 },
];

/** つぎの 目あて（第2幕の おわり。ケイ 3 は 第2幕の 組に まぜる） */
export const ACT2END_GOALS: GoalDef[] = [
  { group: 'mh_act2', when: { flag: TOOL_FLAGS.kei3Called }, until: { flag: F.kei3Done }, text: 'ヨツツジの ひろばで ケイが まっている', target: 'yotsutsuji' },
  { when: { flag: TOOL_FLAGS.act2Called }, until: { flag: F.act2Report }, text: 'ヨツツジの ぶんしょで いんちょうが まっている', target: 'yotsutsuji_branch' },
];
