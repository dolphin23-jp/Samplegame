/**
 * イサゴ（第2幕 西）の トレーナー（手持ちの レベルは docs/v2/WORLD.md §5、置きかたは §7.1）。
 * 第2幕の 3 区域は どの 順でも よいので、だれも 証の 数（3 / 4 / 5）で 段が かわる（tiers。1 段 +7）。
 *  - かれのみち・すなぞこみち: 3 人ずつ（28〜32）
 *  - イサゴの うみ: 7 人 ＋ ふたりぐみ「すなわたりの ふたり」（32〜35。道から すこし はずれた 所。よけて とおれる）
 *  - うもれた かんそくじょ: いせきほり 1 人・ヨハク団の ぬりて 2 人・幹部 ニジミ（エース 43 / 50 / 57）。
 *    2 つめの 幹部の できごと（mh_yohaku_inc == 4）なら ニジミと ぬりての ダブルを ハコベと タッグで
 *  - はりの とけいだい: かじや 3 人（38〜40 / 44〜46 / 50〜52）と しるべもり ヤスリ（4 匹 46 / 5 匹 52 / 5 匹 58）
 */
import type { TrainerDef, TrainerMon } from '../../types';
import { bossParty } from '../bossBuild';
import { CAST } from '../cast';
import { sp } from '../planned';
import { SPECIES } from '../../../data/species';

/** その レベルで もう しんかして いる はずの 種族は しんかご に する（段を あげた ときも） */
function grown(species: string, level: number): string {
  for (let i = 0; i < 3; i++) {
    const e = SPECIES[species]?.evo?.find((x) => 'level' in x && level >= x.level);
    if (!e) break;
    species = e.to;
  }
  return species;
}
const mon = (species: string, level: number, moves?: string[]): TrainerMon =>
  ({ species: grown(species, level), level, ...(moves ? { moves } : {}) });

/** 証 3 の 手持ちから 証 4・5 の 段を つくる（1 段 +7） */
function tiers(base: TrainerMon[], up: [TrainerMon[]?, TrainerMon[]?] = []): Record<number, TrainerMon[]> {
  const add = (n: number) => base.map((m) => ({ ...m, species: grown(m.species, m.level + n), level: m.level + n }));
  return { 3: base, 4: up[0] ?? add(7), 5: up[1] ?? add(14) };
}

/** 道の トレーナー（証 3 の 手持ちと ことば） */
function route(id: string, cls: string, name: string, sprite: string, party: TrainerMon[], intro: string, lose: string, after: string,
  extra: Partial<TrainerDef> = {}): TrainerDef {
  return { id, cls, name, sprite, ai: 1, prize: 40, bgm: 'mh_trainer_battle', party, tiers: tiers(party), intro, lose, after, ...extra };
}

const KAZEBUKURO = sp('kazebukuro_mihate', 'kazebukuro');

