/**
 * 依頼（クエスト。docs/v2/FEATURES.md §6）。いまは セーブに のせる 形だけ（依頼の 表と すすみ方は あとで 足す）。
 * セーブの quests は 依頼の id → その 依頼の ようす。
 */

/** 受けている（active）・おわった（done: まだ ごほうびを もらっていない）・ごほうびを もらった（claimed） */
export type QuestState = 'active' | 'done' | 'claimed';

export interface QuestSave {
  state: QuestState;
  /** いまの 段（steps の 番号） */
  step: number;
  /** 日替わり・週替わりの 依頼を 受けた 日（くりかえしの 判定に つかう） */
  day?: number;
}
