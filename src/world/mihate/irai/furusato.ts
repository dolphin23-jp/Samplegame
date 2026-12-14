/**
 * ふるさと（ニイハリ）の 依頼の のこり（docs/v2/STORY.md §7）。
 *  - Q02 しおあなの おく（りょうしの タツゾウ）: こじまの しおあな（niihari_shioana）。なかの みおすじは 潮で 水に なる
 *    （ひきしおは 歩いて、みちしおは うきぐで）。いちばん おくの はこは ひきしおの ときだけ しらべられる
 *  - Q03 はりばこの なぞ（おばあちゃん イト。物語の 依頼・4 段）:
 *    ① 第1幕の 霧の あと、イトに はりの むきを はなす（受けた ときに おわる）
 *    ② ヒトスジの わたしの 霧が はれたら（mh_midpoint_done）イトに はなす
 *    ③ ノロシの のろしだいの てっぺんで はりばこを ひらく（入った ときの できごと）
 *    ④ クリアの あと、ノロシの ひろばの ウスズミ（霧守）に みせる → はりばこが ひかる（霧の 中の かくれた 道具が 見える）
 */
import { seaTide } from '../../../game/tide';
import type { QuestDef } from '../../../game/quests';
import type { MapDef, Script, ScriptCtx } from '../../types';
import { talk } from '../cast';
import { prop } from '../hatenashi/common';
import { GAME_CLEAR } from '../postgame2/flags';
import type { MapPatch } from '../postgame2/patch';
import { MH_FLAGS as F } from '../story';
import { askTake, QF, QI } from './common';

// ------------------------------------------------------------ Q02 しおあなの おく
const TATSUZO = 'りょうしの タツゾウ';
export const SHIOANA = 'niihari_shioana';
/** しおあなの おくの はこ */
export const SHIOANA_OKU = { x: 5, y: 2 };

function lowTideNow(s: ScriptCtx): boolean {
  return seaTide(s.clock().minute, s.areaWeather()) === 'low';
}

const okuScript: Script = async (s) => {
  if (s.flag(QF.q02Oku)) { await s.say('ふるい はこ。 なかは からっぽ。\nしおの においが する。'); return; }
  if (!lowTideNow(s)) {
    await s.say('いわの くぼみに はこが ある。\nでも しおに つかって あかない。');
    await s.say('しおが ひいた ときに\nまた こよう。');
    return;
  }
  await s.say('しおが ひいて、 いわの くぼみに\nふるい はこが あらわれた。');
  await s.say('なかに ぬれた ノートが ある。\n『しおが ひく ときだけ みちが ある』');
  await s.say('『ここが しおあなの いちばん おく。\nーー そくずいん みならい』');
  s.set(QF.q02Oku);
  if (s.quest(QI.q02) === 'active') await s.say('{player}は しおあなの おくを\nそくずちょうに かきとめた！');
};

export const SHIOANA_MAP: MapDef = {
  id: SHIOANA, name: 'しおあな', theme: 'cave', bgm: 'mh_cavern', battleBg: 'cave', noRide: true,
  rows: [
    'XXXXXXXXXXXXXXXX',
    'XXXXXXXXXXXXXXXX',
    'XXXcccccXXXXXXXX',
    'XXcccccccXXXccXX',
    'XXccoccccXXcccXX',
    'XXXcccccccccccXX',
    'XXcccccccccccXXX',
    'XX~~cccccccc~~XX',
    'XX~~cccccccc~~XX',
    'XXXcccccccccccXX',
    'XXccccocccccXXXX',
    'XXXXcccccccXXXXX',
    'XXXXXXcccXXXXXXX',
    'XXXXXXXcXXXXXXXX',
  ],
  // まんなかの みおすじ（7・8 行め）は 潮で 水に なる
  tides: {
    layer: [
      '', '', '', '', '', '', '',
      '    ffffffff    ',
      '    ffffffff    ',
    ],
  },
  objects: [
    prop('crate', SHIOANA_OKU.x, SHIOANA_OKU.y, { script: okuScript }),
    prop('shell', 12, 3, { solid: false, text: 'しろい かいがらが いわに\nびっしり ついている。' }),
    { kind: 'item', x: 3, y: 10, item: 'pp_drop', flag: 'item_niihari_shioana_1', hidden: true },
    { kind: 'item', x: 12, y: 4, item: 'net_capsule', count: 2, flag: 'item_niihari_shioana_2' },
  ],
  warps: [{ x: 7, y: 13, to: 'niihari', tx: 23, ty: 39, facing: 'down' }],
  entries: { from_niihari: { x: 7, y: 12, facing: 'up' } },
};

