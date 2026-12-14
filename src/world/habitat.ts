/**
 * 生息地（docs/v2/FEATURES.md §9）。出現表から、その 種族が 出る マップ・場所・時間帯・天気を あつめる。
 * 図鑑の 調査の ページ（ui/dex.ts）と 地図の 点（ui/regionMap.ts）が つかう。
 */
import type { TimeOfDay } from '../game/clock';
import type { WeatherKind } from '../game/weather';
import { allEncounters } from './encounters';
import type { EncSlot, MapDef } from './types';

export interface HabitatEntry {
  map: string;
  place: 'grass' | 'cave' | 'water';
  /** 出る 時間帯（null は いつでも） */
  times: TimeOfDay[] | null;
  /** 出る 天気（null は どの 天気でも） */
  weathers: WeatherKind[] | null;
  min: number;
  max: number;
}

function merge<T>(a: T[] | null, b: readonly T[] | undefined): T[] | null {
  if (a === null || !b) return null;
  return [...new Set([...a, ...b])];
}

/** その 種族が 出る マップ（マップと 場所ごとに 1 つ） */
export function habitatOf(species: string, maps: readonly MapDef[]): HabitatEntry[] {
  const out: HabitatEntry[] = [];
  for (const def of maps) {
    const by = new Map<string, HabitatEntry>();
    for (const e of allEncounters(def)) {
      for (const place of ['grass', 'cave', 'water'] as const) {
        for (const s of (e[place] ?? []) as EncSlot[]) {
          if (s.species !== species) continue;
          const h = by.get(place);
          if (!h) {
            by.set(place, { map: def.id, place, times: s.time ? [...s.time] : null, weathers: s.weather ? [...s.weather] : null, min: s.min, max: s.max });
          } else {
            h.times = merge(h.times, s.time);
            h.weathers = merge(h.weathers, s.weather);
            h.min = Math.min(h.min, s.min);
            h.max = Math.max(h.max, s.max);
          }
        }
      }
    }
    out.push(...by.values());
  }
  return out;
}

/** まとめ: 出る 時間帯（いつでも なら null）と 好きな 天気（その 天気の ときだけ 出る ところが あれば） */
export function habitatSummary(entries: readonly HabitatEntry[]): { times: TimeOfDay[] | null; weathers: WeatherKind[] } {
  let times: TimeOfDay[] | null = [];
  const weathers = new Set<WeatherKind>();
  for (const e of entries) {
    times = merge(times, e.times ?? undefined);
    for (const w of e.weathers ?? []) weathers.add(w);
  }
  return { times: entries.length ? times : [], weathers: [...weathers] };
}
