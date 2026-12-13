/**
 * ミハテ 第1幕 西 アシナミ（src/world/mihate/ashinami/）の 点検。
 * - 潮（game/tide.ts）: 時計の 潮・雨は みちしお・層の マスの タイル・水門の 四角
 * - しつげんの つながり: ひきしおでも みちしおでも 出入口・しるべいし・霧の 入口へ 行ける（島の 塔は 舟こぎで もどれる）
 * - くすりの ぬまぞの: 3 つの 池の ハンドルで とける（海の 潮に かかわらない）。はじめの 水位では とどかない
 * - 目あて: ハテナシと おなじ 組で いっしょに 並ぶ
 * - マップの つながり・トレーナー（ヒシは 証の 数で 2・3・4 ひき・ふたごは ダブル）
 */
import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/data/items';
import { SPECIES } from '../src/data/species';
import { recordVisit } from '../src/game/explore';
import { type Cond, currentGoals, type QuestEnv } from '../src/game/quests';
import { levelAt, seaTide, tideOverrides, tideTile } from '../src/game/tide';
import { parseMap, staticBlocked, type MapData } from '../src/overworld/map';
import { RIDE_ONLY, SOLID, T } from '../src/overworld/tiles';
import { newSave } from '../src/save/save';
import { MIHATE_GOALS } from '../src/world/mihate';
import { ASHINAMI_AREA } from '../src/world/mihate/ashinami';
import { AF, BADGE_HISHI, LM, Q } from '../src/world/mihate/ashinami/flags';
import { AS_EAST, AS_SOUTH, AS_WEST, ASHINAMI, FOG_START, FORK_STONE, MAZE_STONE, PILLAR_STONE, SHORTCUT, SUIMON, TOWER_DOOR } from '../src/world/mihate/ashinami/marsh';
import { SOKUSEN3 } from '../src/world/mihate/ashinami/routes';
import { HANDLES, HISHI_AT, PONDS, TRIAL_TAKAYUKA, TT_ENTRY } from '../src/world/mihate/ashinami/trial';
import { HF } from '../src/world/mihate/hatenashi/flags';
import { getMapDef, hasMap } from '../src/world/maps';
import { TRAINERS } from '../src/world/trainers';
import type { MapDef } from '../src/world/types';

type Flags = Record<string, boolean>;
const MAPS = ASHINAMI_AREA.maps;
const byId = new Map(MAPS.map((m) => [m.id, m]));

/** その 潮・フラグでの マップ（潮の 上書きつき） */
function mapAt(def: MapDef, sea: 'low' | 'high', flags: Flags = {}): MapData {
  const m = parseMap(def);
  if (def.tides) m.over = tideOverrides(def.tides, m.w, m.h, sea, flags);
  return m;
}

function present(o: { showIf?: string; hideIf?: string }, flags: Flags): boolean {
  if (o.showIf && !flags[o.showIf]) return false;
  if (o.hideIf && flags[o.hideIf]) return false;
  return true;
}

/** 歩いて 行ける マス（人・トレーナーは よける。やわらかい すなは のりくら なし） */
function reach(m: MapData, from: [number, number], flags: Flags = {}): Set<string> {
  const people = new Set<string>();
  for (const o of m.def.objects ?? []) if ((o.kind === 'npc' || o.kind === 'trainer') && present(o, flags)) people.add(`${o.x},${o.y}`);
  const seen = new Set<string>([from.join(',')]);
  const q = [from];
  while (q.length) {
    const [x, y] = q.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      const k = `${nx},${ny}`;
      if (seen.has(k) || people.has(k)) continue;
      if (staticBlocked(m, nx, ny, flags)) continue;
      const t = m.over?.get(ny * m.w + nx) ?? m.tiles[ny * m.w + nx];
      if (RIDE_ONLY.has(t)) continue;
      seen.add(k);
      q.push([nx, ny]);
    }
  }
  return seen;
}

/** (x, y) の となりの どこかに 立てる */
const nextTo = (r: Set<string>, x: number, y: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => r.has(`${x + dx},${y + dy}`));

