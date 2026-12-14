/**
 * まきばの しれん（`trial_wadachi`。屋外の 囲い 30×26。天気が 出る。docs/v2/WORLD.md §4.5・STORY.md §11.24）。
 * 謎は「むれおい」: やんちゃな むれの 子（ハネコマ）を うしろから 押して 囲いへ 入れる（overworld/fieldPush.ts）。
 *  1. まっすぐ 3 マス 上へ（練習）
 *  2. 右に 2（岩で とまる）、まわりこんで 下に 2（L 字）
 *  3. 風の 床（昼は 右、夜は 左）に 子を のせると はしまで 運ばれる。はしの 下の 囲いへ 1 マス 押す（どちらの 時間でも とける）
 * 入口の やりなおしの かねで 子が もとの 場所へ もどる。囲いに 入ると つぎの 区画の とびらが ひらく。
 * 風の 床より 上から もどる ときは 東の はしの 段差（とびおりる だけ）を つかう（風の 床を よこぎれない ため）。
 */
import type { MapDef, MapObj, PenDef, Script, ScriptCtx } from '../../types';
import { CAST, talk } from '../cast';
import { prop, sign } from './common';
import { BADGE_WADACHI, HF, Q } from './flags';

export const TRIAL_ROWS = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'T,,,,,,,,,,,,,,,,,,,,,,,,,,,,T',
  'T,,,,,,,,,,,,,,,,,,,,,,,,,,,,T',
  'T#############=##############T',
  'T............................T',
  'T............................T',
  'T###......................#.#T',
  'T###.#########=##########.#v#T',
  'T...#....................#...T',
  'T..........o.................T',
  'T............................T',
  'T........#.#.................T',
  'T.........#..................T',
  'T#############=##############T',
  'T............................T',
  'T.............#..............T',
  'T............#.#.............T',
  'T............................T',
  'T............................T',
  'T............................T',
  'T............................T',
  'T............................T',
  'T............................T',
  'T............................T',
  'T............................T',
  'TTTTTTTTTTTTTT=TTTTTTTTTTTTTTT',
];

/** 押して 運ぶ 子の はじめの 場所と 囲い */
export const TRIAL_YOUNG = [
  { id: 'tw_young1', x: 14, y: 19 },
  { id: 'tw_young2', x: 8, y: 9 },
  { id: 'tw_young3', x: 14, y: 5 },
];
export const TRIAL_WIND = { x: 4, y: 6, w: 22, h: 1 };
const PEN3_L = 'mh_tw_pen3l';
const PEN3_R = 'mh_tw_pen3r';

const penned = (next: string): Script => async (s) => {
  s.sfx('confirm');
  await s.say('{sp:hanekoma}が\nさくに はいった！');
  s.sfx('door');
  await s.say(`カチャン！\n${next}`);
};
const pen3: Script = async (s) => {
  s.set(HF.pen3);
  await penned('アブミの ぶたいへの とびらが ひらいた！')(s);
};

export const TRIAL_PENS: PenDef[] = [
  { x: 14, y: 16, w: 1, h: 1, flag: HF.pen1, script: penned('つぎの くかくの とびらが ひらいた！') },
  { x: 10, y: 11, w: 1, h: 1, flag: HF.pen2, script: penned('つぎの くかくの とびらが ひらいた！') },
  { x: 4, y: 7, w: 1, h: 1, flag: PEN3_L, script: pen3 },
  { x: 25, y: 7, w: 1, h: 1, flag: PEN3_R, script: pen3 },
];


async function hasBadge(s: ScriptCtx, id: string): Promise<boolean> {
  return s.ext(({ game }) => game.save.badges.includes(id));
}

const bellScript: Script = async (s) => {
  if (!(await s.yesno('やりなおしの かねだ。 ならしますか？'))) return;
  s.sfx('chime');
  await s.say('カラーン、 カラーン！');
  await s.fadeOut(10);
  s.resetPushables();
  await s.fadeIn(10);
  await s.say('こどもたちが はじめの\nばしょへ もどった！');
};

const komaGuide: Script = async (s) => {
  if (s.flag(HF.trialKoma)) return;
  s.set(HF.trialKoma);
  s.faceToPlayer('koma_tr');
  await talk(s, 'koma', null, 'ようこそ、 まきばの しれんへ！\nあんないがかりの コマ です！');
  await talk(s, 'koma', null, '…… えへへ。\nいちど いって みたかったんだ。');
  await talk(s, 'koma', null, 'しれんの おだいは「むれおい」！\nやんちゃな こを さくに いれるんだ。');
  await talk(s, 'koma', null, 'こどもの まうしろから あるくと、\nこどもは 1マス まえに すすむよ。');
  await talk(s, 'koma', null, 'まえが さくや いわだと\nうごかないから きを つけて。');
  await talk(s, 'koma', null, 'うまく いかなく なったら、\nいりぐちの かねを ならしてね。');
  await talk(s, 'koma', null, 'こどもたちが はじめの\nばしょに もどるから。');
  await talk(s, 'koma', null, '…… この 3びき、 {player}が\nみつけて くれた こたち だよ。');
  await talk(s, 'koma', null, 'もう すっかり げんき。\n…… げんき すぎる くらい！');
};

