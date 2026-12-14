/**
 * ノロシの 依頼（docs/v2/STORY.md §7 の Q50・Q51・Q53）と つぎの 目あて。
 * Q51（ときの しま）は みなとの ていきせんの ふなのり（ferrySailor）。よるに のせて もらうと ミシラズの よるの しまへ
 * （物語の 依頼。ふなのりの 会話で うけて、しまに ついたら おわり、つぎに 話すと ほうこく）。
 * Q52（ツヅリの てがみ。C5 の あと）は ../climax/letter.ts。
 */
import type { GoalDef, QuestDef } from '../../../game/quests';
import type { Script } from '../../types';
import { fogNow } from '../climax/flags';
import { MH_FLAGS as F } from '../story';
import { NO, QN } from './flags';

const FERRY = 'ていきせんの ふなのり';
/** よるの しまの ふなつき（mishirazu/isles.ts の よるの しまの from_sea） */
const YORU = { map: 'mishirazu_yoru', x: 12, y: 21 };

/** みなとの ていきせんの ふなのり（Q51 ときの しま） */
export const ferrySailor: Script = async (s) => {
  const st = s.quest(QN.q51);
  if (st === 'done') {
    await s.say('よるの しまは どうだった？\nきりの なかで ひかる こが いたろう。', FERRY);
    await s.say('のせた おれいに これを やろう。\nよるの いきものに よく きく。', FERRY);
    await s.questClaim(QN.q51);
    return;
  }
  if (fogNow(s)) {
    await s.say('この きりでは ていきせんは だせん。\nのろしの ひも とどかんよ。', FERRY);
    return;
  }
  if (s.time() !== 'night') {
    await s.say('ていきせんは よるに でる。\nのろしの ひが はいって からだ。', FERRY);
    if (st === 'available') await s.say('ゆうがたと よるだけ きりから でる\nしまが ある。 よるに また おいで。', FERRY);
    return;
  }
  await s.say('よるの ていきせんは のろしの ひかりを\nたよりに でる。 いきさきは よるの しま。', FERRY);
  if (!(await s.yesno('よるの しまへ わたりますか？'))) {
    await s.say('そうかい。 ふねは よるの あいだ\nここで まってるよ。', FERRY);
    return;
  }
  if (st === 'available') await s.questStart(QN.q51);
  await s.say('しっかり つかまって いな。\nのろしの ひかりの みちを いくぞ。', FERRY);
  await s.fadeOut(12);
  await s.warp(YORU.map, YORU.x, YORU.y, 'up');
  await s.fadeIn(12);
  await s.say('よるの しまに ついた。\nかえりは うみを わたって もどろう。');
};

export const NOROSHI_QUESTS: QuestDef[] = [
  {
    id: QN.q51, title: 'ときの しま', kind: 'explore',
    giver: { map: 'noroshi', npc: 'ferry_sailor', name: FERRY },
    summary: 'よるの ていきせんに のって、 ゆうがたと よるだけ きりから でる ミシラズの よるの しまへ わたる。',
    unlock: { flag: F.hub3Arrived },
    steps: [{ text: 'よるに ノロシの みなとの ていきせんで よるの しまへ わたる', done: { visited: YORU.map }, where: 'noroshi' }],
    reward: { items: [['dusk_capsule', 3]] },
    story: true,
  },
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
