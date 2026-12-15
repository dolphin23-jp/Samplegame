/**
 * よくある つまずき・でんしょう・しれん・しせつ の 手がき。
 * でんしょうの ことばは tests/mihateAudit.test.ts の LORE と おなじ（ばしょは collect.ts が 台本の 文から さがす）。
 */
import type { Faq, Section } from './types';

export const FAQ: Faq[] = [
  {
    q: 'つぎに どこへ いけば いいか わからない',
    a: ['メニューの「ちず」と「つぎの もくてき」を みてください。 せっていで「みちしるべ（やじるし）」を いれると、 いまの ばしょから もくてきの ばしょへの でぐちを がめんの はしで さします。', 'この ずかんの「つまったとき」に、 つぎの もくてき ぜんぶの てじゅんが あります。'],
  },
  {
    q: 'きりの なかで いりぐちに もどされる',
    a: ['まよいぎり・ながれずなは きまった みちから はずれると もどされます。 {item:harikobako}の はりが みちの つづく ほうを さします。 みちの むきは「しかけ」の ページの「データから つくった こたえ」に。', 'ものがたりの まえの きりは、 まだ ぬけられない ことが あります（ちずの ページに「ぬける みちが ない きり」と でる）。'],
  },
  {
    q: 'とげの しげみ・ひびの いわ・つた・ふかい みずで すすめない',
    a: ['みちを ひらく どうぐが いります。 とげ → {item:yabukiri}、 ひびの いわ → {item:iwawari}（あかし 4こ）、 つたの かべ → {item:yojinobori}（あかし 4こ）、 みず → {item:ukigu}（あかし 2こ）、 もぐれる ふち → {item:mogurimen}（あかし 6こ）、 とびだしだい → {item:kazauke}（あかし 6こ）、 やわらかい すな・ふかい ゆき → {item:norikura} に のる（あかし 1こ）。', 'どうぐは あかしを とった あと、 その しれんを でた ところで とどきます。'],
  },
  {
    q: 'ヨツツジの きたの もんを とおして もらえない',
    a: ['あかしを 6こ もって {map:yotsutsuji_branch}で いんちょうに あうと ゆるしが でます。'],
  },
  {
    q: 'しおで みちが ない・いけが ふかい',
    a: ['アシナミなど うみべは しおの みちひきで みちが かわります。 ひきしおは 6:00〜11:59 と 18:00〜23:59。 いこいのいえで「あさまで」「よるまで」やすむと じかんを すすめられます。 あめの ひは いちにちじゅう みちしお。'],
  },
  {
    q: 'うすい こおりの かわが わたれない',
    a: ['ネユキの うすい こおりは よると あさだけ こおります。 ひるは {item:ukigu}で みずの うえを いく。'],
  },
  {
    q: 'くらくて なにも みえない',
    a: ['ソコゾラの どうくつなどは けっしょうの ひを しらべて ともすと あかるく なります（「しかけ」の けっしょうの ひ）。'],
  },
  {
    q: 'しるべもりが つよすぎる',
    a: ['じゆうな じゅんばんの まくでは、 いどんだ ときの あかしの かずで しるべもりの てもちが かわります。 さきに いく ほど つよい。 トレーナーの ページで だんごとの てもちと もちものを みて、 タイプの あう モンスターを。', 'むずかしさ「ふつう」に すると トレーナーの レベルが さがり、 ボスの どりょくちも はんぶんに なります（あそびかたの ページ）。 「しんげき」では ボス・しれんで バッグの どうぐが つかえません。'],
  },
  {
    q: 'ダブルの トレーナーに ことわられる',
    a: ['ふたりぐみ（ダブルバトル）は たたかえる モンスターが 2ひき いないと しょうぶ して くれません。'],
  },
  {
    q: 'おかねが ない・カプセルが ない',
    a: ['ぜんめつ しても すこしの おかねは のこります。 カプセルが すくないと いこいのいえで 1にち 1かい もらえます（あそびかたの「おかねの きゅうさい」）。 やせいに かっても すこし もらえる。'],
  },
  {
    q: 'ある モンスターが みつからない',
    a: ['じかん・てんき・つりや みずの うえ・あかしの かずで でる ものが かわります。 ばしょの ページの「やせいの モンスター」の じょうけんと、 モンスター ずかんの「でるところ」を みてください。 ずかんの ちょうさレベル 1 で すむ ばしょが ちずに でます。'],
  },
  {
    q: 'ホシヨミ（うろつく モンスター）に にげられる',
    a: ['クリアの あと、 はれた よるに あらわれます。 さきに うごかれると にげて べつの ばしょへ。 けいじばんの「よぞらの うわさ」で その ひの ばしょが わかる。 にげた あとは ほかの はれた ばしょへ うつります。'],
  },
];

