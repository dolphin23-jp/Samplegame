/**
 * 第2幕の おわり と ハブ3 ノロシ（src/world/mihate/noroshi/・chuuban/act2end.ts）の 点検:
 * - きりの とうげ・ノロシで 入口から 出口・建物・道具へ とどく（まよい霧は 道の 上だけ。道具の いる 所は 道具で）
 * - 北の もん（ヨツツジ・きたのねみち）は 院長の ゆるし（mh_act2_report）で ひらく
 * - どこに 立っても 出口へ もどれる（とじこめ なし）
 * - みなとの 霧は 霧の 日だけ、みさきの 霧は トオミじまが あらわれる まで
 * - STORY.md §5.5 の フラグ（C1 は 立つ。C5・C6・C10 は ../climax/ が 立てる。くわしくは tests/climax.test.ts）
 */
import { describe, expect, it } from 'vitest';
import { fogActive, fogLost, fogRoute } from '../src/game/fog';
import type { WorldEnv } from '../src/game/weather';
import { parseMap, present, staticBlocked, tileAt } from '../src/overworld/map';
import { SOLID, SURF, T } from '../src/overworld/tiles';
import { BUILDINGS } from '../src/world/assets';
import { MIHATE_MAPS, MIHATE_QUESTS, MIHATE_TRAINERS } from '../src/world/mihate';
import { CL } from '../src/world/mihate/climax/flags';
import { LATER, NO } from '../src/world/mihate/noroshi/flags';
import { PASS_FOG, PASS_FOG_ROUTE, PASS_FOG_START, SOKUSEN12 } from '../src/world/mihate/noroshi/sokusen12';
import { CAPE_FOG, HARBOR_FOG, HARBOR_FOG_ROUTE, HARBOR_FOG_START, NOROSHI } from '../src/world/mihate/noroshi/town';
import { MH_FLAGS } from '../src/world/mihate/story';
import type { MapDef } from '../src/world/types';

const byId = new Map(MIHATE_MAPS.map((m) => [m.id, m]));
const map = (id: string): MapDef => byId.get(id)!;

const DAY: WorldEnv = { time: 'day', weather: 'clear' };
const FOG: WorldEnv = { time: 'day', weather: 'fog' };
const NIGHT: WorldEnv = { time: 'night', weather: 'clear' };

interface Opts {
  flags?: Record<string, boolean>;
  env?: WorldEnv;
  /** うきぐ（水の 上）・いわわりづち（ひびの いわ）・よじのぼりづな（つた）・かざうけの ほ（とびだし台） */
  surf?: boolean;
  iwawari?: boolean;
  vine?: boolean;
  glide?: boolean;
}
const ALL_TOOLS: Opts = { surf: true, iwawari: true, vine: true, glide: true };

const DIRS: [number, number][] = [[0, -1], [0, 1], [-1, 0], [1, 0]];

