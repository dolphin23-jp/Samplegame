/**
 * クリア後 A（src/world/mihate/postgame/。docs/v2/STORY.md §5.7 Z1〜Z3、WORLD.md §4.16）の 点検。
 * - フラグの 順と しきい: mh_game_clear → ゆるしぶみ（mh_kuuro_pass）→ 雲の通い路 → 門番（mh_gatekeeper_done）→ そらの みなと
 *   （mh_soratsugi_arrived）。まえの フラグが ないと さきへ とどかない
 * - あたらしい マップは どれも 入口から 出口・人・道具に とどき、どこに 立っても 出口へ もどれる（どの 時間・天気でも）
 * - ミハテへ いつでも かえれる（雲の通い路を もどる・そらの ふね）
 * - 門番は にげても まけても フラグが 立たず、もう 1 ど いどめる。ためしの 戦いは つかまえられない（noCatch）
 * - そらの おうじゃ・しれんの ぬしは 体験版の セーブが あれば その 名前と 手持ち、無ければ きまった 名前と 手持ち
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { throwBall } from '../src/battle/engine/actions';
import { Battle } from '../src/battle/engine/battle';
import { ITEMS } from '../src/data/items';
import { TIMES_OF_DAY, type TimeOfDay } from '../src/game/clock';
import { createMonster } from '../src/game/monster';
import { currentGoals } from '../src/game/quests';
import { glideFrom } from '../src/game/tools';
import { ukiiwaRideFrom } from '../src/game/ukiiwa';
import type { WeatherKind, WorldEnv } from '../src/game/weather';
import { doorOf, parseMap, present, staticBlocked, tileAt, type MapData } from '../src/overworld/map';
import { T } from '../src/overworld/tiles';
import { newSave, setSaveStore, writeSave, type Facing, type SaveData } from '../src/save/save';
import { memoryStore } from '../src/save/store';
import { MIHATE_AREAS, MIHATE_MAPS } from '../src/world/mihate';
import { amanosekiRestScript, gateScript, kuuroPassScript, skyShipScript, towerShipScript } from '../src/world/mihate/postgame/events';
import { LM, PG } from '../src/world/mihate/postgame/flags';
import { POSTGAME_AREA, POSTGAME_GOALS } from '../src/world/mihate/postgame/index';
import { GATE_EXIT, KAYOIJI_GATE, KUMO_KAYOIJI, NORTH, SOUTH } from '../src/world/mihate/postgame/kayoiji';
import { SORATSUGI_MAPS } from '../src/world/mihate/postgame/soratsugi';
import {
  DEFAULT_FRIEND_NAME, DEFAULT_OUJA_NAME, friendFromSave, OUJA_FALLBACK_PARTY, oujaFromSave, oujaLevel, pickTrialSave, readTrialSave,
} from '../src/world/mihate/postgame/trialSave';
import { KAYOIJI_EXIT, TENSOKU_TOP } from '../src/world/mihate/tensoku/floors';
import { TE } from '../src/world/mihate/tensoku/flags';
import { TRAINERS } from '../src/world/trainers';
import type { MapDef, Script, ScriptCtx } from '../src/world/types';

type Pt = [number, number];
type Flags = Record<string, boolean>;
const key = (x: number, y: number) => `${x},${y}`;
const unkey = (k: string): Pt => k.split(',').map(Number) as Pt;
const FACINGS: Facing[] = ['up', 'down', 'left', 'right'];
const DIR: Record<Facing, Pt> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const WEATHERS: WeatherKind[] = ['clear', 'storm', 'fog'];
const byId = new Map(MIHATE_MAPS.map((m) => [m.id, m]));
const map = (id: string) => byId.get(id)!;
const on = (...fs: string[]): Flags => Object.fromEntries(fs.map((f) => [f, true]));
const env = (time: TimeOfDay, weather: WeatherKind = 'clear'): WorldEnv => ({ time, weather });

/** うごき方の しらべ（歩く・滑空・うきいわ。人も ふさぐ） */
class Walker {
  readonly m: MapData;
  private people = new Set<string>();
  constructor(readonly def: MapDef, readonly flags: Flags, readonly env: WorldEnv) {
    this.m = parseMap(def);
    for (const o of def.objects ?? []) {
      if ((o.kind === 'npc' || o.kind === 'trainer') && present(o, flags, env)) this.people.add(key(o.x, o.y));
    }
  }
  blocked(x: number, y: number): boolean {
    return staticBlocked(this.m, x, y, this.flags) || this.people.has(key(x, y));
  }
  moves(x: number, y: number): Pt[] {
    const out: Pt[] = [];
    for (const f of FACINGS) {
      const ride = ukiiwaRideFrom(this.def, x, y, f, this.env.time);
      if (ride) { if (!this.blocked(ride.tx, ride.ty)) out.push([ride.tx, ride.ty]); continue; }
      const [dx, dy] = DIR[f];
      if (!this.blocked(x + dx, y + dy)) out.push([x + dx, y + dy]);
    }
    if (tileAt(this.m, x, y) === T.GLIDE) {
      for (const f of FACINGS) {
        const gl = glideFrom(this.def, x, y, f, this.env, this.flags);
        if (gl && !this.blocked(gl.tx, gl.ty)) out.push([gl.tx, gl.ty]);
      }
    }
    return out;
  }
  reach(starts: Pt[]): Set<string> {
    const seen = new Set(starts.map(([x, y]) => key(x, y)));
    const q = [...starts];
    for (let i = 0; i < q.length; i++) {
      for (const [nx, ny] of this.moves(q[i][0], q[i][1])) {
        const k = key(nx, ny);
        if (seen.has(k)) continue;
        seen.add(k);
        q.push([nx, ny]);
      }
    }
    return seen;
  }
  /** goals の どれかへ 行ける マス（extra も ふくめる） */
  canReach(goals: Pt[], extra: Iterable<string> = []): Set<string> {
    const back = new Map<string, string[]>();
    const nodes = new Set<string>(extra);
    for (let y = 0; y < this.m.h; y++) for (let x = 0; x < this.m.w; x++) if (!this.blocked(x, y)) nodes.add(key(x, y));
    for (const k of nodes) {
      const [x, y] = unkey(k);
      for (const [nx, ny] of this.moves(x, y)) {
        const nk = key(nx, ny);
        if (!back.has(nk)) back.set(nk, []);
        back.get(nk)!.push(k);
      }
    }
    const seen = new Set(goals.map(([x, y]) => key(x, y)));
    const q = [...seen];
    for (let i = 0; i < q.length; i++) {
      for (const p of back.get(q[i]) ?? []) {
        if (seen.has(p)) continue;
        seen.add(p);
        q.push(p);
      }
    }
    return seen;
  }
}
const touches = (r: Set<string>, x: number, y: number, w = 1, h = 1) => {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
    if (r.has(key(i, j)) || [[i, j - 1], [i, j + 1], [i - 1, j], [i + 1, j]].some(([a, b]) => r.has(key(a, b)))) return true;
  }
  return false;
};
/** カウンターごしに 話せる（となりが カウンターで、その さきに とどく。overworld/pathfind.ts の adjacentGoals） */
const acrossCounter = (def: MapDef, r: Set<string>, x: number, y: number) => {
  const m = parseMap(def);
  return [[0, -1], [0, 1], [-1, 0], [1, 0]].some(([dx, dy]) => tileAt(m, x + dx, y + dy) === T.COUNTER && r.has(key(x + dx * 2, y + dy * 2)));
};
const entriesOf = (def: MapDef): Pt[] => Object.values(def.entries ?? {}).map((e) => [e.x, e.y]);
const warpTiles = (def: MapDef): Pt[] => (def.warps ?? []).map((w) => [w.x, w.y]);
const doors = (def: MapDef, flags: Flags): Pt[] =>
  (def.objects ?? []).flatMap((o) => (o.kind === 'building' && o.to && present(o, flags, env('day')) ? [doorOf(o)] : []));

