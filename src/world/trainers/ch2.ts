/**
 * 2 章のトレーナー（4ばんどうろ・ミナト・5/6ばんすいどう・シオサイ・ホムラ・ユキミ）。
 * 肩書きと賞金は docs/WORLD.md §5。オリジナルの肩書き: でんきやさん・はつめいか・もぐりて・かじや・ひまつりの おどりこ。
 */
import type { TrainerDef, TrainerMon } from '../types';

const m = (species: string, level: number, moves?: string[], item?: string): TrainerMon =>
  ({ species, level, ...(moves ? { moves } : {}), ...(item ? { item } : {}) });

const GRUNT = { cls: 'ヨイヤミだん したっぱ', prize: 40, ai: 1 as const, bgm: 'villain_battle', eyeBgm: 'hq' };
const LEADER = { cls: 'しれんの ぬし', prize: 100, ai: 2 as const, bgm: 'leader_battle' };

/** ライバル戦 2（4ばんどうろの はし）。_a: 主人公がくさ → ほのお、_b: ほのお → みず、_c: みず → くさ */
const RIVAL2 = {
  cls: 'おさななじみ', name: '{rival}', sprite: 'kai', prize: 48, ai: 2 as const, bgm: 'rival_battle', eyeBgm: 'rival',
  intro: 'まってたぜ！ どっちが つよく なったか\nしょうぶだ！',
  lose: 'くっそー！ また まけた！',
  after: 'つぎは ぜったい かつからな！',
  items: ['drop_m'],
};

