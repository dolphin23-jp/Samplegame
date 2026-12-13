/**
 * 2 章のトレーナー（4ばんどうろ・ミナト・5/6ばんすいどう・シオサイ・ホムラ・ユキミ）。
 * 肩書きと賞金は docs/WORLD.md §5。オリジナルの肩書き: でんきやさん・はつめいか・もぐりて・かじや・ひまつりの おどりこ。
 */
import type { TrainerDef, TrainerMon } from '../types';
import { b } from './build';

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
    party: [m('pettan', 31), m('watagumo', 32)],
    intro: 'カネヤマから きたの？ どろんこじゃない！\nわたしの モンスターで おせんたく して あげる！',
    lose: 'もう！ ふくが よごれちゃった！',
    after: 'かわの みずで てを あらって いこうっと。',
  },
  {
    id: 'r4_hiker', cls: 'やまあるき', name: 'イワオ', sprite: 'hiker', prize: 36, ai: 1,
    party: [m('kuwamogu', 32), m('urokoro', 32), m('kiraseki', 33)],
    intro: 'やまを おりて かわを たどる！\nこれぞ やまあるきの ほんかいだ！',
    lose: 'ふもとまで ころげおちた きぶんだ……',
    after: 'だんさは とびおりる ことしか できん。\nもどる みちを よく みて あるくんだぞ。',
  },
  {
    id: 'r4_fisher', cls: 'つりずき', name: 'ゲンタ', sprite: 'fisher', prize: 32, ai: 1,
    party: [m('sumougaeru', 32), m('hanzaki', 33), m('hanzaki', 34)],
    intro: 'しーっ！ さかなが にげる！\n……おわびに しょうぶだ！',
    lose: 'つれた のは ぼうしだけ……',
    after: 'この かわには みずの モンスターが いっぱいだ。\nボードが あれば あえるんだがなあ。',
  },
  {
    id: 'r4_boy', cls: 'げんきっこ', name: 'ソウタ', sprite: 'boy', prize: 16, ai: 1,
    party: [m('horewan', 33), m('nebukuro', 33)],
    intro: 'はしを わたったら しょうぶ！\nそれが この みちの ルールだよ！',
    lose: 'ルールを かえたく なってきた……',
    after: 'きのう きめた ルールなんだ。 えへへ。',
  },
  {
    id: 'r4_bugkid', cls: 'むしあつめ', name: 'ケンタ', sprite: 'bugkid', prize: 16, ai: 1,
    party: [m('yagori', 32), m('hikarimai', 33), m('kamakenpou', 33)],
    intro: 'しーっ！ ぼくの おきにいりの\nくさむらなんだ。 あらさないでよ！',
    lose: 'あーあ、 むしが にげちゃった。',
    after: 'だんさを とびおりれば みちに すぐ もどれるよ。',
  },
  {
    id: 'r4_ace', cls: 'うでききトレーナー', name: 'アヤメ', sprite: 'ace_f', prize: 60, ai: 2,
    party: [
      b('watagumo', 35, 'ひかえめ', 'c85 s85', ['yumeiro_hikari', 'nekko_suiage', 'niwa_kodama', 'tsukiyo_iyashi'], 'bite_berry', 'misty_surge'),
      b('sumougaeru', 35, 'いじっぱり', 'a85 s85', ['kitae_naoshi', 'sakamaku_taki', 'chonchon_geri', 'shibuki_dash'], 'power_band', 'guts'),
      b('hikarimai', 36, 'おくびょう', 'c85 s85', ['habataki_mai', 'inazuma_gaeri', 'yurayura_kousen', 'kogarashi_yaiba'], 'full_berry', 'tinted_lens'),
    ],
    items: ['drop_m'],
    intro: 'ミナトしに いくなら わたしを こえて いきなさい。\nしれんの ぬしは わたしより つよいわよ。',
    lose: '……あなた、 ほんものね。',
    after: 'ライカの でんきには じめんタイプが よく きくわ。\nでも ひこうタイプには ちゅうい してね。',
  },
  {
    ...RIVAL2, id: 'rival2_a',
    party: [
      b('kazamidori', 34, 'ようき', 'a85 s85', ['isami_mai', 'hayate_gotoku', 'hirari_giri', 'tetsukabuto_zutsuki'], 'crit_lens', 'super_luck'),
      b('kuwamogu', 34, 'いじっぱり', 'a85 s85', ['igaiga_baramaki', 'guruguru_drill', 'tetsukabuto_zutsuki', 'hayate_gotoku'], 'power_band', 'tough_claws'),
      b('sumougaeru', 35, 'いじっぱり', 'a85 s85', ['kitae_naoshi', 'sakamaku_taki', 'chonchon_geri', 'shibuki_dash'], 'bite_berry', 'guts'),
      b('hibanagiri', 36, 'いじっぱり', 'a85 s85', ['isami_mai', 'kaen_kobushi', 'tetsukabuto_zutsuki', 'ikitsugi_punch'], 'full_berry', 'blaze'),
    ],
  },
  {
    ...RIVAL2, id: 'rival2_b',
    party: [
      b('kazamidori', 35, 'ようき', 'a85 s85', ['isami_mai', 'hayate_gotoku', 'hirari_giri', 'tetsukabuto_zutsuki'], 'crit_lens', 'super_luck'),
      b('kuwamogu', 35, 'いじっぱり', 'a85 s85', ['igaiga_baramaki', 'guruguru_drill', 'tetsukabuto_zutsuki', 'hayate_gotoku'], 'power_band', 'tough_claws'),
      b('kiraseki', 36, 'いじっぱり', 'h85 a85', ['ukiishi_wana', 'iwa_ori', 'biribiri_punch', 'yasegaman'], 'bite_berry', 'sturdy'),
      b('narukamo', 37, 'ひかえめ', 'c85 s85', ['amagumo_inori', 'shiokara_nami', 'inazuma_gaeri', 'uzumaki_hadou'], 'full_berry', 'swift_swim'),
    ],
  },
  {
    ...RIVAL2, id: 'rival2_c',
    party: [
      b('kazamidori', 37, 'ようき', 'a85 s85', ['isami_mai', 'hayate_gotoku', 'hirari_giri', 'tetsukabuto_zutsuki'], 'crit_lens', 'super_luck'),
      b('kuwamogu', 37, 'いじっぱり', 'a85 s85', ['igaiga_baramaki', 'guruguru_drill', 'tetsukabuto_zutsuki', 'hayate_gotoku'], 'power_band', 'tough_claws'),
      b('hikarimai', 38, 'おくびょう', 'c85 s85', ['habataki_mai', 'inazuma_gaeri', 'yurayura_kousen', 'kogarashi_yaiba'], 'bite_berry', 'tinted_lens'),
      b('kiraseki', 37, 'いじっぱり', 'h85 a85', ['ukiishi_wana', 'iwa_ori', 'biribiri_punch', 'yasegaman'], 'clear_berry', 'sturdy'),
      b('oobake', 39, 'いじっぱり', 'a85 s85', ['suitori_tane', 'donguri_hou', 'dashinuki_attack', 'isami_mai'], 'full_berry', 'prankster'),
    ],
  },

  // ───────── ミナト市・そうこ ─────────
  {
    ...GRUNT, id: 'minato_grunt', name: 'みはり', sprite: 'grunt_m',
    party: [m('kaitou', 36), m('uwabami', 36)],
    intro: 'おい ガキ！ この さきの そうこは\nヨイヤミだんの かしきりだ！',
    lose: 'みはり しっぱい……',
    after: 'なかには かんぶの ツムジさまが いるんだ。\nおまえなんか ふきとばされちまえ！',
  },
  {
    ...GRUNT, id: 'wh_grunt1', name: 'くらばん', sprite: 'grunt_f',
    party: [m('hauchiwa', 35), m('dokugasa', 36)],
    intro: 'にもつの かげから こんにちは！\nヨイヤミだんの しのびあしよ！',
    lose: 'あしおとで ばれてたかしら……',
    after: 'あおく ひかる いしを さがしてたの。\nなんに つかうかは しらないわ。',
  },
  {
    ...GRUNT, id: 'wh_grunt2', name: 'にもつがかり', sprite: 'grunt_m',
    party: [m('kaitou', 37), m('uwabami', 37)],
    intro: 'はこ はこび ばっかりで\nうでが なまってたんだ！ ちょうど いい！',
    lose: 'うでが…… なまってた……',
    after: 'ツムジさまは かぜみたいに\nにげあしが はやいんだ。',
  },
  {
    id: 'tsumuji1', cls: 'ヨイヤミだん かんぶ', name: 'ツムジ', sprite: 'tsumuji', prize: 80, ai: 2,
    bgm: 'villain_battle', eyeBgm: 'hq', items: ['drop_m'],
    party: [
      b('kazamidori', 40, 'ようき', 'a170 s170', ['soyokaze_march', 'hayate_gotoku', 'hirari_giri', 'tetsukabuto_zutsuki'], 'crit_lens', 'super_luck'),
      b('hauchiwa', 40, 'いじっぱり', 'a170 s170', ['sakatedori', 'kirimomi_kuchibashi', 'dosshiri_press', 'isami_mai'], 'bite_berry', 'moxie'),
      b('yakkodako', 41, 'ようき', 'a170 s170', ['zenryoku_randa', 'sora_circus', 'shunkan_jab', 'kitae_naoshi'], 'full_berry', 'inner_focus'),
    ],
    intro: 'つむじかぜで ふきとばして やるよ！',
    lose: 'ひゅ〜…… こりゃ まいった。',
    after: 'ひゅ〜♪',
  },

  // ───────── 試練4（でんき） ─────────
  {
    id: 'trial4_1', cls: 'でんきやさん', name: 'デンジ', sprite: 'worker', prize: 40, ai: 1,
    party: [m('naridaiko', 38), m('hikarimai', 38)],
    intro: 'でんきこうじ ちゅう！\n……じゃなくて しょうぶ ちゅう！',
    lose: 'ショート しちゃった……',
    after: 'スイッチを ふむと ゲートが いれかわるんだ。\nじゅんばんを よく かんがえて！',
  },
  {
    id: 'trial4_2', cls: 'はつめいか', name: 'ヒラメキ', sprite: 'scientist', prize: 48, ai: 2,
    party: [m('birisuzume', 37), m('naridaiko', 38)],
    intro: 'わたしの はつめいした さくせんを\nみせて あげよう！',
    lose: 'けいさんちがいだ……！',
    after: 'ライカさんは この まちいちばんの\nはつめいかでも あるのさ。',
  },
  {
    id: 'trial4_3', cls: 'でんきやさん', name: 'ビリー', sprite: 'worker', prize: 40, ai: 1,
    party: [m('dengasa', 39), m('naridaiko', 39)],
    intro: 'ライカさんの ところへは いかせないよ！',
    lose: 'ビリッと きた……！',
    after: 'もう ひとつ スイッチを ふめば\nうえへの ゲートが あくよ。',
  },
  {
    ...LEADER, id: 'leader_raika', name: 'ライカ', sprite: 'raika', items: ['drop_m', 'drop_m'],
    party: [
      b('birisuzume', 41, 'おくびょう', 'c170 s170', ['inazuma_niwa', 'ikazuchi_ya', 'kogarashi_yaiba', 'soyokaze_march'], 'niwa_stake', 'static'),
      b('naridaiko', 42, 'いじっぱり', 'a170 s170', ['raikou_tosshin', 'dosshiri_press', 'shunkan_jab', 'kitae_naoshi'], 'power_band', 'electric_surge'),
      b('hikarimai', 42, 'おくびょう', 'c170 s170', ['habataki_mai', 'ikazuchi_ya', 'yurayura_kousen', 'kogarashi_yaiba'], 'charm_electric', 'tinted_lens'),
      b('toudaimori', 43, 'ひかえめ', 'h170 c170', ['inazuma_niwa', 'ikazuchi_ya', 'giniro_beam', 'fushigina_katamari'], 'full_berry', 'analytic'),
    ],
    intro: 'ビリビリ しびれる しょうぶに しよう！',
    lose: 'まいった！ きみの ひらめき、 すごいね！',
    after: 'ボードの ちょうしは どう？',
  },

  // ───────── 5ばんすいどう ─────────
  {
    id: 'sr5_swim1', cls: 'うみのこ', name: 'カイト', sprite: 'swimmer_m', prize: 24, ai: 1,
    party: [m('sangohime', 40), m('gangaze', 41)],
    intro: 'ボードなんて ずるいぞ！\nうみは じぶんの うでで およぐんだ！',
    lose: 'うでが つった……',
    after: 'シオサイじまは ひがしだよ。\nとうだいが めじるしさ。',
  },
  {
    id: 'sr5_swim2', cls: 'うみのこ', name: 'マリン', sprite: 'swimmer_f', prize: 24, ai: 1,
    party: [m('dengasa', 40), m('sangohime', 40), m('sumougaeru', 41)],
    intro: 'きょうの うみは ごきげんね！\nわたしも ごきげんよ！ しょうぶ！',
    lose: 'ごきげん ななめに なっちゃった。',
    after: 'ビリクラに さされると しびれるの。\nまひなおしを わすれずにね。',
  },
  {
    id: 'sr5_swim3', cls: 'うみのこ', name: 'ナミオ', sprite: 'swimmer_m', prize: 24, ai: 1,
    party: [m('ikariika', 42)],
    intro: 'いかりを おろして まってたぜ！',
    lose: 'いかりごと ながされた〜！',
    after: 'しずかな うみの そこには\nもっと つよい モンスターが いるらしいよ。',
  },
  {
    id: 'sr5_sailor', cls: 'ふなびと', name: 'ゴロウ', sprite: 'sailor', prize: 40, ai: 1,
    party: [m('sumougaeru', 41), m('ikariika', 42)],
    intro: 'こじまで ひとやすみ してたら\nいい あいてが きたもんだ！',
    lose: 'ざぶーん！ まけた まけた！',
    after: 'ミナトの ふねが とまってる あいだは\nこうして しまで ひなたぼっこさ。',
  },
  {
    id: 'sr5_fisher', cls: 'つりずき', name: 'ハマジ', sprite: 'fisher', prize: 32, ai: 1,
    party: [m('hanzaki', 40), m('hanzaki', 42)],
    intro: 'つりざおに ビビッと きた！\n……と おもったら トレーナーか！',
    lose: 'きょうは ボウズだ……',
    after: 'くさむらの まんなかに だれかの\nおとしものが あったぞ。',
  },

  // ───────── シオサイ島 ─────────
  {
    id: 'shiosai_1', cls: 'うみのこ', name: 'タイヨウ', sprite: 'swimmer_m', prize: 24, ai: 1,
    party: [m('horafuki', 42), m('sangohime', 42)],
    intro: 'すなはまの おうさまは おれだ！\nかんむりは すなで できてるけどな！',
    lose: 'かんむりが くずれた……',
    after: 'ホラフキの いうことは\nだいたい おおげさなんだ。',
  },
  {
    id: 'shiosai_2', cls: 'おしゃまさん', name: 'サンゴ', sprite: 'lass', prize: 20, ai: 1,
    party: [m('tamahanabi', 43), m('watagumo', 43)],
    intro: 'ひやけどめ ぬった？\nぬってないなら しょうぶで あつく なろう！',
    lose: 'あつく なりすぎちゃった……',
    after: 'ナギサさんって すっごく きれいなの。\nわたしの あこがれ！',
  },

  // ───────── 試練5（みず） ─────────
  {
    id: 'trial5_1', cls: 'もぐりて', name: 'ウミジ', sprite: 'swimmer_m', prize: 32, ai: 1,
    party: [m('sangohime', 42), m('gangaze', 43)],
    intro: 'うずしおの しれんへ ようこそ！\nまずは ぼくと ひと およぎ！',
    lose: 'みずを のんじゃった……',
    after: 'うずしおは べつの プールへ つながってるんだ。\nどれが ただしいか ためして みて！',
  },
  {
    id: 'trial5_2', cls: 'うみのこ', name: 'シズク', sprite: 'swimmer_f', prize: 24, ai: 1,
    party: [m('dengasa', 42), m('dengasa', 43)],
    intro: 'ここまで きたのね！\nでも ここは いきどまりかもよ？',
    lose: 'ぷくぷく……',
    after: 'この プールの うずしおは ふたつ。\nひとつは もどされちゃうの。',
  },
  {
    id: 'trial5_3', cls: 'もぐりて', name: 'カジキ', sprite: 'swimmer_m', prize: 32, ai: 1,
    party: [m('sumougaeru', 44), m('ikariika', 44)],
    intro: 'ナギサさんの まえに\nおれの なみを こえて みな！',
    lose: 'なみに のまれた……',
    after: 'ナギサさんは しおの ながれを\nよむ めいじんなんだ。',
  },
  {
    ...LEADER, id: 'leader_nagisa', name: 'ナギサ', sprite: 'nagisa', items: ['drop_l', 'drop_l'],
    party: [
      b('ikariika', 45, 'いじっぱり', 'h252 a252 d4', ['amagumo_inori', 'mizukiri_yaiba', 'kururin_turn', 'giragira_tsubasa'], 'amaoto_rock', 'clear_body'),
      b('sangohime', 44, 'ひかえめ', 'h252 c252 d4', ['oonami_zabun', 'yumeiro_hikari', 'reiki_beam', 'yurikago_uta'], 'moss', 'hydration'),
      b('shiokaze', 46, 'ひかえめ', 'h4 c252 s252', ['oonami_zabun', 'ryuu_todoroki', 'reiki_beam', 'amagumo_inori'], 'full_berry', 'swift_swim'),
    ],
    intro: 'しずかな うみほど ふかく つよいの。\nさあ、 おしよせる なみを うけとめて。',
    lose: '……みごとね。 しおが みちたわ。',
    after: 'うみは いつでも あなたの みかたよ。',
  },

  // ───────── 6ばんすいどう ─────────
  {
    id: 'sr6_sailor', cls: 'ふなびと', name: 'イソベ', sprite: 'sailor', prize: 40, ai: 1,
    party: [m('ikariika', 46), m('hanzaki', 46)],
    intro: 'ホムラじまの ほうから けむりが\nあがってる。 ……その まえに しょうぶだ！',
    lose: 'けむりに まかれた きぶんだ。',
    after: 'ホムラじまの かざんに あやしい れんちゅうが\nはいって いくのを みたんだよ。',
  },
  {
    id: 'sr6_swim1', cls: 'うみのこ', name: 'ルリ', sprite: 'swimmer_f', prize: 24, ai: 1,
    party: [m('dengasa', 45), m('sangohime', 46)],
    intro: 'サンゴの いろって すてきでしょ？\nみとれてる あいだに こうげきよ！',
    lose: 'みとれてたのは わたしの ほう……',
    after: 'きたの ユキミじまは いちねんじゅう ゆき。\nあったかい かっこうで いってね。',
  },
  {
    id: 'sr6_swim2', cls: 'うみのこ', name: 'ハヤト', sprite: 'swimmer_m', prize: 24, ai: 1,
    party: [m('tsurugiuo', 47), m('gangaze', 47)],
    intro: 'うみの うえでは おれが いちばん はやい！',
    lose: 'はやすぎて じぶんが まけた……',
    after: 'ツルギウオの つのは するどいぞ。\nさわるなよ。',
  },
  {
    id: 'sr6_fisher', cls: 'つりずき', name: 'オキタ', sprite: 'fisher', prize: 32, ai: 1,
    party: [m('hanzaki', 45), m('hanzaki', 46), m('yamianko', 47)],
    intro: 'ふかい うみから へんな のが つれたんだ。\nみて くれよ！',
    lose: 'ふかい ためいきが でるなあ。',
    after: 'うみの そこの くらい ところには\nひかる ちょうちんの モンスターが いるんだ。',
  },
  {
    id: 'sr6_mystic', cls: 'うらないし', name: 'ミサキ', sprite: 'mystic', prize: 48, ai: 2,
    party: [m('tsukimidango', 47), m('fuuriri', 47)],
    intro: 'きりの しまで まって いました。\nあなたの みらいを うらなって あげましょう。',
    lose: '……みえなかった みらいね。',
    after: 'あなたには ほのおと こおり、 ふたつの しまの\nえんが みえます。 どちらも だいじに。',
  },
  {
    id: 'sr6_ace', cls: 'うでききトレーナー', name: 'ソウマ', sprite: 'ace_m', prize: 60, ai: 2, items: ['drop_l'],
    party: [
      b('naridaiko', 47, 'いじっぱり', 'h252 a252 d4', ['raikou_tosshin', 'dosshiri_press', 'kitae_naoshi', 'shunkan_jab'], 'power_band', 'electric_surge'),
      b('hagoromo', 47, 'おくびょう', 'h4 c252 s252', ['komorebi_dama', 'kogarashi_yaiba', 'yurayura_kousen', 'nenne_kona'], 'wide_lens', 'chlorophyll'),
      b('maruuroko', 48, 'わんぱく', 'h252 b252 a4', ['igaiga_baramaki', 'ooyure', 'iwadama_rensha', 'tetsukabuto_zutsuki'], 'moss', 'sturdy'),
    ],
    intro: 'しまを わたり あるく トレーナーか。\nその うでまえ、 ためさせて もらう！',
    lose: '……いい なみに のってるな。',
    after: 'ホムラの しれんは ほのお。\nみずと じめんの わざを そろえて いけ。',
  },

  // ───────── ホムラ島 ─────────
  {
    id: 'homura_hiker', cls: 'やまあるき', name: 'カザン', sprite: 'hiker', prize: 36, ai: 1,
    party: [m('okibi', 47), m('maruuroko', 48)],
    intro: 'かざんの はいを ふみしめて あるく！\nあつい やまの しょうぶだ！',
    lose: 'あつすぎて ばてた……',
    after: 'かざんの ちかくの ほらあなに\nヨイヤミだんが すみついて しまった。',
  },
  {
    id: 'homura_sci', cls: 'けんきゅうしゃ', name: 'ヒムロ', sprite: 'scientist', prize: 48, ai: 2,
    party: [m('yunohana', 48), m('torokkon', 48)],
    intro: 'かざんの ちょうさ ちゅうだ。\nきみの モンスターも しらべさせて くれ！',
    lose: 'データが たりなかった……',
    after: 'かざんが あばれているのは しぜんの せい じゃない。\nなにかが ちからを すいあげて いるんだ。',
  },

  // ───────── 火山の基地 ─────────
  {
    ...GRUNT, id: 'base_grunt1', name: 'もんばん', sprite: 'grunt_m',
    party: [m('kaitou', 50), m('uwabami', 50)],
    intro: 'ここは ヨイヤミだんの ひみつきち！\nかんけい しゃは …… おまえ ちがうな！',
    lose: 'もんばん しっかく……',
    after: 'あいことばを しらなきゃ\nおくへは すすめないぜ！',
  },
  {
    ...GRUNT, id: 'base_grunt2', name: 'あついの にがて', sprite: 'grunt_f',
    party: [m('ayatori', 49), m('dokugasa', 50)],
    intro: 'あつい！ あつすぎる！\nイライラするから しょうぶ！',
    lose: 'もっと あつく なった……',
    after: 'あいことばは メモに かいて あるわ。\nわたし わすれっぽいから。',
  },
  {
    ...GRUNT, id: 'base_grunt3', name: 'みまわり', sprite: 'grunt_m',
    party: [m('hauchiwa', 50), m('okibi', 49)],
    intro: 'みまわり ちゅうに しんにゅうしゃ はっけん！',
    lose: 'みまわり しっぱい……',
    after: 'シグレの あねごは うえの かいだ。\nあねごは こわいぞ〜。',
  },
  {
    id: 'base_sci', cls: 'けんきゅうしゃ', name: 'ヨミ', sprite: 'scientist', prize: 48, ai: 2,
    bgm: 'villain_battle', eyeBgm: 'hq',
    party: [m('torokkon', 51), m('raiseki', 51), m('yunohana', 51)],
    intro: 'いしの ちからで かざんの ねつを すいあげる。\nじゃまは させないよ！',
    lose: 'じっけん しっぱいだ……',
    after: 'あの あおい いしは ちからを ためこむ。\nユウナギさまは それを あつめて いるのさ。',
  },
  {
    ...GRUNT, id: 'base_grunt4', name: 'ごえい', sprite: 'grunt_f',
    party: [m('kaitou', 51), m('okibi', 51)],
    intro: 'あねごの もとへは いかせないわ！',
    lose: 'あねご、 ごめんなさい……',
    after: 'シグレの あねごは あめの ひが すきなの。\nかざんは にがてらしいけど。',
  },
  {
    id: 'shigure1', cls: 'ヨイヤミだん かんぶ', name: 'シグレ', sprite: 'shigure', prize: 80, ai: 2,
    bgm: 'villain_battle', eyeBgm: 'hq', items: ['drop_l'],
    party: [
      b('koumorigasa', 55, 'おくびょう', 'h252 s252 d4', ['kagami_tobari', 'nijiiro_tobari', 'obake_dama', 'madowashi_akari'], 'long_clay', 'unaware'),
      b('gangaze', 54, 'いじっぱり', 'h252 a252 d4', ['amagumo_inori', 'sakamaku_taki', 'murasaki_hari', 'guruguru_drill'], 'spike_helmet', 'rough_skin'),
      b('dengasa', 55, 'ひかえめ', 'h252 c252 d4', ['inazuma_gaeri', 'ikazuchi_ya', 'jiwajiwa_dokueki', 'oonami_zabun'], 'battle_vest', 'volt_absorb'),
      b('yamianko', 56, 'いじっぱり', 'h4 a252 s252', ['amagumo_inori', 'mizukiri_yaiba', 'sakatedori', 'tsumetai_genkotsu'], 'full_berry', 'swift_swim'),
    ],
    intro: 'かさを ひらく じかんね。',
    lose: '……あめが やんだわ。',
    after: '……。',
  },

  // ───────── 試練6（ほのお） ─────────
  {
    id: 'trial6_1', cls: 'かじや', name: 'テツオ', sprite: 'worker', prize: 44, ai: 1,
    party: [m('hikeri', 52), m('kuwamogu', 52)],
    intro: 'カン！ カン！ きたえた うでを みせてやる！',
    lose: 'うちすぎて まがっちまった……',
    after: 'ひの ともしかたは いりぐちの\nいしぶみに かいて あるぜ。',
  },
  {
    id: 'trial6_2', cls: 'かじや', name: 'ハガネ', sprite: 'worker', prize: 44, ai: 1,
    party: [m('torokkon', 51), m('okibi', 52)],
    intro: 'ふいごを ふく みたいに\nいきおい よく いくぜ！',
    lose: 'ひが きえちまった……',
    after: 'ひは ひがしから のぼって にしへ しずむ。\nあたりまえの ことが だいじなのさ。',
  },
  {
    id: 'trial6_3', cls: 'ひまつりの おどりこ', name: 'ホノカ', sprite: 'lass', prize: 36, ai: 1,
    party: [m('tamahanabi', 50), m('tamahanabi', 52)],
    intro: 'ひまつりの おどり、 みて いって！\nそれっ、 ひの こ まい！',
    lose: 'ステップを まちがえちゃった！',
    after: 'さいごの ひは まんなかの ひばちよ。\nこころを こめて ともしてね。',
  },
  {
    ...LEADER, id: 'leader_kagari', name: 'カガリ', sprite: 'kagari', items: ['drop_l', 'drop_l'],
    party: [
      b('tamahanabi', 55, 'おくびょう', 'h4 c252 s252', ['ohisama_inori', 'homura_ibuki', 'yumeiro_hikari', 'ikazuchi_ya'], 'kagerou_rock', 'solar_power'),
      b('okibi', 55, 'ひかえめ', 'h252 c252 d4', ['ukiishi_wana', 'homura_ibuki', 'houseki_beam', 'daichi_unari'], 'moss', 'sturdy'),
      b('yunohana', 56, 'ひかえめ', 'h252 c252 d4', ['homura_ibuki', 'obake_dama', 'moudoku_shizuku', 'daichi_unari'], 'wide_lens', 'flash_fire'),
      b('hikeri', 56, 'ようき', 'h4 a252 s252', ['hidaruma_tackle', 'dosshiri_press', 'togari_iwa', 'shunkan_jab'], 'charm_fire', 'speed_boost'),
      b('yuagari', 57, 'おだやか', 'h252 d252 c4', ['homura_ibuki', 'oonami_zabun', 'hitoyasumi', 'ohisama_inori'], 'full_berry', 'thick_fat'),
    ],
    intro: 'てつは あつい うちに うて！\nおまえの こころも きたえて やる！',
    lose: 'みごとな きたえっぷりだ！',
    after: 'その あかしは おまえの ほのおだ。',
  },

  // ───────── ユキミ島 ─────────
  {
    id: 'yukimi_skier1', cls: 'ゆきやまびと', name: 'シュプール', sprite: 'skier', prize: 40, ai: 1,
    party: [m('fubukimashira', 53), m('ginyoku', 54)],
    intro: 'しゅーっと すべって しょうぶ！\nとまりかたは まだ れんしゅう ちゅう！',
    lose: 'とまれない〜！',
    after: 'ゆきの くさむらには\nさむさに つよい モンスターが いるよ。',
  },
  {
    id: 'yukimi_skier2', cls: 'ゆきやまびと', name: 'コナユキ', sprite: 'skier', prize: 40, ai: 1,
    party: [m('ginyoku', 53), m('mizoreko', 53), m('tsuraragi', 54)],
    intro: 'こなゆきみたいに さらさら\nかって みせるわ！',
    lose: 'とけちゃった……',
    after: 'ミゾレコに こおりのいしを みせると\nおおよろこびするんですって。',
  },
  {
    id: 'yukimi_oldman', cls: 'ごいんきょ', name: 'ユキジ', sprite: 'oldman', prize: 40, ai: 1,
    party: [m('nebukuro', 53), m('kamakuran', 54)],
    intro: 'ほっほ、 わかいの。 さむさしのぎに\nひとつ しょうぶと いこうかの。',
    lose: 'からだが ぽかぽか してきたわい。',
    after: 'がけの うえの もりには ぎんいろの しかが\nすむと いう。 ほらあなの おくから いけるぞい。',
  },
  {
    id: 'yukimi_ace', cls: 'うでききトレーナー', name: 'シラネ', sprite: 'ace_f', prize: 60, ai: 2, items: ['drop_l'],
    party: [
      b('ginyoku', 55, 'おくびょう', 'h4 c252 s252', ['yukigumo_inori', 'reiki_beam', 'kogarashi_yaiba', 'obake_dama'], 'yukimuro_rock', 'ice_body'),
      b('kamakuran', 54, 'ひかえめ', 'h252 c252 d4', ['yuki_ooarashi', 'homura_ibuki', 'daichi_unari', 'hitoyasumi'], 'charm_ice', 'thick_fat'),
      b('fubukimashira', 56, 'いじっぱり', 'h4 a252 s252', ['hyouga_otoshi', 'zenryoku_randa', 'subayai_tsurara', 'kitae_naoshi'], 'clear_berry', 'slush_rush'),
    ],
    intro: 'ふぶきの なかで きたえた わたしの なかま。\nあなたに こえられる？',
    lose: '……こおりが とけるほど あつい たたかいね。',
    after: 'こおりは ほのおに よわい。 でも\nこおりの こころは なかなか とけないわよ。',
  },
];