/** クリアした ところの フラグ（物語の すすみぐあい） */
const CLEAR = on(TE.kizamiDone, TE.gameClear);
const PASS = { ...CLEAR, ...on(PG.kuuroPass) };
const DONE = { ...PASS, ...on(PG.gateTrial, PG.gatekeeperDone) };
const ARRIVED = { ...DONE, ...on(PG.soratsugiArrived) };

// ------------------------------------------------------------ にせの ScriptCtx
interface Fake { s: ScriptCtx; flags: Flags; log: string[]; wilds: { sp: string; opts: Record<string, unknown> }[] }
function fake(init: Flags = {}, o: { wild?: ('win' | 'caught' | 'run' | 'lose')[]; yes?: boolean; choose?: number } = {}): Fake {
  const flags: Flags = { ...init };
  const log: string[] = [];
  const wilds: Fake['wilds'] = [];
  const results = [...(o.wild ?? [])];
  const impl: Partial<Record<keyof ScriptCtx, unknown>> = {
    flag: (f: string) => !!flags[f],
    set: (f: string, v = true) => { flags[f] = v; },
    yesno: async () => o.yes ?? true,
    choose: async () => o.choose ?? 0,
    give: async (it: string) => { log.push(`give:${it}`); },
    wild: async (sp: string, _lv: number, opts: Record<string, unknown> = {}) => { wilds.push({ sp, opts }); return results.shift() ?? 'caught'; },
    warp: async (m: string, x: number, y: number) => { log.push(`warp:${m}:${x},${y}`); },
    heal: async () => { log.push('heal'); },
    landmark: async () => false,
    hide: (id: string) => { log.push(`hide:${id}`); },
    move: async (id: string, p: string) => { log.push(`move:${id}:${p}`); },
    pos: () => ({ x: 0, y: 0, facing: 'up', map: 'x' }),
  };
  const s = new Proxy(impl, {
    get: (t, k: string) => (k in t ? t[k as keyof ScriptCtx] : (..._a: unknown[]) => Promise.resolve(undefined)),
  }) as unknown as ScriptCtx;
  return { s, flags, log, wilds };
}
const run = async (f: Fake, sc: Script) => { await sc(f.s); };

