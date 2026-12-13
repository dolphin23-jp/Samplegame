/**
 * 出現の 範囲（MapDef.zones。docs/v2/FEATURES.md §12）の 点検。
 * - 範囲の 外は マップの 出現表と 確率、中は 範囲の もの（確率が 無ければ マップの rate、それも 無ければ 場所ごとの きまり）
 * - 重なったら 後に 書いた 範囲
 * - 地方の 素材の 一覧（regions.ts）にも 範囲の 種族と 水の 戦闘背景が 入る
 */
import { describe, expect, it } from 'vitest';
import { allEncounters, encountersAt } from '../src/world/encounters';
import { regionRefs } from '../src/world/regions';
import type { Encounters, MapDef } from '../src/world/types';

const slot = (species: string) => [{ species, min: 3, max: 5, weight: 1 }];
const base: Encounters = { grass: slot('chunpi') };
const meadow: Encounters = { grass: slot('tsumujidori') };
const lake: Encounters = { water: slot('pachahashi') };

function map(extra: Partial<MapDef> = {}): MapDef {
  return {
    id: '__zones', name: 'テスト', theme: 'field', bgm: 'route1', rows: Array(40).fill('"'.repeat(60)),
    encounters: base,
    zones: [
      { x: 10, y: 10, w: 20, h: 10, encounters: meadow, rate: 1 / 5 },
      { x: 25, y: 15, w: 10, h: 10, encounters: lake },
    ],
    ...extra,
  };
}

describe('出現の 範囲', () => {
  it('範囲の 外は マップの 表と 確率', () => {
    expect(encountersAt(map(), 0, 0)).toEqual({ encounters: base, rate: undefined });
    expect(encountersAt(map({ rate: 1 / 20 }), 9, 10)).toEqual({ encounters: base, rate: 1 / 20 });
    // 右・下の はしは 範囲に 入らない（x + w・y + h）
    expect(encountersAt(map(), 30, 12).encounters).toBe(base);
    expect(encountersAt(map(), 12, 20).encounters).toBe(base);
  });

  it('範囲の 中は 範囲の 表と 確率', () => {
    expect(encountersAt(map(), 10, 10)).toEqual({ encounters: meadow, rate: 1 / 5 });
    expect(encountersAt(map(), 24, 19)).toEqual({ encounters: meadow, rate: 1 / 5 });
    expect(encountersAt(map(), 29, 12)).toEqual({ encounters: meadow, rate: 1 / 5 });
  });

  it('範囲に 確率が 無ければ マップの rate（それも 無ければ 場所ごとの きまり）', () => {
    expect(encountersAt(map(), 34, 24)).toEqual({ encounters: lake, rate: undefined });
    expect(encountersAt(map({ rate: 1 / 8 }), 34, 24)).toEqual({ encounters: lake, rate: 1 / 8 });
  });

  it('重なったら 後に 書いた 範囲', () => {
    expect(encountersAt(map(), 26, 16).encounters).toBe(lake);
    expect(encountersAt(map(), 24, 16).encounters).toBe(meadow);
  });

  it('範囲の 無い マップは いままで どおり', () => {
    const def = map({ zones: undefined });
    expect(encountersAt(def, 26, 16)).toEqual({ encounters: base, rate: undefined });
    expect(allEncounters(def)).toEqual([base]);
    expect(allEncounters(map({ encounters: undefined, zones: undefined }))).toEqual([]);
  });

  it('マップの 出現表を ぜんぶ 数える（素材の 一覧にも 入る）', () => {
    expect(allEncounters(map())).toEqual([base, meadow, lake]);
    const refs = regionRefs({ id: 'soratsugi', name: 'テスト', maps: [map()], trainers: [], extraBgm: [], extraSpecies: [] });
    for (const id of ['chunpi', 'tsumujidori', 'pachahashi']) expect(refs.species.has(id), id).toBe(true);
    expect(refs.battleBgs.has('sea')).toBe(true);
  });
});
