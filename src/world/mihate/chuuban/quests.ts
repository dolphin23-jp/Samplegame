/**
 * 中盤・ヨツツジの 依頼（docs/v2/STORY.md §7 の Q29・Q30・Q32・Q33）と つぎの 目あて。
 * Q29 の 3 だんめ（川底・もぐりめん）・Q31（タマゴ）・Q34〜Q37 は まだ ない（あずかりやも まだ ひらかない）。
 */
import type { GoalDef, QuestDef } from '../../../game/quests';
import { MH_FLAGS as F } from '../story';
import { QY, YO } from './flags';
import { ACT2END_GOALS } from './act2end';

const SENDOU = 'せんどう';
const LADY = 'いちばの おばさん';

export const CHUUBAN_QUESTS: QuestDef[] = [
  {
    id: QY.q29, title: 'わたしの ふね', kind: 'chain',
    giver: { map: 'watashi_sendou', npc: 'sendou_q', name: SENDOU },
    summary: 'きりの なかで はがれた わたしぶねの いたと、 ふるい くらの かじを あつめて ふねを なおす。',
    unlock: { flag: F.midpointDone },
    steps: [
      { text: 'ヒトスジがわで ふねの いたを 3まい ひろう', done: { item: ['fune_ita', 3] }, where: 'hitosuji' },
      { text: 'わたしの ふるい くらで かじを さがす（いわわりづち）', done: { item: ['fune_kaji', 1] }, where: 'watashi' },
    ],
    takes: [['fune_ita', 3], ['fune_kaji', 1]],
    reward: { items: [['high_capsule', 3], ['drop_l', 2]] },
    lines: {
      offer: ['ふねは もどったが、 いたが\nなんまいか はがれて しもうた。', 'かわの すなすに ながれついて\nおらんかのう。 それと ふるい くらの かじ……。'],
      accept: 'たすかる！ いたは 3まい。\nかじは くらの おく じゃ。',
      decline: 'そうか……。 きが むいたら\nたのむよ。',
      remind: 'くらの まえは ひびの いわで\nふさがって おる。 つちが いるのう。',
      thanks: ['おお、 いたも かじも！\nこれで ふねが また つよく なる。', 'おれいじゃ。\nうけとって おくれ。'],
    },
  },
  {
    id: QY.q30, title: 'ひがわりの しな', kind: 'deliver',
    giver: { map: 'yotsutsuji_market', npc: 'ichiba_lady', name: LADY },
    summary: 'いちばの おばさんに たのまれて、 きょうの しなを まちの 3にんに とどける。',
    unlock: { flag: F.hub2Arrived },
    gives: [['ichiba_tsutsumi', 3]],
    steps: [
      { text: 'だいくに とどける（きたにしの いえ）', talk: { map: 'yotsutsuji_house1', npc: 'yo_carpenter', name: 'だいく', take: ['ichiba_tsutsumi', 1],
        lines: ['おっ、 いちばの つつみ！\nこれが ないと ひるめしが はじまらん。'] }, where: 'yotsutsuji' },
      { text: 'りょうりにんに とどける（みなみにしの いえ）', talk: { map: 'yotsutsuji_house2', npc: 'yo_cook', name: 'りょうりにん', take: ['ichiba_tsutsumi', 1],
        lines: ['まあ、 きょうの まめ！\nこんやは ごちそう よ。'] }, where: 'yotsutsuji' },
      { text: 'はたおりに とどける（みなみひがしの いえ）', talk: { map: 'yotsutsuji_house3', npc: 'yo_weaver', name: 'はたおり', take: ['ichiba_tsutsumi', 1],
        lines: ['いとの たばね！ ありがとう。\nいい ぬのが おれそう。'] }, where: 'yotsutsuji' },
    ],
    reward: { items: [['quick_capsule', 3], ['full_berry', 2]] },
    lines: {
      offer: ['あら、 みならいさん。 ちょうど いい！\nきょうの しなを とどけて くれない？', 'だいく・りょうりにん・はたおり。\nみんな まちの いえに いるわ。'],
      accept: 'たすかるわ！ はい、 つつみ 3つ。\nよろしくね。',
      decline: 'いそがしいのね。\nまた こんど おねがい。',
      remind: 'つつみは 3つ。 きたにし・みなみにし・\nみなみひがしの いえよ。',
      thanks: ['ぜんぶ とどけて くれたのね！\nまちの ひとも よろこんでたでしょ。', 'おれいに いちばの とっておき。\nまた きてね！'],
    },
  },
  {
    id: QY.q32, title: 'ずかん 80', kind: 'catch',
    giver: { map: 'yotsutsuji_branch', npc: 'nagame_yo', name: 'ナガメ' },
    summary: 'ナガメに たのまれて、 モンスターを 80しゅるい つかまえる。',
    unlock: { flag: F.hub2Arrived },
    steps: [{ text: 'モンスターを 80しゅるい つかまえる', done: { dex: 80 } }],
    reward: { items: [['high_capsule', 5]] },
    lines: {
      offer: ['{player}、 たかはらには\nみた ことの ない こが いっぱい！', 'ずかん 80しゅるい、\nめざして みない？'],
      accept: 'やった！ 80しゅるいに なったら\nみせに きてね。',
      decline: 'そっか。 いつでも\nこえ かけてね。',
      remind: 'つかまえた かずが 80に なったら\nおいで！ たのしみ！',
      thanks: ['80しゅるい！ すごい すごい！\nいきもの はんの ほこり だよ！', 'はい、 ハイカプセル。\nもっと たくさん であってね！'],
    },
  },
  {
    id: QY.q33, title: 'よつかどの いしぶみ', kind: 'explore',
    giver: { map: 'yotsutsuji_branch', npc: 'branch_chief', name: 'ぶんしょちょう' },
    summary: 'ヨツツジの もんの いしぶみを よっつ よむ。 ひとつは ふるい もんの うら（つち）。',
    unlock: { flag: F.hub2Arrived },
    steps: [
      { text: 'きたもんの いしぶみを よむ', done: { flag: YO.tablet1 }, where: 'yotsutsuji' },
      { text: 'にしもんの いしぶみを よむ', done: { flag: YO.tablet2 }, where: 'yotsutsuji' },
      { text: 'ひがしもんの いしぶみを よむ', done: { flag: YO.tablet3 }, where: 'yotsutsuji' },
      { text: 'ふるい もんの うらの いしぶみを よむ（いわわりづち）', done: { flag: YO.tablet4 }, where: 'yotsutsuji' },
    ],
    reward: { items: [['pp_drop', 2], ['revive', 1]] },
    lines: {
      offer: ['ヨツツジの もんには それぞれ\nいしぶみが ある。', 'よっつ ぜんぶ よんで きて\nくれないか。 ぶんしょの しらべものだ。'],
      accept: 'たのむ。 ふるい もんの うらは\nひびの いわで ふさがって いる。',
      decline: 'むりに とは いわん。\nきが むいたら たのむ。',
      remind: 'きた・にし・ひがし の もんと、\nふるい もんの うら だ。',
      thanks: ['よっつ そろったか！\n「よっつめの みちは そらへ」……。', 'ふるい ことばだ。 いんちょうにも\nしらせて おこう。 おれいだ。'],
    },
  },
];