// ------------------------------------------------------------ 登録・フラグ
describe('クリア後 A の 登録', () => {
  it('区域は 天測の塔の あと・フラグの 名前は STORY.md §5.7', () => {
    const ids = MIHATE_AREAS.map((a) => a.id);
    expect(ids.indexOf('postgame')).toBe(ids.indexOf('tensoku') + 1);
    expect(PG.kuuroPass).toBe('mh_kuuro_pass');
    expect(PG.gatekeeperDone).toBe('mh_gatekeeper_done');
    expect(PG.amanosekiCaught).toBe('mh_amanoseki_caught');
    expect(PG.soratsugiArrived).toBe('mh_soratsugi_arrived');
    expect(ITEMS.kuuro_pass?.pocket).toBe('key');
    expect(POSTGAME_AREA.landmarks).toEqual(Object.values(LM));
  });

  it('雲の通い路は 48×96・空路の門は 24×24（曲は mh_kayoiji）', () => {
    expect([KUMO_KAYOIJI.rows[0].length, KUMO_KAYOIJI.rows.length]).toEqual([48, 96]);
    expect([KAYOIJI_GATE.rows[0].length, KAYOIJI_GATE.rows.length]).toEqual([24, 24]);
    expect(KUMO_KAYOIJI.bgm).toBe('mh_kayoiji');
    expect(KUMO_KAYOIJI.theme).toBe('sky');
  });

  it('レベル: 野生 72〜80・トレーナー 72〜80', () => {
    const encs = [KUMO_KAYOIJI.encounters!, ...(KUMO_KAYOIJI.zones ?? []).map((z) => z.encounters)];
    for (const e of encs) for (const x of e.grass ?? []) {
      expect(x.min >= 72 && x.max <= 80, `${x.species} ${x.min}〜${x.max}`).toBe(true);
    }
    const ids = new Set(KUMO_KAYOIJI.objects!.flatMap((o) => (o.kind === 'trainer' ? [o.trainer] : [])));
    expect(ids.size).toBeGreaterThanOrEqual(5);
    for (const id of ids) for (const m of TRAINERS[id].party) expect(m.level >= 72 && m.level <= 80, `${id} ${m.species} ${m.level}`).toBe(true);
  });
});

