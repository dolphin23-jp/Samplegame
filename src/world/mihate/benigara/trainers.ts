/**
 * ベニガラ（第1幕 南）の トレーナー（手持ちの レベルは docs/v2/WORLD.md §5、置きかたは §7）。
 * - 谷の トレーナー 7 人 ＋ ふたりぐみ「べにほり きょうだい」（12〜17。道から すこし はずれた 所。よけて とおれる）
 * - 坑道の べにほり 2 人（14〜17）・ヨハク団の ぬりて（坑道 B1 の できごと。段階 0 / 1 / 2 で 11〜13 / 18〜20 / 25〜27）
 * - 試練の 弟子 3 人（10〜12 / 17〜19 / 24〜26）と しるべもり ハニ（2 匹 14 / 3 匹 22 / 4 匹 29）
 * まだ データの ない 種族は planned.ts の sp() で かわりを つかう（ガケコ → オニッコ など）。
 */
import type { TrainerDef, TrainerMon } from '../../types';
import { CAST } from '../cast';
import { sp } from '../planned';

const mon = (species: string, level: number, moves?: string[]): TrainerMon => ({ species, level, ...(moves ? { moves } : {}) });

const ROUTE = { ai: 1 as const, prize: 26, bgm: 'mh_trainer_battle' };
const GAKEKO = sp('gakeko', 'onikko');
const ZEPPEKI = sp('zeppeki', 'kanabou');
const KAZEBUKURO = sp('kazebukuro_mihate', 'kazebukuro');
const SOUGAN = sp('sougan', 'kuwamogu');

