/**
 * ネユキの もり（第2幕 東）の トレーナー（レベルは docs/v2/WORLD.md §5、置きかたは §7）。
 * - しらかばみち 4 人（28〜33）・ネユキの もり 5 人（32〜38）・こおりの みずうみ 2 人 ＋ ふたりぐみ「こおりづりの おやこ」（36〜40）
 * - きたのねみち 2 人（50〜54。第3幕の みちの 入口。つよい）
 * - ヨハク団（みずうみの できごと。段階 3 / 4 / 5）: ぬりて 2 人・カスレ（エース 43 / 49 / 55）・2 つめの できごとの タッグ（カスレと ぬりて）
 * - 試練の 弟子 3 人（38〜40 / 44〜46 / 50〜52）と しるべもり ザラメ（段階 3: 4 匹 46 / 4: 5 匹 52 / 5: 5 匹 58）
 * どの 道の トレーナーも 道から すこし はずれた 所に 立つ（よけて とおれる）。
 */
import type { TrainerDef, TrainerMon } from '../../types';
import { bossParty } from '../bossBuild';
import { CAST } from '../cast';

const mon = (species: string, level: number, moves?: string[]): TrainerMon => ({ species, level, ...(moves ? { moves } : {}) });

const ROUTE = { ai: 1 as const, prize: 34, bgm: 'mh_trainer_battle' };
const FIELD = { ai: 2 as const, prize: 38, bgm: 'mh_trainer_battle' };

