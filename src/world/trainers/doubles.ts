/**
 * ダブルバトル（2 対 2）の トレーナー。どれも 寄り道で、物語には かかわらない。
 * 2 人組は 1 つの TrainerDef（format: 'double'、sprite2 に 2 人目の 戦闘の絵）。マップには 2 人の 人として 置き、
 * どちらも 同じ trainer を 指す（どちらに 見つかっても しょうぶ）。2 人目の 人には id: 'trainer_<id>_2' を つける。
 * こちらの たたかえる モンスターが 1 体だけなら しょうぶを ことわる（battle/launch.ts の DOUBLE_DECLINE）。
 * レベルは まわりの トレーナーに あわせる（docs/WORLD.md §4）。ダブル用の 技（おうえんエール・こっちこっち・
 * まとめてガード）は 自動の 技えらびに 入らないので、使わせるときは moves に 書く。
 */
import type { TrainerDef } from '../types';
import { b } from './build';

const DOUBLE = { format: 'double' as const };

export const TRAINER_LIST: TrainerDef[] = [
  // ───────── 1 章 3ばんどうろ（まわり Lv23〜25）。すなあらしで すばやく なる 2 体 ─────────
  {
    id: 'route3_pair', ...DOUBLE, cls: 'やまびこ きょうだい', name: 'ダイと ショウ', sprite: 'hiker', sprite2: 'boy', prize: 30, ai: 2,
    party: [
      b('jariko', 26, 'いじっぱり', 'h85 a85', ['sunakaze_inori', 'iwa_ori', 'guruguru_drill', 'kawaii_nakimane'], 'sunadokei_rock', 'sand_force'),
      b('moguta', 26, 'ようき', 'a85 s85', ['doshin_doshin', 'kurukuru_harai', 'sunakemuri', 'yasegaman'], 'bite_berry', 'sand_rush'),
      b('urokoro', 27, 'いじっぱり', 'a85 s85', ['doshin_doshin', 'iwadama_rensha', 'kurukuru_harai', 'igaiga_baramaki'], 'bite_berry', 'sand_rush'),
      b('kiraseki', 26, 'いじっぱり', 'h85 a85', ['ukiishi_wana', 'iwa_ori', 'biribiri_punch', 'yasegaman'], 'clear_berry', 'sturdy'),
    ],
    intro: 'ヤッホー！ ……ヤッホー！\nやまびこ みたいに ふたりで しょうぶだ！',
    lose: 'ヤッホー……（こだまも ちいさい）',
    after: 'ふたりで たたかう ときは\nまとめて あたる わざが べんりなんだ。',
  },

  // ───────── 2 章 4ばんどうろ（まわり Lv31〜34）。まとめて あたる 技 ─────────
  {
    id: 'r4_twins', ...DOUBLE, cls: 'ふたごちゃん', name: 'ミミと ララ', sprite: 'lass', sprite2: 'girl', prize: 20, ai: 2,
    party: [
      b('komaneki', 34, 'おくびょう', 'c85 s85', ['hoshikuzu_shower', 'yumeiro_hikari', 'furifuri_shippo', 'nebarigoshi'], 'bite_berry', 'technician'),
      b('watagumo', 34, 'ひかえめ', 'c85 s85', ['hohoemi_kaze', 'nekko_suiage', 'rune_hikari', 'nenne_kona'], 'bite_berry', 'chlorophyll'),
      b('pettan', 35, 'いじっぱり', 'a85 s85', ['hayate_gotoku', 'kirakira_kick', 'yasegaman', 'nebarigoshi'], 'power_band', 'guts'),
      b('kazamidori', 34, 'ようき', 'a85 s85', ['isami_mai', 'hayate_gotoku', 'hirari_giri', 'tetsukabuto_zutsuki'], 'crit_lens', 'super_luck'),
    ],
    intro: 'ミミだよ！ ララだよ！\nふたり そろって しょうぶ しよ！',
    lose: 'ふたり そろって まけちゃった……',
    after: 'つぎは ふたりで おなじ あいてを\nねらって みようかな。',
  },

  // ───────── 2 章 シオサイじま（まわり Lv42〜43）。ひきつけ やく と、みずを すいとる あいぼう ─────────
  {
    id: 'shiosai_pair', ...DOUBLE, cls: 'うみのこ きょうだい', name: 'サザナと ミナモ', sprite: 'swimmer_f', sprite2: 'swimmer_m', prize: 24, ai: 2,
    party: [
      b('horafuki', 44, 'ずぶとい', 'h252 b252 d4', ['kocchi_kocchi', 'houseki_beam', 'shiokara_nami', 'hibikiwataru_koe'], 'moss', 'sturdy'),
      b('sumougaeru', 44, 'いじっぱり', 'h4 a252 s252', ['sakamaku_taki', 'dosshiri_press', 'hyouga_otoshi', 'kitae_naoshi'], 'power_band', 'water_absorb'),
      b('sangohime', 45, 'ひかえめ', 'h4 c252 s252', ['oonami_zabun', 'yumeiro_hikari', 'reiki_beam', 'amagumo_inori'], 'bite_berry', 'storm_drain'),
    ],
    intro: 'ホラフキが あいての わざを ひきつけて、\nその すきに もう 1ぴきが たたくの！',
    lose: 'さくせんは かんぺき だったのに〜！',
    after: 'ひきつけ やくが いると\nあいぼうは あんしんして たたかえるのよ。',
  },

  // ───────── 2 章 ユキミじま（寄り道。まわり Lv53〜56）。おうえんエール と ゆきの まとめうち ─────────
  {
    id: 'yukimi_pair', ...DOUBLE, cls: 'ゆきあそび なかま', name: 'シズリと ユキエ', sprite: 'skier', sprite2: 'girl', prize: 40, ai: 2,
    party: [
      b('tsukimidango', 56, 'ずぶとい', 'h252 b252 d4', ['ouen_yell', 'fushigina_katamari', 'tsukiakari_hou', 'hitoyasumi'], 'moss', 'thick_fat'),
      b('fubukimashira', 57, 'いじっぱり', 'h4 a252 s252', ['hyouga_otoshi', 'zenryoku_randa', 'tsumetai_genkotsu', 'guruguru_drill'], 'clear_berry', 'inner_focus'),
      b('ginyoku', 56, 'おくびょう', 'h4 c252 s252', ['yuki_ooarashi', 'kogarashi_yaiba', 'yukigumo_inori', 'shimikomu_reiki'], 'wide_lens', 'ice_body'),
      b('tsuraragi', 56, 'いじっぱり', 'h4 a252 s252', ['hyouga_otoshi', 'guruguru_drill', 'gacchiri_guard', 'nagareboshi_punch'], 'bite_berry', 'slush_rush'),
    ],
    intro: 'わたしが おうえんして、\nこの こが たたく！ ゆきやまの コンビわざよ！',
    lose: 'おうえんが たりなかった みたい……',
    after: 'おうえんエールで みかたの わざを\nつよく できるの。 ふたりならでは ね。',
  },

  // ───────── 3 章 7ばんすいどう（まわり Lv55〜58）。おおゆれ と とんでいる あいぼう ─────────
  {
    id: 'sea7_pair', ...DOUBLE, cls: 'ふなのり コンビ', name: 'イサリと カジキ', sprite: 'sailor', sprite2: 'fisher', prize: 40, ai: 2,
    party: [
      b('hanzaki', 58, 'いじっぱり', 'h252 a252 d4', ['ooyure', 'sakamaku_taki', 'hyouga_otoshi', 'isami_mai'], 'moss', 'water_absorb'),
      b('mizusashi', 58, 'ようき', 'h4 a252 s252', ['hayabusa_otoshi', 'sakamaku_taki', 'tetsukabuto_zutsuki', 'hirari_giri'], 'crit_lens', 'sniper'),
      b('maruuroko', 59, 'わんぱく', 'h252 b252 a4', ['matomete_guard', 'guruguru_drill', 'togari_iwa', 'tetsukabuto_zutsuki'], 'spike_helmet', 'sturdy'),
      b('tekkougyo', 58, 'いじっぱり', 'h252 a252 d4', ['mizukiri_yaiba', 'tetsukabuto_zutsuki', 'hitoyasumi', 'togari_iwa'], 'full_berry', 'swift_swim'),
    ],
    intro: 'うみの おとこは ふたりで ひとくみ！\nおおゆれに たえられるかな？',
    lose: 'ぐわっ！ ふねが ひっくりかえった きぶんだ！',
    after: 'あいぼうが とんでいれば\nおおゆれも へっちゃら なのさ。',
  },

  // ───────── 3 章 てんの はし: かんぶ 2 人の けじめ（大遺跡の あと。まわり Lv65〜68）─────────
  // 話しかけると イベント（maps/ch3_sky.ts の adminDuo）。勝つと 2 人は はしを さる
  {
    id: 'd_admins', ...DOUBLE, cls: 'ヨイヤミだん かんぶ', name: 'シグレと ツムジ', sprite: 'shigure', sprite2: 'tsumuji', prize: 80, ai: 3,
    party: [
      b('shinkaiou', 68, 'いじっぱり', 'h252 a252 d4', ['sakatedori', 'mizukiri_yaiba', 'hyouga_otoshi', 'gacchiri_guard'], 'full_berry', 'intimidate'),
      b('kazebukuro', 68, 'ひかえめ', 'h4 c252 s252', ['hibikiwataru_koe', 'ookaze_uzu', 'reiki_beam', 'soyokaze_march'], 'wide_lens', 'aerilate'),
      b('dengasa', 66, 'ひかえめ', 'h252 c252 d4', ['ooikazuchi', 'doku_dango', 'oonami_zabun', 'inazuma_gaeri'], 'battle_vest', 'volt_absorb'),
      b('hauchiwa', 67, 'いじっぱり', 'h4 a252 s252', ['sakatedori', 'hayabusa_otoshi', 'nagareboshi_punch', 'gacchiri_guard'], 'crit_lens', 'super_luck'),
    ],
    intro: 'あめと かぜ、 ふたりぶんの あらしだ！\nまとめて ふきとばしてやる！',
    lose: 'あめも かぜも…… やんでしまったわ。',
    after: '……いきなさい。 そらで ボスが まっているわ。',
    decline: 'わたしたち ふたりを あいてに するなら\nたたかえる モンスターを 2ひき そろえて きなさい。',
    items: ['drop_l', 'drop_l'], bgm: 'villain_battle',
  },
];
