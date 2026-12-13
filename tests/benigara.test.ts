/**
 * ミハテ 第1幕 南 ベニガラ（src/world/mihate/benigara/）の 点検。
 * - 段差と のぼり場: 段差は 下へ だけ、のぼり場は 下から 1 段 ずつ。どこに おりても 谷の 出口へ もどれる（とじこめない）
 * - 内側の 門: 下からは ひらかない・上の 段から ひらくと 近道
 * - 雨の 日の 谷底: 川床が とじても べつの 段の 道で 西の 出口へ
 * - がけのぼりの しれん: 入口 → ハニ → 入口 が どの 門の ようすでも つながる
 * - 出る ポケモンの 区域（時間・天気）・依頼・目あて・トレーナーの 段
 */
import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/data/items';
import { MIHATE_PROLOGUE_FLAGS } from '../src/dev/mihateStart';
import { SPECIES } from '../src/data/species';
import { currentGoals, questEnv } from '../src/game/quests';
import { setWorldEnv } from '../src/game/weather';
import { gateFlag } from '../src/game/tools';
import { parseMap, staticBlocked, tileAt, type MapData } from '../src/overworld/map';
import { T } from '../src/overworld/tiles';
import { newSave } from '../src/save/save';
import { encountersAt } from '../src/world/encounters';
import { MIHATE_AREAS, MIHATE_GOALS } from '../src/world/mihate';
import { BENIGARA_AREA } from '../src/world/mihate/benigara';
import { BANDS, BENIGARA_DANI, CLIMBS, GATES, LEVELS, NORTH, RAFT, TOWN, WEST } from '../src/world/mihate/benigara/canyon';
import { BADGE_BENI, BF, CAIRN, LM, Q } from '../src/world/mihate/benigara/flags';
import { BENIGARA, BG_GATE, BG_TRIAL_DOOR, BG_WEST } from '../src/world/mihate/benigara/town';
import { TRIAL_BENIGARA, TRIAL_ENTRY, TRIAL_GATES, TRIAL_HANI } from '../src/world/mihate/benigara/trial';
import { TRAINERS } from '../src/world/trainers';
import type { MapDef } from '../src/world/types';

type Pt = [number, number];
const key = (x: number, y: number) => `${x},${y}`;

/**
 * 歩いて 行ける マス（道具なし。段差は 下へ 2 マス、のぼり場は 上下に 2 マス、門は ひらいて いれば 通る）。
 * 人は かぞえない（よけて とおれる きまり）。flags は 物の showIf・hideIf と 門の フラグ
 */
function steps(m: MapData, x: number, y: number, flags: Record<string, boolean>): Pt[] {
  const open = (ax: number, ay: number) => {
    const t = tileAt(m, ax, ay);
    if (t === T.GATE) return !!flags[gateFlag(m.def.id, ax, ay)];
    if (t === T.SOFTSAND || t === T.DEEPSNOW) return false;
    return !staticBlocked(m, ax, ay, flags);
  };
  const out: Pt[] = [];
  for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    const nx = x + dx;
    let ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) continue;
    const t = tileAt(m, nx, ny);
    if (t === T.LEDGE) {
      if (dy !== 1) continue;
      ny += 1;
    } else if (t === T.CLIMB) {
      if (dx !== 0) continue;
      ny += dy;
    }
    if (ny < 0 || ny >= m.h || !open(nx, ny)) continue;
    out.push([nx, ny]);
  }
  return out;
}

function reach(m: MapData, starts: Pt[], flags: Record<string, boolean>): Map<string, number> {
  const seen = new Map<string, number>();
  const q: Pt[] = [];
  for (const [x, y] of starts) { seen.set(key(x, y), 0); q.push([x, y]); }
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const [nx, ny] of steps(m, x, y, flags)) {
      const k = key(nx, ny);
      if (seen.has(k)) continue;
      seen.set(k, seen.get(key(x, y))! + 1);
      q.push([nx, ny]);
    }
  }
  return seen;
}