export const NEYUKI_TRAINERS: TrainerDef[] = [
  // ---- しらかばみち（sokusen10。28〜33）
  { id: 'mh_ne_t_yukio', cls: 'スキーヤー', name: 'ユキオ', sprite: 'skier', ...ROUTE,
    party: [mon('soriko', 28), mon('yukimame', 29)],
    intro: 'しらかばの あいだを すべるのが\nいちばん きもちいい！ しょうぶ だ！',
    lose: 'ころんだ！\nゆきが つめたい……。',
    after: 'こおった いけの うえは とまらない。\nいわや ゆきだまりで とまるんだ。' },
  { id: 'mh_ne_t_dake', cls: 'やまあるき', name: 'ダケ', sprite: 'hiker', ...ROUTE,
    party: [mon('kororin_mihate', 29), mon('shimozaru', 30)],
    intro: 'ゆきみちは あしこしに くる！\nひとやすみ ついでに しょうぶ！',
    lose: 'ひとやすみ しすぎた かな。',
    after: 'コロリンは ゆきの なかで\nまるく なって ねてる ことが おおい。' },
  { id: 'mh_ne_t_shirane', cls: 'エリートトレーナー', name: 'シラネ', sprite: 'ace_f', ...ROUTE,
    party: [mon('fukumochi', 30), mon('yukimame', 30), mon('mizoreko', 31)],
    intro: 'しらかばの みちは わたしの\nしゅぎょうば。 てかげん しない！',
    lose: 'しゅぎょうが\nたりなかった みたい。',
    after: 'ミゾレコは ネユキの もりで\nよるに つよく なると かわるそうよ。' },
  { id: 'mh_ne_t_kona', cls: 'ゆきあそびの こ', name: 'コナ', sprite: 'boy', ...ROUTE,
    party: [mon('yukimame', 31), mon('soriko', 32), mon('kororin_mihate', 33)],
    intro: 'ゆきだまを なげる かわりに\nしょうぶ しよう！',
    lose: 'うわー！\nゆきまみれだ！',
    after: 'ヨツツジの もんばんさん、\nやっと ゆきかき おわったんだって。' },

  // ---- ネユキの もり（neyuki。32〜38）
  { id: 'mh_ne_t_tsurara', cls: 'エリートトレーナー', name: 'ツララ', sprite: 'ace_m', ...FIELD,
    party: [mon('tsuraragi', 33), mon('yukiwatari', 34)],
    intro: 'もりの おくへ いくなら\nまず わたしに かって みせて！',
    lose: 'つららが おれた……。',
    after: 'うすい こおりの かわは よる こおる。\nひるは みずに もどって しまうんだ。' },
  { id: 'mh_ne_t_yomi', cls: 'まじないし', name: 'ヨミ', sprite: 'mystic', ...FIELD,
    party: [mon('bonbori_mihate', 33), mon('bonbori_mihate', 34), mon('yomiakari_mihate', 35)],
    intro: 'ゆきの よるは ともしびが\nよく みえる…… しょうぶ。',
    lose: 'ともしびが\nふきけされた……。',
    after: 'ひかる ゆきだまりは オーロラの\nよる だけ。 こおりの うえの めじるしよ。' },
  { id: 'mh_ne_t_kanjiki', cls: 'やまあるき', name: 'カンジキ', sprite: 'hiker', ...FIELD,
    party: [mon('nebukuro_mihate', 35), mon('shimozaru', 35)],
    intro: 'ふかい ゆきは のりくらで\nこえる もんだ！ しょうぶ！',
    lose: 'ゆきに あしを\nとられた……。',
    after: 'ふかい ゆきの したには\nあまい きのみが ねむってる。' },
  { id: 'mh_ne_t_hisame', cls: 'スキーヤー', name: 'ヒサメ', sprite: 'skier', ...FIELD,
    party: [mon('yukiwatari', 36), mon('furappe', 36)],
    intro: 'こおりの おがわで すべりの\nれんしゅう ちゅう！ じゃま すると しょうぶ！',
    lose: 'すべりすぎた……！',
    after: 'こおりの うえで むきを かえる なら\nとまった ところで ね。' },
  { id: 'mh_ne_t_kitane', cls: 'エリートトレーナー', name: 'キタネ', sprite: 'ace_f', ...FIELD,
    party: [mon('ginyoku', 36), mon('yukienaga', 37), mon('matsuryu_mihate', 38)],
    intro: 'きたの みちへ いきたいの？\nあそこは まだ はやいわよ！',
    lose: '…… まあ、 その うでなら\nいつか とおれる でしょう。',
    after: 'きたのねみちの さきは のろしの まち。\nあかし 6つ ないと とおして もらえない。' },

  // ---- こおりの みずうみ（neyuki_lake。36〜40）
  { id: 'mh_ne_t_hyouka', cls: 'つりびと', name: 'ヒョウカ', sprite: 'fisher', ...FIELD,
    party: [mon('kitaboshi', 37), mon('fubukimashira', 38)],
    intro: 'こおりつりは がまんくらべ。\nしょうぶも がまんくらべ だ！',
    lose: 'がまんが\nたりなかった……。',
    after: 'さいきん みずうみの こおりが へんに\nうすい。 なにか おかしいよ。' },
  { id: 'mh_ne_t_mizore', cls: 'エリートトレーナー', name: 'ミゾレ', sprite: 'ace_m', ...FIELD,
    party: [mon('mizoreko', 38), mon('kyokkou', 39), mon('tsuraragi', 39)],
    intro: 'オーロラの よるに うまれた\nわたしの なかま。 みせて あげる！',
    lose: 'オーロラは まだ\nわたしに ほほえまない……。',
    after: 'ミゾレコは よるの ネユキで\nつよく なると オーロラの いろに なる。' },
  { id: 'mh_ne_t_oyako', cls: 'こおりづりの おやこ', name: 'トウジと ヒヨ', sprite: 'fisher', sprite2: 'girl', format: 'double', ...FIELD, prize: 40,
    party: [mon('kitaboshi', 38), mon('fukumochi', 37), mon('ginyoku', 39), mon('furappe', 38)],
    intro: 'おとうさんと わたしの\nこおりつり コンビ！ しょうぶ！',
    lose: 'あなが\nこおって しまった……。',
    after: 'つりあなに おちたら つめたいよ！\nふちには ちかよらないでね。' },

  // ---- きたのねみち（sokusen11。50〜54）
  { id: 'mh_ne_t_hokuto', cls: 'エリートトレーナー', name: 'ホクト', sprite: 'ace_m', ...FIELD, prize: 48,
    party: [mon('fubukimashira', 50), mon('yukiwatari', 51), mon('matsuryu_mihate', 52)],
    intro: 'この みちは だいさんの まくへ\nつづく みち。 よわい ものは とおさない！',
    lose: 'みごとだ。\nきたへ いく しかくが ある。',
    after: 'つたの がけを こえた さきに\nみはりが いる。 あかしを みせな。' },
  { id: 'mh_ne_t_nadare', cls: 'やまあるき', name: 'ナダレ', sprite: 'hiker', ...FIELD, prize: 48,
    party: [mon('nebukuro_mihate', 52), mon('tsuraragi', 52), mon('ginyoku', 53), mon('yomiakari_mihate', 54)],
    intro: 'ここらの ゆきは おもいぞ！\nうけとめて みろ！',
    lose: 'なだれみたいな\nつよさだ……！',
    after: 'のろしの まちは きりの むこう。\nいつか いって みたい もんだ。' },

  // ---- ヨハク団（みずうみの できごと。段階 3 / 4 / 5）
  { id: 'mh_grunt_neyuki_a', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_m.trainer, ai: 1, prize: 40, bgm: 'mh_yohaku_battle',
    party: [mon('kaitou', 39), mon('uwabami', 40)],
    tiers: {
      3: [mon('kaitou', 39), mon('uwabami', 40)],
      4: [mon('kaitou', 45), mon('uwabami', 46)],
      5: [mon('kaitou', 51), mon('uwabami', 52)],
    },
    intro: 'カスレさまの じゃまは させない！\nよはくに かえれ！',
    lose: 'さ、 さむい うえに\nまけた……。',
    after: '……' },
  { id: 'mh_grunt_neyuki_b', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_f.trainer, ai: 1, prize: 40, bgm: 'mh_yohaku_battle',
    party: [mon('hauchiwa', 40), mon('samidare', 40)],
    tiers: {
      3: [mon('hauchiwa', 40), mon('samidare', 40)],
      4: [mon('hauchiwa', 46), mon('samidare', 46)],
      5: [mon('hauchiwa', 52), mon('samidare', 52)],
    },
    intro: 'きりぶえの ためしは\nだれにも みせない！',
    lose: 'インクが こおった……。',
    after: '……' },
  // カスレ（幹部・強硬派。きりの 海の たたかいかた: みず・あく。エース 43 / 49 / 55）
  { id: 'mh_admin_kasure_ne', cls: 'ヨハクだん かんぶ', name: 'カスレ', sprite: CAST.kasure.trainer, face: 'mh_kasure_grim', ai: 3, prize: 90,
    bgm: 'mh_admin_battle', items: ['drop_l'],
    party: bossParty([mon('hauchiwa', 41), mon('samidare', 41), mon('kitaboshi', 42), mon('shiokaze', 43)]),
    tiers: {
      3: bossParty([mon('hauchiwa', 41), mon('samidare', 41), mon('kitaboshi', 42), mon('shiokaze', 43)]),
      4: bossParty([mon('hauchiwa', 47), mon('samidare', 47), mon('kageegitsune', 48), mon('kitaboshi', 48), mon('shiokaze', 49)]),
      5: bossParty([mon('hauchiwa', 53), mon('samidare', 53), mon('kageegitsune', 54), mon('kitaboshi', 54), mon('tsurugiuo', 54), mon('shiokaze', 55)]),
    },
    intro: 'ちずが ある かぎり、\nひとは うばいに くる。',
    lose: '…… ふん。\nふえの ためしは すんだ。',
    after: '……' },
  // 2 つめの できごとの タッグ（ハコベと 組む。カスレと ぬりての 2 人組）
  { id: 'mh_admin_kasure_tag_ne', cls: 'ヨハクだん', name: 'カスレと ぬりて', sprite: CAST.kasure.trainer, sprite2: CAST.yohaku_m.trainer,
    face: 'mh_kasure_grim', format: 'double', ai: 3, prize: 90, bgm: 'mh_admin_battle',
    party: bossParty([mon('hauchiwa', 47), mon('kaitou', 46), mon('kageegitsune', 48), mon('uwabami', 46), mon('shiokaze', 49)]),
    tiers: {
      3: bossParty([mon('hauchiwa', 41), mon('kaitou', 40), mon('kitaboshi', 42), mon('uwabami', 40), mon('shiokaze', 43)]),
      4: bossParty([mon('hauchiwa', 47), mon('kaitou', 46), mon('kageegitsune', 48), mon('uwabami', 46), mon('shiokaze', 49)]),
      5: bossParty([mon('hauchiwa', 53), mon('kaitou', 52), mon('kageegitsune', 54), mon('uwabami', 52), mon('shiokaze', 55)]),
    },
    intro: 'ふたりで くるか。\n…… いいだろう。',
    lose: '…… ちっ。',
    after: '……' },

  // ---- こおりあなの しれん（弟子 段階 3 / 4 / 5 で 38〜40 / 44〜46 / 50〜52）
  { id: 'mh_tr_shirakaba_1', cls: 'しるべの でし', name: 'ワカサ', sprite: 'fisher', ai: 1, prize: 40, bgm: 'mh_trainer_battle',
    party: [mon('ginyoku', 38), mon('yukiwatari', 39)],
    tiers: { 3: [mon('ginyoku', 38), mon('yukiwatari', 39)], 4: [mon('ginyoku', 44), mon('yukiwatari', 45)], 5: [mon('ginyoku', 50), mon('yukiwatari', 51)] },
    intro: 'こおりあなの 1ばんめ！\nすべる まえに しょうぶ！',
    lose: 'つるっと まけた……。',
    after: 'つりあなに おちたら いりぐちから\nやりなおし。 あわてないでね。' },
  { id: 'mh_tr_shirakaba_2', cls: 'しるべの でし', name: 'ユキシロ', sprite: 'skier', ai: 1, prize: 40, bgm: 'mh_trainer_battle',
    party: [mon('nebukuro_mihate', 39), mon('mizoreko', 39), mon('yukienaga', 40)],
    tiers: {
      3: [mon('nebukuro_mihate', 39), mon('mizoreko', 39), mon('yukienaga', 40)],
      4: [mon('nebukuro_mihate', 45), mon('mizoreko', 45), mon('yukienaga', 46)],
      5: [mon('nebukuro_mihate', 51), mon('kyokkou', 51), mon('yukienaga', 52)],
    },
    intro: '2ばんめの ユキシロ！\nゆきだまりは みつけた？',
    lose: 'ゆきだまりに\nうもれたい きぶん……。',
    after: 'ゆきだまりに はいると とまれる。\nそこで むきを かえるの。' },
  { id: 'mh_tr_shirakaba_3', cls: 'しるべの でし', name: 'ヒムロ', sprite: 'ace_m', ai: 1, prize: 40, bgm: 'mh_trainer_battle',
    party: [mon('fubukimashira', 39), mon('bonbori_mihate', 40), mon('tsuraragi', 40)],
    tiers: {
      3: [mon('fubukimashira', 39), mon('bonbori_mihate', 40), mon('tsuraragi', 40)],
      4: [mon('fubukimashira', 45), mon('bonbori_mihate', 46), mon('tsuraragi', 46)],
      5: [mon('fubukimashira', 51), mon('yomiakari_mihate', 52), mon('tsuraragi', 52)],
    },
    intro: '3ばんめの ヒムロ！\nこの うえで ザラメさまが まってる！',
    lose: 'ザラメさまは もう すぐ そこ……！',
    after: 'ザラメさまは くちかずが すくない。\nでも ちゃんと みてるよ。' },

  // ---- しるべもり ザラメ（こおり。段階 3: 4 匹 46 / 4: 5 匹 52 / 5: 5 匹 58）
  // 3: ゆきの 天気の チーム。4: ゆき ＋ かべ（オーロラの かべのような 守り）。5: こおりの おもい エース
  { id: 'mh_leader_zarame', cls: 'しるべもり', name: 'ザラメ', sprite: CAST.zarame.trainer, face: 'mh_zarame_determined', ai: 2, prize: 90,
    bgm: 'mh_leader_battle', items: ['drop_l'],
    party: bossParty([mon('furappe', 44), mon('nebukuro_mihate', 45), mon('yukienaga', 45), mon('yukiwatari', 46)]),
    tiers: {
      3: bossParty([
        mon('furappe', 44, ['yukigumo_inori', 'reiki_beam']), mon('nebukuro_mihate', 45), mon('yukienaga', 45),
        mon('yukiwatari', 46, ['koori_suberi', 'nokake']),
      ]),
      4: bossParty([
        mon('furappe', 50, ['yukigumo_inori', 'kagami_tobari', 'reiki_beam']), mon('yukienaga', 50, ['hiebie_kiri', 'reiki_beam']),
        mon('nebukuro_mihate', 51), mon('kyokkou', 51, ['kyokkou_no_maku', 'reiki_beam']), mon('yukiwatari', 52, ['koori_suberi', 'nokake']),
      ]),
      5: bossParty([
        mon('furappe', 56, ['yukigumo_inori', 'kagami_tobari', 'reiki_beam']), mon('yomiakari_mihate', 56), mon('kyokkou', 57, ['kyokkou_no_maku', 'reiki_beam']),
        mon('fubukimashira', 57), mon('matsuryu_mihate', 58, ['yuki_oroshi', 'koori_suberi']),
      ]),
    },
    intro: '…… さむいの、 へいき。\nいく。',
    lose: '…… まけた。',
    after: '…… こおりの したにも、 みちは ある。' },
];
