/**
 * 1 章のトレーナー（1ばんどうろ〜カネヤマちょう）。
 * 肩書きと賞金は docs/WORLD.md §5。オリジナルの肩書き: しれんの でし（試練の館で ぬしの まえに たつ でし）。
 */
import type { TrainerDef, TrainerMon } from '../types';
import { b } from './build';

const m = (species: string, level: number, moves?: string[], item?: string): TrainerMon =>
  ({ species, level, ...(moves ? { moves } : {}), ...(item ? { item } : {}) });

const GRUNT = { cls: 'ヨイヤミだん', prize: 40, ai: 1 as const, bgm: 'villain_battle', eyeBgm: 'hq' };
const LEADER = { cls: 'しれんの ぬし', prize: 100, ai: 2 as const, bgm: 'leader_battle' };
const DESHI = { cls: 'しれんの でし', prize: 30, ai: 1 as const };

/** ライバル戦 1（1ばんどうろ）。_a: 主人公 くさ → ほのお、_b: ほのお → みず、_c: みず → くさ */
const RIVAL1 = {
  cls: 'おさななじみ', name: '{rival}', sprite: 'kai', prize: 32, ai: 2 as const, bgm: 'rival_battle', eyeBgm: 'rival',
  intro: 'いくぜ {player}！ はかせに もらった\nモンスター どうし しょうぶだ！',
  lose: 'うそだろー！？ おれの とっくんが……！',
  after: 'つぎは ぜったい まけないからな！',
};