describe('目あての 順', () => {
  const goalsAt = (flags: Flags) => {
    const save = newSave('mihate');
    save.flags = { ...flags };
    return currentGoals(POSTGAME_GOALS, { save }).map((g) => g.target);
  };
  it('クリア まえは なにも でない', () => expect(goalsAt({})).toEqual([]));
  it('クリア → いんちょう → 門 → みなと → けんきゅうじょ → おうじゃ', () => {
    expect(goalsAt(CLEAR)).toEqual(['motoi_institute_2f']);
    expect(goalsAt(PASS)).toEqual(['kayoiji_gate']);
    expect(goalsAt(DONE)).toEqual(['sora_no_minato']);
    expect(goalsAt(ARRIVED)).toEqual(['sg_amatsushima_lab']);
    expect(goalsAt({ ...ARRIVED, [PG.tsukumoMet]: true })).toEqual(['sg_sky_tower_top']);
    expect(goalsAt({ ...ARRIVED, [PG.tsukumoMet]: true, [PG.oujaWon]: true })).toEqual([]);
  });
});

// ------------------------------------------------------------ Z1
describe('Z1 くうろの ゆるしぶみ（モトイの いんちょうしつ）', () => {
  it('クリア まえの クガは わたさない', async () => {
    const f = fake(on(TE.kizamiDone));
    expect(await kuuroPassScript(f.s)).toBe(false);
    expect(f.flags[PG.kuuroPass]).toBeFalsy();
    expect(f.log).not.toContain('give:kuuro_pass');
  });
  it('クリアの あと 1 かいだけ わたす', async () => {
    const f = fake(CLEAR);
    expect(await kuuroPassScript(f.s)).toBe(true);
    expect(f.flags[PG.kuuroPass]).toBe(true);
    expect(f.log).toContain('give:kuuro_pass');
    expect(await kuuroPassScript(f.s)).toBe(false);
  });
  it('クガは いんちょうしつに いる', () => {
    const kuga = map('motoi_institute_2f').objects!.find((o) => o.kind === 'npc' && o.id === 'kuga');
    expect(kuga).toBeTruthy();
  });
});

// ------------------------------------------------------------ Z2
describe('てんそくぎの まの 北の 出口', () => {
  const from: Pt = [TENSOKU_TOP.entries!.from_5f.x, TENSOKU_TOP.entries!.from_5f.y];
  const exit: Pt = [KAYOIJI_EXIT.x, KAYOIJI_EXIT.y];
  it('ゆるしぶみ まで くもの かべで とどかない（クリアの あとでも）', () => {
    for (const flags of [{}, CLEAR]) expect(new Walker(TENSOKU_TOP, flags, env('day')).reach([from]).has(key(...exit))).toBe(false);
  });
  it('ゆるしぶみで 雲の通い路へ。もどると 下りの かいだんへ 行ける', () => {
    const w = new Walker(TENSOKU_TOP, PASS, env('day'));
    expect(w.reach([from]).has(key(...exit))).toBe(true);
    const back = TENSOKU_TOP.entries!.from_kayoiji;
    const down: Pt = [TENSOKU_TOP.warps![0].x, TENSOKU_TOP.warps![0].y];
    expect(w.reach([[back.x, back.y]]).has(key(...down))).toBe(true);
    const warp = TENSOKU_TOP.warps!.find((x) => x.to === 'kumo_kayoiji')!;
    expect(map('kumo_kayoiji').entries![warp.entry!]).toBeTruthy();
  });
  it('刻みの主の 列は いまも 最初の できごと', () => {
    expect(TENSOKU_TOP.objects!.find((o) => o.kind === 'trigger')!.hideIf).toBe(TE.kizamiDone);
  });
});

