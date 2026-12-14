/**
 * 依頼 Q52「ツヅリの てがみ」（docs/v2/STORY.md §7。C5 の あと）。
 * ノロシの やどに いる ツヅリが、3 ねんぶりに いえへ かいた てがみを モトイの スミナワ ちずてん（ケイの おかあさん）へ。
 * わたすと その ばで おわり（おかあさんから スミナワの ふだ）。
 */
import type { QuestDef } from '../../../game/quests';
import type { Script } from '../../types';
import { talk } from '../cast';
import { CL, fogNow } from './flags';

export const Q52 = 'mh_q52';

/** やどの ツヅリ（依頼を うけて いない ときの ことば） */
export const tsuzuriInn: Script = async (s) => {
  if (fogNow(s)) {
    await talk(s, 'tsuzuri', 'きめたかお', 'きりの ね へは ミシラズの うみの\nきたの はて から。');
    await talk(s, 'tsuzuri', 'まじめ', 'ぬしを しずめる。 それが\nわたしに できる つぐない。');
    return;
  }
  if (s.flag(CL.kiriCalmed)) {
    await talk(s, 'tsuzuri', 'ほっとする', 'ぬしの きりが ほどけた。\nあの しまの かげ、 10ねん ぶりね。');
    await talk(s, 'tsuzuri', 'きめたかお', 'トオミじまには ウスズミさまが いる。\nわたしも あとから いく。');
    return;
  }
  if (s.quest(Q52) === 'claimed') {
    await talk(s, 'tsuzuri', 'なみだ', 'かあさん、 ないて た？\n…… そう。 ありがとう。');
    return;
  }
  await talk(s, 'tsuzuri', 'さみしくほほえむ', 'めんを はずすと、\nきりの かぜが つめたいの ね。');
};

export const CLIMAX_QUESTS: QuestDef[] = [
  {
    id: Q52, title: 'ツヅリの てがみ', kind: 'deliver',
    giver: { map: 'noroshi_inn', npc: 'tsuzuri_inn', name: 'ツヅリ' },
    summary: 'ツヅリが 3ねん ぶりに かいた てがみを、 モトイの スミナワ ちずてんの ケイの おかあさんへ とどける。',
    unlock: { flag: CL.tsuzuriDefect },
    gives: [['tsuzuri_letter', 1]],
    steps: [{
      text: 'モトイの スミナワ ちずてんで ケイの おかあさんに てがみを わたす',
      talk: {
        map: 'motoi_suminawa', npc: 'kei_mama', name: 'ケイの おかあさん', take: ['tsuzuri_letter', 1],
        lines: ['この じ…… ツヅリ！？\nあの こ、 いきて いたのね。', '「ただいま、 は まだ いえない。\nでも かならず かえる」……。', 'ありがとう。 ほんとうに\nありがとう、 {player}さん。'],
      },
      onDone: async (s) => {
        await s.say('これは スミナワけの ふだ。\nうちの こたちの ともだちの しるし よ。', 'ケイの おかあさん');
        await s.questClaim(Q52);
      },
    }],
    reward: { items: [['suminawa_fuda', 1], ['drop_max', 2]] },
    lines: {
      offer: ['{player}。 ひとつ たのんでも いい？', 'いえに てがみを かいたの。\n3ねん ぶりの てがみ。', 'モトイの スミナワ ちずてん。\nかあさんに わたして ほしいの。'],
      accept: '…… ありがとう。\nケイには まだ ないしょ に して。',
      decline: 'そう よね。\n…… じぶんで わたす べき よね。',
      remind: 'モトイの スミナワ ちずてん。\nかあさんは みせの おくに いる わ。',
      thanks: [],
    },
  },
];
