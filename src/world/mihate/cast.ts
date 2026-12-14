/**
 * ミハテの 主な 人物（docs/v2/STORY.md §3）。名前・フィールドの 絵・戦闘の 絵・顔絵・表情を 1 か所に まとめる。
 * マップの ファイルは 人物の 絵の id を 直接 書かずに CAST[...].char / .trainer を つかう
 * （専用の 絵（mh_*）が ある 人は それ。まだ 無い もの（フセンの 戦闘の 絵）は 体験版の 絵の 代わり）。
 * 会話は talk(s, 'nagame', 'にっこり', '……') で 書く。talk が 顔絵（public/sprites/faces/<face>_<表情>.png）を 出す。
 * 顔絵・歩く 絵・戦闘の 絵は tools/pixelize/build_faces.sh・build_mihate_cast.sh（元画像と 費用は art/README_assets.md）。
 */
import type { ScriptCtx } from '../types';

export interface CastMember {
  /** 会話の 名前の らん */
  name: string;
  /** フィールドの 絵（public/sprites/field/chars/<id>.png） */
  char: string;
  /** 戦闘の 絵（public/sprites/trainers/<id>.png） */
  trainer: string;
  /** 顔絵の id（public/sprites/faces/<face>_<expr>.png） */
  face?: string;
  /**
   * 表情（STORY.md §3。talk の 3 つめに 書く 名前 → 顔絵の ファイル名の うしろ）。
   * さいしょの 表情が ふだんの 顔（表情を 書かない・表にない 名前の ときに 使う）
   */
  expr?: Record<string, string>;
}