describe('雲の通い路（kumo_kayoiji）', () => {
  const def = KUMO_KAYOIJI;
  const from: Pt = [def.entries!.from_tower.x, def.entries!.from_tower.y];
  const exits = warpTiles(def);

  it('ひる・よる（うきいわが とまる）でも 歩きと 滑空で 門へ とどく', () => {
    for (const t of ['day', 'night'] as TimeOfDay[]) for (const wx of WEATHERS) {
      const r = new Walker(def, PASS, env(t, wx)).reach([from]);
      expect(r.has(key(NORTH.x, NORTH.y)), `${t} ${wx}`).toBe(true);
    }
  });

  it('どの 時間に どこに いても 出口へ もどれる（時間が かわっても とじこめられない）', () => {
    const all = new Set<string>();
    for (const t of TIMES_OF_DAY) for (const k of new Walker(def, PASS, env(t)).reach([from, [NORTH.x, NORTH.y + 1]])) all.add(k);
    for (const t of TIMES_OF_DAY) {
      const ok = new Walker(def, PASS, env(t)).canReach(exits, all);
      const stuck = [...all].filter((k) => !ok.has(k));
      expect(stuck, t).toEqual([]);
    }
  });

  it('人・道具・看板に とどく（くもの こじまは うきいわ）', () => {
    const all = new Set<string>();
    for (const t of TIMES_OF_DAY) for (const k of new Walker(def, PASS, env(t, 'storm')).reach([from])) all.add(k);
    for (const o of def.objects!) {
      if (o.kind === 'trigger') continue;
      expect(touches(all, o.x, o.y), `${o.kind} (${o.x},${o.y})`).toBe(true);
    }
  });

  it('南の 出口は てんそくぎの ま・北は 空路の門', () => {
    expect(def.warps!.find((w) => w.x === SOUTH.x && w.y === SOUTH.y)!.to).toBe('tensoku_top');
    expect(def.warps!.find((w) => w.x === NORTH.x && w.y === NORTH.y)!.to).toBe('kayoiji_gate');
    expect(def.glides!.length).toBeGreaterThanOrEqual(4);
    expect(def.updrafts!.length).toBeGreaterThanOrEqual(2);
  });
});

describe('空路の門（kayoiji_gate）', () => {
  const def = KAYOIJI_GATE;
  const from: Pt = [def.entries!.from_road.x, def.entries!.from_road.y];
  const north: Pt = [GATE_EXIT.x, GATE_EXIT.y - 1];
  const south = warpTiles(def).find(([x, y]) => !(x === north[0] && y === north[1]))!;

  it('門番に みとめられる まで 北へ とどかない（にげても まけても 列は のこる）', () => {
    for (const flags of [{}, PASS, { ...PASS, [PG.gateTrial]: true }]) {
      const r = new Walker(def, flags, env('day')).reach([from]);
      expect(r.has(key(...north))).toBe(false);
      expect(r.has(key(...south))).toBe(true);
    }
    const row = def.objects!.find((o) => o.kind === 'trigger')!;
    expect(row.hideIf).toBe(PG.gatekeeperDone);
  });

  it('みとめられたら 北の 出口へ。北から 来ても 南の 出口へ もどれる', () => {
    for (const flags of [DONE, { ...DONE, [PG.amanosekiCaught]: true }]) {
      const w = new Walker(def, flags, env('night'));
      expect(w.reach([from]).has(key(...north))).toBe(true);
      expect(w.reach([[GATE_EXIT.x, GATE_EXIT.y]]).has(key(...south))).toBe(true);
    }
  });
});