const abumiScript: Script = async (s) => {
  if (s.flag(HF.trialDone)) {
    await talk(s, 'abumi', 'ふつう', 'こんどは むれの ぬしに\nあいさつ して おいで。');
    await talk(s, 'abumi', 'わらう', '…… なんてね。\nまだ はやいか！ あっはっは！');
    return;
  }
  const n = s.badges();
  if (n === 0) {
    await talk(s, 'abumi', 'わらう', 'きたね、 {player}！\nむれおい、 ぜんぶ みてたよ。');
    await talk(s, 'abumi', 'ふつう', 'こどもらの せなかを そっと おす\nあの あるきかた。 わるく ないね！');
    await talk(s, 'abumi', 'ふつう', '…… ほかの あかしは\nまだ ひとつも ない のかい。');
    await talk(s, 'abumi', 'わらう', 'いいねえ！ ワダチを はじめに\nえらんで くれて うれしいよ。');
  } else if (n === 1) {
    await talk(s, 'abumi', 'わらう', 'きたね、 {player}！\nむれおい、 ぜんぶ みてたよ。');
    await talk(s, 'abumi', 'ふつう', 'おや、 あかしを ひとつ\nもってるじゃ ないか。');
    if (await hasBadge(s, 'mb_hishi')) await talk(s, 'abumi', 'わらう', 'ヒシの とこ かい？ あの こ、\nにがい くすりを のませた だろ！');
    else if (await hasBadge(s, 'mb_beni')) await talk(s, 'abumi', 'わらう', 'ハニの とこ かい？ あの がんこな\nじいさん、 ちゃんと わらってた？');
    await talk(s, 'abumi', 'きりっ', 'なら こっちも てかげんは しないよ。\nこどもらも みてるからね！');
  } else {
    await talk(s, 'abumi', 'わらう', 'きたね、 {player}！\nうわさは きいてるよ。');
    await talk(s, 'abumi', 'ふつう', 'しつげんも たにも かけぬけた\nみならい が いるって ね。');
    await talk(s, 'abumi', 'まじめ', 'ヒシと ハニの あかしまで\nそろえて くるとは……！');
    await talk(s, 'abumi', 'きりっ', 'さいごに ワダチを えらんだ こと、\nこうかい させないよ！');
  }
  await talk(s, 'abumi', 'まじめ', 'あたしの ちからは\nとくべつな もんじゃ ない。');
  await talk(s, 'abumi', 'まじめ', 'まいにち はらを あるいて、\nまいにち むれの せわを して……');
  await talk(s, 'abumi', 'きりっ', 'その つみかさねが\nいちばん つよいんだよ！');
  await talk(s, 'abumi', 'きりっ', 'ハテナシの しるべもり アブミ！\nいざ、 しょうぶ！');
  if (!(await s.battle('mh_leader_abumi'))) return;
  await talk(s, 'abumi', 'わらう', '…… まいった！\nまいった まいった！');
  await talk(s, 'abumi', 'ふつう', 'あんたたちの まいにちが、\nあたしの まいにちに かったんだ。');
  await talk(s, 'abumi', 'ふつう', 'さあ、 ハテナシの ちずを\nみせて ごらん。');
  await s.say('{player}は そくずちょうを\nアブミに みせた。');
  await talk(s, 'abumi', 'まじめ', '…… かぜみちの むき、 はなの わ、\nむれの とおりみち。');
  await talk(s, 'abumi', 'まじめ', 'ひとつ いわの まわりの\nきりが はれた あとまで。');
  await talk(s, 'abumi', 'ふつう', 'うん。 これは この はらを\nほんとに あるいた ものの ちずだ。');
  await talk(s, 'abumi', 'きりっ', 'ハテナシの しるべもりと して、\nこの ちずを みとめる！');
  await s.badge(BADGE_WADACHI);
  await s.say('{player}は アブミから\nわだちの あかしを もらった！');
  await talk(s, 'abumi', 'わらう', 'それと これも もって おいき。\nノーマルの わざの まきものさ。');
  await s.give('tm_normal');
  await talk(s, 'abumi', 'ふつう', 'だれでも おぼえられる、\nまいにちの ための わざ だよ。');
  const now = s.badges();
  if (now <= 1) {
    await talk(s, 'abumi', 'ふつう', '…… それから、 そとで\nくらやの じいさんが まってる。');
    await talk(s, 'abumi', 'わらう', 'ずいぶん まえから なにか\nこしらえてた みたい だからね！');
  } else if (now === 2) {
    await talk(s, 'abumi', 'ふつう', 'そとで あんたの ともだちが\nまってたよ。 にもつを かかえてね。');
  } else {
    await talk(s, 'abumi', 'わらう', 'みなみの 3くいき、 ぜんぶ\nまわったんだね。 たいした もんだ！');
    await talk(s, 'abumi', 'ふつう', 'そとで あんたの ともだちが\nまってたよ。 いそいでた みたい。');
  }
  await talk(s, 'abumi', 'わらう', 'また いつでも おいで。\nワダチは いつでも あんたの むらだよ！');
  s.set(HF.trialDone);
  if (s.quest(Q.q19) === 'done') await s.questClaim(Q.q19);
};

