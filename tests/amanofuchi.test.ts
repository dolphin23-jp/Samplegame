/**
 * ミハテ 第3幕 東 あまのふち（src/world/mihate/amanofuchi/）の 点検。
 * - 上昇気流（MapDef.updrafts の when・flag）と うきいわ（game/ukiiwa.ts）の きまり
 * - あまのふち: 歩き・段差・つた・滑空・うきいわで うごく。どの 時間に 入っても、時間が かわっても 出口へ もどれる
 *   （うきいわで わたった 先で 岩が とまっても とじこめられない）。物語で 通る 所は ひる・よる どちらでも 行ける
 * - 着地点は いつも 歩ける・てんの いただき・きりぶえの やぐら・イタダキむら の つながり
 * - かぜのぼりの どうじょう: 弟子に かつと のぼりかぜが ふき、トウゲまで とどく。どの 台からも 出口へ もどれる
 */
import { describe, expect, it } from 'vitest';
import { TIMES_OF_DAY, type TimeOfDay } from '../src/game/clock';
import { glideFrom, TOOL, vineTop } from '../src/game/tools';
import {
  UKIIWA_FLOW, ukiiwaBoard, ukiiwaCount, ukiiwaDockAt, ukiiwaFlow, ukiiwaLaneAt, ukiiwaRideFrom, ukiiwaRocks,
} from '../src/game/ukiiwa';
import type { WeatherKind, WorldEnv } from '../src/game/weather';
import { doorOf, parseMap, present, staticBlocked, tileAt, type MapData } from '../src/overworld/map';
import { T } from '../src/overworld/tiles';
import type { Facing } from '../src/save/save';
import { ITEMS } from '../src/data/items';
import { MIHATE_AREAS } from '../src/world/mihate';
import { AMANOFUCHI_AREA } from '../src/world/mihate/amanofuchi';
import {
  AMANOFUCHI, COURSE_FLAG, GLIDES, LAND, LANES, PAD_COURSE, PAD_WH, SOYO, STONE1, STONE2, TOWER_DOOR, UPDRAFTS,
} from '../src/world/mihate/amanofuchi/field';
import { AM, BADGE_ITADAKI } from '../src/world/mihate/amanofuchi/flags';
import { AMANOFUCHI_PEAK, PEAK_STONE, PEAK_TOP } from '../src/world/mihate/amanofuchi/peak';
import { KIRIBUE_TOWER, STAIRS } from '../src/world/mihate/amanofuchi/tower';
import { ISLES, TRIAL_GLIDES, TRIAL_ITADAKI, TRIAL_TOUGE } from '../src/world/mihate/amanofuchi/trial';
import { IT_GATE, ITADAKI } from '../src/world/mihate/amanofuchi/village';
import { TRAINERS } from '../src/world/trainers';
import type { MapDef, UkiiwaDef } from '../src/world/types';

type Pt = [number, number];
type Flags = Record<string, boolean>;
const key = (x: number, y: number) => `${x},${y}`;
const unkey = (k: string): Pt => k.split(',').map(Number) as Pt;
const FACINGS: Facing[] = ['up', 'down', 'left', 'right'];
const DIR: Record<Facing, Pt> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const WEATHERS: WeatherKind[] = ['clear', 'storm', 'fog'];

