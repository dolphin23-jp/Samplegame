/**
 * ダブルバトル（2 対 2）の トレーナー。どれも 寄り道で、物語には かかわらない。
 * 2 人組は 1 つの TrainerDef（format: 'double'、sprite2 に 2 人目の 戦闘の絵）。マップには 2 人の 人として 置き、
 * どちらも 同じ trainer を 指す（どちらに 見つかっても しょうぶ）。2 人目の 人には id: 'trainer_<id>_2' を つける。
 * こちらの たたかえる モンスターが 1 体だけなら しょうぶを ことわる（battle/launch.ts の DOUBLE_DECLINE）。
 * レベルは まわりの トレーナーに あわせる（docs/WORLD.md §4）。ダブル用の 技（おうえんエール・こっちこっち・
 * まとめてガード）は 自動の 技えらびに 入らないので、使わせるときは moves に 書く。
 */
import type { TrainerDef, TrainerMon } from '../types';

const m = (species: string, level: number, moves?: string[], extra: Partial<TrainerMon> = {}): TrainerMon =>
  ({ species, level, ...(moves ? { moves } : {}), ...extra });

const DOUBLE = { format: 'double' as const };

export const TRAINER_LIST: TrainerDef[] = [
  // ───────── 1 章 3ばんどうろ（まわり Lv16〜19）─────────
  {
    id: 'route3_pair', ...DOUBLE, cls: 'やまびこ きょうだい', name: 'ダイと ショウ', sprite: 'hiker', sprite2: 'boy', prize: 30, ai: 1,
    party: [m('jariko', 17), m('moguta', 17), m('urokoro', 18)],
    intro: 'ヤッホー！ ……ヤッホー！\nやまびこ みたいに ふたりで しょうぶだ！',
    lose: 'ヤッホー……（こだまも ちいさい）',
    after: 'ふたりで たたかう ときは\nまとめて あたる わざが べんりなんだ。',
  },

  // ───────── 2 章 4ばんどうろ（まわり Lv22〜26）─────────
  {
    id: 'r4_twins', ...DOUBLE, cls: 'ふたごちゃん', name: 'ミミと ララ', sprite: 'lass', sprite2: 'girl', prize: 20, ai: 1,
    party: [
      m('komaneki', 23, ['hoshikuzu_shower', 'yumeiro_hikari', 'nebarigoshi', 'furifuri_shippo']),
      m('watagumo', 23, ['hohoemi_kaze', 'nekko_suiage', 'rune_hikari', 'niwa_kodama']),
      m('pettan', 24),
    ],
    intro: 'ミミだよ！ ララだよ！\nふたり そろって しょうぶ しよ！',
    lose: 'ふたり そろって まけちゃった……',
    after: 'つぎは ふたりで おなじ あいてを\nねらって みようかな。',
  },

  // ───────── 2 章 シオサイじま（まわり Lv28〜32）─────────
  {
    id: 'shiosai_pair', ...DOUBLE, cls: 'うみのこ きょうだい', name: 'サザナと ミナモ', sprite: 'swimmer_f', sprite2: 'swimmer_m', prize: 24, ai: 1,
    party: [
      m('horafuki', 30, ['kocchi_kocchi', 'houseki_beam', 'shiokara_nami', 'hoshikuzu_shower']),
      m('sumougaeru', 30),
      m('umimou', 31),
    ],
    intro: 'ホラフキが あいての わざを ひきつけて、\nその すきに もう 1ぴきが たたくの！',
    lose: 'さくせんは かんぺき だったのに〜！',
    after: 'ひきつけ やくが いると\nあいぼうは あんしんして たたかえるのよ。',
  },

  // ───────── 2 章 ユキミじま（寄り道。まわり Lv36〜40）─────────
  {
    id: 'yukimi_pair', ...DOUBLE, cls: 'ゆきあそび なかま', name: 'シズリと ユキエ', sprite: 'skier', sprite2: 'girl', prize: 40, ai: 2,
    party: [
      m('tsukimidango', 37, ['ouen_yell', 'fushigina_katamari', 'rune_hikari', 'fukai_kokyuu']),
      m('fubukimashira', 38),
      m('ginyoku', 37, ['shimokaze', 'kogarashi_yaiba', 'shimikomu_reiki', 'isami_mai']),
    ],
    intro: 'わたしが おうえんして、\nこの こが たたく！ ゆきやまの コンビわざよ！',
    lose: 'おうえんが たりなかった みたい……',
    after: 'おうえんエールで みかたの わざを\nつよく できるの。 ふたりならでは ね。',
  },

  // ───────── 3 章 7ばんすいどう（まわり Lv38〜42）─────────
  {
    id: 'sea7_pair', ...DOUBLE, cls: 'ふなのり コンビ', name: 'イサリと カジキ', sprite: 'sailor', sprite2: 'fisher', prize: 40, ai: 2,
    party: [
      m('hanzaki', 40, ['ooyure', 'sakamaku_taki', 'isami_mai', 'sunakemuri']),
      m('mizusashi', 40),
      m('maruuroko', 41, ['matomete_guard', 'iwadama_rensha', 'guruguru_drill', 'isami_mai']),
    ],
    intro: 'うみの おとこは ふたりで ひとくみ！\nおおゆれに たえられるかな？',
    lose: 'ぐわっ！ ふねが ひっくりかえった きぶんだ！',
    after: 'あいぼうが とんでいれば\nおおゆれも へっちゃら なのさ。',
  },

  // ───────── 3 章 てんの はし: かんぶ 2 人の けじめ（大遺跡の あと。まわり Lv45〜48）─────────
  // 話しかけると イベント（maps/ch3_sky.ts の adminDuo）。勝つと 2 人は はしを さる
  {
    id: 'd_admins', ...DOUBLE, cls: 'ヨイヤミだん かんぶ', name: 'シグレと ツムジ', sprite: 'shigure', sprite2: 'tsumuji', prize: 80, ai: 3,
    party: [
      m('yamianko', 47, ['mizukiri_yaiba', 'garigari_kajiri', 'murasaki_hari', 'isami_mai'], { ability: 'intimidate' }),
      m('kazebukuro', 47, ['hibikiwataru_koe', 'sora_circus', 'reiki_beam', 'isami_mai']),
      m('dengasa', 46, ['ikazuchi_ya', 'doku_dango', 'inazuma_gaeri', 'fukai_kokyuu']),
      m('hauchiwa', 47, ['garigari_kajiri', 'sora_circus', 'nagareboshi_punch', 'isami_mai'], { item: 'crit_lens' }),
    ],
    intro: 'あめと かぜ、 ふたりぶんの あらしだ！\nまとめて ふきとばしてやる！',
    lose: 'あめも かぜも…… やんでしまったわ。',
    after: '……いきなさい。 そらで ボスが まっているわ。',
    decline: 'わたしたち ふたりを あいてに するなら\nたたかえる モンスターを 2ひき そろえて きなさい。',
    items: ['drop_l', 'drop_l'], bgm: 'villain_battle',
  },
];
