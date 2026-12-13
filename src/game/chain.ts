/**
 * 色ちがいの 連鎖（docs/v2/FEATURES.md §8）。いまは セーブに のせる 形だけ。
 * 同じ 種族と 続けて 出会う・つかまえると count が ふえ、ちがう 種族に 会う・マップを 出ると きれる。
 */
export interface ChainSave {
  species: string;
  count: number;
}
