/**
 * 終章 トオミじま・ヨハク団の 本拠・天測の塔（src/world/mihate/toomi/・tensoku/）の 点検:
 * - ノロシの 北の 岬 ⇄ トオミじま ⇄ 本拠・塔 が つながる（入口から 出口・建物・道具へ とどく。どこに 立っても 出口へ もどれる）
 * - 南の 門（ぬりて）・本拠の カスレ・ウスズミ・北の 霧（F3）・四方守・院長 の 順に しか すすめない（うきぐでも まわりこめない）
 * - 塔の 4 つの しかけ（のろしの あかり・ほしかご・碑の かね・星の いし）は 入った ところから とどき、まちがえても とける
 * - 刻みの主: にげた・まけた ときは フラグを 立てず また はじまる。つかまえる／たおす と クリア（mh_game_clear）。
 *   たおした ときは クリアの あと もう 1 ど いどめる
 * - STORY.md §5.6 の フラグ・WORLD.md §5 の レベル
 */
import { describe, expect, it } from 'vitest';
import { fogActive, fogLost } from '../src/game/fog';
import type { WorldEnv } from '../src/game/weather';
import { parseMap, present, staticBlocked, tileAt } from '../src/overworld/map';
import { SOLID, SURF } from '../src/overworld/tiles';
import { MIHATE_GOALS, MIHATE_MAPS, MIHATE_TRAINERS } from '../src/world/mihate';
import { LATER } from '../src/world/mihate/noroshi/flags';
import { TE, VAR_BELL } from '../src/world/mihate/tensoku/flags';
import {
  bellScript, ishibumiRestScript, kizamiScript, kochiScript, kugaScript, lanternScript, basketScript, hizakariScript, starScript,
  hokushinScript, irihiScript, keiKugaScript,
} from '../src/world/mihate/tensoku/events';
import { BASKETS, BELLS, LANTERNS, STAR_STONES, KIZAMI_ROW } from '../src/world/mihate/tensoku/floors';
import { TO } from '../src/world/mihate/toomi/flags';
import { BASE_DOOR, ENTRY, LAGOON_ISLET, TOWER_DOOR } from '../src/world/mihate/toomi/field';
import { KASURE_GAP, STAIRS } from '../src/world/mihate/toomi/base';
import { gruntGateScript, kasureLastScript, usuzumiScript } from '../src/world/mihate/toomi/events';
import type { MapDef, Script, ScriptCtx } from '../src/world/types';

const byId = new Map(MIHATE_MAPS.map((m) => [m.id, m]));
const map = (id: string): MapDef => byId.get(id)!;
const DAY: WorldEnv = { time: 'day', weather: 'clear' };
const NIGHT: WorldEnv = { time: 'night', weather: 'clear' };

interface Opts { flags?: Record<string, boolean>; env?: WorldEnv; surf?: boolean }
const DIRS: [number, number][] = [[0, -1], [0, 1], [-1, 0], [1, 0]];

/** 1 歩で うつれる マス（まよい霧で まよう マス・人の いる マスは 通れない。うきぐで 水の 上） */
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
    return !SOLID.has(t);
  };
  const next = (x: number, y: number): [number, number][] => DIRS.map(([dx, dy]) => [x + dx, y + dy] as [number, number]).filter(([a, b]) => open(a, b));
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
interface Fake {
  s: ScriptCtx;
  flags: Record<string, boolean>;
  vars: Record<string, number>;
  log: string[];
}
function fake(init: Record<string, boolean> = {}, o: { battle?: boolean; wild?: 'win' | 'caught' | 'run' | 'lose'; yes?: boolean } = {}): Fake {
  const flags: Record<string, boolean> = { ...init };
  const vars: Record<string, number> = {};
  const log: string[] = [];
  const impl: Partial<Record<keyof ScriptCtx, unknown>> = {
    flag: (f: string) => !!flags[f],
    set: (f: string, v = true) => { flags[f] = v; },
    getVar: (k: string) => vars[k] ?? 0,
    setVar: (k: string, v: number) => { vars[k] = v; },
    yesno: async () => o.yes ?? true,
    battle: async (id: string) => { log.push(`battle:${id}`); return o.battle ?? true; },
    wild: async (sp: string) => { log.push(`wild:${sp}`); return o.wild ?? 'caught'; },
    warp: async (m: string) => { log.push(`warp:${m}`); },
    credits: async () => { log.push('credits'); },
    heal: async () => { log.push('heal'); },
    landmark: async () => false,
    pos: () => ({ x: 0, y: 0, facing: 'up', map: 'x' }),
    badges: () => 8,
    ext: async () => undefined,
    move: async (id: string, p: string) => { log.push(`move:${id}:${p}`); },
  };
  const s = new Proxy(impl, {
    get: (t, k: string) => (k in t ? t[k as keyof ScriptCtx] : (..._a: unknown[]) => Promise.resolve(undefined)),
  }) as unknown as ScriptCtx;
  return { s, flags, vars, log };
}
const run = async (f: Fake, sc: Script) => { await sc(f.s); };

