/**
 * ソコゾラ（第2幕 南）の トレーナー（手持ちの レベルは docs/v2/WORLD.md §5、置きかたは §7）。
 * - いりぐちどう 2 人（31〜33）・町の ほりびと 3 人（依頼 Q48。33〜35）
 * - ほしぞこの ほら 3 人 ＋ ふたりぐみ「ほしよみの ふたご」（35〜38。道から すこし はずれた 所。よけて とおれる）
 * - 地底湖 2 人（34〜37）
 * - ヨハク団: ぬりて 2 人（段階 3 / 4 / 5 で 39〜41 / 45〜47 / 51〜53）、幹部 ボカシ（エース 43 / 49 / 55）、
 *   2 つめの できごとの ときの タッグ（ボカシ と ぬりて。ハコベと くむ）
 * - 試練の 弟子 3 人（38〜40 / 44〜46 / 50〜52）と しるべもり ユメジ（4 匹 46 / 5 匹 52 / 5 匹 58）
 * 段階は 証の 数（tiers の えらびかた。証 3 で ここに 来たら 段階 3）。
 */
import type { TrainerDef, TrainerMon } from '../../types';
import { bossParty } from '../bossBuild';
import { CAST } from '../cast';

const mon = (species: string, level: number, moves?: string[]): TrainerMon => ({ species, level, ...(moves ? { moves } : {}) });

const ROUTE = { ai: 1 as const, prize: 34, bgm: 'mh_trainer_battle' };

