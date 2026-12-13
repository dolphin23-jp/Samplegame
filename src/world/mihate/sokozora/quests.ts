/**
 * ソコゾラの 依頼（docs/v2/STORY.md §7 の Q46〜Q49）と つぎの 目あて。
 * 目あては 第2幕の 組（mh_act2。イサゴ・ネユキ・ソコゾラを 好きな 順に）。区域の 中は when で 1 つ ずつ。
 */
import type { GoalDef, QuestDef } from '../../../game/quests';
import { MH_FLAGS as F } from '../story';
import { Q, SO } from './flags';

const YUMEJI = 'ユメジ';
const G = 'mh_act2';

export const SOKOZORA_QUESTS: QuestDef[] = [
  {
    id: Q.q46, title: 'ゆめの なかの ともだち', kind: 'time',
    giver: { map: 'sokozora', npc: 'so_yume_kid', name: 'ねむれない こ' },
    summary: 'よるしか おきて いない こ。 ゆめに でて くる ひかる いとの いきもの（イトボシ）を つかまえて、 よるに みせる。',
    unlock: { flag: SO.townArrive },
    steps: [
      { text: 'ソコゾラの ほらで イトボシを つかまえる（よるに おおい）', done: { caught: 'itoboshi' }, where: 'sokozora_gate' },
      { text: 'よるに ねむれない こに イトボシを みせる', done: { show: { species: 'itoboshi', time: 'night' } } },
    ],
    reward: { items: [['charm_psychic', 1], ['moon_stone', 1]] },
    lines: {
      offer: ['ゆめに ね、 ひかる いとを だす\nちいさな こが でて くるの。', 'でも そらが くもって から、\nゆめに こなく なっちゃった。', 'ほんものに あえたら ねむれる かも。\nつれて きて くれる？'],
      accept: 'ほんと！？ よるに まってる！\nよるは おおきい こえ だめ だよ。',
      decline: '…… そっか。\nひとりで ねむる れんしゅう する。',
      remind: 'ひかる いとの こ、 よるの\nほらあなに よく いる んだって。',
      thanks: ['わあ……！ ゆめの ともだち！\nほんとに いたんだ！', 'これで ねむれる きが する。\nおれいに これ あげる！'],
    },
  },
  {
    id: Q.q47, title: 'ほしの きえた まち', kind: 'chain', story: true,
    giver: { map: 'sokozora', npc: 'yumeji_town', name: YUMEJI },
    summary: 'てんじょうの 結晶（そこの そら）が くもり、 ソコゾラの ひとは ひるも よるも わからず ねむれない。 ユメジと そらを とりもどす。',
    unlock: { flag: SO.townArrive },
    steps: [
      { text: 'まちの 結晶の 灯を 5つ ともす', done: { flag: SO.lampsDone }, where: 'sokozora' },
      { text: 'ねむれない ひとの ゆめの はなしを 3つ きく', done: { flag: SO.dreamsDone }, where: 'sokozora' },
      { text: 'ほしぞこの ほらで ふかい ところの おとを しらべる', done: { flag: SO.childSaved }, where: 'sokozora_deep' },
      { text: 'ユメジと 大結晶を よみがえらせる', done: { flag: SO.crystalRevived }, where: 'sokozora' },
    ],
    reward: { items: [['high_capsule', 3], ['dusk_capsule', 3]] },
  },
  {
    id: Q.q48, title: 'ほりびと 3れんせん', kind: 'battle',
    giver: { map: 'sokozora', npc: 'horibito_kashira', name: 'ほりびとの かしら' },
    summary: 'ほりびとの かしらに たのまれて、 ほりばの わかい ほりびと 3にんと しょうぶ する。',
    unlock: { flag: SO.townArrive },
    steps: [{
      text: 'ほりばの イチ・ニノ・ミツに かつ',
      done: { all: [{ flag: 'trainer_mh_so_h_ichi' }, { flag: 'trainer_mh_so_h_ni' }, { flag: 'trainer_mh_so_h_mitsu' }] },
      where: 'sokozora',
    }],
    reward: { items: [['dusk_stone', 1], ['thunder_stone', 1]] },
    lines: {
      offer: ['うえから きた しらべや か。\nうでは たつ のか？', 'ほりばの わかいの 3にんと\nしょうぶ して みせて くれ。'],
      accept: 'よし。 イチ・ニノ・ミツ だ。\nてかげんは いらねえ。',
      decline: 'ふん。 じしんが ついたら\nまた こい。',
      remind: 'ほりばの 3にん、 まだ\nのこって いるぞ。',
      thanks: ['3にん ぬき か！\nいい うでだ。', 'ほりばで でた いしだ。\nもって いけ。'],
    },
  },
  {
    id: Q.q49, title: 'ちていこの そこ', kind: 'explore',
    giver: { map: 'sokozora_lake', npc: 'mizukumi', name: 'みずくみ' },
    summary: 'ちていこの まんなかの ふかい ふちに もぐって、 そこの むかしの え を しらべる。',
    unlock: { all: [{ flag: SO.townArrive }, { item: ['mogurimen', 1] }] },
    steps: [
      { text: 'もぐりめんで ちていこの そこへ もぐる', done: { visited: 'sokozora_lake_bottom' }, where: 'sokozora_lake' },
      { text: 'そこの かべの え を しらべる', done: { flag: SO.mural }, where: 'sokozora_lake_bottom' },
    ],
    reward: { items: [['pp_spring', 2], ['revive_max', 1]] },
    lines: {
      offer: ['その めん、 もぐりめん ね？\nちょうど よかった。', 'ちていこの まんなかの ふかい ふち、\nそこに むかしの え が ある はずなの。', 'どんな え か、 みて きて くれない？'],
      accept: 'ありがとう！ まんなかの\nふかい ところ よ。',
      decline: 'そう…… みずは つめたい ものね。',
      remind: 'まんなかの ふかい ふちで\nもぐりめんを つかってね。',
      thanks: ['うえの そらと したの そら……\nふたつの ぬしと 1ぽんの みち。', 'むかしの ひとは ふたつの そらを\nしって いたのね。 おれいよ。'],
    },
  },
];

