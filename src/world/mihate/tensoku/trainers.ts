/**
 * 天測の塔の トレーナー（レベルは docs/v2/WORLD.md §5「天測の塔」: ケイ 5 70〜72、四方守 72〜75、院長クガ 76）。
 * - ケイ 5（塔の 入口。最初の 1 匹ごとに 3 とおり。いちばん つよい ケイ）
 * - 四方守（STORY.md §3.10。5 匹・エース 72〜75）: コチ（でんき）・ヒザカリ（ほのお）・イリヒ（ゴースト）・ホクシン（あく）
 * - 院長クガ（じめん・ドラゴン中心の 6 匹。エース 76）
 * 終章は 証 8 こ そろって から なので、段（tiers）は つけない。
 */
import type { TrainerDef, TrainerMon } from '../../types';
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
  party: [mon('sorautai', 70), mon('kagehakari', 70), mon('kanatokage', 71), mon('meiseki', 71), mon('tsurugiuo', 71), mon(KEI_ACE[i], 72)],
});

const SHIHO = { cls: 'しほうもり', ai: 3 as const, prize: 120, bgm: 'mh_leader_battle', items: ['drop_l', 'drop_l'] };

export const TENSOKU_TRAINERS: TrainerDef[] = [
  kei5(0), kei5(1), kei5(2),
  // コチ（東・でんき。あめと かみなりの くみあわせ、はやさ。エース 72）
  { id: 'mh_shiho_kochi', name: 'コチ', sprite: CAST.kochi.trainer, face: 'mh_kochi_fired', ...SHIHO,
    party: [mon('mizusashi', 70), mon('dengasa', 70), mon('fuusha', 71), mon('kyokkou', 71), mon('raiun', 72)],
    intro: 'あさの ひかりの まで いちばん はやいのは\nあたし！ ついて これる？',
    lose: 'はやっ！ あたしより はやい\nひとなんて じゅうねん ぶり！',
    after: 'うえの かいは ヒザカリさん。\nごはん、 たべて いきなよ！' },
  // ヒザカリ（南・ほのお。ひざしの 天気と ほのお。エース 73）
  { id: 'mh_shiho_hizakari', name: 'ヒザカリ', sprite: CAST.hizakari.trainer, face: 'mh_hizakari_fired', ...SHIHO,
    party: [mon('hitsujigumo', 71), mon('hanasakainu', 71), mon('kamakuran_mihate', 72), mon('gokousou', 72), mon('okibi', 73)],
    intro: 'はらごしらえは すんだな？\nひだまりの ほのお、 あじわって いけ！',
    lose: 'がっはっは！\nいい くいっぷり だった！',
    after: 'うえは イリヒさんの へや。\nしずかに な。' },
  // イリヒ（西・ゴースト。だます 技と 身代わり。エース 74）
  { id: 'mh_shiho_irihi', name: 'イリヒ', sprite: CAST.irihi.trainer, face: 'mh_irihi_sharp', ...SHIHO,
    party: [mon('shinkirou', 72), mon('nuritsubushi', 72), mon('yomiakari_mihate', 73), mon('utsushimi', 73), mon('ichimatsu', 74)],
    intro: 'ゆうひは しずむ もの。\nあなたの こころは しずまない かしら。',
    lose: '…… よい ねいろ。\nかねも よろこんで いる。',
    after: 'うえは ホクシン。\nほしを よむ こ よ。' },
  // ホクシン（北・あく。急所と 道具を おとす 技、はやさ。エース 75）
  { id: 'mh_shiho_hokushin', name: 'ホクシン', sprite: CAST.hokushin.trainer, face: 'mh_hokushin_serious', ...SHIHO,
    party: [mon('kaitou', 73), mon('higeakari', 73), mon('daikyou', 74), mon('nagakiba', 74), mon('taniwatari', 75)],
    intro: 'きたの ほしは うごかない。\nおまえの みちは どうだ？',
    lose: '…… ふっ。\nほしの よみどおり だ。',
    after: 'いんちょうが うえで まってる。' },
  // 院長クガ（じめん・ドラゴン中心。つりあいの とれた 6 匹。エースは 大地を 測る 大きな 生き物）
  { id: 'mh_kuga_final', cls: 'そくずいん いんちょう', name: 'クガ', sprite: CAST.kuga.trainer, face: 'mh_kuga_stern', ai: 3, prize: 200,
    bgm: 'mh_kuga_battle', items: ['drop_l', 'drop_l', 'cure_all'],
    party: [mon('kagiwake', 74), mon('kanatokage', 74), mon('matsuryu_mihate', 75), mon('shiokaze', 75), mon('moushishi', 75), mon('chisouryuu', 76)],
    intro: 'ちずは あるいた ものに こたえる。\n…… さいごの しけんだ。',
    lose: '…… みごとだ。\nきみの ちずは ほんものだ。',
    after: '……' },
];
