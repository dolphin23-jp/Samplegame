/**
 * 第2幕 西「イサゴの うみ」（docs/v2/WORLD.md §4.9・STORY.md §5.4）の きまりと 地図の たしかめ。
 *  - ながれずな（道の 見え方・もどり先）・しんきろう・すなあらしの 視界
 *  - すなの うみ・かれのみち・すなぞこみちが ひる・よる どちらでも 歩いて つながる（ながれずなは 道の 上だけ）
 *  - はりの とけいだい 1F（はりの 向き）・2F（おひさまと かげ）が とけて、やりなおせる
 *  - しるべもり ヤスリ・でし・幹部 ニジミの 手持ち、依頼・目あて・登録
 */
import { describe, expect, it } from 'vitest';
import { SPECIES } from '../src/data/species';
import { ITEMS } from '../src/data/items';
import { quicksandCue, mirageTime } from '../src/game/desert';
import { fogAt, fogBack, fogLost, fogRoute } from '../src/game/fog';
import { setWorldEnv } from '../src/game/weather';
import type { TimeOfDay } from '../src/game/clock';
import { parseMap, staticBlocked, tileAt, type MapData } from '../src/overworld/map';
import { T } from '../src/overworld/tiles';
import { MIHATE_AREAS, MIHATE_GOALS, MIHATE_QUESTS } from '../src/world/mihate';
import { YOTSUTSUJI } from '../src/world/mihate/chuuban/yotsutsuji';
import { BADGE_HARI, IS, LM, MIRAGE, Q } from '../src/world/mihate/isago/flags';
import { FUIGO } from '../src/world/mihate/isago/fuigo';
import { BURIED, EAST, GAP_E, GAP_W, ISAGO, OBS_DOOR, RIDGE, SOUTH, SPRING, WEST } from '../src/world/mihate/isago/isago';
import { OBS_1F, OBS_B1 } from '../src/world/mihate/isago/observatory';
import {
  CLOCK_START, clockOpen, COMPASS_TARGET, compassSolved, DIRS, hourFlag, minFlag, RING_START, SHADOW_DX, sunFlag, type Dir,
} from '../src/world/mihate/isago/puzzles';
import { SOKUSEN8 } from '../src/world/mihate/isago/sokusen8';
import { SOKUSEN9 } from '../src/world/mihate/isago/sokusen9';
import { SOKOZORA_GATE } from '../src/world/mihate/sokozora/gate';
import { ISAGO_TRAINERS } from '../src/world/mihate/isago/trainers';
import {
  BANDS, CUTS, RING, SUN_ANSWER, SUN_CRATES, T1_ENTRY, T1_STAIRS, T2_STAIRS, TRIAL_FUIGO_1F, TRIAL_FUIGO_2F, YASURI_AT,
} from '../src/world/mihate/isago/trial';
import { narrowView } from '../src/world/weather';
import type { WeatherKind } from '../src/game/weather';
import type { MapDef } from '../src/world/types';

type Pt = [number, number];
type Flags = Record<string, boolean>;
const key = (x: number, y: number) => `${x},${y}`;

/** 歩いて 行ける となり（段差は 下へ 2 マス。やわらかい すな・ひびの いわ・つたは 道具なしでは とおれない。ながれずなは 道の 上だけ） */
function steps(m: MapData, x: number, y: number, flags: Flags, tools = false): Pt[] {
  const out: Pt[] = [];
  for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    const nx = x + dx;
    let ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) continue;
    if (tileAt(m, nx, ny) === T.LEDGE) {
      if (dy !== 1) continue;
      ny += 1;
    }
    if (ny >= m.h) continue;
    const t = tileAt(m, nx, ny);
    if (t === T.SOFTSAND || t === T.CRACKED || t === T.VINE) {
      if (!tools) continue;
    } else if (staticBlocked(m, nx, ny, flags)) continue;
    const f = fogAt(m.def, nx, ny, flags);
    if (f && fogLost(f, nx, ny)) continue;
    out.push([nx, ny]);
  }
  return out;
}

function reach(m: MapData, starts: Pt[], flags: Flags = {}, tools = false): Set<string> {
  const seen = new Set<string>(starts.map(([x, y]) => key(x, y)));
  const q: Pt[] = [...starts];
  for (let i = 0; i < q.length; i++) {
    for (const [nx, ny] of steps(m, q[i][0], q[i][1], flags, tools)) {
      const k = key(nx, ny);
      if (seen.has(k)) continue;
      seen.add(k);
      q.push([nx, ny]);
    }
  }
  return seen;
}