// ------------------------------------------------------------ つながり
describe('トオミじま（終章の 島）', () => {
  const def = map('toomi');
  const revealed = on(LATER.toomiRevealed);
  const from = ENTRY;
  const exits = [{ x: 31, y: 63 }, { x: 32, y: 63 }];

  it('ノロシの 北の 岬 ⇄ トオミじま（行き先の 入口が ある）', () => {
    const noroshi = map('noroshi');
    for (const w of noroshi.warps!.filter((x) => x.to === 'toomi')) {
      expect(def.entries?.[w.entry!], w.entry).toBeTruthy();
    }
    for (const w of def.warps!) expect(byId.get(w.to)?.entries?.[w.entry!], `${w.to}#${w.entry}`).toBeTruthy();
    expect(def.bgm).toBe('mh_mystery');
  });

  it('南の 門: ぬりてが 道を あける まで 遠見台へ とどかない（うきぐでも まわりこめない）', () => {
    const before = reach(def, from, { flags: revealed, surf: true });
    expect(has(def, before, BASE_DOOR.x, BASE_DOOR.y)).toBe(false);
    // 門の 前の 列と ぬりてには とどく
    expect(has(def, before, 31, 51)).toBe(true);
    const after = reach(def, from, { flags: on(LATER.toomiRevealed, TO.gruntPass) });
    expect(has(def, after, BASE_DOOR.x, BASE_DOOR.y)).toBe(true);
  });

  it('北の はなの 霧: F3（mh_tensoku_open）まで 塔へ とどかない', () => {
    const flags = on(LATER.toomiRevealed, TO.gruntPass);
    const before = reach(def, from, { flags, surf: true, env: NIGHT });
    expect(has(def, before, TOWER_DOOR.x, TOWER_DOOR.y + 1)).toBe(false);
    const after = reach(def, from, { flags: { ...flags, [TO.tensokuOpen]: true } });
    expect(has(def, after, TOWER_DOOR.x, TOWER_DOOR.y + 1)).toBe(true);
    // 塔の 建物（とびら）は F3 で あらわれる
    const tower = def.objects!.find((o) => o.kind === 'building' && o.sprite === 'tensoku_tower')!;
    expect(tower.showIf).toBe(TO.tensokuOpen);
  });

  it('道具・人・しらべる 物に とどく（いりえの こじまは うきぐ）。どこに 立っても 出口へ もどれる', () => {
    const flags = on(LATER.toomiRevealed, TO.gruntPass, TO.tensokuOpen);
    const all = reach(def, from, { flags, surf: true, env: NIGHT });
    for (const o of def.objects!) {
      if (o.kind === 'trigger' || o.kind === 'building') continue;
      if (o.showIf === 'mh_te_never') continue;
      expect(nextTo(def, all, o.x, o.y), `${o.kind} (${o.x},${o.y})`).toBe(true);
    }
    expect(has(def, reach(def, from, { flags }), LAGOON_ISLET.x, LAGOON_ISLET.y)).toBe(false);
    expect(has(def, all, LAGOON_ISLET.x, LAGOON_ISLET.y)).toBe(true);
    for (const f of [revealed, on(LATER.toomiRevealed, TO.gruntPass), flags]) {
      for (const surf of [false, true]) expect(trapped(def, from, exits, { flags: f, surf })).toEqual([]);
    }
  });
});

