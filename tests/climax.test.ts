/**
 * 第3幕の おわり（C5〜C10。src/world/mihate/climax/）の 点検:
 * - フラグの つながり（C5 → C6 → C7 の よびだし → ふうじ しょこ → C8 霧の ノロシ → C9 きりの ね → 霧が はれる → C10）と 条件
 *   （台本を にせの ScriptCtx で うごかす。まけた・にげた ときは すすまない）
 * - 霧の ノロシで とじこめ なし（すべての 時間帯 × 天気。やど・いこいのいえ・さんばし・とびだし台・ワープ）
 * - きりの ね: ミシラズの きたの はてから 入って、霧の主まで とどき、どこからでも もどれる（うきぐでも まよい霧は ぬけられない）
 * - 霧の主は しずまる まで（にげても まけても）また いどめる。しずまった あとも つかまえる まで いどめる
 * - タッグの 味方（hakobe_tag4）と 相手（カスレと ニジミ）
 */
import { describe, expect, it } from 'vitest';
import { fogActive, fogLost, fogRoute } from '../src/game/fog';
import { WEATHER_KINDS, type WorldEnv } from '../src/game/weather';
import { parseMap, present, staticBlocked, tileAt } from '../src/overworld/map';
import { SOLID, SURF, T } from '../src/overworld/tiles';
import { BUILDINGS } from '../src/world/assets';
import { MIHATE_GOALS, MIHATE_MAPS, MIHATE_QUESTS, MIHATE_TRAINERS } from '../src/world/mihate';
import { CL, KIRI_LORD } from '../src/world/mihate/climax/flags';
import { KIRI_FOG, KIRI_FOG_ROUTE, KIRI_FOG_START, NUSHI, TAG_ROW } from '../src/world/mihate/climax/kirinone';
import { KIRI } from '../src/world/mihate/mishirazu/sea';
import { MH_FLAGS, MH_VARS } from '../src/world/mihate/story';
import { PARTNERS } from '../src/world/trainers/partners';
import { SPECIES } from '../src/data/species';
import { ITEMS } from '../src/data/items';
import type { TimeOfDay } from '../src/game/clock';
import type { MapDef, Script, ScriptCtx } from '../src/world/types';

const byId = new Map(MIHATE_MAPS.map((m) => [m.id, m]));
const map = (id: string): MapDef => byId.get(id)!;
const DAY: WorldEnv = { time: 'day', weather: 'clear' };
const FOG: WorldEnv = { time: 'day', weather: 'fog' };
const TIMES: TimeOfDay[] = ['morning', 'day', 'evening', 'night'];

interface Opts { flags?: Record<string, boolean>; env?: WorldEnv; surf?: boolean; glide?: boolean; iwawari?: boolean }
const DIRS: [number, number][] = [[0, -1], [0, 1], [-1, 0], [1, 0]];

/** 1 歩で うつれる マス（段差は 下へ・とびだし台から とぶ。まよい霧で まよう マス・人の いる マスは 通れない） */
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
      if (open(nx, ny)) out.push([nx, ny]);
    }
    if (o.glide) for (const g of def.glides ?? []) if (g.x === x && g.y === y && open(g.tx, g.ty)) out.push([g.tx, g.ty]);
    return out;
  };
  return { w: m.w, next };
}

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
const nextTo = (def: MapDef, set: Set<number>, x: number, y: number) =>
  has(def, set, x, y) || DIRS.some(([dx, dy]) => has(def, set, x + dx, y + dy));
const on = (...fs: string[]) => Object.fromEntries(fs.map((f) => [f, true]));

