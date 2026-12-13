/**
 * 図鑑の 調査（docs/v2/FEATURES.md §9）。いまは セーブに のせる 形だけ。
 * セーブの research は 種族の id → 数えた 回数（どれも 省略は 0）。調査レベル 0〜5 は ここから 計算する。
 */
export interface ResearchSave {
  seen?: number;
  caught?: number;
  defeated?: number;
  evolved?: number;
  /** よるに 見た */
  seenNight?: number;
  /** 天気の 日（あめ・ゆき など）に 見た */
  seenWeather?: number;
  /** タマゴから かえした */
  hatched?: number;
}