export const CAST = {
  player: { name: '{player}', char: 'mh_player', trainer: 'mh_player_back', face: 'mh_player', // 絵は game/playerLook.ts が えらぶ
    expr: { ふつう: 'normal', にっこり: 'smile', びっくり: 'surprised', きりっ: 'determined', しんぱい: 'worried', わらう: 'laugh' } },
  nagame: { name: 'ナガメ', char: 'mh_nagame', trainer: 'mh_nagame', face: 'mh_nagame',
    expr: { にっこり: 'smile', わくわく: 'excited', かんがえる: 'thinking', しんぱい: 'worried', まじめ: 'serious', てれわらい: 'sheepish' } },
  kuga: { name: 'クガ', char: 'mh_kuga', trainer: 'mh_kuga', face: 'mh_kuga',
    expr: { きびしい: 'stern', ほほえむ: 'smile', くるしむ: 'pained', おこる: 'angry', くやむ: 'regret', みとめる: 'proud' } },
  kei: { name: 'ケイ', char: 'mh_kei', trainer: 'mh_kei', face: 'mh_kei',
    expr: { すまし: 'smug', むっ: 'annoyed', きりっ: 'determined', がくぜん: 'shocked', かなしい: 'sad', ほほえむ: 'smile' } },
  hakobe: { name: 'ハコベ', char: 'mh_hakobe', trainer: 'mh_hakobe', face: 'mh_hakobe',
    expr: { にかっ: 'grin', びっくり: 'surprised', ぷくー: 'pout', しんぱい: 'worried', きらきら: 'sparkle', きりっ: 'determined' } },
  ito: { name: 'おばあちゃん', char: 'mh_ito', trainer: 'mh_ito', face: 'mh_ito',
    expr: { ほほえむ: 'smile', わらう: 'laugh', まじめ: 'serious', なつかしむ: 'nostalgic', しんぱい: 'worried', びっくり: 'surprised' } },
  fusen: { name: 'フセン', char: 'mh_fusen', trainer: 'scientist', face: 'mh_fusen', // 戦わない（戦闘の 絵は 仮）
    expr: { ふつう: 'normal', にっこり: 'smile', びっくり: 'surprised', しんぱい: 'worried', まじめ: 'serious', わらう: 'laugh' } },
  // STORY.md §3.9 の 表情（大わらい／にかっ／おこる／しんぱい／みとめる＝腕組み）も 同じ 絵に つなぐ
  abumi: { name: 'アブミ', char: 'mh_abumi', trainer: 'mh_abumi', face: 'mh_abumi',
    expr: { ふつう: 'normal', わらう: 'laugh', まじめ: 'serious', きりっ: 'determined',
      にかっ: 'normal', おおわらい: 'laugh', おこる: 'angry', しんぱい: 'worried', みとめる: 'determined' } },
  tabi: { name: 'タビ', char: 'mh_tabi', trainer: 'mh_tabi', face: 'mh_tabi',
    expr: { にっこり: 'smile', わらう: 'laugh', びっくり: 'surprised', しんぱい: 'worried', きりっ: 'determined', てれわらい: 'sheepish' } },
  koma: { name: 'コマ', char: 'mh_koma', trainer: 'mh_koma', face: 'mh_koma',
    expr: { ふつう: 'normal', にっこり: 'smile', なきそう: 'teary', びっくり: 'surprised', きりっ: 'determined', わらう: 'laugh' } },
  // しるべ守（STORY.md §3.9。表情は §3.9 の 4 つ ＋ 2 つ）
  hishi: { name: 'ヒシ', char: 'mh_hishi', trainer: 'mh_hishi', face: 'mh_hishi',
    expr: { ねむそう: 'sleepy', うすくわらう: 'smirk', あきれ: 'exasperated', しんけん: 'serious', びっくり: 'surprised', しんぱい: 'worried',
      ふつう: 'sleepy', あきれがお: 'exasperated' } },
  hani: { name: 'ハニ', char: 'mh_hani', trainer: 'mh_hani', face: 'mh_hani',
    expr: { にっ: 'grin', むくれる: 'sulk', びっくり: 'surprised', てれる: 'bashful', きあい: 'fierce', わらう: 'laugh' } },
  yasuri: { name: 'ヤスリ', char: 'mh_yasuri', trainer: 'mh_yasuri', face: 'mh_yasuri',
    expr: { まじめ: 'serious', こまる: 'flustered', ほっとする: 'relieved', めがね: 'glint', びっくり: 'surprised', ほほえむ: 'smile' } },
  zarame: { name: 'ザラメ', char: 'mh_zarame', trainer: 'mh_zarame', face: 'mh_zarame',
    expr: { むひょうじょう: 'blank', うれしい: 'happy', ふあん: 'anxious', あまいもの: 'sweets', びっくり: 'surprised', きりっ: 'determined' } },
  yumeji: { name: 'ユメジ', char: 'mh_yumeji', trainer: 'mh_yumeji', face: 'mh_yumeji',
    expr: { ねむそう: 'sleepy', にやり: 'smirk', まじめ: 'serious', おどろく: 'surprised', わらう: 'laugh', かんがえる: 'thinking' } },
  otogi: { name: 'オトギ', char: 'mh_otogi', trainer: 'mh_otogi', face: 'mh_otogi',
    expr: { にんまり: 'grin', ないしょ: 'secret', かなしむ: 'sad', みすえる: 'stare', わらう: 'laugh', びっくり: 'surprised' } },
  touge: { name: 'トウゲ', char: 'mh_touge', trainer: 'mh_touge', face: 'mh_touge',
    expr: { にかっ: 'grin', おおわらい: 'laugh', きあい: 'fired', むすっ: 'grumpy', なみだ: 'teary', びっくり: 'surprised', わらう: 'laugh' } },
  yohaku_m: { name: 'ヨハクだん', char: 'mh_yohaku_m', trainer: 'mh_yohaku_m' },
  yohaku_f: { name: 'ヨハクだん', char: 'mh_yohaku_f', trainer: 'mh_yohaku_f' },
  nijimi: { name: 'ニジミ', char: 'mh_nijimi', trainer: 'mh_nijimi', face: 'mh_nijimi',
    // STORY.md §4.4 の 表情（にやにや／ウインク／ふくれる／びっくり／まじめ）も
    expr: { にやり: 'grin', わらう: 'laugh', つまらない: 'bored', おどろく: 'surprised',
      にやにや: 'grin', ウインク: 'wink', ふくれる: 'bored', びっくり: 'surprised', まじめ: 'serious' } },
  // ヨハク団の 幹部と 団長（STORY.md §4）
  // ボカシ: 面（mask_*）と 素顔（bare_*。顔絵の ファイルは mh_bokashi_bare_<表情>）。素顔の 表情も ここで えらべる
  bokashi: { name: 'ボカシ', char: 'mh_bokashi', trainer: 'mh_bokashi', face: 'mh_bokashi',
    expr: { めん: 'mask', めんたたかう: 'mask_fight', めんつめたい: 'mask_cold', めんびっくり: 'mask_surprised', めんためらう: 'mask_touch',
      めんかなしい: 'mask_sad',
      さみしくほほえむ: 'bare_sadsmile', きめたかお: 'bare_determined', なみだ: 'bare_tears', ほっとする: 'bare_relieved',
      びっくり: 'bare_surprised', まじめ: 'bare_serious' } },
  // 素顔を 見せた あとの ボカシ（＝ スミナワ ツヅリ）。同じ 顔絵の 素顔の ほう。ふだんの 顔は さみしく ほほえむ
  tsuzuri: { name: 'ツヅリ', char: 'mh_bokashi', trainer: 'mh_bokashi', face: 'mh_bokashi',
    expr: { さみしくほほえむ: 'bare_sadsmile', きめたかお: 'bare_determined', なみだ: 'bare_tears', ほっとする: 'bare_relieved',
      びっくり: 'bare_surprised', まじめ: 'bare_serious' } },
  kasure: { name: 'カスレ', char: 'mh_kasure', trainer: 'mh_kasure', face: 'mh_kasure',
    expr: { つめたい: 'cold', いかり: 'angry', あざける: 'sneer', なげき: 'grief', がくぜん: 'shocked', にらむ: 'grim' } },
  usuzumi: { name: 'ウスズミ', char: 'mh_usuzumi', trainer: 'mh_usuzumi', face: 'mh_usuzumi',
    expr: { しずか: 'calm', かなしい: 'sad', きびしい: 'stern', ほほえむ: 'smile', くるしむ: 'pained', きめたかお: 'resolved' } },
  // 四方守（STORY.md §3.10。天測の塔。表情は §3.10 の 4 つ ＋ 2 つ）
  kochi: { name: 'コチ', char: 'mh_kochi', trainer: 'mh_kochi', face: 'mh_kochi',
    expr: { わらう: 'grin', はしゃぐ: 'excited', きあい: 'fired', なみだ: 'teary', びっくり: 'surprised', おおわらい: 'laugh' } },
  hizakari: { name: 'ヒザカリ', char: 'mh_hizakari', trainer: 'mh_hizakari', face: 'mh_hizakari',
    expr: { にこにこ: 'smile', ほこらしげ: 'proud', きあい: 'fired', しんみり: 'wistful', びっくり: 'surprised', わらう: 'laugh' } },
  irihi: { name: 'イリヒ', char: 'mh_irihi', trainer: 'mh_irihi', face: 'mh_irihi',
    expr: { しずか: 'calm', ほほえむ: 'smile', かなしむ: 'sad', するどい: 'sharp', びっくり: 'surprised', まじめ: 'serious' } },
  hokushin: { name: 'ホクシン', char: 'mh_hokushin', trainer: 'mh_hokushin', face: 'mh_hokushin',
    expr: { クール: 'cool', にやり: 'smirk', まじめ: 'serious', みとめる: 'acknowledge', びっくり: 'surprised', わらう: 'laugh' } },
} satisfies Record<string, CastMember>;