// ------------------------------------------------------------ にせの ScriptCtx（台本を 画面なしで うごかす）
type WildResult = 'win' | 'caught' | 'run' | 'lose';
interface Fake {
  s: ScriptCtx;
  flags: Record<string, boolean>;
  vars: Record<string, number>;
  log: string[];
  bag: Record<string, number>;
  st: { badges: number; time: TimeOfDay; weather: string | null | undefined; battles: boolean[]; wilds: WildResult[] };
}
function fake(init: Record<string, boolean> = {}): Fake {
  const flags: Record<string, boolean> = { ...init };
  const vars: Record<string, number> = { [MH_VARS.starter]: 1 };
  const log: string[] = [];
  const bag: Record<string, number> = {};
  const st: Fake['st'] = { badges: 7, time: 'night', weather: undefined, battles: [], wilds: [] };
  const impl: Partial<Record<keyof ScriptCtx, unknown>> = {
    flag: (f: string) => !!flags[f],
    set: (f: string, v = true) => { flags[f] = v; },
    getVar: (k: string) => vars[k] ?? 0,
    setVar: (k: string, v: number) => { vars[k] = v; },
    yesno: async () => true,
    battle: async (id: string, o?: { partner?: string }) => {
      log.push(`battle:${id}${o?.partner ? `+${o.partner}` : ''}`);
      return st.battles.length ? st.battles.shift()! : true;
    },
    wild: async (sp: string, lv: number, o?: { bgm?: string }) => {
      log.push(`wild:${sp}:${lv}:${o?.bgm ?? ''}`);
      return st.wilds.length ? st.wilds.shift()! : 'win';
    },
    give: async (it: string, n = 1) => { bag[it] = (bag[it] ?? 0) + n; },
    has: (it: string) => (bag[it] ?? 0) > 0,
    weather: (w: string | null) => { st.weather = w; log.push(`weather:${w}`); },
    badges: () => st.badges,
    time: () => st.time,
    quest: () => 'available',
    landmark: async () => false,
    pos: () => ({ x: 20, y: 13, facing: 'up', map: 'x' }),
    ext: async () => null,
  };
  const s = new Proxy(impl, {
    get: (t, k: string) => (k in t ? t[k as keyof ScriptCtx] : (..._a: unknown[]) => Promise.resolve(undefined)),
  }) as unknown as ScriptCtx;
  return { s, flags, vars, log, bag, st };
}

const scriptOf = (def: MapDef, pred: (o: NonNullable<MapDef['objects']>[number]) => boolean): Script => {
  const o = def.objects!.find(pred) as { script?: Script } | undefined;
  expect(o?.script).toBeTruthy();
  return o!.script!;
};
const beacon3 = map('noroshi_beacon_3f');
const noroshi = map('noroshi');
const archive = map('motoi_archive');
const kiri = map('kiri_no_ne');
const tagScript = () => scriptOf(kiri, (o) => o.kind === 'trigger' && o.x === TAG_ROW.x && o.y === TAG_ROW.y);
const nushiScript = () => scriptOf(kiri, (o) => o.kind === 'npc' && o.id === 'kiri_nushi');
const capeScript = () => scriptOf(noroshi, (o) => o.kind === 'trigger' && o.showIf === CL.kiriCalmed);
const ARRIVED = on(MH_FLAGS.hub3Arrived, MH_FLAGS.act2Report);

