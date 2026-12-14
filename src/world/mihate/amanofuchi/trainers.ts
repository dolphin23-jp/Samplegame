/**
 * あまのふち（第3幕 東）の トレーナー（レベルは docs/v2/WORLD.md §5、置きかたは §7）。
 * - あまのふち 6 人 ＋ ふたりぐみ「かざうけの ペア」（55〜61）・てんの いただき 2 人（60〜61）
 * - かっくう きょうそう（依頼 Q56）の のりて 3 人（57〜59）
 * - ヨハク団（きりぶえの やぐら。段階 6 / 7）: ぬりて 2 人・カスレ（エース 67 / 72）・2 つめの できごとの タッグ（カスレと ぬりて）
 * - 試練の 弟子 3 人（58〜60 / 64〜66）と しるべもり トウゲ（段階 6: 5 匹 66 / 7: 6 匹 72）
 */
import type { TrainerDef, TrainerMon } from '../../types';
import { bossParty } from '../bossBuild';
import { CAST } from '../cast';

const mon = (species: string, level: number, moves?: string[]): TrainerMon => ({ species, level, ...(moves ? { moves } : {}) });

const FIELD = { ai: 2 as const, prize: 52, bgm: 'mh_trainer_battle' };

export const AMANOFUCHI_TRAINERS: TrainerDef[] = [
  // ---- あまのふち（amanofuchi。55〜61）
  { id: 'mh_am_t_hayase', cls: 'かざうけ', name: 'ハヤセ', sprite: 'mh_glider_m', ...FIELD,
    party: [mon('sorautai', 55), mon('mineoroshi', 56)],
    intro: 'くもの うえの はらへ ようこそ！\nかぜの あいさつ、 うけて みな！',
    lose: 'むかいかぜ だった……！',
    after: 'とびだしだいの まえの かぜの すじ、\nあれが のぼりかぜ だよ。' },
  { id: 'mh_am_t_oroshi', cls: 'いわはしり', name: 'オロシ', sprite: 'mh_runner', ...FIELD,
    party: [mon('hakuunseki', 56), mon('kanabou_mihate', 56), mon('zeppeki', 57)],
    intro: 'おかを かけのぼる まいにちの\nくんれん！ じゃまするなら しょうぶ！',
    lose: 'いきが きれた……。',
    after: 'おかの うえの しるべいしは\nくもの うみが いちばん よく みえる。' },
  { id: 'mh_am_t_hibari', cls: 'かざうけ', name: 'ヒバリ', sprite: 'mh_glider', ...FIELD,
    party: [mon('sorautai', 57), mon('hagoromo', 57), mon('ayatori_mihate', 58)],
    intro: 'うきいわを まってるの。\nまつ あいだ、 しょうぶ しよう！',
    lose: 'いわより さきに\nまけちゃった……。',
    after: 'あさは ひがし、 ゆうがたは にし。\nいわの じかんを おぼえてね。' },
  { id: 'mh_am_t_iwao', cls: 'いわはしり', name: 'イワオ', sprite: 'mh_runner', ...FIELD,
    party: [mon('hakuunseki', 58), mon('kanabou_mihate', 58)],
    intro: 'たかだいの いわは おれの いわ！\nとおりたければ かって いけ！',
    lose: 'いわが くだけた……！',
    after: 'うきいわに のると くもの いけの\nこじまにも いける らしいぞ。' },
  { id: 'mh_am_t_kazane', cls: 'エリートトレーナー', name: 'カザネ', sprite: 'ace_f', ...FIELD,
    party: [mon('mineoroshi', 59), mon('fuusha', 58), mon('hagoromo', 59)],
    intro: 'あらしの ひも はれの ひも、\nわたしの つよさは かわらない！',
    lose: 'かぜが かわったわ。',
    after: 'あらしの ひは めずらしい こが\nでる。 フウシャ とかね。' },
  { id: 'mh_am_t_kurama', cls: 'まじないし', name: 'クラマ', sprite: 'mystic', ...FIELD,
    party: [mon('kiraboshi', 59), mon('kanabou_mihate', 59), mon('hakuunseki', 60)],
    intro: 'いただきに ちかい ところでは\nほしが よく みえる。 しょうぶ。',
    lose: 'ほしが ながれた……。',
    after: 'いただきの もっと うえ……\nきりの むこうに なにかが ある。' },
  { id: 'mh_am_t_pair', cls: 'かざうけの ペア', name: 'ソラと ミネ', sprite: 'boy', sprite2: 'girl', format: 'double', ...FIELD, prize: 56,
    party: [mon('takaneko', 59), mon('agehibari', 59), mon('mineoroshi', 61), mon('sorautai', 60)],
    intro: 'ふたりで ならんで とぶのが\nとくい なんだ！ ふたり まとめて どうぞ！',
    lose: 'ならんで\nおちちゃった……。',
    after: 'ふたりで とぶ ときは かぜを\nゆずりあうのが こつ なんだよ。' },

  // ---- てんの いただき（amanofuchi_peak。60〜61）
  { id: 'mh_am_t_takane', cls: 'やまあるき', name: 'タカネ', sprite: 'hiker', ...FIELD, prize: 56,
    party: [mon('zeppeki', 60), mon('mineoroshi', 60), mon('hakuunseki', 61)],
    intro: 'ここは いちばん たかい ところ！\nいちばん つよい ものが たつ ところ！',
    lose: 'いちばんは\nおあずけだ……。',
    after: 'いただきの はしから みると、 たまに\nきりの むこうに とうが みえる らしい。' },
  { id: 'mh_am_t_amane', cls: 'エリートトレーナー', name: 'アマネ', sprite: 'ace_f', ...FIELD, prize: 56,
    party: [mon('hagoromo', 60), mon('sorautai', 60), mon('kiraboshi', 61)],
    intro: 'くもの うえの おどりを みせて\nあげる。 ついて これる？',
    lose: 'おどりが\nみだれた……。',
    after: 'ここの いしの すきまには むかしの\nちずが はさまってる って うわさよ。' },

  // ---- かっくう きょうそう（依頼 Q56。はたの そば）
  { id: 'mh_am_race_1', cls: 'かざうけの こ', name: 'ツバサ', sprite: 'boy', ...FIELD, prize: 48,
    party: [mon('sorautai', 57), mon('mineoroshi', 57)],
    intro: 'きょうそうの ひとだ！\nはたの まえで しょうぶ！',
    lose: 'はやすぎる……！',
    after: 'うきいわの はたは あさか ゆうがたに\nのりついで いくと はやいよ。' },
  { id: 'mh_am_race_2', cls: 'かざうけの こ', name: 'カゼミ', sprite: 'lass', ...FIELD, prize: 48,
    party: [mon('hagoromo', 58), mon('hakuunseki', 58)],
    intro: 'まとの みなみの はたは\nわたしの なわばり！',
    lose: 'なわばり、\nとられた……。',
    after: 'まとの はたは ふもとの だいから\nみなみへ とべば すぐ だよ。' },
  { id: 'mh_am_race_3', cls: 'かざうけの こ', name: 'ナギ', sprite: 'girl', ...FIELD, prize: 48,
    party: [mon('ayatori_mihate', 58), mon('kanabou_mihate', 59)],
    intro: 'こじまの はたは うきいわ でしか\nいけない！ じかんを よんだ？',
    lose: 'じかんを よまれた……！',
    after: 'こじまの だいから みなみへ とべば\nたかだいに もどれるよ。' },

  // ---- ヨハク団（きりぶえの やぐら。段階 6 / 7）
  { id: 'mh_grunt_am_a', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_m.trainer, ai: 1, prize: 52, bgm: 'mh_yohaku_battle',
    party: [mon('kaitou', 60), mon('uwabami', 61)],
    tiers: {
      6: [mon('kaitou', 60), mon('uwabami', 61)],
      7: [mon('kaitou', 65), mon('uwabami', 66)],
    },
    intro: 'やぐらに ちかづく ものは\nくもの うみへ おとして やる！',
    lose: 'お、 おちるのは\nおれの ほうだった……。',
    after: '……' },
  { id: 'mh_grunt_am_b', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_f.trainer, ai: 1, prize: 52, bgm: 'mh_yohaku_battle',
    party: [mon('hauchiwa', 61), mon('samidare', 61)],
    tiers: {
      6: [mon('hauchiwa', 61), mon('samidare', 61)],
      7: [mon('hauchiwa', 66), mon('samidare', 66)],
    },
    intro: 'カスレさまが ふえを ならす じゅんび\nちゅう！ じゃま しないで！',
    lose: 'インクが かぜに\nとばされた……。',
    after: '……' },
  // カスレ（幹部・強硬派。きりの 海の たたかいかた: みず・あく。エース 67 / 72）
  { id: 'mh_admin_kasure_am', cls: 'ヨハクだん かんぶ', name: 'カスレ', sprite: CAST.kasure.trainer, face: 'mh_kasure_grim', ai: 3, prize: 100,
    bgm: 'mh_admin_battle', items: ['drop_l', 'drop_l'],
    party: bossParty([mon('hauchiwa', 64), mon('samidare', 64), mon('kageegitsune', 65), mon('kitaboshi', 65), mon('tsurugiuo', 66), mon('shiokaze', 67)]),
    tiers: {
      6: bossParty([mon('hauchiwa', 64), mon('samidare', 64), mon('kageegitsune', 65), mon('kitaboshi', 65), mon('tsurugiuo', 66), mon('shiokaze', 67)]),
      7: bossParty([mon('hauchiwa', 69), mon('samidare', 69), mon('kageegitsune', 70), mon('kitaboshi', 70), mon('tsurugiuo', 71), mon('shiokaze', 72)]),
    },
    intro: 'ふえの ねは もう とまらん。\n…… こい。',
    lose: '…… ふん。\nふえは もう ふいた。',
    after: '……' },
  // 2 つめの できごとの タッグ（ハコベと 組む。カスレと ぬりての 2 人組）
  { id: 'mh_admin_kasure_tag_am', cls: 'ヨハクだん', name: 'カスレと ぬりて', sprite: CAST.kasure.trainer, sprite2: CAST.yohaku_m.trainer,
    face: 'mh_kasure_grim', format: 'double', ai: 3, prize: 100, bgm: 'mh_admin_battle',
    party: bossParty([mon('hauchiwa', 70), mon('kaitou', 69), mon('kageegitsune', 71), mon('uwabami', 69), mon('shiokaze', 72)]),
    tiers: {
      6: bossParty([mon('hauchiwa', 65), mon('kaitou', 64), mon('kageegitsune', 66), mon('uwabami', 64), mon('shiokaze', 67)]),
      7: bossParty([mon('hauchiwa', 70), mon('kaitou', 69), mon('kageegitsune', 71), mon('uwabami', 69), mon('shiokaze', 72)]),
    },
    intro: 'ふたりで くるか。\n…… まとめて しずめて やる。',
    lose: '…… ちっ。',
    after: '……' },

  // ---- かぜのぼりの どうじょう（弟子 段階 6 / 7 で 58〜60 / 64〜66）
  { id: 'mh_tr_itadaki_1', cls: 'トウゲの でし', name: 'コハヤ', sprite: 'boy', ai: 1, prize: 50, bgm: 'mh_trainer_battle',
    party: [mon('mineoroshi', 58), mon('kanabou_mihate', 59)],
    tiers: { 6: [mon('mineoroshi', 58), mon('kanabou_mihate', 59)], 7: [mon('mineoroshi', 64), mon('kanabou_mihate', 65)] },
    intro: 'どうじょうの かぜばん 1ばん！\nかったら かぜを おこして あげる！',
    lose: 'まけた！ やくそく どおり\nかぜを おこすよ！',
    after: 'うえへ とぶ だいの まえで\nかぜが ふいてるよ！' },
  { id: 'mh_tr_itadaki_2', cls: 'トウゲの でし', name: 'イブキ', sprite: 'lass', ai: 1, prize: 50, bgm: 'mh_trainer_battle',
    party: [mon('sorautai', 58), mon('zeppeki', 59), mon('hakuunseki', 59)],
    tiers: {
      6: [mon('sorautai', 58), mon('zeppeki', 59), mon('hakuunseki', 59)],
      7: [mon('sorautai', 64), mon('zeppeki', 65), mon('hakuunseki', 65)],
    },
    intro: 'かぜばん 2ばん！ みぎの みちも\nひだりの みちも、 うえで あうよ！',
    lose: 'いい とびっぷり！\nかぜ、 おこすね！',
    after: 'まんなかの だいで まってる でしに\nかてば、 いちばん うえへ いける！' },
  { id: 'mh_tr_itadaki_3', cls: 'トウゲの でし', name: 'ハヤチ', sprite: 'ace_m', ai: 1, prize: 50, bgm: 'mh_trainer_battle',
    party: [mon('kenkadako', 59), mon('yukiwatari', 60)],
    tiers: {
      6: [mon('kenkadako', 59), mon('yukiwatari', 60), mon('mineoroshi', 60)],
      7: [mon('kenkadako', 65), mon('yukiwatari', 66), mon('mineoroshi', 66)],
    },
    intro: 'かぜばん 3ばん！ この うえで\nせんせいが まってる！',
    lose: 'さいごの かぜ、 おこすよ！\nせんせいに よろしく！',
    after: 'せんせいは はやいよ。\nさきに うごく わざに きを つけて！' },

  // ---- しるべもり トウゲ（かくとう。段階 6: 5 匹 69 / 7: 6 匹 75）
  // 6: 先に うごく 技（しゅんかんジャブ）と、うつたびに つよく なる かくとう。7: おいかぜを おこす 仲間 ＋ かくとうの おもい エース
  { id: 'mh_leader_touge', cls: 'しるべもり', name: 'トウゲ', sprite: CAST.touge.trainer, face: 'mh_touge_fired', ai: 3, prize: 100,
    bgm: 'mh_leader_battle', items: ['drop_l', 'drop_l'],
    party: bossParty([mon('kenkadako', 67), mon('zeppeki', 67), mon('kanabou_mihate', 68), mon('yukiwatari', 68), mon('mineoroshi', 69)]),
    tiers: {
      6: bossParty([
        mon('kenkadako', 67, ['shunkan_jab', 'sora_circus', 'nobizakari_punch', 'iwahada_keri']),
        mon('zeppeki', 67, ['iwahada_keri', 'dosshiri_press', 'shunkan_jab']),
        mon('kanabou_mihate', 68),
        mon('yukiwatari', 68, ['koori_suberi', 'iwahada_keri']),
        mon('mineoroshi', 69, ['takane_otoshi', 'nobizakari_punch', 'shunkan_jab', 'zenryoku_randa']),
      ]),
      7: bossParty([
        mon('kenkadako', 73, ['soyokaze_march', 'shunkan_jab', 'sora_circus', 'iwahada_keri']),
        mon('sorautai', 73, ['soyokaze_march', 'kogarashi_yaiba']),
        mon('zeppeki', 73, ['iwahada_keri', 'dosshiri_press', 'shunkan_jab']),
        mon('kanabou_mihate', 74),
        mon('yukiwatari', 74, ['koori_suberi', 'iwahada_keri']),
        mon('mineoroshi', 75, ['takane_otoshi', 'zenryoku_randa', 'shunkan_jab', 'nobizakari_punch']),
      ]),
    },
    intro: 'はしって、 とんで、 なぐる！\nそれで ぜんぶ！ いくよ！',
    lose: 'あっはっは！\nまけた まけた！',
    after: 'また いつでも とびに おいで！' },
];
