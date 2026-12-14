/**
 * 天気と 時間帯の 条件（docs/v2/FEATURES.md §2・§3）: エリアの 日ごとの 天気・戦闘の 天気・出現表の しぼりこみ・
 * 置き物と 人の when・進化の 条件・マップの データの 点検。
 */
import { afterEach, describe, expect, it } from 'vitest';
import { SPECIES, SPECIES_LIST } from '../src/data/species';
import type { EvoMethod } from '../src/data/schema';
import { TIMES_OF_DAY } from '../src/game/clock';
import { createMonster, evolutionTarget } from '../src/game/monster';
import {
  battleWeatherOf, dailyRandom, envMatches, rollWeather, setWorldEnv, slotsNow, WEATHER_KINDS, worldEnv, type WorldEnv,
} from '../src/game/weather';
import { parseMap, present, staticBlocked } from '../src/overworld/map';
import { gradeAt, tintedMap } from '../src/overworld/fieldLight';
import { closedWarpAt, warpAt } from '../src/overworld/fieldMove';
import { fieldWeatherNow, newFieldTime } from '../src/overworld/fieldTime';
import type { FieldScene } from '../src/overworld/field';
import { ALL_MAPS } from '../src/world/maps';
import type { EncSlot, MapDef, MapObj } from '../src/world/types';
import { AREA_WEATHER, areaWeatherOn } from '../src/world/weather';

afterEach(() => setWorldEnv(null));

const kinds = new Set<string>(WEATHER_KINDS);
const times = new Set<string>(TIMES_OF_DAY);

describe('エリアの 天気（日ごと）', () => {
  it('同じ 日・同じ エリアは いつも 同じ 天気', () => {
    for (const area of Object.keys(AREA_WEATHER)) {
      for (let day = 0; day < 50; day++) expect(areaWeatherOn(area, day)).toBe(areaWeatherOn(area, day));
    }
    expect(dailyRandom(5, 'a')).toBe(dailyRandom(5, 'a'));
    expect(dailyRandom(5, 'a')).not.toBe(dailyRandom(6, 'a'));
    expect(dailyRandom(5, 'a')).not.toBe(dailyRandom(5, 'b'));
  });

  it('日が かわると 天気も かわる（表の 重みの とおりに ちらばる）', () => {
    const table = [{ w: 'clear' as const, weight: 3 }, { w: 'rain' as const, weight: 1 }];
    const n: Record<string, number> = {};
    const days = 4000;
    for (let day = 0; day < days; day++) {
      const w = rollWeather(table, day, 'test');
      n[w] = (n[w] ?? 0) + 1;
    }
    expect(Object.keys(n).sort()).toEqual(['clear', 'rain']);
    expect(n.rain / days).toBeGreaterThan(0.2);
    expect(n.rain / days).toBeLessThan(0.3);
    // つづけて 同じ 天気ばかりに ならない
    const seq = Array.from({ length: 30 }, (_, d) => areaWeatherOn('marsh', d));
    expect(new Set(seq).size).toBeGreaterThan(2);
  });

  it('表が 無い・空・重みが 0 なら はれ', () => {
    expect(areaWeatherOn(undefined, 3)).toBe('clear');
    expect(areaWeatherOn('nowhere', 3)).toBe('clear');
    expect(rollWeather([], 3, 'x')).toBe('clear');
    expect(rollWeather([{ w: 'rain', weight: 0 }], 3, 'x')).toBe('clear');
  });

  it('天気表の 種類は すべて 知っている 天気・重みは 正', () => {
    for (const [area, table] of Object.entries(AREA_WEATHER)) {
      expect(table.length, area).toBeGreaterThan(0);
      for (const r of table) {
        expect(kinds.has(r.w), `${area}: ${r.w}`).toBe(true);
        expect(r.weight, area).toBeGreaterThan(0);
      }
    }
  });

  it('戦闘の 天気: あめ・あらし → あめ、ゆき・ふぶき → ゆき、すなあらし、ひざし、きり。ほかは なし', () => {
    expect(battleWeatherOf('rain')).toBe('rain');
    expect(battleWeatherOf('storm')).toBe('rain');
    expect(battleWeatherOf('snow')).toBe('snow');
    expect(battleWeatherOf('blizzard')).toBe('snow');
    expect(battleWeatherOf('sand')).toBe('sand');
    expect(battleWeatherOf('sun')).toBe('sun');
    expect(battleWeatherOf('fog')).toBe('fog'); // 本編 第 3 幕（engine/mihateAct3.ts）
    for (const w of ['clear', 'cloudy', 'aurora'] as const) expect(battleWeatherOf(w)).toBeNull();
    expect(battleWeatherOf(null)).toBeNull();
  });
});