/** starts から 行ける マスの うち、goals へ もどれない マス（とじこめられる 所） */
function stranded(m: MapData, starts: Pt[], goals: Pt[], flags: Record<string, boolean>): string[] {
  const from = reach(m, starts, flags);
  const back = new Map<string, string[]>();
  for (const k of from.keys()) {
    const [x, y] = k.split(',').map(Number);
    for (const [nx, ny] of steps(m, x, y, flags)) {
      const nk = key(nx, ny);
      if (!back.has(nk)) back.set(nk, []);
      back.get(nk)!.push(k);
    }
  }
  const ok = new Set<string>(goals.map(([x, y]) => key(x, y)));
  const q = [...ok];
  for (let i = 0; i < q.length; i++) for (const p of back.get(q[i]) ?? []) if (!ok.has(p)) { ok.add(p); q.push(p); }
  return [...from.keys()].filter((k) => !ok.has(k));
}

const DANI = parseMap(BENIGARA_DANI);
const exitsOf = (def: MapDef): Pt[] => (def.warps ?? []).map((w) => [w.x, w.y]);
const EXITS = exitsOf(BENIGARA_DANI);
const ENTRIES: Pt[] = [[NORTH.x, 1], [1, WEST.y], [62, TOWN.y]];
const allGates = (def: MapDef) => Object.fromEntries((def.gates ?? []).map((g) => [gateFlag(def.id, g.x, g.y), true]));
const RAIN = { [BF.flood]: true };

function withWeather<T>(weather: 'clear' | 'rain', f: () => T): T {
  setWorldEnv({ time: 'day', weather });
  try { return f(); } finally { setWorldEnv(null); }
}

