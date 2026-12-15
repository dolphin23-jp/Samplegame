/**
 * ミハテ 第2幕 南 ソコゾラ（src/world/mihate/sokozora/）の 点検。
 * - 暗さ（MapDef.darkness）: 結晶の灯で 見える 半径が ひろがる・町の 暗さは そとの 時間を うつす・大結晶で もどる
 * - ほしぞこの ほら: 光の すじと かがみの 結晶（はじめは とどかない・とける・もどせる）・とびらの むこうは とびらが とけて から
 * - ほしよみの まど（試練）: 星の いしの 順（まちがえると ぜんぶ きえる・ひる よる どちらも とける）
 * - 道の つながり・トレーナーの 段・登録
 */
import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/data/items';
import { DARK_DEFAULTS, darkDepth, lampCount, litLamps, viewRadius } from '../src/game/darkness';
import { traceBeam } from '../src/game/beam';
import { TIMES_OF_DAY, type TimeOfDay } from '../src/game/clock';
import { parseMap, staticBlocked, type MapData } from '../src/overworld/map';
import { encountersAt } from '../src/world/encounters';
import { MIHATE_AREAS, MIHATE_GOALS, MIHATE_QUESTS } from '../src/world/mihate';
import { SOKUSEN7 as CHUUBAN_SOKUSEN7 } from '../src/world/mihate/chuuban/sokusen7';
import { SOKOZORA_AREA } from '../src/world/mihate/sokozora';
import { DEEP_BEAM, DEEP_ROWS, DOOR, MIRRORS, deepBeamHit } from '../src/world/mihate/sokozora/deep';
import { BADGE_HOSHIZOKO, LAMP, LM, MIRROR, Q, SO } from '../src/world/mihate/sokozora/flags';
import { SOKOZORA_GATE } from '../src/world/mihate/sokozora/gate';
import { SOKOZORA_LAKE } from '../src/world/mihate/sokozora/lake';
import { isDayTime, starOrder, touchStar } from '../src/world/mihate/sokozora/stars';
import { SOKOZORA, TOWN_CRYSTAL } from '../src/world/mihate/sokozora/town';
import { STAR_DOORS, STAR_ROOMS, TRIAL_ENTRY, TRIAL_SOKOZORA, TRIAL_YUMEJI } from '../src/world/mihate/sokozora/trial';
import { rowsWall } from '../src/world/mihate/sokozora/common';
import { TRAINERS } from '../src/world/trainers';
import type { MapDef } from '../src/world/types';

type Pt = [number, number];
const key = (x: number, y: number) => `${x},${y}`;
const mapOf = (id: string): MapDef => SOKOZORA_AREA.maps.find((m) => m.id === id)!;
const DEEP = mapOf('sokozora_deep');

/** 歩いて 行ける マス（道具・なみのり なし。人は よけて とおれる） */
function reach(m: MapData, starts: Pt[], flags: Record<string, boolean>): Set<string> {
  const seen = new Set<string>(starts.map(([x, y]) => key(x, y)));
  const q = [...starts];
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (seen.has(key(nx, ny)) || staticBlocked(m, nx, ny, flags)) continue;
      seen.add(key(nx, ny));
      q.push([nx, ny]);
    }
  }
  return seen;
}
const touches = (r: Set<string>, x: number, y: number) => [[x, y - 1], [x, y + 1], [x - 1, y], [x + 1, y]].some(([a, b]) => r.has(key(a, b)));
const entry = (def: MapDef, name: string): Pt => [def.entries![name].x, def.entries![name].y];