const inArea = (flag: string) => ({ all: [{ flag: F.hub2Arrived }, { flag }] });

/** つぎの 目あて（第2幕の 組。ソコゾラの 中は 上から 順に 1 つ ずつ） */
export const SOKOZORA_GOALS: GoalDef[] = [
  { group: G, when: { flag: F.hub2Arrived }, until: { flag: SO.townArrive }, text: 'みなみの ちか ソコゾラへ（だんだんざかの ほらあな から）', target: 'sokozora_gate' },
  { group: G, when: inArea(SO.asked), until: { flag: SO.lampsDone }, text: 'ソコゾラの まちの 結晶の 灯を 5つ ともす', target: 'sokozora' },
  { group: G, when: inArea(SO.lampsDone), until: { flag: SO.dreamsDone }, text: 'ねむれない ひとの ゆめの はなしを きく（3にん）', target: 'sokozora' },
  { group: G, when: inArea(SO.dreamsDone), until: { flag: SO.deepOpen }, text: 'ゆめの はなしを ユメジに つたえる', target: 'sokozora' },
  { group: G, when: inArea(SO.deepOpen), until: { flag: SO.childSaved }, text: 'ほしぞこの ほらで ひかりの すじを とびらへ みちびく', target: 'sokozora_deep' },
  { group: G, when: inArea(SO.childSaved), until: { flag: SO.crystalRevived }, text: 'ほしの たねを ユメジに みせる', target: 'sokozora' },
  { group: G, when: inArea(SO.crystalRevived), until: { flag: SO.survey }, text: 'ソコゾラの しるべいし 3つに さわる（いりぐちどう・ほしぞこ・ちていこ）', target: 'sokozora_gate' },
  { group: G, when: inArea(SO.survey), until: { flag: SO.trialDone }, text: 'ほしよみの まどで ユメジに いどむ', target: 'trial_sokozora' },
];