export const SOKOZORA_TRAINERS: TrainerDef[] = [
  // ---- いりぐちどう
  { id: 'mh_so_t_kaneto', cls: 'ほりびと', name: 'カネト', sprite: 'mh_miner', ...ROUTE,
    party: [mon('dokumi', 31), mon('kiraseki', 32)],
    intro: 'くらやみで めが なれる まえに\nしょうぶ だ！',
    lose: 'くらくて てもとが\nみえなかった……。',
    after: '結晶の 灯を ともすと\nとおくまで みえる ように なるぞ。' },
  { id: 'mh_so_t_hoshino', cls: 'ほしよみ', name: 'ホシノ', sprite: 'mh_starreader', ...ROUTE,
    party: [mon('itoboshi', 32), mon('mowatake_mihate', 32), mon('kujiko', 33)],
    intro: 'くらやみに ひかる いとが みえる？\nほしよみの しょうぶ よ。',
    lose: 'ほしの めぐりが\nわるかった みたい。',
    after: 'てんじょうの ほしは うえの\nそらと おなじ じかんを うつすの。' },

  // ---- ソコゾラの ほりびと（依頼 Q48 ほりびと 3れんせん。町の みなみひがしの ほりば）
  { id: 'mh_so_h_ichi', cls: 'ほりびと', name: 'イチ', sprite: 'mh_miner', ...ROUTE,
    party: [mon('kiraseki', 33), mon('dokumi', 33)],
    intro: 'かしらに いわれた！\nまずは いちばん てっぽう！',
    lose: 'ほりかたが あまかった！',
    after: 'つぎは ニの ばん だ。\nあいつは しぶといぞ。' },
  { id: 'mh_so_h_ni', cls: 'ほりびと', name: 'ニノ', sprite: 'mh_miner', ...ROUTE,
    party: [mon('mowatake_mihate', 33), mon('kiraseki', 34), mon('uwabami', 33)],
    intro: 'いちが まけたか。\nなら おれが ほりかえす！',
    lose: 'いわより かたい\nうでだ……。',
    after: 'さいごは ミツ。\nかしらの いちばん でし だ。' },
  { id: 'mh_so_h_mitsu', cls: 'ほりびと', name: 'ミツ', sprite: 'mh_miner', ...ROUTE, prize: 38,
    party: [mon('dokumidori', 34), mon('kiraseki', 35), mon('chikaboshi', 35)],
    intro: 'ふたりを やぶった？\nほりびとの いじ、 みせて やる！',
    lose: 'かしらに なんて\nいおう……。',
    after: 'かしらに ほうこく して こい。\nみとめて くれる はずだ。' },

  // ---- ほしぞこの ほら
  { id: 'mh_so_d_kagami', cls: 'ほしよみ', name: 'カガミ', sprite: 'mh_starreader', ...ROUTE,
    party: [mon('chikaboshi', 36), mon('kiraseki', 35)],
    intro: 'ひかりは まっすぐ すすむ。\nしょうぶも まっすぐ いく わ！',
    lose: 'まがって しまった……。',
    after: 'かがみの 結晶は さわると\nむきが かわる。 ためして みて。' },
  { id: 'mh_so_d_gen', cls: 'ほりびと', name: 'ゲン', sprite: 'mh_miner', ...ROUTE,
    party: [mon('dokumidori', 36), mon('uwabami', 36), mon('kiraseki', 37)],
    intro: 'おくで しろい ふくの れんちゅうが\nほってる。 おまえも なかまか！？',
    lose: 'ちがう みたいだな……\nわるかった。',
    after: 'やつら きりしょうを ほってる。\nあれは そらの ねっこ なのに。' },
  { id: 'mh_so_d_yomi', cls: 'ほしよみ', name: 'ヨミ', sprite: 'mh_starreader', ...ROUTE,
    party: [mon('dokugasa_mihate', 37), mon('koumorigasa', 37)],
    intro: 'よみの ほしが いって いるわ。\nあなたと たたかえ って。',
    lose: 'ほしの いう ことも\nはずれる のね。',
    after: 'ここは ほしぞこ。 ほしが おちて\nねむる ところ だと いわれて いるの。' },
  { id: 'mh_so_d_futago', cls: 'ほしよみの ふたご', name: 'ルナと ソル', sprite: 'mh_starreader', sprite2: 'mh_starreader', format: 'double', ...ROUTE, prize: 40,
    party: [mon('itoboshi', 35), mon('chikaboshi', 36), mon('mowatake_mihate', 35), mon('dokugasa_mihate', 37)],
    intro: 'ふたりで よむ ほしは\nふたつの みちを しめすの！',
    lose: 'ふたつの みちが\nどっちも ふさがった……。',
    after: 'ひるの そらと よるの そら。\nふたりで ひとつ なの。' },

  // ---- 地底湖
  { id: 'mh_so_l_nagi', cls: 'つりびと', name: 'ナギ', sprite: 'fisher', ...ROUTE,
    party: [mon('pirihige', 34), mon('higeakari', 36)],
    intro: 'ひげの ひかる さかなを\nつって いたんだ。 しょうぶ！',
    lose: 'いとが きれた……。',
    after: 'ちていこの そこに むかしの\nえが ある らしいよ。' },
  { id: 'mh_so_l_suzu', cls: 'ふなびと', name: 'スズ', sprite: 'sailor', ...ROUTE,
    party: [mon('higeakari', 36), mon('dokumidori', 36), mon('pirihige', 37)],
    intro: 'ひげの あかりを たよりに\nこぐの。 あなたの あかりは？',
    lose: 'あかるい うでね……！',
    after: 'ふかい ふちは もぐりめんが\nあれば もぐれる って はなしよ。' },

  // ---- ヨハク団（ほしぞこの ほら。段階 3 / 4 / 5）
  { id: 'mh_grunt_so_a', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_m.trainer, ai: 1, prize: 40, bgm: 'mh_yohaku_battle',
    party: [mon('kaitou', 40), mon('uwabami', 39)],
    tiers: {
      3: [mon('kaitou', 40), mon('uwabami', 39)],
      4: [mon('kaitou', 46), mon('uwabami', 45), mon('raiun', 45)],
      5: [mon('kaitou', 52), mon('uwabami', 51), mon('raiun', 52)],
    },
    intro: 'ほりの じゃまは させない！\nよはくに かえれ！',
    lose: 'ぬりのこし…… た……。',
    after: '……' },
  { id: 'mh_grunt_so_b', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_f.trainer, ai: 1, prize: 40, bgm: 'mh_yohaku_battle',
    party: [mon('hauchiwa', 40), mon('raiun', 41)],
    tiers: {
      3: [mon('hauchiwa', 40), mon('raiun', 41)],
      4: [mon('hauchiwa', 46), mon('raiun', 47), mon('kaitou', 46)],
      5: [mon('hauchiwa', 52), mon('raiun', 53), mon('kaitou', 52)],
    },
    intro: 'きりしょうは わたさない！\nはけさばきを みせて やる！',
    lose: 'インクが…… かすれた……。',
    after: '……' },
  // 幹部 ボカシ（ひとりで たたかう とき。エース キツネの かげ 43 / 49 / 55）
  { id: 'mh_admin_bokashi_so', cls: 'ヨハクだん かんぶ', name: 'ボカシ', sprite: CAST.bokashi.trainer, face: 'mh_bokashi_mask_fight',
    ai: 3, prize: 90, bgm: 'mh_admin_battle',
    party: bossParty([mon('koumorigasa', 41), mon('dokugasa_mihate', 42), mon('kageegitsune', 43)]),
    tiers: {
      3: bossParty([mon('koumorigasa', 41), mon('dokugasa_mihate', 42), mon('kageegitsune', 43)]),
      4: bossParty([mon('koumorigasa', 47), mon('dokugasa_mihate', 48), mon('kaitou', 47), mon('kageegitsune', 49)]),
      5: bossParty([mon('koumorigasa', 53), mon('dokugasa_mihate', 54), mon('kaitou', 53), mon('raiun', 53), mon('kageegitsune', 55)]),
    },
    intro: '…… また あなた。\nここは もう ちずに ない ばしょ。',
    lose: '…… つよく なったのね。\nほんとうに。',
    after: '……' },
  // 2 つめの できごとの ときの タッグ（ボカシ と ぬりて。こちらは ハコベと くむ。partners.ts の hakobe_tag2）
  { id: 'mh_admin_tag_sokozora', cls: 'ヨハクだん', name: 'ボカシと ぬりて', sprite: CAST.bokashi.trainer, sprite2: CAST.yohaku_m.trainer,
    face: 'mh_bokashi_mask_fight', format: 'double', ai: 3, prize: 90, bgm: 'mh_admin_battle',
    party: bossParty([mon('koumorigasa', 47), mon('kaitou', 46), mon('dokugasa_mihate', 48), mon('kageegitsune', 49)]),
    tiers: {
      4: bossParty([mon('koumorigasa', 47), mon('kaitou', 46), mon('dokugasa_mihate', 48), mon('kageegitsune', 49)]),
      5: bossParty([mon('koumorigasa', 53), mon('kaitou', 52), mon('dokugasa_mihate', 54), mon('kageegitsune', 55)]),
    },
    intro: '…… ふたり なら、\nこちらも ふたりで。',
    lose: '…… いい コンビね。',
    after: '……' },

  // ---- ほしよみの まど（弟子 段階 3 / 4 / 5 で 38〜40 / 44〜46 / 50〜52）
  { id: 'mh_tr_sokozora_1', cls: 'ほしよみの でし', name: 'サジ', sprite: 'mh_starreader', ai: 1, prize: 40, bgm: 'mh_trainer_battle',
    party: [mon('chikaboshi', 38), mon('kujiko', 39)],
    tiers: {
      3: [mon('chikaboshi', 38), mon('kujiko', 39)],
      4: [mon('chikaboshi', 44), mon('kujiko', 45)],
      5: [mon('chikaboshi', 50), mon('daikichi', 51)],
    },
    intro: 'はじまりの まどの サジ！\nほしは した から よむ のさ。',
    lose: 'よみが あまかった……。',
    after: 'ひくい ほしから たかい ほしへ。\nみなみから きた だよ。' },
  { id: 'mh_tr_sokozora_2', cls: 'ほしよみの でし', name: 'カナエ', sprite: 'lass', ai: 1, prize: 40, bgm: 'mh_trainer_battle',
    party: [mon('dokugasa_mihate', 39), mon('chikaboshi', 39), mon('kujiko', 40)],
    tiers: {
      3: [mon('dokugasa_mihate', 39), mon('chikaboshi', 39), mon('kujiko', 40)],
      4: [mon('dokugasa_mihate', 45), mon('chikaboshi', 45), mon('daikichi', 46)],
      5: [mon('dokugasa_mihate', 51), mon('chikaboshi', 51), mon('daikichi', 52)],
    },
    intro: 'かがみの まどの カナエ！\nうつった ものを しんじちゃ だめ よ。',
    lose: 'うらの うらを\nよまれた……！',
    after: 'かがみに うつる ひだりは\nほんとうは みぎ。 わかる？' },
  { id: 'mh_tr_sokozora_3', cls: 'ほしよみの でし', name: 'トキワ', sprite: 'mh_starreader', ai: 1, prize: 40, bgm: 'mh_trainer_battle',
    party: [mon('kagiwake', 39), mon('dokugasa_mihate', 40), mon('fuuriri', 40)],
    tiers: {
      3: [mon('kagiwake', 39), mon('dokugasa_mihate', 40), mon('fuuriri', 40)],
      4: [mon('kagiwake', 45), mon('dokugasa_mihate', 46), mon('fuuriri', 46)],
      5: [mon('kagiwake', 51), mon('dokugasa_mihate', 52), mon('fuuriri', 52)],
    },
    intro: 'ときの まどの トキワ！\nいまは ひる？ それとも よる？',
    lose: 'じかんぎれ……\nいや、 わたしの まけ。',
    after: 'ときの まどは そとの じかんで\nこたえが かわる。 よく みて。' },

  // ---- しるべもり ユメジ（エスパー。段階 3: 4 匹 Lv46 / 4: 5 匹 Lv52 / 5: 5 匹 Lv58）
  // 3: ねむらせる 技と エスパー。4: おそい ほうが 先に うごく 部屋（さかさまのへや）。5: エスパーの エース ＋ 先読みの 守り
  { id: 'mh_leader_yumeji', cls: 'しるべもり', name: 'ユメジ', sprite: CAST.yumeji.trainer, face: 'mh_yumeji_serious', ai: 2, prize: 100,
    bgm: 'mh_leader_battle', items: ['drop_l'],
    party: bossParty([mon('dokugasa_mihate', 45), mon('chikaboshi', 45), mon('daikichi', 45), mon('fuuriri', 46)]),
    tiers: {
      3: bossParty([
        mon('dokugasa_mihate', 45, ['yumeutsutsu_niwa', 'kokoro_oonami', 'doku_dango']),
        mon('chikaboshi', 45, ['hoshizora_no_ito', 'kagami_tobari', 'yuragi_nenpa']),
        mon('daikichi', 45),
        mon('fuuriri', 46, ['fushigina_katamari', 'kokoro_oonami', 'yumeutsutsu_niwa']),
      ]),
      4: bossParty([
        mon('dokugasa_mihate', 51, ['yumeutsutsu_niwa', 'kokoro_oonami', 'doku_dango']),
        mon('chikaboshi', 51, ['hoshizora_no_ito', 'kagami_tobari', 'yuragi_nenpa']),
        mon('kagiwake', 51, ['sakasama_heya', 'hirameki_zutsuki']),
        mon('daikichi', 51),
        mon('meiseki', 52, ['sakasama_heya', 'kokoro_oonami', 'suishou_no_me']),
      ]),
      5: bossParty([
        mon('dokugasa_mihate', 57, ['yumeutsutsu_niwa', 'kokoro_oonami', 'doku_dango']),
        mon('meiseki', 57, ['sakasama_heya', 'kokoro_oonami', 'suishou_no_me']),
        mon('kagiwake', 57, ['sakasama_heya', 'hirameki_zutsuki']),
        mon('chikaboshi', 57, ['hoshizora_no_ito', 'kagami_tobari', 'yuragi_nenpa']),
        mon('kiraboshi', 58, ['kokoro_oonami', 'gacchiri_guard', 'tsukiakari_hou', 'yumeutsutsu_niwa']),
      ]),
    },
    intro: 'ほしは した にも ある。\nみあげ かた しだい さ。',
    lose: '…… ふあ。 めが さめた。\nきみの かちだ。',
    after: 'そこの そらが また\nあかるく なった。 ありがとう。' },
];