export const BENIGARA_TRAINERS: TrainerDef[] = [
  // ---- ベニガラだに
  { id: 'mh_be_t_sora', cls: 'がけのぼり', name: 'ソラ', sprite: 'ace_f', ...ROUTE,
    party: [mon(GAKEKO, 12), mon('tsuruhashigi', 13)],
    intro: 'うえの ふちは あたしの なわばり！\nのぼって きた なら しょうぶ！',
    lose: 'くやしー！\nてが すべった！',
    after: 'だんさは とびおりると はやいけど\nもどるのは たいへん だよ。' },
  { id: 'mh_be_t_kanta', cls: 'べにほり', name: 'カンタ', sprite: 'worker', ...ROUTE,
    party: [mon('moguta', 13), mon('jariko', 13)],
    intro: 'べにの いろが いい いしは\nこの へんに ねむってる！',
    lose: 'いしより かたい\nあいてだった……。',
    after: 'がけの まど から みる たには\nいちばん あかく みえるんだ。' },
  { id: 'mh_be_t_iwana', cls: 'がけのぼり', name: 'イワナ', sprite: 'ace_m', ...ROUTE,
    party: [mon(GAKEKO, 14), mon('hashiriko', 13), mon('tsuruhashigi', 14)],
    intro: 'てがかりの ある がけは\nした から のぼれる。 しってた？',
    lose: 'しょうぶの ほうは\nてがかり なし か……。',
    after: 'てがかりは したから うえへ だけ。\nうえから は とびおりる しか ない。' },
  { id: 'mh_be_t_tetsu', cls: 'べにほり', name: 'テツ', sprite: 'worker', ...ROUTE,
    party: [mon('jariko', 14), mon('moguta', 14), mon('chibihebi', 14)],
    intro: 'こうどうが うまって しごとが ない！\nうでが なるぜ、 しょうぶ だ！',
    lose: 'うでは なった けど\nまけちまった。',
    after: 'こうどうの いりぐちは したの だん。\nにしの はし だよ。' },
  { id: 'mh_be_t_hikari', cls: 'がけのぼり', name: 'ヒカリ', sprite: 'ace_f', ...ROUTE,
    party: [mon('tsuruhashigi', 15), mon(GAKEKO, 15)],
    intro: 'ハニに いつか かつのが ゆめ！\nまずは あなたで れんしゅう！',
    lose: 'ゆめは まだまだ\nとおい なあ……。',
    after: 'ハニは がけを すでで のぼるの。\nまねしちゃ だめ だよ！' },
  { id: 'mh_be_t_bros', cls: 'べにほり きょうだい', name: 'ホリと ベニ', sprite: 'worker', sprite2: 'boy', format: 'double', ...ROUTE, prize: 28,
    party: [mon('moguta', 15), mon('jariko', 15), mon('moguta', 16)],
    intro: 'あにきと おれの\nほりほり コンビ！ しょうぶ だ！',
    lose: 'ふたりで ほった あなに\nおちた きぶん……。',
    after: 'つみいしが たおれて から、\nみちに まよう ひとが ふえたんだ。' },
  { id: 'mh_be_t_goro', cls: 'やまあるき', name: 'ゴロ', sprite: 'hiker', ...ROUTE,
    party: [mon('jariko', 15), mon(KAZEBUKURO, 16)],
    intro: 'たにぞこは すずしくて いい！\nひとやすみ ついでに しょうぶ だ！',
    lose: 'やすみすぎた かな。\nからだが なまってた。',
    after: 'すなかぜの ひは ふくろみたいな\nやつが たにを はしりまわるぞ。' },
  { id: 'mh_be_t_beni', cls: 'べにほり', name: 'ベニオ', sprite: 'worker', ...ROUTE,
    party: [mon('chibihebi', 15), mon('moguta', 16), mon('kiraseki', 16)],
    intro: 'あめの ひの たきつぼは\nあかく そまる。 しってたか？',
    lose: 'おれの まけだ。\nいい うでだ。',
    after: 'たきは あめの ひ だけ でる。\nみに くる なら かさを もってな。' },

  // ---- べにの こうどう
  { id: 'mh_be_m_tsuru', cls: 'べにほり', name: 'ツル', sprite: 'worker', ...ROUTE,
    party: [mon('moguta', 14), mon('chibihebi', 15)],
    intro: 'こうどうは あぶないぞ！\nうでを ためして やる！',
    lose: 'うでは たしか みたいだな。',
    after: 'したの かいで がけくずれ だ。\nなかまが とじこめられてる……。' },
  { id: 'mh_be_m_kura', cls: 'べにほり', name: 'クラ', sprite: 'worker', ...ROUTE,
    party: [mon('jariko', 16), mon('kiraseki', 17)],
    intro: 'この おくは まだ だれも\nほって いない。 じゃまは させん！',
    lose: 'おくの いわは\nひびが はいってて かたいぞ。',
    after: 'ひびの はいった いわの むこうに\nふるい らくがきが あるって はなしだ。' },

  // ---- ヨハク団（坑道 B1。段階 0 / 1 / 2 で 11〜13 / 18〜20 / 25〜27）
  { id: 'mh_grunt_tag_benigara', cls: 'ヨハクだん', name: 'ぬりて ふたり', sprite: CAST.yohaku_m.trainer, sprite2: CAST.yohaku_f.trainer,
    format: 'double', ai: 1, prize: 30, bgm: 'mh_tag_battle',
    party: [mon('kosodoro', 11), mon('chibihebi', 12), mon('karasuke', 12), mon('kosodoro', 13)],
    tiers: {
      0: [mon('kosodoro', 11), mon('chibihebi', 12), mon('karasuke', 12), mon('kosodoro', 13)],
      1: [mon('kosodoro', 19), mon('chibihebi', 18), mon('karasuke', 20), mon('mokumoku', 19)],
      2: [mon('kosodoro', 26), mon('uwabami', 26), mon('karasuke', 27), mon('mokumoku', 26)],
    },
    intro: 'ぬりつぶせー！\nよはくに かえれー！',
    lose: 'うう…… ふたりがかりは\nずるいぞ……！',
    after: '……' },
  { id: 'mh_grunt_benigara_a', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_m.trainer, ai: 1, prize: 30, bgm: 'mh_yohaku_battle',
    party: [mon('kosodoro', 12), mon('chibihebi', 13)],
    tiers: {
      0: [mon('kosodoro', 12), mon('chibihebi', 13)],
      1: [mon('kosodoro', 19), mon('chibihebi', 20)],
      2: [mon('kosodoro', 26), mon('uwabami', 27)],
    },
    intro: 'よはくに かえれ！\nまっしろに ぬりつぶして やる！',
    lose: 'ぬりのこし…… た……。',
    after: '……' },
  { id: 'mh_grunt_benigara_b', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_f.trainer, ai: 1, prize: 30, bgm: 'mh_yohaku_battle',
    party: [mon('karasuke', 12), mon('mokumoku', 13)],
    tiers: {
      0: [mon('karasuke', 12), mon('mokumoku', 13)],
      1: [mon('karasuke', 19), mon('mokumoku', 20)],
      2: [mon('karasuke', 26), mon('mokumoku', 27)],
    },
    intro: 'つぎは わたしだ！\nはけさばきを みせて やる！',
    lose: 'インクが…… かすれた……。',
    after: '……' },

  // ---- がけのぼりの しれん（弟子 段階 0 / 1 / 2 で 10〜12 / 17〜19 / 24〜26）
  { id: 'mh_tr_benigara_1', cls: 'しるべの でし', name: 'ザイル', sprite: 'ace_m', ai: 1, prize: 30, bgm: 'mh_trainer_battle',
    party: [mon('moguta', 10), mon(GAKEKO, 11)],
    tiers: { 0: [mon('moguta', 10), mon(GAKEKO, 11)], 1: [mon('moguta', 17), mon(GAKEKO, 18)], 2: [mon('kuwamogu', 24), mon(GAKEKO, 25)] },
    intro: '1だんめの ザイル！\nのぼる まえに しょうぶ だ！',
    lose: 'てがかり みたいに\nしっかり した しょうぶ だった。',
    after: 'のぼり場は したから うえへ。\nいちど に 1だん ずつ だよ。' },
  { id: 'mh_tr_benigara_2', cls: 'しるべの でし', name: 'ハーケ', sprite: 'hiker', ai: 1, prize: 30, bgm: 'mh_trainer_battle',
    party: [mon('jariko', 11), mon('chibihebi', 11), mon('moguta', 12)],
    tiers: {
      0: [mon('jariko', 11), mon('chibihebi', 11), mon('moguta', 12)],
      1: [mon('kiraseki', 18), mon('chibihebi', 18), mon('moguta', 19)],
      2: [mon('kiraseki', 25), mon('uwabami', 25), mon('kuwamogu', 26)],
    },
    intro: '2だんめの ハーケ！\nもんの ちかみち、 きづいたか？',
    lose: 'きづいてた みたい だな……。',
    after: 'もんは うえの だんから だけ\nひらく。 いちど あければ らくちん さ。' },
  { id: 'mh_tr_benigara_3', cls: 'しるべの でし', name: 'カラビ', sprite: 'ace_f', ai: 1, prize: 30, bgm: 'mh_trainer_battle',
    party: [mon('tsuruhashigi', 11), mon(GAKEKO, 12), mon('jariko', 12)],
    tiers: {
      0: [mon('tsuruhashigi', 11), mon(GAKEKO, 12), mon('jariko', 12)],
      1: [mon('tsuruhashigi', 18), mon(GAKEKO, 19), mon('kiraseki', 19)],
      2: [mon('tsuruhashigi', 25), mon(ZEPPEKI, 26), mon('kiraseki', 26)],
    },
    intro: '3だんめの カラビ！\nこの うえが ハニの ぶたい！',
    lose: 'てっぺんは もう すぐ そこ……！',
    after: 'ハニは てっぺんで まってる。\nがんばって！' },

  // ---- しるべもり ハニ（じめん。段階 0: 2 匹 Lv14 / 1: 3 匹 Lv22 / 2: 4 匹 Lv29）
  // 0: もぐらの じめん ＋ いわの よろいの 子。1: まわり ぜんぶを うつ じめんの わざ ＋ ういた あいてへの そなえ。
  // 2: すなあらしの チーム ＋ じめんの エース
  { id: 'mh_leader_hani', cls: 'しるべもり', name: 'ハニ', sprite: CAST.hani.trainer, face: 'mh_hani_fierce', ai: 2, prize: 80, bgm: 'mh_leader_battle',
    items: ['drop_m'],
    party: [mon('jariko', 13), mon('moguta', 14)],
    tiers: {
      0: [mon('jariko', 13), mon('moguta', 14)],
      1: [mon('kiraseki', 21, ['gake_kuzushi', 'iwa_ori', 'sunakemuri']), mon('uwabami', 21), mon('moguta', 22, ['ooyure', 'guruguru_drill', 'doronko_tackle'])],
      2: [
        mon('kiraseki', 28, ['sunakaze_inori', 'gake_kuzushi', 'iwa_ori']), mon(KAZEBUKURO, 28), mon('uwabami', 28),
        mon(SOUGAN, 29, ['ooyure', 'guruguru_drill', 'togari_iwa']),
      ],
    },
    intro: 'てっぺんまで のぼった もん が かち！\nいざ、 しょうぶ！',
    lose: '…… まけた！\nくやしいけど、 まけた！',
    after: 'つぎは もっと たかい がけで\nしょうぶ しよ！' },
];
