/**
 * ハテナシ（第1幕 東）の 依頼（docs/v2/STORY.md §11.28 の Q19〜Q23）と つぎの 目あて（§11.29 の ハテナシの ぶん）。
 * Q19（はぐれた むれ）と Q22（ふわふわの け）は 物語の 依頼（story）: 受ける・ほうこくは 台本で する。
 * Q08（いんちょうの おつかい）は モトイの 区域の もの（とどけ先が ワダチの くらや ＝ npc 'kuraya'）。
 */
import type { GoalDef, QuestDef } from '../../../game/quests';
import { BADGE_WADACHI, HF, Q } from './flags';

const KURAYA = 'くらやの じいさん';

export const HATENASHI_QUESTS: QuestDef[] = [
  {
    id: Q.q19, title: 'はぐれた むれ', kind: 'chain', story: true,
    giver: { map: 'wadachi_kuraya', npc: 'kuraya', name: KURAYA },
    summary: 'きりの よるに はぐれた むれの こ 3びきと、 さがしに いった アブミを みつけて ほしい。',
    unlock: { flag: HF.asked },
    steps: [
      { text: 'ワダチで はなしを きく', done: { flag: HF.asked }, where: 'wadachi' },
      { text: 'かぜの もんの こを さがす', done: { flag: HF.youngN }, where: 'hatenashi' },
      { text: 'いしの わの こを さがす', done: { flag: HF.youngSw }, where: 'hatenashi' },
      { text: 'ひとつ いわの きりの なかへ', done: { flag: HF.abumiBack }, where: 'hatenashi' },
      { text: 'アブミの しれんを うける', done: { badge: BADGE_WADACHI }, where: 'trial_wadachi' },
    ],
    reward: { money: 1500 },
  },
  {
    id: Q.q20, title: 'コマの ともだち', kind: 'show',
    giver: { map: 'wadachi', npc: 'koma_v', name: 'コマ' },
    summary: 'かぜみちに のって とぶ ふわふわの こ（イトマキ）を コマに みせる。',
    unlock: { flag: HF.abumiBack },
    steps: [{ text: 'イトマキを コマに みせる', done: { show: { species: 'itomaki_mihate' } } }],
    reward: { items: [['watabou_seed', 1], ['drop_s', 2]] },
    lines: {
      offer: [
        'ねえ {player}。 かぜみちに のって\nとんでる ふわふわの こ、 しってる？',
        'ぼく、 あの こと ともだちに\nなりたいんだ。 みせて くれない？',
      ],
      accept: 'やったあ！ まってるね！',
      decline: 'そっかあ……。 きが むいたら\nみせてね。',
      remind: 'かぜが つよい ひは\nたくさん とんでるよ！',
      thanks: [
        'わあ、 ふわふわ！\n…… くすぐったい！ あはは！',
        'ありがとう！ これ、 かぜみちで\nひろった たね。 あげる！',
      ],
    },
  },
  {
    id: Q.q21, title: 'よるの かぜみち', kind: 'deliver',
    giver: { map: 'wadachi', npc: 'tochi', name: 'トチ' },
    summary: 'みなみの のえいちに いる なかまに ランタンを とどける。 よるの かぜは みなみへ ふく。',
    unlock: { all: [{ flag: HF.abumiBack }, { time: ['night'] }] },
    gives: [['caravan_lantern', 1]],
    steps: [{
      text: 'のえいちの なかまに ランタンを とどける',
      talk: {
        map: 'hatenashi', npc: 'noeichi', name: 'なかま', take: ['caravan_lantern', 1],
        lines: ['おお、 ランタン！\nこれで よみちも あんしんだ。', 'とどけて くれた おれいだ。\nよるに つよい カプセル だよ。'],
      },
      onDone: async (s) => { await s.questClaim(Q.q21); },
    }],
    reward: { items: [['dusk_capsule', 3]] },
    lines: {
      offer: [
        'よう、 みならい！\nよるの かぜみち、 のった ことある？',
        'みなみの のえいちに いる なかまに\nランタンを とどけて ほしいんだ。',
        'よるの かぜは みなみへ ふく。\nにしの かぜみちに のれば いっぱつさ。',
      ],
      accept: 'たのんだぜ！',
      remind: 'よるの かぜは みなみへ ふく。\nにしの かぜみちに のれば いっぱつさ。',
    },
  },
  {
    id: Q.q22, title: 'ふわふわの け', kind: 'fetch', story: true,
    giver: { map: 'wadachi_kuraya', npc: 'kuraya', name: KURAYA },
    summary: 'むれの こが おとす ふわふわの けを 5つ あつめて くらやの じいさんに わたす。',
    unlock: { badge: BADGE_WADACHI },
    takes: [['herd_fluff', 5]],
    steps: [{ text: 'ふわふわの けを 5つ あつめる', done: { item: ['herd_fluff', 5] }, where: 'hatenashi' }],
    reward: { money: 500 },
  },
  {
    id: Q.q23, title: 'かみなりの よる', kind: 'time',
    giver: { map: 'wadachi', npc: 'painter', name: 'えかき' },
    summary: 'かみなりの よるに ハテナシの ひとり木の したを みて くる。',
    unlock: { badge: BADGE_WADACHI },
    steps: [{ text: 'かみなりの よるに ひとり木を みに いく', done: { flag: HF.q23Seen }, where: 'hatenashi' }],
    reward: { items: [['painting_herd', 1]] },
    lines: {
      offer: [
        'かみなりの よるに ひとり木の したへ\nむれが あつまるって ほんとかな。',
        'みて きて くれたら\nわたしの え を あげるよ。',
      ],
      remind: 'かみなりの なる よる だよ。\nひとり木は はらの ひがし。',
      thanks: [
        'ほんとうに いたんだ……！\nはらの ぬし だね、 きっと。',
        'はい、 やくそくの え。\nりょうの へやに かざって おくれ。',
      ],
    },
  },
];

/**
 * つぎの 目あて（§11.29。ハテナシの ぶん。上から 順）。
 * 第1幕の 3 区域は 好きな 順に まわるので、組 'mh_act1' に して ほかの 区域の 目あてと ならべる。
 * 区域の 中では 1 つ だけ 出るように、それぞれ「ひとつ 前が おわった とき」（when）に する。
 */
const CHAIN: Omit<GoalDef, 'group' | 'when'>[] = [
  { until: { flag: HF.metTabi }, text: 'ひがしの あぜみちを ぬけて ハテナシの はらへ', target: 'hatenashi' },
  { until: { flag: HF.asked }, text: 'ハテナシの ひがしの ワダチむらへ いこう', target: 'wadachi' },
  { until: { all: [{ flag: HF.youngN }, { flag: HF.youngSw }] }, text: 'はぐれた むれの こを さがそう（かぜの もん・いしの わ）', target: 'hatenashi' },
  { until: { flag: HF.abumiBack }, text: 'ひとつ いわの きりの なかへ。 はりばこの はりを たよりに', target: 'hatenashi' },
  { until: { flag: HF.survey }, text: 'ハテナシの しるべいし 3つに さわろう', target: 'hatenashi' },
  { until: { badge: BADGE_WADACHI }, text: 'ワダチの きたの まきばで アブミの しれん', target: 'trial_wadachi' },
  { until: { flag: HF.wadachiDelivered }, text: 'まきばを でて ワダチの さくの まえへ', target: 'wadachi' },
];
export const HATENASHI_GOALS: GoalDef[] = CHAIN.map((g, i) => ({
  ...g, group: 'mh_act1', when: i === 0 ? { flag: HF.initiated } : CHAIN[i - 1].until,
}));