export const LORE: { n: number; title: string; where: string; phrase: string; map?: string }[] = [
  { n: 1, title: 'いしぶみ', where: 'ニイハリの ひろば', phrase: 'そらは ふたつ、 みちは ひとつ', map: 'niihari' },
  { n: 2, title: 'ふるい ちず①', where: 'しおかぜみちの いりえの こじま（うきぐ）', phrase: 'きたの うみに しまの てんが', map: 'sokusen1' },
  { n: 3, title: 'いしぶみ', where: 'モトイの げんてんせき', phrase: 'すべての ちずは ここから はじまる', map: 'motoi' },
  { n: 4, title: 'きろく', where: 'モトイ そくずいん 1かいの てんじ', phrase: 'きりの まもの が そらを さき' },
  { n: 5, title: 'いしぶみ', where: 'アシナミの しおみばしら', phrase: 'しおは うそを つかない' },
  { n: 6, title: 'にっし（たいいん 1）', map: 'takayuka_house1', where: 'いらい「みはりの にっし」を おえると りょうしの おかみが よみあげる', phrase: 'しまが うごく。 くいで とめよ と たいちょうは いう' },
  { n: 7, title: 'ふるい ちず②', where: 'タカユカ（ヒシの くすりごや）', phrase: 'きりの もん' },
  { n: 8, title: 'いしぶみ', where: 'ハテナシの いしの わ', phrase: 'かぜの とおりみち。 ひとは ふまず' },
  { n: 9, title: 'うた', where: 'ワダチ（よるの たきび）', phrase: 'そらから いしが ふった' },
  { n: 10, title: 'らくがき', where: 'べにの こうどう ちか1かい', phrase: 'べにの インクで そらを かく' },
  { n: 11, title: 'ふるい ちず③', where: 'ベニガラだに（ひがしの メサ）', phrase: 'きざみぐい' },
  { n: 12, title: 'いしぶみ', where: 'ヒトスジの わたし', phrase: 'かわは うみから やまへ' },
  { n: 13, title: 'ちょうめん', where: 'ヨツツジの いちば', phrase: 'しまの いしを うる やくそく' },
  { n: 14, title: 'にっし（たいいん 2）', where: 'うもれた かんそくじょ ちか', phrase: 'ぬしが なく' },
  { n: 15, title: 'ふるい ちず④', where: 'フイゴ（ヤスリの こうぼう）', phrase: 'きたを さす やじるしが ふたつ' },
  { n: 16, title: 'いしぶみ', where: 'ネユキの みずうみの オーロラの いし', phrase: 'ひかりの おびは そらの みちを さす' },
  { n: 17, title: 'にっし（くすりし）', where: 'シラカバ（せんだいの こや）', phrase: 'きりは きずを ふさぐ ほうたい' },
  { n: 18, title: 'へきが', where: 'ソコゾラ ちていこの そこ（もぐりめん）', phrase: 'ふたつの ぬしは むかいあい' },
  { n: 19, title: 'ふるい ちず⑤', where: 'ほしぞこの ほら', phrase: 'しまの ねは どれも うみの そこで' },
  { n: 20, title: 'いしぶみ', where: 'ノロシの のろしだいの どだい', phrase: 'ひを ともす' },
  { n: 21, title: 'にっし（たいいん 3）', where: 'ミシラズ（よるの しま）', phrase: 'ぬしを いしで おった' },
  { n: 22, title: 'うた', where: 'ミツケじま', phrase: 'みつけないで、 わたしたちを' },
  { n: 23, title: 'いしぶみ', where: 'きりの ね', phrase: 'やぶれた そらを つつむ もの' },
  { n: 24, title: 'ふるい ちず⑥', where: 'てんの いただき', phrase: 'ソラツギ' },
  { n: 25, title: 'にっし（のりて）', where: 'イタダキ（むらの ふるい いえ）', phrase: 'そらに ひびが はしった' },
  { n: 26, title: 'メモ', where: 'トオミじま', phrase: 'わたしは しょこで それを よんだ' },
  { n: 27, title: 'うらにっし①', where: 'ヨハクだん ほんきょ 3かい', phrase: 'わたしは そらが ほしかった' },
  { n: 28, title: 'うらにっし②', where: 'てんそくの とう きたの かい', phrase: 'ゆるされなくて いい' },
  { n: 29, title: 'ふういん きろく', where: 'モトイ ふうじ しょこ', phrase: 'いんの めいよの ため ふうずる' },
  { n: 30, title: 'ふるい ちず⑦（さいご）', where: 'てんそくの とう いちばん うえ', phrase: 'よはくは まだ みぬ もの の ため' },
  { n: 31, title: 'いしぶみ', where: 'くもの かよいじ（クリアご）', phrase: 'ふたつの そらの あいだに みち あり。 あるく もの が いる かぎり', map: 'kumo_kayoiji' },
];