describe('ヨハク団の 本拠（F1・F2・F3）', () => {
  it('1F: 入口から 2F への 階段へ。とじこめ なし', () => {
    const d = map('toomi_base_1f');
    const from = d.entries!.from_field;
    const all = reach(d, from);
    expect(has(d, all, STAIRS.up1.x, STAIRS.up1.y + 1)).toBe(true);
    expect(trapped(d, from, [{ x: 15, y: 30 }])).toEqual([]);
  });

  it('2F: カスレ（F1）に かつ まで 3F への 階段へ とどかない', () => {
    const d = map('toomi_base_2f');
    const from = d.entries!.from_1f;
    const before = reach(d, from);
    expect(has(d, before, STAIRS.up2.x, STAIRS.up2.y + 1)).toBe(false);
    expect(has(d, before, KASURE_GAP.x, KASURE_GAP.y + 1)).toBe(true);
    const after = reach(d, from, { flags: on(TO.kasureLast) });
    expect(has(d, after, STAIRS.up2.x, STAIRS.up2.y + 1)).toBe(true);
    for (const f of [{}, on(TO.kasureLast)]) expect(trapped(d, from, [{ x: STAIRS.up1.x, y: STAIRS.up1.y + 1 }], { flags: f })).toEqual([]);
  });

  it('3F: ウスズミ（F2）の 前の 列・裏日誌に とどく', () => {
    const d = map('toomi_base_3f');
    const from = d.entries!.from_2f;
    const all = reach(d, from);
    const row = d.objects!.find((o) => o.kind === 'trigger')!;
    expect(has(d, all, 16, row.y)).toBe(true);
    const journal = d.objects!.find((o) => o.kind === 'decor' && o.sprite === 'old_journal')!;
    expect(nextTo(d, all, journal.x, journal.y)).toBe(true);
    expect(trapped(d, from, [from])).toEqual([]);
  });

  it('フラグの 順: 門 → カスレ（F1）→ ウスズミ（F2）→ 塔への 土手道（F3）', async () => {
    const g = fake(on(LATER.toomiRevealed));
    await run(g, gruntGateScript);
    expect(g.flags[TO.gruntPass]).toBe(true);
    await run(g, kasureLastScript);
    expect(g.flags[TO.kasureLast]).toBe(true);
    expect(g.log).toContain('battle:mh_admin_kasure_to');
    await run(g, usuzumiScript);
    expect(g.flags[TO.usuzumi]).toBe(true);
    expect(g.flags[TO.tensokuOpen]).toBe(true);
    expect(g.log).toContain('battle:mh_boss_usuzumi');
    // 負けると 立たない（もう 1 ど 列を ふむと やりなおせる）
    const lost = fake({}, { battle: false });
    await run(lost, kasureLastScript);
    await run(lost, usuzumiScript);
    expect(lost.flags[TO.kasureLast]).toBeFalsy();
    expect(lost.flags[TO.tensokuOpen]).toBeFalsy();
  });
});