// ------------------------------------------------------------ フラグの つながり
describe('第3幕の おわり: フラグの つながり', () => {
  it('C5 は よる・証 7 の のろし台 3 かい だけ。まけたら たたない', async () => {
    for (const [badges, time] of [[6, 'night'], [7, 'day'], [7, 'evening']] as const) {
      const f = fake(ARRIVED);
      f.st.badges = badges;
      f.st.time = time;
      await beacon3.onEnter!(f.s);
      expect(f.log.filter((l) => l.startsWith('battle:')), `${badges} ${time}`).toEqual([]);
    }
    const lost = fake(ARRIVED);
    lost.st.battles.push(false);
    await beacon3.onEnter!(lost.s);
    expect(lost.log).toContain('battle:mh_admin_bokashi_no');
    expect(lost.flags[CL.tsuzuriDefect]).toBeFalsy();
    expect(lost.bag.ura_nisshi).toBeUndefined();
  });

  it('C5 → C6 → C7 → C8 → C9 → C10 を とおしで（ケイ 4 は 最初の 1 匹の 3 とおり）', async () => {
    const f = fake(ARRIVED);
    // C5 ツヅリの 寝返り
    await beacon3.onEnter!(f.s);
    expect(f.flags[CL.tsuzuriDefect]).toBe(true);
    expect(f.bag.ura_nisshi).toBe(1);
    // C6 ケイ 4（証 7 では まだ よびだし なし）
    await noroshi.onEnter!(f.s);
    expect(f.log).toContain('battle:mh_kei4_b');
    expect(f.flags[CL.kei4Done]).toBe(true);
    expect(f.vars[MH_VARS.keiWins]).toBe(1);
    expect(f.flags[CL.archiveCalled]).toBeFalsy();
    // 2 ど めは なにも おきない
    const n = f.log.length;
    await noroshi.onEnter!(f.s);
    expect(f.log.length).toBe(n);
    // 証 8: ハコベの よびだし
    f.st.badges = 8;
    await noroshi.onEnter!(f.s);
    expect(f.flags[CL.archiveCalled]).toBe(true);
    // C7 ふうじ しょこ → C8 の しらせ
    await archive.onEnter!(f.s);
    expect(f.flags[CL.archiveOpen]).toBe(true);
    expect(f.flags[CL.noroshiFog]).toBe(true);
    // C8 霧の ノロシ（入る たびに 霧）
    await noroshi.onEnter!(f.s);
    expect(f.st.weather).toBe('fog');
    expect(f.flags[CL.fogArrive]).toBe(true);
    f.st.weather = undefined;
    await noroshi.onEnter!(f.s);
    expect(f.st.weather).toBe('fog');
    // C9 きりの ね
    await kiri.onEnter!(f.s);
    expect(f.st.weather).toBe('fog');
    expect(f.flags[CL.kiriEnter]).toBe(true);
    f.st.wilds.push('run');
    await tagScript()(f.s);
    expect(f.log).toContain('battle:mh_admin_kasure_nijimi_kn+hakobe_tag4');
    expect(f.flags[CL.tag3Done]).toBe(true);
    expect(f.flags[CL.fluteBroken]).toBe(true);
    expect(f.flags[CL.kiriCalmed]).toBeFalsy();
    // にげても まけても また いどめる
    f.st.wilds.push('lose');
    await nushiScript()(f.s);
    expect(f.flags[CL.kiriCalmed]).toBeFalsy();
    f.st.wilds.push('win');
    await nushiScript()(f.s);
    expect(f.flags[CL.kiriCalmed]).toBe(true);
    expect(f.flags[CL.kiriCaught]).toBeFalsy();
    expect(f.st.weather).toBeNull();
    expect(f.bag.kiribue_kakera).toBe(1);
    expect(f.log.filter((l) => l === `wild:${KIRI_LORD}:65:mh_legend_battle`).length).toBe(3);
    // しずまった あとも つかまえる まで
    f.st.wilds.push('caught');
    await nushiScript()(f.s);
    expect(f.flags[CL.kiriCaught]).toBe(true);
    // 霧が はれた ノロシ（のろしに 火が もどる。もう 霧に しない）
    f.st.weather = undefined;
    await noroshi.onEnter!(f.s);
    expect(f.flags[CL.fogLifted]).toBe(true);
    expect(f.st.weather).toBeUndefined();
    // C10 北の 岬
    await capeScript()(f.s);
    expect(f.flags[CL.toomiRevealed]).toBe(true);
  });

  it('タッグに まけたら きりぶえは のこる（もう 1 ど 列を ふむと また はじまる）', async () => {
    const f = fake(on(CL.noroshiFog, CL.kiriEnter));
    f.st.battles.push(false);
    await tagScript()(f.s);
    expect(f.flags[CL.tag3Done]).toBeFalsy();
    expect(f.flags[CL.fluteBroken]).toBeFalsy();
    const t = kiri.objects!.find((o) => o.kind === 'trigger' && o.x === TAG_ROW.x)!;
    expect(t.hideIf).toBe(CL.tag3Done);
  });

  it('霧の主は つかまえても しずまる', async () => {
    const f = fake(on(CL.noroshiFog, CL.kiriEnter));
    f.st.wilds.push('caught');
    await tagScript()(f.s);
    expect(f.flags[CL.kiriCalmed]).toBe(true);
    expect(f.flags[CL.kiriCaught]).toBe(true);
  });

  it('終章の 開発用 はじめ（C10 まで 立てて ノロシの みさきから）では ノロシの できごとが うごかない', async () => {
    const f = fake({ ...ARRIVED, ...on(CL.tsuzuriDefect, CL.kei4Done, CL.archiveOpen, CL.noroshiFog, CL.tag3Done, CL.kiriCalmed, CL.toomiRevealed) });
    f.st.badges = 8;
    await noroshi.onEnter!(f.s);
    expect(f.log).toEqual([]);
    expect(f.flags[CL.fogLifted]).toBeFalsy();
  });

  it('霧の主は きりぶえが こわれて から つかまえる まで いる', () => {
    const o = kiri.objects!.find((x) => x.kind === 'npc' && x.id === 'kiri_nushi')!;
    expect(o.x).toBe(NUSHI.x);
    expect(present(o, {}, FOG)).toBe(false);
    expect(present(o, on(CL.fluteBroken), FOG)).toBe(true);
    expect(present(o, on(CL.fluteBroken, CL.kiriCalmed), DAY)).toBe(true);
    expect(present(o, on(CL.fluteBroken, CL.kiriCalmed, CL.kiriCaught), DAY)).toBe(false);
  });

  it('めあて: C5 〜 C10 の 行き先が ある', () => {
    const mine = MIHATE_GOALS.filter((g) => JSON.stringify([g.when, g.until]).match(/mh_(tsuzuri|kei4|archive|noroshi_fog|kiri|toomi)/));
    expect(mine.length).toBeGreaterThanOrEqual(6);
    for (const g of mine) if (g.target) expect(byId.has(g.target), g.target).toBe(true);
  });

  it('依頼 Q52 ツヅリの てがみ（C5 の あと。モトイの スミナワ ちずてん へ）', () => {
    const q = MIHATE_QUESTS.find((x) => x.id === 'mh_q52')!;
    expect(q.unlock).toEqual({ flag: CL.tsuzuriDefect });
    const inn = map(q.giver.map).objects!.find((o) => o.kind === 'npc' && o.id === q.giver.npc)!;
    expect(inn.showIf).toBe(CL.tsuzuriDefect);
    const t = q.steps[0].talk!;
    expect(map(t.map).objects!.some((o) => o.kind === 'npc' && o.id === t.npc)).toBe(true);
    for (const [it] of [...(q.gives ?? []), ...(q.reward.items ?? [])]) expect(ITEMS[it], it).toBeTruthy();
    for (const it of ['ura_nisshi', 'kiribue_kakera']) expect(ITEMS[it]?.pocket, it).toBe('key');
  });
});