describe('潮', () => {
  it('時計の 潮: 0〜6 時・12〜18 時は みちしお、ほかは ひきしお。雨と あらしは 一日中 みちしお', () => {
    const at = (h: number, m = 0) => h * 60 + m;
    expect(seaTide(at(0), 'clear')).toBe('high');
    expect(seaTide(at(5, 59), 'clear')).toBe('high');
    expect(seaTide(at(6), 'clear')).toBe('low');
    expect(seaTide(at(11, 59), 'cloudy')).toBe('low');
    expect(seaTide(at(12), 'clear')).toBe('high');
    expect(seaTide(at(17, 59), null)).toBe('high');
    expect(seaTide(at(18), 'clear')).toBe('low');
    expect(seaTide(at(23, 59), 'clear')).toBe('low');
    for (const h of [3, 8, 14, 20]) {
      expect(seaTide(at(h), 'rain')).toBe('high');
      expect(seaTide(at(h), 'storm')).toBe('high');
    }
  });
  it('層の マス: ひがたは ひくと 歩ける・みおすじは どろ・うきあしは みちると 橋', () => {
    expect(tideTile('f', 'low')).toBeNull();
    expect(tideTile('f', 'high')).toBe(T.WATER);
    expect(tideTile('c', 'low')).toBe(T.VOID);
    expect(tideTile('c', 'high')).toBe(T.WATER);
    expect(tideTile('r', 'low')).toBe(T.VOID);
    expect(tideTile('r', 'high')).toBe(T.PATH);
    expect(tideTile('c', 'dry')).toBe(T.DIRT);
    expect(tideTile('f', 'dry')).toBeNull();
  });
  it('水門を あけると ちかみちの みおすじは ずっと ひあがる（ほかは 海の 潮の まま）', () => {
    const tides = ASHINAMI.tides!;
    const [x, y] = [SHORTCUT.x + 5, SHORTCUT.y];
    expect(levelAt(tides, x, y, 'high', {})).toBe('high');
    expect(levelAt(tides, x, y, 'high', { [AF.suimon]: true })).toBe('dry');
    expect(levelAt(tides, x, y, 'low', { [AF.suimon]: true })).toBe('dry');
    expect(levelAt(tides, 10, 45, 'high', { [AF.suimon]: true })).toBe('high');
  });
});

describe('しつげんの つながり', () => {
  const east: [number, number] = [AS_EAST.x - 1, AS_EAST.y];
  for (const sea of ['low', 'high'] as const) {
    it(`${sea === 'low' ? 'ひきしお' : 'みちしお'}: 出入口・しるべいし 3 つ・霧の 入口・水門へ 行ける`, () => {
      const m = mapAt(ASHINAMI, sea);
      const r = reach(m, east);
      expect(r.has(`${AS_WEST.x},${AS_WEST.y}`), 'にし').toBe(true);
      expect(r.has(`${AS_SOUTH.x},${AS_SOUTH.y}`), 'みなみ').toBe(true);
      expect(nextTo(r, PILLAR_STONE.x, PILLAR_STONE.y), 'しおみばしら').toBe(true);
      expect(nextTo(r, FORK_STONE.x, FORK_STONE.y), 'みおの わかれめ').toBe(true);
      expect(nextTo(r, MAZE_STONE.x, MAZE_STONE.y), 'あしの めいろ').toBe(true);
      expect(r.has(`${FOG_START.x},${FOG_START.y}`), '霧').toBe(true);
      expect(nextTo(r, SUIMON.x, SUIMON.y + 1) || nextTo(r, SUIMON.x - 1, SUIMON.y + 1), '水門').toBe(true);
    });
  }
  it('しずみ みはりとうの 島は ひきしおだけ 歩いて わたれる。舟こぎで まんなかの 道へ もどれる', () => {
    const door: [number, number] = [TOWER_DOOR.x, TOWER_DOOR.y + 1];
    expect(reach(mapAt(ASHINAMI, 'low'), east).has(door.join(','))).toBe(true);
    expect(reach(mapAt(ASHINAMI, 'high'), east).has(door.join(','))).toBe(false);
    // 島の 中から 舟こぎの となりへ 行ける（みちしおでも）
    const boat = ASHINAMI.objects!.find((o) => o.kind === 'npc' && o.id === 'boatman')!;
    expect(nextTo(reach(mapAt(ASHINAMI, 'high'), door), boat.x, boat.y)).toBe(true);
  });
  it('水門は 内側（西）からしか あけられない: ひがしの 入口から ちかみちは 通れない（あけた あとは 通れる）', () => {
    const inside: [number, number] = [SHORTCUT.x, SHORTCUT.y];
    const before = reach(mapAt(ASHINAMI, 'low'), east);
    expect(before.has(`${SHORTCUT.x + 10},${SHORTCUT.y}`)).toBe(false);
    const after = reach(mapAt(ASHINAMI, 'high', { [AF.suimon]: true }), east);
    expect(after.has(`${SHORTCUT.x + 10},${SHORTCUT.y}`)).toBe(true);
    expect(after.has(inside.join(','))).toBe(true);
  });
  it('ひがたみち: 北の 入口から ニイハリへ どちらの 潮でも 行ける', () => {
    for (const sea of ['low', 'high'] as const) {
      const r = reach(mapAt(SOKUSEN3, sea), [24, 1]);
      expect(r.has('47,18'), sea).toBe(true);
    }
  });
  it('よるの ひきしおだけ 古い はこに とどく', () => {
    const box = SOKUSEN3.objects!.find((o) => o.kind === 'decor' && o.sprite === 'crate')!;
    expect(nextTo(reach(mapAt(SOKUSEN3, 'low'), [24, 1]), box.x, box.y)).toBe(true);
    expect(nextTo(reach(mapAt(SOKUSEN3, 'high'), [24, 1]), box.x, box.y)).toBe(false);
  });
});

