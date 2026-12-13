/**
 * 地方ごとの 登録（docs/v2/FEATURES.md §1）。マップ・トレーナー・はじめの 場所・図鑑の 並び・とべる 町。
 *  - soratsugi: 体験版。いまの 場所（world/maps・world/trainers）の ものを そのまま 登録する（ファイルは うごかさない）
 *  - mihate: 本編。src/world/mihate/（区域ごとの ファイルを mihate/index.ts で まとめる）
 * 種族・技・特性・道具は 全地方で 共通（src/data/）。名前と はじめの 場所は world/campaign.ts（セーブからも よむ かるい ほう）。
 */
import { MIHATE_DEX } from '../data/dexMihate';
import { SPECIES, SPECIES_LIST } from '../data/species';
import type { GoalDef, QuestDef } from '../game/quests';
import { CAMPAIGN_INFO, type Campaign, type CampaignInfo } from './campaign';
import { GOALS } from './goals';
import { ALL_MAPS } from './maps';
import { QUESTS } from './quests';
import { TRAINERS } from './trainers';
import { MIHATE_GOALS, MIHATE_LANDMARKS, MIHATE_MAPS, MIHATE_QUESTS, MIHATE_TRAINERS } from './mihate';
import type { MapDef, TrainerDef } from './types';

export { CAMPAIGN_IDS, CAMPAIGN_INFO, campaignReady, isCampaign, MIHATE_COMPLETE, MIHATE_READY, type Campaign } from './campaign';

export interface CampaignDef extends CampaignInfo {
  maps: MapDef[];
  trainers: Record<string, TrainerDef>;
  /** 地方の 図鑑の 並び（種族の id） */
  dexOrder: string[];
  /** かぜのはね（そらをとぶ）で とべる 町の マップ id */
  flyTowns: string[];
  /** 依頼の 表（game/quests.ts。§6） */
  quests: QuestDef[];
  /** つぎの 目あての 表（表の 順。§10） */
  goals: GoalDef[];
  /** 名所の id（踏破率に 数える。§10） */
  landmarks: string[];
  /** メニューの「ちず」を 出すのに いる だいじなもの（省略は いつも 出す） */
  mapItem?: string;
}

export const CAMPAIGNS: Record<Campaign, CampaignDef> = {
  soratsugi: {
    ...CAMPAIGN_INFO.soratsugi,
    maps: ALL_MAPS,
    trainers: TRAINERS,
    dexOrder: [...SPECIES_LIST].sort((a, b) => a.num - b.num).map((s) => s.id),
    flyTowns: ALL_MAPS.filter((m) => m.fly).map((m) => m.id),
    quests: QUESTS,
    goals: GOALS,
    landmarks: [],
    mapItem: 'town_map',
  },
  // 遊べるように なるまで タイトルで「じゅんびちゅう」（campaign.ts の MIHATE_READY）
  mihate: {
    ...CAMPAIGN_INFO.mihate,
    maps: MIHATE_MAPS,
    trainers: Object.fromEntries(MIHATE_TRAINERS.map((t) => [t.id, t])),
    // ミハテ図鑑の ならびの うち、データの ある 種族だけ（ふえれば 自然に のびる）
    dexOrder: MIHATE_DEX.filter((id) => SPECIES[id]),
    flyTowns: MIHATE_MAPS.filter((m) => m.fly).map((m) => m.id),
    quests: MIHATE_QUESTS,
    goals: MIHATE_GOALS,
    landmarks: MIHATE_LANDMARKS,
    // ちずは そくずちょう（ニイハリの しゅうかいじょで もらう）
    mapItem: 'sokuzucho',
  },
};