describe('ベニガラだに: 段差と のぼり場', () => {
  it('段差は がけの 下の 行に だけ あり、のぼり場の 上下は 足場', () => {
    for (let y = 0; y < DANI.h; y++) for (let x = 0; x < DANI.w; x++) {
      const t = tileAt(DANI, x, y);
      if (t !== T.LEDGE && t !== T.CLIMB) continue;
      // 上の ふちの メサの 段差（かざうけで わたった あと もどる 道）は べつ
      if (y > 12) expect(BANDS.map((b) => b + 1), `${x},${y}`).toContain(y);
      expect(staticBlocked(DANI, x, y + 1, {}), `段差の した ${x},${y + 1}`).toBe(false);
      if (t === T.CLIMB) expect(staticBlocked(DANI, x, y - 1, {}), `のぼり場の うえ ${x},${y - 1}`).toBe(false);
    }
    // どの がけにも のぼり場が ある
    for (const b of BANDS) expect(CLIMBS.some((c) => c.band === b), `がけ ${b}`).toBe(true);
  });

  it('どの 入口からも ほかの 出口へ 行ける（晴れ・雨、門は しまった まま）', () => {
    for (const weather of ['clear', 'rain'] as const) {
      withWeather(weather, () => {
        const flags = weather === 'rain' ? RAIN : {};
        for (const s of ENTRIES) {
          const r = reach(DANI, [s], flags);
          for (const [x, y] of EXITS) expect(r.has(key(x, y)), `${weather} ${s} → ${x},${y}`).toBe(true);
        }
      });
    }
  });

  it('どこに おりても（段差・門・雨）谷の 出口へ もどれる', () => {
    for (const weather of ['clear', 'rain'] as const) {
      for (const gates of [false, true]) {
        withWeather(weather, () => {
          const flags = { ...(weather === 'rain' ? RAIN : {}), ...(gates ? allGates(BENIGARA_DANI) : {}) };
          expect(stranded(DANI, ENTRIES, EXITS, flags), `${weather} gates=${gates}`).toEqual([]);
        });
      }
    }
  });

  it('上の ふちから 谷底へは 段差で はやく、谷底から 上へは のぼり場で（4 つの がけを 1 段 ずつ）', () => {
    const r = reach(DANI, [[1, WEST.y]], {});
    expect(r.has(key(NORTH.x, 1))).toBe(true);
    // 段差を つかわず のぼり場だけで 上の ふちまで（段差を 消しても とどく）
    const noLedge = parseMap({ ...BENIGARA_DANI, rows: BENIGARA_DANI.rows.map((row) => row.replace(/v/g, 'X')) });
    expect(reach(noLedge, [[1, WEST.y]], {}).has(key(NORTH.x, 1))).toBe(true);
    // のぼり場を 消すと 谷底から 上へ 行けない（門は しまっている）
    const noClimb = parseMap({ ...BENIGARA_DANI, rows: BENIGARA_DANI.rows.map((row) => row.replace(/V/g, 'X')) });
    expect(reach(noClimb, [[1, WEST.y]], {}).has(key(NORTH.x, 1))).toBe(false);
  });

  it('内側の 門: 下からは とおれず、上の 段から とどく。ひらくと 近道', () => {
    for (const g of GATES) {
      expect(tileAt(DANI, g.x, g.y)).toBe(T.GATE);
      expect(g.inside).toBe('up');
      // 上の 段の 足場（内側）は 入口から とどく
      const r = reach(DANI, ENTRIES, {});
      expect(r.has(key(g.x, g.y - 1)), `門の うえ ${g.x},${g.y - 1}`).toBe(true);
      expect(r.has(key(g.x, g.y))).toBe(false);
    }
    // 西の 門: 谷底の 西から 町の 段への 歩数が へる
    const closed = reach(DANI, [[4, 63]], {});
    const opened = reach(DANI, [[4, 63]], allGates(BENIGARA_DANI));
    expect(closed.has(key(4, 44))).toBe(true);
    expect(opened.has(key(4, 44))).toBe(true);
    // ひらいて いれば ほそみちを まっすぐ のぼれる（20 歩 たらず）
    expect(opened.get(key(4, 44))!).toBeLessThan(25);
    expect(closed.get(key(4, 44))!).toBeGreaterThan(opened.get(key(4, 44))! + 20);
  });

  it('雨の 日は 谷底の 東から 西へ 川床を とおれない（段の 上を まわれば 行ける）', () => {
    const floorOnly = (flags: Record<string, boolean>) => {
      const rows = BENIGARA_DANI.rows.map((row, y) => (y < LEVELS.floor.y0 ? 'X'.repeat(row.length) : row));
      return reach(parseMap({ ...BENIGARA_DANI, rows }), [[45, 66]], flags);
    };
    withWeather('rain', () => {
      expect(floorOnly(RAIN).has(key(WEST.x, WEST.y))).toBe(false);
      expect(reach(DANI, [[45, 66]], RAIN).has(key(WEST.x, WEST.y))).toBe(true);
    });
    withWeather('clear', () => {
      expect(floorOnly({}).has(key(WEST.x, WEST.y))).toBe(true);
      // フラグが 立って いても 雨が やめば 水は ひく
      expect(floorOnly(RAIN).has(key(WEST.x, WEST.y))).toBe(true);
    });
    // 川くだりの いかだは 谷底の 東（とおれない 側）に ある
    expect(RAFT.x).toBeGreaterThan(37);
  });

  it('つみいし・しるべいし・めじるし・道具は 道具なしで とどく（道具の いる かくしは とどかない）', () => {
    const r = reach(DANI, ENTRIES, {});
    const near = (x: number, y: number) => [[x, y - 1], [x, y + 1], [x - 1, y], [x + 1, y]].some(([a, b]) => r.has(key(a, b)));
    const tool = new Set(['charm_ground', 'drop_l', 'pp_drop', 'charm_rock']);
    for (const o of BENIGARA_DANI.objects ?? []) {
      if (o.kind === 'item') {
        const ok = r.has(key(o.x, o.y)) || near(o.x, o.y);
        expect(ok, `${o.item} ${o.x},${o.y}`).toBe(!tool.has(o.item));
      }
      if (o.kind === 'decor' && (o.sprite.startsWith('cairn') || o.sprite.startsWith('shirube') || o.landmark) && o.sprite !== 'stone_tablet' && o.sprite !== 'nest') {
        expect(near(o.x, o.y) || near(o.x + (o.w ?? 1) - 1, o.y), `${o.sprite} ${o.x},${o.y}`).toBe(true);
      }
    }
    // つみいしは 5 つ・しるべいしは 3 か所
    expect(new Set((BENIGARA_DANI.objects ?? []).filter((o) => o.kind === 'decor' && o.sprite === 'cairn').map((o) => o.showIf)).size).toBe(CAIRN.length);
  });

  it('出る ポケモン: 段・谷底・坑道で かわり、時間と 天気で かわる', () => {
    const rim = encountersAt(BENIGARA_DANI, NORTH.x, 5).encounters;
    const mid = encountersAt(BENIGARA_DANI, 20, 38).encounters;
    const floor = encountersAt(BENIGARA_DANI, 20, 66).encounters;
    expect(rim?.grass).toBeTruthy();
    expect(rim?.grass).not.toBe(mid?.grass);
    expect(floor?.water?.length).toBeGreaterThan(0);
    // すなかぜの 日だけ・朝昼だけ・夜だけ の 種族が いる
    expect(mid?.grass?.some((e) => e.time?.includes('night'))).toBe(true);
    const midSp = (mid?.grass ?? []).filter((e) => e.weather?.includes('sand')).map((e) => e.species);
    expect(midSp.length).toBeGreaterThan(0);
    for (const def of BENIGARA_AREA.maps) {
      for (const enc of [def.encounters, ...(def.zones ?? []).map((z) => z.encounters)]) {
        for (const list of Object.values(enc ?? {})) for (const e of list ?? []) expect(SPECIES[e.species], `${def.id} ${e.species}`).toBeTruthy();
      }
    }
  });
});