export type CastId = keyof typeof CAST;

/**
 * 人物の 顔絵の id（public/sprites/faces/<id>.png）。顔絵の ない 人は undefined。
 * 表情は expr の 名前で えらぶ。null・表に ない 名前は ふだんの 顔（expr の さいしょ）
 */
export function castFace(who: CastId, expr: string | null): string | undefined {
  const c: CastMember = CAST[who];
  if (!c.face || !c.expr) return undefined;
  const suffix = (expr !== null && c.expr[expr]) || Object.values(c.expr)[0];
  return suffix ? `${c.face}_${suffix}` : undefined;
}

/** 顔絵の ファイルの id（ぜんぶ。地方の 素材の 一覧 world/regions.ts が 使う） */
export function castFaceIds(): string[] {
  const out = new Set<string>();
  for (const c of Object.values(CAST) as CastMember[]) {
    if (c.face && c.expr) for (const e of Object.values(c.expr)) out.add(`${c.face}_${e}`);
  }
  return [...out];
}

/**
 * 人物の 会話。expr は STORY.md §3 の 表情の 名前（CAST の expr。無い 名前でも 会話は 出る）。
 * 顔絵（castFace）を 窓の 左に 出す。顔絵の 絵が 無ければ 顔絵なしで 出る
 */
export async function talk(s: ScriptCtx, who: CastId, expr: string | null, text: string): Promise<void> {
  const c: CastMember = CAST[who];
  const face = castFace(who, expr);
  await s.say(text, who === 'player' ? undefined : c.name, face ? { face } : undefined);
}
