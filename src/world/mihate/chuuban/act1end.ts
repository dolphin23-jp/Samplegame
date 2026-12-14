/**
 * 第1幕の おわり（docs/v2/STORY.md §2.2 の おわり・§5.2 A11・A12）。モトイの マップ・そくずいん 2かいから よぶ。
 *  - ケイ 2: 証 2 で モトイに 入ると おおはしの 上で ケイが まっている（mh_kei2_done）
 *  - ほうこくかい: 院長の よびだし（mh_act1_called。証 3 の 道具の 届け ../toolDelivery.ts）と ケイ 2 の あとで
 *    そくずいん 2かいへ 入ると はじまる。しるべの すず（mh_act1_report・mh_tool_bell）
 *  - きたの もん: ほうこくかいの あと ひらく（かわぞいみち sokusen6 へ）
 */
import type { GoalDef } from '../../../game/quests';
import type { MapObj, Script, ScriptCtx, Warp } from '../../types';
import { talk, CAST } from '../cast';
import { approach } from '../hatenashi/common';
import { keiTrainerId, MH_FLAGS as F, MH_VARS } from '../story';
import { MD } from './flags';

// ------------------------------------------------------------ ケイ 2（おおはし）
/** モトイに 入った とき: 証 2 なら おおはしに ケイを 出す */
export const motoiEnter: Script = async (s) => {
  if (s.badges() >= 2 && !s.flag(F.kei2Done)) {
    s.show('kei2', 35, 21);
    s.face('kei2', 'left');
  }
};

const keiBridge: Script = async (s) => {
  if (s.badges() < 2 || s.flag(F.kei2Done)) return;
  s.bgm('mh_rival_battle');
  await s.exclaim('player');
  await approach(s, 'kei2', 4, ['right', 'left', 'down', 'up']);
  await talk(s, 'kei', 'すまし', '…… きたか、 {player}。');
  await talk(s, 'kei', 'きりっ', 'あかし ふたつ。 ぼくも ふたつだ。\nここで はっきり させる。');
  const pick = s.getVar(MH_VARS.starter);
  const won = await s.battle(keiTrainerId('mh_kei2', pick), { canLose: true });
  s.bgm('mh_rival_battle');
  if (won) {
    s.setVar(MH_VARS.keiWins, s.getVar(MH_VARS.keiWins) + 1);
    await talk(s, 'kei', 'むっ', '…… また まけた。\nなぜだ。 なにが ちがう。');
  } else {
    await talk(s, 'kei', 'すまし', 'これで ひとつ かえした。\n…… でも、 ぎりぎり だった。');
  }
  await talk(s, 'kei', 'きりっ', '…… ひとつ、 いって おく。');
  await talk(s, 'kei', 'かなしい', 'ヨハクだんの しろい まる。\nいえの くらで みた きが するんだ。');
  await talk(s, 'kei', 'かなしい', 'ちいさい ころ、 くらの おくの\nふるい はこに…… たしか。');
  await talk(s, 'kei', 'むっ', '…… なんでも ない。\nスミナワけが あんな れんちゅうと。');
  await talk(s, 'kei', 'すまし', 'みっつめを とったら ほうこくかい だ。\nそくずいんで あおう。');
  s.face('player', 'right');
  await s.move('kei2', 'rrrrrr', { speed: 2 });
  s.hide('kei2');
  s.set(F.kei2Done);
  s.restoreBgm();
};

// ------------------------------------------------------------ きたの もん
export const northGuard: Script = async (s) => {
  const n = 'もんばん';
  if (s.flag(F.act1Report)) {
    await s.say('いんちょうの ゆるしが でたね。\nきたの かわぞいみちへ どうぞ！', n);
    await s.say('かわに そって いけば\nヒトスジの わたし だよ。', n);
    return;
  }
  if (s.badges() >= 3) {
    await s.say('あかし 3つ！ すごいね。\nでも いんちょうの ほうこくかいが さき。', n);
    await s.say('そくずいんの 2かいへ\nいって おいで。', n);
    return;
  }
  await s.say('きたの そくせんは ヒトスジの わたしへ\nつづく。 けど いまは とおせない。', n);
  await s.say('みならいは みなみの 3くいきが\nおわってから。 いんの きまり なんだ。', n);
};
const northStop: Script = async (s) => { s.face('player', 'right'); await northGuard(s); await s.move('player', 'd'); };

/** モトイに 足す 人・できごと（おおはしの ケイ・きたの もん） */
export const MOTOI_ACT1_OBJECTS: MapObj[] = [
  { kind: 'npc', id: 'kei2', x: 35, y: 21, sprite: CAST.kei.char, facing: 'left', move: 'still', showIf: 'mh_md_never', script: keiBridge },
  { kind: 'trigger', x: 33, y: 20, w: 1, h: 2, hideIf: F.kei2Done, script: keiBridge },
  { kind: 'trigger', x: 38, y: 20, w: 1, h: 2, hideIf: F.kei2Done, script: keiBridge },
  { kind: 'trigger', x: 29, y: 3, w: 2, h: 1, hideIf: F.act1Report, script: northStop },
];