describe('がけのぼりの しれん', () => {
  const TR = parseMap(TRIAL_BENIGARA);
  const exit: Pt = [TRIAL_ENTRY.x, TR.h - 1];
  const hani: Pt = [TRIAL_HANI.x, TRIAL_HANI.y + 1];
  it('入口 → ハニの 前 → 入口（門が しまって いても、ひらいて いても）', () => {
    for (const flags of [{}, allGates(TRIAL_BENIGARA)]) {
      const up = reach(TR, [[TRIAL_ENTRY.x, TRIAL_ENTRY.y]], flags);
      expect(up.has(key(...hani))).toBe(true);
      expect(reach(TR, [hani], flags).has(key(...exit))).toBe(true);
    }
  });
  it('のぼり場・段差・門を ぜんぶ つかう（のぼり場が なければ のぼれない）', () => {
    const noClimb = parseMap({ ...TRIAL_BENIGARA, rows: TRIAL_BENIGARA.rows.map((r) => r.replace(/V/g, 'X')) });
    expect(reach(noClimb, [[TRIAL_ENTRY.x, TRIAL_ENTRY.y]], allGates(TRIAL_BENIGARA)).has(key(...hani))).toBe(false);
    expect(TRIAL_BENIGARA.rows.join('').includes('v')).toBe(true);
    for (const g of TRIAL_GATES) {
      // 門の うえ（内側）は 入口から とどき、門は しまっている
      const r = reach(TR, [[TRIAL_ENTRY.x, TRIAL_ENTRY.y]], {});
      expect(r.has(key(g.x, g.y - 1)), `門 ${g.x},${g.y}`).toBe(true);
      expect(r.has(key(g.x, g.y))).toBe(false);
    }
    // どこに いても 入口へ もどれる
    for (const flags of [{}, allGates(TRIAL_BENIGARA)]) expect(stranded(TR, [[TRIAL_ENTRY.x, TRIAL_ENTRY.y]], [exit], flags)).toEqual([]);
  });
  it('弟子 3 人と ハニ: 証の 数で 段が かわる（WORLD.md §5）', () => {
    const lv = (id: string, tier: number) => Math.max(...TRAINERS[id].tiers![tier].map((m) => m.level));
    const n = (id: string, tier: number) => TRAINERS[id].tiers![tier].length;
    expect([lv('mh_leader_hani', 0), lv('mh_leader_hani', 1), lv('mh_leader_hani', 2)]).toEqual([14, 22, 29]);
    expect([n('mh_leader_hani', 0), n('mh_leader_hani', 1), n('mh_leader_hani', 2)]).toEqual([2, 3, 4]);
    for (const id of ['mh_tr_benigara_1', 'mh_tr_benigara_2', 'mh_tr_benigara_3']) {
      expect(lv(id, 0)).toBeGreaterThanOrEqual(10); expect(lv(id, 0)).toBeLessThanOrEqual(12);
      expect(lv(id, 1)).toBeGreaterThanOrEqual(17); expect(lv(id, 1)).toBeLessThanOrEqual(19);
      expect(lv(id, 2)).toBeGreaterThanOrEqual(24); expect(lv(id, 2)).toBeLessThanOrEqual(26);
    }
  });
});

