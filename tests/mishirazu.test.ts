/**
 * ミハテ 第3幕 西 ミシラズの うみ（src/world/mihate/mishirazu/）の 点検。
 * - 時間の 窓ごとの 道（あさ・ひる・ゆうがた・よる × はれ・あめ・きり・あらし）:
 *   ふなつき → ミツケじま と しるべいし 3 つ は どの 窓でも 行ける（ブイの みち）。まんなかの みちあかりは ゆうがた・よる だけ
 * - どの マス（ときの しま・ときの もんの いりえ・うみの そこ を ふくむ）からも どの 窓でも ふなつきへ もどれる（とじこめられない）
 * - ときの しま・ときの もんは 窓の ときだけ ひらく。どの しまも 2 つ 以上の 窓が ある
 * - かがみじまの まぼろしの かがみ・おとぎの にわ（3 つの 霧の にわ）・きりの ね の から
 * - トレーナーの 段・タッグ（できごとの 数 7）・登録
 */
import { afterEach, describe, expect, it } from 'vitest';
import { ITEMS } from '../src/data/items';
import { fogAt, fogLost, fogRoute } from '../src/game/fog';
import { envMatches, setWorldEnv, type WorldEnv } from '../src/game/weather';
import { doorOf, parseMap, staticBlocked, tileAt, type MapData } from '../src/overworld/map';
import { SOLID, SURF } from '../src/overworld/tiles';
import { MIHATE_AREAS, MIHATE_MAPS } from '../src/world/mihate';
import { MISHIRAZU_AREA } from '../src/world/mihate/mishirazu';
import { MAP, WINDOW } from '../src/world/mihate/mishirazu/common';
import { BADGE_OTOGI, CHOICE, MI, VAR_CHOICE } from '../src/world/mihate/mishirazu/flags';
import { FAKE, NIJIMI, SONG } from '../src/world/mihate/mishirazu/kagami';
import {
  BUOY_ROUTE, BUOY_START, DIVE_E, DIVE_W, FOG_W, FOG_X, GATE_E, GATE_M, KIRI, LAND, LANE_Y, MISHIRAZU, PIER, STONE1, STONE3,
  UTSUROI, VILLAGE_GATE,
} from '../src/world/mihate/mishirazu/sea';
import { DISCIPLES, GAPS, GARDENS, OTOGI, TRIAL_MITSUKE } from '../src/world/mihate/mishirazu/trial';
import { MITSUKE, STONE2, TRIAL_DOOR, TRIAL_GATE } from '../src/world/mihate/mishirazu/village';
import { ACT3_TAG_INC } from '../src/world/mihate/amanofuchi/flags';
import { TOOL_FLAGS } from '../src/world/mihate/toolDelivery';
import { PARTNERS } from '../src/world/trainers/partners';
import { TRAINERS } from '../src/world/trainers';
import type { MapDef } from '../src/world/types';

type Pt = [number, number];
type Flags = Record<string, boolean>;
const key = (x: number, y: number) => `${x},${y}`;
const mapOf = (id: string): MapDef => MISHIRAZU_AREA.maps.find((m) => m.id === id)!;
const TIMES = ['morning', 'day', 'evening', 'night'] as const;
const WEATHERS = ['clear', 'rain', 'fog', 'storm'] as const;
const WINDOWS: WorldEnv[] = TIMES.flatMap((time) => WEATHERS.map((weather) => ({ time, weather })));
const label = (e: WorldEnv) => `${e.time}/${e.weather}`;

afterEach(() => setWorldEnv(null));

const parsed = new Map<string, MapData>();
const md = (def: MapDef): MapData => {
  if (!parsed.has(def.id)) parsed.set(def.id, parseMap(def));
  return parsed.get(def.id)!;
};