/** 1 歩で うつれる マス（段差は 下へ とびおりる・つたは 上へ のぼる・とびだし台から とぶ。まよい霧で まよう マスは 通れない） */
function stepper(def: MapDef, o: Opts = {}): { w: number; next: (x: number, y: number) => [number, number][] } {
  const m = parseMap(def);
  const flags = o.flags ?? {};
  const env = o.env ?? DAY;
  const people = new Set<number>();
  for (const ob of def.objects ?? []) {
    if ((ob.kind === 'npc' || ob.kind === 'trainer') && present(ob, flags, env)) people.add(ob.y * m.w + ob.x);
  }
  const fogs = (def.fogs ?? []).filter((f) => fogActive(f, flags, env));
  const open = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= m.w || y >= m.h) return false;
    const t = tileAt(m, x, y);
    if (staticBlocked(m, x, y, flags, true) || people.has(y * m.w + x)) return false;
    if (fogs.some((f) => fogLost(f, x, y))) return false;
    if (SURF.has(t)) return !!o.surf;
    if (t === T.CRACKED) return !!o.iwawari;
    return !SOLID.has(t);
  };
  const next = (x: number, y: number): [number, number][] => {
    const out: [number, number][] = [];
    for (const [dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      const t = nx >= 0 && ny >= 0 && nx < m.w && ny < m.h ? tileAt(m, nx, ny) : T.WALL;
      if (t === T.LEDGE) {
        if (dy === 1 && open(x, y + 2)) out.push([x, y + 2]);
        continue;
      }
      if (t === T.VINE) {
        if (dy !== -1 || !o.vine) continue;
        let vy = ny;
        while (tileAt(m, x, vy) === T.VINE) vy--;
        if (open(x, vy)) out.push([x, vy]);
        continue;
      }
      if (open(nx, ny)) out.push([nx, ny]);
    }
    if (o.glide) for (const g of def.glides ?? []) if (g.x === x && g.y === y && open(g.tx, g.ty)) out.push([g.tx, g.ty]);
    return out;
  };
  return { w: m.w, next };
}

/** 歩いて とどく マス */
function reach(def: MapDef, from: { x: number; y: number }, o: Opts = {}): Set<number> {
  const { w, next } = stepper(def, o);
  const seen = new Set([from.y * w + from.x]);
  const q: [number, number][] = [[from.x, from.y]];
  for (let i = 0; i < q.length; i++) {
    for (const [x, y] of next(q[i][0], q[i][1])) {
      if (seen.has(y * w + x)) continue;
      seen.add(y * w + x);
      q.push([x, y]);
    }
  }
  return seen;
}

/** from から とどく マスの うち、exits の どれにも もどれない マス（とじこめ） */
function trapped(def: MapDef, from: { x: number; y: number }, exits: { x: number; y: number }[], o: Opts = {}): string[] {
  const { w, next } = stepper(def, o);
  const all = reach(def, from, o);
  const back = new Map<number, number[]>();
  for (const k of all) for (const [x, y] of next(k % w, Math.floor(k / w))) {
    const to = y * w + x;
    if (!back.has(to)) back.set(to, []);
    back.get(to)!.push(k);
  }
  const ok = new Set(exits.map((e) => e.y * w + e.x).filter((k) => all.has(k)));
  const q = [...ok];
  for (let i = 0; i < q.length; i++) for (const p of back.get(q[i]) ?? []) if (!ok.has(p)) { ok.add(p); q.push(p); }
  return [...all].filter((k) => !ok.has(k)).map((k) => `(${k % w},${Math.floor(k / w)})`);
}

const key = (def: MapDef, x: number, y: number) => y * parseMap(def).w + x;
const has = (def: MapDef, set: Set<number>, x: number, y: number) => set.has(key(def, x, y));
/** そのマスか となりの どれかに とどく（話しかける・しらべる） */
const nextTo = (def: MapDef, set: Set<number>, x: number, y: number) =>
  has(def, set, x, y) || DIRS.some(([dx, dy]) => has(def, set, x + dx, y + dy));