export const AREA_NOTES: Record<string, string> = {
  'mihate:prologue': 'はじまりの むら。 ひがたの しるべぐいが ぬかれて います。',
  'mihate:motoi': 'そくずいんの まち。 いこいのいえ・みせ・けいじばん（たいりょうはっせい）・スミナワ ちずてん。',
  'mihate:hatenashi': 'だい1まく ひがし。 かぜと きりの くさはら。',
  'mihate:ashinami': 'だい1まく にし。 しおで みちが かわる しつげん。',
  'mihate:benigara': 'だい1まく みなみ。 だんと もんの あかい たに。',
  'mihate:yotsutsuji': 'だい2まくの まち。 いちばは ひがわり、 てあわせじょは しゅうがわり。',
  'mihate:noroshi': 'だい3まくの まち。 にしは ミシラズ、 ひがしは あまのふち。',
  'mihate:postgame': 'クリアご: くもの かよいじ と ソラツギちほう（なんねんも あと）。',
  'mihate:irai': 'いらいで いく ばしょ。',
  'trial:ch0': 'サトヤマ。 たびの はじまり。',
  'trial:ch1': 'しれん 1〜3。',
  'trial:ch2': 'しれん 4〜6。 うみを わたる。',
  'trial:ch3': 'しれん 7〜8 と てんくうの とう。',
};

/** しれん（あかし）ごとの ひとこと。leader の てもちは データから */
export const TRIALS: Record<string, { leader?: string; puzzle?: string; text?: string[] }> = {
  mb_wadachi: { leader: 'mh_leader_abumi', puzzle: '{pz:mh_trial_wadachi}' },
  mb_hishi: { leader: 'mh_leader_hishi', puzzle: '{pz:mh_trial_takayuka}' },
  mb_beni: { leader: 'mh_leader_hani', puzzle: 'がけのぼり（でし 3にん）' },
  mb_hari: { leader: 'mh_leader_yasuri', puzzle: '{pz:mh_trial_fuigo}' },
  mb_kooriana: { leader: 'mh_leader_zarame', puzzle: '{pz:mh_trial_shirakaba}' },
  mb_hoshizoko: { leader: 'mh_leader_yumeji', puzzle: '{pz:mh_trial_sokozora}' },
  mb_otogi: { leader: 'mh_leader_otogi', puzzle: '{pz:mh_trial_mitsuke}' },
  mb_itadaki: { leader: 'mh_leader_touge', puzzle: '{pz:mh_trial_itadaki}' },
  b1: { leader: 'leader_hayate', puzzle: '{pz:t_trial1}' },
  b2: { leader: 'leader_hotaru' },
  b3: { leader: 'leader_tetsuji' },
  b4: { leader: 'leader_raika', puzzle: '{pz:t_trial4}' },
  b5: { leader: 'leader_nagisa', puzzle: '{pz:t_trial5}' },
  b6: { leader: 'leader_kagari' },
  b7: { leader: 'leader_miko' },
  b8: { leader: 'leader_ryuzen' },
};

