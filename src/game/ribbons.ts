/**
 * 種族別シンボル／リボン記録（全 399 種のやり込み基盤）。
 * バトル施設のラウンド制覇・あるじ撃破・PWT 優勝時に、出場した各モンスターの種族へリボンを刻印する。
 * セーブデータ上は save.facility.ribbons（種族 id -> RibbonId[]）に保存（省略可能で後方互換）。
 */
import type { SaveData } from '../save/save';
import type { FacilityFormat, FacilityRuleset } from './facility';
import { getFacility } from './facility';

export type RibbonId =
  | 'open_single'
  | 'open_double'
  | 'mihate_single'
  | 'mihate_double'
  | 'standard'
  | 'factory'
  | 'ubers'
  | 'pwt_soratsugi'
  | 'pwt_mihate'
  | 'pwt_champions'
  | 'ranked_master';

export interface RibbonDef {
  id: RibbonId;
  name: string;
  short: string;
  color: string;
  desc: string;
}

export const RIBBON_LIST: readonly RibbonDef[] = [
  { id: 'open_single', name: 'かざしるべ・シングル証', short: '風単', color: '#3b82f6', desc: 'かざしるべの やかた（シングル）で ラウンド制覇した 種族。' },
  { id: 'open_double', name: 'かざしるべ・ダブル証', short: '風複', color: '#0ea5e9', desc: 'かざしるべの やかた（ダブル）で ラウンド制覇した 種族。' },
  { id: 'mihate_single', name: 'ミハテ・シングル証', short: '見単', color: '#10b981', desc: 'ミハテの ルール（シングル）で ラウンド制覇した 種族。' },
  { id: 'mihate_double', name: 'ミハテ・ダブル証', short: '見複', color: '#14b8a6', desc: 'ミハテの ルール（ダブル）で ラウンド制覇した 種族。' },
  { id: 'standard', name: 'いっぱんせん 制覇証', short: '一般', color: '#8b5cf6', desc: 'いっぱんせん（種族値 574 以下）で ラウンド制覇した 種族。' },
  { id: 'factory', name: 'レンタルバトル 制覇証', short: '借戦', color: '#f59e0b', desc: 'レンタルバトルで ラウンド制覇した 種族。' },
  { id: 'ubers', name: 'てんかいせん 制覇証', short: '天界', color: '#ec4899', desc: 'てんかいせん（無制限）で ラウンド制覇した 種族。' },
  { id: 'pwt_soratsugi', name: 'ソラツギ杯 優勝証', short: '空杯', color: '#6366f1', desc: 'オールスターとうぎじょう「ソラツギ杯」で 優勝した 種族。' },
  { id: 'pwt_mihate', name: 'ミハテ杯 優勝証', short: '見杯', color: '#059669', desc: 'オールスターとうぎじょう「ミハテ杯」で 優勝した 種族。' },
  { id: 'pwt_champions', name: 'チャンピオンズ杯 優勝証', short: '王杯', color: '#eab308', desc: 'オールスターとうぎじょう「チャンピオンズ杯」で 優勝した 種族。' },
  { id: 'ranked_master', name: 'マスターランク しょうめい証', short: '極位', color: '#a860e8', desc: 'ランクバトルの マスターランク（レート 1800 いじょう）で しょうりした 種族。' },
];

export const RIBBONS: Record<RibbonId, RibbonDef> = Object.fromEntries(RIBBON_LIST.map((r) => [r.id, r])) as Record<RibbonId, RibbonDef>;

/** バトル施設のルールと形式に対応するリボン ID */
export function ribbonForFacility(ruleset: FacilityRuleset = 'open', format: FacilityFormat = 'single'): RibbonId {
  if (ruleset === 'open') return format === 'double' ? 'open_double' : 'open_single';
  if (ruleset === 'mihate') return format === 'double' ? 'mihate_double' : 'mihate_single';
  return ruleset;
}

/** 指定種族リストへリボンを刻印し、今回新しく刻印された種族 ID を返す */
export function awardRibbons(save: SaveData, speciesIds: readonly string[], ribbon: RibbonId): string[] {
  const f = getFacility(save);
  const map = (f.ribbons ??= {});
  const added: string[] = [];
  const uniq = new Set(speciesIds);
  for (const sp of uniq) {
    if (!sp) continue;
    const list = (map[sp] ??= []);
    if (!list.includes(ribbon)) {
      list.push(ribbon);
      added.push(sp);
    }
  }
  return added;
}

/** ある種族が獲得しているリボン一覧（表示順で返す） */
export function ribbonsOf(save: SaveData, speciesId: string): RibbonId[] {
  const raw = save.facility?.ribbons?.[speciesId];
  if (!raw?.length) return [];
  const set = new Set(raw);
  return RIBBON_LIST.map((r) => r.id).filter((id) => set.has(id));
}

export interface RibbonSummary {
  speciesCount: number;
  totalRibbons: number;
  byRibbon: Record<RibbonId, number>;
}

/** セーブ全体のリボン獲得サマリー（図鑑・施設記録板向け） */
export function ribbonSummary(save: SaveData): RibbonSummary {
  const byRibbon = Object.fromEntries(RIBBON_LIST.map((r) => [r.id, 0])) as Record<RibbonId, number>;
  const map = save.facility?.ribbons;
  if (!map) return { speciesCount: 0, totalRibbons: 0, byRibbon };
  let speciesCount = 0;
  let totalRibbons = 0;
  for (const list of Object.values(map)) {
    const uniq = new Set(list.filter((id): id is RibbonId => id in RIBBONS));
    if (!uniq.size) continue;
    speciesCount++;
    totalRibbons += uniq.size;
    for (const id of uniq) byRibbon[id]++;
  }
  return { speciesCount, totalRibbons, byRibbon };
}
