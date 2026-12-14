/**
 * ミシラズの うみ（第3幕 西）の トレーナー（手持ちの レベルは docs/v2/WORLD.md §5、置きかたは §7.1）。
 * - うみ・こじま・ときの しまの 8 人（しまびと・ふなのり・およぎて・つりびと。55〜61）と
 *   ふたりぐみ「しまびとの きょうだい」（ミツケじまの はま）
 * - ヨハク団: ぬりて 2 人（かがみじまの めいろ。段階 6 / 7 で 58〜60 / 63〜65）、幹部 ニジミ（エース 63 / 68）、
 *   第3幕 2 つめの できごとの ときの タッグ（ニジミ と ぬりて。ハコベと くむ。mh_yohaku_inc == 7）
 * - 試練の 弟子 3 人（58〜60 / 64〜66）と しるべもり オトギ（5 匹 エース 64 / 6 匹 エース 70）
 * 段階は 証の 数（tiers の えらびかた。証 6 で ここに 来たら 段階 6）。
 */
import type { TrainerDef, TrainerMon } from '../../types';
import { bossParty } from '../bossBuild';

/** オトギは ねむりと きりで ねばるので、たっぷりのみ まで もたせると つよすぎる（docs/v2/BALANCE.md） */
const NO_BERRY = { berries: false };
import { CAST } from '../cast';

const mon = (species: string, level: number, moves?: string[]): TrainerMon => ({ species, level, ...(moves ? { moves } : {}) });

/** しまびとは かしこく たたかう（WORLD.md §7.1: しまびと 44・AI 2） */
const ISLE = { ai: 2 as const, prize: 44, bgm: 'mh_trainer_battle' };

