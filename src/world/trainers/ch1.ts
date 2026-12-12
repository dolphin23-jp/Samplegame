/**
 * 1 章のトレーナー（1ばんどうろ〜カネヤマちょう）。
 * 肩書きと賞金は docs/WORLD.md §5。オリジナルの肩書き: しれんの でし（試練の館で ぬしの まえに たつ でし）。
 */
import type { TrainerDef, TrainerMon } from '../types';

const m = (species: string, level: number, moves?: string[], item?: string): TrainerMon =>
  ({ species, level, ...(moves ? { moves } : {}), ...(item ? { item } : {}) });

const GRUNT = { cls: 'ヨイヤミだん したっぱ', prize: 40, ai: 1 as const, bgm: 'villain_battle', eyeBgm: 'hq' };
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
    party: [m('kororin', 6), m('chunpi', 7)],
    intro: 'めと めが あったら しょうぶ！\nって さっき きめたんだ！',
    lose: 'きめるんじゃ なかったー！',
    after: 'つぎの きまりは「まけても なかない」に する。',
  },
  {
    id: 'route2_2', cls: 'おしゃまさん', name: 'ミオ', sprite: 'lass', prize: 20, ai: 1,
    party: [m('watabo', 7), m('pettan', 7)],
    intro: 'あら、 その ぼうし すてきね。\nでも しょうぶは べつよ！',
    lose: 'ぼうしの ほうが つよかったのね……。',
    after: 'ふわふわの モンスターって さいこうよね。',
  },
  {
    id: 'route2_3', cls: 'むしあつめ', name: 'ケンタ', sprite: 'bugkid', prize: 16, ai: 1,
    party: [m('kamakko', 7), m('donmushi', 8)],
    intro: 'しーっ！ いま むしが……\nあっ にげた！ きみの せいだぞ！',
    lose: 'むしも ぼくも にげたい きぶん……。',
    after: 'もりには もっと すごい むしが いるんだって。',
  },
  {
    id: 'route2_4', cls: 'つりずき', name: 'ゲンゾウ', sprite: 'fisher', prize: 32, ai: 1,
    party: [m('numapyon', 8), m('sansho', 9)],
    intro: 'つれない ひは トレーナーを つるのさ！\nほれ、 かかった！',
    lose: 'つられたのは わしの ほうじゃったか。',
    after: 'つりも しょうぶも まつのが だいじじゃよ。',
  },

  // ───────── 試練1 かぜの しれん ─────────
  {
    id: 'trial1_1', ...DESHI, name: 'ナツミ', sprite: 'lass',
    party: [m('chunpi', 9), m('karasuke', 10)],
    intro: 'かぜに のって きたのね！\nでも ここで おりて もらうわ！',
    lose: 'きゃー！ ふきとばされたのは わたし！',
    after: 'つぎの かぜは みぎの しまへ ふいてるわ。',
  },
  {
    id: 'trial1_2', ...DESHI, name: 'ショウ', sprite: 'ace_m',
    party: [m('birisuzume', 10), m('yakkodako', 10)],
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
      m('yakkodako', 12, ['chonchon_geri', 'nobizakari_punch', 'soyokaze_march', 'wata_atari']),
      m('birisuzume', 13, ['pachipachi_inazuma', 'tsumujikaze', 'soyokaze_march', 'furifuri_shippo']),
      m('kazebukuro', 14, ['tsumujikaze', 'hoshikuzu_shower', 'hane_tatamu', 'kawaii_nakimane'], 'bite_berry'),
    ],
    items: ['drop_m'],
    intro: 'かぜは めに みえない。 でも たしかに ある。\nその ちから、 みせて あげる！',
    lose: '……いい かぜが ふいた。 きみの かちだ。',
    after: 'かぜを よむ ちからは どこでも やくに たつよ。',
  },

  // ───────── ささやきの もり ─────────
  {
    id: 'forest_1', cls: 'むしあつめ', name: 'タクミ', sprite: 'bugkid', prize: 16, ai: 1,
    party: [m('itomaki', 11), m('korokara', 12)],
    intro: 'もりの むしは ぜんぶ ぼくの ともだち！\nともだちの ともだちも つよいぞ！',
    lose: 'ともだちが ふえたと おもえば いいか！',
    after: 'あみカプセルは むしに よく きくよ。',
  },
  {
    id: 'forest_2', cls: 'うらないし', name: 'カスミ', sprite: 'mystic', prize: 48, ai: 2,
    party: [m('komaneki', 12), m('kanoko', 13)],
    items: ['drop_s'],
    intro: 'あなたの みらいが みえる……。\nわたしに まける みらいが！',
    lose: 'うらないは あたらない ことも あるのです。',
    after: 'あなたの みちの さきに くろい かげが みえます……。',
  },
  {
    id: 'forest_3', cls: 'おしゃまさん', name: 'ハナ', sprite: 'lass', prize: 20, ai: 1,
    party: [m('watabo', 12), m('momoppa', 13)],
    intro: 'もりの こみちで であったのも なにかの えん。\nしょうぶ しましょ！',
    lose: 'えんが あったのは あなたの ほうね。',
    after: 'もりの おくに ほこらが あるの。 しってた？',
  },
  {
    id: 'forest_4', cls: 'むしあつめ', name: 'ユウキ', sprite: 'bugkid', prize: 16, ai: 1,
    party: [m('chikari', 12), m('kamakko', 13)],
    intro: 'ひかる むし、 みたこと ある？\nいま みせて あげる！',
    lose: 'まぶしかったのは きみの ほうだった！',
    after: 'よるの もりは ひかる むしで いっぱい なんだ。',
  },
  {
    id: 'forest_5', cls: 'うでききトレーナー', name: 'リョウ', sprite: 'ace_m', prize: 60, ai: 2,
    party: [m('urinbo', 13), m('karasuke', 13), m('kamakko', 14)],
    items: ['drop_s'],
    intro: 'こんな おくまで くるとは なかなかだな。\nうでだめし させて もらう！',
    lose: 'みごとだ。 その ちょうしで いけ。',
    after: 'しれんの ぬしは みんな くせが つよいぞ。',
  },
  {
    id: 'forest_grunt_1', ...GRUNT, name: 'したっぱ', sprite: 'grunt_f',
    party: [m('kosodoro', 12), m('mowatake', 12)],
    intro: 'ちょっと！ ここは ヨイヤミだんの\nおしごと ちゅう よ！ かえりなさい！',
    lose: 'うそ！ こどもに まけるなんて！',
    after: 'あたしたちの ことは ないしょに してよね！',
  },
  {
    id: 'forest_grunt_2', ...GRUNT, name: 'したっぱ', sprite: 'grunt_m',
    party: [m('chibihebi', 12), m('karasuke', 13)],
    intro: 'ほこらに ちかづくな！\nルーンのかけらは ヨイヤミだんの ものだ！',
    lose: 'くそっ、 みはりの しごとも できないなんて！',
    after: 'あにきに しかられる……。',
  },
  {
    id: 'forest_grunt_3', ...GRUNT, name: 'したっぱの あにき', sprite: 'grunt_m',
    party: [m('kosodoro', 13), m('chibihebi', 13), m('karasuke', 14)],
    intro: 'じゃまする やつは ヨイヤミだんの\nこわさを おしえて やる！',
    lose: 'ば、 ばかな！ おれが まけるなんて！',
    after: 'おぼえてろ！',
  },

  // ───────── 試練2 ほたるの しれん ─────────
  {
    id: 'trial2_1', ...DESHI, name: 'コウタ', sprite: 'bugkid',
    party: [m('korokara', 14), m('itomaki', 15)],
    intro: 'くらやみで まってたんだ！\nおどろいた？ しょうぶ しよう！',
    lose: 'おどろいたのは ぼくの ほうだ！',
    after: 'あかりの ある かどを まがってね。',
  },
  {
    id: 'trial2_2', ...DESHI, name: 'アカリ', sprite: 'lass',
    party: [m('chikari', 15), m('momoppa', 15)],
    intro: 'あかりを たどって きたのね。\nでも ここで ひと やすみよ！',
    lose: 'あなたの ひかり、 まぶしいわ。',
    after: 'ホタルさまは めいろの いちばん おく。',
  },
  {
    id: 'trial2_3', ...DESHI, name: 'ミドリ', sprite: 'ace_f',
    party: [m('kamakko', 16), m('itomaki', 16)],
    intro: 'ホタルさまの まえの さいごの でし。\nほたるの まいを みせて あげる！',
    lose: 'まいの とちゅうで ころんじゃった……。',
    after: 'ホタルさまの むしは とても すばやいわよ。',
  },
  {
    id: 'leader_hotaru', ...LEADER, name: 'ホタル', sprite: 'hotaru',
    party: [
      m('itomaki', 17, ['hari_ame', 'kajikaji', 'habataki_mai', 'hirahira_gaeri']),
      m('chikari', 18, ['pachipachi_inazuma', 'tamekomi_beam', 'fushigina_denpa', 'inazuma_gaeri']),
      m('korokara', 19, ['kajikaji', 'kumoito_maki', 'hirahira_gaeri', 'hari_ame'], 'bite_berry'),
    ],
    items: ['drop_m', 'drop_m'],
    intro: 'くらやみに ともる ちいさな ひかり。\nむしたちの ちから、 あまく みないでね！',
    lose: 'きみの ひかり、 とっても まぶしかった！',
    after: 'ちいさな ひかりも あつまれば よるを てらすよ。',
  },

  // ───────── 3ばんどうろ ─────────
  {
    id: 'route3_1', cls: 'やまあるき', name: 'ガンテツ', sprite: 'hiker', prize: 36, ai: 1,
    party: [m('jariko', 16), m('urokoro', 17)],
    intro: 'やまみちで であったら あいさつ がわりの\nしょうぶ！ それが やまの おきてだ！',
    lose: 'いい あいさつ だった！',
    after: 'やまごやで ひと やすみ して いきな。',
  },
  {
    id: 'route3_2', cls: 'うでききトレーナー', name: 'ユイ', sprite: 'ace_f', prize: 60, ai: 2,
    party: [m('tsumujidori', 17), m('kanoko', 17), m('moguta', 18)],
    items: ['drop_s'],
    intro: 'あかしを 2つ もってるのね。\nわたしと どっちが うえか、 くらべましょ！',
    lose: 'あなたの ほうが うえ だったわ。',
    after: 'テツジさんの いわは かたいわよ。 くさや みずを つれて いって。',
  },
  {
    id: 'route3_3', cls: 'やまあるき', name: 'イワオ', sprite: 'hiker', prize: 36, ai: 1,
    party: [m('urinbo', 17), m('chibihebi', 17), m('jariko', 17)],
    intro: 'おれの リュックは いしで いっぱい！\nおもいが つよいぞ！',
    lose: 'リュックが おもすぎて うごけなかった……。',
    after: 'いしを ひろうのが しゅみ なんだ。',
  },
  {
    id: 'route3_4', cls: 'はたらきもの', name: 'ダイスケ', sprite: 'worker', prize: 40, ai: 1,
    party: [m('moguta', 18), m('torokkon', 18)],
    intro: 'きゅうけい ちゅうだが あいてに なるぜ！\nからだが なまっちまうからな！',
    lose: 'きゅうけい おわり！ しごとに もどる！',
    after: 'こうどうの なかは みちが いりくんでるぞ。',
  },
  {
    id: 'route3_5', cls: 'やまあるき', name: 'トウゴ', sprite: 'hiker', prize: 36, ai: 1,
    party: [m('onikko', 18), m('urokoro', 19)],
    intro: 'こうどうへ いくのか？ おれを\nこえて からに しな！',
    lose: 'よし、 とおって いいぞ！',
    after: 'こうどうに あやしい れんちゅうが はいって いった。',
  },

  // ───────── カネヤマこうどう ─────────
  {
    id: 'mine_1', cls: 'やまあるき', name: 'ゴロウ', sprite: 'hiker', prize: 36, ai: 1,
    party: [m('jariko', 16), m('kawahori', 17)],
    intro: 'くらい ところは なれっこ さ！\nきみは どうかな？',
    lose: 'めの まえが まっくらに……。',
    after: 'ちかへ おりる かいだんは ひだりうえ だ。',
  },
  {
    id: 'mine_2', cls: 'はたらきもの', name: 'テツオ', sprite: 'worker', prize: 40, ai: 1,
    party: [m('moguta', 18), m('torokkon', 18)],
    intro: 'こうどうは あぶないぞ！\nおれに かてたら すすんで いい！',
    lose: 'おまえさんなら だいじょうぶ そうだ。',
    after: 'ヨイヤミだんの やつら、 かってに ほりやがって。',
  },
  {
    id: 'mine_3', cls: 'やまあるき', name: 'シンジ', sprite: 'hiker', prize: 36, ai: 1,
    party: [m('jariko', 18), m('chibihebi', 18), m('kawahori', 18)],
    intro: 'どうくつ たんけんの なかまだな！\nうでを みせて くれ！',
    lose: 'たんけんの うでも まけた……。',
    after: 'こうどうの きたには かせきが ねむってる らしいぞ。',
  },
  {
    id: 'mine_4', cls: 'はたらきもの', name: 'マサル', sprite: 'worker', prize: 40, ai: 1,
    party: [m('torokkon', 19), m('urokoro', 19)],
    intro: 'カネヤマちょうは もう すぐ そこ！\nさいごの ひと しょうぶ だ！',
    lose: 'いい しょうぶ だった！ まちで やすみな！',
    after: 'テツジの おやかたに よろしくな。',
  },
  {
    id: 'mine_grunt_1', ...GRUNT, name: 'したっぱ', sprite: 'grunt_m',
    party: [m('kosodoro', 17), m('kawahori', 17)],
    intro: 'ほりかけの いしに さわるな！\nこれは シグレさまの めいれいだ！',
    lose: 'ほったのに まけた……。',
    after: 'うでが ぱんぱん だよ。',
  },
  {
    id: 'mine_grunt_2', ...GRUNT, name: 'したっぱ', sprite: 'grunt_f',
    party: [m('chibihebi', 17), m('karasuke', 18)],
    intro: 'また あんた！？ もりの つぎは\nこうどう まで おって きたの！？',
    lose: 'しつこい こどもね！',
    after: 'シグレさまに いいつけて やるんだから。',
  },
  {
    id: 'mine_grunt_3', ...GRUNT, name: 'したっぱの あにき', sprite: 'grunt_m',
    party: [m('kosodoro', 18), m('kawahori', 18), m('chibihebi', 19)],
    intro: 'もりの かりは ここで かえす！\nヨイヤミだんの ほんきを みろ！',
    lose: 'ま、 また まけた……！',
    after: 'シグレさまー！',
  },

  // ───────── 試練3 いわの しれん ─────────
  {
    id: 'trial3_1', ...DESHI, name: 'ケン', sprite: 'worker',
    party: [m('moguta', 19), m('jariko', 20)],
    intro: 'いわを くだいて きたか！\nつぎは おれを くだいて みろ！',
    lose: 'こなごな だ……！',
    after: 'みぎうえの いわにも ひびが はいってるぞ。',
  },
  {
    id: 'trial3_2', ...DESHI, name: 'ゴウ', sprite: 'hiker',
    party: [m('urokoro', 20), m('torokkon', 20)],
    intro: 'おれの モンスターは いわより かたい！\nためして みるか？',
    lose: 'いわより かたいのは おまえの いしか！',
    after: 'おやかたは うえで まってるぞ。',
  },
  {
    id: 'trial3_3', ...DESHI, name: 'ジン', sprite: 'ace_m',
    party: [m('jariko', 21), m('urokoro', 21)],
    intro: 'おやかたの まえの さいごの いわ、\nそれが おれだ！',
    lose: 'さいごの いわ、 くだけたり……。',
    after: 'おやかたの つるはしは だれにも まけない。',
  },
  {
    id: 'leader_tetsuji', ...LEADER, name: 'テツジ', sprite: 'tetsuji',
    party: [
      m('kiraseki', 22, ['ishikoro_nage', 'sunakaze_inori', 'iwa_ori', 'doronko_tackle']),
      m('torokkon', 23, ['hagane_dekopin', 'iwa_ori', 'doshin_doshin', 'kiikii_oto']),
      m('tsuruhashigi', 24, ['ukiishi_wana', 'hirari_giri', 'doronko_tackle', 'ishikoro_nage'], 'endure_sash'),
    ],
    items: ['drop_m', 'drop_m'],
    intro: 'いわは かたい。 だが こころは もっと かたい！\nさあ、 ぶつかって こい！',
    lose: 'がっはっは！ みごとに くだかれたわ！',
    after: 'かたい だけじゃ だめだ。 ときには まがる こともな。',
  },
];
