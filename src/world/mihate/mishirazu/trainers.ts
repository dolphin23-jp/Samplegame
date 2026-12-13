/**
 * ミシラズの うみ（第3幕 西）の トレーナー（手持ちの レベルは docs/v2/WORLD.md §5、置きかたは §7.1）。
 * - うみ・こじま・ときの しまの 8 人（しまびと・ふなのり・およぎて・つりびと。50〜56）と
 *   ふたりぐみ「しまびとの きょうだい」（ミツケじまの はま）
 * - ヨハク団: ぬりて 2 人（かがみじまの めいろ。段階 6 / 7 で 52〜54 / 57〜59）、幹部 ニジミ（エース 57 / 62）、
 *   第3幕 さいしょの できごとの ときの タッグ（ニジミ と ぬりて。ハコベと くむ。mh_yohaku_inc == 6）
 * - 試練の 弟子 3 人（52〜54 / 58〜60）と しるべもり オトギ（5 匹 エース 58 / 6 匹 エース 64）
 * 段階は 証の 数（tiers の えらびかた。証 6 で ここに 来たら 段階 6）。
 */
import type { TrainerDef, TrainerMon } from '../../types';
import { CAST } from '../cast';

const mon = (species: string, level: number, moves?: string[]): TrainerMon => ({ species, level, ...(moves ? { moves } : {}) });

/** しまびとは かしこく たたかう（WORLD.md §7.1: しまびと 44・AI 2） */
const ISLE = { ai: 2 as const, prize: 44, bgm: 'mh_trainer_battle' };