// ------------------------------------------------------------ 天測の塔
describe('天測の塔（F4〜F6）', () => {
  const up = { x: 12, y: 3 };
  const floors: { id: string; guard: string; gimmick: string[]; shutter?: string }[] = [
    { id: 'tensoku_1f', guard: TE.shihoE, gimmick: [TE.lamp1, TE.lamp2, TE.lamp3, TE.shutterE], shutter: TE.shutterE },
    { id: 'tensoku_2f', guard: TE.shihoS, gimmick: [TE.herb1, TE.herb2, TE.herb3, TE.pot] },
    { id: 'tensoku_3f', guard: TE.shihoW, gimmick: [TE.bells], shutter: TE.bells },
    { id: 'tensoku_4f', guard: TE.shihoN, gimmick: [TE.star1, TE.star2, TE.star3, TE.star4, TE.stars], shutter: TE.stars },
  ];
  for (const f of floors) {
    it(`${f.id}: しかけ → 守り手 → 上り階段 の 順。とじこめ なし`, () => {
      const d = map(f.id);
      const from = d.entries!.from_toomi ?? d.entries![Object.keys(d.entries!).find((k) => k !== 'from_top' && d.entries![k].y > 12)!];
      const none = reach(d, from);
      // 上り階段の 前は 守り手が ふさぐ
      expect(has(d, reach(d, from, { flags: on(...f.gimmick) }), up.x, up.y)).toBe(false);
      // しゃったーの ある 階は しかけを とく まで 守り手の となりへ とどかない
      if (f.shutter) expect(nextTo(d, none, up.x, up.y)).toBe(false);
      // しかけを とくと 守り手に 話しかけられる。勝つと 上り階段へ
      expect(nextTo(d, reach(d, from, { flags: on(...f.gimmick) }), up.x, up.y)).toBe(true);
      expect(has(d, reach(d, from, { flags: on(...f.gimmick, f.guard) }), up.x, up.y)).toBe(true);
      for (const fl of [{}, on(...f.gimmick), on(...f.gimmick, f.guard)]) {
        expect(trapped(d, from, [from], { flags: fl })).toEqual([]);
      }
    });
  }

  it('しかけの 物は 入った ところから とどく（なにも とかなくても）', () => {
    const check = (id: string, pts: { x: number; y: number }[]) => {
      const d = map(id);
      const from = id === 'tensoku_1f' ? d.entries!.from_toomi : d.entries![`from_${Number(id[8]) - 1}f`];
      const all = reach(d, from);
      for (const p of pts) expect(nextTo(d, all, p.x, p.y), `${id} (${p.x},${p.y})`).toBe(true);
    };
    check('tensoku_1f', LANTERNS);
    check('tensoku_2f', BASKETS);
    check('tensoku_3f', BELLS);
    check('tensoku_4f', STAR_STONES);
  });

  it('1F: ケイ 5（F4）→ 院長。あかり 3 つで しゃったー → コチ（F5 東）', async () => {
    const g = fake(on(TO.tensokuOpen));
    await run(g, keiKugaScript);
    expect(g.flags[TE.kei5Done]).toBe(true);
    expect(g.flags[TE.kugaArrive]).toBe(true);
    expect(g.log.some((l) => l.startsWith('battle:mh_kei5_'))).toBe(true);
    await run(g, kochiScript);
    expect(g.flags[TE.shihoE]).toBeFalsy();
    for (const n of [3, 1, 2] as const) await run(g, lanternScript(n));
    expect(g.flags[TE.shutterE]).toBe(true);
    await run(g, kochiScript);
    expect(g.flags[TE.shihoE]).toBe(true);
    // ケイ 5 は 負けても すすむ
    const lost = fake({}, { battle: false });
    await run(lost, keiKugaScript);
    expect(lost.flags[TE.kei5Done]).toBe(true);
  });

  it('2F: ほしかご 3 つ → なべ → ヒザカリ（F5 南）。たりない ときは 勝負に ならない', async () => {
    const g = fake();
    await run(g, basketScript(1));
    await run(g, hizakariScript);
    expect(g.log).not.toContain('battle:mh_shiho_hizakari');
    await run(g, basketScript(2));
    await run(g, basketScript(3));
    const lost = fake({ ...g.flags }, { battle: false });
    await run(lost, hizakariScript);
    expect(lost.flags[TE.pot]).toBe(true);
    expect(lost.flags[TE.shihoS]).toBeFalsy();
    // 負けても なべは のこり、もう 1 ど 話しかけると 勝負
    const again = fake({ ...lost.flags });
    await run(again, hizakariScript);
    expect(again.flags[TE.shihoS]).toBe(true);
  });

  it('3F: 碑の かねは ゆうひの じゅん（きいろ → だいだい → むらさき）。まちがえると はじめから', async () => {
    const g = fake();
    await run(g, bellScript('y'));
    await run(g, bellScript('p'));
    expect(g.vars[VAR_BELL]).toBe(0);
    expect(g.flags[TE.bells]).toBeFalsy();
    await run(g, bellScript('o'));
    expect(g.vars[VAR_BELL]).toBe(0);
    for (const c of ['y', 'o', 'p'] as const) await run(g, bellScript(c));
    expect(g.flags[TE.bells]).toBe(true);
    await run(g, irihiScript);
    expect(g.flags[TE.shihoW]).toBe(true);
  });

  it('4F: 星の いし 4 つ（どの じゅんでも）→ 北の 星 → ホクシン（F5 北）', async () => {
    const g = fake();
    for (const n of [4, 2, 1] as const) await run(g, starScript(n));
    expect(g.flags[TE.stars]).toBeFalsy();
    await run(g, hokushinScript);
    expect(g.flags[TE.shihoN]).toBeFalsy();
    await run(g, starScript(3));
    expect(g.flags[TE.stars]).toBe(true);
    await run(g, hokushinScript);
    expect(g.flags[TE.shihoN]).toBe(true);
  });

  it('5F: 院長の 列（トリガー）は 通れる マスを ぜんぶ ふさぐ。とじこめ なし', () => {
    const d = map('tensoku_5f');
    const from = d.entries!.from_4f;
    const m = parseMap(d);
    const row = d.objects!.find((o) => o.kind === 'trigger' && o.script === kugaScript)!;
    expect(row.kind === 'trigger' && row.hideIf).toBe(TE.kugaDefeated);
    for (let x = 0; x < m.w; x++) {
      if (SOLID.has(tileAt(m, x, row.y))) continue;
      expect(row.kind === 'trigger' && x >= row.x && x < row.x + (row.w ?? 1), `(${x},${row.y})`).toBe(true);
    }
    expect(has(d, reach(d, from), up.x, up.y)).toBe(true);
    for (const fl of [{}, on(TE.kugaDefeated)]) expect(trapped(d, from, [from], { flags: fl })).toEqual([]);
  });

  it('5F: 院長クガ（F6）。勝つと 回復（てっぺんの 前）', async () => {
    const g = fake();
    await run(g, kugaScript);
    expect(g.flags[TE.kugaDefeated]).toBe(true);
    expect(g.log).toContain('battle:mh_kuga_final');
    expect(g.log).toContain('heal');
    const d = map('tensoku_5f');
    expect(d.objects!.some((o) => o.kind === 'npc' && o.id === 'hakobe_5f' && o.showIf === TE.kugaDefeated && o.script)).toBe(true);
  });
});

