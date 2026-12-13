/**
 * イサゴ（第2幕 西）の 依頼（docs/v2/STORY.md §7 の Q38〜Q41）と つぎの 目あて。
 * Q40（まよいばり）は 物語の 依頼（story）: 受ける・ほうこくは ヤスリの 台本で する。
 * 4 段: 1 ヤスリに はなしを きく → 2 うもれた かんそくじょ（ニジミ）→ 3 きたさしいしを もちかえる → 4 おおばりを あわせる。
 * どの 段も 時間帯・天気を えらばない（よるの すなてつ あつめは 寄り道の Q38）。
 */
import type { GoalDef, QuestDef } from '../../../game/quests';
import { BADGE_HARI, IS, Q } from './flags';

const YASURI = 'ヤスリ';

export const ISAGO_QUESTS: QuestDef[] = [
  {
    id: Q.q40, title: 'まよいばり', kind: 'chain', story: true,
    giver: { map: 'fuigo', npc: 'yasuri', name: YASURI },
    summary: 'くるって まわる フイゴの おおばり。 うもれた かんそくじょの ほりかえしを とめ、 ほんとうの きたを さす いしで はりを あわせる。',
    unlock: { flag: IS.asked },
    steps: [
      { text: 'フイゴの おおばりの まえで ヤスリに はなしを きく', done: { flag: IS.asked }, where: 'fuigo' },
      { text: 'うもれた かんそくじょで ほりかえしを とめる', done: { flag: IS.nijimiBeaten }, where: 'isago_obs_b1' },
      { text: 'かんそくじょの おくの きたさしいしを もちかえる', done: { flag: IS.lodestone }, where: 'isago_obs_b1' },
      { text: 'しるべいしの ことばで おおばりの わを あわせる', done: { flag: IS.compassFixed }, where: 'fuigo' },
    ],
    reward: { items: [['drop_l', 2]] },
  },
  {
    id: Q.q38, title: 'さてつ あつめ', kind: 'fetch',
    giver: { map: 'fuigo', npc: 'kaji_deshi', name: 'かじやの でし' },
    summary: 'よるの すなの うみで ひかる すなてつの すじから、 さてつを 5つ あつめて かじやの でしに わたす。',
    unlock: { flag: IS.fuigoArrive },
    takes: [['satetsu', 5]],
    steps: [{ text: 'よるの すなてつの すじで さてつを 5つ ひろう', done: { item: ['satetsu', 5] }, where: 'isago' }],
    reward: { money: 2000, items: [['charm_steel', 1]] },
    lines: {
      offer: [
        'あたらしい はりを うつのに\nさてつが たりなくて……。',
        'よるに なると すなの うみに\nあおく ひかる すじが でるの。',
        'そこに おちてる さてつを\n5つ ひろって きて くれない？',
      ],
      accept: 'ありがとう！ よるの あいだ だけ\nひかるから きを つけてね。',
      decline: 'そっか……。 よるは あぶない\nものね。',
      remind: 'ひかる すじの そばに くろい\nすなが あつまって いる はずよ。',
      thanks: [
        'わあ、 いい さてつ！\nこれで ほそい はりが うてる！',
        'おれいに これ。 はがねの\nおまもり。 わたしが うったの！',
      ],
    },
  },
  {
    id: Q.q39, title: 'ひるの まぼろし', kind: 'time',
    giver: { map: 'fuigo', npc: 'idomori', name: 'いどもり' },
    summary: 'ひるの すなの うみの みなみひがしに いくつも みえる いずみ。 しんきろうの なかから ほんものの いずみを さがす。',
    unlock: { flag: IS.fuigoArrive },
    steps: [{ text: 'ひるに ほんものの いずみを みつける', done: { flag: IS.springFound }, where: 'isago' }],
    reward: { items: [['good_capsule', 3], ['pp_drop', 1]] },
    lines: {
      offer: [
        'すなの うみの みなみひがしに\nむかし いずみが あった。',
        'ひるに いくと いずみが いくつも\nみえる。 ほとんどは しんきろう だ。',
        'ほんものを みつけて おくれ。\nよるは すなに すわれて しまうでな。',
      ],
      accept: 'ひるの うちに いくんだよ。\nさわって たしかめて ごらん。',
      decline: 'そうかい。 きが むいたら\nたのむよ。',
      remind: 'ほんものの いずみは ヤシに\nかこまれて いた はずじゃ。',
      thanks: [
        'みつけたか！ まだ みずが\nわいて いたんだね……。',
        'あの いずみには めずらしい\nいきものが みずを のみに くるよ。',
      ],
    },
  },
  {
    id: Q.q41, title: 'すなあらしの あと', kind: 'explore',
    giver: { map: 'fuigo', npc: 'sunawatari', name: 'すなわたり' },
    summary: 'すなあらしの あとは すなが うごいて うもれた ものが でて くる。 あらしの あとに でる うもれた とびらの おくを しらべる。',
    unlock: { flag: IS.fuigoArrive },
    steps: [{ text: 'すなあらしの あとに でる うもれた とびらの おくを しらべる', done: { flag: IS.buriedVisited }, where: 'isago' }],
    reward: { items: [['revive', 2], ['high_capsule', 2]] },
    lines: {
      offer: [
        'すなあらしの ひは そとに でるな。\n…… と いいたい ところ だが。',
        'あらしが すぎると すなが うごいて\nうもれた とびらが かおを だす。',
        'みなみひがしの すなの おかだ。\nなかを しらべて きて くれないか。',
      ],
      accept: 'あらしの なかを いちど あるいて、\nやんだ あとに いって みな。',
      decline: 'すなは にげない。\nいつでも いいさ。',
      remind: 'あらしの ひに すなの うみを あるいて、\nやんでから みなみひがしの おかへ。',
      thanks: [
        'なかに ふるい くらが あったか！\nそくずたいの にもつ だな。',
        'いい ものを みせて もらった。\nこれは おれいだ。',
      ],
    },
  },
];

