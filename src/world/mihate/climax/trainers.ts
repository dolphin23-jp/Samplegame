/**
 * 第3幕の おわりの トレーナー（レベルは docs/v2/WORLD.md §5。きりの ね は 65〜71、タッグの エース 76（証 7 なら 74。BALANCE.md §4 で +3））。
 * - ボカシ 2（のろし台 3 かい。C5）: 第2幕の ソコゾラ（エース 43〜57）より ずっと つよい 5 匹
 * - ケイ 4（ノロシ。C6）: ケイ 3 の 4 匹に うつしみ を 足して 5 匹。主人公の 最初の 1 匹で 3 とおり（_a/_b/_c）
 * - カスレと ニジミ（きりの ね。C9。ハコベと タッグ。ダブル）
 * - きりの ね の ぬりて 2 人
 */
import type { TrainerDef, TrainerMon } from '../../types';
import { bossParty } from '../bossBuild';
import { CAST } from '../cast';
import { keiTrainerId } from '../story';

const mon = (species: string, level: number): TrainerMon => ({ species, level });

/** ボカシ 2 の 手持ち（証 7 で 67〜69、証 8 で 71〜73） */
const bokashiParty = (lv: number): TrainerMon[] => bossParty([
  mon('koumorigasa', lv), mon('dokugasa_mihate', lv), mon('kaitou', lv + 1), mon('nuritsubushi', lv + 1), mon('kageegitsune', lv + 2),
]);

/** ケイの 1 匹めの 3 だんめ（chuuban/trainers.ts の KEI_ACE と おなじ） */
const KEI_ACE = ['noroshigami', 'kitaboshi', 'kokeyama'] as const;

const KEI4 = {
  cls: 'みならい', name: 'ケイ', sprite: CAST.kei.trainer, face: 'mh_kei_determined', prize: 80, ai: 3 as const, bgm: 'mh_rival_battle',
  items: ['drop_max'],
  intro: 'あたまを ひやしたい。\nしょうぶ しろ。',
  lose: '…… つめたい ほうが\nよく みえる。',
  after: '…… モトイへ いく。',
};
/** ケイ 4（ケイ 3 の 4 匹 ＋ うつしみ。証 7 で 68〜70、証 8 で 71〜73） */
const kei4Party = (i: number, lv: number): TrainerMon[] => bossParty([
  mon('sorautai', lv), mon('kagehakari', lv), mon('kanatokage', lv + 1), mon('utsushimi', lv + 1), mon(KEI_ACE[i], lv + 2),
]);
const kei4 = (i: number): TrainerDef => ({
  id: keiTrainerId('mh_kei4', i), ...KEI4, party: kei4Party(i, 68), tiers: { 7: kei4Party(i, 68), 8: kei4Party(i, 71) },
});

const GRUNT = { cls: 'ヨハクだん', ai: 2 as const, prize: 60, bgm: 'mh_yohaku_battle' };

export const CLIMAX_TRAINERS: TrainerDef[] = [
  // ---- C5 ボカシ 2（のろし台 3 かい）
  { id: 'mh_admin_bokashi_no', cls: 'ヨハクだん かんぶ', name: 'ボカシ', sprite: CAST.bokashi.trainer, face: 'mh_bokashi_mask_fight',
    ai: 3, prize: 100, bgm: 'mh_admin_battle', items: ['drop_max', 'drop_max'],
    party: bokashiParty(67), tiers: { 7: bokashiParty(67), 8: bokashiParty(71) },
    intro: '…… めんの したを\nみたいなら、 かって みせて。',
    lose: '…… そう。\nもう、 かくす ひつようも ない。',
    after: '……' },
  // ---- C6 ケイ 4（ノロシ）
  kei4(0), kei4(1), kei4(2),
  // ---- C9 カスレと ニジミ（きりの ね。ハコベと タッグ）
  { id: 'mh_admin_kasure_nijimi_kn', cls: 'ヨハクだん かんぶ', name: 'カスレと ニジミ', sprite: CAST.kasure.trainer, sprite2: CAST.nijimi.trainer,
    face: 'mh_kasure_angry', format: 'double', ai: 3, prize: 120, bgm: 'mh_tag_battle', items: ['drop_max'],
    party: bossParty([mon('hauchiwa', 74), mon('abekobe', 74), mon('samidare', 74), mon('daikyou', 75), mon('tsurugiuo', 75), mon('shiokaze', 76)]),
    tiers: {
      7: bossParty([mon('hauchiwa', 72), mon('abekobe', 72), mon('samidare', 72), mon('daikyou', 73), mon('tsurugiuo', 73), mon('shiokaze', 74)]),
      8: bossParty([mon('hauchiwa', 74), mon('abekobe', 74), mon('samidare', 74), mon('daikyou', 75), mon('tsurugiuo', 75), mon('shiokaze', 76)]),
    },
    intro: 'ぬしは もう めざめた。\n…… じゃまを するな！',
    lose: '…… ばかな。\nふえは まだ ないて いる のに。',
    after: '……' },
  // ---- きりの ね の ぬりて
  { id: 'mh_grunt_kn_a', name: 'ぬりて', sprite: CAST.yohaku_m.trainer, ...GRUNT,
    party: [mon('kaitou', 65), mon('nuritsubushi', 66)],
    intro: 'ここから さきは カスレさまの\nふえの ばしょ だ！',
    lose: 'ふえの おとが\nきこえ なく なる……。',
    after: 'ぬしが あばれてる。\nおれ、 こわく なって きた。' },
  { id: 'mh_grunt_kn_b', name: 'ぬりて', sprite: CAST.yohaku_f.trainer, ...GRUNT,
    party: [mon('samidare', 65), mon('kageegitsune', 66), mon('uwabami', 65)],
    intro: 'きりの なかで よく ここまで\nこられた わね。',
    lose: '…… はりばこ？\nずるい どうぐ ね。',
    after: 'ひとが まよう のは\nほんとは いや だった の。' },
];
