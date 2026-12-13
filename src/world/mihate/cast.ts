/**
 * ミハテの 主な 人物（docs/v2/STORY.md §3）。名前・フィールドの 絵・戦闘の 絵・顔絵・表情を 1 か所に まとめる。
 * マップの ファイルは 人物の 絵の id を 直接 書かずに CAST[...].char / .trainer を つかう
 * （いまは 体験版の 絵の 代わり。専用の 絵が できたら ここだけ かえる）。
 * 会話は talk(s, 'nagame', 'にっこり', '……') で 書く。顔絵が つかえるように なったら talk が 顔絵を 出す（ここだけ かえる）。
 */
import type { ScriptCtx } from '../types';

export interface CastMember {
  /** 会話の 名前の らん */
  name: string;
  /** フィールドの 絵（public/sprites/field/chars/<id>.png） */
  char: string;
  /** 戦闘の 絵（public/sprites/trainers/<id>.png） */
  trainer: string;
  /** 顔絵の id（public/sprites/faces/<face>_<expr>.png。まだ 無い） */
  face?: string;
  /** 表情（STORY.md §3。talk の 3 つめに 書く 名前 → 顔絵の ファイル名の うしろ） */
  expr?: Record<string, string>;
}

export const CAST = {
  player: { name: '{player}', char: 'player', trainer: 'player_back', face: 'mh_player',
    expr: { ふつう: 'normal', にっこり: 'smile', びっくり: 'surprised', きりっ: 'determined', しんぱい: 'worried', わらう: 'laugh' } },
  nagame: { name: 'ナガメ', char: 'scientist', trainer: 'scientist', face: 'mh_nagame',
    expr: { にっこり: 'smile', わくわく: 'excited', かんがえる: 'thinking', しんぱい: 'worried', まじめ: 'serious', てれわらい: 'sheepish' } },
  kuga: { name: 'クガ', char: 'oldman', trainer: 'oldman', face: 'mh_kuga',
    expr: { きびしい: 'stern', ほほえむ: 'smile', くるしむ: 'pained', おこる: 'angry', くやむ: 'regret', みとめる: 'proud' } },
  kei: { name: 'ケイ', char: 'kai', trainer: 'kai', face: 'mh_kei',
    expr: { すまし: 'smug', むっ: 'annoyed', きりっ: 'determined', がくぜん: 'shocked', かなしい: 'sad', ほほえむ: 'smile' } },
  hakobe: { name: 'ハコベ', char: 'girl', trainer: 'girl', face: 'mh_hakobe',
    expr: { にかっ: 'grin', びっくり: 'surprised', ぷくー: 'pout', しんぱい: 'worried', きらきら: 'sparkle', きりっ: 'determined' } },
  ito: { name: 'おばあちゃん', char: 'oldwoman', trainer: 'oldwoman', face: 'mh_ito',
    expr: { ほほえむ: 'smile', わらう: 'laugh', まじめ: 'serious', なつかしむ: 'nostalgic', しんぱい: 'worried' } },
  fusen: { name: 'フセン', char: 'clerk', trainer: 'clerk', face: 'mh_fusen' },
  abumi: { name: 'アブミ', char: 'hiker', trainer: 'hiker', face: 'mh_abumi',
    expr: { ふつう: 'normal', わらう: 'laugh', まじめ: 'serious', きりっ: 'determined' } },
  tabi: { name: 'タビ', char: 'boy', trainer: 'boy' },
  koma: { name: 'コマ', char: 'bugkid', trainer: 'bugkid' },
  yohaku_m: { name: 'ヨハクだん', char: 'grunt_m', trainer: 'grunt_m' },
  yohaku_f: { name: 'ヨハクだん', char: 'grunt_f', trainer: 'grunt_f' },
  nijimi: { name: 'ニジミ', char: 'mystic', trainer: 'mystic', face: 'mh_nijimi',
    expr: { にやり: 'grin', わらう: 'laugh', つまらない: 'bored', おどろく: 'surprised' } },
} satisfies Record<string, CastMember>;

export type CastId = keyof typeof CAST;

/**
 * 人物の 会話。expr は STORY.md §3 の 表情の 名前（無い 名前でも 会話は 出る）。
 * 顔絵が つかえるように なったら ここで 顔絵を わたす。
 */
export async function talk(s: ScriptCtx, who: CastId, expr: string | null, text: string): Promise<void> {
  void expr;
  const c: CastMember = CAST[who];
  await s.say(text, who === 'player' ? undefined : c.name);
}