/**
 * つぎの 目あて（イサゴの ぶん。上から 順）。第2幕の 3 区域は 好きな 順に まわるので 組 'mh_act2'。
 * 区域の 中では 1 つ だけ 出るように、それぞれ「ひとつ 前が おわった とき」（when）に する。
 */
const CHAIN: Omit<GoalDef, 'group' | 'when'>[] = [
  { until: { any: [{ visited: 'isago' }, { flag: IS.arrive }] }, text: 'ヨツツジの にしもんから かれのみちを ぬけて すなの うみへ', target: 'sokusen8' },
  { until: { visited: 'fuigo' }, text: 'すなの うみの にしの オアシス、 フイゴの まちへ（ながれずなは かげと すじを たどる）', target: 'isago' },
  { until: { flag: IS.asked }, text: 'フイゴの おおばりの まえで はなしを きこう', target: 'fuigo' },
  { until: { flag: IS.nijimiBeaten }, text: 'すなの うみの きたにしの うもれた かんそくじょへ', target: 'isago_obs_1f' },
  { until: { flag: IS.lodestone }, text: 'かんそくじょの おくで きたさしいしを さがそう', target: 'isago_obs_b1' },
  { until: { flag: IS.survey }, text: 'イサゴの しるべいし 3つに さわろう（ことばを おぼえて おく）', target: 'isago' },
  { until: { flag: IS.compassFixed }, text: 'フイゴの おおばりの わを しるべいしの ことばに あわせよう', target: 'fuigo' },
  { until: { badge: BADGE_HARI }, text: 'フイゴの はりの とけいだいで ヤスリの しれん', target: 'trial_fuigo_1f' },
  { until: { flag: IS.delivered }, text: 'とけいだいを でて まえの かいだんへ', target: 'fuigo' },
];
export const ISAGO_GOALS: GoalDef[] = CHAIN.map((g, i) => ({
  ...g, group: 'mh_act2', when: i === 0 ? { flag: 'mh_hub2_arrived' } : CHAIN[i - 1].until,
}));