describe('第2幕の おわり（ケイ 3・院長の 北の ゆるし）', () => {
  it('ケイ 3 は 最初の 1 匹ごとに 3 とおり、証 5 で 50〜52・証 6 で 53〜55', () => {
    for (const s of ['a', 'b', 'c']) {
      const t = MIHATE_TRAINERS.find((x) => x.id === `mh_kei3_${s}`);
      expect(t, s).toBeTruthy();
      const lv = (n: number) => t!.tiers![n].map((p) => p.level);
      expect(Math.min(...lv(5))).toBe(50);
      expect(Math.max(...lv(5))).toBe(52);
      expect(Math.max(...lv(6))).toBe(55);
    }
  });

  it('ヨツツジの きたの もん: ゆるしの まえは とめる、あとは きりの とうげへ', () => {
    const yo = map('yotsutsuji');
    const stop = yo.objects!.find((o) => o.kind === 'trigger' && o.x === 29 && o.y === 1)!;
    expect(stop.hideIf).toBe(MH_FLAGS.act2Report);
    const north = yo.warps!.filter((w) => w.y === 0);
    expect(north.map((w) => [w.x, w.to, w.entry])).toEqual([[29, 'sokusen12', 'from_yotsutsuji'], [30, 'sokusen12', 'from_yotsutsuji']]);
    expect(yo.entries!.from_sokusen12).toBeTruthy();
    // いまの 版の おわりの ことばは もう ない
    expect(yo.objects!.some((o) => 'script' in o && String(o.script).includes('いまは ヨツツジまで'))).toBe(false);
  });

  it('きたのねみちの みはり: ゆるしの あとは もんが ひらいて ノロシへ', () => {
    const s11 = map('sokusen11');
    const from = s11.entries!.from_neyuki;
    const before = reach(s11, from, { ...ALL_TOOLS, flags: {} });
    expect(has(s11, before, 19, 0)).toBe(false);
    const after = reach(s11, from, { ...ALL_TOOLS, flags: { [MH_FLAGS.act2Report]: true } });
    expect(has(s11, after, 19, 0)).toBe(true);
    expect(s11.warps!.filter((w) => w.y === 0).every((w) => w.to === 'noroshi' && w.entry === 'from_sokusen11')).toBe(true);
    expect(s11.entries!.from_noroshi).toBeTruthy();
  });

  it('院長の ゆるしの できごとは ぶんしょに 入ると はじまる', () => {
    expect(map('yotsutsuji_branch').onEnter).toBeTruthy();
  });
});

describe('きりの とうげ（sokusen12）', () => {
  const def = SOKUSEN12;
  const south = def.entries!.from_yotsutsuji;
  const north = def.entries!.from_noroshi;

  it('まよい霧の 道は ぜんぶ 歩けて、霧の 上と 下を つなぐ', () => {
    const m = parseMap(def);
    const route = fogRoute({ ...PASS_FOG, start: PASS_FOG_START, route: PASS_FOG_ROUTE, back: south, lost: [] });
    for (const [x, y] of route) expect(staticBlocked(m, x, y, {}), `(${x},${y})`).toBe(false);
    const [ex, ey] = route[route.length - 1];
    expect(ey).toBe(PASS_FOG.y);
    expect(staticBlocked(m, ex, ey - 1, {})).toBe(false);
    expect(PASS_FOG_START.y).toBe(PASS_FOG.y + PASS_FOG.h - 1);
  });

  it('道具なしでも ヨツツジ → ノロシ へ ぬけられる（霧は 道の 上だけ）', () => {
    const r = reach(def, south);
    expect(has(def, r, 19, 0)).toBe(true);
    const back = reach(def, north);
    expect(has(def, back, 19, def.rows.length - 1)).toBe(true);
  });

  it('道具・トレーナー・めじるしへ とどく（ひびの いわ・つたの おくは 道具で）', () => {
    const r = reach(def, south, ALL_TOOLS);
    for (const o of def.objects ?? []) {
      if (o.kind === 'trigger') continue;
      expect(nextTo(def, r, o.x, o.y), `${o.kind} (${o.x},${o.y})`).toBe(true);
    }
    const walk = reach(def, south);
    const nook = def.objects!.flatMap((o) => (o.kind === 'item' && ['item_sokusen12_1', 'item_sokusen12_2'].includes(o.flag) ? [o] : []));
    expect(nook).toHaveLength(2);
    for (const o of nook) expect(nextTo(def, walk, o.x, o.y), `${o.flag} は 道具が いる`).toBe(false);
  });

  it('どこに 立っても 出口へ もどれる', () => {
    expect(trapped(def, south, [south, north], ALL_TOOLS)).toEqual([]);
  });
});