export const TRAINER_LIST: TrainerDef[] = [
  // ───────── 4ばんどうろ ─────────
  {
    id: 'r4_lass', cls: 'おしゃまさん', name: 'ミユ', sprite: 'lass', prize: 20, ai: 1,
    party: [m('pettan', 22), m('watagumo', 23)],
    intro: 'カネヤマから きたの？ どろんこじゃない！\nわたしの モンスターで おせんたく して あげる！',
    lose: 'もう！ ふくが よごれちゃった！',
    after: 'かわの みずで てを あらって いこうっと。',
  },
  {
    id: 'r4_hiker', cls: 'やまあるき', name: 'イワオ', sprite: 'hiker', prize: 36, ai: 1,
    party: [m('moguta', 22), m('urokoro', 22), m('kiraseki', 23)],
    intro: 'やまを おりて かわを たどる！\nこれぞ やまあるきの ほんかいだ！',
    lose: 'ふもとまで ころげおちた きぶんだ……',
    after: 'だんさは とびおりる ことしか できん。\nもどる みちを よく みて あるくんだぞ。',
  },
  {
    id: 'r4_fisher', cls: 'つりずき', name: 'ゲンタ', sprite: 'fisher', prize: 32, ai: 1,
    party: [m('numapyon', 22), m('sansho', 23), m('sansho', 24)],
    intro: 'しーっ！ さかなが にげる！\n……おわびに しょうぶだ！',
    lose: 'つれた のは ぼうしだけ……',
    after: 'この かわには みずの モンスターが いっぱいだ。\nボードが あれば あえるんだがなあ。',
  },
  {
    id: 'r4_boy', cls: 'げんきっこ', name: 'ソウタ', sprite: 'boy', prize: 16, ai: 1,
    party: [m('horewan', 23), m('nebukuro', 23)],
    intro: 'はしを わたったら しょうぶ！\nそれが この みちの ルールだよ！',
    lose: 'ルールを かえたく なってきた……',
    after: 'きのう きめた ルールなんだ。 えへへ。',
  },
  {
    id: 'r4_bugkid', cls: 'むしあつめ', name: 'ケンタ', sprite: 'bugkid', prize: 16, ai: 1,
    party: [m('yagori', 22), m('hikarimai', 23), m('kamakko', 23)],
    intro: 'しーっ！ ぼくの おきにいりの\nくさむらなんだ。 あらさないでよ！',
    lose: 'あーあ、 むしが にげちゃった。',
    after: 'だんさを とびおりれば みちに すぐ もどれるよ。',
  },
  {
    id: 'r4_ace', cls: 'うでききトレーナー', name: 'アヤメ', sprite: 'ace_f', prize: 60, ai: 2,
    party: [m('watagumo', 25), m('sumougaeru', 25), m('hikarimai', 26, undefined, 'bite_berry')],
    items: ['drop_m'],
    intro: 'ミナトしに いくなら わたしを こえて いきなさい。\nしれんの ぬしは わたしより つよいわよ。',
    lose: '……あなた、 ほんものね。',
    after: 'ライカの でんきには じめんタイプが よく きくわ。\nでも ひこうタイプには ちゅうい してね。',
  },
  {
    ...RIVAL2, id: 'rival2_a',
    party: [m('tsumujidori', 23), m('sumougaeru', 24), m('hiitachi', 25, ['kaen_kobushi', 'kurogane_tsume', 'kurukuru_harai', 'yurameku_hidama'], 'bite_berry')],
  },
  {
    ...RIVAL2, id: 'rival2_b',
    party: [m('tsumujidori', 23), m('kiraseki', 24), m('namihashi', 25, ['uzumaki_hadou', 'tamekomi_beam', 'shiofuki', 'amagumo_inori'], 'bite_berry')],
  },
  {
    ...RIVAL2, id: 'rival2_c',
    party: [m('tsumujidori', 23), m('hikarimai', 24), m('bakedanu', 25, ['nekko_suiage', 'garigari_kajiri', 'tsuyu_susuri', 'suitori_tane'], 'bite_berry')],
  },

  // ───────── ミナト市・そうこ ─────────
  {
    ...GRUNT, id: 'minato_grunt', name: 'みはり', sprite: 'grunt_m',
    party: [m('kosodoro', 24), m('chibihebi', 24)],
    intro: 'おい ガキ！ この さきの そうこは\nヨイヤミだんの かしきりだ！',
    lose: 'みはり しっぱい……',
    after: 'なかには かんぶの ツムジさまが いるんだ。\nおまえなんか ふきとばされちまえ！',
  },
  {
    ...GRUNT, id: 'wh_grunt1', name: 'くらばん', sprite: 'grunt_f',
    party: [m('karasuke', 24), m('dokugasa', 25)],
    intro: 'にもつの かげから こんにちは！\nヨイヤミだんの しのびあしよ！',
    lose: 'あしおとで ばれてたかしら……',
    after: 'あおく ひかる いしを さがしてたの。\nなんに つかうかは しらないわ。',
  },
  {
    ...GRUNT, id: 'wh_grunt2', name: 'にもつがかり', sprite: 'grunt_m',
    party: [m('kosodoro', 25), m('chibihebi', 25)],
    intro: 'はこ はこび ばっかりで\nうでが なまってたんだ！ ちょうど いい！',
    lose: 'うでが…… なまってた……',
    after: 'ツムジさまは かぜみたいに\nにげあしが はやいんだ。',
  },
  {
    id: 'tsumuji1', cls: 'ヨイヤミだん かんぶ', name: 'ツムジ', sprite: 'tsumuji', prize: 80, ai: 2,
    bgm: 'villain_battle', eyeBgm: 'hq', items: ['drop_m'],
    party: [
      m('tsumujidori', 25), m('karasuke', 25),
      m('yakkodako', 26, ['hirari_giri', 'gabutto_hitokami', 'kitae_naoshi', 'nobizakari_punch'], 'bite_berry'),
    ],
    intro: 'つむじかぜで ふきとばして やるよ！',
    lose: 'ひゅ〜…… こりゃ まいった。',
    after: 'ひゅ〜♪',
  },

  // ───────── 試練4（でんき） ─────────
  {
    id: 'trial4_1', cls: 'でんきやさん', name: 'デンジ', sprite: 'worker', prize: 40, ai: 1,
    party: [m('dontsuku', 24), m('hikarimai', 24)],
    intro: 'でんきこうじ ちゅう！\n……じゃなくて しょうぶ ちゅう！',
    lose: 'ショート しちゃった……',
    after: 'スイッチを ふむと ゲートが いれかわるんだ。\nじゅんばんを よく かんがえて！',
  },
  {
    id: 'trial4_2', cls: 'はつめいか', name: 'ヒラメキ', sprite: 'scientist', prize: 48, ai: 2,
    party: [m('birisuzume', 25), m('dontsuku', 26)],
    intro: 'わたしの はつめいした さくせんを\nみせて あげよう！',
    lose: 'けいさんちがいだ……！',
    after: 'ライカさんは この まちいちばんの\nはつめいかでも あるのさ。',
  },
  {
    id: 'trial4_3', cls: 'でんきやさん', name: 'ビリー', sprite: 'worker', prize: 40, ai: 1,
    party: [m('birikura', 25), m('dontsuku', 25)],
    intro: 'ライカさんの ところへは いかせないよ！',
    lose: 'ビリッと きた……！',
    after: 'もう ひとつ スイッチを ふめば\nうえへの ゲートが あくよ。',
  },
  {
    ...LEADER, id: 'leader_raika', name: 'ライカ', sprite: 'raika', items: ['drop_m', 'drop_m'],
    party: [
      m('birisuzume', 27, ['inazuma_gaeri', 'hirari_giri', 'yasegaman', 'soyokaze_march']),
      m('hikarimai', 28, ['inazuma_gaeri', 'kogarashi_yaiba', 'yurayura_kousen', 'habataki_mai']),
      m('toudaimori', 29, ['inazuma_gaeri', 'giniro_beam', 'yuragi_nenpa', 'fushigina_denpa'], 'full_berry'),
    ],
    intro: 'ビリビリ しびれる しょうぶに しよう！',
    lose: 'まいった！ きみの ひらめき、 すごいね！',
    after: 'ボードの ちょうしは どう？',
  },

  // ───────── 5ばんすいどう ─────────
  {
    id: 'sr5_swim1', cls: 'うみのこ', name: 'カイト', sprite: 'swimmer_m', prize: 24, ai: 1,
    party: [m('umimou', 28), m('gangaze', 29)],
    intro: 'ボードなんて ずるいぞ！\nうみは じぶんの うでで およぐんだ！',
    lose: 'うでが つった……',
    after: 'シオサイじまは ひがしだよ。\nとうだいが めじるしさ。',
  },
  {
    id: 'sr5_swim2', cls: 'うみのこ', name: 'マリン', sprite: 'swimmer_f', prize: 24, ai: 1,
    party: [m('birikura', 28), m('umimou', 28), m('sumougaeru', 29)],
    intro: 'きょうの うみは ごきげんね！\nわたしも ごきげんよ！ しょうぶ！',
    lose: 'ごきげん ななめに なっちゃった。',
    after: 'ビリクラに さされると しびれるの。\nまひなおしを わすれずにね。',
  },
  {
    id: 'sr5_swim3', cls: 'うみのこ', name: 'ナミオ', sprite: 'swimmer_m', prize: 24, ai: 1,
    party: [m('ikariika', 30)],
    intro: 'いかりを おろして まってたぜ！',
    lose: 'いかりごと ながされた〜！',
    after: 'しずかな うみの そこには\nもっと つよい モンスターが いるらしいよ。',
  },
  {
    id: 'sr5_sailor', cls: 'ふなびと', name: 'ゴロウ', sprite: 'sailor', prize: 40, ai: 1,
    party: [m('sumougaeru', 29), m('ikariika', 30)],
    intro: 'こじまで ひとやすみ してたら\nいい あいてが きたもんだ！',
    lose: 'ざぶーん！ まけた まけた！',
    after: 'ミナトの ふねが とまってる あいだは\nこうして しまで ひなたぼっこさ。',
  },
  {
    id: 'sr5_fisher', cls: 'つりずき', name: 'ハマジ', sprite: 'fisher', prize: 32, ai: 1,
    party: [m('sansho', 29), m('hanzaki', 31)],
    intro: 'つりざおに ビビッと きた！\n……と おもったら トレーナーか！',
    lose: 'きょうは ボウズだ……',
    after: 'くさむらの まんなかに だれかの\nおとしものが あったぞ。',
  },

  // ───────── シオサイ島 ─────────
  {
    id: 'shiosai_1', cls: 'うみのこ', name: 'タイヨウ', sprite: 'swimmer_m', prize: 24, ai: 1,
    party: [m('horafuki', 30), m('umimou', 30)],
    intro: 'すなはまの おうさまは おれだ！\nかんむりは すなで できてるけどな！',
    lose: 'かんむりが くずれた……',
    after: 'ホラフキの いうことは\nだいたい おおげさなんだ。',
  },
  {
    id: 'shiosai_2', cls: 'おしゃまさん', name: 'サンゴ', sprite: 'lass', prize: 20, ai: 1,
    party: [m('pachibi', 30), m('watagumo', 30)],
    intro: 'ひやけどめ ぬった？\nぬってないなら しょうぶで あつく なろう！',
    lose: 'あつく なりすぎちゃった……',
    after: 'ナギサさんって すっごく きれいなの。\nわたしの あこがれ！',
  },

  // ───────── 試練5（みず） ─────────
  {
    id: 'trial5_1', cls: 'もぐりて', name: 'ウミジ', sprite: 'swimmer_m', prize: 32, ai: 1,
    party: [m('umimou', 30), m('gangaze', 31)],
    intro: 'うずしおの しれんへ ようこそ！\nまずは ぼくと ひと およぎ！',
    lose: 'みずを のんじゃった……',
    after: 'うずしおは べつの プールへ つながってるんだ。\nどれが ただしいか ためして みて！',
  },
  {
    id: 'trial5_2', cls: 'うみのこ', name: 'シズク', sprite: 'swimmer_f', prize: 24, ai: 1,
    party: [m('birikura', 30), m('dengasa', 31)],
    intro: 'ここまで きたのね！\nでも ここは いきどまりかもよ？',
    lose: 'ぷくぷく……',
    after: 'この プールの うずしおは ふたつ。\nひとつは もどされちゃうの。',
  },
  {
    id: 'trial5_3', cls: 'もぐりて', name: 'カジキ', sprite: 'swimmer_m', prize: 32, ai: 1,
    party: [m('sumougaeru', 31), m('ikariika', 31)],
    intro: 'ナギサさんの まえに\nおれの なみを こえて みな！',
    lose: 'なみに のまれた……',
    after: 'ナギサさんは しおの ながれを\nよむ めいじんなんだ。',
  },
  {
    ...LEADER, id: 'leader_nagisa', name: 'ナギサ', sprite: 'nagisa', items: ['drop_l', 'drop_l'],
    party: [
      m('sangohime', 32, ['yumeiro_hikari', 'uzumaki_hadou', 'shimokaze', 'yurikago_uta']),
      m('ikariika', 33, ['sakamaku_taki', 'giragira_tsubasa', 'yamiyo_tsume', 'kachikochi_body']),
      m('shiokaze', 34, ['shiokara_nami', 'ryuu_tameiki', 'shimikomu_reiki', 'isami_mai'], 'full_berry'),
    ],
    intro: 'しずかな うみほど ふかく つよいの。\nさあ、 おしよせる なみを うけとめて。',
    lose: '……みごとね。 しおが みちたわ。',
    after: 'うみは いつでも あなたの みかたよ。',
  },

  // ───────── 6ばんすいどう ─────────
  {
    id: 'sr6_sailor', cls: 'ふなびと', name: 'イソベ', sprite: 'sailor', prize: 40, ai: 1,
    party: [m('ikariika', 34), m('hanzaki', 34)],
    intro: 'ホムラじまの ほうから けむりが\nあがってる。 ……その まえに しょうぶだ！',
    lose: 'けむりに まかれた きぶんだ。',
    after: 'ホムラじまの かざんに あやしい れんちゅうが\nはいって いくのを みたんだよ。',
  },
  {
    id: 'sr6_swim1', cls: 'うみのこ', name: 'ルリ', sprite: 'swimmer_f', prize: 24, ai: 1,
    party: [m('dengasa', 33), m('sangohime', 34)],
    intro: 'サンゴの いろって すてきでしょ？\nみとれてる あいだに こうげきよ！',
    lose: 'みとれてたのは わたしの ほう……',
    after: 'きたの ユキミじまは いちねんじゅう ゆき。\nあったかい かっこうで いってね。',
  },
  {
    id: 'sr6_swim2', cls: 'うみのこ', name: 'ハヤト', sprite: 'swimmer_m', prize: 24, ai: 1,
    party: [m('tsurugiuo', 34), m('gangaze', 34)],
    intro: 'うみの うえでは おれが いちばん はやい！',
    lose: 'はやすぎて じぶんが まけた……',
    after: 'ツルギウオの つのは するどいぞ。\nさわるなよ。',
  },
  {
    id: 'sr6_fisher', cls: 'つりずき', name: 'オキタ', sprite: 'fisher', prize: 32, ai: 1,
    party: [m('sansho', 33), m('hanzaki', 34), m('yamianko', 35)],
    intro: 'ふかい うみから へんな のが つれたんだ。\nみて くれよ！',
    lose: 'ふかい ためいきが でるなあ。',
    after: 'うみの そこの くらい ところには\nひかる ちょうちんの モンスターが いるんだ。',
  },
  {
    id: 'sr6_mystic', cls: 'うらないし', name: 'ミサキ', sprite: 'mystic', prize: 48, ai: 2,
    party: [m('tsukimidango', 35), m('fuuriri', 35)],
    intro: 'きりの しまで まって いました。\nあなたの みらいを うらなって あげましょう。',
    lose: '……みえなかった みらいね。',
    after: 'あなたには ほのおと こおり、 ふたつの しまの\nえんが みえます。 どちらも だいじに。',
  },
  {
    id: 'sr6_ace', cls: 'うでききトレーナー', name: 'ソウマ', sprite: 'ace_m', prize: 60, ai: 2, items: ['drop_l'],
    party: [m('hagoromo', 36), m('naridaiko', 36), m('maruuroko', 37, undefined, 'bite_berry')],
    intro: 'しまを わたり あるく トレーナーか。\nその うでまえ、 ためさせて もらう！',
    lose: '……いい なみに のってるな。',
    after: 'ホムラの しれんは ほのお。\nみずと じめんの わざを そろえて いけ。',
  },

  // ───────── ホムラ島 ─────────
  {
    id: 'homura_hiker', cls: 'やまあるき', name: 'カザン', sprite: 'hiker', prize: 36, ai: 1,
    party: [m('okibi', 34), m('maruuroko', 35)],
    intro: 'かざんの はいを ふみしめて あるく！\nあつい やまの しょうぶだ！',
    lose: 'あつすぎて ばてた……',
    after: 'かざんの ちかくの ほらあなに\nヨイヤミだんが すみついて しまった。',
  },
  {
    id: 'homura_sci', cls: 'けんきゅうしゃ', name: 'ヒムロ', sprite: 'scientist', prize: 48, ai: 2,
    party: [m('yunohana', 35), m('torokkon', 35)],
    intro: 'かざんの ちょうさ ちゅうだ。\nきみの モンスターも しらべさせて くれ！',
    lose: 'データが たりなかった……',
    after: 'かざんが あばれているのは しぜんの せい じゃない。\nなにかが ちからを すいあげて いるんだ。',
  },

  // ───────── 火山の基地 ─────────
  {
    ...GRUNT, id: 'base_grunt1', name: 'もんばん', sprite: 'grunt_m',
    party: [m('kaitou', 34), m('uwabami', 34)],
    intro: 'ここは ヨイヤミだんの ひみつきち！\nかんけい しゃは …… おまえ ちがうな！',
    lose: 'もんばん しっかく……',
    after: 'あいことばを しらなきゃ\nおくへは すすめないぜ！',
  },
  {
    ...GRUNT, id: 'base_grunt2', name: 'あついの にがて', sprite: 'grunt_f',
    party: [m('ayatori', 34), m('dokugasa', 35)],
    intro: 'あつい！ あつすぎる！\nイライラするから しょうぶ！',
    lose: 'もっと あつく なった……',
    after: 'あいことばは メモに かいて あるわ。\nわたし わすれっぽいから。',
  },
  {
    ...GRUNT, id: 'base_grunt3', name: 'みまわり', sprite: 'grunt_m',
    party: [m('hauchiwa', 35), m('sumikoro', 34)],
    intro: 'みまわり ちゅうに しんにゅうしゃ はっけん！',
    lose: 'みまわり しっぱい……',
    after: 'シグレの あねごは うえの かいだ。\nあねごは こわいぞ〜。',
  },
  {
    id: 'base_sci', cls: 'けんきゅうしゃ', name: 'ヨミ', sprite: 'scientist', prize: 48, ai: 2,
    bgm: 'villain_battle', eyeBgm: 'hq',
    party: [m('torokkon', 35), m('kiraseki', 35), m('yunohana', 35)],
    intro: 'いしの ちからで かざんの ねつを すいあげる。\nじゃまは させないよ！',
    lose: 'じっけん しっぱいだ……',
    after: 'あの あおい いしは ちからを ためこむ。\nユウナギさまは それを あつめて いるのさ。',
  },
  {
    ...GRUNT, id: 'base_grunt4', name: 'ごえい', sprite: 'grunt_f',
    party: [m('kaitou', 35), m('okibi', 35)],
    intro: 'あねごの もとへは いかせないわ！',
    lose: 'あねご、 ごめんなさい……',
    after: 'シグレの あねごは あめの ひが すきなの。\nかざんは にがてらしいけど。',
  },
  {
    id: 'shigure1', cls: 'ヨイヤミだん かんぶ', name: 'シグレ', sprite: 'shigure', prize: 80, ai: 2,
    bgm: 'villain_battle', eyeBgm: 'hq', items: ['drop_l'],
    party: [
      m('koumorigasa', 35, ['obake_dama', 'kogarashi_yaiba', 'yuragi_nenpa', 'madowashi_akari']),
      m('dengasa', 35, ['jiwajiwa_dokueki', 'inazuma_gaeri', 'fushigina_katamari', 'shibire_nami']),
      m('yamianko', 36, ['sakamaku_taki', 'itadaki_attack', 'tsumetai_genkotsu', 'amagumo_inori'], 'full_berry'),
    ],
    intro: 'かさを ひらく じかんね。',
    lose: '……あめが やんだわ。',
    after: '……。',
  },

  // ───────── 試練6（ほのお） ─────────
  {
    id: 'trial6_1', cls: 'かじや', name: 'テツオ', sprite: 'worker', prize: 44, ai: 1,
    party: [m('hikeri', 35), m('kuwamogu', 35)],
    intro: 'カン！ カン！ きたえた うでを みせてやる！',
    lose: 'うちすぎて まがっちまった……',
    after: 'ひの ともしかたは いりぐちの\nいしぶみに かいて あるぜ。',
  },
  {
    id: 'trial6_2', cls: 'かじや', name: 'ハガネ', sprite: 'worker', prize: 44, ai: 1,
    party: [m('torokkon', 35), m('okibi', 36)],
    intro: 'ふいごを ふく みたいに\nいきおい よく いくぜ！',
    lose: 'ひが きえちまった……',
    after: 'ひは ひがしから のぼって にしへ しずむ。\nあたりまえの ことが だいじなのさ。',
  },
  {
    id: 'trial6_3', cls: 'ひまつりの おどりこ', name: 'ホノカ', sprite: 'lass', prize: 36, ai: 1,
    party: [m('pachibi', 34), m('tamahanabi', 36)],
    intro: 'ひまつりの おどり、 みて いって！\nそれっ、 ひの こ まい！',
    lose: 'ステップを まちがえちゃった！',
    after: 'さいごの ひは まんなかの ひばちよ。\nこころを こめて ともしてね。',
  },
  {
    ...LEADER, id: 'leader_kagari', name: 'カガリ', sprite: 'kagari', items: ['drop_l', 'drop_l'],
    party: [
      m('okibi', 37, ['houseki_beam', 'homura_ibuki', 'doronko_tackle', 'ukiishi_wana']),
      m('tamahanabi', 37, ['hinotama_shot', 'yumeiro_hikari', 'inazuma_gaeri', 'tsukiyo_iyashi']),
      m('hikeri', 38, ['hidaruma_tackle', 'ikitsugi_punch', 'ishikoro_nage', 'isami_mai']),
      m('yuagari', 39, ['homura_ibuki', 'hayate_gotoku', 'kururin_turn', 'ohisama_inori'], 'full_berry'),
    ],
    intro: 'てつは あつい うちに うて！\nおまえの こころも きたえて やる！',
    lose: 'みごとな きたえっぷりだ！',
    after: 'その あかしは おまえの ほのおだ。',
  },

  // ───────── ユキミ島 ─────────
  {
    id: 'yukimi_skier1', cls: 'ゆきやまびと', name: 'シュプール', sprite: 'skier', prize: 40, ai: 1,
    party: [m('shimozaru', 36), m('ginyoku', 37)],
    intro: 'しゅーっと すべって しょうぶ！\nとまりかたは まだ れんしゅう ちゅう！',
    lose: 'とまれない〜！',
    after: 'ゆきの くさむらには\nさむさに つよい モンスターが いるよ。',
  },
  {
    id: 'yukimi_skier2', cls: 'ゆきやまびと', name: 'コナユキ', sprite: 'skier', prize: 40, ai: 1,
    party: [m('fukumochi', 36), m('mizoreko', 36), m('tsuraragi', 37)],
    intro: 'こなゆきみたいに さらさら\nかって みせるわ！',
    lose: 'とけちゃった……',
    after: 'ミゾレコに こおりのいしを みせると\nおおよろこびするんですって。',
  },
  {
    id: 'yukimi_oldman', cls: 'ごいんきょ', name: 'ユキジ', sprite: 'oldman', prize: 40, ai: 1,
    party: [m('nebukuro', 37), m('kamakuran', 38)],
    intro: 'ほっほ、 わかいの。 さむさしのぎに\nひとつ しょうぶと いこうかの。',
    lose: 'からだが ぽかぽか してきたわい。',
    after: 'がけの うえの もりには ぎんいろの しかが\nすむと いう。 ほらあなの おくから いけるぞい。',
  },
  {
    id: 'yukimi_ace', cls: 'うでききトレーナー', name: 'シラネ', sprite: 'ace_f', prize: 60, ai: 2, items: ['drop_l'],
    party: [m('kamakuran', 38), m('ginyoku', 39), m('fubukimashira', 40, undefined, 'clear_berry')],
    intro: 'ふぶきの なかで きたえた わたしの なかま。\nあなたに こえられる？',
    lose: '……こおりが とけるほど あつい たたかいね。',
    after: 'こおりは ほのおに よわい。 でも\nこおりの こころは なかなか とけないわよ。',
  },
];