describe('条件（時間帯・天気）', () => {
  const night: WorldEnv = { time: 'night', weather: 'clear' };
  const rainyDay: WorldEnv = { time: 'day', weather: 'rain' };

  it('省略・空の 配列は いつでも。両方 あれば 両方 あうとき', () => {
    expect(envMatches(undefined, night)).toBe(true);
    expect(envMatches({}, night)).toBe(true);
    expect(envMatches({ time: [] }, night)).toBe(true);
    expect(envMatches({ time: ['night'] }, night)).toBe(true);
    expect(envMatches({ time: ['morning', 'day'] }, night)).toBe(false);
    expect(envMatches({ weather: ['rain', 'storm'] }, rainyDay)).toBe(true);
    expect(envMatches({ time: ['day'], weather: ['snow'] }, rainyDay)).toBe(false);
  });

  it('出現表: 条件の ない 表は そのまま（同じ 配列）、ある 表は あう 行だけ', () => {
    const plain: EncSlot[] = [{ species: 'a', min: 2, max: 4, weight: 50 }, { species: 'b', min: 2, max: 4, weight: 50 }];
    expect(slotsNow(plain, night)).toBe(plain);
    const table: EncSlot[] = [
      { species: 'a', min: 2, max: 4, weight: 50 },
      { species: 'owl', min: 3, max: 5, weight: 20, time: ['night'] },
      { species: 'frog', min: 3, max: 5, weight: 20, weather: ['rain', 'storm'] },
    ];
    expect(slotsNow(table, night).map((s) => s.species)).toEqual(['a', 'owl']);
    expect(slotsNow(table, rainyDay).map((s) => s.species)).toEqual(['a', 'frog']);
    // のこらなければ 空（出会わない）
    expect(slotsNow([{ species: 'owl', min: 3, max: 5, weight: 1, time: ['night'] }], rainyDay)).toEqual([]);
  });

  it('置き物・人の when: いまの ようすに あうときだけ いる（フラグと くみあわせる）', () => {
    const owl: MapObj = { kind: 'npc', x: 1, y: 1, sprite: 'man', when: { time: ['night'] } };
    const both: MapObj = { kind: 'npc', x: 1, y: 1, sprite: 'man', when: { time: ['night'] }, hideIf: 'gone' };
    expect(present(owl, {}, night)).toBe(true);
    expect(present(owl, {}, rainyDay)).toBe(false);
    expect(present(both, { gone: true }, night)).toBe(false);
    // 省略時は いまの ようす（フィールドが 書く）
    setWorldEnv(night);
    expect(worldEnv()).toEqual(night);
    expect(present(owl, {})).toBe(true);
    setWorldEnv(rainyDay);
    expect(present(owl, {})).toBe(false);
  });

  it('夜だけ ある 置き物は 夜だけ 通れない（マップを 読みなおさなくても かわる）', () => {
    const def: MapDef = {
      id: 'test_when', name: 'テスト', theme: 'field', bgm: 'route1',
      rows: ['.....', '.....', '.....'],
      objects: [{ kind: 'decor', x: 2, y: 1, sprite: 'lamp', solid: true, when: { time: ['night'] } }],
    };
    const m = parseMap(def);
    setWorldEnv({ time: 'day', weather: 'clear' });
    expect(staticBlocked(m, 2, 1, {})).toBe(false);
    setWorldEnv({ time: 'night', weather: 'clear' });
    expect(staticBlocked(m, 2, 1, {})).toBe(true);
  });
});

