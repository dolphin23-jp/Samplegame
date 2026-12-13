/**
 * アシナミ（第1幕 西）の トレーナー（手持ちの レベルは docs/v2/WORLD.md §5）。
 * - 道の トレーナー（つつみみち・ひがたみち 9〜13、しつげん 12〜17）は 手持ちを 固定。
 * - 試練の 弟子（くすりし）・ぬりて・ヒシは 証の 数で 段（tiers）を かえる。
 * - ヒシ（どく。STORY.md §3.9）: 段階 0 は 小さな どくと どろの 子（2 匹・14）、段階 1 は どくを まく 子と じぶんを なおす
 *   ささえ役を 足す（3 匹・22）、段階 2 は 雨を よぶ 子と どく・みずの エース（湿原の ぬしの ような ハンザキ。4 匹・29）。
 * 絵（あしかり・くすりし など WORLD.md §6 の 新しい 絵）は まだ ないので、体験版の 絵で 代わりに する。
 */
import type { TrainerDef, TrainerMon } from '../../types';
import { CAST } from '../cast';
import { sp } from '../planned';

const mon = (species: string, level: number): TrainerMon => ({ species, level });

const ROUTE = { ai: 1 as const, prize: 24, bgm: 'mh_trainer_battle' };

export const ASHINAMI_TRAINERS: TrainerDef[] = [
  // ---- つつみみち（sokusen2。9〜13）
  { id: 'mh_s2_kawa', cls: 'つつみばん', name: 'カワジ', sprite: 'worker', ...ROUTE, prize: 28,
    party: [mon('horewan', 10), mon('numapyon', 10)],
    intro: 'つつみの みはりだ！\nとおる まえに うでを みせな！',
    lose: 'つつみより さきに\nおれが くずれた……。',
    after: 'つつみが きれた ところは\nなおした ばかり。 そっと あるけよ。' },
  { id: 'mh_s2_nae', cls: 'たんぼの こ', name: 'ナエ', sprite: 'girl', ...ROUTE,
    party: [mon('mizugomori', 9), mon('zazenbo', 10)],
    intro: 'たんぼの みずに いる こたち、\nみせて あげる！',
    lose: 'どろんこに\nなっちゃった……。',
    after: 'にしの しつげんは しおで\nみちが かわるんだって。' },
  { id: 'mh_s2_iso', cls: 'りょうし', name: 'イソキチ', sprite: 'fisher', ...ROUTE,
    party: [mon('umimou', 11), mon('tobiko', 11)],
    intro: 'つれた！ …… と おもったら\nひとだった！ しょうぶ だ！',
    lose: 'きょうは ぼうず だ……。',
    after: 'しおが みちる あさと ゆうがたは\nよく つれるんだ。' },
  { id: 'mh_s2_hotaru', cls: 'みならい そくずし', name: 'ホタル', sprite: 'ace_f', ...ROUTE,
    party: [mon('piichiku', 11), mon('komai', 12)],
    intro: 'つつみの ながさ、 なんぽで\nあるけるか はかってるの！',
    lose: 'かぞえてた かず、\nわすれちゃった……。',
    after: 'しつげんの みちは しおで かわるから\nちずに かくのが たいへん なの。' },

  // ---- アシナミしつげん（12〜17）
  { id: 'mh_as_kogame', cls: 'りょうし', name: 'コガメ', sprite: 'fisher', ...ROUTE, prize: 30,
    party: [mon('numapyon', 13), mon('umimou', 14)],
    intro: 'しおみばしらが くるって\nりょうに ならん！ やつあたり だ！',
    lose: 'あたる あいてを\nまちがえた……。',
    after: 'しおの よみかたは\nしおみばしらの めもりで おぼえるんだ。' },
  { id: 'mh_as_suzu', cls: 'くさばなずき', name: 'スズ', sprite: 'lass', ...ROUTE,
    party: [mon('zazenbo', 14), mon('komai', 14)],
    intro: 'あしの はなが さく ころね。\nしょうぶ しましょ！',
    lose: 'はなより さきに\nわたしが しおれたわ。',
    after: 'あしの はなは みちしおの ときだけ\nひらくのよ。' },
  { id: 'mh_as_hama', cls: 'みならい そくずし', name: 'ハマ', sprite: 'ace_f', ...ROUTE, prize: 30,
    party: [mon('mizugomori', 14), mon('karasuke', 14), mon('yagori_mihate', 15)],
    intro: 'めいろの ちずを かいてるの！\nじゃまするなら しょうぶ！',
    lose: 'ちずの うえで\nまいご……。',
    after: 'すなの みちと うきあし、\nどっちも かいて おかないと ね。' },
  { id: 'mh_as_noboru', cls: 'やまあるき', name: 'ノボル', sprite: 'hiker', ...ROUTE, prize: 30,
    party: [mon('horewan', 15), mon('shiomachi', 15)],
    intro: 'やまの つもりで きたら\nぬまだった！ しょうぶだ！',
    lose: 'あしが ずぶずぶ\nしずんで いく……。',
    after: 'どろの なかには\nシオマチが ひそんでるぞ。' },
  { id: 'mh_as_tsuta', cls: 'むしあつめ', name: 'ツタ', sprite: 'bugkid', ...ROUTE,
    party: [mon('yagori_mihate', 15), mon('mizugomori', 15), mon('yagori_mihate', 16)],
    intro: 'よるの しつげんは むしの てんごく！\nいざ しょうぶ！',
    lose: 'むしたちが\nどろに もぐっちゃった。',
    after: 'あおい ひかりの したには\nどくの こが あつまるんだ。' },
  { id: 'mh_as_mio', cls: 'およぎて', name: 'ミオ', sprite: 'swimmer_f', ...ROUTE, prize: 30,
    party: [mon('tobiko', 16), mon('sansho_mihate', 16)],
    intro: 'みちしおに なったら\nおよいで かえるの！ しょうぶ！',
    lose: 'およぐ ちからまで\nなくなっちゃった。',
    after: 'しまの ふなこぎさんに たのめば\nむこうぎしまで のせて くれるよ。' },
  // あしかり 3 人（うきあしの 足場。依頼 Q17）
  { id: 'mh_as_ashikari_1', cls: 'あしかり', name: 'カヤ', sprite: 'worker', ...ROUTE, prize: 34,
    party: [mon('zazenbo', 16), mon('numapyon', 16)],
    intro: 'うきあしの うえで たたかえるかい？\nゆれても しらないよ！',
    lose: 'あしを かる より\nむずかしい……。',
    after: 'うきあしは みちしおで うく。\nひきしおで どろに しずむ。' },
  { id: 'mh_as_ashikari_2', cls: 'あしかり', name: 'スゲ', sprite: 'worker', ...ROUTE, prize: 34,
    party: [mon('mizugomori', 16), mon('komai', 17)],
    intro: 'あしかりの うでくらべ！\nふたりめは おれだ！',
    lose: 'かまより はやい\nしょうぶ だった。',
    after: 'あしの はなは くすりに なる。\nヒシさんが よく かいに くる。' },
  { id: 'mh_as_ashikari_3', cls: 'あしかり', name: 'ガマ', sprite: 'hiker', ...ROUTE, prize: 40,
    party: [mon('shiomachi', 17), mon('sansho_mihate', 16), mon('zazenbo', 17)],
    intro: 'さいごの あしかりは このおれ！\nふなだいくの おやじに いわれて きたか？',
    lose: '…… まいった。\nおやじに よろしく いっといて くれ。',
    after: 'あしかり くらべ、 ぜんぶ かったな！\nタカユカの ふなだいくに しらせな。' },

  // ---- ひがたみち（sokusen3。9〜13）
  { id: 'mh_s3_twins', cls: 'しおひがりの ふたご', name: 'アサリと シジミ', sprite: 'girl', sprite2: 'boy', format: 'double', ...ROUTE, prize: 30,
    party: [mon('shiomachi', 12), mon('tobiko', 11), mon('yadomochi', 12)],
    intro: 'ふたごの しおひがり！\nふたり いっしょに しょうぶ！',
    lose: 'ふたり そろって\nすなに うまっちゃった。',
    after: 'おおしおの よるは ひがたの おくまで\nあるけるの。 しってた？' },
  { id: 'mh_s3_kaito', cls: 'りょうし', name: 'カイト', sprite: 'fisher', ...ROUTE,
    party: [mon('umimou', 12), mon('numapyon', 12)],
    intro: 'ひがたの さきには\nいい つりばが あるんだ！ しょうぶ！',
    lose: 'つりざおを\nおった きぶんだ……。',
    after: 'ニイハリの こじまも\nひきしおで あるいて いけるんだぜ。' },
  { id: 'mh_s3_hana', cls: 'みならい そくずし', name: 'ハナ', sprite: 'ace_f', ...ROUTE,
    party: [mon('piichiku', 11), mon('shiomachi', 12), mon('kayane', 12)],
    intro: 'ひがたの しるべぐいを\nかぞえてるの！ しょうぶ！',
    lose: 'くいの かずより\nまけた かずの ほうが おおい……。',
    after: 'ニイハリの しるべぐいが\nぬかれたって ほんと？' },

  // ---- ヨハク団（しおみばしら。段階 0 / 1 / 2 で 11〜13 / 18〜20 / 25〜27）
  { id: 'mh_grunt_tag_ashinami', cls: 'ヨハクだん', name: 'ぬりて ふたり', sprite: CAST.yohaku_m.trainer, sprite2: CAST.yohaku_f.trainer,
    format: 'double', ai: 1, prize: 30, bgm: 'mh_tag_battle',
    party: [mon('kosodoro', 11), mon('komai', 12), mon('karasuke', 12), mon('kosodoro', 13)],
    tiers: {
      0: [mon('kosodoro', 11), mon('komai', 12), mon('karasuke', 12), mon('kosodoro', 13)],
      1: [mon('kosodoro', 19), mon('komai', 18), mon('karasuke', 20), mon('mokumoku', 19)],
      2: [mon('kosodoro', 26), mon('komai', 26), mon('karasuke', 27), mon('mokumoku', 26)],
    },
    intro: 'ぬりつぶせー！\nよはくに かえれー！',
    lose: 'うう…… どろんこの うえで\nまけるなんて……！',
    after: '……' },
  { id: 'mh_grunt_ashinami_a', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_m.trainer, ai: 1, prize: 30, bgm: 'mh_yohaku_battle',
    party: [mon('kosodoro', 12), mon('komai', 13)],
    tiers: {
      0: [mon('kosodoro', 12), mon('komai', 13)],
      1: [mon('kosodoro', 19), mon('komai', 20)],
      2: [mon('kosodoro', 26), mon('komai', 27)],
    },
    intro: 'めもりも しるべいしも\nまっしろに ぬりつぶす！',
    lose: 'ぬりのこし…… た……。',
    after: '……' },
  { id: 'mh_grunt_ashinami_b', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_f.trainer, ai: 1, prize: 30, bgm: 'mh_yohaku_battle',
    party: [mon('karasuke', 12), mon('mokumoku', 13)],
    tiers: {
      0: [mon('karasuke', 12), mon('mokumoku', 13)],
      1: [mon('karasuke', 19), mon('mokumoku', 20)],
      2: [mon('karasuke', 26), mon('mokumoku', 27)],
    },
    intro: 'つぎは わたしだ！\nどろの うえでも はけは にぶらない！',
    lose: 'インクが…… しおに とけた……。',
    after: '……' },

  // ---- くすりの ぬまぞの（弟子 くすりし。段階 0 / 1 / 2 で 10〜12 / 17〜19 / 24〜26）
  { id: 'mh_tr_takayuka_1', cls: 'くすりし', name: 'ハッカ', sprite: 'lass', ai: 1, prize: 30, bgm: 'mh_trainer_battle',
    party: [mon('komai', 10), mon('zazenbo', 11)],
    tiers: { 0: [mon('komai', 10), mon('zazenbo', 11)], 1: [mon('komai', 17), mon('zazenbo', 18)], 2: [mon('bugakuhime', 24), mon('zazenbo', 25)] },
    intro: 'ひとつめの いけの ハッカ！\nにがい しょうぶ、 のめる？',
    lose: 'あら、 にがく なかった？',
    after: 'ハンドルを まわすと\nいけの みずが あがったり さがったり。' },
  { id: 'mh_tr_takayuka_2', cls: 'くすりし', name: 'ドクダ', sprite: 'scientist', ai: 1, prize: 30, bgm: 'mh_trainer_battle',
    party: [mon('sansho_mihate', 11), mon('yagori_mihate', 11), mon('komai', 12)],
    tiers: {
      0: [mon('sansho_mihate', 11), mon('yagori_mihate', 11), mon('komai', 12)],
      1: [mon('sansho_mihate', 18), mon('yagori_mihate', 18), mon('komai', 19)],
      2: [mon('sansho_mihate', 25), mon('tonboryu_mihate', 25), mon('komai', 26)],
    },
    intro: 'ふたつめの いけの ドクダ！\nうきあしと どろの みち、 よめるかな？',
    lose: 'みずの よみが\nたりなかった……。',
    after: 'しまの うえの ハンドルで\nもういちど みずを さげて ごらん。' },
  { id: 'mh_tr_takayuka_3', cls: 'くすりし', name: 'センブ', sprite: 'mystic', ai: 1, prize: 30, bgm: 'mh_trainer_battle',
    party: [mon('zazenbo', 11), mon(sp('dokumi', 'komai'), 12), mon('sansho_mihate', 12)],
    tiers: {
      0: [mon('zazenbo', 11), mon(sp('dokumi', 'komai'), 12), mon('sansho_mihate', 12)],
      1: [mon('zazenbo', 18), mon(sp('dokumi', 'komai'), 19), mon('sansho_mihate', 19)],
      2: [mon('gokousou', 25), mon(sp('dokumidori', 'bugakuhime'), 26), mon('sansho_mihate', 26)],
    },
    intro: 'みっつめの いけの センブ！\nこの さきが ヒシさまの おんしつ！',
    lose: 'よく きく しょうぶ\nでした……。',
    after: 'ヒシさまの くすりは にがい。\nでも かならず きくんだ。' },

  // ---- しるべもり ヒシ（どく。段階 0: 2 匹 Lv14 / 1: 3 匹 Lv22 / 2: 4 匹 Lv29）
  { id: 'mh_leader_hishi', cls: 'しるべもり', name: 'ヒシ', sprite: CAST.hishi.trainer, face: 'mh_hishi_serious', ai: 2, prize: 80, bgm: 'mh_leader_battle',
    items: ['drop_m'],
    party: [mon('komai', 13), mon('sansho_mihate', 14)],
    tiers: {
      0: [mon('komai', 13), mon('sansho_mihate', 14)],
      1: [mon(sp('dokumi', 'komai'), 21), mon('zazenbo', 21), mon('sansho_mihate', 22)],
      2: [mon('bugakuhime', 28), mon(sp('samidare', 'sumougaeru'), 28), mon('tonboryu_mihate', 28), mon('hanzaki_mihate', 29)],
    },
    intro: 'タカユカの しるべもり ヒシ。\n…… にがいわよ？',
    lose: 'あら。\nわたしの ほうが にがかった。',
    after: 'どくと くすりは つかいかた ひとつ。\nわすれないで ね。' },
];