describe('てっぺん（F7 刻みの主・F8 エンディング）', () => {
  const d = map('tensoku_top');
  const from = d.entries!.from_5f;

  it('刻みの主の 列に とどき、しずめる まで のこる', () => {
    const all = reach(d, from);
    expect(has(d, all, 12, KIZAMI_ROW)).toBe(true);
    const row = d.objects!.find((o) => o.kind === 'trigger')!;
    expect(row.hideIf).toBe(TE.kizamiDone);
    expect(trapped(d, from, [from])).toEqual([]);
  });

  it('にげた・まけた ときは フラグを 立てず、もう 1 ど いどめる', async () => {
    for (const r of ['run', 'lose'] as const) {
      const g = fake(on(TE.kugaDefeated), { wild: r });
      await run(g, kizamiScript);
      expect(g.log).toContain('wild:ishibumi');
      expect(g.flags[TE.kizamiDone]).toBeFalsy();
      expect(g.flags[TE.gameClear]).toBeFalsy();
      expect(g.log).not.toContain('credits');
    }
  });

  it('つかまえると クリア（mh_kizami_caught → エンディング → mh_game_clear・見習い寮）', async () => {
    const g = fake(on(TE.kugaDefeated), { wild: 'caught' });
    await run(g, kizamiScript);
    expect(g.flags[TE.kizamiCaught]).toBe(true);
    expect(g.flags[TE.kizamiDone]).toBe(true);
    expect(g.flags[TE.gameClear]).toBe(true);
    expect(g.log).toContain('credits');
    expect(g.log).toContain('warp:motoi_dorm');
    expect(g.log.indexOf('credits')).toBeLessThan(g.log.indexOf('warp:motoi_dorm'));
    const rest = d.objects!.find((o) => o.kind === 'npc' && o.id === 'ishibumi_rest')!;
    expect(present(rest, g.flags)).toBe(false);
  });

  it('たおした ときも クリア。クリアの あと ねむる イシブミに もう 1 ど いどめる', async () => {
    const g = fake(on(TE.kugaDefeated), { wild: 'win' });
    await run(g, kizamiScript);
    expect(g.flags[TE.kizamiDone]).toBe(true);
    expect(g.flags[TE.kizamiCaught]).toBeFalsy();
    expect(g.flags[TE.gameClear]).toBe(true);
    const rest = d.objects!.find((o) => o.kind === 'npc' && o.id === 'ishibumi_rest')!;
    expect(present(rest, g.flags)).toBe(true);
    expect(nextTo(d, reach(d, from, { flags: g.flags }), rest.x, rest.y)).toBe(true);
    const again = fake({ ...g.flags }, { wild: 'caught' });
    await run(again, ishibumiRestScript);
    expect(again.flags[TE.kizamiCaught]).toBe(true);
  });

  it('エンディングの あと 見習い寮の 机の 前に 立てる', () => {
    const dorm = map('motoi_dorm');
    const m = parseMap(dorm);
    expect(staticBlocked(m, 6, 3, on(TE.gameClear))).toBe(false);
    const desk = dorm.objects!.filter((o) => o.kind === 'decor' && o.x === 6 && o.y === 2);
    expect(desk.filter((o) => present(o, on(TE.gameClear)))).toHaveLength(1);
  });
});