describe('くらやみ（MapDef.darkness）', () => {
  const gate = SOKOZORA_GATE.darkness!;
  it('結晶の灯を ともすと 見える 半径が ひろがる（上限 あり）', () => {
    const none = viewRadius(gate, {});
    expect(none).toBe(gate.radius ?? DARK_DEFAULTS.radius);
    const one = viewRadius(gate, { [LAMP.gate[0]]: true });
    expect(one).toBeGreaterThan(none);
    const all = Object.fromEntries(LAMP.gate.map((f) => [f, true]));
    expect(viewRadius(gate, all)).toBeGreaterThan(one);
    expect(viewRadius(gate, all)).toBeLessThanOrEqual(gate.max ?? DARK_DEFAULTS.max);
    expect(lampCount(gate, all)).toEqual({ lit: LAMP.gate.length, total: LAMP.gate.length });
    expect(litLamps(gate, {}).every((l) => !l.flag)).toBe(true);
  });

  it('どの 区域の 結晶の灯も 暗さの 灯りに ある', () => {
    const maps: Record<keyof typeof LAMP, MapDef> = { gate: SOKOZORA_GATE, town: SOKOZORA, deep: DEEP, lake: SOKOZORA_LAKE };
    for (const [g, def] of Object.entries(maps)) {
      const flags = (def.darkness!.lamps ?? []).map((l) => l.flag).filter(Boolean);
      for (const f of LAMP[g as keyof typeof LAMP]) expect(flags, `${g} ${f}`).toContain(f);
    }
  });

  it('町の 暗さは そとの 時間を うつす（よる ＞ ゆうがた ＞ あさ ＞ ひる）。大結晶が よみがえると うすく なる', () => {
    const d = SOKOZORA.darkness!;
    const at = (h: number, flags: Record<string, boolean> = {}) => darkDepth(d, h * 60, flags);
    expect(at(23)).toBeGreaterThan(at(18));
    expect(at(18)).toBeGreaterThan(at(7));
    expect(at(7)).toBeGreaterThan(at(13));
    // くもって いる（霧晶が ほられた）あいだは いつもより くらい
    for (const h of [7, 13, 18, 23]) expect(at(h)).toBeGreaterThan(at(h, { [SO.crystalRevived]: true }));
    // ひるでも まっくらには ならず、よるでも 0.97 を こえない
    expect(at(13, { [SO.crystalRevived]: true })).toBeLessThan(0.4);
    expect(at(1)).toBeLessThanOrEqual(0.97);
  });

  it('いりぐちどう・ほら・ちていこ・試練は いつも 暗い（時間で かわらない）', () => {
    for (const def of [SOKOZORA_GATE, DEEP, SOKOZORA_LAKE, TRIAL_SOKOZORA]) {
      expect(def.darkness, def.id).toBeTruthy();
      expect(darkDepth(def.darkness!, 13 * 60, {})).toBe(darkDepth(def.darkness!, 23 * 60, {}));
      expect(darkDepth(def.darkness!, 13 * 60, {})).toBeGreaterThan(0.6);
    }
    // 町の 大結晶は 小さな 灯り（半径を ひろげない）
    const big = SOKOZORA.darkness!.lamps!.find((l) => l.x === TOWN_CRYSTAL.x && l.y === TOWN_CRYSTAL.y);
    expect(big?.small).toBe(true);
  });

  it('いりぐちどう: どの 結晶の灯にも 道具なしで とどく', () => {
    const m = parseMap(SOKOZORA_GATE);
    const r = reach(m, [entry(SOKOZORA_GATE, 'from_sokusen7')], {});
    for (const l of SOKOZORA_GATE.darkness!.lamps!.filter((x) => x.flag)) expect(touches(r, l.x, l.y), `${l.x},${l.y}`).toBe(true);
    // ソコゾラへ（きた）と ソクセン7へ（ひがし）
    expect(r.has(key(...entry(SOKOZORA_GATE, 'from_sokozora')))).toBe(true);
  });
});

