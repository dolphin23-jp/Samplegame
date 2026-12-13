/**
 * ノロシの 依頼（docs/v2/STORY.md §7 の Q50・Q53）と つぎの 目あて。
 * Q51（ときの しま。よるの ていきせんで ミシラズの よるの しまへ）と Q52（ツヅリの てがみ。C5 の あと）は
 * ミシラズの うみ・C5 が とどいてから（TODO。town.ts の ていきせんの ふなのり・rooms.ts の C5 フック）。
 */
import type { GoalDef, QuestDef } from '../../../game/quests';
import { MH_FLAGS as F } from '../story';
import { NO, QN } from './flags';

export const NOROSHI_QUESTS: QuestDef[] = [
  {
    id: QN.q50, title: 'のろしの ばん', kind: 'time',
    giver: { map: 'noroshi_beacon', npc: 'noroshimori', name: 'のろしもり' },
    summary: 'ゆうがたから よるに かけて、 のろしだいに しのびこむ ヨハクだんの ぬりてを おいはらい、 のろしの ひを まもる。',
    unlock: { flag: F.hub3Arrived },
    steps: [{
      text: 'ゆうがたか よるに のろしだいの ぬりてを ふたり おいはらう',
      done: { all: [{ flag: 'trainer_mh_grunt_no_a' }, { flag: 'trainer_mh_grunt_no_b' }] },
      where: 'noroshi_beacon',
    }],
    reward: { items: [['ember_orb', 1], ['high_capsule', 3]] },
    lines: {
      offer: ['ちかごろ ひが はいると、 しろい\nふくの れんちゅうが のぼって くる。', 'ひに みずを かけて けそうと する\nのじゃ。 わしひとりでは おいつかん。', 'ゆうがたか よるに、 うえで\nみはって くれんか。'],
      accept: 'たのんだぞ。 ひが はいるのは\nゆうがた から じゃ。',
      decline: 'そうか…… わしが がんばるかの。',
      remind: 'ゆうがたか よるに うえへ\nのぼって みて くれ。',
      thanks: ['ひが まもられた！\nこれで ふねも まよわん。', 'これは のろしの たねび を\nこめた たま じゃ。 もって いけ。'],
    },
  },
  {
    id: QN.q53, title: 'ずかん 120', kind: 'show',
    giver: { map: 'noroshi_outpost', npc: 'nagame_no', name: 'ナガメ' },
    summary: 'ずかんに 120しゅの モンスターを つかまえて とうろく し、 ナガメに みせる。',
    unlock: { flag: NO.outpostTalk },
    steps: [{ text: 'ずかんに 120しゅ とうろく する', done: { dex: 120 }, where: 'noroshi_outpost' }],
    reward: { items: [['hikari_omamori', 1]] },
    lines: {
      offer: ['ねえ {player}、 ずかん どのくらい\nうまった？', '120しゅ そろったら、 とっておきの\nおまもりを あげる！'],
      accept: 'やった！ きりの なかの こも\nわすれずにね！',
      decline: 'そっか。 きが むいたら\nいつでも みせてね。',
      remind: 'ずかん 120しゅ、 たのしみに\nまってるね！',
      thanks: ['120しゅ！ すごい すごい！\nほんとに よく あるいたね。', 'これ、 ひかりの おまもり。\nめずらしい いろの こに あえるよ。'],
    },
  },
];

/** つぎの 目あて（第2幕の おわり → ノロシ。上から 順） */
export const NOROSHI_GOALS: GoalDef[] = [
  { when: { flag: F.act2Report }, until: { any: [{ visited: 'noroshi' }, { flag: F.hub3Arrived }] }, text: 'ヨツツジの きたの もんから きりの とうげを こえて ノロシへ', target: 'sokusen12' },
  { when: { flag: F.hub3Arrived }, until: { flag: NO.outpostTalk }, text: 'のろしだいの ひがし、 いんの ぜんせんじょへ', target: 'noroshi_outpost' },
  // 第3幕の 2 区域（ミシラズの うみ・あまのふち）は 好きな 順。区域の 目あては それぞれの 区域が 足す
  { group: 'mh_act3', when: { flag: NO.outpostTalk }, until: { badges: 8 }, text: 'にしの ミシラズの うみ か ひがしの あまのふち へ', target: 'noroshi' },
];
