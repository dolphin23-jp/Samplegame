/**
 * 第1幕の おわり・中盤・ヨツツジの トレーナー（レベルは docs/v2/WORLD.md §5）。
 * - ケイ 2（モトイの おおはし。証 2 で 26〜28・証 3 で 30〜32）: 主人公の 最初の 1 匹で 3 とおり（_a/_b/_c）
 * - ケイ 3（ヨツツジの ひろば。証 5 で 52〜54・証 6 で 58〜60）: おなじく 3 とおり
 * - ヨハク団の 幹部 ボカシ・ニジミ（わたし。ケイと 組む ダブル。エース 35）
 * - 道の トレーナー（かわぞいみち・ヒトスジがわ・だんだんざか。24〜30）と たびの がくだん（ダブル）
 * - ヨツツジの てあわせじょ（まいしゅう ちがう 5 にん。証の 数で 段）
 * 道の 人の 絵: たびの しょうにん（mh_merchant）・みならい そくずし（mh_apprentice_*）・せんどう（mh_boatman）・
 * がくし（mh_musician。たびの がくだんの タイコも）・くさばなずき（mh_flowergirl）は ミハテの 絵。
 */
import type { TrainerDef, TrainerMon } from '../../types';
import { bossParty } from '../bossBuild';
import { CAST } from '../cast';
import { keiTrainerId } from '../story';

const mon = (species: string, level: number): TrainerMon => ({ species, level });

const ROUTE = { ai: 1 as const, prize: 36, bgm: 'mh_trainer_battle' };

/** ケイの 1 匹め（主人公の 苦手な タイプ）の 2 だんめ。_a: 主人公 くさ → ほのお、_b: ほのお → みず、_c: みず → くさ */
const KEI_MID = ['susurou', 'namibari', 'shidabaku'] as const;

const KEI2 = {
  cls: 'みならい', name: 'ケイ', sprite: CAST.kei.trainer, face: 'mh_kei_determined', prize: 40, ai: 2 as const, bgm: 'mh_rival_battle',
  intro: 'あかし ふたつ。 ならんだ だけで\nおいついた きに なるなよ。',
  lose: '…… また、 まけた のか。\nぼくが……。',
  after: 'つぎは まけない。\nスミナワの なまえに かけて。',
};

/** ケイ 2（証 2 で エース 28、証 3 で きた ときは 32） */
const keiParty = (i: number, lv: number): TrainerMon[] => bossParty([mon('agehibari', lv), mon('mihariko', lv + 1), mon(KEI_MID[i], lv + 2)]);

/** ケイの 1 匹めの 3 だんめ（ケイ 3 から。_a: ほのお、_b: みず、_c: くさ） */
const KEI_ACE = ['noroshigami', 'kitaboshi', 'kokeyama'] as const;

const KEI3 = {
  cls: 'みならい', name: 'ケイ', sprite: CAST.kei.trainer, face: 'mh_kei_determined', prize: 60, ai: 3 as const, bgm: 'mh_rival_battle',
  items: ['drop_l'],
  intro: 'あかし いつつ。 ここで\nはっきり させる。',
  lose: '…… まだ たりない。\nなにが たりないんだ。',
  after: '…… つぎは ノロシだ。',
};

/** ケイ 3（ヨツツジの ひろば。証 5 で 52〜54、証 6 で きた ときは すこし つよく） */
const kei3Party = (i: number, lv: number): TrainerMon[] => bossParty([
  mon('sorautai', lv), mon('kagehakari', lv), mon('kanatokage', lv + 1), mon(KEI_ACE[i], lv + 2),
]);
const kei3 = (i: number): TrainerDef => ({
  id: keiTrainerId('mh_kei3', i), ...KEI3, party: kei3Party(i, 52), tiers: { 5: kei3Party(i, 52), 6: kei3Party(i, 58) },
});