describe('ノロシ（noroshi）', () => {
  const def = NOROSHI;
  const from = def.entries!.from_sokusen12;
  const arrived = { [MH_FLAGS.hub3Arrived]: true };

  it('入口・建物・さんばし・ひがしの みち・とびだし台へ とどく', () => {
    const r = reach(def, from, { flags: arrived });
    for (const [name, e] of Object.entries(def.entries!)) {
      if (name === 'from_toomi') continue;
      expect(has(def, r, e.x, e.y), name).toBe(true);
    }
    for (const o of def.objects ?? []) {
      if (o.kind !== 'building') continue;
      const [dx, dy] = BUILDINGS[o.sprite].door;
      expect(has(def, r, o.x + dx, o.y + dy + 1), `${o.sprite} の まえ`).toBe(true);
    }
    expect(has(def, r, def.fly!.x, def.fly!.y)).toBe(true);
    expect(has(def, r, 1, 30)).toBe(true);
    expect(has(def, r, 46, 24)).toBe(true);
    expect(has(def, r, 19, 40)).toBe(true);
  });

  it('となりの 区域への 出口（ミシラズの うみ・あまのふち・トオミじま）', () => {
    const to = (id: string) => def.warps!.filter((w) => w.to === id).map((w) => [w.x, w.y, w.entry]);
    expect(to('mishirazu')).toEqual([[0, 30, 'from_noroshi'], [0, 31, 'from_noroshi']]);
    expect(to('amanofuchi')).toEqual([[47, 24, 'from_noroshi'], [47, 25, 'from_noroshi']]);
    expect(to('toomi')).toEqual([[29, 0, 'from_noroshi'], [30, 0, 'from_noroshi']]);
    expect(to('sokusen12').length).toBe(2);
    expect(to('sokusen11').length).toBe(2);
    // さんばしの はしは さんばしからだけ（まわりは いわ）
    const r = reach(def, from, { ...ALL_TOOLS, flags: arrived });
    expect(has(def, r, 0, 30)).toBe(true);
    expect(has(def, r, 0, 29)).toBe(false);
    expect(has(def, r, 0, 32)).toBe(false);
  });

  it('みなとの 霧は 霧の 日だけ。霧の 日も はりの 道で さんばしへ ぬけられる', () => {
    const harbor = def.fogs!.find((f) => f.x === HARBOR_FOG.x && f.y === HARBOR_FOG.y)!;
    expect(fogActive(harbor, arrived, DAY)).toBe(false);
    expect(fogActive(harbor, arrived, NIGHT)).toBe(false);
    expect(fogActive(harbor, arrived, FOG)).toBe(true);
    expect(harbor.needle).toBe('harikobako');
    const m = parseMap(def);
    const route = fogRoute(harbor);
    expect(route[0]).toEqual([HARBOR_FOG_START.x, HARBOR_FOG_START.y]);
    expect(HARBOR_FOG_ROUTE.length + 1).toBe(route.length);
    for (const [x, y] of route) expect(staticBlocked(m, x, y, {}), `(${x},${y})`).toBe(false);
    const fog = reach(def, from, { flags: arrived, env: FOG });
    expect(has(def, fog, 2, 30)).toBe(true);
    // 霧の 日は みなとの はずれ（あみの ほしだな の あたり）へは とどかない
    expect(has(def, fog, 10, 21)).toBe(false);
    expect(has(def, reach(def, from, { flags: arrived }), 10, 21)).toBe(true);
  });

  it('みさきの 霧: トオミじまが あらわれる まで 北の はしへ とどかない', () => {
    const cape = def.fogs!.find((f) => f.x === CAPE_FOG.x && f.y === CAPE_FOG.y)!;
    expect(cape.hideIf).toBe(LATER.toomiRevealed);
    const before = reach(def, from, { flags: arrived, env: DAY });
    expect(has(def, before, 29, 0)).toBe(false);
    const after = reach(def, from, { flags: { ...arrived, [LATER.toomiRevealed]: true } });
    expect(has(def, after, 29, 0)).toBe(true);
  });

  it('ひかりの みちは ゆうがた〜よる だけ', () => {
    // 霧の あと（mh_kiri_calmed）に もどる ぶんは べつ（tests/climax.test.ts）
    const road = def.objects!.filter((o) => o.kind === 'decor' && o.sprite === 'light_road' && !o.showIf);
    expect(road.length).toBeGreaterThan(8);
    for (const o of road) {
      expect(present(o, {}, DAY)).toBe(false);
      expect(present(o, {}, NIGHT)).toBe(true);
      expect(present(o, {}, { time: 'evening', weather: 'fog' })).toBe(true);
    }
  });

  it('どこに 立っても 出口へ もどれる（晴れ・霧）', () => {
    const exits = [def.entries!.from_sokusen12, def.entries!.from_sokusen11];
    for (const env of [DAY, FOG]) expect(trapped(def, from, exits, { ...ALL_TOOLS, flags: arrived, env }), env.weather).toEqual([]);
  });

  it('のろし台は 3 かい。ぬりては ゆうがた〜よる だけ', () => {
    for (const id of ['noroshi_beacon', 'noroshi_beacon_2f', 'noroshi_beacon_3f']) expect(byId.has(id), id).toBe(true);
    const grunts = ['noroshi_beacon_2f', 'noroshi_beacon_3f'].flatMap((id) => map(id).objects!.filter((o) => o.kind === 'trainer'));
    expect(grunts).toHaveLength(2);
    for (const g of grunts) {
      expect(present(g, {}, DAY)).toBe(false);
      expect(present(g, {}, NIGHT)).toBe(true);
    }
  });
});