describe('レベルと 曲（WORLD.md §5・MUSIC.md §2）', () => {
  const tr = (id: string) => MIHATE_TRAINERS.find((t) => t.id === id)!;
  const lv = (id: string) => tr(id).party.map((p) => p.level);
  it('カスレ 73・ウスズミ 77・ケイ 5 75〜77・四方守 77〜80・院長 80', () => {
    expect(Math.max(...lv('mh_admin_kasure_to'))).toBe(73);
    expect(Math.max(...lv('mh_boss_usuzumi'))).toBe(77);
    for (const s of ['a', 'b', 'c']) {
      expect(Math.min(...lv(`mh_kei5_${s}`))).toBe(75);
      expect(Math.max(...lv(`mh_kei5_${s}`))).toBe(77);
      expect(lv(`mh_kei5_${s}`)).toHaveLength(6);
    }
    const aces = ['mh_shiho_kochi', 'mh_shiho_hizakari', 'mh_shiho_irihi', 'mh_shiho_hokushin'].map((id) => {
      expect(tr(id).party).toHaveLength(5);
      expect(tr(id).bgm).toBe('mh_leader_battle');
      return Math.max(...lv(id));
    });
    expect(aces).toEqual([77, 78, 79, 80]);
    expect(Math.max(...lv('mh_kuga_final'))).toBe(80);
    expect(tr('mh_kuga_final').bgm).toBe('mh_kuga_battle');
    expect(tr('mh_boss_usuzumi').bgm).toBe('mh_usuzumi_battle');
  });

  it('塔の 曲は mh_tower、本拠は mh_yohaku', () => {
    for (const id of ['tensoku_1f', 'tensoku_2f', 'tensoku_3f', 'tensoku_4f', 'tensoku_5f', 'tensoku_top']) expect(map(id).bgm).toBe('mh_tower');
    for (const id of ['toomi_base_1f', 'toomi_base_2f', 'toomi_base_3f']) expect(map(id).bgm).toBe('mh_yohaku');
  });

  it('目あてが 終章の 順に ならぶ', () => {
    const targets = MIHATE_GOALS.filter((g) => g.when && 'flag' in g.when && ([TO.toomiRevealed, TO.tensokuOpen] as string[]).includes(g.when.flag!))
      .map((g) => g.target);
    expect(targets).toEqual(['toomi', 'toomi_base_3f', 'tensoku_1f', 'tensoku_1f', 'tensoku_2f', 'tensoku_3f', 'tensoku_4f', 'tensoku_5f', 'tensoku_top']);
  });
});