/** その マスに 立てるか（なみのりで 水の 上も。霧で まよう マスは だめ。env の 時間帯・天気で） */
function standable(def: MapDef, x: number, y: number, flags: Flags, env: WorldEnv, extra: Set<string> = new Set()): boolean {
  const m = md(def);
  if (extra.has(key(x, y))) return false;
  if (x < 0 || y < 0 || x >= m.w || y >= m.h) return false;
  const surf = SURF.has(tileAt(m, x, y));
  if (staticBlocked(m, x, y, flags, surf)) return false;
  const f = fogAt(def, x, y, flags, env);
  return !(f && fogLost(f, x, y));
}

/** ひとつの マップの 中で 歩いて（なみのりで）行ける マス */
function reach(def: MapDef, starts: Pt[], flags: Flags, env: WorldEnv, extra: Set<string> = new Set()): Set<string> {
  setWorldEnv(env);
  const seen = new Set<string>();
  const q: Pt[] = [];
  for (const [x, y] of starts) if (standable(def, x, y, flags, env, extra)) { seen.add(key(x, y)); q.push([x, y]); }
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (seen.has(key(nx, ny)) || !standable(def, nx, ny, flags, env, extra)) continue;
      seen.add(key(nx, ny));
      q.push([nx, ny]);
    }
  }
  return seen;
}
const touches = (r: Set<string>, x: number, y: number) => [[x, y - 1], [x, y + 1], [x - 1, y], [x + 1, y]].some(([a, b]) => r.has(key(a, b)));
const entry = (def: MapDef, name: string): Pt => [def.entries![name].x, def.entries![name].y];

/** うみで とおせんぼう する トリガー（うつろいじま・きりの ね。まえへ おしもどす） */
const SEA_BLOCK = new Set([key(UTSUROI.x + 1, UTSUROI.y), key(KIRI.x, KIRI.y + 1)]);

/**
 * ミシラズの マップ ぜんぶを つないだ 道（マップ:x,y）。窓で ひらいて いる ワープ・もぐる ふち・
 * とじた ときの もんの 中からの 出口（きりの まくの はなし）を 辺に する。
 */
function areaGraph(env: WorldEnv, flags: Flags) {
  const defs = [MISHIRAZU, mapOf(MAP.asa), mapOf(MAP.yoru), mapOf(MAP.kagami), mapOf(MAP.floor), MITSUKE, TRIAL_MITSUKE];
  const byId = new Map(defs.map((d) => [d.id, d]));
  const node = (id: string, x: number, y: number) => `${id}:${x},${y}`;
  const edges = new Map<string, string[]>();
  const add = (a: string, b: string) => { (edges.get(a) ?? edges.set(a, []).get(a)!).push(b); };
  setWorldEnv(env);
  for (const def of defs) {
    const m = md(def);
    const extra = def === MISHIRAZU ? SEA_BLOCK : new Set<string>();
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      if (!standable(def, x, y, flags, env, extra)) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (standable(def, x + dx, y + dy, flags, env, extra)) add(node(def.id, x, y), node(def.id, x + dx, y + dy));
      }
    }
    for (const w of def.warps ?? []) {
      if (w.when && !envMatches(w.when, env)) continue;
      const to = byId.get(w.to);
      if (!to) continue;
      const [tx, ty] = w.entry ? entry(to, w.entry) : [w.tx, w.ty];
      add(node(def.id, w.x, w.y), node(to.id, tx, ty));
      // ワープの マスへは となりから はいれる（マスが 水や 道の はし でも）
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) add(node(def.id, w.x + dx, w.y + dy), node(def.id, w.x, w.y));
    }
    for (const d of def.dives ?? []) {
      const to = byId.get(d.to)!;
      const [tx, ty] = entry(to, d.entry ?? '');
      add(node(def.id, d.x, d.y), node(to.id, tx, ty));
    }
    for (const o of def.objects ?? []) {
      if (o.kind !== 'building' || !('to' in o) || !o.to) continue;
      const to = byId.get(o.to);
      if (!to) continue;
      const [dx, dy] = doorOf(o);
      add(node(def.id, dx, dy + 1), node(to.id, o.tx ?? 0, o.ty ?? 0));
    }
  }
  // とじた ときの もん: 中から きりの まくを しらべると そとへ でられる（sea.ts gateScript）
  for (const [g, open, dir] of [[GATE_M, WINDOW.gateMorning, -1], [GATE_E, WINDOW.gateEvening, 1]] as const) {
    if (envMatches(open, env)) continue;
    add(node(MISHIRAZU.id, g.x, g.y + dir), node(MISHIRAZU.id, g.x, g.y - dir));
  }
  return { edges, node };
}

