/**
 * 天測の塔の トレーナー（レベルは docs/v2/WORLD.md §5「天測の塔」: ケイ 5 77〜79、四方守 79〜82、院長クガ 82）。
 * - ケイ 5（塔の 入口。最初の 1 匹ごとに 3 とおり。いちばん つよい ケイ）
 * - 四方守（STORY.md §3.10。5 匹・エース 79〜82）: コチ（でんき）・ヒザカリ（ほのお）・イリヒ（ゴースト）・ホクシン（あく）
 * - 院長クガ（じめん・ドラゴン中心の 6 匹。エース 82）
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
  party: bossParty([mon('sorautai', 77), mon('kagehakari', 77), mon('kanatokage', 78), mon('meiseki', 78), mon('tsurugiuo', 78), mon(KEI_ACE[i], 79)]),
});

const SHIHO = { cls: 'しほうもり', ai: 3 as const, prize: 120, bgm: 'mh_leader_battle', items: ['drop_l', 'drop_l'] };

export const TENSOKU_TRAINERS: TrainerDef[] = [
  kei5(0), kei5(1), kei5(2),
  // コチ（東・でんき。あめと かみなりの くみあわせ、はやさ。エース 79）
  { id: 'mh_shiho_kochi', name: 'コチ', sprite: CAST.kochi.trainer, face: 'mh_kochi_fired', ...SHIHO,
    party: bossParty([mon('mizusashi', 77), mon('dengasa', 77), mon('fuusha', 78), mon('kyokkou', 78), mon('raiun', 79)]),
    intro: 'あさの ひかりの まで いちばん はやいのは\nあたし！ ついて これる？',
    lose: 'はやっ！ あたしより はやい\nひとなんて じゅうねん ぶり！',
    after: 'うえの かいは ヒザカリさん。\nごはん、 たべて いきなよ！' },
  // ヒザカリ（南・ほのお。ひざしの 天気と ほのお。エース 80）
  { id: 'mh_shiho_hizakari', name: 'ヒザカリ', sprite: CAST.hizakari.trainer, face: 'mh_hizakari_fired', ...SHIHO,
    party: bossParty([mon('hitsujigumo', 78), mon('hanasakainu', 78), mon('kamakuran_mihate', 79), mon('gokousou', 79), mon('okibi', 80)]),
    intro: 'はらごしらえは すんだな？\nひだまりの ほのお、 あじわって いけ！',
    lose: 'がっはっは！\nいい くいっぷり だった！',
    after: 'うえは イリヒさんの へや。\nしずかに な。' },
  // イリヒ（西・ゴースト。だます 技と 身代わり。エース 81）
  { id: 'mh_shiho_irihi', name: 'イリヒ', sprite: CAST.irihi.trainer, face: 'mh_irihi_sharp', ...SHIHO,
    party: bossParty([mon('shinkirou', 79), mon('nuritsubushi', 79), mon('yomiakari_mihate', 80), mon('utsushimi', 80), mon('ichimatsu', 81)]),
    intro: 'ゆうひは しずむ もの。\nあなたの こころは しずまない かしら。',
    lose: '…… よい ねいろ。\nかねも よろこんで いる。',
    after: 'うえは ホクシン。\nほしを よむ こ よ。' },
  // ホクシン（北・あく。急所と 道具を おとす 技、はやさ。エース 82）
  { id: 'mh_shiho_hokushin', name: 'ホクシン', sprite: CAST.hokushin.trainer, face: 'mh_hokushin_serious', ...SHIHO,
    party: bossParty([mon('kaitou', 80), mon('higeakari', 80), mon('daikyou', 81), mon('nagakiba', 81), mon('taniwatari', 82)]),
    intro: 'きたの ほしは うごかない。\nおまえの みちは どうだ？',
    lose: '…… ふっ。\nほしの よみどおり だ。',
    after: 'いんちょうが うえで まってる。' },
  // 院長クガ（じめん・ドラゴン中心。つりあいの とれた 6 匹。エースは 大地を 測る 大きな 生き物）
  { id: 'mh_kuga_final', cls: 'そくずいん いんちょう', name: 'クガ', sprite: CAST.kuga.trainer, face: 'mh_kuga_stern', ai: 3, prize: 200,
    bgm: 'mh_kuga_battle', items: ['drop_l', 'drop_l', 'cure_all'],
    party: bossParty([mon('kagiwake', 80), mon('kanatokage', 80), mon('matsuryu_mihate', 81), mon('shiokaze', 81), mon('moushishi', 81), mon('chisouryuu', 82)]),
    intro: 'ちずは あるいた ものに こたえる。\n…… さいごの しけんだ。',
    lose: '…… みごとだ。\nきみの ちずは ほんものだ。',
    after: '……' },
];