describe('STORY.md §5.5 の フラグ', () => {
  const files = import.meta.glob('../src/world/mihate/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
  const source = Object.values(files).join('\n');

  it('C1 ノロシに 着く（mh_hub3_arrived）・B7 院長の ゆるし（mh_act2_report）・ケイ 3（mh_kei3_done）は 立つ', () => {
    for (const k of ['hub3Arrived', 'act2Report', 'kei3Done', 'toolDiveGlide'] as const) {
      expect(source.includes(`s.set(F.${k})`), k).toBe(true);
    }
  });

  it('ノロシの フラグ表（mh_no_）は みな 立つ', () => {
    for (const [k, f] of Object.entries(NO)) {
      expect(f.startsWith('mh_no_')).toBe(true);
      // スクリプトで 立てる か、まよい霧の はじめての ことば（FogDef.first.flag）で 立つ
      expect(source.includes(`s.set(NO.${k})`) || source.includes(`first: { flag: NO.${k}`), k).toBe(true);
    }
  });

  it('C5・C6・C10 は 第3幕の おわり（climax/）が 立てる（ノロシの LATER は おなじ フラグ）', () => {
    for (const f of Object.values(LATER)) {
      expect(Object.values(MH_FLAGS)).not.toContain(f);
      expect(Object.values(CL)).toContain(f);
    }
    expect(source.includes('TODO(C5)')).toBe(false);
    expect(source.includes('TODO(C6)')).toBe(false);
    expect(source.includes('TODO(C10)')).toBe(false);
  });

  it('依頼 Q50・Q53 は ノロシに 着いて から', () => {
    for (const id of ['mh_q50', 'mh_q53']) {
      const q = MIHATE_QUESTS.find((x) => x.id === id);
      expect(q, id).toBeTruthy();
      expect(byId.has(q!.giver.map)).toBe(true);
    }
    expect(MIHATE_QUESTS.find((x) => x.id === 'mh_q50')!.unlock).toEqual({ flag: MH_FLAGS.hub3Arrived });
    expect(MIHATE_QUESTS.find((x) => x.id === 'mh_q53')!.unlock).toEqual({ flag: NO.outpostTalk });
  });
});