/** モトイの きたの 出口（かわぞいみち） */
export const MOTOI_NORTH_WARPS: Warp[] = [
  { x: 29, y: 0, to: 'sokusen6', tx: 19, ty: 62, entry: 'from_motoi' },
  { x: 30, y: 0, to: 'sokusen6', tx: 20, ty: 62, entry: 'from_motoi' },
];

// ------------------------------------------------------------ ほうこくかい（そくずいん 2かい）
/** 院長の よびだし（証 3 の 道具の 届けで 立つ。../toolDelivery.ts） */
const ACT1_CALLED = 'mh_act1_called';

/** そくずいん 2かいに 入った とき（入院式の あと）: よびだしの あとで ほうこくかい。ケイ 2 が まだなら ひしょが おおはしへ */
export async function act1Report(s: ScriptCtx): Promise<void> {
  if (!s.flag(F.initiated) || s.flag(F.act1Report) || !(s.flag(ACT1_CALLED) || s.badges() >= 3)) return;
  if (!s.flag(F.kei2Done)) return;
  s.show('nagame', 8, 5);
  s.show('kei', 12, 5);
  s.show('hakobe', 7, 6);
  s.face('nagame', 'up');
  s.face('kei', 'up');
  s.face('hakobe', 'up');
  await s.move('player', 'ddddllllllllll');
  s.face('player', 'up');
  await talk(s, 'kuga', 'きびしい', '…… そろったな。\nみなみの 3くいき、 ごくろう。');
  await talk(s, 'kuga', 'きびしい', 'ほうこくかいを はじめる。\nまず いんの きろくを つたえて おく。');
  await talk(s, 'kuga', 'きびしい', '100ねん まえ、 「そらの おおあれ」で\nおおくの ばしょが きりに しずんだ。');
  await talk(s, 'kuga', 'きびしい', 'きりは ちずの てき だ。\nはかれない ばしょは まもれない。');
  await talk(s, 'kuga', 'きびしい', 'そして いま、 ヨハクだんが\nその きりを ふやして いる。');
  s.face('kei', 'left');
  await talk(s, 'kei', 'むっ', '…… しろい まるの れんちゅう。');
  s.face('kei', 'up');
  await talk(s, 'kuga', 'みとめる', '{player}、 ケイ。\nきたの そくりょうを ゆるす。');
  await talk(s, 'kuga', 'きびしい', 'きたの もんの さき、 ヒトスジの\nわたしを こえて ヨツツジへ むかえ。');
  await talk(s, 'kuga', 'ほほえむ', 'これを わたす。 いんの\nしるべの すず だ。');
  await s.give('shirube_bell');
  await talk(s, 'kuga', 'きびしい', 'ならせば いちど いった まちの\nしるべへ わたれる。 しるべわたり だ。');
  await s.say('バッグの だいじなもの から\nしるべの すずを つかえる！');
  s.set(F.toolBell);
  s.set(F.act1Report);
  s.face('player', 'left');
  await talk(s, 'hakobe', 'しんぱい', '…… あの、 いんちょう。\nひとつ ほうこくが あります。');
  await talk(s, 'hakobe', 'しんぱい', 'ハテナシの きりの なかに、\nきりの なかにしか いない こが いたの。');
  await talk(s, 'hakobe', 'きりっ', 'ずかんの どこにも のって ない こ。\nせんせいも しらない こ でした。');
  s.face('player', 'up');
  await talk(s, 'kuga', 'くるしむ', '…………。');
  await talk(s, 'nagame', 'しんぱい', '…… いんちょう？');
  await talk(s, 'kuga', 'きびしい', '…… いじょうだ。\nいきなさい。');
  s.set(MD.hakobeFogTalk);
  s.face('kei', 'left');
  s.face('player', 'right');
  await talk(s, 'kei', 'きりっ', '…… さきに いく。\nわたしで まって いる なんて いわない。');
  await s.move('kei', 'ddrrrrrrruuu', { speed: 2 });
  s.hide('kei');
  s.face('player', 'left');
  await talk(s, 'nagame', 'かんがえる', 'いんちょう、 なにか しってる\nかお だったね……。');
  await talk(s, 'hakobe', 'にかっ', '{player}、 きた だって！\nわたしも あとから おいかけるね！');
  await s.fadeOut(12);
  s.hide('nagame');
  s.hide('hakobe');
  await s.fadeIn(12);
}

/** ひしょの ことば（ほうこくかいの まえと あと） */
export async function hishoAct1(s: ScriptCtx): Promise<boolean> {
  const n = 'ひしょ';
  if ((s.flag(ACT1_CALLED) || s.badges() >= 3) && !s.flag(F.kei2Done)) {
    await s.say('ケイくんが おおはしで あなたを\nまって いたわよ。 いって あげて。', n);
    return true;
  }
  if (s.flag(F.act1Report)) {
    await s.say('しるべの すずは いんの たから。\nたいせつに ね。', n);
    return true;
  }
  return false;
}

/** つぎの 目あて（モトイの 区域の 目あてに つなぐ。第1幕の 区域の 目あてより さきに 出る） */
export const KEI2_GOAL: GoalDef = {
  when: { badges: 2 }, until: { flag: F.kei2Done }, text: 'モトイの おおはしで ケイが まっている', target: 'motoi',
};
