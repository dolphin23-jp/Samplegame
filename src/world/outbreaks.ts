/**
 * 大量発生（docs/v2/FEATURES.md §8）。ミハテの 旅だけ。
 * 毎日（ゲームの 時計の day か ほんものの 日付）、出現表を もつ マップ 1〜2 か所で 1 種族が 出現の 5 わりに なる。
 * えらぶのは いまの 証の 数で 行ける 区域の マップだけ（OUTBREAK_MIN_BADGES）。同じ 日・同じ 証の 数なら いつも 同じ。
 * 知らせるのは モトイと ヨツツジの けいじばん（world/mihate/news.ts）と いらいの きろく（ui/quests.ts）。
 * 出現の 抽選に まぜるのは overworld/fieldEncounter.ts。
 */
import { SPECIES } from '../data/species';
import { TOKOHARU_RIFT_BASE_SPECIES } from '../data/tokoharuObtain';
import { currentClock } from '../game/clock';
import { dailyRandom } from '../game/weather';
import type { SaveData } from '../save/save';
import { allEncounters } from './encounters';
import { getMapDef, hasMap } from './maps';
import { MIHATE_AREAS, type MihateArea } from './mihate';
import type { EncSlot, MapDef } from './types';

export type OutbreakPlace = 'grass' | 'cave' | 'water';

export interface Outbreak {
  map: string;
  species: string;
  place: OutbreakPlace;
  min: number;
  max: number;
}

/** 出現の うち 大量発生の 種族に なる わりあい */
export const OUTBREAK_SHARE = 0.5;
/** トコハルの 裂け目（クリア後・日替わり）の 出現わりあい */
export const TOKOHARU_RIFT_SHARE = 0.3;
/** 2 か所に なる 日の わりあい */
const TWO_SITES = 0.4;

/**
 * 区域ごとに いる 証の 数（第1幕の 区域は にゅういんの あと すぐ、中盤と 第2幕は 証 3 こ から）。
 * 表に ない 区域は えらばない（あたらしい 区域を 足したら ここにも 1 行）
 */
export const OUTBREAK_MIN_BADGES: Record<string, number> = {
  prologue: 0,
  hatenashi: 0,
  ashinami: 0,
  benigara: 0,
  midpoint: 3,
  yotsutsuji: 3,
  neyuki: 3,
  sokozora: 3,
  isago: 3,
  amanofuchi: 6,
};

interface Candidate { map: string; place: OutbreakPlace; slots: EncSlot[] }

/** マップの 場所ごとの 出現表（範囲の ものも あわせる） */
function slotsByPlace(def: MapDef): Record<OutbreakPlace, EncSlot[]> {
  const out: Record<OutbreakPlace, EncSlot[]> = { grass: [], cave: [], water: [] };
  for (const e of allEncounters(def)) {
    out.grass.push(...(e.grass ?? []));
    out.cave.push(...(e.cave ?? []));
    out.water.push(...(e.water ?? []));
  }
  return out;
}

/** 証の 数で 行ける マップと、大量発生に つかう 出現表（くさむら → どうくつ → みず の 順で ある もの。時間・天気の ない 行だけ） */
export function outbreakCandidates(badges: number, areas: readonly MihateArea[] = MIHATE_AREAS): Candidate[] {
  const out: Candidate[] = [];
  for (const a of areas) {
    const need = OUTBREAK_MIN_BADGES[a.id];
    if (need === undefined || badges < need) continue;
    for (const def of a.maps) {
      const by = slotsByPlace(def);
      for (const place of ['grass', 'cave', 'water'] as const) {
        const slots = by[place].filter((s) => !s.time && !s.weather && SPECIES[s.species]);
        if (!slots.length) continue;
        out.push({ map: def.id, place, slots });
        break;
      }
    }
  }
  return out;
}

/** その 日の 大量発生（1〜2 か所。候補が なければ 空） */
export function dailyOutbreaks(day: number, badges: number, areas: readonly MihateArea[] = MIHATE_AREAS): Outbreak[] {
  const cands = outbreakCandidates(badges, areas);
  if (!cands.length) return [];
  const n = Math.min(cands.length, dailyRandom(day, 'outbreak:n') < TWO_SITES ? 2 : 1);
  const rest = [...cands];
  const out: Outbreak[] = [];
  for (let i = 0; i < n; i++) {
    const c = rest.splice(Math.floor(dailyRandom(day, `outbreak:map${i}`) * rest.length), 1)[0];
    const species = [...new Set(c.slots.map((s) => s.species))];
    const sp = species[Math.floor(dailyRandom(day, `outbreak:sp${i}:${c.map}`) * species.length)];
    const rows = c.slots.filter((s) => s.species === sp);
    out.push({ map: c.map, species: sp, place: c.place, min: Math.min(...rows.map((r) => r.min)), max: Math.max(...rows.map((r) => r.max)) });
  }
  return out;
}