/** つぎの 目あて（第1幕の おわり → 中盤 → ヨツツジ。上から 順） */
export const CHUUBAN_GOALS: GoalDef[] = [
  { when: { flag: F.act1Report }, until: { flag: F.watashiVanish }, text: 'きたの かわぞいみちを ぬけて ヒトスジの わたしへ', target: 'watashi' },
  { when: { flag: F.watashiVanish }, until: { flag: F.vsBokashi1 }, text: 'わたしの ふなつきに いる ヨハクだんを とめる', target: 'watashi' },
  { when: { flag: F.vsBokashi1 }, until: { flag: F.midpointDone }, text: 'うきぐと はりばこで きりの かわを わたり、 しるべいしを たてなおす', target: 'hitosuji' },
  { when: { flag: F.midpointDone }, until: { flag: F.hub2Arrived }, text: 'だんだんざかを のぼって ヨツツジへ', target: 'yotsutsuji' },
  // 第2幕の おわり（院長の 北の ゆるし・ケイ 3。act2end.ts）
  ...ACT2END_GOALS,
  { when: { flag: F.hub2Arrived }, until: { any: [{ visited: 'sokusen8' }, { visited: 'sokusen10' }, { badges: 4 }] }, text: 'ヨツツジの まちを みてまわろう（いちば・てあわせじょ・もん）', target: 'yotsutsuji', group: 'mh_act2' },
];