// ------------------------------------------------------------ 霧の ノロシ（とじこめ なし）
describe('C8 霧の ノロシ', () => {
  const def = noroshi;
  const from = def.entries!.from_sokusen12;
  const fogged = { ...ARRIVED, ...on(CL.tsuzuriDefect, CL.kei4Done, CL.archiveCalled, CL.archiveOpen, CL.noroshiFog, CL.fogArrive) };
  const exits = [def.entries!.from_sokusen12, def.entries!.from_sokusen11];
  const tools: Opts = { surf: true, glide: true, iwawari: true };

  it('すべての 時間帯 × 天気で とじこめ なし。やど・いこいのいえ・さんばし・あまのふちへ とどく', () => {
    for (const time of TIMES) for (const weather of WEATHER_KINDS) {
      const env: WorldEnv = { time, weather };
      const o = { ...tools, flags: fogged, env };
      expect(trapped(def, from, exits, o), `${time} ${weather}`).toEqual([]);
      const r = reach(def, from, o);
      for (const b of def.objects!.filter((x) => x.kind === 'building')) {
        const [dx, dy] = BUILDINGS[b.sprite].door;
        expect(has(def, r, b.x + dx, b.y + dy + 1), `${time} ${weather} ${b.kind === 'building' ? b.to : ''}`).toBe(true);
      }
      expect(has(def, r, 0, 30), `${time} ${weather} さんばし`).toBe(true);
      expect(has(def, r, 47, 24), `${time} ${weather} あまのふち`).toBe(true);
      expect(has(def, r, def.fly!.x, def.fly!.y)).toBe(true);
      // 霧の 天気でも 霧なしでも、さんばしへは はりの 道で ぬけられる（うきぐ なしでも）
      expect(has(def, reach(def, from, { flags: fogged, env }), 1, 30), `${time} ${weather} はりの 道`).toBe(true);
    }
  });

  it('霧の あいだは のろしの 火と ひかりの みちが きえ、霧の主が しずまると もどる', () => {
    const night: WorldEnv = { time: 'night', weather: 'fog' };
    const road = def.objects!.filter((o) => o.kind === 'decor' && o.sprite === 'light_road');
    const lit = (flags: Record<string, boolean>) => road.filter((o) => present(o, flags, night)).length;
    expect(lit(ARRIVED)).toBe(17);
    expect(lit(fogged)).toBe(0);
    expect(lit({ ...fogged, [CL.kiriCalmed]: true })).toBe(17);
    const fire = beacon3.objects!.filter((o) => o.kind === 'decor' && o.x === 5 && o.y === 4);
    const burning = (flags: Record<string, boolean>) => fire.filter((o) => o.kind === 'decor' && o.sprite === 'campfire' && present(o, flags, night)).length;
    expect(burning(ARRIVED)).toBe(1);
    expect(burning(fogged)).toBe(0);
    expect(fire.filter((o) => present(o, fogged, night))).toHaveLength(1);
    expect(burning({ ...fogged, [CL.kiriCalmed]: true })).toBe(1);
  });

  it('C10: 霧の主が しずまる まで 岬の 霧は はれない。はれると トオミじまへ', () => {
    const cape = def.objects!.find((o) => o.kind === 'trigger' && o.showIf === CL.kiriCalmed)!;
    expect(cape.hideIf).toBe(CL.toomiRevealed);
    expect(has(def, reach(def, from, { flags: { ...fogged, [CL.kiriCalmed]: true } }), 29, 0)).toBe(false);
    expect(has(def, reach(def, from, { flags: { ...fogged, [CL.kiriCalmed]: true, [CL.toomiRevealed]: true } }), 29, 0)).toBe(true);
    expect(def.warps!.filter((w) => w.to === 'toomi').map((w) => w.entry)).toEqual(['from_noroshi', 'from_noroshi']);
    expect(map('toomi').entries?.from_noroshi).toBeTruthy();
  });
});