const memo = new Map<string, Outbreak[]>();

/** きょうの 大量発生（ミハテの 旅だけ。体験版は 空） */
export function todaysOutbreaks(save: SaveData, now: Date = new Date()): Outbreak[] {
  if (save.campaign !== 'mihate') return [];
  const day = currentClock(save, now).day;
  const key = `${day}:${save.badges.length}`;
  let hit = memo.get(key);
  if (!hit) {
    if (memo.size > 32) memo.clear();
    hit = dailyOutbreaks(day, save.badges.length);
    memo.set(key, hit);
  }
  return hit;
}

/** その マップの きょうの 大量発生（なければ null） */
export function outbreakOn(save: SaveData, mapId: string, now?: Date): Outbreak | null {
  return todaysOutbreaks(save, now).find((o) => o.map === mapId) ?? null;
}

/**
 * 出会う 種族を 大量発生で おきかえるか（table: いまの 場所の 出現表。その 種族が 表に いる ときだけ）。
 * おきかえるなら 種族と レベル、そうでなければ null
 */
export function rollOutbreak(o: Outbreak | null, place: OutbreakPlace, table: readonly EncSlot[], rng: () => number = Math.random):
  { species: string; level: number } | null {
  if (!o || o.place !== place || !table.some((s) => s.species === o.species)) return null;
  if (rng() >= OUTBREAK_SHARE) return null;
  return { species: o.species, level: o.min + Math.floor(rng() * (o.max - o.min + 1)) };
}

/** けいじばん・いらいの きろくに 出す 文（「ハテナシの はらで ハネコマが たくさん でている らしい」） */
export function outbreakLines(save: SaveData, now?: Date): string[] {
  return outbreakNames(save, now).map((o) => `${o.place}で ${o.name}が\nたくさん でている らしい`);
}

/** きょうの 大量発生の 場所の 名前と 種族の 名前 */
export function outbreakNames(save: SaveData, now?: Date): { place: string; name: string }[] {
  return todaysOutbreaks(save, now).map((o) => ({
    place: hasMap(o.map) ? getMapDef(o.map).name : o.map,
    name: SPECIES[o.species]?.name ?? o.species,
  }));
}

/**
 * その 日の「トコハルの 裂け目」（第 3 地方の 珍しい たね・単発種族が ミハテの どこか 1 か所に 迷いこむ）。
 * 証 8 こ（または クリア後）から 発生。既存の ミハテ大量発生（dailyOutbreaks）には 影響しない。
 */
export function dailyTokoharuOutbreak(day: number, areas: readonly MihateArea[] = MIHATE_AREAS): Outbreak | null {
  const cands = outbreakCandidates(8, areas);
  if (!cands.length || !TOKOHARU_RIFT_BASE_SPECIES.length) return null;
  const c = cands[Math.floor(dailyRandom(day, 'tokoharu:map') * cands.length)];
  const sp = TOKOHARU_RIFT_BASE_SPECIES[Math.floor(dailyRandom(day, 'tokoharu:sp') * TOKOHARU_RIFT_BASE_SPECIES.length)];
  const min = Math.max(18, Math.min(...c.slots.map((r) => r.min)));
  const max = Math.max(min + 4, Math.max(...c.slots.map((r) => r.max)));
  return { map: c.map, species: sp, place: c.place, min, max };
}

/** きょうの トコハルの 裂け目（ミハテ編で 証 8 こ 以上 または クリア後） */
export function todaysTokoharuOutbreak(save: SaveData, now: Date = new Date()): Outbreak | null {
  if (save.campaign !== 'mihate') return null;
  if (save.badges.length < 8 && !save.flags.mh_game_clear) return null;
  return dailyTokoharuOutbreak(currentClock(save, now).day);
}

/** その マップの トコハルの 裂け目（なければ null） */
export function tokoharuOutbreakOn(save: SaveData, mapId: string, now?: Date): Outbreak | null {
  const o = todaysTokoharuOutbreak(save, now);
  return o && o.map === mapId ? o : null;
}

/** トコハルの 裂け目 抽選（table に いなくても 迷いこみ枠として 出現する） */
export function rollTokoharuOutbreak(o: Outbreak | null, place: OutbreakPlace, rng: () => number = Math.random):
  { species: string; level: number } | null {
  if (!o || o.place !== place) return null;
  if (rng() >= TOKOHARU_RIFT_SHARE) return null;
  return { species: o.species, level: o.min + Math.floor(rng() * (o.max - o.min + 1)) };
}

/** トコハルの 裂け目 告知文 */
export function tokoharuOutbreakLine(save: SaveData, now?: Date): string | null {
  const o = todaysTokoharuOutbreak(save, now);
  if (!o) return null;
  const place = hasMap(o.map) ? getMapDef(o.map).name : o.map;
  const name = SPECIES[o.species]?.name ?? o.species;
  return `${place}に とおくの ちほうの\n${name}が まよいこんで いる らしい`;
}