describe('ほしぞこの ほら: 光の すじと かがみの 結晶', () => {
  const wall = rowsWall(DEEP_ROWS);
  const combos = Array.from({ length: 1 << MIRROR.length }, (_, n) => Object.fromEntries(MIRROR.map((f, i) => [f, !!(n & (1 << i))])));

  it('はじめ（ぜんぶ もどした 向き）は とびらに とどかない', () => {
    expect(deepBeamHit({})).toBe(false);
    expect(deepBeamHit(Object.fromEntries(MIRROR.map((f) => [f, false])))).toBe(false);
  });

  it('かがみを まわすと とどく（こたえは ひとつ 以上）。もどしいしで はじめに もどる', () => {
    const sol = { [MIRROR[2]]: true, [MIRROR[3]]: true };
    expect(deepBeamHit(sol)).toBe(true);
    const hits = combos.filter((f) => deepBeamHit(f));
    expect(hits.length).toBeGreaterThanOrEqual(1);
    expect(hits.length).toBeLessThan(combos.length / 4);
    // 1 つ まわす だけでは とどかない
    for (const f of MIRROR) expect(deepBeamHit({ [f]: true }), f).toBe(false);
    // もどしいし（ぜんぶ false）
    expect(deepBeamHit(Object.fromEntries(MIRROR.map((f) => [f, false])))).toBe(false);
  });

  it('光の 通り道に 置き物が ない（画面の 光と なぞの こたえが おなじ）', () => {
    const m = parseMap(DEEP);
    const sol = { [MIRROR[2]]: true, [MIRROR[3]]: true };
    const t = traceBeam(DEEP_BEAM, sol, wall);
    expect(t.hit).toBe(true);
    const mirrorAt = new Set(MIRRORS.map((p) => key(p.x, p.y)));
    for (const c of t.cells.slice(1, -1)) {
      if (mirrorAt.has(key(c.x, c.y))) continue;
      expect(staticBlocked(m, c.x, c.y, sol), `${c.x},${c.y}`).toBe(false);
    }
    expect(t.cells.at(-1)).toEqual({ x: DOOR.x, y: DOOR.y });
  });

  it('とびらが とけるまで ほりの 広間へは 行けない。とけると 行ける', () => {
    const m = parseMap(DEEP);
    const start = entry(DEEP, 'from_town');
    const hall: Pt = [38, 32];
    expect(reach(m, [start], {}).has(key(...hall))).toBe(false);
    const open = reach(m, [start], { [SO.doorOpen]: true });
    expect(open.has(key(...hall))).toBe(true);
    // ひかりの 間の いずみ・かがみ・もどしいしは 入口から とどく
    const r = reach(m, [start], {});
    for (const p of MIRRORS) expect(touches(r, p.x, p.y), `${p.x},${p.y}`).toBe(true);
    // くずれの おく（子）は 助けるまで ふさがって いる
    expect(open.has(key(41, 44))).toBe(false);
    expect(reach(m, [start], { [SO.doorOpen]: true, [SO.childSaved]: true }).has(key(41, 44))).toBe(true);
  });
});