// ------------------------------------------------------------ ふうじ しょこ
describe('C7 ふうじ しょこ（motoi_archive）', () => {
  it('モトイの 院の 1 かい ⇄ しょこ。ばんにんは よびだしで どく', () => {
    expect(archive.bgm).toBe('mh_mystery');
    expect(archive.rows[0].length).toBe(18);
    expect(archive.rows.length).toBe(14);
    const inst = map('motoi_institute_1f');
    const w = inst.warps!.find((x) => x.to === 'motoi_archive')!;
    expect(w).toBeTruthy();
    const guard = inst.objects!.find((o) => o.kind === 'npc' && o.id === 'archive_guard')!;
    expect(guard.hideIf).toBe(CL.archiveCalled);
    const r = reach(archive, archive.entries!.from_institute);
    expect(trapped(archive, archive.entries!.from_institute, [{ x: 16, y: 2 }])).toEqual([]);
    expect(nextTo(archive, r, 8, 2)).toBe(true);
    const back = archive.warps![0];
    expect(back.to).toBe('motoi_institute_1f');
    expect(has(inst, reach(inst, { x: back.tx, y: back.ty }), 10, 11)).toBe(true);
    // ばんにんが いると かいだんへ とどかない
    expect(has(inst, reach(inst, { x: 10, y: 11 }), w.x, w.y)).toBe(false);
    expect(has(inst, reach(inst, { x: 10, y: 11 }, { flags: on(CL.archiveCalled) }), w.x, w.y)).toBe(true);
  });
});