function graphReach(edges: Map<string, string[]>, from: string[]): Set<string> {
  const seen = new Set(from);
  const q = [...from];
  for (let i = 0; i < q.length; i++) for (const n of edges.get(q[i]) ?? []) if (!seen.has(n)) { seen.add(n); q.push(n); }
  return seen;
}
function reverse(edges: Map<string, string[]>): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const [a, bs] of edges) for (const b of bs) (out.get(b) ?? out.set(b, []).get(b)!).push(a);
  return out;
}

/** 物語の すすんだ フラグ（村に ついて、試練が ひらいた ところ） */
const STORY: Flags = { [MI.found]: true, [MI.trialOpen]: true, [MI.survey]: true };

describe('ミシラズの うみ: 時間の 窓と 道', () => {
  it('ふなつきから ミツケじま・しるべいし 1・3 へ、どの 窓でも 行ける（ブイの みち）', () => {
    for (const env of WINDOWS) {
      const r = reach(MISHIRAZU, [[PIER.x, PIER.y]], {}, env, SEA_BLOCK);
      expect(touches(r, VILLAGE_GATE.x, VILLAGE_GATE.y), `村 ${label(env)}`).toBe(true);
      expect(touches(r, STONE1.x, STONE1.y), `しるべいし1 ${label(env)}`).toBe(true);
      expect(touches(r, STONE3.x, STONE3.y), `しるべいし3 ${label(env)}`).toBe(true);
      // ノロシへの もどり
      expect(r.has(key(110, 47)), `ノロシ ${label(env)}`).toBe(true);
    }
  });

  it('ブイの みちを とおらない なら、にしへは ゆうがた・よる（みちあかり）だけ', () => {
    // きたの ブイの みちの 霧を まるごと ふさぐ
    const noBuoy = new Set<string>();
    for (let y = 0; y < 40; y++) for (let x = FOG_X; x < FOG_X + FOG_W; x++) noBuoy.add(key(x, y));
    for (const k of SEA_BLOCK) noBuoy.add(k);
    for (const env of WINDOWS) {
      const r = reach(MISHIRAZU, [[PIER.x, PIER.y]], {}, env, noBuoy);
      const open = env.time === 'evening' || env.time === 'night';
      expect(touches(r, VILLAGE_GATE.x, VILLAGE_GATE.y), label(env)).toBe(open);
      expect(r.has(key(FOG_X - 1, LANE_Y)), label(env)).toBe(open);
    }
  });

  it('みなみの きりは とおれない（うみの そこを くぐる）。ブイの みちは はりの 道どおり', () => {
    for (const env of WINDOWS) {
      const r = reach(MISHIRAZU, [[PIER.x, PIER.y]], {}, env, SEA_BLOCK);
      for (let y = 57; y < 96; y++) for (let x = FOG_X; x < FOG_X + FOG_W - 1; x++) expect(r.has(key(x, y)), `${x},${y}`).toBe(false);
    }
    const f = MISHIRAZU.fogs![0];
    expect(f.needle).toBe('harikobako');
    const route = fogRoute(f);
    expect(route[0]).toEqual([BUOY_START.x, BUOY_START.y]);
    expect(route.length).toBe(BUOY_ROUTE.length + 1);
    // 道の はしは 霧の そと（ブイの こじま がわ）の となり
    expect(route.at(-1)![0]).toBe(FOG_X);
  });

  it('もぐりめんの ふち: ひがしと にしの ふちは うみの そこで つながる', () => {
    const floor = mapOf(MAP.floor);
    expect(floor.underwater).toBe(true);
    const r = reach(floor, [entry(floor, 'from_e')], {}, { time: 'day', weather: 'clear' });
    expect(r.has(key(...entry(floor, 'from_w')))).toBe(true);
    const dives = MISHIRAZU.dives!.map((d) => `${d.x},${d.y}->${d.entry}`);
    expect(dives).toEqual([`${DIVE_E.x},${DIVE_E.y}->from_e`, `${DIVE_W.x},${DIVE_W.y}->from_w`]);
    for (const d of floor.dives!) expect(d.up).toBe(true);
    for (const d of [DIVE_E, DIVE_W]) expect(MISHIRAZU.rows[d.y][d.x]).toBe('W');
  });

  it('ときの しまの ワープは 窓の ときだけ ひらく。どの しまも 2 つ 以上の 窓が ある', () => {
    const open = (to: string) => WINDOWS.filter((e) => (MISHIRAZU.warps ?? []).some((w) => w.to === to && (!w.when || envMatches(w.when, e))));
    const times = (to: string) => new Set(open(to).filter((e) => e.weather === 'clear').map((e) => e.time));
    expect([...times(MAP.asa)].sort()).toEqual(['day', 'morning']);
    expect([...times(MAP.yoru)].sort()).toEqual(['evening', 'night']);
    expect([...times(MAP.kagami)].sort()).toEqual(['day', 'evening']);
    // あめの 日は かがみじまが いつでも
    for (const t of TIMES) expect(open(MAP.kagami).some((e) => e.time === t && e.weather === 'rain'), t).toBe(true);
    for (const w of MISHIRAZU.warps!.filter((x) => x.when)) expect(w.closedText, w.to).toBeTruthy();
    // ふなつきの マスは どの 窓でも 立てて、ふなつきから とどく
    for (const env of WINDOWS) {
      const r = reach(MISHIRAZU, [[PIER.x, PIER.y]], {}, env, SEA_BLOCK);
      for (const [n, l] of Object.entries(LAND)) expect(touches(r, l.x, l.y), `${n} ${label(env)}`).toBe(true);
    }
  });

  it('ときの もん: ひらく 時間だけ とおれる。とじても 中から でられる', () => {
    for (const [g, cond, inside] of [[GATE_M, WINDOW.gateMorning, -1], [GATE_E, WINDOW.gateEvening, 1]] as const) {
      for (const env of WINDOWS) {
        setWorldEnv(env);
        const blocked = staticBlocked(md(MISHIRAZU), g.x, g.y, {});
        expect(blocked, `${g.x},${g.y} ${label(env)}`).toBe(!envMatches(cond, env));
      }
      const wall = MISHIRAZU.objects!.find((o) => o.kind === 'decor' && o.sprite === 'kiri_wall' && o.x === g.x && o.y === g.y);
      expect(wall && 'script' in wall && wall.script).toBeTruthy();
      // もんの ほかに いりえへの 道は ない（ひらいて いない 時間は 中へ 行けない）
      const closed: WorldEnv = { time: cond.time[0] === 'morning' ? 'night' : 'day', weather: 'clear' };
      const r = reach(MISHIRAZU, [[PIER.x, PIER.y]], {}, closed, SEA_BLOCK);
      expect(r.has(key(g.x, g.y + inside)), `${g.x},${g.y} 中`).toBe(false);
    }
  });

  it('とじこめられない: 窓を どう のりついでも、行ける マスからは どの 窓でも ふなつきへ もどれる', () => {
    for (const flags of [{}, STORY]) {
      const graphs = WINDOWS.map((env) => ({ env, ...areaGraph(env, flags) }));
      const pier = graphs[0].node(MISHIRAZU.id, PIER.x, PIER.y);
      // 窓を のりついで 行ける マス（どの 窓の 道でも ひろげて、ふえなく なるまで）
      let went = new Set([pier]);
      for (let grew = true; grew;) {
        grew = false;
        for (const g of graphs) {
          const next = graphReach(g.edges, [...went]);
          if (next.size > went.size) { went = next; grew = true; }
        }
      }
      for (const g of graphs) {
        const back = graphReach(reverse(g.edges), [pier]);
        for (const n of went) {
          if (!g.edges.has(n)) continue; // いまの 窓では 立てない マス（霧に のまれて もどされる）
          expect(back.has(n), `${n} → ${label(g.env)}`).toBe(true);
        }
      }
      setWorldEnv(null);
    }
  }, 60_000);

  it('ときの しま・かがみじま・村・試練は 窓が あえば ふなつきから 行ける（物語の 道すじ）', () => {
    const want: Record<string, Pt> = {
      [MAP.asa]: entry(mapOf(MAP.asa), 'from_sea'),
      [MAP.yoru]: entry(mapOf(MAP.yoru), 'from_sea'),
      [MAP.kagami]: entry(mapOf(MAP.kagami), 'from_sea'),
      [MAP.village]: entry(MITSUKE, 'from_sea'),
      [MAP.trial]: entry(TRIAL_MITSUKE, 'from_town'),
    };
    const seen = new Map<string, number>();
    for (const env of WINDOWS.filter((e) => e.weather === 'clear')) {
      const { edges, node } = areaGraph(env, STORY);
      const r = graphReach(edges, [node(MISHIRAZU.id, PIER.x, PIER.y)]);
      for (const [id, [x, y]] of Object.entries(want)) if (r.has(node(id, x, y))) seen.set(id, (seen.get(id) ?? 0) + 1);
    }
    expect(seen.get(MAP.village)).toBe(4);
    expect(seen.get(MAP.trial)).toBe(4);
    for (const id of [MAP.asa, MAP.yoru, MAP.kagami]) expect(seen.get(id), id).toBeGreaterThanOrEqual(2);
  }, 30_000);

  it('うつろいじま・きりの ね は あとで ひらく（いまは おしもどす）', () => {
    for (const [p, flag] of [[{ x: UTSUROI.x + 1, y: UTSUROI.y }, 'mh_game_clear'], [{ x: KIRI.x, y: KIRI.y + 1 }, 'mh_noroshi_fog']] as const) {
      const t = MISHIRAZU.objects!.find((o) => o.kind === 'trigger' && o.x === p.x && o.y === p.y);
      expect(t, flag).toBeTruthy();
    }
    expect(MISHIRAZU.warps!.find((w) => w.to === MAP.utsuroi)?.entry).toBe('from_sea');
    expect(MISHIRAZU.warps!.find((w) => w.to === MAP.kiri)?.entry).toBe('from_mishirazu');
    const kiri = mapOf(MAP.kiri);
    expect(kiri.entries?.from_mishirazu).toBeTruthy();
    for (const w of kiri.warps!) expect(w.entry).toBe('from_kiri_no_ne');
    expect(mapOf(MAP.utsuroi).warps![0].entry).toBe('from_utsuroi');
  });
});

