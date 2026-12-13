/**
 * ネユキ（第2幕 東）の 依頼（docs/v2/STORY.md §6 の Q42〜Q45）と つぎの 目あて。
 * Q42（きえた オーロラ）は 物語の 依頼（story）: 受ける・ほうこくは ザラメの おじいさんの 台本で する。
 */
import type { GoalDef, QuestDef } from '../../../game/quests';
import { BADGE_KOORI, NF, Q } from './flags';

export const NEYUKI_QUESTS: QuestDef[] = [
  {
    id: Q.q42, title: 'きえた オーロラ', kind: 'chain', story: true,
    giver: { map: 'shirakaba_zarame', npc: 'zarame_jii', name: 'ザラメの おじいさん' },
    summary: 'ザラメと こおりの あつさを しらべ、 みずうみの いへんを たしかめ、 3つの しるべいしを たてなおす。',
    unlock: { flag: NF.asked },
    steps: [
      { text: 'ザラメの おじいさんの はなしを きく', done: { flag: NF.asked }, where: 'shirakaba' },
      { text: 'こおった おがわで ザラメを てつだう', done: { flag: NF.iceChecked }, where: 'neyuki' },
      { text: 'こおりの みずうみの いへんを たしかめる', done: { flag: NF.kasureBeaten }, where: 'neyuki_lake' },
      { text: 'みずうみの しるべいしを もとに もどす', done: { flag: NF.st1 }, where: 'neyuki_lake' },
      { text: 'みずうみの きたの こやで ザラメと はなす', done: { flag: NF.auroraTalk }, where: 'neyuki_cabin' },
      { text: 'のこりの しるべいし 2つに さわる', done: { flag: NF.survey }, where: 'neyuki' },
      { text: 'ザラメに ちずを みせる', done: { flag: NF.trialOpen }, where: 'shirakaba' },
    ],
    reward: { items: [['drop_l', 3]] },
  },
  {
    id: Q.q43, title: 'ゆきのしたの きのみ', kind: 'fetch',
    giver: { map: 'shirakaba', npc: 'kikori', name: 'きこり' },
    summary: 'ネユキの もりの ふかい ゆきの なかに うまった ゆきのしたのきのみを 4つ あつめて きこりに わたす。',
    unlock: { flag: NF.zarameMet },
    takes: [['yuki_kinomi', 4]],
    steps: [{ text: 'ゆきのしたのきのみを 4つ あつめる', done: { item: ['yuki_kinomi', 4] }, where: 'neyuki' }],
    reward: { money: 3000, items: [['full_berry', 1]] },
    lines: {
      offer: [
        'ふかい ゆきの したには\nあまい きのみが ねむって いるんだ。',
        'でも あしが しずんで とても\nとりに いけない。 4つ たのめるか？',
      ],
      accept: 'たすかる！ ふかい ゆきは\nのりくらが ないと むりだぞ。',
      decline: 'そうか。 きが むいたら\nたのむよ。',
      remind: 'もりの あちこちの ふかい ゆき、\nそのまんなかに うまってる はずだ。',
      thanks: [
        'おお、 あまい においだ！\nこれで ふゆの ジャムが つくれる。',
        'おれいだ。 もちものに すると\nいい きのみも つけて おくよ。',
      ],
    },
  },
  {
    id: Q.q44, title: 'ひかる ゆきだまり', kind: 'time',
    giver: { map: 'shirakaba', npc: 'muranoko', name: 'むらの こ' },
    summary: 'オーロラの よるに こおりの みずうみの しまへ わたり、 ひかる ゆきだまりを みて くる。',
    unlock: { flag: NF.kasureBeaten },
    steps: [{ text: 'オーロラの よるに みずうみの しまに たつ', done: { flag: NF.auroraIsland }, where: 'neyuki_lake' }],
    reward: { items: [['long_clay', 1]] },
    lines: {
      offer: [
        'オーロラの よるには みずうみに\nひかる ゆきだまりが でるんだって！',
        'それを たどると まんなかの しまに\nいけるの。 みて きて くれる？',
      ],
      accept: 'やった！ オーロラは よる だけ だよ。\nそらの いろが かわる よる！',
      remind: 'オーロラの よる だよ。\nひかる ところで とまれるんだって。',
      thanks: [
        'ほんとに ひかってたの！？\nいいなあ、 いいなあ……！',
        'これ、 たからもの だけど あげる。\nひかりの かべが ながもち するんだよ。',
      ],
    },
  },
  {
    id: Q.q45, title: 'もりの おくの こや', kind: 'explore',
    giver: { map: 'shirakaba', npc: 'moribito', name: 'もりびと' },
    summary: 'ネユキの もりの 北西、 つたの がけの うえに ある むかしの りょうしの こやを みて くる。',
    unlock: { item: ['yojinobori', 1] },
    steps: [{ text: 'りょうしの こやを みつける', done: { flag: NF.hutSeen }, where: 'neyuki' }],
    reward: { items: [['good_capsule', 5]] },
    lines: {
      offer: [
        'もりの 北西の がけの うえに\nむかしの りょうしの こやが ある はずなんだ。',
        'つたを のぼれる なら\nようすを みて きて くれんか。',
      ],
      accept: 'たのんだ。 がけの つたは\nしたから のぼるんだぞ。',
      remind: 'もりの 北西、 しろい みきの\nむこうの がけ だ。',
      thanks: [
        'まだ たって おったか……！\nわしの おやじの こや なんだ。',
        'これは れいだ。 もって いけ。',
      ],
    },
  },
];

/**
 * つぎの 目あて（ネユキの ぶん。上から 順）。第2幕の 区域は 好きな 順に まわるので 組 'mh_act2'。
 * 区域の 中では 1 つ だけ 出るように、それぞれ「ひとつ 前が おわった とき」（when）に する。
 */
const CHAIN: Omit<GoalDef, 'group' | 'when'>[] = [
  { until: { any: [{ flag: NF.zarameMet }, { visited: 'shirakaba' }, { flag: NF.asked }] }, text: 'ヨツツジの ひがしの もんから しらかばみちを ぬけて ネユキの もりへ', target: 'sokusen10' },
  { until: { flag: NF.asked }, text: 'シラカバむらの しるべもりの いえで はなしを きこう', target: 'shirakaba' },
  { until: { flag: NF.iceChecked }, text: 'もりの ひがしの こおった おがわで ザラメを てつだおう', target: 'neyuki' },
  { until: { flag: NF.kasureBeaten }, text: 'こおりの みずうみの ようすを みに いこう', target: 'neyuki_lake' },
  { until: { flag: NF.st1 }, text: 'みずうみの しるべいしを もとに もどそう', target: 'neyuki_lake' },
  { until: { flag: NF.auroraTalk }, text: 'みずうみの きたの こやで ザラメと はなそう', target: 'neyuki_cabin' },
  { until: { flag: NF.survey }, text: 'ネユキの しるべいし（もりの まんなか・きたの みち）に さわろう', target: 'neyuki' },
  { until: { flag: NF.trialOpen }, text: 'シラカバむらの しれんの まえで ザラメに ちずを みせよう', target: 'shirakaba' },
  { until: { badge: BADGE_KOORI }, text: 'シラカバむらの きたで ザラメの しれん', target: 'trial_shirakaba' },
  { until: { flag: NF.delivered }, text: 'しれんを でて むらの みちへ', target: 'shirakaba' },
];
export const NEYUKI_GOALS: GoalDef[] = CHAIN.map((g, i) => ({ ...g, group: 'mh_act2', when: i === 0 ? { flag: NF.hub2Arrived } : CHAIN[i - 1].until }));