// ------------------------------------------------------------ きりの ね
describe('C9 きりの ね（kiri_no_ne）', () => {
  const def = kiri;
  const from = def.entries!.from_mishirazu;
  const exits = def.warps!.map((w) => ({ x: w.x, y: w.y }));
  const opened = on(CL.noroshiFog, CL.kiriEnter);

  it('40×48・fog_sea・曲は ある もの', () => {
    expect(def.rows.length).toBe(48);
    expect(def.rows[0].length).toBe(40);
    expect(def.theme).toBe('fog_sea');
    expect(def.bgm).toBe('mh_kayoiji');
    expect(def.weather).toBeUndefined();
  });

  it('ミシラズの きたの はて ⇄ きりの ね（霧の かべは C8 まで おしもどす）', () => {
    const sea = map('mishirazu');
    const w = sea.warps!.find((x) => x.to === 'kiri_no_ne')!;
    expect(w.x).toBe(KIRI.x);
    expect(def.entries?.[w.entry!]).toBeTruthy();
    for (const b of def.warps!) {
      expect(b.to).toBe('mishirazu');
      expect(sea.entries?.[b.entry!]).toBeTruthy();
    }
    const gate = sea.objects!.find((o) => o.kind === 'trigger' && o.x === KIRI.x && o.y === KIRI.y + 1)!;
    expect(gate).toBeTruthy();
  });

  it('まよい霧の 道は あさせの 上。はりの 道で きたの しまの 霧の主まで とどく', () => {
    const fog = def.fogs![0];
    expect(fog).toMatchObject({ ...KIRI_FOG, needle: 'harikobako', hideIf: CL.kiriCalmed });
    const route = fogRoute(fog);
    expect(route[0]).toEqual([KIRI_FOG_START.x, KIRI_FOG_START.y]);
    expect(route.length).toBe(KIRI_FOG_ROUTE.length + 1);
    const m = parseMap(def);
    for (const [x, y] of route) expect(staticBlocked(m, x, y, {}), `(${x},${y})`).toBe(false);
    for (const env of [FOG, DAY]) {
      const r = reach(def, from, { flags: opened, env });
      expect(has(def, r, TAG_ROW.x + 4, TAG_ROW.y), env.weather).toBe(true);
      // 霧の主は きりぶえが こわれて から（カスレ・ニジミが いなく なる）
      const after = reach(def, from, { flags: { ...opened, [CL.tag3Done]: true, [CL.fluteBroken]: true }, env });
      expect(nextTo(def, after, NUSHI.x, NUSHI.y)).toBe(true);
      expect(nextTo(def, after, 20, 2)).toBe(true);
    }
  });

  it('うきぐでも まよい霧は まわりこめない。きたの しまへは はし から だけ', () => {
    const fog = def.fogs![0];
    const m = parseMap(def);
    for (let x = 0; x < m.w; x++) expect(fogLost(fog, x, KIRI_FOG.y + 8) || staticBlocked(m, x, KIRI_FOG.y + 8, {}) || SOLID.has(tileAt(m, x, KIRI_FOG.y + 8)) || fogRoute(fog).some(([a, b]) => a === x && b === KIRI_FOG.y + 8)).toBe(true);
    // きたの しまの ふちは いわ（はし いがいから あがれない）
    const r = reach(def, { x: 20, y: 20 }, { flags: opened, env: FOG, surf: true });
    const island = reach(def, { x: 20, y: 6 }, { flags: { ...opened, [CL.fluteBroken]: true }, env: FOG });
    for (const k of island) {
      const x = k % m.w;
      const y = Math.floor(k / m.w);
      if (y > 12 || (x === 20 && y === 12)) continue;
      for (const [dx, dy] of DIRS) {
        const t = tileAt(m, x + dx, y + dy);
        if (SURF.has(t)) expect(`(${x + dx},${y + dy})`).toBe('しまの となりに 水');
      }
    }
    expect(r.size).toBeGreaterThan(20);
  });

  it('どこに 立っても ふなつきへ もどれる（霧・晴れ、しずまる まえ・あと、うきぐ あり なし）', () => {
    const states = [opened, { ...opened, [CL.tag3Done]: true, [CL.fluteBroken]: true }, { ...opened, [CL.tag3Done]: true, [CL.fluteBroken]: true, [CL.kiriCalmed]: true }];
    for (const flags of states) for (const env of [FOG, DAY, { time: 'night', weather: 'clear' } as WorldEnv]) for (const surf of [false, true]) {
      expect(trapped(def, from, exits, { flags, env, surf }), `${JSON.stringify(flags)} ${env.weather} ${surf}`).toEqual([]);
    }
  });

  it('ぬりて 2 人は はしの まえの こじまの 道を みはる', () => {
    const t = def.objects!.filter((o) => o.kind === 'trainer');
    expect(t).toHaveLength(2);
    for (const o of t) expect(MIHATE_TRAINERS.some((x) => o.kind === 'trainer' && x.id === o.trainer)).toBe(true);
  });
});