export const MISHIRAZU_TRAINERS: TrainerDef[] = [
  // ---- ひがしの うみ
  { id: 'mh_mi_t_umi', cls: 'ふなのり', name: 'ウミジ', sprite: 'sailor', ...ISLE,
    party: [mon('orifune', 56), mon('namitobi', 57)],
    intro: 'きりの うみで しょうぶ とは\nいい どきょう だ！',
    lose: 'きりより こい\nうでまえ だ……。',
    after: 'ブイの あかりは うそを つかない。\nまよったら あかりを さがせ。' },
  { id: 'mh_mi_t_nagi', cls: 'およぎて', name: 'ミナモ', sprite: 'swimmer_f', ...ISLE,
    party: [mon('hanegai', 55), mon('minawa', 57), mon('sangohime', 56)],
    intro: 'きりの なかを およぐの、\nきもちいいの よ！',
    lose: 'あわが はじけちゃった。',
    after: 'あめの ひは うみが かがみ みたいに\nなるの。 ふしぎ でしょ？' },
  // あさの もんの いりえ
  { id: 'mh_mi_t_isari', cls: 'つりびと', name: 'イサリ', sprite: 'fisher', ...ISLE,
    party: [mon('moyamushi', 57), mon('kiriga', 58)],
    intro: 'あさの もんが ひらく ときだけ\nここで つりが できるんだ！',
    lose: 'つりそこねた……。',
    after: 'ゆうがたには みなみの いりえの\nもんが ひらく らしいぞ。' },
  // ---- にしの うみ・ミツケじま
  { id: 'mh_mi_t_shima1', cls: 'しまびと', name: 'オボロ', sprite: 'fisher', ...ISLE,
    party: [mon('kokeshin', 57), mon('hanegai', 56), mon('fuuriri', 58)],
    intro: '…… みつかって しまった か。\nなら しょうぶで わすれて もらう！',
    lose: 'わすれて くれ とは\nもう いえないな。',
    after: 'この こじまの いしは むかしから\nブイの みちの はしの しるし だ。' },
  { id: 'mh_mi_t_oyogi', cls: 'およぎて', name: 'シオン', sprite: 'swimmer_m', ...ISLE,
    party: [mon('namitobi', 58), mon('tobiko', 57)],
    intro: 'ブイを ひとつずつ およいで\nかぞえて いるんだ！ じゃま するなよ！',
    lose: 'いくつまで かぞえたか\nわすれた……。',
    after: 'きたの きりの かべの むこうには\nだれも いけないんだって。' },
  { id: 'mh_mi_t_shima2', cls: 'しまびと', name: 'ゴロウ', sprite: 'hiker', ...ISLE,
    party: [mon('hakuunseki', 59), mon('kokeshin', 58)],
    intro: 'きりの ひは はまに でる。\nよそものも ついでに おいかえす！',
    lose: 'まいった。\nよそものは つよいな。',
    after: 'むらは もりの おく だ。\n…… ほんとは おしえちゃ いけないんだが。' },
  { id: 'mh_mi_d_kyoudai', cls: 'しまびとの きょうだい', name: 'コナミと コシオ', sprite: 'boy', sprite2: 'girl', format: 'double', ...ISLE, prize: 46,
    party: [mon('minawa', 58), mon('fuwaishi', 58), mon('kokeshin', 59), mon('fuuriri', 59)],
    intro: 'ふたりで ひとつ！\nきりの きょうだい の しょうぶ！',
    lose: 'ふたりで まけちゃった……。',
    after: 'むかし、 ぼくらも きりで\nかえりみちを わすれた ことが あるよ。' },
  // ---- ときの しま
  { id: 'mh_mi_t_asa', cls: 'しまびと', name: 'アサギ', sprite: 'lass', ...ISLE,
    party: [mon('moyamushi', 59), mon('konpei', 60)],
    intro: 'あさの しまは あさと ひるだけ。\nいまの うちに しょうぶ よ！',
    lose: 'あさつゆ みたいに\nきえちゃいたい……。',
    after: 'ゆうがたに なると この しまは\nきりの なかへ もどって いくの。' },
  { id: 'mh_mi_t_yoru', cls: 'しまびと', name: 'ヨイ', sprite: 'mystic', ...ISLE,
    party: [mon('kiriga', 60), mon('kageegitsune', 60), mon('ichimatsu', 61)],
    intro: 'よるの しまへ ようこそ。\nかえりみちを わすれないでね。',
    lose: 'よるが あけるのは\nまだ さき なのに……。',
    after: 'この しまで むかし そくずたいの\nひとが ねとまり して いたそうよ。' },

  // ---- ヨハク団（かがみじまの まぼろしの めいろ）
  { id: 'mh_grunt_mi_a', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_m.trainer, ai: 1, prize: 46, bgm: 'mh_yohaku_battle',
    party: [mon('kosodoro', 59), mon('dokugasa_mihate', 60)],
    tiers: {
      6: [mon('kosodoro', 58), mon('dokugasa_mihate', 59), mon('uwabami', 60)],
      7: [mon('kaitou', 63), mon('dokugasa_mihate', 64), mon('uwabami', 65)],
    },
    intro: 'かがみの めいろへ ようこそ！\nでぐちは ないよ！',
    lose: 'かがみに うつった\nじぶんに まけた……。',
    after: 'ニジミさまの まぼろしは\nほんものより ほんもの なんだ。' },
  { id: 'mh_grunt_mi_b', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_f.trainer, ai: 1, prize: 46, bgm: 'mh_yohaku_battle',
    party: [mon('tekage', 59), mon('kageegitsune', 60)],
    tiers: {
      6: [mon('tekage', 58), mon('kageegitsune', 59), mon('daikyou', 60)],
      7: [mon('kageegitsune', 63), mon('kaitou', 64), mon('daikyou', 65)],
    },
    intro: 'うたの いしは もう\nヨハクだんの もの よ！',
    lose: 'うたが きこえなく なった……。',
    after: 'うつらない かがみ が\nある…… なんて いって ないよ？' },
  { id: 'mh_admin_nijimi_mi', cls: 'ヨハクだん かんぶ', name: 'ニジミ', sprite: CAST.nijimi.trainer, face: 'mh_nijimi_grin', ai: 2, prize: 80,
    bgm: 'mh_admin_battle', items: ['drop_max'],
    party: bossParty([mon('dokugasa_mihate', 61), mon('kaitou', 61), mon('uwabami', 61), mon('kageegitsune', 62), mon('daikyou', 63)]),
    tiers: {
      6: bossParty([mon('dokugasa_mihate', 61), mon('kaitou', 61), mon('uwabami', 61), mon('kageegitsune', 62), mon('daikyou', 63)]),
      7: bossParty([mon('dokugasa_mihate', 66), mon('kaitou', 66), mon('uwabami', 66), mon('abekobe', 66), mon('kageegitsune', 67),
        mon('daikyou', 68)]),
    },
    intro: 'さあさあ おたちあい！\nかがみの めいろの ショーの はじまり！', lose: 'あれれ？ かがみが\nわれちゃった？', after: '……' },
  // 第3幕 2 つめの 幹部の できごとの タッグ（ニジミと ぬりて。こちらは ハコベと。mh_yohaku_inc == 7）
  { id: 'mh_tag_mishirazu', cls: 'ヨハクだん', name: 'ニジミと ぬりて', sprite: CAST.nijimi.trainer, sprite2: CAST.yohaku_m.trainer, face: 'mh_nijimi_grin',
    format: 'double', ai: 2, prize: 80, bgm: 'mh_tag_battle',
    party: bossParty([mon('dokugasa_mihate', 61), mon('kosodoro', 60), mon('kageegitsune', 62), mon('daikyou', 63)]),
    tiers: {
      6: bossParty([mon('dokugasa_mihate', 61), mon('kaitou', 60), mon('kageegitsune', 62), mon('daikyou', 63)]),
      7: bossParty([mon('dokugasa_mihate', 66), mon('kaitou', 65), mon('kageegitsune', 67), mon('daikyou', 68)]),
    },
    intro: 'ふたり と ふたり！\nかがみの なかでも にぎやか だねえ！', lose: 'ありゃりゃ、 うつって いたのは\nこっちの まけ すがた だったか！', after: '……' },

  // ---- おとぎの にわ（試練の 弟子 3 人）
  { id: 'mh_tr_mitsuke_1', cls: 'おとぎの でし', name: 'ムカシ', sprite: 'oldwoman', ai: 1, prize: 46, bgm: 'mh_trainer_battle',
    party: [mon('minawa', 58), mon('konpei', 59)],
    tiers: {
      6: [mon('minawa', 58), mon('konpei', 59)],
      7: [mon('minawa', 64), mon('konpei', 64), mon('kiraboshi', 65)],
    },
    intro: 'むかし むかし…… から はじまる\nしょうぶ じゃよ。',
    lose: 'めでたし めでたし、\nじゃな。',
    after: 'おはなしの いたの ことばを\nよく よむんじゃよ。' },
  { id: 'mh_tr_mitsuke_2', cls: 'おとぎの でし', name: 'カタリ', sprite: 'lass', ai: 1, prize: 46, bgm: 'mh_trainer_battle',
    party: [mon('kagamimori', 59), mon('fuwaishi', 59)],
    tiers: {
      6: [mon('kagamimori', 59), mon('fuwaishi', 59)],
      7: [mon('kagamimori', 65), mon('fuwaishi', 65), mon('sangohime', 65)],
    },
    intro: 'きりの なかの おはなし、\nちゃんと きいて きた？',
    lose: 'おはなしの つづきは\nあなたが かいて。',
    after: 'つぎの にわは ゆうがた みたいに\nくらいの。 あしもとに きを つけて。' },
  { id: 'mh_tr_mitsuke_3', cls: 'おとぎの でし', name: 'ツムギ', sprite: 'mystic', ai: 1, prize: 46, bgm: 'mh_trainer_battle',
    party: [mon('kiriga', 60), mon('kiraboshi', 60)],
    tiers: {
      6: [mon('kiriga', 59), mon('kiraboshi', 60), mon('kokeshin', 60)],
      7: [mon('kiriga', 65), mon('kiraboshi', 66), mon('ichimatsu', 66)],
    },
    intro: 'オトギさまの まえの さいごの\nページ。 わたしが まもる！',
    lose: 'しおりを はさんで\nおきます……。',
    after: 'オトギさまは おくの いずみの\nそばで まって いるわ。' },
  // しるべもり オトギ（フェアリー。段階 6: 5 匹 エース 64／段階 7: 6 匹 エース 70）
  { id: 'mh_leader_otogi', cls: 'しるべもり', name: 'オトギ', sprite: CAST.otogi.trainer, face: 'mh_otogi_stare', ai: 3, prize: 110,
    bgm: 'mh_leader_battle', items: ['drop_max', 'drop_max'],
    party: bossParty([mon('kagamimori', 62), mon('sangohime', 62), mon('minawa', 63), mon('kiraboshi', 63), mon('ichimatsu', 64)], NO_BERRY),
    tiers: {
      6: bossParty([
        mon('kagamimori', 62),
        mon('sangohime', 62),
        mon('minawa', 63, ['kiri_no_shizuku', 'asamoya_niwa', 'tsukiyo_iyashi']),
        mon('kiraboshi', 63, ['yumeiro_hikari', 'tsukiakari_hou', 'uruuru_onegai']),
        mon('ichimatsu', 64, ['obake_dama', 'tsukiakari_hou', 'yurikago_uta', 'asamoya_niwa']),
      ], NO_BERRY),
      7: bossParty([
        mon('kagamimori', 67),
        mon('sangohime', 67),
        mon('abekobe', 68),
        mon('minawa', 68, ['kiri_no_shizuku', 'asamoya_niwa', 'tsukiyo_iyashi']),
        mon('kiraboshi', 69, ['yumeiro_hikari', 'tsukiakari_hou', 'uruuru_onegai']),
        mon('ichimatsu', 70, ['obake_dama', 'tsukiakari_hou', 'yurikago_uta', 'asamoya_niwa']),
      ], NO_BERRY),
    },
    intro: 'むかし むかし…… と いっても、\nきのうの はなし だけどね。',
    lose: 'おやおや。 おはなしの\nおわりかたを かえられちゃった。',
    after: 'ちずに かく か かかないか。\nそれを えらぶのも たびの うち さ。' },
];
