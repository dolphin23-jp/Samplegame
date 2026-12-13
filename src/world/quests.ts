/**
 * 体験版（ソラツギ地方）の 依頼の 表（しくみは game/quests.ts、docs/v2/FEATURES.md §6）。
 * 物語の じゃまを しないように、話しかけても 物語が すすまない 町の 人（text だけの 人）に たのませる。
 * 頼む 人・とどけ先の 人は マップの NpcObj に id を つけて ここから よぶ。依頼板は SignObj.questBoard。
 */
import type { QuestDef } from '../game/quests';
import { FLAGS } from './story';

const KAZAMI_BOARD = { map: 'kazami', board: 'kazami', name: 'カザミしの いらいばん' };

export const QUESTS: QuestDef[] = [
  // 見せる: カザミしの 家の 女の子（ハヤテに あこがれている）
  {
    id: 'q_sky_friend', title: 'そらとぶ ともだち', kind: 'show',
    giver: { map: 'kazami_house1', npc: 'kazami_girl', name: 'カザミしの おんなのこ' },
    summary: 'そらを とぶ モンスターを ちかくで みたい おんなのこが いる。 ひこうタイプの モンスターを みせて あげよう。',
    unlock: { flag: FLAGS.gotStarter },
    steps: [{ text: 'ひこうタイプの モンスターを みせる', done: { show: { type: 'flying' } } }],
    reward: { items: [['good_capsule', 3]] },
    lines: {
      offer: [
        'わたしも おおきく なったら\nハヤテさんみたいに そらを とびたいの。',
        'ねえ、 そらを とぶ モンスターって もってる？\nちかくで みて みたいなあ！',
      ],
      accept: 'やったあ！ ひこうタイプの こを\nつれてきたら みせてね！',
      decline: 'そっかあ……。 また こんど みせてね。',
      remind: 'ひこうタイプの モンスター、\nつれて きて くれた？',
      thanks: ['わあ……！ はねが ふわふわ！\nほんとに そらを とぶんだね！', 'みせて くれて ありがとう！\nこれ、 おれいに あげる！'],
    },
  },
  // とどける: カザミしの たこや → コモレビむらの まご
  {
    id: 'q_kite', title: 'たこやの とどけもの', kind: 'deliver',
    giver: { map: 'kazami_house3', npc: 'kite_maker', name: 'たこやの おじいさん' },
    summary: 'できたての たこを コモレビむらに すむ まごに とどけて ほしいと たのまれた。',
    unlock: { flag: FLAGS.gotStarter },
    gives: [['parcel', 1]],
    steps: [{
      text: 'コモレビむらの にわしの いえに すむ まごに たこを とどける',
      talk: {
        map: 'komorebi_house1', npc: 'kite_boy', name: 'たこやの まご', take: ['parcel', 1],
        lines: ['あっ、 それ じいちゃんの たこだ！\nとどけに きて くれたの？', 'わあ、 かっこいい！ ありがとう！\nじいちゃんにも ありがとうって いっといて！'],
      },
    }],
    reward: { items: [['drop_m', 3]], money: 1000 },
    lines: {
      offer: [
        'わしは たこを つくっとる。\nコモレビむらに すむ まごに たのまれてのう。',
        'この たこを まごに とどけて くれんか？\nにわしの いえに すんで おる。',
      ],
      accept: 'たのんだぞ。 かぜに とばされんように\nしっかり もって いくんじゃよ。',
      decline: 'そうか……。 こしが いたくて のう。\nきが かわったら また きておくれ。',
      remind: 'まごは コモレビむらの にわしの いえじゃ。\nささやきの もりの むこうじゃよ。',
      thanks: ['おお、 まごが よろこんで おったか！\nそれは よかった よかった。', 'これは ほんの おだちんじゃ。\nうけとって おくれ。'],
    },
  },
  // つかまえる: けんきゅうじょの じょしゅ（ずかんの データあつめ）
  {
    id: 'q_dex_study', title: 'ずかんの おてつだい', kind: 'catch',
    giver: { map: 'lab_in', npc: 'lab_aide', name: 'けんきゅうじょの じょしゅ' },
    summary: 'ツクモけんきゅうじょの じょしゅが ずかんの データを あつめている。 モンスターを 8しゅるい つかまえよう。',
    unlock: { flag: FLAGS.gotDex },
    steps: [{ text: 'モンスターを 8しゅるい つかまえる', done: { dex: 8 } }],
    reward: { items: [['good_capsule', 5]] },
    lines: {
      offer: [
        'はかせは そらに うかぶ しまの なぞを\nとこうと しているんだ。',
        'ぼくは ずかんの データあつめ たんとう。\nモンスターを 8しゅるい つかまえて くれないかい？',
      ],
      accept: 'ありがとう！ つかまえたら\nけんきゅうじょに もどって きてね。',
      remind: 'ずかんで つかまえた かずが 8しゅるいに\nなったら おしえてね。',
      thanks: ['すごい！ 8しゅるいも あつまった！\nいい データが とれたよ。', 'おれいに カプセルを どうぞ。\nもっと たくさん つかまえてね！'],
    },
  },
  // 勝つ: コモレビむらの おねえさん（3ばんどうろの やまおとこ）
  {
    id: 'q_hikers', title: 'やまおとこの うでだめし', kind: 'battle',
    giver: { map: 'komorebi', npc: 'komorebi_guide', name: 'コモレビむらの おねえさん' },
    summary: '3ばんどうろの やまおとこたちが うでだめしの あいてを さがしている。 3にん ぜんいんに かとう。',
    unlock: { flag: 'trial2_done' },
    steps: [{
      text: '3ばんどうろの やまおとこ 3にんに かつ', where: 'route3',
      done: { all: [{ flag: 'trainer_route3_1' }, { flag: 'trainer_route3_3' }, { flag: 'trainer_route3_5' }] },
    }],
    reward: { items: [['repel_m', 3]], money: 1500 },
    lines: {
      offer: [
        'きたの やまを こえると カネヤマちょう。\nとちゅうの 3ばんどうろには やまおとこが いるの。',
        'うでだめしの あいてを さがしてるって。\n3にん ぜんいんに かって みない？',
      ],
      accept: 'がんばってね！ かったら おしえて！',
      remind: '3ばんどうろの やまおとこ 3にん、\nぜんいんに かてた？',
      thanks: ['3にんとも まかしたの！？\nやまおとこたちも びっくり してたでしょ。', 'これ、 やまみちで つかってね。'],
    },
  },
  // 依頼板（カザミし）: たんけん
  {
    id: 'b_kaneyama_news', title: 'カネヤマの ようす', kind: 'explore',
    giver: KAZAMI_BOARD,
    summary: 'やまの むこうの カネヤマちょうの ようすを しりたい。 いって みて ほしい。 ―― カザミ しんぶん',
    unlock: { flag: FLAGS.gotStarter },
    steps: [{ text: 'カネヤマちょうへ いく', done: { visited: 'kaneyama' } }],
    reward: { items: [['drop_m', 2]], money: 2000 },
  },
  // 依頼板（カザミし）: 日替わり 見せる
  {
    id: 'b_daily_strong', title: 'つよい こを みせて', kind: 'show', repeat: 'daily',
    giver: KAZAMI_BOARD,
    summary: 'よく そだった モンスターを ひとめ みたい。 レベル 15 いじょうの モンスターを みせて ほしい。 ―― かぜの たびびと',
    unlock: { badge: 'b1' },
    steps: [{ text: 'レベル 15 いじょうの モンスターを みせる', done: { show: { minLevel: 15 } } }],
    reward: { money: 800 },
  },
];
