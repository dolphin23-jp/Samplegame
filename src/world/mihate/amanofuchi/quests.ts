/**
 * あまのふち（第3幕 東）の 依頼（docs/v2/STORY.md §6 の Q56・Q57）と つぎの 目あて。
 * Q57（そらの はしり）は 物語の 依頼（story）: 受けるのは イタダキむらに 着いた ときの トウゲの 台本。
 * Q56（かっくう きょうそう）は 雲の 上の 島の 3 つの はたと、はたの そばの のりて 3 人。ごほうびは 帆の しまの 色がえ。
 */
import type { GoalDef, QuestDef } from '../../../game/quests';
import { AM, BADGE_ITADAKI, Q } from './flags';

export const AMANOFUCHI_QUESTS: QuestDef[] = [
  {
    id: Q.q57, title: 'そらの はしり', kind: 'chain', story: true,
    giver: { map: 'itadaki', npc: 'touge_gate', name: 'トウゲ' },
    summary: 'トウゲの れんしゅうの コースを とび、 ながされた でしの ソヨを たすけ、 きりぶえの やぐらを とめて いただきへ。',
    unlock: { flag: AM.asked },
    steps: [
      { text: 'イタダキむらで トウゲの はなしを きく', done: { flag: AM.asked }, where: 'itadaki' },
      { text: 'れんしゅうの コースで まとの はたまで とぶ', done: { flag: AM.course }, where: 'amanofuchi' },
      { text: 'ながされた うきいわの ソヨを たすける', done: { flag: AM.childSaved }, where: 'amanofuchi' },
      { text: 'きりぶえの やぐらの うえで カスレを とめる', done: { flag: AM.kasureBeaten }, where: 'kiribue_tower_3f' },
      { text: 'やぐらの したの しるべいしを もとに もどす', done: { flag: AM.st1 }, where: 'amanofuchi' },
      { text: 'てんの いただきから きりの むこうを みる', done: { flag: AM.peakView }, where: 'amanofuchi_peak' },
      { text: 'のこりの しるべいしに さわる', done: { flag: AM.survey }, where: 'amanofuchi' },
      { text: 'トウゲに ちずを みせる', done: { flag: AM.trialOpen }, where: 'itadaki' },
    ],
    reward: { items: [['drop_l', 3]] },
  },
  {
    id: Q.q56, title: 'かっくう きょうそう', kind: 'battle',
    giver: { map: 'itadaki', npc: 'kazauke_ko', name: 'かざうけの こ' },
    summary: 'くもの うえの 3つの しまの あおい はたに しるしを つけ、 はたの そばの のりて 3にんに かつ。',
    unlock: { flag: AM.met },
    steps: [
      { text: 'ながされた うきいわの はた', done: { flag: AM.flag1 }, where: 'amanofuchi' },
      { text: 'れんしゅうの まとの はた', done: { flag: AM.flag2 }, where: 'amanofuchi' },
      { text: 'くもの いけの こじまの はた', done: { flag: AM.flag3 }, where: 'amanofuchi' },
      {
        text: 'はたの そばの のりて 3にんに かつ',
        done: { all: [{ flag: 'trainer_mh_am_race_1' }, { flag: 'trainer_mh_am_race_2' }, { flag: 'trainer_mh_am_race_3' }] },
        where: 'amanofuchi',
      },
    ],
    reward: { flag: AM.sailBlue, items: [['charm_flying', 1]], money: 5000 },
    lines: {
      offer: [
        'かっくう きょうそう、 しってる？\nくもの うえの しまの はたを まわるの！',
        'はたは 3つ。 そばに いる のりてにも\nかたなきゃ だめ。 やって みる？',
      ],
      accept: 'やったあ！ こじまの はたは\nうきいわが ながれる じかんに ね！',
      decline: 'そっかあ。 また こんど ね！',
      remind: 'うきいわの しま、 まとの しま、\nくもの いけの こじま だよ！',
      thanks: [
        'ぜんぶ まわったの！？\nむらで いちばん はやい かも！',
        'ほの したてやさんに たのんで、\nあなたの ほを あおく そめて もらったよ！',
      ],
    },
  },
];

/**
 * つぎの 目あて（あまのふちの ぶん。上から 順）。第3幕の 区域は 好きな 順に まわるので 組 'mh_act3'。
 * 区域の 中では 1 つ だけ 出るように、それぞれ「ひとつ 前が おわった とき」（when）に する。
 */
const CHAIN: Omit<GoalDef, 'group' | 'when'>[] = [
  { until: { any: [{ flag: AM.met }, { visited: 'itadaki' }] }, text: 'ノロシの ひがしから あまのふちを こえて イタダキむらへ', target: 'amanofuchi' },
  { until: { flag: AM.course }, text: 'ふもとの だいから みなみの れんしゅうの まとへ とぼう', target: 'amanofuchi' },
  { until: { flag: AM.childSaved }, text: 'ふもとの にしの だいから とんで ながされた ソヨを たすけよう', target: 'amanofuchi' },
  { until: { flag: AM.kasureBeaten }, text: 'たかだいの みなみの きりぶえの やぐらへ', target: 'amanofuchi' },
  { until: { flag: AM.st1 }, text: 'やぐらの したの しるべいしを もとに もどそう', target: 'amanofuchi' },
  { until: { flag: AM.peakView }, text: 'ふもとの つたを のぼって てんの いただきへ', target: 'amanofuchi_peak' },
  { until: { flag: AM.survey }, text: 'あまのふちの しるべいし（かぜみの おか・いただき）に さわろう', target: 'amanofuchi' },
  { until: { flag: AM.trialOpen }, text: 'イタダキむらの どうじょうの まえで トウゲに ちずを みせよう', target: 'itadaki' },
  { until: { badge: BADGE_ITADAKI }, text: 'イタダキむらの きたで トウゲの しれん', target: 'trial_itadaki' },
  { until: { flag: AM.delivered }, text: 'どうじょうを でて むらの みちへ', target: 'itadaki' },
];
export const AMANOFUCHI_GOALS: GoalDef[] = CHAIN.map((g, i) => ({ ...g, group: 'mh_act3', when: i === 0 ? { flag: AM.hub3Arrived } : CHAIN[i - 1].until }));