/** だいほんで ばしょが きまらない トレーナー（イベントの しょうぶ）。ばしょは 台本の ファイルで たしかめた */
export const TRAINER_WHERE: Record<string, { map: string; note: string }[]> = {
  mh_kei2_a: [{ map: 'motoi', note: 'おおはし（あかし 2こ いじょう）' }],
  mh_kei3_a: [{ map: 'yotsutsuji', note: 'ひろば（あかし 5こ いじょう）' }],
  mh_kei4_a: [{ map: 'noroshi', note: 'よるの のろしだいの あと' }],
  mh_kei5_a: [{ map: 'tensoku_1f', note: 'とうの 1かい' }],
  mh_admin_bokashi_nijimi: [{ map: 'watashi', note: 'ふなつき（ダブル）' }],
  mh_tag_isago: [{ map: 'isago_obs_b1', note: 'ものがたりが すすんだ あとに いどむと ハコベと タッグ' }],
  mh_admin_kasure_tag_ne: [{ map: 'neyuki_lake', note: 'ものがたりが すすんだ あとに いどむと ハコベと タッグ' }],
  mh_admin_tag_sokozora: [{ map: 'sokozora_deep', note: 'ものがたりが すすんだ あとに いどむと ハコベと タッグ' }],
  mh_tag_mishirazu: [{ map: 'kagami_isle', note: 'ものがたりが すすんだ あとに いどむと ハコベと タッグ' }],
  mh_admin_kasure_tag_am: [{ map: 'kiribue_tower_3f', note: 'ものがたりが すすんだ あとに いどむと ハコベと タッグ' }],
  mh_admin_kasure_nijimi_kn: [{ map: 'kiri_no_ne', note: 'ハコベと タッグ' }],
  mh_grunt_tag_hatenashi: [{ map: 'hatenashi', note: 'ひとつ いわの きりを ぬけた さき（ハコベと タッグ）' }],
  mh_grunt_tag_ashinami: [{ map: 'ashinami', note: 'しおみばしら（ハコベと タッグ）' }],
  mh_grunt_tag_benigara: [{ map: 'benigara_mine_b1', note: 'こうどうの がけくずれ（ハコベと タッグ）' }],
  mh_pg2_deshi_hishi: [{ map: 'motoi_dojo', note: 'しゅうがわりの でしがしら（その しゅうに でる てあわせじょは かわる）' }, { map: 'yotsutsuji_dojo', note: 'しゅうがわり' }, { map: 'noroshi_dojo', note: 'しゅうがわり' }],
  mh_pg2_deshi_hani: [{ map: 'motoi_dojo', note: 'しゅうがわりの でしがしら（その しゅうに でる てあわせじょは かわる）' }, { map: 'yotsutsuji_dojo', note: 'しゅうがわり' }, { map: 'noroshi_dojo', note: 'しゅうがわり' }],
  mh_pg2_deshi_yasuri: [{ map: 'motoi_dojo', note: 'しゅうがわりの でしがしら（その しゅうに でる てあわせじょは かわる）' }, { map: 'yotsutsuji_dojo', note: 'しゅうがわり' }, { map: 'noroshi_dojo', note: 'しゅうがわり' }],
  mh_pg2_deshi_yumeji: [{ map: 'motoi_dojo', note: 'しゅうがわりの でしがしら（その しゅうに でる てあわせじょは かわる）' }, { map: 'yotsutsuji_dojo', note: 'しゅうがわり' }, { map: 'noroshi_dojo', note: 'しゅうがわり' }],
  mh_pg2_deshi_otogi: [{ map: 'motoi_dojo', note: 'しゅうがわりの でしがしら（その しゅうに でる てあわせじょは かわる）' }, { map: 'yotsutsuji_dojo', note: 'しゅうがわり' }, { map: 'noroshi_dojo', note: 'しゅうがわり' }],
  mh_pg_ouja: [{ map: 'sg_sky_tower_top', note: 'クリアご' }],
  mh_pg_friend_a: [{ map: 'sg_trial_hall', note: 'クリアご（しれんの やかた）' }],
};

