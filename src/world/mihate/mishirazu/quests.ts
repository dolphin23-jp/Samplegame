/**
 * ミシラズの うみ・ミツケじまの 依頼（docs/v2/STORY.md §7 の Q54・Q55）と つぎの 目あて。
 * 目あては 第3幕の 組（mh_act3。ミシラズ と あまのふち を 好きな 順に）。区域の 中は when で 1 つ ずつ。
 */
import type { GoalDef, QuestDef } from '../../../game/quests';
import { MAP } from './common';
import { MI, Q } from './flags';

const G = 'mh_act3';

export const MISHIRAZU_QUESTS: QuestDef[] = [
  {
    id: Q.q54, title: 'みつけた いきもの', kind: 'show',
    giver: { map: MAP.village, npc: 'mt_shima_ko', name: 'しまの こ' },
    summary: 'ときの しまには じかんごとに ちがう こが いる。 1ぴきずつ つかまえて しまの こに みせる（4しゅ）。',
    unlock: { flag: MI.found },
    steps: [
      { text: 'あさの しまの モヤムシを みせる（あさに おおい）', done: { show: { species: 'moyamushi' } }, where: MAP.asa },
      { text: 'かがみじまの コケシンを みせる', done: { show: { species: 'kokeshin' } }, where: MAP.kagami },
      { text: 'ゆうがたの テカゲを みせる（ゆうべの もんの いりえ・よるの しま）', done: { show: { species: 'tekage' } }, where: MAP.yoru },
      { text: 'よるの キリガを みせる', done: { show: { species: 'kiriga' } }, where: MAP.yoru },
    ],
    reward: { items: [['timer_capsule', 5], ['dusk_capsule', 3]] },
    lines: {
      offer: ['ときの しまには あさの こ、 ひるの こ、\nゆうがたの こ、 よるの こが いるんだって。', 'ぼく、 しまから でられないから\nみた ことが ないの。', 'つかまえて みせて くれる？'],
      accept: 'やった！ ないしょで みせてね。',
      decline: 'そっか……。\nきりが はれたら じぶんで いくよ。',
      remind: 'しまは じかんで あらわれるんだって。\nあさ、 ひる、 ゆうがた、 よる！',
      thanks: ['ほんとに いた……！ ときの しまの こ！', 'おれいに これ！ じかんが たつほど\nつかまえやすい カプセル だよ。'],
    },
  },
  {
    id: Q.q55, title: 'みつけて／みつけないで', kind: 'chain', story: true,
    giver: { map: MAP.village, npc: 'otogi_village', name: 'オトギ' },
    summary: 'ちずに ない ミツケじま。 きえた しまの うたの せいで こどもが きりの なかで まいごに なる。 オトギと うたを とりもどし、 しまの かきかたを きめる。',
    unlock: { flag: MI.found },
    steps: [
      { text: 'きりの なかで ミツケじまを みつける', done: { flag: MI.found }, where: MAP.sea },
      { text: 'あさの しまと よるの しまで うたの いしを きく', done: { all: [{ flag: MI.songAsa }, { flag: MI.songYoru }] }, where: MAP.sea },
      { text: 'かがみじまの まぼろしの めいろで ニジミから うたを とりもどす', done: { flag: MI.nijimiBeaten }, where: MAP.kagami },
      { text: 'よりあいじょで ミツケじまの かきかたを きめる', done: { flag: MI.meeting }, where: MAP.village },
    ],
    reward: { items: [['pp_all', 2], ['revive_max', 1]] },
  },
];

const inArea = (flag: string) => ({ all: [{ flag: 'mh_hub3_arrived' }, { flag }] });

/** つぎの 目あて（第3幕の 組。ミシラズの 中は 上から 順に 1 つ ずつ） */
export const MISHIRAZU_GOALS: GoalDef[] = [
  { group: G, when: { flag: 'mh_hub3_arrived' }, until: { flag: MI.found }, text: 'ミシラズの うみの きりの なかの しまを さがす（きたの ブイの みち）', target: MAP.sea },
  { group: G, when: inArea(MI.asked), until: { all: [{ flag: MI.songAsa }, { flag: MI.songYoru }] }, text: 'ときの しまの うたの いしを きく（あさの しま・よるの しま）', target: MAP.sea },
  { group: G, when: inArea(MI.asked), until: { flag: MI.nijimiBeaten }, text: 'かがみじまで きえた うたを さがす（ひる・ゆうがた・あめの ひ）', target: MAP.kagami },
  { group: G, when: inArea(MI.songsDone), until: { flag: MI.meeting }, text: 'ミツケじまの よりあいじょで オトギと はなす', target: MAP.village },
  { group: G, when: inArea(MI.meeting), until: { flag: MI.survey }, text: 'ミシラズの しるべいし 3つに さわる（ブイの こじま・ミツケじまの ひろば・みなみの くろいわ）', target: MAP.sea },
  { group: G, when: inArea(MI.survey), until: { flag: MI.trialDone }, text: 'おとぎの にわで オトギに いどむ', target: MAP.trial },
];