export const CHUUBAN_TRAINERS: TrainerDef[] = [
  // ---- ケイ 2（モトイの おおはし）
  ...[0, 1, 2].map((i): TrainerDef => ({ id: keiTrainerId('mh_kei2', i), ...KEI2, party: keiParty(i, 26), tiers: { 2: keiParty(i, 26), 3: keiParty(i, 30) } })),
  // ---- ケイ 3（ヨツツジの ひろば。chuuban/act2end.ts）
  kei3(0), kei3(1), kei3(2),

  // ---- ヨハク団 幹部（わたしの ふなつき。ケイと 組む）
  { id: 'mh_admin_bokashi_nijimi', cls: 'ヨハクだん かんぶ', name: 'ボカシと ニジミ', sprite: CAST.bokashi.trainer, sprite2: CAST.nijimi.trainer,
    face: 'mh_bokashi_mask_fight', format: 'double', ai: 3, prize: 80, bgm: 'mh_admin_battle',
    party: bossParty([mon('koumorigasa', 33), mon('dokugasa_mihate', 33), mon('kageegitsune', 35), mon('kaitou', 34)]),
    intro: '…… ここは もう ちずに ない。\nとおして あげる わけには いかない。',
    lose: '…… そう。\nつよく なったのね。',
    after: '……' },

  // ---- かわぞいみち（sokusen6）
  { id: 'mh_s6_mio', cls: 'つりびと', name: 'ミオ', sprite: 'fisher', ...ROUTE,
    party: [mon('yuukage', 24), mon('samidare', 25)],
    intro: 'かわが にごる ひは よく つれる！\nきょうは しょうぶが つれた！',
    lose: 'いとが きれた……\nきょうは ここまで。',
    after: 'ヒトスジがわの さかなは\nうみから のぼって くるんだ。' },
  { id: 'mh_s6_kosuke', cls: 'やまあるき', name: 'コウスケ', sprite: 'hiker', ...ROUTE,
    party: [mon('kiraseki', 25), mon('moushishi', 26)],
    intro: 'つつみの うえは みはらしが いい！\nしょうぶも みはらし よく いこう！',
    lose: 'みはらしが よすぎて\nまけたのが よく みえる……。',
    after: 'かわぞいに ふるい すいもんが ある。\nむかしの こうずいの あとさ。' },
  { id: 'mh_s6_nono', cls: 'くさばなずき', name: 'ノノ', sprite: 'mh_flowergirl', ...ROUTE,
    party: [mon('hozumi', 25), mon('watagumo', 25), mon('orifune', 26)],
    intro: 'かわべの はなは みずを\nたっぷり すって きれいなの！',
    lose: 'はなびらが\nながれて いっちゃった……。',
    after: 'ゆうがたの かわは\nいろが かわって きれいよ。' },
  { id: 'mh_s6_jin', cls: 'みならい そくずし', name: 'ジン', sprite: 'mh_apprentice_m', ...ROUTE,
    party: [mon('hauchiwa', 26), mon('kagiwake', 27)],
    intro: 'きたの くいきへ いく みならい？\nうでを ためさせて もらう！',
    lose: '…… さすが あかし 3つ。\nおいつけない。',
    after: 'わたしの さきは ヨツツジ。\nおおきな まちだ。 まよわないでね。' },

  // ---- ヒトスジがわ（hitosuji）
  { id: 'mh_hs_sendou', cls: 'せんどう', name: 'ロクスケ', sprite: 'mh_boatman', ...ROUTE, prize: 40,
    party: [mon('namitobi', 26), mon('yadomochi', 26), mon('shiomachi', 27)],
    intro: 'ふねを なくした せんどうでも\nうでは なくしちゃ いないぞ！',
    lose: 'はっはっ、 かわに\nなげだされた きぶんだ。',
    after: 'はやせの すじは にしへ ながす。\nさからわずに のれば いい。' },

  // ---- だんだんざか（sokusen7）
  { id: 'mh_s7_gan', cls: 'やまあるき', name: 'ガン', sprite: 'hiker', ...ROUTE, prize: 40,
    party: [mon('zeppeki', 28), mon('kuwamogu', 28)],
    intro: 'だんだんざかを のぼるなら\nこしを つかえ、 こしを！',
    lose: 'こしが…… こしが……。',
    after: 'だんさは とびおりれば\nかえりみちが はやいぞ。' },
  { id: 'mh_s7_hibari', cls: 'とりつかい', name: 'ヒバリ', sprite: 'ace_f', ...ROUTE, prize: 40,
    party: [mon('tsuruhashigi', 28), mon('taniwatari', 29)],
    intro: 'がけの かぜに のる とりたち！\nみてて、 すごいから！',
    lose: 'かぜが まがっちゃった……。',
    after: 'たにわたりは よるに なると\nがけの あなに かえるのよ。' },
  { id: 'mh_s7_tsuji', cls: 'たびの しょうにん', name: 'ツジ', sprite: 'mh_merchant', ...ROUTE, prize: 70,
    party: [mon('kujiko', 28), mon('kobuko', 29), mon('okibi', 29)],
    intro: 'ヨツツジの いちばへ いく ところ。\nにもつは かるく、 しょうぶは おもく！',
    lose: 'おもい まけだ……\nにもつが ふえた きぶん。',
    after: 'ヨツツジの いちばは まいにち\nならぶ ものが かわるんだ。' },
  { id: 'mh_s7_pair', cls: 'たびの がくだん', name: 'フエと タイコ', sprite: 'lass', sprite2: 'mh_musician', format: 'double', ...ROUTE, prize: 40,
    party: [mon('sorautai', 29), mon('kineusa', 28), mon('hagoromo', 28), mon('itoboshi', 29)],
    intro: 'たびの がくだん、 ただいま\nれんしゅう ちゅう！ いっきょく どう？',
    lose: 'きょくの とちゅうで\nおわっちゃった……！',
    after: 'ヨツツジの ひろばで\nえんそう するの。 きてね！' },
];