describe('門番アマノセキ（もう 1 ど いどめる）', () => {
  it('ためしは つかまえられない・にげられない（Lv80・本編の 伝説の 曲）', async () => {
    const f = fake(PASS, { wild: ['lose'] });
    await run(f, gateScript);
    expect(f.wilds[0]).toMatchObject({ sp: 'amanoseki', opts: { noCatch: true, noRun: true, legend: true, bgm: 'mh_legend_battle' } });
  });
  it('ためしで まけると なにも 立たない', async () => {
    const f = fake(PASS, { wild: ['lose'] });
    await run(f, gateScript);
    expect(f.flags[PG.gateTrial]).toBeFalsy();
    expect(f.flags[PG.gatekeeperDone]).toBeFalsy();
  });
  it('ためしに かって つかまえる 戦いで にげる・まける → 門は ひらかない。つぎは つかまえる 戦いから', async () => {
    const f = fake(PASS, { wild: ['win', 'run'] });
    await run(f, gateScript);
    expect(f.flags[PG.gateTrial]).toBe(true);
    expect(f.flags[PG.gatekeeperDone]).toBeFalsy();
    expect(f.log).toContain('move:player:d');
    expect(f.wilds[1].opts.noCatch).toBeFalsy();
    const g = fake(f.flags, { wild: ['lose'] });
    await run(g, gateScript);
    expect(g.wilds).toHaveLength(1);
    expect(g.flags[PG.gatekeeperDone]).toBeFalsy();
    const h = fake(g.flags, { wild: ['caught'] });
    await run(h, gateScript);
    expect(h.flags[PG.gatekeeperDone]).toBe(true);
    expect(h.flags[PG.amanosekiCaught]).toBe(true);
  });
  it('たおすと 門は ひらく。やすむ アマノセキは あとで つかまえられる', async () => {
    const f = fake(PASS, { wild: ['win', 'win'] });
    await run(f, gateScript);
    expect(f.flags[PG.gatekeeperDone]).toBe(true);
    expect(f.flags[PG.amanosekiCaught]).toBeFalsy();
    const rest = KAYOIJI_GATE.objects!.find((o) => o.kind === 'npc' && o.id === 'amanoseki_rest')!;
    expect(present(rest, f.flags, env('day'))).toBe(true);
    const g = fake(f.flags, { wild: ['run'] });
    await run(g, amanosekiRestScript);
    expect(g.flags[PG.amanosekiCaught]).toBeFalsy();
    const h = fake(f.flags, { wild: ['caught'] });
    await run(h, amanosekiRestScript);
    expect(h.flags[PG.amanosekiCaught]).toBe(true);
    expect(present(rest, h.flags, env('day'))).toBe(false);
  });
});

describe('noCatch（つかまえられない 野生の 戦い）', () => {
  it('ルーンカプセルでも つかまらない', () => {
    const mk = (noCatch: boolean) => {
      const b = new Battle({
        player: [createMonster('amanoseki', 80)], enemy: [createMonster('amanoseki', 80)], kind: 'wild', playerName: 'テスト', noCatch, rng: () => 0.5,
      });
      b.start();
      return b;
    };
    const a = mk(true);
    throwBall(a, 'rune_capsule');
    expect(a.caughtMon).toBeFalsy();
    const b = mk(false);
    throwBall(b, 'rune_capsule');
    expect(b.caughtMon).toBeTruthy();
  });
});