describe('くすりの ぬまぞの', () => {
  const start: [number, number] = [TT_ENTRY.x, TT_ENTRY.y];
  const goal = (r: Set<string>) => nextTo(r, HISHI_AT.x, HISHI_AT.y);
  const flagsOf = (bits: number): Flags => Object.fromEntries(PONDS.map((p, i) => [p.flag, !!(bits & (1 << i))]));

  /** 池の 水位（3 ビット）と 位置で さがす。ハンドルの となりで ビットを かえられる */
  function solve(sea: 'low' | 'high'): number | null {
    const seen = new Set<string>();
    let frontier: { bits: number; at: [number, number]; steps: number }[] = [{ bits: 0, at: start, steps: 0 }];
    while (frontier.length) {
      const next: typeof frontier = [];
      for (const st of frontier) {
        const key = `${st.bits}:${st.at}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const r = reach(mapAt(TRIAL_TAKAYUKA, sea, flagsOf(st.bits)), st.at, flagsOf(st.bits));
        if (goal(r)) return st.steps;
        for (const h of HANDLES) {
          const spot = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [h.x + dx, h.y + dy] as [number, number]).find(([x, y]) => r.has(`${x},${y}`));
          if (spot) next.push({ bits: st.bits ^ (1 << h.pond), at: spot, steps: st.steps + 1 });
        }
      }
      frontier = next;
    }
    return null;
  }

  it('はじめの 水位（ぜんぶ ひく）では ヒシに とどかない', () => {
    const r = reach(mapAt(TRIAL_TAKAYUKA, 'low'), start);
    expect(goal(r)).toBe(false);
  });
  it('ハンドルで とける（海の 潮に かかわらない）。4 回 まわす', () => {
    expect(solve('low')).toBe(4);
    expect(solve('high')).toBe(4);
  });
  it('試練の あとは 池が ひあがって どこでも 歩ける', () => {
    const f = { [AF.trialDone]: true };
    expect(goal(reach(mapAt(TRIAL_TAKAYUKA, 'high', f), start))).toBe(true);
  });
  it('入りなおすと 池の フラグは もどる（onEnter）・かねも ある', () => {
    expect(TRIAL_TAKAYUKA.onEnter).toBeDefined();
    expect(TRIAL_TAKAYUKA.objects!.some((o) => o.kind === 'decor' && o.sprite === 'bell_post')).toBe(true);
  });
});

describe('目あて', () => {
  /** 第1幕の 組の 前の 目あて（序章・モトイ）を ぜんぶ おえた フラグ */
  function beforeAct1(): { flags: Flags; badges: string[] } {
    const save = newSave('mihate');
    const meet = (c: Cond) => {
      if (c.flag) save.flags[c.flag] = true;
      if (c.badge) save.badges.push(c.badge);
      if (c.visited) recordVisit(save, c.visited);
      for (const x of c.all ?? []) meet(x);
      if (c.any?.[0]) meet(c.any[0]);
    };
    for (let guard = 0; guard < 100; guard++) {
      const cur = currentGoals(MIHATE_GOALS, { save });
      if (!cur.length || cur[0].group) break;
      meet(cur[0].until);
    }
    return { flags: { ...save.flags }, badges: [...save.badges] };
  }
  function env(flags: Flags, badges: string[] = []): QuestEnv {
    const pre = beforeAct1();
    const save = newSave('mihate');
    Object.assign(save.flags, pre.flags, flags);
    save.badges.push(...pre.badges, ...badges);
    return { save };
  }
  it('入院の あと 第1幕の 区域の 目あてが いっしょに 並ぶ（どちらから でも）', () => {
    const targets = (e: QuestEnv) => currentGoals(MIHATE_GOALS, e).map((g) => g.target);
    const first = targets(env({}));
    expect(first).toContain('takayuka');
    expect(first.length).toBeGreaterThan(1);
    // ハテナシを おえても アシナミの 目あては のこる
    const done = env({ [HF.metTabi]: true, [HF.asked]: true, [HF.youngN]: true, [HF.youngSw]: true, [HF.abumiBack]: true, [HF.survey]: true, [HF.wadachiDelivered]: true }, ['mb_wadachi']);
    expect(targets(done)).toContain('takayuka');
    expect(targets(done)).not.toContain('wadachi');
    expect(targets(done)).not.toContain('hatenashi');
    // アシナミを すすめると つぎの 目あて
    const mid = env({ [AF.asked]: true, [AF.child]: true, [AF.inc]: true, [AF.survey]: true });
    expect(targets(mid)).toContain('trial_takayuka');
    const fin = env({ [AF.asked]: true, [AF.child]: true, [AF.inc]: true, [AF.survey]: true, [AF.delivered]: true }, [BADGE_HISHI]);
    expect(targets(fin)).not.toContain('takayuka');
    expect(targets(fin)).not.toContain('trial_takayuka');
    // 区域ごとに 1 つ だけ
    expect(currentGoals(MIHATE_GOALS, env({})).filter((g) => ['takayuka', 'ashinami', 'trial_takayuka'].includes(g.target ?? '')).length).toBe(1);
  });
});

describe('マップの つながり・トレーナー', () => {
  it('出入口の 先の マップと 入口が ある（モトイ・ニイハリ ↔ そくせん も）', () => {
    for (const m of MAPS) {
      for (const w of m.warps ?? []) {
        expect(hasMap(w.to), `${m.id} → ${w.to}`).toBe(true);
        const to = byId.get(w.to) ?? getMapDef(w.to);
        if (w.entry) expect(to.entries?.[w.entry], `${m.id} → ${w.to}.${w.entry}`).toBeDefined();
      }
    }
    const motoi = getMapDef('motoi');
    expect((motoi.warps ?? []).some((w) => w.to === 'sokusen2' && w.entry === 'from_motoi')).toBe(true);
    const niihari = getMapDef('niihari');
    expect((niihari.warps ?? []).some((w) => w.to === 'sokusen3' && w.entry === 'from_niihari')).toBe(true);
  });
  it('人・トレーナーは 水や 木の 上に 立たない（どちらかの 潮で 歩ける マス）', () => {
    for (const def of MAPS) {
      // parseMap は おなじ マップを つかいまわす ので 潮ごとに じゅんに しらべる
      const walk = (sea: 'low' | 'high', x: number, y: number) => { const m = mapAt(def, sea); return !SOLID.has(m.over?.get(y * m.w + x) ?? m.tiles[y * m.w + x]); };
      for (const o of def.objects ?? []) {
        if (o.kind !== 'npc' && o.kind !== 'trainer') continue;
        const ok = walk('low', o.x, o.y) || walk('high', o.x, o.y);
        expect(ok, `${def.id} ${o.kind} (${o.x},${o.y})`).toBe(true);
      }
    }
  });
  it('道具・トレーナー・種族が ある', () => {
    for (const m of MAPS) for (const o of m.objects ?? []) {
      if (o.kind === 'item') expect(ITEMS[o.item], `${m.id} ${o.item}`).toBeDefined();
      if (o.kind === 'trainer') expect(TRAINERS[o.trainer], `${m.id} ${o.trainer}`).toBeDefined();
    }
    for (const t of ASHINAMI_AREA.trainers ?? []) {
      for (const p of [...t.party, ...Object.values(t.tiers ?? {}).flat()]) expect(SPECIES[p.species], `${t.id} ${p.species}`).toBeDefined();
    }
    const qs = (ASHINAMI_AREA.quests ?? []).map((q) => q.id);
    for (const id of Object.values(Q)) expect(qs).toContain(id);
    expect(ASHINAMI_AREA.landmarks).toHaveLength(Object.keys(LM).length);
  });
  it('ヒシの 手持ちは 証の 数で 2・3・4 ひき。ふたごは ダブル', () => {
    const t = TRAINERS.mh_leader_hishi;
    expect([0, 1, 2].map((k) => t.tiers![k].length)).toEqual([2, 3, 4]);
    expect(TRAINERS.mh_s3_twins.format).toBe('double');
  });
  it('にがよもぎは ひがたに 3 つ（ひきしおで 歩ける マス）', () => {
    const grass = ASHINAMI.objects!.filter((o) => o.kind === 'item' && o.item === 'bitter_grass');
    expect(grass).toHaveLength(3);
    const r = reach(mapAt(ASHINAMI, 'low'), [AS_EAST.x - 1, AS_EAST.y]);
    for (const g of grass) expect(r.has(`${g.x},${g.y}`), `${g.x},${g.y}`).toBe(true);
  });
});