// ------------------------------------------------------------ ヨツツジの てあわせじょ
/** ヨツツジの てあわせじょの あいて（証 3 から。WORLD.md §5 の 試練の弟子の 高さ） */
export const YOTSU_DOJO_TRAINERS: TrainerDef[] = ([
  ['mh_ydojo_1', 'からて おう', 'ダン', 'ace_m', ['gakeko', 'kineusa', 'zeppeki']],
  ['mh_ydojo_2', 'いちばの むすめ', 'アキ', 'lass', ['kujiko', 'momoppa', 'daikichi']],
  ['mh_ydojo_3', 'ふなのり', 'カイ', 'sailor', ['tobiko', 'shiomachi', 'namitobi']],
  ['mh_ydojo_4', 'やまあるき', 'イワ', 'hiker', ['jariko', 'moguta', 'kuwamogu']],
  ['mh_ydojo_5', 'むしあつめ', 'カナ', 'bugkid', ['itoboshi', 'hashiriko', 'sakigake']],
  ['mh_ydojo_6', 'がくし', 'ソウ', 'mh_musician', ['agehibari', 'konpei', 'sorautai']],
  ['mh_ydojo_7', 'みならい そくずし', 'エマ', 'mh_apprentice_f', ['mihariko', 'horewan', 'kagehakari']],
  ['mh_ydojo_8', 'よみせの あるじ', 'ゲン', 'mh_merchant', ['tekage', 'kosodoro', 'kaitou']],
] as const).map(([id, cls, name, sprite, [a, b, c]]) => ({
  id, cls, name, sprite, prize: 36, ai: 2 as const, bgm: 'mh_trainer_battle',
  party: [mon(a, 30), mon(b, 31), mon(c, 32)],
  tiers: {
    3: [mon(a, 30), mon(b, 31), mon(c, 32)],
    4: [mon(a, 36), mon(b, 37), mon(c, 38)],
    5: [mon(a, 42), mon(b, 43), mon(c, 44)],
    6: [mon(a, 48), mon(b, 49), mon(c, 50)],
  },
  intro: 'ヨツツジの てあわせ、\nうけて たつ！',
  lose: 'まいった！\nよつかどいち の うでだ。',
  after: 'また らいしゅう。\nあいては かわって いるぞ。',
} satisfies TrainerDef));

/** その 週の 5 にん（週の 番号で ずらす） */
export function yotsuDojoLineup(week: number): string[] {
  const n = YOTSU_DOJO_TRAINERS.length;
  const start = ((week % n) + n) % n;
  return Array.from({ length: 5 }, (_, i) => YOTSU_DOJO_TRAINERS[(start + i * 3) % n].id);
}