// ------------------------------------------------------------ Z3
describe('ソラツギ（何年も あと）の マップ', () => {
  const day = env('day');

  it('どの マップも 入口から 出口・人・道具に とどき、どこからでも 出口へ もどれる', () => {
    // バトル施設の バトルルームは 連戦の ときに スクリプトで はこばれる だけ（出口も ない）
    for (const def of [...SORATSUGI_MAPS, KAYOIJI_GATE].filter((d) => d.id !== 'sg_kazashirube_hall')) {
      const starts: Pt[] = entriesOf(def);
      for (const other of MIHATE_MAPS) {
        for (const w of other.warps ?? []) if (w.to === def.id) starts.push(w.entry ? [def.entries![w.entry].x, def.entries![w.entry].y] : [w.tx, w.ty]);
        for (const o of other.objects ?? []) if (o.kind === 'building' && o.to === def.id) starts.push([o.tx ?? 0, o.ty ?? 0]);
      }
      expect(starts.length, def.id).toBeGreaterThan(0);
      const w = new Walker(def, ARRIVED, day);
      const all = w.reach(starts);
      const exits = [...warpTiles(def), ...doors(def, ARRIVED)];
      for (const [x, y] of exits) expect(touches(all, x, y), `${def.id} 出口 (${x},${y})`).toBe(true);
      const ok = w.canReach(exits, all);
      expect([...all].filter((k) => !ok.has(k)), `${def.id} とじこめ`).toEqual([]);
      // いこいのいえ・よろずやの 人は カウンターごしに はなす（maps/common.ts）
      if (def.bgm === 'heal' || def.bgm === 'shop') continue;
      for (const o of def.objects ?? []) {
        if (o.kind === 'trigger' || o.kind === 'building' || (o.kind === 'item' && o.hidden)) continue;
        if (o.kind === 'decor' && !o.text && !o.script) continue;
        if (!present(o, ARRIVED, day)) continue;
        const [w, h] = o.kind === 'decor' ? [o.w ?? 1, o.h ?? 1] : [1, 1];
        expect(touches(all, o.x, o.y, w, h) || acrossCounter(def, all, o.x, o.y), `${def.id} ${o.kind} (${o.x},${o.y})`).toBe(true);
      }
    }
  });

  it('ソラツギへは 空路の門の 北の 出口からだけ 来る（ほかの ミハテの マップとは つながらない）・着くと mh_soratsugi_arrived', () => {
    const side = new Set(SORATSUGI_MAPS.map((m) => m.id));
    const into = MIHATE_MAPS.filter((m) => !side.has(m.id)).flatMap((m) => [
      ...(m.warps ?? []).filter((w) => side.has(w.to)).map(() => m.id),
      ...(m.objects ?? []).filter((o) => o.kind === 'building' && o.to && side.has(o.to)).map(() => m.id),
    ]);
    expect(new Set(into)).toEqual(new Set(['kayoiji_gate']));
    expect(map('sora_no_minato').onEnter).toBeTruthy();
  });

  it('体験版の マップは そのまま（id は べつ）', () => {
    for (const m of SORATSUGI_MAPS) expect(m.id === 'sora_no_minato' || m.id.startsWith('sg_'), m.id).toBe(true);
  });
});

describe('ミハテへ かえる', () => {
  it('そらの ふね: モトイ・てんそくぎの ま（どちらも 立てる 所）', async () => {
    for (const [i, target] of [[0, 'motoi'], [1, 'tensoku_top']] as [number, string][]) {
      const f = fake(ARRIVED, { choose: i });
      await run(f, skyShipScript);
      const w = f.log.find((l) => l.startsWith('warp:'))!;
      const [, m, xy] = w.split(':');
      expect(m).toBe(target);
      const [x, y] = xy.split(',').map(Number);
      expect(staticBlocked(parseMap(map(m)), x, y, ARRIVED), w).toBe(false);
    }
    const f = fake(ARRIVED, { choose: 2 });
    await run(f, skyShipScript);
    expect(f.log.some((l) => l.startsWith('warp:'))).toBe(false);
  });

  it('てんそくぎの まの ふなのりは みなとに 着いて から。みなとの 着く 所は 立てる', async () => {
    const sailor = TENSOKU_TOP.objects!.find((o) => o.kind === 'npc' && o.script === towerShipScript)!;
    expect(present(sailor, DONE, env('day'))).toBe(false);
    expect(present(sailor, ARRIVED, env('day'))).toBe(true);
    const f = fake(ARRIVED);
    await run(f, towerShipScript);
    const [, m, xy] = f.log.find((l) => l.startsWith('warp:'))!.split(':');
    const [x, y] = xy.split(',').map(Number);
    expect(m).toBe('sora_no_minato');
    expect(staticBlocked(parseMap(map(m)), x, y, ARRIVED)).toBe(false);
  });

  it('雲の通い路を あるいて もどれる（みなと → 門 → 通い路 → てんそくぎの ま）', () => {
    const chain = ['sora_no_minato', 'kayoiji_gate', 'kumo_kayoiji', 'tensoku_top'];
    for (let i = 0; i + 1 < chain.length; i++) {
      expect(map(chain[i]).warps!.some((w) => w.to === chain[i + 1]), `${chain[i]} → ${chain[i + 1]}`).toBe(true);
    }
  });
});

// ------------------------------------------------------------ そらの おうじゃ・しれんの ぬし
function trialSave(o: Partial<SaveData> = {}): SaveData {
  const s = newSave('soratsugi');
  s.savedAt = '2026-01-01T00:00:00.000Z';
  s.started = true;
  Object.assign(s, o);
  return s;
}

