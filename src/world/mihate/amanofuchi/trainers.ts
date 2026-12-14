/**
 * あまのふち（第3幕 東）の トレーナー（レベルは docs/v2/WORLD.md §5、置きかたは §7）。
 * - あまのふち 6 人 ＋ ふたりぐみ「かざうけの ペア」（50〜56）・てんの いただき 2 人（55〜56）
 * - かっくう きょうそう（依頼 Q56）の のりて 3 人（52〜54）
 * - ヨハク団（きりぶえの やぐら。段階 6 / 7）: ぬりて 2 人・カスレ（エース 57 / 62）・2 つめの できごとの タッグ（カスレと ぬりて）
 * - 試練の 弟子 3 人（52〜54 / 58〜60）と しるべもり トウゲ（段階 6: 5 匹 58 / 7: 6 匹 64）
 */
import type { TrainerDef, TrainerMon } from '../../types';
import { CAST } from '../cast';

const mon = (species: string, level: number, moves?: string[]): TrainerMon => ({ species, level, ...(moves ? { moves } : {}) });

const FIELD = { ai: 2 as const, prize: 52, bgm: 'mh_trainer_battle' };

export const AMANOFUCHI_TRAINERS: TrainerDef[] = [
  // ---- あまのふち（amanofuchi。50〜56）
  { id: 'mh_am_t_hayase', cls: 'かざうけ', name: 'ハヤセ', sprite: 'ace_m', ...FIELD,
    party: [mon('agehibari', 50), mon('takaneko', 51)],
    intro: 'くもの うえの はらへ ようこそ！\nかぜの あいさつ、 うけて みな！',
    lose: 'むかいかぜ だった……！',
    after: 'とびだしだいの まえの かぜの すじ、\nあれが のぼりかぜ だよ。' },
  { id: 'mh_am_t_oroshi', cls: 'いわはしり', name: 'オロシ', sprite: 'hiker', ...FIELD,
    party: [mon('fuwaishi', 51), mon('onikko_mihate', 51), mon('zeppeki', 52)],
    intro: 'おかを かけのぼる まいにちの\nくんれん！ じゃまするなら しょうぶ！',
    lose: 'いきが きれた……。',
    after: 'おかの うえの しるべいしは\nくもの うみが いちばん よく みえる。' },
  { id: 'mh_am_t_hibari', cls: 'かざうけ', name: 'ヒバリ', sprite: 'lass', ...FIELD,
    party: [mon('agehibari', 52), mon('momoppa', 52), mon('ayatori_mihate', 53)],
    intro: 'うきいわを まってるの。\nまつ あいだ、 しょうぶ しよう！',
    lose: 'いわより さきに\nまけちゃった……。',
    after: 'あさは ひがし、 ゆうがたは にし。\nいわの じかんを おぼえてね。' },
  { id: 'mh_am_t_iwao', cls: 'いわはしり', name: 'イワオ', sprite: 'hiker', ...FIELD,
    party: [mon('hakuunseki', 53), mon('kanabou_mihate', 53)],
    intro: 'たかだいの いわは おれの いわ！\nとおりたければ かって いけ！',
    lose: 'いわが くだけた……！',
    after: 'うきいわに のると くもの いけの\nこじまにも いける らしいぞ。' },
  { id: 'mh_am_t_kazane', cls: 'エリートトレーナー', name: 'カザネ', sprite: 'ace_f', ...FIELD,
    party: [mon('mineoroshi', 54), mon('fuusha', 53), mon('hagoromo', 54)],
    intro: 'あらしの ひも はれの ひも、\nわたしの つよさは かわらない！',
    lose: 'かぜが かわったわ。',
    after: 'あらしの ひは めずらしい こが\nでる。 フウシャ とかね。' },
  { id: 'mh_am_t_kurama', cls: 'まじないし', name: 'クラマ', sprite: 'mystic', ...FIELD,
    party: [mon('kiraboshi', 54), mon('kanabou_mihate', 54), mon('hakuunseki', 55)],
    intro: 'いただきに ちかい ところでは\nほしが よく みえる。 しょうぶ。',
    lose: 'ほしが ながれた……。',
    after: 'いただきの もっと うえ……\nきりの むこうに なにかが ある。' },
  { id: 'mh_am_t_pair', cls: 'かざうけの ペア', name: 'ソラと ミネ', sprite: 'boy', sprite2: 'girl', format: 'double', ...FIELD, prize: 56,
    party: [mon('takaneko', 54), mon('agehibari', 54), mon('mineoroshi', 56), mon('sorautai', 55)],
    intro: 'ふたりで ならんで とぶのが\nとくい なんだ！ ふたり まとめて どうぞ！',
    lose: 'ならんで\nおちちゃった……。',
    after: 'ふたりで とぶ ときは かぜを\nゆずりあうのが こつ なんだよ。' },

  // ---- てんの いただき（amanofuchi_peak。55〜56）
  { id: 'mh_am_t_takane', cls: 'やまあるき', name: 'タカネ', sprite: 'hiker', ...FIELD, prize: 56,
    party: [mon('zeppeki', 55), mon('mineoroshi', 55), mon('hakuunseki', 56)],
    intro: 'ここは いちばん たかい ところ！\nいちばん つよい ものが たつ ところ！',
    lose: 'いちばんは\nおあずけだ……。',
    after: 'いただきの はしから みると、 たまに\nきりの むこうに とうが みえる らしい。' },
  { id: 'mh_am_t_amane', cls: 'エリートトレーナー', name: 'アマネ', sprite: 'ace_f', ...FIELD, prize: 56,
    party: [mon('hagoromo', 55), mon('sorautai', 55), mon('kiraboshi', 56)],
    intro: 'くもの うえの おどりを みせて\nあげる。 ついて これる？',
    lose: 'おどりが\nみだれた……。',
    after: 'ここの いしの すきまには むかしの\nちずが はさまってる って うわさよ。' },

  // ---- かっくう きょうそう（依頼 Q56。はたの そば）
  { id: 'mh_am_race_1', cls: 'かざうけの こ', name: 'ツバサ', sprite: 'boy', ...FIELD, prize: 48,
    party: [mon('agehibari', 52), mon('takaneko', 52)],
    intro: 'きょうそうの ひとだ！\nはたの まえで しょうぶ！',
    lose: 'はやすぎる……！',
    after: 'うきいわの はたは あさか ゆうがたに\nのりついで いくと はやいよ。' },
  { id: 'mh_am_race_2', cls: 'かざうけの こ', name: 'カゼミ', sprite: 'lass', ...FIELD, prize: 48,
    party: [mon('momoppa', 53), mon('fuwaishi', 53)],
    intro: 'まとの みなみの はたは\nわたしの なわばり！',
    lose: 'なわばり、\nとられた……。',
    after: 'まとの はたは ふもとの だいから\nみなみへ とべば すぐ だよ。' },
  { id: 'mh_am_race_3', cls: 'かざうけの こ', name: 'ナギ', sprite: 'ace_m', ...FIELD, prize: 48,
    party: [mon('ayatori_mihate', 53), mon('onikko_mihate', 54)],
    intro: 'こじまの はたは うきいわ でしか\nいけない！ じかんを よんだ？',
    lose: 'じかんを よまれた……！',
    after: 'こじまの だいから みなみへ とべば\nたかだいに もどれるよ。' },

  // ---- ヨハク団（きりぶえの やぐら。段階 6 / 7）
  { id: 'mh_grunt_am_a', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_m.trainer, ai: 1, prize: 52, bgm: 'mh_yohaku_battle',
    party: [mon('kaitou', 54), mon('uwabami', 55)],
    tiers: {
      6: [mon('kaitou', 54), mon('uwabami', 55)],
      7: [mon('kaitou', 59), mon('uwabami', 60)],
    },
    intro: 'やぐらに ちかづく ものは\nくもの うみへ おとして やる！',
    lose: 'お、 おちるのは\nおれの ほうだった……。',
    after: '……' },
  { id: 'mh_grunt_am_b', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_f.trainer, ai: 1, prize: 52, bgm: 'mh_yohaku_battle',
    party: [mon('hauchiwa', 55), mon('samidare', 55)],
    tiers: {
      6: [mon('hauchiwa', 55), mon('samidare', 55)],
      7: [mon('hauchiwa', 60), mon('samidare', 60)],
    },
    intro: 'カスレさまが ふえを ならす じゅんび\nちゅう！ じゃま しないで！',
    lose: 'インクが かぜに\nとばされた……。',
    after: '……' },
  // カスレ（幹部・強硬派。きりの 海の たたかいかた: みず・あく。エース 57 / 62）
  { id: 'mh_admin_kasure_am', cls: 'ヨハクだん かんぶ', name: 'カスレ', sprite: CAST.kasure.trainer, face: 'mh_kasure_grim', ai: 3, prize: 100,
    bgm: 'mh_admin_battle', items: ['drop_l', 'drop_l'],
    party: [mon('hauchiwa', 54), mon('samidare', 54), mon('kageegitsune', 55), mon('kitaboshi', 55), mon('tsurugiuo', 56), mon('shiokaze', 57)],
    tiers: {
      6: [mon('hauchiwa', 54), mon('samidare', 54), mon('kageegitsune', 55), mon('kitaboshi', 55), mon('tsurugiuo', 56), mon('shiokaze', 57)],
      7: [mon('hauchiwa', 59), mon('samidare', 59), mon('kageegitsune', 60), mon('kitaboshi', 60), mon('tsurugiuo', 61), mon('shiokaze', 62)],
    },
    intro: 'ふえの ねは もう とまらん。\n…… こい。',
    lose: '…… ふん。\nふえは もう ふいた。',
    after: '……' },
  // 2 つめの できごとの タッグ（ハコベと 組む。カスレと ぬりての 2 人組）
  { id: 'mh_admin_kasure_tag_am', cls: 'ヨハクだん', name: 'カスレと ぬりて', sprite: CAST.kasure.trainer, sprite2: CAST.yohaku_m.trainer,
    face: 'mh_kasure_grim', format: 'double', ai: 3, prize: 100, bgm: 'mh_admin_battle',
    party: [mon('hauchiwa', 60), mon('kaitou', 59), mon('kageegitsune', 61), mon('uwabami', 59), mon('shiokaze', 62)],
    tiers: {
      6: [mon('hauchiwa', 55), mon('kaitou', 54), mon('kageegitsune', 56), mon('uwabami', 54), mon('shiokaze', 57)],
      7: [mon('hauchiwa', 60), mon('kaitou', 59), mon('kageegitsune', 61), mon('uwabami', 59), mon('shiokaze', 62)],
    },
    intro: 'ふたりで くるか。\n…… まとめて しずめて やる。',
    lose: '…… ちっ。',
    after: '……' },

  // ---- かぜのぼりの どうじょう（弟子 段階 6 / 7 で 52〜54 / 58〜60）
  { id: 'mh_tr_itadaki_1', cls: 'トウゲの でし', name: 'コハヤ', sprite: 'boy', ai: 1, prize: 50, bgm: 'mh_trainer_battle',
    party: [mon('takaneko', 52), mon('onikko_mihate', 53)],
    tiers: { 6: [mon('takaneko', 52), mon('onikko_mihate', 53)], 7: [mon('mineoroshi', 58), mon('kanabou_mihate', 59)] },
    intro: 'どうじょうの かぜばん 1ばん！\nかったら かぜを おこして あげる！',
    lose: 'まけた！ やくそく どおり\nかぜを おこすよ！',
    after: 'うえへ とぶ だいの まえで\nかぜが ふいてるよ！' },
  { id: 'mh_tr_itadaki_2', cls: 'トウゲの でし', name: 'イブキ', sprite: 'lass', ai: 1, prize: 50, bgm: 'mh_trainer_battle',
    party: [mon('agehibari', 52), mon('gakeko', 53), mon('fuwaishi', 53)],
    tiers: {
      6: [mon('agehibari', 52), mon('zeppeki', 53), mon('fuwaishi', 53)],
      7: [mon('sorautai', 58), mon('zeppeki', 59), mon('hakuunseki', 59)],
    },
    intro: 'かぜばん 2ばん！ みぎの みちも\nひだりの みちも、 うえで あうよ！',
    lose: 'いい とびっぷり！\nかぜ、 おこすね！',
    after: 'まんなかの だいで まってる でしに\nかてば、 いちばん うえへ いける！' },
  { id: 'mh_tr_itadaki_3', cls: 'トウゲの でし', name: 'ハヤチ', sprite: 'ace_m', ai: 1, prize: 50, bgm: 'mh_trainer_battle',
    party: [mon('kenkadako', 53), mon('yukiwatari', 54)],
    tiers: {
      6: [mon('kenkadako', 53), mon('yukiwatari', 54), mon('mineoroshi', 54)],
      7: [mon('kenkadako', 59), mon('yukiwatari', 60), mon('mineoroshi', 60)],
    },
    intro: 'かぜばん 3ばん！ この うえで\nせんせいが まってる！',
    lose: 'さいごの かぜ、 おこすよ！\nせんせいに よろしく！',
    after: 'せんせいは はやいよ。\nさきに うごく わざに きを つけて！' },

  // ---- しるべもり トウゲ（かくとう。段階 6: 5 匹 58 / 7: 6 匹 64）
  // 6: 先に うごく 技（しゅんかんジャブ）と、うつたびに つよく なる かくとう。7: おいかぜを おこす 仲間 ＋ かくとうの おもい エース
  { id: 'mh_leader_touge', cls: 'しるべもり', name: 'トウゲ', sprite: CAST.touge.trainer, face: 'mh_touge_fired', ai: 2, prize: 100,
    bgm: 'mh_leader_battle', items: ['drop_l', 'drop_l'],
    party: [mon('kenkadako', 56), mon('zeppeki', 56), mon('kanabou_mihate', 57), mon('yukiwatari', 57), mon('mineoroshi', 58)],
    tiers: {
      6: [
        mon('kenkadako', 56, ['shunkan_jab', 'sora_circus', 'nobizakari_punch', 'iwahada_keri']),
        mon('zeppeki', 56, ['iwahada_keri', 'dotanba_gaeshi', 'shunkan_jab']),
        mon('kanabou_mihate', 57),
        mon('yukiwatari', 57, ['koori_suberi', 'shunkan_jab']),
        mon('mineoroshi', 58, ['takane_otoshi', 'nobizakari_punch', 'shunkan_jab', 'dotanba_gaeshi']),
      ],
      7: [
        mon('kenkadako', 62, ['soyokaze_march', 'shunkan_jab', 'sora_circus', 'iwahada_keri']),
        mon('sorautai', 62, ['soyokaze_march', 'kogarashi_yaiba']),
        mon('zeppeki', 62, ['iwahada_keri', 'dotanba_gaeshi', 'shunkan_jab']),
        mon('kanabou_mihate', 63),
        mon('yukiwatari', 63, ['koori_suberi', 'shunkan_jab']),
        mon('mineoroshi', 64, ['takane_otoshi', 'chikara_kagiri', 'shunkan_jab', 'nobizakari_punch']),
      ],
    },
    intro: 'はしって、 とんで、 なぐる！\nそれで ぜんぶ！ いくよ！',
    lose: 'あっはっは！\nまけた まけた！',
    after: 'また いつでも とびに おいで！' },
];