/** starts から 行ける マスの うち、goals へ もどれない マス */
function stranded(m: MapData, starts: Pt[], goals: Pt[], flags: Flags = {}): string[] {
  const from = reach(m, starts, flags);
  const back = new Map<string, string[]>();
  for (const k of from) {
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
  return [...from].filter((k) => !ok.has(k));
}

/** 物の となりの どこかに 行けるか（物の マスに 立てる ときは そこ） */
function touches(r: Set<string>, x: number, y: number, w = 1, h = 1): boolean {
  for (let yy = y - 1; yy <= y + h; yy++) for (let xx = x - 1; xx <= x + w; xx++) {
    const inside = xx >= x && yy >= y && xx < x + w && yy < y + h;
    const corner = (xx < x || xx >= x + w) && (yy < y || yy >= y + h);
    if (corner) continue;
    if (r.has(key(xx, yy)) || (inside && r.has(key(xx, yy)))) return true;
  }
  return false;
}

function withEnv<R>(time: TimeOfDay, weather: WeatherKind, f: () => R): R {
  setWorldEnv({ time, weather });
  try { return f(); } finally { setWorldEnv(null); }
}

const exitsOf = (def: MapDef): Pt[] => (def.warps ?? []).map((w) => [w.x, w.y]);
const entriesOf = (def: MapDef): Pt[] => Object.values(def.entries ?? {}).map((e) => [e.x, e.y]);
const TIMES: TimeOfDay[] = ['morning', 'day', 'evening', 'night'];
const ALL_MIRAGES: Flags = Object.fromEntries(MIRAGE.map((f) => [f, true]));

// ------------------------------------------------------------ きまり
describe('すなの うみの きまり', () => {
  it('ながれずなの 道は どの 時間帯でも はっきり 見える（ひる かげ・よる すなてつ）', () => {
    for (const t of TIMES) {
      const c = quicksandCue(t);
      expect(Math.max(c.shadow, c.iron), t).toBeGreaterThanOrEqual(0.5);
    }
    expect(quicksandCue('day').iron).toBe(0);
    expect(quicksandCue('night').shadow).toBe(0);
  });

  it('しんきろうは あさと ひるだけ', () => {
    expect(TIMES.filter(mirageTime)).toEqual(['morning', 'day']);
  });

  it('すなあらしは すなの うみで 視界が せまく なる', () => {
    expect(narrowView('desert', 'sand')).toBe(true);
    expect(narrowView('desert', 'clear')).toBe(false);
    expect(narrowView('canyon', 'sand')).toBe(false);
    expect(narrowView(undefined, 'sand')).toBe(false);
  });

  it('ながれずなで まよったら、 道の 前半は 入口・後半は 出口がわへ もどされる', () => {
    for (const f of ISAGO.fogs ?? []) {
      expect(f.look).toBe('sand');
      const r = fogRoute(f);
      const [sx, sy] = r[1];
      const [ex, ey] = r[r.length - 2];
      expect(fogBack(f, sx, sy)).toEqual(f.back);
      expect(fogBack(f, ex, ey)).toEqual(f.back2);
      // もどり先は ながれずなの 外の 歩ける マス
      const m = parseMap(ISAGO);
      for (const b of [f.back, f.back2!]) {
        expect(fogAt(ISAGO, b.x, b.y), `${b.x},${b.y}`).toBeNull();
        expect(staticBlocked(m, b.x, b.y, {}), `${b.x},${b.y}`).toBe(false);
      }
      // 道は ぜんぶ ながれずなの 中で、 道の マスは 歩ける
      for (const [x, y] of r) {
        expect(x >= f.x && y >= f.y && x < f.x + f.w && y < f.y + f.h, `${x},${y}`).toBe(true);
        expect(staticBlocked(m, x, y, {}), `${x},${y}`).toBe(false);
      }
    }
  });

  it('おおばりの わは はじめ ずれていて、しるべいしの 向きで そろう', () => {
    expect(compassSolved(RING_START.map((i) => DIRS[i]))).toBe(false);
    expect(compassSolved(COMPASS_TARGET)).toBe(true);
    expect(new Set(COMPASS_TARGET).size).toBe(3);
  });
});

// ------------------------------------------------------------ イサゴの うみ
describe('イサゴの うみ', () => {
  const M = parseMap(ISAGO);
  const ENTRY: Pt = [ISAGO.entries!.from_sokusen8.x, ISAGO.entries!.from_sokusen8.y];
  const EXITS = exitsOf(ISAGO);
  const OBS: Pt = [ISAGO.entries!.from_observatory.x, ISAGO.entries!.from_observatory.y];

  it('入口・出口の 位置', () => {
    expect(EXITS).toContainEqual([EAST.x, EAST.y]);
    expect(EXITS).toContainEqual([WEST.x, WEST.y]);
    expect(EXITS).toContainEqual([SOUTH.x, SOUTH.y]);
    expect(OBS_DOOR.y + 1).toBe(OBS[1]);
  });

  it('どの 時間帯でも 東の 入口から 西（フイゴ）・南（すなぞこみち）・かんそくじょへ 行ける（しんきろうに さわらなくても）', () => {
    for (const t of TIMES) {
      withEnv(t, 'clear', () => {
        const r = reach(M, [ENTRY]);
        for (const [x, y] of [...EXITS, OBS]) expect(r.has(key(x, y)), `${t} → ${x},${y}`).toBe(true);
      });
    }
  });

  it('ひるの しんきろうの おかは さわると きえる（東の すきまは ひるは ふさがり、よるは とおれる）', () => {
    const gate: Pt = [GAP_E.x, RIDGE.y0 + 2];
    withEnv('day', 'clear', () => expect(staticBlocked(M, gate[0], gate[1], {})).toBe(true));
    withEnv('day', 'clear', () => expect(staticBlocked(M, gate[0], gate[1], ALL_MIRAGES)).toBe(false));
    withEnv('night', 'clear', () => expect(staticBlocked(M, gate[0], gate[1], {})).toBe(false));
    // 西の すきまは いつでも あいている
    for (const t of TIMES) withEnv(t, 'clear', () => expect(staticBlocked(M, GAP_W.x + 1, RIDGE.y0 + 1, {})).toBe(false));
  });

  it('どこを 歩いても 出口へ もどれる（ひる・よる、しんきろう あり・なし）', () => {
    for (const t of TIMES) {
      for (const flags of [{}, ALL_MIRAGES]) {
        withEnv(t, 'clear', () => expect(stranded(M, [ENTRY, OBS], EXITS, flags), `${t}`).toEqual([]));
      }
    }
  });

  it('ほんものの いずみ・しるべいし・めじるし・トレーナー・道具に とどく（のりくら・いわわりづち・つたのぼり つき）', () => {
    for (const t of ['day', 'night'] as const) {
      withEnv(t, 'clear', () => {
        const r = reach(M, [ENTRY], ALL_MIRAGES, true);
        expect(touches(r, SPRING.x, SPRING.y, 2, 1), `${t} いずみ`).toBe(true);
        for (const o of ISAGO.objects ?? []) {
          if (o.kind === 'item' && (o.hidden || o.when)) continue;
          if (o.kind === 'decor' && o.when) continue;
          if (o.kind === 'trigger' || o.kind === 'building') continue;
          // かざうけの さきの 道具は べつ
          if (o.kind === 'item' && /item_isago_15$/.test(o.flag)) continue;
          const w = o.kind === 'decor' ? o.w ?? 1 : 1;
          const h = o.kind === 'decor' ? o.h ?? 1 : 1;
          expect(touches(r, o.x, o.y, w, h), `${t} ${o.kind} ${o.x},${o.y}`).toBe(true);
        }
      });
    }
  });

  it('よるの すなてつ 5 つ（Q38）は ながれずなの 道の すぐ そばに ある', () => {
    withEnv('night', 'clear', () => {
      const r = reach(M, [ENTRY]);
      const iron = (ISAGO.objects ?? []).filter((o) => o.kind === 'decor' && o.sprite === 'iron_sand');
      expect(iron.length).toBe(5);
      for (const o of iron) expect(touches(r, o.x, o.y), `${o.x},${o.y}`).toBe(true);
    });
  });

  it('すなあらしの あとの うもれた とびら（Q41）・雨の 日の みずうみ', () => {
    const door = (ISAGO.objects ?? []).find((o) => o.kind === 'decor' && o.sprite === 'buried_door')!;
    expect(door.showIf).toBe(IS.stormSeen);
    expect(door.when?.weather).not.toContain('sand');
    expect(ISAGO.entries!.from_buried).toEqual({ x: BURIED.x, y: BURIED.y + 1, facing: 'down' });
    withEnv('day', 'clear', () => {
      const r = reach(M, [ENTRY], { [IS.stormSeen]: true });
      expect(r.has(key(BURIED.x, BURIED.y + 1))).toBe(true);
    });
    const lake = (ISAGO.objects ?? []).find((o) => o.kind === 'decor' && o.sprite === 'sand_lake')!;
    expect(lake.when?.weather).toEqual(['rain', 'storm']);
  });

  it('めじるしは 6 つ、すべて 区域の どこかで 書きこまれる', () => {
    const area = MIHATE_AREAS.find((a) => a.id === 'isago')!;
    expect(area.landmarks).toEqual(Object.values(LM));
    expect(area.landmarks!.length).toBe(6);
  });
});

// ------------------------------------------------------------ みち
describe('かれのみち・すなぞこみち', () => {
  for (const def of [SOKUSEN8, SOKUSEN9]) {
    it(`${def.id}: どの 入口からも 出口へ 行けて、とじこめられない`, () => {
      const m = parseMap(def);
      for (const t of ['day', 'night'] as const) {
        withEnv(t, 'clear', () => {
          for (const s of entriesOf(def)) {
            const r = reach(m, [s]);
            for (const [x, y] of exitsOf(def)) expect(r.has(key(x, y)), `${t} ${s} → ${x},${y}`).toBe(true);
          }
          expect(stranded(m, entriesOf(def), exitsOf(def))).toEqual([]);
        });
      }
    });
  }

  it('ヨツツジの にしもん → かれのみち → イサゴ → すなぞこみち → ソコゾラの もん', () => {
    const w = (YOTSUTSUJI.warps ?? []).filter((x) => x.to === 'sokusen8');
    expect(w.length).toBe(2);
    for (const x of w) expect(x.entry).toBe('from_yotsutsuji');
    expect(YOTSUTSUJI.entries!.from_sokusen8).toBeTruthy();
    expect((SOKUSEN8.warps ?? []).filter((x) => x.to === 'isago').every((x) => x.entry === 'from_sokusen8')).toBe(true);
    expect((ISAGO.warps ?? []).filter((x) => x.to === 'sokusen9').every((x) => x.entry === 'from_isago')).toBe(true);
    const gate = (SOKUSEN9.warps ?? []).filter((x) => x.to === 'sokozora_gate');
    expect(gate.length).toBe(2);
    for (const x of gate) expect(x.entry).toBe('from_sokusen9');
    expect(SOKUSEN9.entries!.from_sokozora_gate).toBeTruthy();
    // ソコゾラの もんの にしぐちから もどれる（いつでも ひらいている）
    const back = (SOKOZORA_GATE.warps ?? []).filter((x) => x.to === 'sokusen9');
    expect(back.length).toBe(2);
    for (const x of back) expect(SOKUSEN9.entries![x.entry!]).toBeTruthy();
    const gm = parseMap(SOKOZORA_GATE);
    const e = SOKOZORA_GATE.entries!.from_sokusen9;
    const r = reach(gm, [[e.x, e.y]]);
    for (const x of back) expect(r.has(key(x.x, x.y))).toBe(true);
  });
});

// ------------------------------------------------------------ フイゴ・かんそくじょ
describe('フイゴ と うもれた かんそくじょ', () => {
  it('フイゴは とべる 町で、とけいだい・おおばり・いりぐちが つながる', () => {
    expect(FUIGO.fly).toBeTruthy();
    const m = parseMap(FUIGO);
    const r = reach(m, entriesOf(FUIGO));
    expect(r.has(key(FUIGO.fly!.x, FUIGO.fly!.y))).toBe(true);
    for (const o of FUIGO.objects ?? []) {
      if (o.kind !== 'decor' || !/^(great_compass|ring_)/.test(o.sprite)) continue;
      expect(touches(r, o.x, o.y, o.w ?? 1, o.h ?? 1), `${o.sprite} ${o.x},${o.y}`).toBe(true);
    }
    const tower = (FUIGO.objects ?? []).find((o) => o.kind === 'building' && o.to === 'trial_fuigo_1f')!;
    expect(tower).toBeTruthy();
  });

  it('かんそくじょ: 1F の 入口から B1 への かいだん、B1 の ニジミ と おくの へや（おいはらった あと）', () => {
    const f1 = parseMap(OBS_1F);
    const r1 = reach(f1, [[OBS_1F.entries!.from_isago.x, OBS_1F.entries!.from_isago.y]]);
    const down = (OBS_1F.warps ?? []).find((w) => w.to === 'isago_obs_b1')!;
    expect(r1.has(key(down.x, down.y))).toBe(true);
    const b1 = parseMap(OBS_B1);
    const start: Pt = [OBS_B1.entries!.from_1f.x, OBS_B1.entries!.from_1f.y];
    const nij = (OBS_B1.objects ?? []).find((o) => o.kind === 'trigger')!;
    const altar = (OBS_B1.objects ?? []).find((o) => o.kind === 'decor' && o.sprite === 'lodestone_altar')!;
    const journal = (OBS_B1.objects ?? []).find((o) => o.kind === 'decor' && o.sprite === 'old_journal')!;
    const before = reach(b1, [start]);
    expect(before.has(key(nij.x, nij.y))).toBe(true);
    expect(touches(before, altar.x, altar.y)).toBe(false);
    const after = reach(b1, [start], { [IS.nijimiBeaten]: true });
    expect(touches(after, altar.x, altar.y)).toBe(true);
    expect(touches(after, journal.x, journal.y)).toBe(true);
  });
});

// ------------------------------------------------------------ はりの とけいだい
describe('はりの とけいだい', () => {
  const clockFlags = (hour: Dir, min: Dir): Flags => ({ [hourFlag(hour)]: true, [minFlag(min)]: true });

  it('1F: はりの 向きで ろうかが ふさがる（clockOpen と 地図が いっしょ）', () => {
    const m = parseMap(TRIAL_FUIGO_1F);
    const exit: Pt = [T1_STAIRS.x, T1_STAIRS.y];
    for (const h of DIRS) for (const mi of DIRS) {
      const r = reach(m, [[T1_ENTRY.x, T1_ENTRY.y]], clockFlags(h, mi));
      expect(r.has(key(...exit)), `${h} ${mi}`).toBe(clockOpen(h, mi));
      // レバー・もどしの ばんは いつでも 入口の 広間に ある
      for (const o of TRIAL_FUIGO_1F.objects ?? []) {
        if (o.kind === 'decor' && (o.sprite === 'clock_lever' || o.sprite === 'stone_tablet')) {
          expect(touches(r, o.x, o.y), `${o.sprite} ${h} ${mi}`).toBe(true);
        }
      }
    }
    expect(clockOpen(CLOCK_START.hour, CLOCK_START.min)).toBe(false);
    // はりの さきは ろうかの 上
    for (const d of DIRS) {
      const c = CUTS[d];
      expect(c.x === RING.x0 || c.x === RING.x1 || c.y === RING.y0 || c.y === RING.y1, d).toBe(true);
    }
  });

  it('1F: どの はじめの 向きからでも レバーを なんどか ひけば とおれる', () => {
    const next = (d: Dir): Dir => DIRS[(DIRS.indexOf(d) + 1) % 4];
    for (const h0 of DIRS) for (const m0 of DIRS) {
      let ok = false;
      for (let a = 0, h = h0; a < 4; a++, h = next(h)) for (let b = 0, mi = m0; b < 4; b++, mi = next(mi)) if (clockOpen(h, mi)) ok = true;
      expect(ok, `${h0} ${m0}`).toBe(true);
    }
  });

  it('2F: 帯ごとに ひとつの おひさまの ときだけ かげを わたれ、帯の あいだの レバーで かえて ヤスリまで 行ける', () => {
    const m = parseMap(TRIAL_FUIGO_2F);
    const sun = (k: number): Flags => ({ [sunFlag(k)]: true });
    const zoneBelow = (i: number): Pt => (i === 0 ? [T2_STAIRS.x, T2_STAIRS.y - 1] : [BANDS[i - 1].px + SHADOW_DX[SUN_ANSWER[i - 1]], BANDS[i - 1].y - 1]);
    // 1 つの 帯を わたれる おひさまは こたえ だけ
    BANDS.forEach((b, i) => {
      for (let k = 0; k < 3; k++) {
        const r = reach(m, [zoneBelow(i)], sun(k));
        expect(r.has(key(b.px, b.y - 1)) || r.has(key(b.px + SHADOW_DX[k], b.y - 1)), `帯 ${i} おひさま ${k}`).toBe(k === SUN_ANSWER[i]);
      }
    });
    // 帯の 下の 区切りには レバーが あり、 どの おひさまでも さわれる
    const levers = (TRIAL_FUIGO_2F.objects ?? []).filter((o) => o.kind === 'decor' && o.sprite === 'clock_lever');
    expect(levers.length).toBe(BANDS.length);
    BANDS.forEach((_, i) => {
      for (let k = 0; k < 3; k++) {
        const r = reach(m, [zoneBelow(i)], sun(k));
        expect(levers.some((l) => touches(r, l.x, l.y)), `区切り ${i} おひさま ${k}`).toBe(true);
      }
    });
    // こたえで のぼると ヤスリの まえ、 かえりも おなじ みちで もどれる
    const top = reach(m, [zoneBelow(BANDS.length - 1)], sun(SUN_ANSWER[BANDS.length - 1]));
    expect(top.has(key(YASURI_AT.x, YASURI_AT.y + 1))).toBe(true);
    for (const c of SUN_CRATES) expect(staticBlocked(m, c.x, c.y, {})).toBe(true);
  });

  it('2F: はじめの おひさま（あさ）で 1 つめの 帯は わたれる', () => {
    expect(SUN_ANSWER[0]).toBe(0);
  });
});

// ------------------------------------------------------------ トレーナー・依頼
describe('イサゴの トレーナー・依頼・目あて', () => {
  const byId = new Map(ISAGO_TRAINERS.map((t) => [t.id, t]));

  it('みな 証 3・4・5 の 段を もち、しんかの レベルに あった 種族', () => {
    for (const t of ISAGO_TRAINERS) {
      expect(Object.keys(t.tiers ?? {}).map(Number), t.id).toEqual([3, 4, 5]);
      for (const party of Object.values(t.tiers!)) for (const p of party) {
        const s = SPECIES[p.species];
        expect(s, `${t.id} ${p.species}`).toBeTruthy();
        for (const e of s.evo ?? []) if ('level' in e) expect(p.level, `${t.id} ${p.species} ${p.level}`).toBeLessThan(e.level);
      }
    }
  });

  it('しるべもり ヤスリ（4 匹 37・5 匹 44・5 匹 51）と でし 3 人・幹部 ニジミ', () => {
    const y = byId.get('mh_leader_yasuri')!;
    const top = (n: number) => Math.max(...y.tiers![n].map((p) => p.level));
    expect([y.tiers![3].length, y.tiers![4].length, y.tiers![5].length]).toEqual([4, 5, 5]);
    expect([top(3), top(4), top(5)]).toEqual([37, 44, 51]);
    for (let i = 1; i <= 3; i++) {
      const d = byId.get(`mh_tr_isago_${i}`)!;
      for (const [n, lo, hi] of [[3, 31, 33], [4, 38, 40], [5, 45, 47]] as const) {
        for (const p of d.tiers![n]) expect(p.level >= lo && p.level <= hi, `でし ${i} 証 ${n}: ${p.level}`).toBe(true);
      }
    }
    const n = byId.get('mh_admin_nijimi_isago')!;
    expect([3, 4, 5].map((k) => Math.max(...n.tiers![k].map((p) => p.level)))).toEqual([36, 43, 50]);
    expect(n.bgm).toBe('mh_admin_battle');
  });

  it('ふたりぐみが 1 くみ いる', () => {
    expect(ISAGO_TRAINERS.filter((t) => t.sprite2).length).toBeGreaterThanOrEqual(1);
  });

  it('依頼 Q38〜Q41 と 目あての くさり（mh_act2）', () => {
    for (const id of [Q.q38, Q.q39, Q.q40, Q.q41]) expect(MIHATE_QUESTS.some((q) => q.id === id), id).toBe(true);
    const mine = MIHATE_GOALS.filter((g) => g.group === 'mh_act2' && ['sokusen8', 'isago', 'fuigo', 'isago_obs_1f', 'isago_obs_b1', 'trial_fuigo_1f'].includes(g.target ?? ''));
    expect(mine.length).toBeGreaterThanOrEqual(8);
    expect(mine.some((g) => JSON.stringify(g.until).includes(BADGE_HARI))).toBe(true);
    for (const id of ['satetsu', 'kita_jishaku', 'tm_steel']) expect(ITEMS[id], id).toBeTruthy();
  });

  it('ヨツツジの あとに 登録（区域の 順）', () => {
    const ids = MIHATE_AREAS.map((a) => a.id);
    expect(ids.indexOf('isago')).toBe(ids.indexOf('yotsutsuji') + 1);
  });
});
