/**
 * 時計（docs/v2/FEATURES.md §2）。いまは セーブに のせる 形だけ（うごきは あとで 足す）。
 * ゲームの 時計は 実時間 1.5 秒で 1 分（1 日 ＝ 36 分）。フィールドで イベントが うごいていない ときだけ すすむ。
 */

/** 時間帯（あさ 5:00〜9:59・ひる 10:00〜16:59・ゆうがた 17:00〜18:59・よる 19:00〜4:59） */
export type TimeOfDay = 'morning' | 'day' | 'evening' | 'night';

/** せってい「とけい」: ゲームの とけい（標準）／ほんものの とけい（端末の 時刻） */
export type ClockMode = 'game' | 'real';

/** セーブの clock（ゲームの とけいの とき）。day は 0 から、minute は その日の 0〜1439 */
export interface ClockSave {
  day: number;
  minute: number;
}