const Q02: QuestDef = {
  id: QI.q02, title: 'しおあなの おく', kind: 'explore',
  giver: { map: 'niihari', npc: 'tatsuzo', name: TATSUZO },
  summary: 'ひきしおの ときに、 こじまの しおあなの いちばん おくを しらべる。',
  unlock: { flag: 'mh_tool_ukigu' },
  steps: [{ text: 'ひきしおの ときに こじまの しおあなの おくを しらべる', done: { flag: QF.q02Oku }, where: SHIOANA }],
  reward: { items: [['tm_water', 1]] },
  lines: {
    offer: ['おう、 {player}。 うきぐを\nもってるって ほんとか？', 'こじまの しおあな、 おくまで\nいった やつは いないんだ。', 'しおが ひいた ときに\nおくを みて きて くれんか？'],
    accept: 'たのんだ！ なかの みずみちは\nしおが みちると うみに なるぞ。',
    decline: 'そうか。 しおあなは にげんから\nいつでも いいぞ。',
    remind: 'しおが ひくのは あさと よる。\nみちしおなら うきぐで わたれ。',
    thanks: ['おくに はこが あった？\nだれかが さきに いったんだなあ。', 'みならいの せんぱいか。 こりゃ\nいい はなしの たねだ。 ほれ、 おれい！'],
  },
};

// ------------------------------------------------------------ Q03 はりばこの なぞ
const Q03: QuestDef = {
  id: QI.q03, title: 'はりばこの なぞ', kind: 'chain', story: true,
  giver: { map: 'niihari_home_1f', npc: 'ito', name: 'おばあちゃん' },
  summary: 'おばあちゃんの はりばこは、 きりの なかで ふしぎな ほうを さす。 はりの さす さきを たどる。',
  unlock: { any: [{ flag: 'mh_inc_hatenashi' }, { flag: 'mh_inc_ashinami' }, { flag: 'mh_inc_benigara' }] },
  steps: [
    { text: 'おばあちゃんに きりの なかの はりの むきを はなす', done: { flag: QF.q03s1 }, where: 'niihari_home_1f' },
    { text: 'ヒトスジの わたしの きりが はれたら おばあちゃんに はなす', done: { flag: QF.q03s2 }, where: 'niihari_home_1f' },
    { text: 'ノロシの のろしだいの てっぺんで はりばこを ひらく', done: { flag: QF.q03s3 }, where: 'noroshi_beacon_3f' },
    {
      text: 'はりばこを おくった ひとに みせる',
      talk: {
        map: 'noroshi', npc: 'pg2_usuzumi', name: 'ウスズミ',
        lines: ['…… その はりばこ。\nまだ イトが もって いたのね。', 'はりが さして いたのは きりの\nむこう。 わたしの いた しま。', 'イトは ずっと わたしを\nさがして くれて いたのね。'],
      },
      onDone: async (s) => {
        await s.say('{player}の はりばこが\nあおく ひかりはじめた……！');
        s.sfx('sparkle');
        await talk(s, 'usuzumi', 'ほほえむ', 'きりの ちからを すこし わけたわ。\nきりの なかの おとしものも みえる。');
        await s.questClaim(QI.q03);
      },
    },
  ],
  reward: { items: [['revive_max', 1]], flag: QF.haribakoGlow },
};