describe('体験版の セーブ（そらの おうじゃ・しれんの ぬし）', () => {
  it('セーブが ない とき: ソラ と きまった 手持ち・おさななじみは カイ', () => {
    const d = oujaFromSave(null);
    expect(d.name).toBe(DEFAULT_OUJA_NAME);
    expect(d.party.map((m) => m.species)).toEqual(OUJA_FALLBACK_PARTY.map((m) => m.species));
    expect(d.party.every((m) => m.level >= 82)).toBe(true);
    const fr = friendFromSave(null);
    expect(fr.name).toBe(DEFAULT_FRIEND_NAME);
    expect(fr.party.length).toBe(6);
    // 静かな 型も トレーナー表に ある（絵・曲・種族の 素材を あつめる ため）
    expect(TRAINERS.mh_pg_ouja).toBeTruthy();
    for (const k of ['a', 'b', 'c']) expect(TRAINERS[`mh_pg_friend_${k}`]).toBeTruthy();
  });

  it('セーブが ある とき: 主人公の 名前と 手持ち（タマゴは のぞく・レベルは 82〜90）', () => {
    const egg = createMonster('ponha', 1);
    egg.egg = { steps: 100 };
    const save = trialSave({
      name: 'ミソラ', rival: 'ハルト', vars: { starter: 2 },
      party: [createMonster('narukamo', 70), egg, createMonster('amakakeru', 85)],
    });
    const d = oujaFromSave(save);
    expect(d.name).toBe('ミソラ');
    expect(d.party.map((m) => [m.species, m.level])).toEqual([['narukamo', 82], ['amakakeru', 90]]);
    expect(d.party[0].moves?.length).toBeGreaterThan(0);
    const fr = friendFromSave(save);
    expect(fr.name).toBe('ハルト');
    expect(fr.id).toBe('mh_pg_friend_c');
    expect(oujaLevel(40)).toBe(82);
    expect(oujaLevel(75)).toBe(87);
  });

  it('えらぶ じゅん: 体験版だけ・クリアした もの → 証の 多い もの → あたらしい もの', () => {
    const mihate = newSave('mihate');
    mihate.savedAt = '2026-03-01T00:00:00.000Z';
    mihate.started = true;
    expect(pickTrialSave([null, mihate])).toBeNull();
    const a = trialSave({ name: 'A', badges: ['b1', 'b2'], savedAt: '2026-02-01T00:00:00.000Z' });
    const b = trialSave({ name: 'B', badges: ['b1'], savedAt: '2026-03-01T00:00:00.000Z' });
    const c = trialSave({ name: 'C', badges: [], flags: { game_clear: true }, savedAt: '2025-01-01T00:00:00.000Z' });
    expect(pickTrialSave([a, b, mihate])!.name).toBe('A');
    expect(pickTrialSave([a, b, c])!.name).toBe('C');
    const fresh = newSave('soratsugi');
    expect(pickTrialSave([fresh])).toBeNull();
  });

  describe('スロットから よむ（よむ だけ）', () => {
    beforeEach(() => setSaveStore(memoryStore()));
    it('体験版の セーブが なければ null（おうじゃは きまった 手持ち）', async () => {
      expect(await readTrialSave()).toBeNull();
      const m = newSave('mihate');
      m.started = true;
      await writeSave(m, 1);
      expect(await readTrialSave()).toBeNull();
      expect(oujaFromSave(await readTrialSave()).name).toBe(DEFAULT_OUJA_NAME);
    });
    it('どれかの スロットに 体験版が あれば その 名前', async () => {
      const m = newSave('mihate');
      m.started = true;
      await writeSave(m, 1);
      const t = trialSave({ name: 'ツバサ', party: [createMonster('hibanagiri', 60)] });
      await writeSave(t, 3);
      const got = await readTrialSave();
      expect(got?.name).toBe('ツバサ');
      expect(oujaFromSave(got).party[0]).toMatchObject({ species: 'hibanagiri', level: 82 });
    });
  });
});