export const FACILITY_NOTES: { intro: string[]; facility: string[]; utsuroi: string[]; train: string[]; more: Section[] } = {
  intro: ['クリアの あとに あそべる ところ。 ミハテの たびでは くもの かよいじの さきの ソラツギちほう（なんねんも あと）の アマツシマに バトルしせつが あり、 ミシラズの うみに うつろいの いせきが あらわれます。 体験版では クリアの あと アマツシマの にしの こじまに バトルしせつ。'],
  facility: ['えらんだ モンスターは レベル 50 に そろいます。 おなじ しゅるいの モンスター・おなじ もちものは 1ぴき ずつ。 7せんで 1ラウンド、 ラウンドが すすむと あいてが つよく なります。 21せんめに ぎんの あるじ、 49せんめ（そのあと 49せん ごと）に きんの あるじ。', 'ロビーの ひだりの うけつけ。 ミハテの たびでは ひだりはしに「ミハテの ルール」の うけつけが ふえ、 その となりが ほかの 4つの ルール（かざしるべ・いっぱんせん・レンタルバトル・てんかいせん）。 まんなかの いたで きろくを みられます。 みぎがわに こうかんがかりと きたえや。'],
  utsuroi: ['ミシラズの うみの {map:utsuroi_isle}。 ちかへ もぐる たびに かたちが かわる いせき。 かいに つくと レポートが かかれ、 つづきから もどれます。'],
  train: [],
  more: [
    { id: 'dojo', title: 'てあわせじょ（しゅうがわり）', text: ['クリア まえから あそべます（でしがしらの てもちは あかしの かずで かわる）。 モトイ・ヨツツジ・ノロシの てあわせじょは、 しゅうごとに 8にんから 5にんと「しるべもりの でしがしら」。 あいだで かいふく。 かちぬくと しゅうに 1かい ごほうび。 クリアの あとは みな Lv 70〜76 に なり、 ほうびが ふえます。'] },
    { id: 'rematch', title: 'さいせん（クリアご・しゅうがわり）', text: ['しるべもり 8にんの ほんき（しれんの ばしょで）、 しほうもりと いんちょう、 スミナワ ちずてんの ケイ（しゅうで てもちが 3とおり）。 はじめて かつと おおきな ほうび、 つぎの しゅうから ちいさな ほうび。 おなじ しゅうは 1かい だけ。'] },
    { id: 'daily', title: 'ひがわり', text: ['ヨツツジの いちばの しな、 たいりょうはっせい、 いらいばんの ひがわり いらい、 ニジミの なぞなぞ（ヨツツジの いちば）、 ホシヨミの ばしょ。'] },
    { id: 'hoshiyomi', title: 'ホシヨミ（うろつく でんせつ）', text: ['クリアの あと、 その ひ はれ・ひざし・オーロラの ちいきの どこか 1かしょに よるだけ おりて きます（Lv 75）。 であうと さいしょの ターンに にげる（ねむり・こおり なら にげない）。 にげると つぎの ばしょへ うつり、 へった HPと じょうたいは そのまま。 たおすと その ひは もう でない。 ばしょは まちの けいじばんの うわさで わかります。'] },
  ],
};

export const COLLECT_NOTES: Record<string, string[]> = {
  dex: ['ミハテずかんを（でんせつを のぞいて）ぜんぶ そろえて モトイの いんちょうしつで いんちょうに はなすと {item:hikari_omamori}。 さきに いらい {q:mh_q53}で もらって いれば、 かわりに {item:grow_candy} 3こ。'],
  lmMissing: ['（この 2つは ものがたりの とちゅうの できごとで かきこまれる もので、 ばしょは こうりゃくの ながれを みてください。）'],
};