// ------------------------------------------------------------ トレーナー・味方
describe('第3幕の おわりの トレーナーと タッグの 味方', () => {
  const tr = (id: string) => MIHATE_TRAINERS.find((t) => t.id === id)!;

  it('hakobe_tag4 は ハコベの いちばん つよい 手持ち', () => {
    const p = PARTNERS.hakobe_tag4;
    expect(p).toBeTruthy();
    expect(p.sprite).toBe('mh_hakobe');
    for (const party of [p.party, ...Object.values(p.tiers ?? {})]) {
      expect(party.length).toBe(3);
      for (const m of party) expect(SPECIES[m.species], m.species).toBeTruthy();
    }
    const best = (id: string) => Math.max(...PARTNERS[id].party.map((m) => m.level));
    expect(best('hakobe_tag4')).toBeGreaterThan(best('hakobe_tag3'));
    expect(best('hakobe_tag4')).toBeGreaterThan(best('hakobe_tag3_am'));
    expect(best('hakobe_tag4')).toBe(66);
  });

  it('カスレと ニジミは ダブル・エース 71（証 7 なら 69）。ボカシ 2 は ソコゾラより つよい', () => {
    const t = tr('mh_admin_kasure_nijimi_kn');
    expect(t.format).toBe('double');
    expect(t.sprite2).toBeTruthy();
    expect(Math.max(...t.party.map((m) => m.level))).toBe(71);
    expect(Math.max(...t.tiers![7].map((m) => m.level))).toBe(69);
    const b = tr('mh_admin_bokashi_no');
    const so = tr('mh_admin_bokashi_so');
    expect(Math.min(...b.tiers![7].map((m) => m.level))).toBeGreaterThan(Math.max(...so.party.map((m) => m.level)));
    expect(b.party.length).toBeGreaterThan(so.party.length);
  });

  it('ケイ 4 は 3 とおり。ケイ 3 より つよく 5 匹', () => {
    for (const c of ['a', 'b', 'c']) {
      const k4 = tr(`mh_kei4_${c}`);
      const k3 = tr(`mh_kei3_${c}`);
      expect(k4.party).toHaveLength(5);
      expect(k4.party.at(-1)!.species).toBe(k3.party.at(-1)!.species);
      expect(Math.min(...k4.tiers![7].map((m) => m.level))).toBeGreaterThan(Math.max(...k3.tiers![6].map((m) => m.level)));
    }
  });
});