describe('進化の 条件（時間帯・天気）', () => {
  /** 進化の しかたを いっとき かえる（テストの あとで もどす） */
  function withEvo(species: string, evo: EvoMethod[], fn: () => void): void {
    const sp = SPECIES[species];
    const before = sp.evo;
    sp.evo = evo;
    try { fn(); } finally { sp.evo = before; }
  }

  it('レベル＋夜: 夜に レベルが たりていれば 進化、ひるは しない', () => {
    withEvo('ponha', [{ to: 'bakedanu', level: 16, time: ['night'] }], () => {
      const m = createMonster('ponha', 20);
      expect(evolutionTarget(m, { level: true }, { time: 'night', weather: 'clear' })).toBe('bakedanu');
      expect(evolutionTarget(m, { level: true }, { time: 'day', weather: 'clear' })).toBeNull();
      // 省略時は いまの ようす
      setWorldEnv({ time: 'night', weather: 'clear' });
      expect(evolutionTarget(m, { level: true })).toBe('bakedanu');
      setWorldEnv({ time: 'morning', weather: 'clear' });
      expect(evolutionTarget(m, { level: true })).toBeNull();
    });
  });

  it('道具＋天気: あめの 日だけ 石で 進化。条件の ない 行は いつでも', () => {
    withEvo('ponha', [{ to: 'bakedanu', item: 'sun_stone', weather: ['rain', 'storm'] }, { to: 'oobake', level: 30 }], () => {
      const m = createMonster('ponha', 31);
      expect(evolutionTarget(m, { item: 'sun_stone' }, { time: 'day', weather: 'storm' })).toBe('bakedanu');
      expect(evolutionTarget(m, { item: 'sun_stone' }, { time: 'day', weather: 'clear' })).toBeNull();
      expect(evolutionTarget(m, { level: true }, { time: 'night', weather: 'fog' })).toBe('oobake');
    });
  });

  it('体験版の 進化は 条件を もたない（いつでも 今までどおり）', () => {
    for (const sp of SPECIES_LIST) {
      // 本編で 足した 進化（docs/v2/MONSTERS.md §2.5）は 本編の エリア（area）か 本編の 冒険（campaign: 'mihate'）に しばられる。
      // 体験版の マップには area が なく、体験版の 冒険では campaign が ちがうので、体験版では いままでどおり 起きない。
      for (const e of sp.evo ?? []) {
        if (('area' in e && e.area?.length) || e.campaign) continue;
        expect('time' in e || 'weather' in e, `${sp.id} → ${e.to}`).toBe(false);
      }
    }
    const m = createMonster('ponha', 16);
    for (const time of TIMES_OF_DAY) {
      for (const weather of WEATHER_KINDS) expect(evolutionTarget(m, { level: true }, { time, weather })).toBe('bakedanu');
    }
  });
});

describe('マップの データ（時間・天気）', () => {
  it('体験版の マップには エリアの 天気が ない（天気は いままでどおり）', () => {
    for (const def of ALL_MAPS) expect(def.area, def.id).toBeUndefined();
  });

  it('出現表・置き物・出入口の 条件は 知っている 時間帯と 天気だけ・エリアは 表に ある', () => {
    const okCond = (c: { time?: readonly string[]; weather?: readonly string[] } | undefined, where: string) => {
      for (const t of c?.time ?? []) expect(times.has(t), `${where}: ${t}`).toBe(true);
      for (const w of c?.weather ?? []) expect(kinds.has(w), `${where}: ${w}`).toBe(true);
    };
    for (const def of ALL_MAPS) {
      if (def.area) expect(AREA_WEATHER[def.area], `${def.id}: area ${def.area}`).toBeDefined();
      if (def.weather) expect(kinds.has(def.weather), def.id).toBe(true);
      for (const list of Object.values(def.encounters ?? {})) for (const s of list ?? []) okCond(s, `${def.id} ${s.species}`);
      for (const o of def.objects ?? []) okCond(o.when, `${def.id} (${o.x},${o.y})`);
      for (const w of def.warps ?? []) okCond(w.when, `${def.id} warp (${w.x},${w.y})`);
    }
  });
});