export const ISAGO_TRAINERS: TrainerDef[] = [
  // ---- かれのみち（sokusen8）
  route('mh_is_r8_hama', 'すなわたり', 'ハマ', 'mh_nomad', [mon('sunaoyogi', 28), mon('kobuko', 29)],
    'すなの うみへ いくのか？\nまずは あたしと しょうぶ！', 'すなに あしを とられた きぶん……。',
    'ながれずなは みちを はずれると\nのまれるよ。 かげと すじを みな。'),
  route('mh_is_r8_roku', 'たびの しょうにん', 'ロク', 'mh_merchant', [mon('mihariko', 29), mon('kosodoro', 29), mon(KAZEBUKURO, 30)],
    'しょうばい どうぐを まもる ためにも\nうでは みがいて おかないとね！', 'まけた ぶん、 なにか\nかって いって くれないか？',
    'フイゴの かじやの はりは\nいちばで たかく うれるんだ。'),
  route('mh_is_r8_ganji', 'やまあるき', 'ガンジ', 'hiker', [mon('kiraseki', 29), mon('kuwamogu', 30)],
    'かれくさの みちは いい みちだ！\nしょうぶも いい しょうぶに しよう！', 'いい しょうぶ だった！',
    'にしへ いくほど くさが へって\nすなが ふえて いくんだ。'),

  // ---- すなぞこみち（sokusen9）
  route('mh_is_r9_sayu', 'すなわたり', 'サユ', 'mh_nomad', [mon('yoimachi', 30), mon('sunaoyogi', 30)],
    'たにの そこは すずしいの。\nひとやすみ ついでに しょうぶ！', 'すずしく なりすぎた……。',
    'ひがしの もんの さきは ソコゾラ。\nそらが ちかい くに なんだって。'),
  route('mh_is_r9_muro', 'いせきほり', 'ホリベ', 'mh_miner', [mon('kiraseki', 30), mon('kobuko', 31), mon('uwabami', 31)],
    'この たにの いわには むかしの\nいきものの あとが あるんだ！', 'ほりあてたのは きみ だね。',
    'やわらかい すなの くぼみに\nなにか うまってる らしいよ。'),
  route('mh_is_r9_jin', 'すなわたり', 'ヒサゴ', 'mh_nomad', [mon('kamakuran_mihate', 31), mon('mokumoku', 32)],
    'たにを ぬける まえに\nあたしを ぬいて いきな！', 'ぬかれた……！',
    'たにの ひがしの だなに ひびの いわ。\nわれば なにか あるかもね。'),

  // ---- イサゴの うみ
  route('mh_is_f_taki', 'すなわたり', 'タキ', 'mh_nomad', [mon('kamakuran_mihate', 32), mon('sunaoyogi', 33)],
    'ひざしの つよい ひは\nこの こが げんきに なるの！', 'あつさに まけた わ……。',
    'すなあらしの ひは まわりが\nみえなく なる。 むりは しない こと。'),
  route('mh_is_f_maruka', 'かげはかり', 'マルカ', 'scientist', [mon('mihariko', 32), mon('kagehakari', 34)],
    'かげの ながさで じかんを はかる。\nこれが すなの うみの とけい さ！', 'じかんぎれ だ……。',
    'あさは かげが にしへ のびる。\nゆうがたは ひがしへ のびるんだ。'),
  route('mh_is_f_yoru', 'ほしよみ', 'ヨル', 'mh_starreader', [mon('kobuko', 33), mon('kujiko', 33), mon('shinkirou', 35)],
    'ほしの ない よるは すなてつが\nみちを おしえて くれるの。', 'ほしの めぐりが わるかった。',
    'すなてつは じしゃくの ちからで\nいつも おなじ むきに ならぶの。'),
  route('mh_is_f_gou', 'やまあるき', 'ゴウ', 'hiker', [mon('kuwamogu', 33), mon('okibi', 34)],
    'ほねの いわまで のぼったぞ！\nつぎは しょうぶの やまだ！', 'のぼりより きつかった……。',
    'ほねの いわは むかしの いきものの\nほね だって はなしも あるぞ。'),
  route('mh_is_f_kaza', 'すなわたり', 'カザ', 'mh_nomad', [mon(KAZEBUKURO, 34), mon('mokumoku', 34)],
    'すなあらしは あたしの みかた！\nふきとばして あげる！', 'かぜが やんだ……。',
    'あらしの あとは すなが うごいて\nうもれた ものが でて くるんだ。'),
  route('mh_is_f_asagi', 'いせきほり', 'アサギ', 'mh_miner', [mon('kiraseki', 33), mon('kanatokage', 35)],
    'かんそくじょの まわりは わたしの\nほりば！ じゃまは させない！', 'ほりあてたのは きみの ほう か。',
    'うもれた かんそくじょ、 いまは\nへんな れんちゅうが ほりかえしてる。'),
  route('mh_is_f_mitsu', 'ほしよみ', 'ミツ', 'mh_starreader', [mon('kujiko', 33), mon('daikichi', 35)],
    'ほしの ない きたを しってる？\nむかしの ちずに かいて あるのよ。', 'ふしぎな ちからを かんじた……。',
    'きたは ふたつ ある。 ひとつは ほし、\nもうひとつは …… なんだった かしら。'),
  route('mh_is_f_pair', 'すなわたりの ふたり', 'ナギと ナミ', 'mh_nomad',
    [mon('sunaoyogi', 34), mon('kobuko', 34), mon(KAZEBUKURO, 35), mon('kamakuran_mihate', 35)],
    'ふたりで わたれば すなの うみも\nこわく ない！ しょうぶ！', 'ふたりで まけた……。',
    'ほんものの いずみは ひるの まぼろしの\nなかに ひとつ だけ あるの。',
    { sprite2: 'mh_nomad', format: 'double', prize: 44 }),

  // ---- うもれた かんそくじょ
  route('mh_is_o_muro', 'いせきほり', 'ムロ', 'mh_miner', [mon('kiraseki', 36), mon('kanatokage', 37)],
    'ここは ふるい そくずたいの\nかんそくじょ。 おたからの においが する！', 'おたからは きみの ものか……。',
    'したの かいで わらいごえが\nきこえるんだ。 ぶきみ だよ。', { prize: 44 }),
  { id: 'mh_grunt_isago_a', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_m.trainer, ai: 1, prize: 34, bgm: 'mh_yohaku_battle',
    party: [mon('kaitou', 39), mon('raiun', 40)],
    tiers: tiers([mon('kaitou', 39), mon('raiun', 40)], [
      [mon('kaitou', 45), mon('raiun', 45), mon('hauchiwa', 46)],
      [mon('kaitou', 51), mon('sunagumo', 51), mon('hauchiwa', 52)],
    ]),
    intro: 'ここから さきは ニジミさまの\nあそびば だ！ かえれ かえれ！', lose: 'ぬりのこし…… た……。', after: '……' },
  { id: 'mh_grunt_isago_b', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_f.trainer, ai: 1, prize: 34, bgm: 'mh_yohaku_battle',
    party: [mon('uwabami', 39), mon('hauchiwa', 40)],
    tiers: tiers([mon('uwabami', 39), mon('hauchiwa', 40)], [
      [mon('uwabami', 45), mon('hauchiwa', 45), mon('kaitou', 46)],
      [mon('uwabami', 51), mon('hauchiwa', 51), mon('kaitou', 52)],
    ]),
    intro: 'ほりだした くいは ぜーんぶ\nすなの そこへ ぽい！ じゃま しないで！', lose: 'はけが…… かすれた……。', after: '……' },
  // 幹部 ニジミ（どく・エスパー・あく。エース ダイキョウ 43 / 50 / 57）
  { id: 'mh_admin_nijimi_isago', cls: 'ヨハクだん かんぶ', name: 'ニジミ', sprite: CAST.nijimi.trainer, face: 'mh_nijimi_grin', ai: 2, prize: 70,
    bgm: 'mh_admin_battle', items: ['drop_m'],
    party: bossParty([mon('dokugasa_mihate', 41), mon('kageegitsune', 42), mon('daikyou', 43)]),
    tiers: {
      3: bossParty([mon('dokugasa_mihate', 41), mon('kageegitsune', 42), mon('daikyou', 43)]),
      4: bossParty([mon('dokugasa_mihate', 48), mon('kaitou', 48), mon('kageegitsune', 49), mon('daikyou', 50)]),
      5: bossParty([mon('dokugasa_mihate', 55), mon('kaitou', 55), mon('uwabami', 55), mon('kageegitsune', 56), mon('daikyou', 57)]),
    },
    intro: 'さあさあ おたちあい！\nまぼろしの ショーの はじまり！', lose: 'あれれ？ たねも しかけも\nばれちゃった？', after: '……' },
  // 2 つめの 幹部の できごとの タッグ（ニジミと ぬりて。こちらは ハコベと）
  { id: 'mh_tag_isago', cls: 'ヨハクだん', name: 'ニジミと ぬりて', sprite: CAST.nijimi.trainer, sprite2: CAST.yohaku_m.trainer, face: 'mh_nijimi_grin',
    format: 'double', ai: 2, prize: 70, bgm: 'mh_tag_battle',
    party: bossParty([mon('dokugasa_mihate', 48), mon('kaitou', 47), mon('kageegitsune', 49), mon('daikyou', 50)]),
    tiers: {
      3: bossParty([mon('dokugasa_mihate', 41), mon('kaitou', 40), mon('kageegitsune', 42), mon('daikyou', 43)]),
      4: bossParty([mon('dokugasa_mihate', 48), mon('kaitou', 47), mon('kageegitsune', 49), mon('daikyou', 50)]),
      5: bossParty([mon('dokugasa_mihate', 55), mon('kaitou', 54), mon('kageegitsune', 56), mon('daikyou', 57)]),
    },
    intro: 'ふたり と ふたり！\nにぎやかで いいねえ！', lose: 'ありゃりゃ、 ぬりつぶされたのは\nこっち だったか！', after: '……' },

  // ---- はりの とけいだい（かじや 38〜40 / 44〜46 / 50〜52）
  { id: 'mh_tr_isago_1', cls: 'かじや', name: 'ネジ', sprite: 'mh_smith', ai: 2, prize: 44, bgm: 'mh_trainer_battle',
    party: [mon('kuwamogu', 38), mon('sakigake', 39)],
    tiers: tiers([mon('kuwamogu', 38), mon('sakigake', 39)], [
      [mon('kuwamogu', 44), mon('sakigake', 45), mon('torokkon', 45)],
      [mon('kuwamogu', 50), mon('sakigake', 51), mon('torokkon', 51)],
    ]),
    intro: 'とけいの はりは 2ほん！\nどちらも まわさないと とおれないぞ！', lose: 'はりが…… ずれた……。',
    after: 'みじかい はりと ながい はり、\nおなじ がわに よせて ごらん。' },
  { id: 'mh_tr_isago_2', cls: 'かじや', name: 'トキ', sprite: 'mh_smith', ai: 2, prize: 44, bgm: 'mh_trainer_battle',
    party: [mon('kagehakari', 38), mon('fuusha', 39), mon('kuwamogu', 39)],
    tiers: tiers([mon('kagehakari', 38), mon('fuusha', 39), mon('kuwamogu', 39)], [
      [mon('kagehakari', 44), mon('fuusha', 45), mon('kuwamogu', 45)],
      [mon('kagehakari', 50), mon('fuusha', 51), mon('kanatokage', 51)],
    ]),
    intro: 'ひなたは あつくて あるけない。\nかげを えらんで すすむ のよ！', lose: 'かげが…… きえた……。',
    after: 'はしらの かげは おひさまの\nはんたいに のびるの。' },
  { id: 'mh_tr_isago_3', cls: 'かじや', name: 'カナメ', sprite: 'mh_smith', ai: 2, prize: 44, bgm: 'mh_trainer_battle',
    party: [mon('torokkon', 39), mon('sakigake', 39), mon('kagehakari', 40)],
    tiers: tiers([mon('torokkon', 39), mon('sakigake', 39), mon('kagehakari', 40)], [
      [mon('torokkon', 45), mon('sakigake', 45), mon('kagehakari', 46)],
      [mon('torokkon', 51), mon('fuusha', 51), mon('kagehakari', 52)],
    ]),
    intro: 'この うえで ヤスリさんが まってる。\nさいごの はりは あたしだ！', lose: 'ぴたり と あって しまった。',
    after: 'ヤスリさんは しずかな ひと だけど\nしょうぶは だれより せいかく だよ。' },

  // ---- しるべもり ヤスリ（はがね）
  // 3: かたい はがねの まもり（4 匹 46）／4: ばに まく わざと はやさの いれかえ（5 匹 53）／5: かべで まもり はがねの エース（5 匹 60）
  { id: 'mh_leader_yasuri', cls: 'しるべもり', name: 'ヤスリ', sprite: CAST.yasuri.trainer, face: 'mh_yasuri_glint', ai: 2, prize: 90, bgm: 'mh_leader_battle',
    items: ['drop_l', 'drop_l'],
    party: bossParty([mon('torokkon', 45), mon('kuwamogu', 45), mon('kagehakari', 45), mon('kanatokage', 46)]),
    tiers: {
      3: bossParty([
        mon('torokkon', 45, ['kiikii_oto', 'tetsukabuto_zutsuki', 'ukiishi_wana']),
        mon('kuwamogu', 45), mon('kagehakari', 45, ['hikage_no_hari', 'satetsu_no_yoroi', 'kanazuchi_uchi']),
        mon('kanatokage', 46, ['satetsu_no_yoroi', 'yakeishi_nage', 'satetsu_arashi', 'kanazuchi_uchi']),
      ]),
      4: bossParty([
        mon('torokkon', 52, ['ukiishi_wana', 'tetsukabuto_zutsuki', 'kiikii_oto']),
        mon('kuwamogu', 52, ['igaiga_baramaki']), mon('fuusha', 52, ['shibire_nami']),
        mon('kagehakari', 52, ['hikage_no_hari', 'kanazuchi_uchi']),
        mon('kanatokage', 53, ['satetsu_no_yoroi', 'yakeishi_nage', 'satetsu_arashi', 'kanazuchi_uchi']),
      ]),
      5: bossParty([
        mon('fuusha', 59, ['satetsu_no_yoroi', 'shibire_nami']), mon('torokkon', 59, ['ukiishi_wana', 'tetsukabuto_zutsuki']),
        mon('sakigake', 59), mon('kagehakari', 59, ['hikage_no_hari', 'kanazuchi_uchi', 'satetsu_no_yoroi']),
        mon('kanatokage', 60, ['satetsu_no_yoroi', 'suna_kaminari', 'satetsu_arashi', 'kanazuchi_uchi']),
      ]),
    },
    intro: '…… はりは うそを つかない。\nしょうぶ、 おねがい します。',
    lose: '…… すこし、 ずれて いました ね。\nわたしの ほうが。',
    after: 'はりは うそを つかない。\nうそを つくのは よみかた です。' },
];