describe('ほしよみの まど（試練）', () => {
  const all = (n: number) => Array.from({ length: n }, (_, i) => i);
  const solve = (order: number[]) => {
    let lit = order.map(() => false);
    let last = '';
    for (const i of order) ({ lit, result: last } = touchStar(order, lit, i));
    return { lit, last };
  };

  it('どの 間も 順に ふれれば とける（あさ・ひる・ゆうがた・よる）', () => {
    for (const room of STAR_ROOMS) {
      for (const t of TIMES_OF_DAY) {
        const order = starOrder(room, t);
        expect([...order].sort()).toEqual(all(room.stones.length));
        expect(solve(order)).toEqual({ lit: order.map(() => true), last: 'done' });
      }
    }
  });

  it('順を まちがえると ぜんぶ きえる（はじめから やりなおせる）', () => {
    for (const room of STAR_ROOMS) {
      const order = starOrder(room, 'day');
      let lit = room.stones.map(() => false);
      ({ lit } = touchStar(order, lit, order[0]));
      ({ lit } = touchStar(order, lit, order[1]));
      const wrong = touchStar(order, lit, order[3]);
      expect(wrong.result).toBe('wrong');
      expect(wrong.lit.every((v) => !v)).toBe(true);
      // また はじめから
      expect(solve(order).last).toBe('done');
      // ともった いしに もう いちど ふれても かわらない
      const one = touchStar(order, room.stones.map(() => false), order[0]).lit;
      expect(touchStar(order, one, order[0])).toEqual({ lit: one, result: 'already' });
    }
  });

  it('1 は みなみから きたへ、2 は ひがしから にしへ（まどは かがみ）、3 は ひると よるで 逆', () => {
    const [r1, r2, r3] = STAR_ROOMS;
    const ys = starOrder(r1, 'day').map((i) => r1.stones[i].y);
    expect(ys).toEqual([...ys].sort((a, b) => b - a));
    const xs = starOrder(r2, 'day').map((i) => r2.stones[i].x);
    expect(xs).toEqual([...xs].sort((a, b) => b - a));
    // 3: ほしの 数は みんな ちがう。ひるは おおい 順、よるは すくない 順
    expect(new Set(r3.stones.map((s) => s.size)).size).toBe(4);
    const day = starOrder(r3, 'day'), night = starOrder(r3, 'night');
    expect(night).toEqual([...day].reverse());
    expect(starOrder(r3, 'morning')).toEqual(day);
    expect(starOrder(r3, 'evening')).toEqual(night);
    for (const t of ['morning', 'day'] as TimeOfDay[]) expect(isDayTime(t)).toBe(true);
    for (const t of ['evening', 'night'] as TimeOfDay[]) expect(isDayTime(t)).toBe(false);
  });

  it('入口 → 3 つの 間 → ユメジ。とびらは 前の 間を とくまで とじている', () => {
    const m = parseMap(TRIAL_SOKOZORA);
    const start: Pt = [TRIAL_ENTRY.x, TRIAL_ENTRY.y];
    const yumeji: Pt = [TRIAL_YUMEJI.x, TRIAL_YUMEJI.y + 1];
    let flags: Record<string, boolean> = {};
    for (const [i, room] of STAR_ROOMS.entries()) {
      const r = reach(m, [start], flags);
      // この 間の 星の いしには とどき、とびらの むこうへは まだ 行けない
      for (const s of room.stones) expect(touches(r, s.x, s.y), `間${room.n} ${s.x},${s.y}`).toBe(true);
      expect(r.has(key(STAR_DOORS[i].x, STAR_DOORS[i].y - 1))).toBe(false);
      flags = { ...flags, [room.done]: true };
    }
    expect(reach(m, [start], flags).has(key(...yumeji))).toBe(true);
  });

  it('弟子 3 人と ユメジ: 証の 数で 段が かわる', () => {
    const lv = (id: string, tier: number) => Math.max(...TRAINERS[id].tiers![tier].map((mm) => mm.level));
    const n = (id: string, tier: number) => TRAINERS[id].tiers![tier].length;
    expect([lv('mh_leader_yumeji', 3), lv('mh_leader_yumeji', 4), lv('mh_leader_yumeji', 5)]).toEqual([46, 53, 60]);
    expect([n('mh_leader_yumeji', 3), n('mh_leader_yumeji', 4), n('mh_leader_yumeji', 5)]).toEqual([4, 5, 5]);
    for (const id of ['mh_tr_sokozora_1', 'mh_tr_sokozora_2', 'mh_tr_sokozora_3']) {
      expect(lv(id, 3)).toBeLessThan(lv(id, 4));
      expect(lv(id, 4)).toBeLessThan(lv(id, 5));
      expect(lv(id, 5)).toBeLessThan(lv('mh_leader_yumeji', 5));
    }
    // ボカシ（霧晶ほり）: 切り札は 43 / 50 / 57
    expect([3, 4, 5].map((t) => lv('mh_admin_bokashi_so', t))).toEqual([43, 50, 57]);
    expect(TRAINERS.mh_admin_bokashi_so.bgm).toBe('mh_admin_battle');
    expect(TRAINERS.mh_leader_yumeji.face).toBeTruthy();
  });
});

