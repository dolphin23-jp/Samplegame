/**
 * ハテナシ（第1幕 東）の トレーナー（docs/v2/STORY.md §11.27。手持ちの レベルは WORLD.md §5）。
 * - 道の トレーナーは 手持ちを 固定（あぜみち・すすきみち 8〜12、ハテナシ 11〜15）。
 * - 試練の 弟子・ぬりて・アブミは 証の 数で 段（tiers）を かえる。
 * 絵: のうふ（mh_farmer）・のりて（mh_rider）・みならい そくずし（mh_apprentice_*）・たびの しょうにん（mh_merchant）・
 * むれかい（mh_herder。わだちの 試練の 弟子も）・くさばなずき（mh_flowergirl）は ミハテの 絵（WORLD.md §7.2。マップの 歩く 絵と 同じ もの）。
 */
import type { TrainerDef, TrainerMon } from '../../types';
import { bossParty } from '../bossBuild';
import { CAST } from '../cast';

const mon = (species: string, level: number): TrainerMon => ({ species, level });

const ROUTE = { ai: 1 as const, prize: 24, bgm: 'mh_trainer_battle' };

export const HATENASHI_TRAINERS: TrainerDef[] = [
  // ---- あぜみち（sokusen4）
  { id: 'mh_s4_mameta', cls: 'のうふ', name: 'マメタ', sprite: 'mh_farmer', ...ROUTE, prize: 28,
    party: [mon('kayane', 9), mon('horewan', 10)],
    intro: 'はたけを あらす やつは\nおいはらう！ …… あれ、 ちがった？',
    lose: 'あいや。 はたけあらし じゃ\nなかったか。 すまん すまん。',
    after: 'ハテナシの かぜは はたけにも\nくる。 たねが よく とぶんだ。' },
  { id: 'mh_s4_kichi', cls: 'むしあつめ', name: 'キチ', sprite: 'bugkid', ...ROUTE,
    party: [mon('hashiriko', 8), mon('mizugomori', 9), mon('hashiriko', 10)],
    intro: 'あぜの むしは ぜんぶ ぼくの\nともだち！ みせて あげる！',
    lose: 'むしたちが\nめを まわしてる……。',
    after: 'よるに なると ひかる むしが\nでるんだ。 さがして みて！' },
  { id: 'mh_s4_rui', cls: 'おしゃまさん', name: 'ルイ', sprite: 'lass', ...ROUTE,
    party: [mon('oriko', 10), mon('piichiku', 9)],
    intro: 'その わんしょう、 すてきね。\nでも わたしの ほうが すてき！',
    lose: '…… わんしょう ごと\nすてき だったわ。',
    after: 'わたしも おおきく なったら\nわんしょう つけるの。' },
  { id: 'mh_s4_saya', cls: 'みならい そくずし', name: 'サヤ', sprite: 'mh_apprentice_f', ...ROUTE,
    party: [mon('kayane', 10), mon('karasuke', 10)],
    intro: 'あぜの かどを ぜんぶ はかってるの！\nじゃまするなら しょうぶ！',
    lose: 'あーあ、 なんかい はかったか\nわすれちゃった……。',
    after: 'しげみは ナタで きりひらけるよ。\nもらった でしょ？' },
  { id: 'mh_s4_pair', cls: 'はたけの ふうふ', name: 'イネと ムギ', sprite: 'mh_farmer', sprite2: 'mh_reedcutter', format: 'double', ...ROUTE,
    party: [mon('kayane', 10), mon('pettan', 10), mon('horewan', 9)],
    intro: 'ふうふで そだてた こたち です！\nふたり いっしょに どうぞ！',
    lose: 'まいった まいった。\nことしは ふさく だなあ。',
    after: 'ふたりで ちからを あわせるのが\nいちばん。 はたけも しょうぶも。' },

  // ---- ハテナシの はら
  { id: 'mh_ha_soyo', cls: 'のりて', name: 'ソヨ', sprite: 'mh_rider', ...ROUTE, prize: 32,
    party: [mon('kazaguru', 13), mon('itomaki_mihate', 12)],
    intro: 'かぜみちの よこで まちぶせ！\nのりての しょうぶ、 うけてみな！',
    lose: 'かぜが……\nやんだ……。',
    after: 'かぜみちの うえでは しょうぶ\nしないの。 はこばれちゃうから。' },
  { id: 'mh_ha_nobu', cls: 'むれかい', name: 'ノブ', sprite: 'mh_herder', ...ROUTE, prize: 32,
    party: [mon('hanekoma', 13), mon('hanekoma', 13), mon('hanekoma', 14)],
    intro: 'むれを まもるのが おれの しごと！\nちかづく やつは しょうぶだ！',
    lose: 'むれより さきに\nおれが まいっちまった。',
    after: 'むれに ぶつかると\nむれの 1ぴきが おこって くるぞ。' },
  { id: 'mh_ha_take', cls: 'げんきっこ', name: 'タケ', sprite: 'boy', ...ROUTE,
    party: [mon('urinbo', 12), mon('kosodoro', 13)],
    intro: 'くさの なかに かくれてたんだ！\nみつかったら しょうぶ だ！',
    lose: 'かくれんぼも しょうぶも\nまけた……。',
    after: 'たかい くさの おくに なにか\nおちてたよ。 ひろって みな。' },
  { id: 'mh_ha_yuri', cls: 'くさばなずき', name: 'ユリ', sprite: 'mh_flowergirl', ...ROUTE,
    party: [mon('watabo', 13), mon('watabo', 12), mon('oriko', 13)],
    intro: 'はなの わの はな、 ふんでない？\n…… なら しょうぶ しましょ！',
    lose: 'はなの ように\nちって しまったわ。',
    after: 'ゆうがたに なると はなの\nいきものが あつまるのよ。' },
  { id: 'mh_ha_kurumi', cls: 'みならい そくずし', name: 'クルミ', sprite: 'mh_apprentice_f', ...ROUTE,
    party: [mon('piichiku', 12), mon('kayane', 13), mon('horewan', 13)],
    intro: 'ハテナシ ひろすぎ！ ちずが\nかみに おさまらない！ しょうぶ！',
    lose: '…… かみを つぎたして\nがんばる……。',
    after: 'めじるしを しらべると そくずちょうに\nえが はいるの。 たのしいよね！' },
  { id: 'mh_ha_kanematsu', cls: 'たびの しょうにん', name: 'カネマツ', sprite: 'mh_merchant', ...ROUTE, prize: 60,
    party: [mon('pettan', 14), mon('kosodoro', 14)],
    intro: 'きゃらばんを まちくたびれた！\nひまつぶしに あいて しておくれ！',
    lose: 'はっはっは！ いい しょうぶ\nだった。 これは だいきんだ。',
    after: 'きゃらばんが うごけば\nわしの しょうばいも はじまる。' },
  { id: 'mh_ha_asa', cls: 'のりて', name: 'アサ', sprite: 'mh_rider', ...ROUTE, prize: 32,
    party: [mon('agehibari', 15), mon('hanekoma', 14)],
    intro: 'あさの かぜに のって\nどこまでも！ さあ しょうぶ！',
    lose: 'おちた…… かぜから\nおちちゃった……。',
    after: 'のりくらが あれば むれと\nならんで はしれるのに。' },
  { id: 'mh_ha_pair', cls: 'のりての なかま', name: 'マキと サキ', sprite: 'mh_rider', sprite2: 'mh_rider', format: 'double', ...ROUTE, prize: 32,
    party: [mon('hanekoma', 14), mon('itomaki_mihate', 13), mon('kazaguru', 14)],
    intro: 'マキと サキ、 ふたりで\nかけて きたよ！ しょうぶ！',
    lose: 'ふたり そろって\nまけちゃった……。',
    after: 'ふたりの いきが あうと\nかぜみちも ながく かんじるの。' },

  // ---- ヨハク団（ひとつ岩。段階 0 / 1 / 2 で 16〜18 / 21〜23 / 28〜29）
  { id: 'mh_grunt_tag_hatenashi', cls: 'ヨハクだん', name: 'ぬりて ふたり', sprite: CAST.yohaku_m.trainer, sprite2: CAST.yohaku_f.trainer,
    format: 'double', ai: 1, prize: 30, bgm: 'mh_tag_battle',
    party: [mon('kosodoro', 16), mon('karasuke', 17), mon('urinbo', 17), mon('kosodoro', 18)],
    tiers: {
      0: [mon('kosodoro', 16), mon('karasuke', 17), mon('urinbo', 17), mon('kosodoro', 18)],
      1: [mon('kosodoro', 22), mon('karasuke', 21), mon('urinbo', 23), mon('mokumoku', 22)],
      2: [mon('kosodoro', 28), mon('karasuke', 28), mon('urinbo', 29), mon('mokumoku', 28)],
    },
    intro: 'ぬりつぶせー！\nよはくに かえれー！',
    lose: 'うう…… ふたりがかりは\nずるいぞ……！',
    after: '……' },
  { id: 'mh_grunt_hatenashi_a', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_m.trainer, ai: 1, prize: 30, bgm: 'mh_yohaku_battle',
    party: [mon('kosodoro', 17), mon('karasuke', 18)],
    tiers: {
      0: [mon('kosodoro', 17), mon('karasuke', 18)],
      1: [mon('kosodoro', 22), mon('karasuke', 23)],
      2: [mon('kosodoro', 28), mon('karasuke', 29)],
    },
    intro: 'よはくに かえれ！\nまっしろに ぬりつぶして やる！',
    lose: 'ぬりのこし…… た……。',
    after: '……' },
  { id: 'mh_grunt_hatenashi_b', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_f.trainer, ai: 1, prize: 30, bgm: 'mh_yohaku_battle',
    party: [mon('urinbo', 17), mon('mokumoku', 18)],
    tiers: {
      0: [mon('urinbo', 17), mon('mokumoku', 18)],
      1: [mon('urinbo', 22), mon('mokumoku', 23)],
      2: [mon('urinbo', 28), mon('mokumoku', 29)],
    },
    intro: 'つぎは わたしだ！\nはけさばきを みせて やる！',
    lose: 'インクが…… かすれた……。',
    after: '……' },

  // ---- まきばの しれん（弟子 段階 0 / 1 / 2 で 15〜17 / 20〜22 / 26〜28）
  { id: 'mh_tr_wadachi_1', cls: 'しるべの でし', name: 'クツワ', sprite: 'mh_herder', ai: 1, prize: 30, bgm: 'mh_trainer_battle',
    party: [mon('pettan', 15), mon('hanekoma', 16)],
    tiers: { 0: [mon('pettan', 15), mon('hanekoma', 16)], 1: [mon('pettan', 20), mon('hanekoma', 21)], 2: [mon('kineusa', 26), mon('hanekoma', 27)] },
    intro: '1くかくめの クツワ！\nむれおいの まえに しょうぶだ！',
    lose: 'おしかたが うまい ひとは\nしょうぶも うまいのか……。',
    after: 'こどもは まうしろから。\nななめからは おせないよ。' },
  { id: 'mh_tr_wadachi_2', cls: 'しるべの でし', name: 'オケ', sprite: 'mh_herder', ai: 1, prize: 30, bgm: 'mh_trainer_battle',
    party: [mon('kayane', 16), mon('urinbo', 16), mon('hanekoma', 17)],
    tiers: {
      0: [mon('kayane', 16), mon('urinbo', 16), mon('hanekoma', 17)],
      1: [mon('kayane', 21), mon('urinbo', 21), mon('hanekoma', 22)],
      2: [mon('hozumi', 27), mon('urinbo', 27), mon('hanekoma', 28)],
    },
    intro: '2くかくめの オケ！ いわを よける\nみちすじ、 みえてるか？',
    lose: 'みえてた みたい だな……。',
    after: 'まわりこむ ときは こどもを\nおいこさない ように ね。' },
  { id: 'mh_tr_wadachi_3', cls: 'しるべの でし', name: 'ワラ', sprite: 'mh_herder', ai: 1, prize: 30, bgm: 'mh_trainer_battle',
    party: [mon('itomaki_mihate', 16), mon('pettan', 17), mon('hanekoma', 17)],
    tiers: {
      0: [mon('itomaki_mihate', 16), mon('pettan', 17), mon('hanekoma', 17)],
      1: [mon('itomaki_mihate', 21), mon('pettan', 22), mon('hanekoma', 22)],
      2: [mon('ayatori_mihate', 27), mon('kineusa', 28), mon('hanekoma', 28)],
    },
    intro: '3くかくめの ワラ！\nかぜの ゆかは てごわいぞー！',
    lose: 'かぜより はやい\nしょうぶ だった……。',
    after: 'この さきが アブミさんの\nぶたい。 がんばって！' },

  // ---- しるべもり アブミ（ノーマル。段階 0: 2 匹 Lv21 / 1: 3 匹 Lv26 / 2: 4 匹 Lv31。エースは アシナミ、段階 0〜1 は ハネコマ）
  { id: 'mh_leader_abumi', cls: 'しるべもり', name: 'アブミ', sprite: CAST.abumi.trainer, face: 'mh_abumi_determined', ai: 2, prize: 80, bgm: 'mh_leader_battle',
    items: ['drop_m'],
    party: bossParty([mon('urinbo', 22), mon('hanekoma', 23)]),
    tiers: {
      0: bossParty([mon('urinbo', 22), mon('hanekoma', 23)]),
      1: bossParty([mon('pettan', 26), mon('hitsujigumo', 26), mon('hanekoma', 27)]),
      2: bossParty([mon('hozumi', 30), mon('hitsujigumo', 30), mon('moushishi', 30), mon('ashinami', 31)]),
    },
    intro: 'ハテナシの しるべもり アブミ！\nいざ、 しょうぶ！',
    lose: '…… まいった！\nまいった まいった！',
    after: 'こんどは むれの ぬしに\nあいさつ して おいで。' },

  // ---- すすきみち（sokusen5）
  { id: 'mh_s5_otane', cls: 'たびの しょうにん', name: 'オタネ', sprite: 'mh_merchant', ...ROUTE, prize: 50,
    party: [mon('pettan', 11), mon('kosodoro', 12)],
    intro: 'すすきの なかで しょうばいは\nひまでね！ しょうぶ しよ！',
    lose: 'まけた まけた！\nこれは おだちん だよ。',
    after: 'ベニガラの あかい いしは\nえのぐに なるの。 たかく うれるよ。' },
  { id: 'mh_s5_iwao', cls: 'やまあるき', name: 'イワオ', sprite: 'hiker', ...ROUTE,
    party: [mon('horewan', 11), mon('urinbo', 12), mon('horewan', 12)],
    intro: 'がけくずれで まちぼうけ だった！\nいらいらを ぶつけさせて くれ！',
    lose: '…… すっきり した。\nありがとう よ。',
    after: 'みちが ひらいたなら ベニガラの\nがけに のぼりに いくか！' },
];
