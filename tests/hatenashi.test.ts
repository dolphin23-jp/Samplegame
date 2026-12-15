/**
 * ミハテ 第1幕 ハテナシ（src/world/mihate/hatenashi/）の 点検。
 * - かぜみち（game/wind.ts）: 時間で 向きが かわる・花の 輪で とまる・出る フラグ
 * - まよい霧（game/fog.ts）: 正しい 道は まよわない・はずれると まよう・道の おわりは 晴れた 所・はりは 道の 先
 * - むれおい（まきばの しれん）: 3 つの 区画が 昼でも 夜でも とける（押す きまりを まねて さがす）
 * - 出る モンスターの 区域（zones の hideIf）・名所・群れ・ぬしの 知らせ
 * - マップの つながり（出入口・入口・道具・トレーナー・依頼）
 */
import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/data/items';
import { SPECIES } from '../src/data/species';
import type { TimeOfDay } from '../src/game/clock';
import { addLandmark, hasLandmark } from '../src/game/explore';
import { fogAt, fogLost, fogRoute, needleTarget } from '../src/game/fog';
import { windDirAt, windLanding, windStopAt } from '../src/game/wind';
import { CHARS, SOLID } from '../src/overworld/tiles';
import { newSave } from '../src/save/save';
import { encountersAt } from '../src/world/encounters';
import { HATENASHI_AREA } from '../src/world/mihate/hatenashi';
import { HF, LM, Q } from '../src/world/mihate/hatenashi/flags';
import { FOG_BACK, FOG_RECT, FOG_START, HATENASHI, ROCK_CLEAR, WIND_A } from '../src/world/mihate/hatenashi/plain';
import { TRIAL_PENS, TRIAL_WADACHI, TRIAL_YOUNG } from '../src/world/mihate/hatenashi/trial';
import { getMapDef, hasMap } from '../src/world/maps';
import { TRAINERS } from '../src/world/trainers';
import type { MapDef, MapObj } from '../src/world/types';

const TIMES: TimeOfDay[] = ['morning', 'day', 'evening', 'night'];
const MAPS = HATENASHI_AREA.maps;
const byId = new Map(MAPS.map((m) => [m.id, m]));

describe('かぜみち', () => {
  it('西の かぜみち A: 朝・昼は 北へ、夕・夜は 南へ。花の 輪で とまる', () => {
    const x = WIND_A.x;
    const y = 45;
    expect(windDirAt(HATENASHI, x, y, 'day')).toBe('up');
    expect(windDirAt(HATENASHI, x, y, 'morning')).toBe('up');
    expect(windDirAt(HATENASHI, x, y, 'night')).toBe('down');
    expect(windDirAt(HATENASHI, x, y, 'evening')).toBe('down');
    expect(windStopAt(HATENASHI, x, 33)).toBe(true);
    expect(windDirAt(HATENASHI, x, 33, 'day')).toBeNull();
    // 昼に 南の はしから のると つぎの 花の 輪まで 運ばれる
    const free = () => false;
    expect(windLanding(HATENASHI, x, 60, 'day', free).y).toBe(57);
    expect(windLanding(HATENASHI, x, 54, 'day', free).y).toBe(35);
    expect(windLanding(HATENASHI, x, 50, 'night', free).y).toBe(55);
    // かぜみちの 外は 風が ない
    expect(windDirAt(HATENASHI, x + 5, y, 'day')).toBeNull();
  });

  it('ひとつ岩を まわる 輪の 道は 霧が 晴れてから。朝と 夕で まわる 向きが ぎゃく', () => {
    expect(windDirAt(HATENASHI, 46, ROCK_CLEAR.y + 1, 'morning')).toBeNull();
    const on = { [HF.inc]: true };
    expect(windDirAt(HATENASHI, 46, 21, 'morning', on)).toBe('right');
    expect(windDirAt(HATENASHI, 46, 21, 'evening', on)).toBe('left');
  });
});