/** ① 受ける（第1幕の 霧の あと） */
async function q03Offer(s: ScriptCtx): Promise<void> {
  await talk(s, 'ito', 'まじめ', '{player}。 きりの なかで\nはりばこを ひらいたかい？');
  await talk(s, 'ito', 'なつかしむ', 'その はりの こと、 ばあちゃんにも\nよく わからないんだよ。');
  if (!(await askTake(s, Q03.title))) {
    await talk(s, 'ito', 'ほほえむ', 'そうかい。 きが むいたら\nはなして おくれ。');
    return;
  }
  await s.questStart(QI.q03);
  const i = await s.choose('きりの なかで はりは どっちを さした？', ['みちの ほう', 'しらない ほう', 'くるくる まわった']);
  if (i === 2) await talk(s, 'ito', 'わらう', 'くるくる！ それは きりが\nうすかった んだね。');
  else await talk(s, 'ito', 'まじめ', i === 0 ? 'みちの ほう…… そうかい。\nたすけて くれたんだね。' : 'しらない ほう…… やっぱり。\nたまに そう なるんだ。');
  await talk(s, 'ito', 'なつかしむ', 'その はりはね、 きりの「むこう」を\nさす ことが あるんだよ。');
  await talk(s, 'ito', 'まじめ', 'また ふかい きりに あったら\nはりの こと おしえて おくれ。');
  s.set(QF.q03s1);
}

/** ②〜④ の あいだの ことば（② は ここで おわる） */
async function q03Progress(s: ScriptCtx): Promise<void> {
  const step = s.questStep(QI.q03);
  if (step === 1) {
    if (!s.flag(F.midpointDone)) {
      await talk(s, 'ito', 'ほほえむ', 'ふかい きりの はなしを\nまってるよ。 きを つけてね。');
      return;
    }
    await s.say('{player}は ヒトスジがわの\nきりの ことを はなした。');
    await talk(s, 'ito', 'びっくり', 'きたを さしつづけた？\nかわの きりの なかで ずっと？');
    await talk(s, 'ito', 'なつかしむ', 'むかし その はりを くれた こも\nきたの うみばかり みて いたっけ。');
    await talk(s, 'ito', 'まじめ', 'ノロシの のろしだいの うえで\nひらいて ごらん。 きっと わかる。');
    s.set(QF.q03s2);
    return;
  }
  if (step === 2) {
    await talk(s, 'ito', 'まじめ', 'ノロシの のろしだいの てっぺん。\nそこで はりばこを ひらいて ごらん。');
    return;
  }
  if (step === 3) {
    if (s.flag(GAME_CLEAR)) await talk(s, 'ito', 'なつかしむ', 'その はりばこを くれた こに\nあえたら、 みせて あげて おくれ。');
    else await talk(s, 'ito', 'なつかしむ', 'はりの さす しま……。\nいつか あの こに あえるかね。');
  }
}

const itoWrap = (orig: Script): Script => async (s) => {
  const st = s.quest(QI.q03);
  if (st === 'available') await q03Offer(s);
  else if (st === 'active') await q03Progress(s);
  await orig(s);
};

/** ③ のろしだいの てっぺん（入った とき） */
const beaconTop: Script = async (s) => {
  if (s.quest(QI.q03) !== 'active' || s.questStep(QI.q03) !== 2) return;
  await s.wait(12);
  await s.say('{player}は おばあちゃんの\nはりばこを ひらいた。');
  await s.say('はりが ゆっくり まわって……\nきたの うみの きりを さした。');
  await s.say('のろしの ひかりが とどかない\nきりの むこうに なにかが ある……。');
  s.set(QF.q03s3);
};

export const FURUSATO_QUESTS: QuestDef[] = [Q02, Q03];

export const FURUSATO_PATCHES: MapPatch[] = [
  { map: 'niihari_home_1f', wrap: { ito: itoWrap } },
  { map: 'noroshi_beacon_3f', onEnter: beaconTop },
];