/** 押して 運ぶ 子（囲いに 入ると 消えて、囲いの 中の 子が 出る） */
function young(id: string, x: number, y: number, hideIf: string): MapObj {
  return { kind: 'npc', id, x, y, sprite: 'mon:hanekoma', facing: 'down', move: 'still', push: true, hideIf,
    text: '{sp:hanekoma}は しっぽを ふって\nあそんで ほしそうに している。' };
}
function inPen(x: number, y: number, showIf: string): MapObj {
  return { kind: 'npc', x, y, sprite: 'mon:hanekoma', facing: 'down', move: 'look', showIf,
    text: '{sp:hanekoma}は さくの なかで\nまんぞく そうに ねころんでいる。' };
}

export const TRIAL_WADACHI: MapDef = {
  id: 'trial_wadachi', name: 'まきばの しれん', theme: 'field', bgm: 'mh_trial', area: 'prairie', battleBg: 'field', noRide: true,
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'wind_plains', volume: 0.6 }],
  rows: TRIAL_ROWS,
  objects: [
    // ぶたい
    { kind: 'npc', id: 'abumi_tr', x: 14, y: 1, sprite: CAST.abumi.char, facing: 'down', move: 'still', showIf: HF.wadachiReunion, script: abumiScript },
    prop('wagon', 10, 1, { w: 2, h: 1 }), prop('wagon', 17, 1, { w: 2, h: 1 }),
    prop('haystack', 3, 1), prop('haystack', 25, 2), prop('haystack', 6, 2), prop('scarecrow', 22, 1),
    sign(12, 2, 'しるべもり アブミ\n「まいにちの ちからが いちばん つよい」'),
    // とびら（囲いに 入れると ひらく）
    prop('gate_fence', 14, 13, { hideIf: HF.pen1 }),
    prop('gate_fence', 14, 7, { hideIf: HF.pen2 }),
    prop('gate_fence', 14, 3, { hideIf: HF.pen3 }),
    // 子
    young('tw_young1', 14, 19, HF.pen1), inPen(14, 16, HF.pen1),
    young('tw_young2', 8, 9, HF.pen2), inPen(10, 11, HF.pen2),
    young('tw_young3', 14, 5, HF.pen3), inPen(4, 7, PEN3_L), inPen(25, 7, PEN3_R),
    // 入口
    prop('bell_post', 12, 23, { script: bellScript }),
    { kind: 'npc', id: 'koma_tr', x: 16, y: 23, sprite: CAST.koma.char, facing: 'left', move: 'still', showIf: HF.wadachiReunion,
      script: async (s) => talk(s, 'koma', null, 'こどもの まうしろから あるく！\nこまったら かね！') },
    { kind: 'trigger', x: 14, y: 23, w: 1, h: 1, showIf: HF.wadachiReunion, hideIf: HF.trialKoma, script: komaGuide },
    // しるべの でし（各区画の 出口の よこ）
    { kind: 'trainer', x: 12, y: 14, trainer: 'mh_tr_wadachi_1', sprite: 'mh_herder', facing: 'right', sight: 2 },
    { kind: 'trainer', x: 12, y: 8, trainer: 'mh_tr_wadachi_2', sprite: 'mh_herder', facing: 'right', sight: 2 },
    { kind: 'trainer', x: 12, y: 4, trainer: 'mh_tr_wadachi_3', sprite: 'mh_herder', facing: 'right', sight: 2 },
    { kind: 'npc', x: 16, y: 8, sprite: 'lass', facing: 'left', move: 'still', script: async (s) => {
      await s.say('まきばの かぜの ゆかは\nひると よるで むきが かわる。', 'しるべの でし');
      await s.say('でも どっちの じかんでも\nちゃんと とける ように なってるよ。', 'しるべの でし');
    } },
    prop('flowerbed', 2, 24, { solid: false }), prop('flowerbed', 26, 24, { solid: false }),
  ],
  warps: [{ x: 14, y: 25, to: 'wadachi', tx: 22, ty: 2, entry: 'from_trial' }],
  entries: { from_wadachi: { x: 14, y: 24, facing: 'up' } },
  winds: [{ ...TRIAL_WIND, dir: { morning: 'right', day: 'right', evening: 'left', night: 'left' } }],
  pens: TRIAL_PENS,
};