describe('まよい霧（ひとつ岩）', () => {
  const fog = HATENASHI.fogs!.find((f) => f.route)!;
  it('正しい 道は どこも まよわず、道の おわりは 晴れた 所', () => {
    const route = fogRoute(fog);
    expect(route[0]).toEqual([FOG_START.x, FOG_START.y]);
    for (const [x, y] of route) expect(fogLost(fog, x, y)).toBe(false);
    const [ex, ey] = route[route.length - 1];
    expect(ex >= ROCK_CLEAR.x && ex < ROCK_CLEAR.x + ROCK_CLEAR.w && ey >= ROCK_CLEAR.y && ey < ROCK_CLEAR.y + ROCK_CLEAR.h).toBe(true);
    // 道は 歩ける マス
    for (const [x, y] of route) expect(SOLID.has(CHARS[HATENASHI.rows[y][x]])).toBe(false);
  });
  it('道から はずれると まよう（入口へ）。霧の 外と 晴れた 所は まよわない', () => {
    expect(fogLost(fog, FOG_START.x - 2, FOG_START.y - 1)).toBe(true);
    expect(fogLost(fog, FOG_RECT.x + 1, FOG_RECT.y + 1)).toBe(true);
    expect(fogLost(fog, ROCK_CLEAR.x + 2, ROCK_CLEAR.y + 2)).toBe(false);
    expect(fogLost(fog, FOG_BACK.x, FOG_BACK.y)).toBe(false);
    expect(fogLost(fog, FOG_RECT.x - 1, FOG_RECT.y)).toBe(false);
  });
  it('たのまれる 前は どこも まよい、ヨハク団を おいはらうと 霧は 晴れる', () => {
    const pre = fogAt(HATENASHI, FOG_START.x, FOG_START.y, {});
    expect(pre && fogLost(pre, FOG_START.x, FOG_START.y - 1)).toBe(true);
    expect(fogAt(HATENASHI, FOG_START.x, FOG_START.y, { [HF.asked]: true })).toBe(fog);
    expect(fogAt(HATENASHI, FOG_START.x, FOG_START.y, { [HF.asked]: true, [HF.inc]: true })).toBeNull();
  });
  it('はりは 道の 先を さす', () => {
    const route = fogRoute(fog);
    expect(needleTarget(fog, FOG_START.x, FOG_START.y)).toEqual(route[4]);
    expect(fog.needle).toBe('harikobako');
  });
});

// ------------------------------------------------------------ むれおい
/** まきばの しれんの 押す きまりを まねて (主人公, 子) の 場所を さがし、囲いに 入れられるか */
function solvePen(def: MapDef, flags: Record<string, boolean>, time: TimeOfDay, start: [number, number], child: [number, number], pens: string[]): number {
  const seen = (o: MapObj): boolean => !(o.hideIf && flags[o.hideIf]) && !(o.showIf && !flags[o.showIf]);
  const solidObj = new Set<string>();
  for (const o of def.objects ?? []) {
    if (!seen(o)) continue;
    if (o.kind === 'npc' && o.push) continue;
    if (o.kind === 'trigger' || o.kind === 'item') continue;
    if (o.kind === 'decor' && o.solid === false) continue;
    const w = 'w' in o ? (o.w ?? 1) : 1;
    const h = 'h' in o ? (o.h ?? 1) : 1;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) solidObj.add(`${o.x + i},${o.y + j}`);
  }
  const wall = (x: number, y: number): boolean =>
    y < 0 || x < 0 || y >= def.rows.length || x >= def.rows[0].length || SOLID.has(CHARS[def.rows[y][x]]) || solidObj.has(`${x},${y}`);
  const penOf = (x: number, y: number) => (def.pens ?? []).find((p) => pens.includes(p.flag) && x >= p.x && y >= p.y && x < p.x + p.w && y < p.y + p.h);
  const D: [number, number][] = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  const key = (a: number[]) => a.join(',');
  // 主人公が 風に のると 運ばれる
  const land = (x: number, y: number, cx: number, cy: number) =>
    windLanding(def, x, y, time, (a, b) => wall(a, b) || (a === cx && b === cy));
  const s0 = land(start[0], start[1], child[0], child[1]);
  const q: number[][] = [[s0.x, s0.y, child[0], child[1], 0]];
  const visited = new Set([key(q[0].slice(0, 4))]);
  while (q.length) {
    const [px, py, cx, cy, n] = q.shift()!;
    for (const [dx, dy] of D) {
      let nx = px + dx;
      let ny = py + dy;
      let ncx = cx;
      let ncy = cy;
      if (nx === cx && ny === cy) {
        // 押す: 子の 前が ふさがって いれば うごかない
        if (wall(cx + dx, cy + dy)) continue;
        ncx = cx + dx;
        ncy = cy + dy;
        const c = windLanding(def, ncx, ncy, time, (a, b) => wall(a, b) || (a === nx && b === ny));
        ncx = c.x;
        ncy = c.y;
        if (penOf(ncx, ncy)) return n + 1;
      } else if (wall(nx, ny)) continue;
      const p = land(nx, ny, ncx, ncy);
      nx = p.x;
      ny = p.y;
      const k = key([nx, ny, ncx, ncy]);
      if (visited.has(k)) continue;
      visited.add(k);
      q.push([nx, ny, ncx, ncy, n + 1]);
    }
  }
  return -1;
}

