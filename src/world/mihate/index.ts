/**
 * ミハテ地方（本編）の 登録。区域ごとの ファイル（prologue.ts・motoi.ts・hatenashi.ts など）が MihateArea を 出し、ここで まとめる。
 *  - マップ・トレーナーの id は 体験版と かぶらない こと（maps/index.ts・trainers/index.ts が 全地方 まとめて id で 引く）
 *  - 区域の ファイルは maps/index.ts・trainers/index.ts・world/index.ts を import しない（循環を さける）
 *  - goals は 区域の 順に つなぐ（さきの 区域の 目あてが 先）
 * 区域を 足したら 下の MIHATE_AREAS に 1 行 足す。
 */
import type { GoalDef, QuestDef } from '../../game/quests';
import type { MapDef, TrainerDef } from '../types';
import { AMANOFUCHI_AREA } from './amanofuchi';
import { ASHINAMI_AREA } from './ashinami';
import { BENIGARA_AREA } from './benigara';
import { CLIMAX_AREA } from './climax';
import { MIDPOINT_AREA, YOTSUTSUJI_AREA } from './chuuban';
import { HATENASHI_AREA } from './hatenashi';
import { IRAI_AREA } from './irai';
import { ISAGO_AREA } from './isago';
import { MOTOI_AREA } from './motoi';
import { NEYUKI_AREA } from './neyuki';
import { NOROSHI_AREA } from './noroshi';
import { POSTGAME_AREA } from './postgame';
import { POSTGAME2_AREA } from './postgame2';
import { applyMapPatches, type MapPatch } from './postgame2/patch';
import { PROLOGUE_AREA } from './prologue';
import { SOKOZORA_AREA } from './sokozora';
import { MISHIRAZU_AREA } from './mishirazu';
import { TENSOKU_AREA } from './tensoku';
import { TOOMI_AREA } from './toomi';
import { UTSUROI_AREA } from './utsuroi';
import { applyWildLift } from './wildLift';

export interface MihateArea {
  id: string;
  maps: MapDef[];
  trainers?: TrainerDef[];
  quests?: QuestDef[];
  goals?: GoalDef[];
  /** 名所の id（踏破率） */
  landmarks?: string[];
  /** 表に ない、id から 作る マップ（うつろいの いせきの 階。maps/index.ts の getMapDef が よぶ） */
  dynamic?: DynamicMaps;
  /** ほかの 区域の マップに 足す 人・台本（クリア後 B。postgame2/patch.ts。MIHATE_MAPS を まとめた あと あてる） */
  patches?: MapPatch[];
}

/**
 * id から その場で 作る マップ（入るたびに 形が かわる 遺跡の 階など）。resolve は じぶんの id でなければ null。
 * おなじ id なら いつも おなじ マップ（セーブの player.map から 作りなおせる こと）。trainers は TRAINERS に 足す
 */
export interface DynamicMaps {
  resolve(id: string): { map: MapDef; trainers: TrainerDef[] } | null;
}

/** 物語の 順 */
export const MIHATE_AREAS: MihateArea[] = [
  PROLOGUE_AREA,
  MOTOI_AREA,
  HATENASHI_AREA,
  ASHINAMI_AREA,
  BENIGARA_AREA,
  MIDPOINT_AREA,
  YOTSUTSUJI_AREA,
  ISAGO_AREA,
  NEYUKI_AREA,
  SOKOZORA_AREA,
  NOROSHI_AREA,
  MISHIRAZU_AREA,
  AMANOFUCHI_AREA,
  CLIMAX_AREA,
  TOOMI_AREA,
  TENSOKU_AREA,
  POSTGAME_AREA,
  // クリア後: うつろいの いせき（階は id から 作る。入口の うつろいじまは ミシラズの 区域）
  UTSUROI_AREA,
  // クリア後 B: しるべ守・四方守の 再戦、ケイの 毎週、ウスズミ・ニジミ、ホシヨミ、手合わせ所の でし頭（マップは パッチで 足す）
  POSTGAME2_AREA,
  // 依頼の のこり（STORY §7。ほかの 区域の 人を パッチで つつむので さいご）
  IRAI_AREA,
];

export const MIHATE_MAPS: MapDef[] = MIHATE_AREAS.flatMap((a) => a.maps);
// 順番 自由の 幕の 区域は 証の 数で 野生の レベルが あがる（wildLift.ts）
applyWildLift(MIHATE_AREAS);
applyMapPatches(MIHATE_MAPS, MIHATE_AREAS.flatMap((a) => a.patches ?? []));
export const MIHATE_TRAINERS: TrainerDef[] = MIHATE_AREAS.flatMap((a) => a.trainers ?? []);
export const MIHATE_QUESTS: QuestDef[] = MIHATE_AREAS.flatMap((a) => a.quests ?? []);
export const MIHATE_GOALS: GoalDef[] = MIHATE_AREAS.flatMap((a) => a.goals ?? []);
export const MIHATE_LANDMARKS: string[] = MIHATE_AREAS.flatMap((a) => a.landmarks ?? []);
export const MIHATE_DYNAMIC: DynamicMaps[] = MIHATE_AREAS.flatMap((a) => (a.dynamic ? [a.dynamic] : []));