describe('ベニガラの 依頼・目あて・登録', () => {
  it('区域の 順は 序章 → モトイ → ハテナシ → … → ベニガラ → 中盤', () => {
    const ids = MIHATE_AREAS.map((a) => a.id);
    expect(ids.slice(0, 3)).toEqual(['prologue', 'motoi', 'hatenashi']);
    // ベニガラの すぐ あとは 中盤（chuuban/）。そのあとは 第2幕の 区域（好きな 順）
    expect(ids.slice(ids.indexOf('benigara') + 1, ids.indexOf('benigara') + 3)).toEqual(['midpoint', 'yotsutsuji']);
  });

  it('道具・めじるし', () => {
    for (const id of ['beni_shirube', 'beni_kakera', 'hani_enogu', 'tm_ground']) expect(ITEMS[id], id).toBeTruthy();
    expect(ITEMS.tm_ground.tmMove).toBe('doshin_doshin');
    expect(Object.values(LM)).toHaveLength(6);
    // あかい いしの かけらは 5 つ（坑道にも 1 つ。えのぐやは 5 つで いい）
    const kakera = BENIGARA_AREA.maps.flatMap((m) => m.objects ?? []).filter((o) => o.kind === 'item' && o.item === 'beni_kakera');
    expect(kakera.length).toBeGreaterThanOrEqual(5);
  });

  it('目あては 区域ごとに 1 つ。3 区域の どれを 先に しても ならぶ', () => {
    const save = newSave('mihate');
    for (const f of MIHATE_PROLOGUE_FLAGS) save.flags[f] = true;
    const env = questEnv(save);
    const now = () => currentGoals(MIHATE_GOALS, env).map((g) => g.target);
    // はじめは ハテナシ・ベニガラ の 入口が ならぶ
    expect(now()).toContain('hatenashi');
    expect(now()).toContain('benigara_dani');
    // ベニガラを 先に すすめても ハテナシの 目あては のこる
    save.flags[BF.haniSeen] = true;
    expect(now()).toContain('benigara');
    expect(now()).toContain('hatenashi');
    save.flags[BF.asked] = true;
    expect(now().filter((t) => t?.startsWith('benigara') || t === 'trial_benigara')).toHaveLength(1);
    // 証を もらって 届けが おわると ベニガラの 目あては きえる
    for (const f of [BF.cairnsDone, BF.haniBack, BF.st1, BF.trialOpen, BF.survey, BF.delivered]) save.flags[f] = true;
    save.badges.push(BADGE_BENI);
    expect(now().some((t) => t?.startsWith('benigara'))).toBe(false);
    expect(now()).toContain('hatenashi');
  });

  it('町: 試練の 入口の 前へは かいだん（しらべの マス）を とおらないと 行けない', () => {
    const m = parseMap(BENIGARA);
    const deshi = BENIGARA.objects!.find((o) => o.kind === 'npc' && o.id === 'be_gate_deshi')!;
    const wall = new Set([key(BG_GATE.x, BG_GATE.y), key(deshi.x, deshi.y)]);
    const seen = new Set([key(BG_WEST.x, BG_WEST.y)]);
    const q: Pt[] = [[BG_WEST.x, BG_WEST.y]];
    for (let i = 0; i < q.length; i++) {
      for (const [nx, ny] of steps(m, q[i][0], q[i][1], {})) {
        const k = key(nx, ny);
        if (seen.has(k) || wall.has(k)) continue;
        seen.add(k);
        q.push([nx, ny]);
      }
    }
    expect(seen.has(key(BG_GATE.x, BG_GATE.y + 1))).toBe(true);
    expect(seen.has(key(BG_TRIAL_DOOR.x, BG_TRIAL_DOOR.y + 1))).toBe(false);
  });

  it('依頼 Q25〜Q27 が ある', () => {
    const ids = (BENIGARA_AREA.quests ?? []).map((q) => q.id);
    expect(ids).toEqual([Q.q25, Q.q26, Q.q27]);
  });
});
