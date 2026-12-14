/**
 * ベニガラ（第1幕 南）の 依頼（docs/v2/STORY.md §6 の Q25〜Q27）と つぎの 目あて。
 * Q25（べにの みちしるべ）は 物語の 依頼（story）: 受ける・ほうこくは べにじいの 台本で する。
 */
import type { GoalDef, QuestDef } from '../../../game/quests';
import { BADGE_BENI, BF, Q } from './flags';

const BENIJII = 'べにじい';

export const BENIGARA_QUESTS: QuestDef[] = [
  {
    id: Q.q25, title: 'べにの みちしるべ', kind: 'chain', story: true,
    giver: { map: 'benigara', npc: 'benijii', name: BENIJII },
    summary: 'たおされた あかい つみいしを たてなおし、 こうどうの ほりてを たすけ、 ぬかれた しるべいしを もとに もどす。',
    unlock: { flag: BF.asked },
    steps: [
      { text: 'ベニガラまちで はなしを きく', done: { flag: BF.asked }, where: 'benigara' },
      { text: 'あかい つみいしを 5つ たてなおす', done: { flag: BF.cairnsDone }, where: 'benigara_dani' },
      { text: 'べにの こうどうの ほりてを たすける', done: { flag: BF.haniBack }, where: 'benigara_mine_b1' },
      { text: 'しるべいしを うえの ふちに もどす', done: { flag: BF.st1 }, where: 'benigara_dani' },
      { text: 'べにじいに ほうこく する', done: { flag: BF.trialOpen }, where: 'benigara' },
    ],
    reward: { items: [['drop_m', 3]] },
  },
  {
    id: Q.q26, title: 'あかい いしの かけら', kind: 'fetch',
    giver: { map: 'benigara_enogu', npc: 'enoguya', name: 'えのぐや' },
    summary: 'たにの だんの いきどまりに おちている あかい いしの かけらを 5つ あつめて えのぐやに わたす。',
    unlock: { flag: BF.initiated },
    takes: [['beni_kakera', 5]],
    steps: [{ text: 'あかい いしの かけらを 5つ あつめる', done: { item: ['beni_kakera', 5] }, where: 'benigara_dani' }],
    reward: { money: 1500, items: [['hani_enogu', 1]] },
    lines: {
      offer: [
        'たにの だんの いきどまりには\nいい いろの あかい いしが おちてるの。',
        'でも わたし がけは にがてで……。\n5つ ひろって きて くれない？',
      ],
      accept: 'ありがとう！ いきどまりを\nよく さがして みてね。',
      decline: 'そう……。 きが むいたら\nまた きてね。',
      remind: 'だんの いきどまりや こうどうの\nすみっこに ある はずよ。',
      thanks: [
        'わあ、 いい あか！\nこれで いい えのぐが ねれるわ。',
        'おれいよ。 それと これ、\nハニちゃんに ねって もらった えのぐ。',
      ],
    },
  },
  {
    id: Q.q27, title: 'がけの うえの す', kind: 'explore',
    giver: { map: 'benigara', npc: 'climbkid', name: 'がけのぼりの こ' },
    summary: 'たにの まんなかの だんの がけの うえに ある とりの すを みて くる（たまごは とらない）。',
    unlock: { item: ['yojinobori', 1] },
    steps: [{ text: 'がけの うえの すを みる', done: { flag: BF.nest }, where: 'benigara_dani' }],
    reward: { items: [['good_capsule', 3]] },
    lines: {
      offer: [
        'ねえ、 たにの まんなかの だんの\nがけの うえに とりの すが あるんだ。',
        'つたを のぼらないと いけない。\nたまごが いくつ あるか みて きて！',
      ],
      accept: 'とっちゃ だめ だよ！\nみる だけ ね！',
      remind: 'つたは まちへ いく みちの\nちかくの がけ だよ。',
      thanks: [
        '3つも！？ もう すぐ\nかえるかなあ……！',
        'ありがとう！ これ、 たからものの\nカプセル。 あげる！',
      ],
    },
  },
];

/**
 * つぎの 目あて（ベニガラの ぶん。上から 順）。第1幕の 3 区域は 好きな 順に まわるので 組 'mh_act1'。
 * 区域の 中では 1 つ だけ 出るように、それぞれ「ひとつ 前が おわった とき」（when）に する。
 */
const CHAIN: Omit<GoalDef, 'group' | 'when'>[] = [
  { until: { any: [{ flag: BF.asked }, { visited: 'benigara' }, { flag: BF.haniSeen }] }, text: 'みなみの ベニガラだにへ（しおかぜみちの ひがしの もん・すすきみちの みなみ）', target: 'benigara_dani' },
  { until: { flag: BF.asked }, text: 'たにの まんなかの ベニガラまちで はなしを きこう', target: 'benigara' },
  { until: { all: [{ flag: BF.cairnsDone }, { flag: BF.haniBack }, { flag: BF.st1 }] }, text: 'つみいし 5つ・こうどうの ほりて・ぬかれた しるべいし', target: 'benigara_dani' },
  { until: { flag: BF.trialOpen }, text: 'ベニガラまちの べにじいに ほうこく しよう', target: 'benigara' },
  { until: { flag: BF.survey }, text: 'ベニガラの しるべいし 3つに さわろう', target: 'benigara_dani' },
  { until: { badge: BADGE_BENI }, text: 'ベニガラまちの うえの だんで ハニの しれん', target: 'trial_benigara' },
  { until: { flag: BF.delivered }, text: 'しれんを でて うえの だんの かいだんへ', target: 'benigara' },
];
export const BENIGARA_GOALS: GoalDef[] = [
  ...CHAIN.map((g, i) => ({ ...g, group: 'mh_act1', when: i === 0 ? { flag: BF.initiated } : CHAIN[i - 1].until })),
  // 第1幕の 3 区域が おわった あと（院長の よびだし）
  { when: { flag: BF.act1Called }, until: { flag: 'mh_act1_report' }, text: 'モトイの そくずいんへ もどろう', target: 'motoi_institute_2f' },
];