describe('ソコゾラの つながり・出る モンスター・登録', () => {
  it('ソクセン7の ほらあなは 中盤の あとに ひらき、いりぐちどうへ', () => {
    const open = (CHUUBAN_SOKUSEN7.objects ?? []).find((o) => o.kind === 'building' && o.to === 'sokozora_gate');
    expect(open?.showIf).toBe(SO.hub2Arrived);
    expect(CHUUBAN_SOKUSEN7.entries?.from_sokozora).toBeTruthy();
    const back = (SOKOZORA_GATE.warps ?? []).filter((w) => w.to === 'sokusen7');
    expect(back.length).toBeGreaterThan(0);
    for (const w of back) expect(w.entry).toBe('from_sokozora');
    // にしは すなぞこみち（sokusen9）へ
    expect(SOKOZORA_GATE.entries?.from_sokusen9).toBeTruthy();
    const west = (SOKOZORA_GATE.warps ?? []).filter((w) => w.to === 'sokusen9');
    expect(west.length).toBeGreaterThan(0);
    for (const w of west) expect(w.entry).toBe('from_sokozora');
  });

  it('町から ほら・ちていこ・試練・いりぐちどうへ 歩いて 行ける（ほらは ゆるしが 出てから）', () => {
    const m = parseMap(SOKOZORA);
    const start = entry(SOKOZORA, 'from_gate');
    const r = reach(m, [start], {});
    for (const n of ['from_lake', 'from_trial']) expect(r.has(key(...entry(SOKOZORA, n))), n).toBe(true);
    expect(r.has(key(...entry(SOKOZORA, 'from_deep')))).toBe(true);
    // ほらへの ほそみちは でしが まもる（1 マスの すきまに 立ち、ゆるしが 出ると きえる）
    const guard = (SOKOZORA.objects ?? []).find((o) => o.kind === 'npc' && o.hideIf === SO.deepOpen && o.y < 9);
    expect(guard).toBeTruthy();
    const noGuard = new Set([...r].filter((k) => k !== key(guard!.x, guard!.y)));
    const beyond = [...reach(m, [entry(SOKOZORA, 'from_deep')], {})].filter((k) => k !== key(guard!.x, guard!.y));
    expect(beyond.some((k) => noGuard.has(k) && Number(k.split(',')[1]) > guard!.y)).toBe(true);
    for (let x = guard!.x - 4; x <= guard!.x + 4; x++) if (x !== guard!.x) expect(staticBlocked(m, x, guard!.y, {}), `${x},${guard!.y}`).toBe(true);
  });

  it('出る モンスター: 時間で かわる（よるだけの モンスター が いる）', () => {
    const enc = encountersAt(SOKOZORA_GATE, 25, 19).encounters ?? SOKOZORA_GATE.encounters!;
    const cave = enc.cave!;
    expect(cave.some((e) => e.time?.includes('night') && !e.time.includes('day'))).toBe(true);
    expect(cave.some((e) => e.time?.includes('day') && !e.time.includes('night'))).toBe(true);
    for (const def of [DEEP, SOKOZORA_LAKE]) expect(def.encounters?.cave?.length ?? 0, def.id).toBeGreaterThan(0);
  });

  it('区域・証・道具・めじるし・依頼・目あて', () => {
    const ids = MIHATE_AREAS.map((a) => a.id);
    expect(ids).toContain('sokozora');
    expect(ids.indexOf('sokozora')).toBeGreaterThan(ids.indexOf('yotsutsuji'));
    expect(BADGE_HOSHIZOKO).toBe('mb_hoshizoko');
    for (const id of ['so_shirube', 'hoshidane', 'tm_psychic']) expect(ITEMS[id], id).toBeTruthy();
    expect(ITEMS.tm_psychic.tmMove).toBe('hirameki_zutsuki');
    expect(Object.values(LM)).toHaveLength(6);
    for (const q of Object.values(Q)) expect(MIHATE_QUESTS.some((x) => x.id === q), q).toBe(true);
    const goals = MIHATE_GOALS.filter((g) => SOKOZORA_AREA.goals?.includes(g));
    expect(goals.length).toBeGreaterThan(3);
    for (const g of goals) expect(g.group).toBe('mh_act2');
    for (const m of SOKOZORA_AREA.maps) expect(m.area ?? 'undercity', m.id).toBe('undercity');
  });
});
