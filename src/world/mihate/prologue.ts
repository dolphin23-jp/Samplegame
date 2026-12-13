/**
 * 序章の 区域: ニイハリむら（家・村・室内）と しおかぜみち（docs/v2/STORY.md §11.1〜§11.11）。
 * マップは niihari.ts・sokusen1.ts、ここでは 依頼・つぎの めあて・めじるしを まとめて MihateArea に する。
 */
import type { GoalDef, QuestDef } from '../../game/quests';
import type { MihateArea } from './index';
import { NIIHARI_MAPS } from './niihari';
import { PROLOGUE_TRAINERS, SOKUSEN1 } from './sokusen1';
import { MH_FLAGS as F } from './story';

export const PROLOGUE_QUESTS: QuestDef[] = [
  {
    id: 'mh_q01', title: 'しおだまりの ひかり', kind: 'time',
    giver: { map: 'niihari', npc: 'tobi', name: 'トビ' },
    summary: 'ひきしおの よるに ひかる しおだまりが あるらしい。 ニイハリの ひがたで みて こよう。',
    unlock: { flag: F.initiated },
    steps: [{ text: 'ひきしおの よるに ひがたの しおだまりを しらべる', done: { flag: F.sawTidelight }, where: 'niihari' }],
    reward: { items: [['dusk_capsule', 3]] },
    lines: {
      offer: ['ねえ、 みならいの {player}！\nよるの しおだまりって みた？', 'ひきしおの よるに ひかる こが\nいるんだ。 みて きて よ！'],
      accept: 'やったあ！ よるで、 しおが ひいてる\nときだよ！ ひがたの しおだまり！',
      decline: 'えー、 ざんねん。\nきが むいたら おしえてね。',
      remind: 'よるで、 しおが ひいてる とき\nだよ！ ひがたの しおだまり！',
      thanks: ['うわあ…… ほんとに ひかってたんだ！\nすごい すごい！', 'これ あげる！ よるに\nつかまえやすい カプセル だって。'],
    },
  },
];

/** つぎの めあて（§11.29 の 上から。モトイに つく まで） */
export const PROLOGUE_GOALS: GoalDef[] = [
  { until: { flag: F.letterRead }, text: 'つくえの うえの てがみを よもう', target: 'niihari_home_2f' },
  { until: { flag: F.gotStarter }, text: 'はまの しゅうかいじょへ いこう', target: 'niihari_hall' },
  { until: { flag: F.kei1 }, text: 'しゅうかいじょの まえで ケイが まっている', target: 'niihari' },
  { until: { flag: F.stakeMissing }, text: 'ひがたの しるべぐいに さわろう', target: 'niihari' },
  { until: { flag: F.prologueSurvey }, text: 'しゅうかいじょの ナガメはかせに ほうこく しよう', target: 'niihari_hall' },
  { until: { flag: F.gotCompass }, text: 'いえの おばあちゃんに あいさつ しよう', target: 'niihari_home_1f' },
  { until: { flag: F.arrivedMotoi }, text: 'きたの しおかぜみちを とおって モトイへ', target: 'motoi' },
];

export const PROLOGUE_AREA: MihateArea = {
  id: 'prologue',
  maps: [...NIIHARI_MAPS, SOKUSEN1],
  trainers: PROLOGUE_TRAINERS,
  quests: PROLOGUE_QUESTS,
  goals: PROLOGUE_GOALS,
  landmarks: ['niihari_stakes', 'niihari_ishibumi', 'niihari_lamp', 'sokusen1_hill', 'sokusen1_whitesign', 'sokusen1_cove'],
};