describe('まきばの しれん（むれおい）', () => {
  const before = { [HF.wadachiReunion]: true };
  const pen3 = TRIAL_PENS.filter((p) => p.y === 7).map((p) => p.flag);
  for (const time of TIMES) {
    it(`3 つの 区画が とける（${time}）`, () => {
      const [y1, y2, y3] = TRIAL_YOUNG;
      // 1: 入口から
      expect(solvePen(TRIAL_WADACHI, before, time, [14, 24], [y1.x, y1.y], [HF.pen1])).toBeGreaterThan(0);
      // 2: 1 つめの とびらの 先から
      const f2 = { ...before, [HF.pen1]: true };
      expect(solvePen(TRIAL_WADACHI, f2, time, [14, 12], [y2.x, y2.y], [HF.pen2])).toBeGreaterThan(0);
      // 3: 風の 床（昼は 右・夜は 左。どちらの 囲いでも よい）
      const f3 = { ...f2, [HF.pen2]: true };
      expect(solvePen(TRIAL_WADACHI, f3, time, [14, 8], [y3.x, y3.y], pen3)).toBeGreaterThan(0);
    });
  }
  it('アブミの ぶたいから 入口へ もどれる（風の 床を よこぎらず 東の 段差を とびおりる）', () => {
    const def = TRIAL_WADACHI;
    const rows = def.rows;
    const flags: Record<string, boolean> = { [HF.wadachiReunion]: true, [HF.pen1]: true, [HF.pen2]: true, [HF.pen3]: true };
    const objs = (def.objects ?? []).filter((o) => o.kind !== 'trigger' && !(o.kind === 'decor' && o.solid === false)
      && !(o.hideIf && flags[o.hideIf]) && !(o.showIf && !flags[o.showIf]) && !(o.kind === 'npc' && o.push));
    const wall = (x: number, y: number) => !rows[y]?.[x] || SOLID.has(CHARS[rows[y][x]]) || objs.some((o) => o.x === x && o.y === y);
    for (const time of TIMES) {
      const seen = new Set<string>(['14,2']);
      const q: [number, number][] = [[14, 2]];
      while (q.length) {
        const [x, y] = q.shift()!;
        for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
          let nx = x + dx;
          let ny = y + dy;
          if (rows[ny]?.[nx] === 'v') { if (dy !== 1) continue; ny += 1; }
          if (wall(nx, ny)) continue;
          const l = windLanding(def, nx, ny, time, wall);
          nx = l.x; ny = l.y;
          if (seen.has(`${nx},${ny}`)) continue;
          seen.add(`${nx},${ny}`);
          q.push([nx, ny]);
        }
      }
      expect(seen.has('14,24'), time).toBe(true);
    }
  });
  it('子は 押せる 子、とびらは 囲いの フラグで ひらく', () => {
    for (const y of TRIAL_YOUNG) {
      const o = TRIAL_WADACHI.objects!.find((x) => x.kind === 'npc' && x.id === y.id);
      expect(o && o.kind === 'npc' && o.push).toBe(true);
    }
    const gates = TRIAL_WADACHI.objects!.filter((o) => o.kind === 'decor' && o.sprite === 'gate_fence');
    expect(gates.map((g) => g.hideIf).sort()).toEqual([HF.pen1, HF.pen2, HF.pen3].sort());
  });
});