/** うごき方の しらべ（その 時間・天気・フラグで。人も ふさぐ） */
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
  /** (x, y) から 1 回で 行ける 所（歩く・段差・つた・滑空・うきいわ） */
  moves(x: number, y: number): Pt[] {
    const out: Pt[] = [];
    const t = (a: number, b: number) => tileAt(this.m, a, b);
    for (const f of FACINGS) {
      const [dx, dy] = DIR[f];
      const nx = x + dx;
      const ny = y + dy;
      const ride = ukiiwaRideFrom(this.def, x, y, f, this.env.time);
      if (ride) { if (!this.blocked(ride.tx, ride.ty)) out.push([ride.tx, ride.ty]); continue; }
      const nt = t(nx, ny);
      if (nt === T.LEDGE) {
        if (f === 'down' && !this.blocked(nx, ny + 1)) out.push([nx, ny + 1]);
        continue;
      }
      if (nt === T.VINE) {
        // よじのぼりの 道具は 第2幕で もらう
        const top = f === 'up' ? vineTop(t, x, y) : null;
        if (top && !this.blocked(top.x, top.y)) out.push([top.x, top.y]);
        continue;
      }
      if (!this.blocked(nx, ny)) out.push([nx, ny]);
    }
    if (t(x, y) === T.GLIDE) {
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
  /** goals の どれかへ 行ける マス（extra も 出発点に ふくめる） */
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

const env = (time: TimeOfDay, weather: WeatherKind = 'clear'): WorldEnv => ({ time, weather });
const touches = (r: Set<string>, x: number, y: number) => [[x, y - 1], [x, y + 1], [x - 1, y], [x + 1, y]].some(([a, b]) => r.has(key(a, b)));
const entriesOf = (def: MapDef): Pt[] => Object.values(def.entries ?? {}).map((e) => [e.x, e.y]);
const warpTiles = (def: MapDef): Pt[] => (def.warps ?? []).map((w) => [w.x, w.y]);
function doors(def: MapDef, flags: Flags): Pt[] {
  return (def.objects ?? []).flatMap((o) => (o.kind === 'building' && present(o, flags, env('day')) ? [doorOf(o)] : []));
}
const inBox = (b: { x: number; y: number; w: number; h: number }, [x, y]: Pt) => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h;

/** あまのふちの 出口（西・むら・いただき。子どもを たすけた あとは やぐら） */
function fieldExits(flags: Flags): Pt[] {
  const out = warpTiles(AMANOFUCHI);
  if (flags[AM.childSaved]) out.push([TOWER_DOOR.x, TOWER_DOOR.y]);
  return out;
}
/** 物語の すすみぐあい */
const STAGES: Record<string, Flags> = {
  arrive: {},
  met: { [AM.arrive]: true, [AM.met]: true, [AM.asked]: true },
  saved: { [AM.arrive]: true, [AM.met]: true, [AM.childSaved]: true },
  after: { [AM.arrive]: true, [AM.met]: true, [AM.childSaved]: true, [AM.kasureBeaten]: true, [AM.towerBroken]: true, [AM.st1]: true },
};

// ------------------------------------------------------------ しくみ
describe('上昇気流（MapDef.updrafts）', () => {
  const base: MapDef = {
    id: 'draft_test', name: 'て', theme: 'highland', bgm: 'mh_highland', rows: ['G.........', '..........'],
    glides: [{ x: 0, y: 0, facing: 'right', tx: 3, ty: 0 }],
  };
  it('気流が なければ GlideDef の 着地点', () => {
    expect(glideFrom(base, 0, 0, 'right')).toEqual({ tx: 3, ty: 0, dist: 3, lifts: 0 });
  });
  it('気流の 四角を とおると lift マス のびる（1 つの 気流は 1 回だけ）', () => {
    const def = { ...base, updrafts: [{ x: 2, y: 0, w: 2, h: 1, lift: 4 }] };
    expect(glideFrom(def, 0, 0, 'right')).toEqual({ tx: 7, ty: 0, dist: 7, lifts: 1 });
  });
  it('when の ある 気流は その 時間・天気だけ。env が なければ ふかない', () => {
    const def = { ...base, updrafts: [{ x: 2, y: 0, w: 1, h: 1, lift: 2, when: { time: ['morning'] as TimeOfDay[] } }] };
    expect(glideFrom(def, 0, 0, 'right')!.tx).toBe(3);
    expect(glideFrom(def, 0, 0, 'right', env('night'))!.tx).toBe(3);
    expect(glideFrom(def, 0, 0, 'right', env('morning'))!.tx).toBe(5);
  });
  it('flag の ある 気流は その フラグが ある ときだけ', () => {
    const def = { ...base, updrafts: [{ x: 1, y: 0, w: 1, h: 1, lift: 3, flag: 'f' }] };
    expect(glideFrom(def, 0, 0, 'right', env('day'))!.tx).toBe(3);
    expect(glideFrom(def, 0, 0, 'right', env('day'), { f: true })!.tx).toBe(6);
  });
});

describe('うきいわ（game/ukiiwa.ts）', () => {
  const u: UkiiwaDef = { y: 1, x0: 1, x1: 9 };
  const def: MapDef = { id: 'rock_test', name: 'て', theme: 'highland', bgm: 'mh_highland', rows: ['CCCCCCCCCCC', '.=CCCCCCC=.', 'CCCCCCCCCCC'], ukiiwa: [u] };
  it('あさ ひがし・ゆう にし。ひる・よるは とまる', () => {
    expect(UKIIWA_FLOW).toEqual({ morning: 'east', evening: 'west' });
    expect(ukiiwaFlow(u, 'morning')).toBe('east');
    expect(ukiiwaFlow(u, 'evening')).toBe('west');
    expect(ukiiwaFlow(u, 'day')).toBeNull();
    expect(ukiiwaFlow(u, 'night')).toBeNull();
    expect(ukiiwaFlow({ ...u, flow: { night: 'west' } }, 'night')).toBe('west');
  });
  it('乗り場と 線', () => {
    expect(ukiiwaDockAt(def, 1, 1)).toBe(u);
    expect(ukiiwaDockAt(def, 9, 1)).toBe(u);
    expect(ukiiwaDockAt(def, 5, 1)).toBeNull();
    expect(ukiiwaLaneAt(def, 5, 1)).toBe(u);
    expect(ukiiwaLaneAt(def, 1, 1)).toBeNull();
    expect(ukiiwaBoard(u, 'morning')).toEqual({ x: 1, y: 1 });
    expect(ukiiwaBoard(u, 'evening')).toEqual({ x: 9, y: 1 });
    expect(ukiiwaBoard(u, 'day')).toBeNull();
  });
  it('流れて くる がわの 乗り場から 流れの 向きへ 歩くと 乗れる', () => {
    expect(ukiiwaRideFrom(def, 1, 1, 'right', 'morning')).toMatchObject({ tx: 9, ty: 1, dist: 8 });
    expect(ukiiwaRideFrom(def, 9, 1, 'left', 'morning')).toBeNull();
    expect(ukiiwaRideFrom(def, 9, 1, 'left', 'evening')).toMatchObject({ tx: 1, ty: 1, dist: 8 });
    expect(ukiiwaRideFrom(def, 1, 1, 'right', 'evening')).toBeNull();
    for (const t of ['day', 'night'] as TimeOfDay[]) {
      expect(ukiiwaRideFrom(def, 1, 1, 'right', t)).toBeNull();
      expect(ukiiwaRideFrom(def, 9, 1, 'left', t)).toBeNull();
    }
  });
  it('岩の 絵: 流れる ときは 乗り場の となりに 1 つ 待つ。とまると 乗り場に とどかない', () => {
    expect(ukiiwaCount(u)).toBe(1);
    expect(ukiiwaCount({ y: 0, x0: 0, x1: 30 })).toBe(4);
    const east = ukiiwaRocks(u, 'morning', 0);
    expect(east[0]).toEqual({ x: u.x0 + 1, first: true });
    expect(ukiiwaRocks(u, 'evening', 0)[0]).toEqual({ x: u.x1 - 1, first: true });
    const long: UkiiwaDef = { y: 0, x0: 0, x1: 20 };
    for (const t of ['day', 'night'] as TimeOfDay[]) {
      for (const r of ukiiwaRocks(long, t, 123)) {
        expect(r.x).toBeGreaterThan(long.x0 + 1);
        expect(r.x).toBeLessThan(long.x1 - 1);
      }
    }
    for (let f = 0; f < 600; f += 37) {
      for (const r of ukiiwaRocks(long, 'morning', f)) {
        expect(r.x).toBeGreaterThan(long.x0);
        expect(r.x).toBeLessThan(long.x1);
      }
    }
  });
});

// ------------------------------------------------------------ あまのふち
describe('あまのふち（96×88）', () => {
  it('うきいわの 乗り場は 歩ける 地面、線の 上は 雲', () => {
    const m = parseMap(AMANOFUCHI);
    for (const u of LANES) {
      expect(staticBlocked(m, u.x0, u.y, {}), `${u.x0},${u.y}`).toBe(false);
      expect(staticBlocked(m, u.x1, u.y, {}), `${u.x1},${u.y}`).toBe(false);
      for (let x = u.x0 + 1; x < u.x1; x++) {
        if (inBox(LAND.ISLET, [x, u.y])) continue;
        expect(tileAt(m, x, u.y), `${x},${u.y}`).toBe(T.CLOUD);
      }
    }
  });

  it('とびだし台の 着地点は どの 時間・天気でも 歩ける（どの 台も とぶ ことが できる）', () => {
    for (const time of TIMES_OF_DAY) {
      for (const weather of WEATHERS) {
        for (const flags of Object.values(STAGES)) {
          const w = new Walker(AMANOFUCHI, flags, env(time, weather));
          for (const g of GLIDES) {
            const gl = glideFrom(AMANOFUCHI, g.x, g.y, g.facing, env(time, weather), flags)!;
            expect(gl, `${g.x},${g.y}`).not.toBeNull();
            expect(w.blocked(gl.tx, gl.ty), `${g.x},${g.y} → ${gl.tx},${gl.ty} ${time}`).toBe(false);
          }
        }
      }
    }
  });

  it('上昇気流が ないと とどかない 台が ある（気流の しくみを つかって いる）', () => {
    const plain = { ...AMANOFUCHI, updrafts: [] };
    const m = parseMap(AMANOFUCHI);
    for (const pad of [PAD_WH, PAD_COURSE]) {
      const g = GLIDES.find((v) => v.x === pad.x && v.y === pad.y)!;
      const gl = glideFrom(plain, g.x, g.y, g.facing)!;
      expect(staticBlocked(m, gl.tx, gl.ty, {}), `${pad.x},${pad.y}`).toBe(true);
    }
    expect(UPDRAFTS.every((u) => !u.when && !u.flag)).toBe(true);
  });

  it('物語で 通る 所は ひる・よる・あさ・ゆう どの 時間でも ノロシの 入口から 行ける', () => {
    const start: Pt = [AMANOFUCHI.entries!.from_noroshi.x, AMANOFUCHI.entries!.from_noroshi.y];
    for (const time of TIMES_OF_DAY) {
      const pre = new Walker(AMANOFUCHI, STAGES.met, env(time)).reach([start]);
      // むら・ソヨ（ながされた うきいわ）・しるべいし 2・まと・ながめ・いただき
      const v = AMANOFUCHI.warps!.find((w) => w.to === 'itadaki')!;
      expect(pre.has(key(v.x, v.y)), `むら ${time}`).toBe(true);
      expect(touches(pre, SOYO.x, SOYO.y), `ソヨ ${time}`).toBe(true);
      expect(touches(pre, STONE2.x, STONE2.y), `しるべいし2 ${time}`).toBe(true);
      expect(touches(pre, COURSE_FLAG.x, COURSE_FLAG.y), `まと ${time}`).toBe(true);
      expect(pre.has(key(54, 45)), `ながめ ${time}`).toBe(true);
      const p = AMANOFUCHI.warps!.find((w) => w.to === 'amanofuchi_peak')!;
      expect(pre.has(key(p.x, p.y)), `いただき ${time}`).toBe(true);
      // 子どもを たすけた あと: やぐらの とびら・しるべいし 1
      const post = new Walker(AMANOFUCHI, STAGES.saved, env(time)).reach([start]);
      expect(post.has(key(TOWER_DOOR.x, TOWER_DOOR.y + 1)), `やぐら ${time}`).toBe(true);
      expect(touches(post, STONE1.x, STONE1.y), `しるべいし1 ${time}`).toBe(true);
    }
  });

  it('トレーナー・はた・道具は どれも ひる・よる どちらでも 行ける（くもの いけの こじまは うきいわが 流れる あさ・ゆう）', () => {
    const start: Pt = [AMANOFUCHI.entries!.from_noroshi.x, AMANOFUCHI.entries!.from_noroshi.y];
    for (const time of TIMES_OF_DAY) {
      const r = new Walker(AMANOFUCHI, STAGES.after, env(time)).reach([start]);
      const moving = !!UKIIWA_FLOW[time];
      for (const o of AMANOFUCHI.objects ?? []) {
        if (o.kind !== 'trainer' && o.kind !== 'item' && !(o.kind === 'decor' && o.script)) continue;
        if (!present(o, STAGES.after, env(time))) continue;
        if (inBox(LAND.ISLET, [o.x, o.y]) && !moving) continue;
        expect(touches(r, o.x, o.y) || r.has(key(o.x, o.y)), `${o.kind} ${o.x},${o.y} ${time}`).toBe(true);
      }
    }
  });

  it('どの 時間に 入って どの 時間に なっても、行けた 所から 出口へ もどれる（とじこめられない）', () => {
    for (const [stage, flags] of Object.entries(STAGES)) {
      const exits = fieldExits(flags);
      for (const weather of ['clear', 'storm'] as WeatherKind[]) {
        const back = new Map(TIMES_OF_DAY.map((t) => [t, new Walker(AMANOFUCHI, flags, env(t, weather))]));
        const reached = TIMES_OF_DAY.map((t) => back.get(t)!.reach(entriesOf(AMANOFUCHI)));
        const all = new Set(reached.flatMap((r) => [...r]));
        for (const t2 of TIMES_OF_DAY) {
          const ok = back.get(t2)!.canReach(exits, all);
          const stuck = [...all].filter((k) => !ok.has(k));
          expect(stuck, `${stage} ${weather} → ${t2}`).toEqual([]);
        }
      }
    }
  });

  it('雲の 上の 島には どれも 滑空で 出る 台が ある（うきいわが とまっても 出られる）', () => {
    for (const time of TIMES_OF_DAY) {
      const w = new Walker(AMANOFUCHI, STAGES.after, env(time));
      const r = w.reach(entriesOf(AMANOFUCHI));
      for (const isle of [LAND.I1, LAND.T, LAND.ISLET]) {
        const inside = [...r].map(unkey).filter((p) => inBox(isle, p));
        // こじまへは うきいわでしか 行けない（寄り道）。ほかの 島は いつでも
        if (isle === LAND.ISLET && !UKIIWA_FLOW[time]) { expect(inside, time).toEqual([]); continue; }
        expect(inside.length, `${isle.x},${isle.y} ${time}`).toBeGreaterThan(0);
        // 島の 中から 島の そとへ（ひるに なって うきいわが とまっても）
        for (const later of ['day', 'night'] as TimeOfDay[]) {
          const out = new Walker(AMANOFUCHI, STAGES.after, env(later)).reach(inside);
          expect([...out].map(unkey).some((p) => !inBox(isle, p)), `${isle.x},${isle.y} ${time} → ${later}`).toBe(true);
        }
      }
    }
  });

  it('うきいわは 近道: あさ・ゆうは 西の はらから 南の 線で たかだいへ じかに わたれる', () => {
    const lane = LANES.find((u) => u.y === 76)!;
    expect(ukiiwaRideFrom(AMANOFUCHI, lane.x0, lane.y, 'right', 'morning')).toMatchObject({ tx: lane.x1 });
    expect(ukiiwaRideFrom(AMANOFUCHI, lane.x1, lane.y, 'left', 'evening')).toMatchObject({ tx: lane.x0 });
    expect(ukiiwaRideFrom(AMANOFUCHI, lane.x0, lane.y, 'right', 'day')).toBeNull();
  });

  it('入口・出口・ワープの 先は 歩ける', () => {
    const m = parseMap(AMANOFUCHI);
    for (const [x, y] of [...entriesOf(AMANOFUCHI), ...warpTiles(AMANOFUCHI)]) expect(staticBlocked(m, x, y, {}), `${x},${y}`).toBe(false);
  });
});

// ------------------------------------------------------------ ほかの マップ
describe('てんの いただき・きりぶえの やぐら・イタダキむら', () => {
  it('いただき: ながめ・しるべいし 3・ふるい 地図に 行けて、どこからでも 下へ もどれる', () => {
    for (const time of TIMES_OF_DAY) {
      const w = new Walker(AMANOFUCHI_PEAK, STAGES.after, env(time));
      const r = w.reach(entriesOf(AMANOFUCHI_PEAK));
      expect([...Array(PEAK_TOP.w).keys()].some((i) => r.has(key(PEAK_TOP.x + i, PEAK_TOP.y))), time).toBe(true);
      expect(touches(r, PEAK_STONE.x, PEAK_STONE.y)).toBe(true);
      expect(touches(r, 19, 10)).toBe(true);
      const ok = w.canReach(warpTiles(AMANOFUCHI_PEAK), r);
      expect([...r].filter((k) => !ok.has(k))).toEqual([]);
    }
  });

  it('やぐら: 1F → 2F → 3F の カスレまで 行けて、どの 階からも 出口へ もどれる', () => {
    const [f1, f2, f3] = KIRIBUE_TOWER;
    for (const flags of [STAGES.saved, STAGES.after]) {
      const w1 = new Walker(f1, flags, env('day'));
      const r1 = w1.reach(entriesOf(f1));
      expect(r1.has(key(STAIRS.up1.x, STAIRS.up1.y))).toBe(true);
      const w2 = new Walker(f2, flags, env('day'));
      const r2 = w2.reach([[f2.entries!.from_1f.x, f2.entries!.from_1f.y]]);
      expect(r2.has(key(STAIRS.up2.x, STAIRS.up2.y))).toBe(true);
      const w3 = new Walker(f3, flags, env('day'));
      const r3 = w3.reach(entriesOf(f3));
      // カスレの 前の すじ（y = 11）
      expect([...r3].some((k) => unkey(k)[1] === 11)).toBe(true);
      for (const [w, r, def] of [[w1, r1, f1], [w2, r2, f2], [w3, r3, f3]] as const) {
        const ok = w.canReach(warpTiles(def), r);
        expect([...r].filter((k) => !ok.has(k)), def.id).toEqual([]);
      }
    }
  });

  it('むら: 入口から 家・店・どうじょう・トウゲの 門へ 行ける', () => {
    const w = new Walker(ITADAKI, STAGES.met, env('day'));
    const r = w.reach([[ITADAKI.entries!.from_amanofuchi.x, ITADAKI.entries!.from_amanofuchi.y]]);
    for (const [x, y] of doors(ITADAKI, STAGES.met)) expect(touches(r, x, y) || r.has(key(x, y)), `${x},${y}`).toBe(true);
    expect(r.has(key(IT_GATE.x, IT_GATE.y))).toBe(true);
    const gate = ITADAKI.objects!.find((o) => o.kind === 'npc' && o.id === 'touge_gate')!;
    expect(touches(r, gate.x, gate.y)).toBe(true);
    const fly = ITADAKI.fly!;
    expect(r.has(key(fly.x, fly.y))).toBe(true);
  });
});

// ------------------------------------------------------------ どうじょう
describe('かぜのぼりの どうじょう', () => {
  const T1 = 'trainer_mh_tr_itadaki_1';
  const T2 = 'trainer_mh_tr_itadaki_2';
  const T3 = 'trainer_mh_tr_itadaki_3';
  const start: Pt = [TRIAL_ITADAKI.entries!.from_itadaki.x, TRIAL_ITADAKI.entries!.from_itadaki.y];
  const reachWith = (flags: Flags) => new Walker(TRIAL_ITADAKI, flags, env('day')).reach([start]);
  const anyIn = (r: Set<string>, b: { x: number; y: number; w: number; h: number }) => [...r].some((k) => inBox(b, unkey(k)));

  it('はじめは 下の 3 つの 台だけ。弟子に かつと うえへ とべる', () => {
    const r0 = reachWith({});
    expect(anyIn(r0, ISLES.L1) && anyIn(r0, ISLES.E) && anyIn(r0, ISLES.R1)).toBe(true);
    expect(anyIn(r0, ISLES.L2) || anyIn(r0, ISLES.R2) || anyIn(r0, ISLES.M) || anyIn(r0, ISLES.T)).toBe(false);
    for (const f of [T1, T2]) {
      const r = reachWith({ [f]: true });
      expect(anyIn(r, ISLES.M), f).toBe(true);
      expect(anyIn(r, ISLES.T), f).toBe(false);
    }
    const r3 = reachWith({ [T1]: true, [T3]: true });
    expect(anyIn(r3, ISLES.T)).toBe(true);
    expect(touches(r3, TRIAL_TOUGE.x, TRIAL_TOUGE.y)).toBe(true);
    expect(touches(r3, 15, 14)).toBe(true);
    // 弟子には 行ける
    expect(touches(r0, 2, 27) && touches(r0, 25, 27)).toBe(true);
  });

  it('どの フラグでも、行けた 台から 出口へ もどれる（どの 台にも 下へ もどる 台が ある）', () => {
    const fs = [T1, T2, T3];
    for (let mask = 0; mask < 8; mask++) {
      const flags = Object.fromEntries(fs.filter((_, i) => mask & (1 << i)).map((f) => [f, true]));
      const w = new Walker(TRIAL_ITADAKI, flags, env('day'));
      const r = w.reach([start]);
      const ok = w.canReach(warpTiles(TRIAL_ITADAKI), r);
      expect([...r].filter((k) => !ok.has(k)), `mask ${mask}`).toEqual([]);
    }
  });

  it('台の 着地点は どれも 台の 上（風が ふいて いる とき）', () => {
    const all = { [T1]: true, [T2]: true, [T3]: true };
    const m = parseMap(TRIAL_ITADAKI);
    for (const g of TRIAL_GLIDES) {
      const gl = glideFrom(TRIAL_ITADAKI, g.x, g.y, g.facing, env('day'), all)!;
      expect(staticBlocked(m, gl.tx, gl.ty, all), `${g.x},${g.y}`).toBe(false);
    }
  });
});

// ------------------------------------------------------------ 登録・ことば
describe('登録', () => {
  it('ミハテの エリアに 入っている', () => {
    expect(MIHATE_AREAS).toContain(AMANOFUCHI_AREA);
  });
  it('トウゲ・あかし・かくとうの まきものが ある', () => {
    const tr = TRAINERS.mh_leader_touge;
    expect(tr).toBeTruthy();
    expect(BADGE_ITADAKI).toBe('mb_itadaki');
    expect(ITEMS.tm_fighting).toBeTruthy();
    expect(TOOL.glide).toBe('kazauke');
  });
  it('ゲームの 中の ことばに 漢字が ない', () => {
    const files = import.meta.glob('../src/world/mihate/amanofuchi/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    expect(Object.keys(files).length).toBeGreaterThanOrEqual(8);
    const bad: string[] = [];
    for (const [f, raw] of Object.entries(files)) {
      const src = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      for (const m of src.matchAll(/'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/g)) {
        if (/[\u4e00-\u9fff]/.test(m[0])) bad.push(`${f}: ${m[0]}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
