/**
 * 天測の塔の トレーナー（レベルは docs/v2/WORLD.md §5「天測の塔」: ケイ 5 75〜77、四方守 77〜80、院長クガ 80）。
 * - ケイ 5（塔の 入口。最初の 1 匹ごとに 3 とおり。いちばん つよい ケイ）
 * - 四方守（STORY.md §3.10。5 匹・エース 77〜80）: コチ（でんき）・ヒザカリ（ほのお）・イリヒ（ゴースト）・ホクシン（あく）
 * - 院長クガ（じめん・ドラゴン中心の 6 匹。エース 80）
 * 終章は 証 8 こ そろって から なので、段（tiers）は つけない。
 */
import type { TrainerDef, TrainerMon } from '../../types';
import { bossParty } from '../bossBuild';
import { CAST } from '../cast';
import { keiTrainerId } from '../story';

const mon = (species: string, level: number): TrainerMon => ({ species, level });

/** ケイの 1 匹めの 3 だんめ（_a: ほのお、_b: みず、_c: くさ。chuuban/trainers.ts と おなじ） */
const KEI_ACE = ['noroshigami', 'kitaboshi', 'kokeyama'] as const;

const KEI5 = {
  cls: 'みならい', name: 'ケイ', sprite: CAST.kei.trainer, face: 'mh_kei_determined', prize: 80, ai: 3 as const, bgm: 'mh_rival_battle',
  items: ['drop_l', 'drop_l'],
  intro: 'ぼくは うその ない ちずを かく。\nスミナワの なまえで。 …… いくぞ！',
  lose: '…… ああ。\nいい ちずだ、 {player}。',
  after: 'さきに いけ。\nぼくも すぐ のぼる。',
};
const kei5 = (i: number): TrainerDef => ({
  id: keiTrainerId('mh_kei5', i), ...KEI5,
  party: bossParty([mon('sorautai', 75), mon('kagehakari', 75), mon('kanatokage', 76), mon('meiseki', 76), mon('tsurugiuo', 76), mon(KEI_ACE[i], 77)]),
});

const SHIHO = { cls: 'しほうもり', ai: 3 as const, prize: 120, bgm: 'mh_leader_battle', items: ['drop_l', 'drop_l'] };

export const TENSOKU_TRAINERS: TrainerDef[] = [
  kei5(0), kei5(1), kei5(2),
  // コチ（東・でんき。あめと かみなりの くみあわせ、はやさ。エース 77）
  { id: 'mh_shiho_kochi', name: 'コチ', sprite: CAST.kochi.trainer, face: 'mh_kochi_fired', ...SHIHO,
    party: bossParty([mon('mizusashi', 75), mon('dengasa', 75), mon('fuusha', 76), mon('kyokkou', 76), mon('raiun', 77)]),
    intro: 'あさの ひかりの まで いちばん はやいのは\nあたし！ ついて これる？',
    lose: 'はやっ！ あたしより はやい\nひとなんて じゅうねん ぶり！',
    after: 'うえの かいは ヒザカリさん。\nごはん、 たべて いきなよ！' },
  // ヒザカリ（南・ほのお。ひざしの 天気と ほのお。エース 78）
  { id: 'mh_shiho_hizakari', name: 'ヒザカリ', sprite: CAST.hizakari.trainer, face: 'mh_hizakari_fired', ...SHIHO,
    party: bossParty([mon('hitsujigumo', 76), mon('hanasakainu', 76), mon('kamakuran_mihate', 77), mon('gokousou', 77), mon('okibi', 78)]),
    intro: 'はらごしらえは すんだな？\nひだまりの ほのお、 あじわって いけ！',
    lose: 'がっはっは！\nいい くいっぷり だった！',
    after: 'うえは イリヒさんの へや。\nしずかに な。' },
  // イリヒ（西・ゴースト。だます 技と 身代わり。エース 79）
  { id: 'mh_shiho_irihi', name: 'イリヒ', sprite: CAST.irihi.trainer, face: 'mh_irihi_sharp', ...SHIHO,
    party: bossParty([mon('shinkirou', 77), mon('nuritsubushi', 77), mon('yomiakari_mihate', 78), mon('utsushimi', 78), mon('ichimatsu', 79)]),
    intro: 'ゆうひは しずむ もの。\nあなたの こころは しずまない かしら。',
    lose: '…… よい ねいろ。\nかねも よろこんで いる。',
    after: 'うえは ホクシン。\nほしを よむ こ よ。' },
  // ホクシン（北・あく。急所と 道具を おとす 技、はやさ。エース 80）
  { id: 'mh_shiho_hokushin', name: 'ホクシン', sprite: CAST.hokushin.trainer, face: 'mh_hokushin_serious', ...SHIHO,
    party: bossParty([mon('kaitou', 78), mon('higeakari', 78), mon('daikyou', 79), mon('nagakiba', 79), mon('taniwatari', 80)]),
    intro: 'きたの ほしは うごかない。\nおまえの みちは どうだ？',
    lose: '…… ふっ。\nほしの よみどおり だ。',
    after: 'いんちょうが うえで まってる。' },
  // 院長クガ（じめん・ドラゴン中心。つりあいの とれた 6 匹。エースは 大地を 測る 大きな 生き物）
  { id: 'mh_kuga_final', cls: 'そくずいん いんちょう', name: 'クガ', sprite: CAST.kuga.trainer, face: 'mh_kuga_stern', ai: 3, prize: 200,
    bgm: 'mh_kuga_battle', items: ['drop_l', 'drop_l', 'cure_all'],
    party: bossParty([mon('kagiwake', 78), mon('kanatokage', 78), mon('matsuryu_mihate', 79), mon('shiokaze', 79), mon('moushishi', 79), mon('chisouryuu', 80)]),
    intro: 'ちずは あるいた ものに こたえる。\n…… さいごの しけんだ。',
    lose: '…… みごとだ。\nきみの ちずは ほんものだ。',
    after: '……' },
];
