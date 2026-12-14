/**
 * ベニガラ（第1幕 南）の トレーナー（手持ちの レベルは docs/v2/WORLD.md §5、置きかたは §7）。
 * - 谷の トレーナー 7 人 ＋ ふたりぐみ「べにほり きょうだい」（12〜17。道から すこし はずれた 所。よけて とおれる）
 * - 坑道の べにほり 2 人（14〜17）・ヨハク団の ぬりて（坑道 B1 の できごと。段階 0 / 1 / 2 で 16〜18 / 21〜23 / 28〜29）
 * - 試練の 弟子 3 人（15〜17 / 20〜22 / 26〜28）と しるべもり ハニ（2 匹 21 / 3 匹 26 / 4 匹 31）
 * まだ データの ない 種族は planned.ts の sp() で かわりを つかう（ガケコ → オニッコ など）。
 */
import type { TrainerDef, TrainerMon } from '../../types';
import { bossParty } from '../bossBuild';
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
  { id: 'mh_be_t_sora', cls: 'がけのぼり', name: 'ソラ', sprite: 'mh_climber', ...ROUTE,
    party: [mon(GAKEKO, 12), mon('tsuruhashigi', 13)],
    intro: 'うえの ふちは あたしの なわばり！\nのぼって きた なら しょうぶ！',
    lose: 'くやしー！\nてが すべった！',
    after: 'だんさは とびおりると はやいけど\nもどるのは たいへん だよ。' },
  { id: 'mh_be_t_kanta', cls: 'べにほり', name: 'カンタ', sprite: 'mh_miner', ...ROUTE,
    party: [mon('moguta', 13), mon('jariko', 13)],
    intro: 'べにの いろが いい いしは\nこの へんに ねむってる！',
    lose: 'いしより かたい\nあいてだった……。',
    after: 'がけの まど から みる たには\nいちばん あかく みえるんだ。' },
  { id: 'mh_be_t_iwana', cls: 'がけのぼり', name: 'イワナ', sprite: 'mh_climber', ...ROUTE,
    party: [mon(GAKEKO, 14), mon('hashiriko', 13), mon('tsuruhashigi', 14)],
    intro: 'てがかりの ある がけは\nした から のぼれる。 しってた？',
    lose: 'しょうぶの ほうは\nてがかり なし か……。',
    after: 'てがかりは したから うえへ だけ。\nうえから は とびおりる しか ない。' },
  { id: 'mh_be_t_tetsu', cls: 'べにほり', name: 'テツ', sprite: 'mh_miner', ...ROUTE,
    party: [mon('jariko', 14), mon('moguta', 14), mon('chibihebi', 14)],
    intro: 'こうどうが うまって しごとが ない！\nうでが なるぜ、 しょうぶ だ！',
    lose: 'うでは なった けど\nまけちまった。',
    after: 'こうどうの いりぐちは したの だん。\nにしの はし だよ。' },
  { id: 'mh_be_t_hikari', cls: 'がけのぼり', name: 'ヒカリ', sprite: 'mh_climber', ...ROUTE,
    party: [mon('tsuruhashigi', 15), mon(GAKEKO, 15)],
    intro: 'ハニに いつか かつのが ゆめ！\nまずは あなたで れんしゅう！',
    lose: 'ゆめは まだまだ\nとおい なあ……。',
    after: 'ハニは がけを すでで のぼるの。\nまねしちゃ だめ だよ！' },
  { id: 'mh_be_t_bros', cls: 'べにほり きょうだい', name: 'ホリと ベニ', sprite: 'mh_miner', sprite2: 'boy', format: 'double', ...ROUTE, prize: 28,
    party: [mon('moguta', 15), mon('jariko', 15), mon('moguta', 16)],
    intro: 'あにきと おれの\nほりほり コンビ！ しょうぶ だ！',
    lose: 'ふたりで ほった あなに\nおちた きぶん……。',
    after: 'つみいしが たおれて から、\nみちに まよう ひとが ふえたんだ。' },
  { id: 'mh_be_t_goro', cls: 'やまあるき', name: 'ゴロ', sprite: 'hiker', ...ROUTE,
    party: [mon('jariko', 15), mon(KAZEBUKURO, 16)],
    intro: 'たにぞこは すずしくて いい！\nひとやすみ ついでに しょうぶ だ！',
    lose: 'やすみすぎた かな。\nからだが なまってた。',
    after: 'すなかぜの ひは ふくろみたいな\nやつが たにを はしりまわるぞ。' },
  { id: 'mh_be_t_beni', cls: 'べにほり', name: 'ベニオ', sprite: 'mh_miner', ...ROUTE,
    party: [mon('chibihebi', 15), mon('moguta', 16), mon('kiraseki', 16)],
    intro: 'あめの ひの たきつぼは\nあかく そまる。 しってたか？',
    lose: 'おれの まけだ。\nいい うでだ。',
    after: 'たきは あめの ひ だけ でる。\nみに くる なら かさを もってな。' },

  // ---- べにの こうどう
  { id: 'mh_be_m_tsuru', cls: 'べにほり', name: 'ツル', sprite: 'mh_miner', ...ROUTE,
    party: [mon('moguta', 14), mon('chibihebi', 15)],
    intro: 'こうどうは あぶないぞ！\nうでを ためして やる！',
    lose: 'うでは たしか みたいだな。',
    after: 'したの かいで がけくずれ だ。\nなかまが とじこめられてる……。' },
  { id: 'mh_be_m_kura', cls: 'べにほり', name: 'クラ', sprite: 'mh_miner', ...ROUTE,
    party: [mon('jariko', 16), mon('kiraseki', 17)],
    intro: 'この おくは まだ だれも\nほって いない。 じゃまは させん！',
    lose: 'おくの いわは\nひびが はいってて かたいぞ。',
    after: 'ひびの はいった いわの むこうに\nふるい らくがきが あるって はなしだ。' },

  // ---- ヨハク団（坑道 B1。段階 0 / 1 / 2 で 16〜18 / 21〜23 / 28〜29）
  { id: 'mh_grunt_tag_benigara', cls: 'ヨハクだん', name: 'ぬりて ふたり', sprite: CAST.yohaku_m.trainer, sprite2: CAST.yohaku_f.trainer,
    format: 'double', ai: 1, prize: 30, bgm: 'mh_tag_battle',
    party: [mon('kosodoro', 16), mon('chibihebi', 17), mon('karasuke', 17), mon('kosodoro', 18)],
    tiers: {
      0: [mon('kosodoro', 16), mon('chibihebi', 17), mon('karasuke', 17), mon('kosodoro', 18)],
      1: [mon('kosodoro', 22), mon('chibihebi', 21), mon('karasuke', 23), mon('mokumoku', 22)],
      2: [mon('kosodoro', 28), mon('uwabami', 28), mon('karasuke', 29), mon('mokumoku', 28)],
    },
    intro: 'ぬりつぶせー！\nよはくに かえれー！',
    lose: 'うう…… ふたりがかりは\nずるいぞ……！',
    after: '……' },
  { id: 'mh_grunt_benigara_a', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_m.trainer, ai: 1, prize: 30, bgm: 'mh_yohaku_battle',
    party: [mon('kosodoro', 17), mon('chibihebi', 18)],
    tiers: {
      0: [mon('kosodoro', 17), mon('chibihebi', 18)],
      1: [mon('kosodoro', 22), mon('chibihebi', 23)],
      2: [mon('kosodoro', 28), mon('uwabami', 29)],
    },
    intro: 'よはくに かえれ！\nまっしろに ぬりつぶして やる！',
    lose: 'ぬりのこし…… た……。',
    after: '……' },
  { id: 'mh_grunt_benigara_b', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_f.trainer, ai: 1, prize: 30, bgm: 'mh_yohaku_battle',
    party: [mon('karasuke', 17), mon('mokumoku', 18)],
    tiers: {
      0: [mon('karasuke', 17), mon('mokumoku', 18)],
      1: [mon('karasuke', 22), mon('mokumoku', 23)],
      2: [mon('karasuke', 28), mon('mokumoku', 29)],
    },
    intro: 'つぎは わたしだ！\nはけさばきを みせて やる！',
    lose: 'インクが…… かすれた……。',
    after: '……' },

  // ---- がけのぼりの しれん（弟子 段階 0 / 1 / 2 で 15〜17 / 20〜22 / 26〜28）
  { id: 'mh_tr_benigara_1', cls: 'しるべの でし', name: 'ザイル', sprite: 'mh_climber', ai: 1, prize: 30, bgm: 'mh_trainer_battle',
    party: [mon('moguta', 15), mon(GAKEKO, 16)],
    tiers: { 0: [mon('moguta', 15), mon(GAKEKO, 16)], 1: [mon('moguta', 20), mon(GAKEKO, 21)], 2: [mon('kuwamogu', 26), mon(GAKEKO, 27)] },
    intro: '1だんめの ザイル！\nのぼる まえに しょうぶ だ！',
    lose: 'てがかり みたいに\nしっかり した しょうぶ だった。',
    after: 'のぼり場は したから うえへ。\nいちど に 1だん ずつ だよ。' },
  { id: 'mh_tr_benigara_2', cls: 'しるべの でし', name: 'ハーケ', sprite: 'mh_climber', ai: 1, prize: 30, bgm: 'mh_trainer_battle',
    party: [mon('jariko', 16), mon('chibihebi', 16), mon('moguta', 17)],
    tiers: {
      0: [mon('jariko', 16), mon('chibihebi', 16), mon('moguta', 17)],
      1: [mon('kiraseki', 21), mon('chibihebi', 21), mon('moguta', 22)],
      2: [mon('kiraseki', 27), mon('uwabami', 27), mon('kuwamogu', 28)],
    },
    intro: '2だんめの ハーケ！\nもんの ちかみち、 きづいたか？',
    lose: 'きづいてた みたい だな……。',
    after: 'もんは うえの だんから だけ\nひらく。 いちど あければ らくちん さ。' },
  { id: 'mh_tr_benigara_3', cls: 'しるべの でし', name: 'カラビ', sprite: 'mh_climber', ai: 1, prize: 30, bgm: 'mh_trainer_battle',
    party: [mon('tsuruhashigi', 16), mon(GAKEKO, 17), mon('jariko', 17)],
    tiers: {
      0: [mon('tsuruhashigi', 16), mon(GAKEKO, 17), mon('jariko', 17)],
      1: [mon('tsuruhashigi', 21), mon(GAKEKO, 22), mon('kiraseki', 22)],
      2: [mon('tsuruhashigi', 27), mon(ZEPPEKI, 28), mon('kiraseki', 28)],
    },
    intro: '3だんめの カラビ！\nこの うえが ハニの ぶたい！',
    lose: 'てっぺんは もう すぐ そこ……！',
    after: 'ハニは てっぺんで まってる。\nがんばって！' },

  // ---- しるべもり ハニ（じめん。段階 0: 2 匹 Lv21 / 1: 3 匹 Lv26 / 2: 4 匹 Lv31）
  // 0: もぐらの じめん ＋ いわの よろいの 子。1: まわり ぜんぶを うつ じめんの わざ ＋ ういた あいてへの そなえ。
  // 2: すなあらしの チーム ＋ じめんの エース
  { id: 'mh_leader_hani', cls: 'しるべもり', name: 'ハニ', sprite: CAST.hani.trainer, face: 'mh_hani_fierce', ai: 2, prize: 80, bgm: 'mh_leader_battle',
    items: ['drop_m'],
    party: bossParty([mon('jariko', 22), mon('moguta', 23)]),
    tiers: {
      0: bossParty([mon('jariko', 22), mon('moguta', 23)]),
      1: bossParty([mon('kiraseki', 26, ['togari_iwa', 'iwa_ori', 'sunakaze_inori']), mon('uwabami', 26), mon('moguta', 27, ['ooyure', 'doshin_doshin', 'doronko_tackle'])]),
      2: bossParty([
        mon('kiraseki', 30, ['sunakaze_inori', 'togari_iwa', 'iwa_ori']), mon(KAZEBUKURO, 30), mon('uwabami', 30),
        mon(SOUGAN, 31, ['ooyure', 'guruguru_drill', 'togari_iwa']),
      ]),
    },
    intro: 'てっぺんまで のぼった もん が かち！\nいざ、 しょうぶ！',
    lose: '…… まけた！\nくやしいけど、 まけた！',
    after: 'つぎは もっと たかい がけで\nしょうぶ しよ！' },
];