describe('かがみじま・ミツケじま・おとぎの にわ', () => {
  const env: WorldEnv = { time: 'day', weather: 'clear' };

  it('かがみじま: まぼろしの かがみを 2 つ しらべるまで まんなかへ 行けない', () => {
    const def = mapOf(MAP.kagami);
    const start = entry(def, 'from_sea');
    expect(touches(reach(def, [start], {}, env), NIJIMI.x, NIJIMI.y + 1)).toBe(false);
    const one = { [FAKE[0].flag]: true };
    expect(reach(def, [start], one, env).has(key(NIJIMI.x, NIJIMI.y + 1))).toBe(false);
    const both = Object.fromEntries(FAKE.map((f) => [f.flag, true]));
    const r = reach(def, [start], both, env);
    expect(touches(r, NIJIMI.x, NIJIMI.y)).toBe(true);
    expect(touches(r, SONG.x, SONG.y)).toBe(true);
  });

  it('ミツケじま: 村の いりぐちから しるべいし 2・試練の とびら・家々へ 行ける', () => {
    const r = reach(MITSUKE, [entry(MITSUKE, 'from_sea')], STORY, env);
    expect(touches(r, STONE2.x, STONE2.y)).toBe(true);
    expect(touches(r, TRIAL_DOOR.x, TRIAL_DOOR.y)).toBe(true);
    for (const o of MITSUKE.objects!) {
      if (o.kind !== 'building') continue;
      const [dx, dy] = doorOf(o);
      expect(r.has(key(dx, dy + 1)), `${o.sprite} ${dx},${dy}`).toBe(true);
      // 扉の マス（建物の 絵の 下）が 木や 水では はいれない
      expect(SOLID.has(tileAt(md(MITSUKE), dx, dy)), `${o.sprite} 扉 ${dx},${dy}`).toBe(false);
    }
  });

  it('ミツケじま: 試練の あと 試練の まえの ひろばから でるには かならず 届けの 列を とおる', () => {
    const flags: Flags = { ...STORY, [MI.trialDone]: true };
    setWorldEnv(env);
    const trig = new Set<string>();
    for (const o of MITSUKE.objects!) {
      if (o.kind !== 'trigger' || (o.showIf && !flags[o.showIf]) || (o.hideIf && flags[o.hideIf])) continue;
      for (let y = o.y; y < o.y + (o.h ?? 1); y++) for (let x = o.x; x < o.x + (o.w ?? 1); x++) trig.add(key(x, y));
    }
    const r = reach(MITSUKE, [entry(MITSUKE, 'from_trial')], flags, env, trig);
    expect(r.has(key(...entry(MITSUKE, 'from_sea')))).toBe(false);
    expect([...r].every((k) => Number(k.split(',')[1]) < TRIAL_GATE.y)).toBe(true);
  });

  it('おとぎの にわ: おはなしの とおりに あるけば 3 つの にわを ぬけて オトギへ。はずれると もどされる', () => {
    const r = reach(TRIAL_MITSUKE, [entry(TRIAL_MITSUKE, 'from_town')], {}, env);
    expect(touches(r, OTOGI.x, OTOGI.y)).toBe(true);
    for (const g of GAPS) expect(r.has(key(g.x, g.y))).toBe(true);
    // いけがきの 列は すきま 1 マスだけ（弟子の 目の まえを かならず とおる）
    const m = md(TRIAL_MITSUKE);
    GAPS.forEach((g, i) => {
      const d = DISCIPLES[i];
      expect(d.y).toBe(g.y);
      expect(d.x + (d.facing === 'right' ? 1 : -1)).toBe(g.x);
      const open = [...Array(m.w).keys()].filter((x) => !SOLID.has(tileAt(m, x, g.y)));
      expect(open.sort((a, b) => a - b)).toEqual([g.x, d.x].sort((a, b) => a - b));
    });
    GARDENS.forEach((_gd, i) => {
      const f = TRIAL_MITSUKE.fogs![i];
      expect(f.slack).toBe(0);
      expect(f.needle).toBeUndefined();
      const route = fogRoute(f);
      // 道の おわりは すきまの すぐ した
      expect(route.at(-1)).toEqual([GAPS[i].x, GAPS[i].y + 1]);
      // 道を 1 マス はずれると まよう
      const [x, y] = route[2];
      expect(fogLost(f, x, y - 1) || fogLost(f, x, y + 1)).toBe(true);
    });
  });
});