export const MISHIRAZU_TRAINERS: TrainerDef[] = [
  // ---- ひがしの うみ
  { id: 'mh_mi_t_umi', cls: 'ふなのり', name: 'ウミジ', sprite: 'sailor', ...ISLE,
    party: [mon('orifune', 51), mon('namitobi', 52)],
    intro: 'きりの うみで しょうぶ とは\nいい どきょう だ！',
    lose: 'きりより こい\nうでまえ だ……。',
    after: 'ブイの あかりは うそを つかない。\nまよったら あかりを さがせ。' },
  { id: 'mh_mi_t_nagi', cls: 'およぎて', name: 'ミナモ', sprite: 'swimmer_f', ...ISLE,
    party: [mon('hanegai', 50), mon('minawa', 52), mon('sangohime', 51)],
    intro: 'きりの なかを およぐの、\nきもちいいの よ！',
    lose: 'あわが はじけちゃった。',
    after: 'あめの ひは うみが かがみ みたいに\nなるの。 ふしぎ でしょ？' },
  // あさの もんの いりえ
  { id: 'mh_mi_t_isari', cls: 'つりびと', name: 'イサリ', sprite: 'fisher', ...ISLE,
    party: [mon('moyamushi', 52), mon('kiriga', 53)],
    intro: 'あさの もんが ひらく ときだけ\nここで つりが できるんだ！',
    lose: 'つりそこねた……。',
    after: 'ゆうがたには みなみの いりえの\nもんが ひらく らしいぞ。' },
  // ---- にしの うみ・ミツケじま
  { id: 'mh_mi_t_shima1', cls: 'しまびと', name: 'オボロ', sprite: 'fisher', ...ISLE,
    party: [mon('kokeshin', 52), mon('hanegai', 51), mon('fuuriri', 53)],
    intro: '…… みつかって しまった か。\nなら しょうぶで わすれて もらう！',
    lose: 'わすれて くれ とは\nもう いえないな。',
    after: 'この こじまの いしは むかしから\nブイの みちの はしの しるし だ。' },
  { id: 'mh_mi_t_oyogi', cls: 'およぎて', name: 'シオン', sprite: 'swimmer_m', ...ISLE,
    party: [mon('namitobi', 53), mon('tobiko', 52)],
    intro: 'ブイを ひとつずつ およいで\nかぞえて いるんだ！ じゃま するなよ！',
    lose: 'いくつまで かぞえたか\nわすれた……。',
    after: 'きたの きりの かべの むこうには\nだれも いけないんだって。' },
  { id: 'mh_mi_t_shima2', cls: 'しまびと', name: 'ゴロウ', sprite: 'hiker', ...ISLE,
    party: [mon('hakuunseki', 54), mon('kokeshin', 53)],
    intro: 'きりの ひは はまに でる。\nよそものも ついでに おいかえす！',
    lose: 'まいった。\nよそものは つよいな。',
    after: 'むらは もりの おく だ。\n…… ほんとは おしえちゃ いけないんだが。' },
  { id: 'mh_mi_d_kyoudai', cls: 'しまびとの きょうだい', name: 'コナミと コシオ', sprite: 'boy', sprite2: 'girl', format: 'double', ...ISLE, prize: 46,
    party: [mon('minawa', 53), mon('fuwaishi', 53), mon('kokeshin', 54), mon('fuuriri', 54)],
    intro: 'ふたりで ひとつ！\nきりの きょうだい の しょうぶ！',
    lose: 'ふたりで まけちゃった……。',
    after: 'むかし、 ぼくらも きりで\nかえりみちを わすれた ことが あるよ。' },
  // ---- ときの しま
  { id: 'mh_mi_t_asa', cls: 'しまびと', name: 'アサギ', sprite: 'lass', ...ISLE,
    party: [mon('moyamushi', 54), mon('konpei', 55)],
    intro: 'あさの しまは あさと ひるだけ。\nいまの うちに しょうぶ よ！',
    lose: 'あさつゆ みたいに\nきえちゃいたい……。',
    after: 'ゆうがたに なると この しまは\nきりの なかへ もどって いくの。' },
  { id: 'mh_mi_t_yoru', cls: 'しまびと', name: 'ヨイ', sprite: 'mystic', ...ISLE,
    party: [mon('kiriga', 55), mon('kageegitsune', 55), mon('ichimatsu', 56)],
    intro: 'よるの しまへ ようこそ。\nかえりみちを わすれないでね。',
    lose: 'よるが あけるのは\nまだ さき なのに……。',
    after: 'この しまで むかし そくずたいの\nひとが ねとまり して いたそうよ。' },

  // ---- ヨハク団（かがみじまの まぼろしの めいろ）
  { id: 'mh_grunt_mi_a', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_m.trainer, ai: 1, prize: 46, bgm: 'mh_yohaku_battle',
    party: [mon('kosodoro', 53), mon('dokugasa_mihate', 54)],
    tiers: {
      6: [mon('kosodoro', 52), mon('dokugasa_mihate', 53), mon('uwabami', 54)],
      7: [mon('kaitou', 57), mon('dokugasa_mihate', 58), mon('uwabami', 59)],
    },
    intro: 'かがみの めいろへ ようこそ！\nでぐちは ないよ！',
    lose: 'かがみに うつった\nじぶんに まけた……。',
    after: 'ニジミさまの まぼろしは\nほんものより ほんもの なんだ。' },
  { id: 'mh_grunt_mi_b', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_f.trainer, ai: 1, prize: 46, bgm: 'mh_yohaku_battle',
    party: [mon('tekage', 53), mon('kageegitsune', 54)],
    tiers: {
      6: [mon('tekage', 52), mon('kageegitsune', 53), mon('daikyou', 54)],
      7: [mon('kageegitsune', 57), mon('kaitou', 58), mon('daikyou', 59)],
    },
    intro: 'うたの いしは もう\nヨハクだんの もの よ！',
    lose: 'うたが きこえなく なった……。',
    after: 'うつらない かがみ が\nある…… なんて いって ないよ？' },
  { id: 'mh_admin_nijimi_mi', cls: 'ヨハクだん かんぶ', name: 'ニジミ', sprite: CAST.nijimi.trainer, face: 'mh_nijimi_grin', ai: 2, prize: 80,
    bgm: 'mh_admin_battle', items: ['drop_max'],
    party: [mon('dokugasa_mihate', 55), mon('kaitou', 55), mon('uwabami', 55), mon('kageegitsune', 56), mon('daikyou', 57)],
    tiers: {
      6: [mon('dokugasa_mihate', 55), mon('kaitou', 55), mon('uwabami', 55), mon('kageegitsune', 56), mon('daikyou', 57)],
      7: [mon('dokugasa_mihate', 60), mon('kaitou', 60), mon('uwabami', 60), mon('abekobe', 60), mon('kageegitsune', 61),
        mon('daikyou', 62)],
    },
    intro: 'さあさあ おたちあい！\nかがみの めいろの ショーの はじまり！', lose: 'あれれ？ かがみが\nわれちゃった？', after: '……' },
  // 第3幕 さいしょの 幹部の できごとの タッグ（ニジミと ぬりて。こちらは ハコベと。mh_yohaku_inc == 6）
  { id: 'mh_tag_mishirazu', cls: 'ヨハクだん', name: 'ニジミと ぬりて', sprite: CAST.nijimi.trainer, sprite2: CAST.yohaku_m.trainer, face: 'mh_nijimi_grin',
    format: 'double', ai: 2, prize: 80, bgm: 'mh_tag_battle',
    party: [mon('dokugasa_mihate', 55), mon('kosodoro', 54), mon('kageegitsune', 56), mon('daikyou', 57)],
    tiers: {
      6: [mon('dokugasa_mihate', 55), mon('kaitou', 54), mon('kageegitsune', 56), mon('daikyou', 57)],
      7: [mon('dokugasa_mihate', 60), mon('kaitou', 59), mon('kageegitsune', 61), mon('daikyou', 62)],
    },
    intro: 'ふたり と ふたり！\nかがみの なかでも にぎやか だねえ！', lose: 'ありゃりゃ、 うつって いたのは\nこっちの まけ すがた だったか！', after: '……' },

  // ---- おとぎの にわ（試練の 弟子 3 人）
  { id: 'mh_tr_mitsuke_1', cls: 'おとぎの でし', name: 'ムカシ', sprite: 'oldwoman', ai: 1, prize: 46, bgm: 'mh_trainer_battle',
    party: [mon('minawa', 52), mon('konpei', 53)],
    tiers: {
      6: [mon('minawa', 52), mon('konpei', 53)],
      7: [mon('minawa', 58), mon('konpei', 58), mon('kiraboshi', 59)],
    },
    intro: 'むかし むかし…… から はじまる\nしょうぶ じゃよ。',
    lose: 'めでたし めでたし、\nじゃな。',
    after: 'おはなしの いたの ことばを\nよく よむんじゃよ。' },
  { id: 'mh_tr_mitsuke_2', cls: 'おとぎの でし', name: 'カタリ', sprite: 'lass', ai: 1, prize: 46, bgm: 'mh_trainer_battle',
    party: [mon('kagamimori', 53), mon('fuwaishi', 53)],
    tiers: {
      6: [mon('kagamimori', 53), mon('fuwaishi', 53)],
      7: [mon('kagamimori', 59), mon('fuwaishi', 59), mon('sangohime', 59)],
    },
    intro: 'きりの なかの おはなし、\nちゃんと きいて きた？',
    lose: 'おはなしの つづきは\nあなたが かいて。',
    after: 'つぎの にわは ゆうがた みたいに\nくらいの。 あしもとに きを つけて。' },
  { id: 'mh_tr_mitsuke_3', cls: 'おとぎの でし', name: 'ツムギ', sprite: 'mystic', ai: 1, prize: 46, bgm: 'mh_trainer_battle',
    party: [mon('kiriga', 54), mon('kiraboshi', 54)],
    tiers: {
      6: [mon('kiriga', 53), mon('kiraboshi', 54), mon('kokeshin', 54)],
      7: [mon('kiriga', 59), mon('kiraboshi', 60), mon('ichimatsu', 60)],
    },
    intro: 'オトギさまの まえの さいごの\nページ。 わたしが まもる！',
    lose: 'しおりを はさんで\nおきます……。',
    after: 'オトギさまは おくの いずみの\nそばで まって いるわ。' },
  // しるべもり オトギ（フェアリー。段階 6: 5 匹 エース 58／段階 7: 6 匹 エース 64）
  { id: 'mh_leader_otogi', cls: 'しるべもり', name: 'オトギ', sprite: CAST.otogi.trainer, face: 'mh_otogi_stare', ai: 3, prize: 110,
    bgm: 'mh_leader_battle', items: ['drop_max', 'drop_max'],
    party: [mon('kagamimori', 56), mon('sangohime', 56), mon('minawa', 57), mon('kiraboshi', 57), mon('ichimatsu', 58)],
    tiers: {
      6: [
        mon('kagamimori', 56),
        mon('sangohime', 56),
        mon('minawa', 57, ['kiri_no_shizuku', 'kiri_no_inori', 'yurikago_uta']),
        mon('kiraboshi', 57, ['yumeiro_hikari', 'tsukiakari_hou', 'uruuru_onegai']),
        mon('ichimatsu', 58, ['shimagakushi_no_kiri', 'tsukiakari_hou', 'yurikago_uta', 'asamoya_niwa']),
      ],
      7: [
        mon('kagamimori', 61),
        mon('sangohime', 61),
        mon('abekobe', 62),
        mon('minawa', 62, ['kiri_no_shizuku', 'kiri_no_inori', 'yurikago_uta']),
        mon('kiraboshi', 63, ['yumeiro_hikari', 'tsukiakari_hou', 'uruuru_onegai']),
        mon('ichimatsu', 64, ['shimagakushi_no_kiri', 'tsukiakari_hou', 'yurikago_uta', 'asamoya_niwa']),
      ],
    },
    intro: 'むかし むかし…… と いっても、\nきのうの はなし だけどね。',
    lose: 'おやおや。 おはなしの\nおわりかたを かえられちゃった。',
    after: 'ちずに かく か かかないか。\nそれを えらぶのも たびの うち さ。' },
];