export const TRAINER_LIST: TrainerDef[] = [
  { id: 'rival1_a', ...RIVAL1, party: [m('hokuchi', 5)] },
  { id: 'rival1_b', ...RIVAL1, party: [m('pachahashi', 5)] },
  { id: 'rival1_c', ...RIVAL1, party: [m('ponha', 5)] },

  // ───────── 2ばんどうろ ─────────
  {
    id: 'route2_1', cls: 'げんきっこ', name: 'ソウタ', sprite: 'boy', prize: 16, ai: 0,
    party: [m('kororin', 15), m('chunpi', 16)],
    intro: 'めと めが あったら しょうぶ！\nって さっき きめたんだ！',
    lose: 'きめるんじゃ なかったー！',
    after: 'つぎの きまりは「まけても なかない」に する。',
  },
  {
    id: 'route2_2', cls: 'おしゃまさん', name: 'ミオ', sprite: 'lass', prize: 20, ai: 1,
    party: [m('watabo', 17), m('pettan', 17)],
    intro: 'あら、 その ぼうし すてきね。\nでも しょうぶは べつよ！',
    lose: 'ぼうしの ほうが つよかったのね……。',
    after: 'ふわふわの モンスターって さいこうよね。',
  },
  {
    id: 'route2_3', cls: 'むしあつめ', name: 'ケンタ', sprite: 'bugkid', prize: 16, ai: 1,
    party: [m('kamakko', 16), m('korokara', 17)],
    intro: 'しーっ！ いま むしが……\nあっ にげた！ きみの せいだぞ！',
    lose: 'むしも ぼくも にげたい きぶん……。',
    after: 'もりには もっと すごい むしが いるんだって。',
  },
  {
    id: 'route2_4', cls: 'つりずき', name: 'ゲンゾウ', sprite: 'fisher', prize: 32, ai: 1,
    party: [m('numapyon', 17), m('sansho', 18)],
    intro: 'つれない ひは トレーナーを つるのさ！\nほれ、 かかった！',
    lose: 'つられたのは わしの ほうじゃったか。',
    after: 'つりも しょうぶも まつのが だいじじゃよ。',
  },

  // ───────── 試練1 かぜの しれん ─────────
  {
    id: 'trial1_1', ...DESHI, name: 'ナツミ', sprite: 'lass',
    party: [m('chunpi', 8), m('karasuke', 9)],
    intro: 'かぜに のって きたのね！\nでも ここで おりて もらうわ！',
    lose: 'きゃー！ ふきとばされたのは わたし！',
    after: 'つぎの かぜは みぎの しまへ ふいてるわ。',
  },
  {
    id: 'trial1_2', ...DESHI, name: 'ショウ', sprite: 'ace_m',
    party: [m('birisuzume', 8), m('yakkodako', 8)],
    intro: 'ハヤテさまの もとへは いかせない！\nおれの つばさが かぜを よむ！',
    lose: 'かぜを よみまちがえた……！',
    after: 'みぎしたの かぜは はずれだ。 きを つけな。',
  },
  {
    id: 'trial1_3', ...DESHI, name: 'カオル', sprite: 'ace_f',
    party: [m('karasuke', 10), m('momoppa', 11)],
    intro: 'ここが さいごの かべよ。\nハヤテさまの かぜは もっと はげしいわ！',
    lose: 'あなたなら きっと とどくわ。',
    after: 'ハヤテさまは すぐ うえよ。 がんばって！',
  },
  {
    id: 'leader_hayate', ...LEADER, name: 'ハヤテ', sprite: 'hayate',
    party: [
      b('chunpi', 12, 'ようき', 'a85 s85', ['subashiko_attack', 'wata_atari', 'kawaii_nakimane', 'hane_tatamu'], 'wide_lens', 'keen_eye'),
      b('karasuke', 13, 'いじっぱり', 'a85 s85', ['yarikaeshi', 'sora_circus', 'soyokaze_march', 'furifuri_shippo'], 'wide_lens', 'super_luck'),
    ],
    items: ['drop_m'],
    intro: 'かぜは めに みえない。 でも たしかに ある。\nその ちから、 みせて あげる！',
    lose: '……いい かぜが ふいた。 きみの かちだ。',
    after: 'かぜを よむ ちからは どこでも やくに たつよ。',
  },

  // ───────── ささやきの もり ─────────
  {
    id: 'forest_1', cls: 'むしあつめ', name: 'タクミ', sprite: 'bugkid', prize: 16, ai: 1,
    party: [m('itomaki', 18), m('korokara', 19)],
    intro: 'もりの むしは ぜんぶ ぼくの ともだち！\nともだちの ともだちも つよいぞ！',
    lose: 'ともだちが ふえたと おもえば いいか！',
    after: 'あみカプセルは むしに よく きくよ。',
  },
  {
    id: 'forest_2', cls: 'うらないし', name: 'カスミ', sprite: 'mystic', prize: 48, ai: 2,
    party: [m('komaneki', 18), m('kanoko', 19)],
    items: ['drop_s'],
    intro: 'あなたの みらいが みえる……。\nわたしに まける みらいが！',
    lose: 'うらないは あたらない ことも あるのです。',
    after: 'あなたの みちの さきに くろい かげが みえます……。',
  },
  {
    id: 'forest_3', cls: 'おしゃまさん', name: 'ハナ', sprite: 'lass', prize: 20, ai: 1,
    party: [m('watabo', 19), m('momoppa', 20)],
    intro: 'もりの こみちで であったのも なにかの えん。\nしょうぶ しましょ！',
    lose: 'えんが あったのは あなたの ほうね。',
    after: 'もりの おくに ほこらが あるの。 しってた？',
  },
  {
    id: 'forest_4', cls: 'むしあつめ', name: 'ユウキ', sprite: 'bugkid', prize: 16, ai: 1,
    party: [m('chikari', 19), m('kamakko', 20)],
    intro: 'ひかる むし、 みたこと ある？\nいま みせて あげる！',
    lose: 'まぶしかったのは きみの ほうだった！',
    after: 'よるの もりは ひかる むしで いっぱい なんだ。',
  },
  {
    id: 'forest_5', cls: 'うでききトレーナー', name: 'リョウ', sprite: 'ace_m', prize: 60, ai: 2,
    party: [m('urinbo', 20), m('karasuke', 20), m('kamakko', 21)],
    items: ['drop_s'],
    intro: 'こんな おくまで くるとは なかなかだな。\nうでだめし させて もらう！',
    lose: 'みごとだ。 その ちょうしで いけ。',
    after: 'しれんの ぬしは みんな くせが つよいぞ。',
  },
  {
    id: 'forest_grunt_1', ...GRUNT, name: 'したっぱ', sprite: 'grunt_f',
    party: [m('kosodoro', 21), m('mowatake', 21)],
    intro: 'ちょっと！ ここは ヨイヤミだんの\nおしごと ちゅう よ！ かえりなさい！',
    lose: 'うそ！ こどもに まけるなんて！',
    after: 'あたしたちの ことは ないしょに してよね！',
  },
  {
    id: 'forest_grunt_2', ...GRUNT, name: 'したっぱ', sprite: 'grunt_m',
    party: [m('chibihebi', 20), m('karasuke', 21)],
    intro: 'ほこらに ちかづくな！\nルーンのかけらは ヨイヤミだんの ものだ！',
    lose: 'くそっ、 みはりの しごとも できないなんて！',
    after: 'あにきに しかられる……。',
  },
  {
    id: 'forest_grunt_3', ...GRUNT, name: 'したっぱの あにき', sprite: 'grunt_m',
    party: [m('kosodoro', 20), m('chibihebi', 20), m('karasuke', 21)],
    intro: 'じゃまする やつは ヨイヤミだんの\nこわさを おしえて やる！',
    lose: 'ば、 ばかな！ おれが まけるなんて！',
    after: 'おぼえてろ！',
  },

  // ───────── 試練2 ほたるの しれん ─────────
  {
    id: 'trial2_1', ...DESHI, name: 'コウタ', sprite: 'bugkid',
    party: [m('korokara', 20), m('itomaki', 21)],
    intro: 'くらやみで まってたんだ！\nおどろいた？ しょうぶ しよう！',
    lose: 'おどろいたのは ぼくの ほうだ！',
    after: 'あかりの ある かどを まがってね。',
  },
  {
    id: 'trial2_2', ...DESHI, name: 'アカリ', sprite: 'lass',
    party: [m('chikari', 22), m('momoppa', 22)],
    intro: 'あかりを たどって きたのね。\nでも ここで ひと やすみよ！',
    lose: 'あなたの ひかり、 まぶしいわ。',
    after: 'ホタルさまは めいろの いちばん おく。',
  },
  {
    id: 'trial2_3', ...DESHI, name: 'ミドリ', sprite: 'ace_f',
    party: [m('kamakko', 22), m('itomaki', 22)],
    intro: 'ホタルさまの まえの さいごの でし。\nほたるの まいを みせて あげる！',
    lose: 'まいの とちゅうで ころんじゃった……。',
    after: 'ホタルさまの むしは とても すばやいわよ。',
  },
  {
    id: 'leader_hotaru', ...LEADER, name: 'ホタル', sprite: 'hotaru',
    party: [
      b('itomaki', 24, 'いじっぱり', 'a85 s85', ['hirahira_gaeri', 'yarikaeshi', 'kumoito_maki', 'kurukuru_harai'], 'bite_berry', 'swarm'),
      b('chikari', 23, 'ひかえめ', 'c85 s85', ['inazuma_gaeri', 'nekko_suiage', 'tamekomi_beam', 'fushigina_denpa'], 'bite_berry', 'static'),
      b('kamakko', 25, 'いじっぱり', 'a85 s85', ['hirahira_gaeri', 'yasegaman', 'chonchon_geri', 'kumoito_maki'], 'bite_berry', 'technician'),
      b('korokara', 26, 'ずぶとい', 'h85 b85', ['habataki_mai', 'hoshikuzu_shower', 'hirahira_gaeri', 'kumoito_maki'], 'future_shard', 'sturdy'),
    ],
    items: ['drop_m', 'drop_m'],
    intro: 'くらやみに ともる ちいさな ひかり。\nむしたちの ちから、 あまく みないでね！',
    lose: 'きみの ひかり、 とっても まぶしかった！',
    after: 'ちいさな ひかりも あつまれば よるを てらすよ。',
  },

  // ───────── 3ばんどうろ ─────────
  {
    id: 'route3_1', cls: 'やまあるき', name: 'ガンテツ', sprite: 'hiker', prize: 36, ai: 1,
    party: [m('jariko', 23), m('urokoro', 24)],
    intro: 'やまみちで であったら あいさつ がわりの\nしょうぶ！ それが やまの おきてだ！',
    lose: 'いい あいさつ だった！',
    after: 'やまごやで ひと やすみ して いきな。',
  },
  {
    id: 'route3_2', cls: 'うでききトレーナー', name: 'ユイ', sprite: 'ace_f', prize: 60, ai: 2,
    party: [m('tsumujidori', 24), m('kanoko', 24), m('moguta', 25)],
    items: ['drop_s'],
    intro: 'あかしを 2つ もってるのね。\nわたしと どっちが うえか、 くらべましょ！',
    lose: 'あなたの ほうが うえ だったわ。',
    after: 'テツジさんの いわは かたいわよ。 くさや みずを つれて いって。',
  },
  {
    id: 'route3_3', cls: 'やまあるき', name: 'イワオ', sprite: 'hiker', prize: 36, ai: 1,
    party: [m('urinbo', 25), m('chibihebi', 25), m('kiraseki', 25)],
    intro: 'おれの リュックは いしで いっぱい！\nおもいが つよいぞ！',
    lose: 'リュックが おもすぎて うごけなかった……。',
    after: 'いしを ひろうのが しゅみ なんだ。',
  },
  {
    id: 'route3_4', cls: 'はたらきもの', name: 'ダイスケ', sprite: 'worker', prize: 40, ai: 1,
    party: [m('moguta', 25), m('torokkon', 25)],
    intro: 'きゅうけい ちゅうだが あいてに なるぜ！\nからだが なまっちまうからな！',
    lose: 'きゅうけい おわり！ しごとに もどる！',
    after: 'こうどうの なかは みちが いりくんでるぞ。',
  },
  {
    id: 'route3_5', cls: 'やまあるき', name: 'トウゴ', sprite: 'hiker', prize: 36, ai: 1,
    party: [m('onikko', 24), m('urokoro', 25)],
    intro: 'こうどうへ いくのか？ おれを\nこえて からに しな！',
    lose: 'よし、 とおって いいぞ！',
    after: 'こうどうに あやしい れんちゅうが はいって いった。',
  },

  // ───────── カネヤマこうどう ─────────
  {
    id: 'mine_1', cls: 'やまあるき', name: 'ゴロウ', sprite: 'hiker', prize: 36, ai: 1,
    party: [m('kiraseki', 26), m('kawahori', 27)],
    intro: 'くらい ところは なれっこ さ！\nきみは どうかな？',
    lose: 'めの まえが まっくらに……。',
    after: 'ちかへ おりる かいだんは ひだりうえ だ。',
  },
  {
    id: 'mine_2', cls: 'はたらきもの', name: 'テツオ', sprite: 'worker', prize: 40, ai: 1,
    party: [m('moguta', 28), m('torokkon', 28)],
    intro: 'こうどうは あぶないぞ！\nおれに かてたら すすんで いい！',
    lose: 'おまえさんなら だいじょうぶ そうだ。',
    after: 'ヨイヤミだんの やつら、 かってに ほりやがって。',
  },
  {
    id: 'mine_3', cls: 'やまあるき', name: 'シンジ', sprite: 'hiker', prize: 36, ai: 1,
    party: [m('kiraseki', 28), m('chibihebi', 28), m('kawahori', 28)],
    intro: 'どうくつ たんけんの なかまだな！\nうでを みせて くれ！',
    lose: 'たんけんの うでも まけた……。',
    after: 'こうどうの きたには かせきが ねむってる らしいぞ。',
  },
  {
    id: 'mine_4', cls: 'はたらきもの', name: 'マサル', sprite: 'worker', prize: 40, ai: 1,
    party: [m('urokoro', 27), m('torokkon', 27)],
    intro: 'カネヤマちょうは もう すぐ そこ！\nさいごの ひと しょうぶ だ！',
    lose: 'いい しょうぶ だった！ まちで やすみな！',
    after: 'テツジの おやかたに よろしくな。',
  },
  {
    id: 'mine_grunt_1', ...GRUNT, name: 'したっぱ', sprite: 'grunt_m',
    party: [m('kosodoro', 29), m('kawahori', 29)],
    intro: 'ほりかけの いしに さわるな！\nこれは シグレさまの めいれいだ！',
    lose: 'ほったのに まけた……。',
    after: 'うでが ぱんぱん だよ。',
  },
  {
    id: 'mine_grunt_2', ...GRUNT, name: 'したっぱ', sprite: 'grunt_f',
    party: [m('chibihebi', 28), m('karasuke', 29)],
    intro: 'また あんた！？ もりの つぎは\nこうどう まで おって きたの！？',
    lose: 'しつこい こどもね！',
    after: 'シグレさまに いいつけて やるんだから。',
  },
  {
    id: 'mine_grunt_3', ...GRUNT, name: 'したっぱの あにき', sprite: 'grunt_m',
    party: [m('kosodoro', 28), m('kawahori', 28), m('chibihebi', 29)],
    intro: 'もりの かりは ここで かえす！\nヨイヤミだんの ほんきを みろ！',
    lose: 'ま、 また まけた……！',
    after: 'シグレさまー！',
  },

  // ───────── 試練3 いわの しれん ─────────
  {
    id: 'trial3_1', ...DESHI, name: 'ケン', sprite: 'worker',
    party: [m('moguta', 28), m('kiraseki', 29)],
    intro: 'いわを くだいて きたか！\nつぎは おれを くだいて みろ！',
    lose: 'こなごな だ……！',
    after: 'みぎうえの いわにも ひびが はいってるぞ。',
  },
  {
    id: 'trial3_2', ...DESHI, name: 'ゴウ', sprite: 'hiker',
    party: [m('urokoro', 30), m('torokkon', 30)],
    intro: 'おれの モンスターは いわより かたい！\nためして みるか？',
    lose: 'いわより かたいのは おまえの いしか！',
    after: 'おやかたは うえで まってるぞ。',
  },
  {
    id: 'trial3_3', ...DESHI, name: 'ジン', sprite: 'ace_m',
    party: [m('kiraseki', 30), m('urokoro', 30)],
    intro: 'おやかたの まえの さいごの いわ、\nそれが おれだ！',
    lose: 'さいごの いわ、 くだけたり……。',
    after: 'おやかたの つるはしは だれにも まけない。',
  },
  {
    id: 'leader_tetsuji', ...LEADER, name: 'テツジ', sprite: 'tetsuji',
    party: [
      b('kiraseki', 32, 'いじっぱり', 'h85 a85', ['ukiishi_wana', 'sunakaze_inori', 'iwadama_rensha', 'biribiri_punch'], 'sunadokei_rock', 'sturdy'),
      b('torokkon', 33, 'いじっぱり', 'a85 s85', ['tetsukabuto_zutsuki', 'gake_kuzushi', 'doshin_doshin', 'hagane_dekopin'], 'charm_steel', 'rock_head'),
      b('tsuruhashigi', 34, 'ようき', 'a85 s85', ['tsurutsuru_migaki', 'kirimomi_kuchibashi', 'ishikoro_nage', 'doronko_tackle'], 'endure_sash', 'keen_eye'),
    ],
    items: ['drop_m', 'drop_m'],
    intro: 'いわは かたい。 だが こころは もっと かたい！\nさあ、 ぶつかって こい！',
    lose: 'がっはっは！ みごとに くだかれたわ！',
    after: 'かたい だけじゃ だめだ。 ときには まがる こともな。',
  },
];