describe('出入口の when（時間で ひらく 扉）', () => {
  const def: MapDef = {
    id: 'test_door', name: 'テスト', theme: 'village', bgm: 'route1',
    rows: ['.......', '.......', '.......'],
    warps: [
      { x: 1, y: 1, to: 'satoyama', tx: 3, ty: 3, when: { time: ['night'] }, closedText: 'よるに なると ひらくらしい。' },
      { x: 4, y: 1, to: 'satoyama', tx: 5, ty: 5 },
    ],
  };
  /** warpAt・closedWarpAt が つかう ところだけの フィールド */
  const field = { map: parseMap(def), game: { save: { flags: {} } } } as unknown as FieldScene;

  it('あう ときだけ 出入口。しまっている ときは closedWarpAt が かえす', () => {
    setWorldEnv({ time: 'day', weather: 'clear' });
    expect(warpAt(field, 1, 1)).toBeNull();
    expect(closedWarpAt(field, 1, 1)?.closedText).toBe('よるに なると ひらくらしい。');
    expect(warpAt(field, 4, 1)?.tx).toBe(5);
    expect(closedWarpAt(field, 4, 1)).toBeNull();
    setWorldEnv({ time: 'night', weather: 'clear' });
    expect(warpAt(field, 1, 1)?.to).toBe('satoyama');
    expect(closedWarpAt(field, 1, 1)).toBeNull();
  });
});

describe('フィールドの 天気の きまりかた', () => {
  const base: MapDef = { id: 'test_w', name: 'テスト', theme: 'field', bgm: 'route1', rows: ['...'] };
  const fieldOf = (def: MapDef, areaWeather: 'clear' | 'fog' = 'clear') => {
    const time = newFieldTime();
    time.areaWeather = areaWeather;
    return { map: { def }, time } as unknown as FieldScene;
  };

  it('イベントの 上書き → マップの weather → エリアの 天気（はれは なし）', () => {
    expect(fieldWeatherNow(fieldOf(base), undefined)).toBeNull();
    expect(fieldWeatherNow(fieldOf({ ...base, area: 'isles' }, 'fog'), undefined)).toBe('fog');
    expect(fieldWeatherNow(fieldOf({ ...base, area: 'isles', weather: 'sand' }, 'fog'), undefined)).toBe('sand');
    expect(fieldWeatherNow(fieldOf({ ...base, weather: 'sand' }), 'rain')).toBe('rain');
    expect(fieldWeatherNow(fieldOf({ ...base, weather: 'sand' }), null)).toBeNull();
  });
});

describe('時間帯の 色', () => {
  it('ひるは そのまま、よるは 暗く 灯りが つく、ゆうがたは あたたかい', () => {
    const day = gradeAt(12 * 60);
    expect(day.mul).toEqual([255, 255, 255]);
    expect(day.lights).toBe(0);
    const night = gradeAt(22 * 60);
    expect(Math.max(...night.mul)).toBeLessThan(200);
    expect(night.mul[2]).toBeGreaterThan(night.mul[0]); // あおい
    expect(night.lights).toBe(1);
    expect(night.night).toBe(1);
    const eve = gradeAt(18 * 60);
    expect(eve.mul[0]).toBeGreaterThan(eve.mul[2]); // だいだい
    expect(eve.lights).toBeGreaterThan(0);
    // よるでも 暗すぎない（iPad で 読める）
    expect(night.mul.reduce((a, b) => a + b, 0) / 3).toBeGreaterThan(90);
  });

  it('屋外だけ 色を かける（屋内・暗い 洞窟・洞窟は かけない）', () => {
    const def = (o: Partial<MapDef>): MapDef => ({ id: 'x', name: 'x', theme: 'field', bgm: 'x', rows: ['.'], ...o });
    expect(tintedMap(def({}))).toBe(true);
    expect(tintedMap(def({ indoor: true, theme: 'indoor' }))).toBe(false);
    expect(tintedMap(def({ dark: true, theme: 'mountain' }))).toBe(false);
    expect(tintedMap(def({ theme: 'cave' }))).toBe(false);
  });
});
