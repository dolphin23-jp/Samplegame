/**
 * 終章 トオミじま と ヨハク団の 本拠の トレーナー（レベルは docs/v2/WORLD.md §5「トオミじま・本拠」: 道 60〜64、カスレ 67、ウスズミ 70）。
 * - トオミじま: 道の トレーナー 5 人（60〜63）
 * - 本拠: ぬりて 4 人（60〜64）・カスレ さいごの 勝負（F1。エース 67）・団長 ウスズミ（F2。エース 70）
 * 終章は 証 8 こ そろって から なので、段（tiers）は つけない。
 */
import type { TrainerDef, TrainerMon } from '../../types';
import { CAST } from '../cast';

const mon = (species: string, level: number, moves?: string[]): TrainerMon => ({ species, level, ...(moves ? { moves } : {}) });

const FIELD = { ai: 2 as const, prize: 60, bgm: 'mh_trainer_battle' };
const GRUNT = { cls: 'ヨハクだん', name: 'ぬりて', ai: 2 as const, prize: 60, bgm: 'mh_yohaku_battle' };

export const TOOMI_TRAINERS: TrainerDef[] = [
  // ---- トオミじま（toomi。60〜63）
  { id: 'mh_to_t_hagure', cls: 'たびの そくずし', name: 'ハグレ', sprite: 'ace_m', ...FIELD,
    party: [mon('taniwatari', 60), mon('meiseki', 61)],
    intro: 'じゅうねん ぶりに あらわれた しま！\nいちばんのりは ゆずれない！',
    lose: 'いちばんのりも\nしょうぶも まけた……。',
    after: 'ふるい とおみだいの したに\nだれかの メモが おちてる らしいよ。' },
  { id: 'mh_to_t_shizuku', cls: 'まじないし', name: 'シズク', sprite: 'mystic', ...FIELD,
    party: [mon('nuritsubushi', 60), mon('shinkirou', 61), mon('kiraboshi', 61)],
    intro: 'きりが はれて、 ふるい こえが\nきこえる。 たしかめさせて。',
    lose: 'こえは あなたの\nみかた みたい。',
    after: 'この しまの いしは ぜんぶ\nむかしの ひとが きざんだ もの。' },
  { id: 'mh_to_t_nagisa', cls: 'ふなのり', name: 'ミオ', sprite: 'sailor', ...FIELD,
    party: [mon('tsurugiuo', 61), mon('mizusashi', 61), mon('kitaboshi', 62)],
    intro: 'どてみちを わたって きたのか！\nうみの おとこと しょうぶ だ！',
    lose: 'しおに\nながされた……！',
    after: 'にしの いりえの しおだまり、\nなにか ひかって いたぞ。' },
  { id: 'mh_to_t_kakeru', cls: 'やまあるき', name: 'カケル', sprite: 'hiker', ...FIELD,
    party: [mon('kanatokage', 62), mon('nagakiba', 62)],
    intro: 'いわの しまは のぼりがいが ある！\nちからだめし だ！',
    lose: 'いわより\nかたかった……。',
    after: 'きたの はなから みると\nきりの おくに とうが ある らしい。' },
  { id: 'mh_to_t_hoshino', cls: 'エリートトレーナー', name: 'ホシノ', sprite: 'ace_f', ...FIELD, prize: 64,
    party: [mon('sorautai', 62), mon('kyokkou', 62), mon('hitsujigumo', 63)],
    intro: 'てんそくの とうに いく まえに\nわたしを こえて いきなさい！',
    lose: 'いいわ。\nとうへの みちを ゆずる。',
    after: 'とうの うえの そらは\nほしが ちかいって いうわ。' },

  // ---- ヨハク団の 本拠（toomi_base_1f〜3f。60〜64）
  { id: 'mh_grunt_to_a', ...GRUNT, sprite: CAST.yohaku_m.trainer,
    party: [mon('kaitou', 60), mon('uwabami', 61)],
    intro: 'ほんきょに ふみこむ とは！\nよはくに かえれ！',
    lose: 'ぬりつぶせ なかった……。',
    after: '……' },
  { id: 'mh_grunt_to_b', ...GRUNT, sprite: CAST.yohaku_f.trainer,
    party: [mon('hauchiwa', 61), mon('dokumidori', 61), mon('samidare', 62)],
    intro: 'だんちょうの ところへは\nいかせない！',
    lose: 'はけが\nおれちゃった……。',
    after: '……' },
  { id: 'mh_grunt_to_c', ...GRUNT, sprite: CAST.yohaku_m.trainer,
    party: [mon('nuritsubushi', 62), mon('kaitou', 62), mon('uwabami', 63)],
    intro: 'カスレさまの ために！\nここで くいとめる！',
    lose: 'くいとめ\nられなかった……。',
    after: '……' },
  { id: 'mh_grunt_to_d', ...GRUNT, sprite: CAST.yohaku_f.trainer,
    party: [mon('samidare', 63), mon('dokumidori', 63), mon('hauchiwa', 64)],
    intro: 'さいごの いっぽ てまえ。\nここが わたしの もちば！',
    lose: 'もちば、\nとられた……。',
    after: '……' },
  // カスレ（幹部・強硬派。さいごの 勝負。みず・あく。エース 67）
  { id: 'mh_admin_kasure_to', cls: 'ヨハクだん かんぶ', name: 'カスレ', sprite: CAST.kasure.trainer, face: 'mh_kasure_grim', ai: 3, prize: 120,
    bgm: 'mh_admin_battle', items: ['drop_l', 'drop_l'],
    party: [mon('hauchiwa', 64), mon('samidare', 64), mon('kageegitsune', 65), mon('kitaboshi', 65), mon('tsurugiuo', 66), mon('shiokaze', 67)],
    intro: 'ふえも ない。 きりも ない。\n…… それでも、 おれは ゆずらん。',
    lose: '…… これで、\nおわりか。',
    after: '……' },
  // 団長 ウスズミ（霧と 身を かくす 戦いかた。エース 70）
  { id: 'mh_boss_usuzumi', cls: 'ヨハクだん だんちょう', name: 'ウスズミ', sprite: CAST.usuzumi.trainer, face: 'mh_usuzumi_stern', ai: 3, prize: 150,
    bgm: 'mh_usuzumi_battle', items: ['drop_l', 'drop_l', 'cure_all'],
    party: [mon('kiriga', 67), mon('minawa', 67), mon('kageegitsune', 68), mon('nuritsubushi', 68), mon('daikyou', 69), mon('yomiakari_mihate', 70)],
    intro: 'ちずに よはくを。\n…… みせて ごらん、 あなたの ちずを。',
    lose: '…… そう。\nそういう ちずも ある のね。',
    after: '……' },
];