describe('ミシラズの トレーナー・できごと・登録', () => {
  const lv = (id: string, tier: number) => Math.max(...TRAINERS[id].tiers![tier].map((m) => m.level));
  const n = (id: string, tier: number) => TRAINERS[id].tiers![tier].length;

  it('オトギ: 段 6 は 5 匹 エース 64、段 7 は 6 匹 エース 70。弟子は オトギより ひくい', () => {
    expect([lv('mh_leader_otogi', 6), lv('mh_leader_otogi', 7)]).toEqual([64, 70]);
    expect([n('mh_leader_otogi', 6), n('mh_leader_otogi', 7)]).toEqual([5, 6]);
    for (const id of ['mh_tr_mitsuke_1', 'mh_tr_mitsuke_2', 'mh_tr_mitsuke_3']) {
      expect(lv(id, 6)).toBeLessThan(lv(id, 7));
      expect(lv(id, 7)).toBeLessThan(lv('mh_leader_otogi', 7));
    }
    expect(TRAINERS.mh_leader_otogi.bgm).toBe('mh_leader_battle');
    expect(TRAINERS.mh_leader_otogi.face).toBeTruthy();
  });

  it('ニジミ: エース 63 / 68。タッグ（できごと 7）は ふたりぐみ で ハコベ（hakobe_tag3）と くむ', () => {
    expect([lv('mh_admin_nijimi_mi', 6), lv('mh_admin_nijimi_mi', 7)]).toEqual([63, 68]);
    expect(TRAINERS.mh_admin_nijimi_mi.bgm).toBe('mh_admin_battle');
    expect(TRAINERS.mh_tag_mishirazu.format).toBe('double');
    // 第3幕の タッグは 2 つめの できごと（ふやす まえの 数が 7。あまのふちと おなじ きまり）
    expect(ACT3_TAG_INC).toBe(7);
    expect(MI.tagAct3).toBe('mh_mi_tag_done');
    const p = PARTNERS.hakobe_tag3;
    expect(p).toBeTruthy();
    expect(Object.keys(p.tiers ?? {}).map(Number).sort()).toEqual([6, 7]);
  });

  it('うみの トレーナーは 8 人 + ふたりぐみ（55〜61）', () => {
    const ids = (MISHIRAZU_AREA.maps.flatMap((m) => m.objects ?? []))
      .filter((o) => o.kind === 'trainer').map((o) => (o as { trainer: string }).trainer);
    const singles = [...new Set(ids.filter((id) => /^mh_mi_t_/.test(id)))];
    expect(singles.length).toBe(8);
    for (const id of singles) {
      const top = Math.max(...TRAINERS[id].party!.map((m) => m.level));
      expect(top, id).toBeGreaterThanOrEqual(55);
      expect(top, id).toBeLessThanOrEqual(61);
    }
    expect(ids.filter((id) => id === 'mh_mi_d_kyoudai').length).toBe(2);
    expect(TRAINERS.mh_mi_d_kyoudai.format).toBe('double');
  });

  it('むらの よりあい: えらび（ぜんぶ・てんせん・よはく）と 証・わざの まきもの', () => {
    expect(VAR_CHOICE).toBe('mh_mitsuke_choice');
    expect(CHOICE).toEqual({ all: 0, dotted: 1, blank: 2 });
    expect(BADGE_OTOGI).toBe('mb_otogi');
    expect(ITEMS.tm_fairy?.tmMove).toBe('yumeiro_hikari');
    expect(TOOL_FLAGS.act3Beacon).toBe('mh_act3_beacon_called');
  });

  it('登録: 区域・マップ・ノロシへの つながり', () => {
    expect(MIHATE_AREAS.some((a) => a.id === 'mishirazu')).toBe(true);
    for (const def of MISHIRAZU_AREA.maps) expect(MIHATE_MAPS.some((m) => m.id === def.id), def.id).toBe(true);
    expect(MISHIRAZU.entries?.from_noroshi).toEqual({ x: PIER.x, y: PIER.y, facing: 'left' });
    const toNoroshi = MISHIRAZU.warps!.filter((w) => w.to === 'noroshi');
    expect(toNoroshi.length).toBe(3);
    for (const w of toNoroshi) expect(w.entry).toBe('from_mishirazu');
    expect(MISHIRAZU.theme).toBe('fog_sea');
    expect(MISHIRAZU.rows.length).toBe(96);
    expect(MISHIRAZU.rows[0].length).toBe(112);
  });
});