describe('出る モンスター・名所・群れ', () => {
  it('霧の 中の 区域は 霧が 晴れると なくなる', () => {
    const fogZone = encountersAt(HATENASHI, FOG_START.x - 1, FOG_START.y - 3, {});
    const cleared = encountersAt(HATENASHI, FOG_START.x - 1, FOG_START.y - 3, { [HF.inc]: true });
    expect(fogZone.encounters).toBeDefined();
    expect(fogZone.encounters).not.toBe(cleared.encounters);
  });
  it('出る 種族は ある 種族、時間・天気の 行も ある', () => {
    let timed = 0;
    for (const m of MAPS) {
      for (const e of [m.encounters, ...(m.zones ?? []).map((z) => z.encounters)]) {
        for (const slots of Object.values(e ?? {})) {
          for (const s of slots ?? []) {
            expect(SPECIES[s.species], `${m.id} ${s.species}`).toBeDefined();
            if (s.time || s.weather) timed++;
          }
        }
      }
    }
    expect(timed).toBeGreaterThan(5);
  });
  it('名所は 12、しらべると 1 回だけ 数える', () => {
    expect(HATENASHI_AREA.landmarks).toHaveLength(12);
    const s = newSave('mihate');
    expect(addLandmark(s, LM.hitotsuiwa)).toBe(true);
    expect(addLandmark(s, LM.hitotsuiwa)).toBe(false);
    expect(hasLandmark(s, LM.hitotsuiwa)).toBe(true);
    // どの 名所も どこかの マップの もの・台本に ある
    const used = new Set<string>();
    for (const m of MAPS) for (const o of m.objects ?? []) if ('landmark' in o && o.landmark) used.add(o.landmark);
    for (const id of HATENASHI_AREA.landmarks ?? []) expect(used.has(id) || ([LM.hitotsuiwa, LM.ishinowa, LM.hoshinoido] as string[]).includes(id), id).toBe(true);
  });
  it('群れは 種族と レベルが あり、ぬしは 証が ないと 知らせる', () => {
    const herd = HATENASHI.objects!.filter((o) => o.kind === 'npc' && o.herd);
    expect(herd.length).toBeGreaterThan(15);
    for (const o of herd) if (o.kind === 'npc') expect(SPECIES[o.herd!.species]).toBeDefined();
    const lead = herd.find((o) => o.kind === 'npc' && o.herd!.lead);
    expect(lead).toBeDefined();
    const nushi = HATENASHI.objects!.find((o) => o.kind === 'symbol');
    expect(nushi && nushi.kind === 'symbol' && nushi.level).toBe(24);
    expect(nushi && nushi.kind === 'symbol' && nushi.warn?.badges).toBe(1);
  });
});

describe('マップの つながり', () => {
  it('出入口の 先の マップと 入口が ある（モトイ ↔ あぜみち も）', () => {
    for (const m of MAPS) {
      for (const w of m.warps ?? []) {
        expect(hasMap(w.to), `${m.id} → ${w.to}`).toBe(true);
        const to = byId.get(w.to) ?? getMapDef(w.to);
        if (w.entry && to) expect(to.entries?.[w.entry], `${m.id} → ${w.to}.${w.entry}`).toBeDefined();
      }
      for (const o of m.objects ?? []) if (o.kind === 'building' && o.to) expect(hasMap(o.to), `${m.id} → ${o.to}`).toBe(true);
    }
    expect(byId.get('sokusen4')!.entries!.from_motoi).toBeDefined();
    const motoi = getMapDef('motoi');
    expect(motoi.entries?.from_sokusen4).toBeDefined();
    expect((motoi.warps ?? []).some((w) => w.to === 'sokusen4' && w.entry === 'from_motoi')).toBe(true);
  });
  it('入口と 出入口は 歩ける マス', () => {
    for (const m of MAPS) {
      for (const [k, e] of Object.entries(m.entries ?? {})) {
        expect(SOLID.has(CHARS[m.rows[e.y]?.[e.x]]), `${m.id}.${k}`).toBe(false);
      }
      for (const w of m.warps ?? []) expect(m.rows[w.y]?.[w.x], `${m.id} warp ${w.x},${w.y}`).toBeDefined();
      for (const r of m.rows) expect(r.length).toBe(m.rows[0].length);
    }
  });
  it('道具・トレーナー・依頼の id が ある', () => {
    for (const m of MAPS) {
      for (const o of m.objects ?? []) {
        if (o.kind === 'item') expect(ITEMS[o.item], `${m.id} ${o.item}`).toBeDefined();
        if (o.kind === 'trainer') expect(TRAINERS[o.trainer], `${m.id} ${o.trainer}`).toBeDefined();
      }
    }
    for (const t of HATENASHI_AREA.trainers ?? []) {
      for (const p of [...t.party, ...Object.values(t.tiers ?? {}).flat()]) expect(SPECIES[p.species], `${t.id} ${p.species}`).toBeDefined();
    }
    const qs = (HATENASHI_AREA.quests ?? []).map((q) => q.id);
    for (const id of [Q.q19, Q.q20, Q.q21, Q.q22, Q.q23]) expect(qs).toContain(id);
  });
  it('アブミの 手持ちは 証の 数で 2・3・4 ひき', () => {
    const t = TRAINERS.mh_leader_abumi;
    expect([0, 1, 2].map((k) => t.tiers![k].length)).toEqual([2, 3, 4]);
  });
});
