/**
 * クリア後 B（src/world/mihate/postgame2/。docs/v2/STORY.md §5.7・FEATURES.md §16）の 点検。
 * - クリアの まえは なにも おきない（もとの 会話）・クリアの あとに ひらく
 * - 週に 1 回（週の 番号が かわると また いどめる）・はじめての ほうびと 週の ほうび
 * - 手持ち（種族が ある・書いた 技を おぼえる・レベルの はば・6 匹）
 * - ホシヨミ: 場所は 日と 回数で きまる・はれた エリアだけ・通れる マスで 道を ふさがない・さいしょの ターンに にげる・HP と 状態が のこる
 * - なぞなぞ・ウスズミの 依頼の データ・手合わせ所の まわりかた
 */
import { describe, expect, it } from 'vitest';
import { Battle } from '../src/battle/engine/battle';
import { ITEMS } from '../src/data/items';
import { canLearnTm, learnsetOf } from '../src/data/learnsets';
import { SPECIES } from '../src/data/species';
import type { QuestDef } from '../src/game/quests';
import { createMonster, maxHp } from '../src/game/monster';
import type { WeatherKind, WorldEnv } from '../src/game/weather';
import { parseMap, present, staticBlocked, type MapData } from '../src/overworld/map';
import { DOJO_TRAINERS, dojoLineup } from '../src/world/mihate/motoi_rooms';
import { MIHATE_AREAS, MIHATE_MAPS, MIHATE_QUESTS } from '../src/world/mihate';
import { NOROSHI_DOJO_TRAINERS, noroshiDojoLineup } from '../src/world/mihate/noroshi/trainers';
import { YOTSU_DOJO_TRAINERS, yotsuDojoLineup } from '../src/world/mihate/chuuban/trainers';
import { DESHI_HEADS, dojoRun, grown, headId, headOfWeek, pgId, postgameCopy } from '../src/world/mihate/postgame2/dojo';
import { dayHash, GAME_CLEAR, leaderFlag, leaderWeekVar, PG2, PG2V, QPG, shihoFlag, shihoWeekVar, weekOf } from '../src/world/mihate/postgame2/flags';
import {
  CLEAR_SKY, HOSHI_SPOTS, hoshiyomiActive, hoshiyomiRumor, hoshiyomiSpotIndex, hoshiyomiToday, restoreHoshi, saveHoshi, spotFlag, spotNpc,
} from '../src/world/mihate/postgame2/hoshiyomi';
import { POSTGAME2_AREA } from '../src/world/mihate/postgame2/index';
import { KEI_WEEK_VARIANTS, KEI_WEEKLY_TRAINERS, keiVariantOf, keiWeeklyId } from '../src/world/mihate/postgame2/kei';
import { LEADER_FIRST_REWARD, LEADER_REMATCH_TRAINERS, LEADER_REMATCHES, LEADER_WEEKLY_REWARD, leaderTrainerId } from '../src/world/mihate/postgame2/leaders';
import { applyMapPatches } from '../src/world/mihate/postgame2/patch';
import { RIDDLE_BONUS, RIDDLE_REWARDS, RIDDLES, riddleOfDay } from '../src/world/mihate/postgame2/riddles';
import { gauntlet, SHIHO_REMATCH_TRAINERS, SHIHO_REMATCHES, shihoTrainerId } from '../src/world/mihate/postgame2/shiho';
import { HOLDOUT_ID, HOLDOUT_POS, LANTERN_POS, USUZUMI_NPC, USUZUMI_QUESTS, YOHAKU_SPOTS } from '../src/world/mihate/postgame2/usuzumi';
import { areaWeatherOn } from '../src/world/weather';
import { TRAINERS } from '../src/world/trainers';
import type { MapDef, NpcObj, Script, ScriptCtx, TrainerDef } from '../src/world/types';

type Flags = Record<string, boolean>;
const byId = new Map(MIHATE_MAPS.map((m) => [m.id, m]));
const map = (id: string) => byId.get(id)!;
const npcOf = (m: string, id: string) => (map(m).objects ?? []).find((o) => o.kind === 'npc' && o.id === id) as NpcObj | undefined;
const CLEAR: Flags = { mh_kizami_done: true, [GAME_CLEAR]: true, mh_kuuro_pass: true };

// ------------------------------------------------------------ にせの ScriptCtx
interface Fake { s: ScriptCtx; flags: Flags; vars: Record<string, number>; log: string[]; battles: string[]; day: { v: number } }
function fake(init: Flags = {}, o: { win?: boolean | boolean[]; yes?: boolean; choose?: number; day?: number; quests?: Record<string, string> } = {}): Fake {
  const flags: Flags = { ...init };
  const vars: Record<string, number> = {};
  const log: string[] = [];
  const battles: string[] = [];
  const day = { v: o.day ?? 0 };
  const wins = Array.isArray(o.win) ? [...o.win] : null;
  const impl: Partial<Record<keyof ScriptCtx, unknown>> = {
    flag: (f: string) => !!flags[f],
    set: (f: string, v = true) => { flags[f] = v; },
    getVar: (k: string) => vars[k] ?? 0,
    setVar: (k: string, v: number) => { vars[k] = v; },
    clock: () => ({ day: day.v, minute: 0, real: false }),
    yesno: async () => o.yes ?? true,
    choose: async () => o.choose ?? 0,
    say: async (t: string) => { log.push(`say:${t}`); },
    give: async (it: string, n = 1) => { log.push(`give:${it}:${n}`); },
    heal: async () => { log.push('heal'); },
    badges: () => 8,
    quest: (id: string) => o.quests?.[id] ?? 'locked',
    battle: async (id: string) => {
      battles.push(id);
      const w = wins ? (wins.shift() ?? true) : (o.win as boolean | undefined) ?? true;
      if (w) flags[`trainer_${id}`] = true;
      return w;
    },
  };
  const s = new Proxy(impl, {
    get: (t, k: string) => (k in t ? t[k as keyof ScriptCtx] : (..._a: unknown[]) => Promise.resolve(undefined)),
  }) as unknown as ScriptCtx;
  return { s, flags, vars, log, battles, day };
}
const talkTo = async (f: Fake, m: string, npc: string) => {
  const o = npcOf(m, npc);
  expect(o?.script, `${m}/${npc}`).toBeTruthy();
  await (o!.script as Script)(f.s);
};

// ------------------------------------------------------------ 登録
describe('クリア後 B の 登録', () => {
  it('区域は さいご（あとは 依頼の のこり だけ）・トレーナーは TRAINERS に ある', () => {
    expect(MIHATE_AREAS.map((a) => a.id).slice(-2)).toEqual(['postgame2', 'irai']);
    for (const t of POSTGAME2_AREA.trainers ?? []) expect(TRAINERS[t.id], t.id).toBeTruthy();
    for (const q of USUZUMI_QUESTS) expect(MIHATE_QUESTS.some((d) => d.id === q.id)).toBe(true);
  });

  it('パッチは マップに あたっている（人が いる・台本が つつまれる）', () => {
    for (const l of LEADER_REMATCHES) expect(npcOf(l.map, l.npc), `${l.map}/${l.npc}`).toBeTruthy();
    for (const r of SHIHO_REMATCHES) expect(npcOf(r.map, r.npc), `${r.map}/${r.npc}`).toBeTruthy();
    expect(npcOf('motoi_suminawa', 'pg2_kei')?.showIf).toBe(GAME_CLEAR);
    expect(npcOf('noroshi', USUZUMI_NPC)?.showIf).toBe(GAME_CLEAR);
    expect(npcOf('yotsutsuji_market', 'pg2_nijimi')?.showIf).toBe(GAME_CLEAR);
    expect(npcOf('toomi_base_3f', 'usuzumi_after')?.hideIf).toBe(GAME_CLEAR);
    HOSHI_SPOTS.forEach((p, i) => expect(npcOf(p.map, spotNpc(i))?.showIf).toBe(spotFlag(i)));
  });

  it('知らない マップ・人への パッチは エラー', () => {
    const m: MapDef = { id: 'x', name: 'x', theme: 'indoor', rows: ['...'], objects: [] } as unknown as MapDef;
    expect(() => applyMapPatches([m], [{ map: 'y' }])).toThrow();
    expect(() => applyMapPatches([m], [{ map: 'x', wrap: { nobody: (o) => o } }])).toThrow();
  });

  it('あたらしい だいじな もの', () => {
    expect(ITEMS.kirimori_fumi?.pocket).toBe('key');
    expect(ITEMS.kiri_lantern?.pocket).toBe('key');
  });
});

// ------------------------------------------------------------ 手持ち
/** ファイルの 名前だけ（中身は よまない） */
const names = (g: Record<string, unknown>, ext: RegExp) => new Set(Object.keys(g).map((f) => f.replace(/^.*\//, '').replace(ext, '')));
const FACES = names(import.meta.glob('../public/sprites/faces/*.png'), /\.png$/);
const TRAINER_ART = names(import.meta.glob('../public/sprites/trainers/*.png'), /\.png$/);
const BGM = names(import.meta.glob('../public/audio/bgm/*.m4a'), /\.m4a$/);

function checkTeam(t: TrainerDef, min: number, max: number, size?: number) {
  const parties = [t.party, ...Object.values(t.tiers ?? {})];
  for (const party of parties) {
    expect(party.length, t.id).toBeLessThanOrEqual(6);
    if (size) expect(party.length, t.id).toBe(size);
    for (const m of party) {
      const sp = SPECIES[m.species];
      expect(sp, `${t.id}: ${m.species}`).toBeTruthy();
      for (const mv of m.moves ?? []) {
        const ok = learnsetOf(sp).some(([lv, id]) => id === mv && lv <= m.level) || canLearnTm(sp, mv);
        expect(ok, `${t.id}: ${m.species} ${mv}`).toBe(true);
      }
      if (m.item) expect(ITEMS[m.item], `${t.id}: ${m.item}`).toBeTruthy();
    }
  }
  for (const m of t.party) expect(m.level >= min && m.level <= max, `${t.id}: ${m.species} ${m.level}`).toBe(true);
  expect(TRAINER_ART.has(t.sprite), `${t.id}: ${t.sprite}`).toBe(true);
  if (t.face) expect(FACES.has(t.face), `${t.id}: ${t.face}`).toBe(true);
  if (t.bgm) expect(BGM.has(t.bgm), `${t.id}: ${t.bgm}`).toBe(true);
  for (const it of t.items ?? []) expect(ITEMS[it], it).toBeTruthy();
}

describe('手持ち', () => {
  it('絵・顔・曲の 一覧が よめる', () => {
    expect(TRAINER_ART.has('mh_kei')).toBe(true);
    expect(FACES.has('mh_kei_determined')).toBe(true);
    expect(BGM.has('mh_leader_battle')).toBe(true);
  });
  it('しるべ守の 本気: 6 匹・Lv 75〜80', () => {
    expect(LEADER_REMATCH_TRAINERS).toHaveLength(8);
    for (const t of LEADER_REMATCH_TRAINERS) checkTeam(t, 75, 80, 6);
  });
  it('四方守・院長: 6 匹・Lv 82〜88', () => {
    expect(SHIHO_REMATCH_TRAINERS).toHaveLength(5);
    for (const t of SHIHO_REMATCH_TRAINERS) checkTeam(t, 82, 88, 6);
  });
  it('ケイ: 週ごとに 3 とおり × 最初の 1 匹 3 とおり・6 匹・Lv 80〜85', () => {
    expect(KEI_WEEKLY_TRAINERS).toHaveLength(KEI_WEEK_VARIANTS.length * 3);
    for (const t of KEI_WEEKLY_TRAINERS) checkTeam(t, 80, 85, 6);
    expect(new Set([0, 1, 2, 3, 4, 5].map(keiVariantOf)).size).toBe(3);
  });
  it('手合わせ所: でし頭と クリア後の 手持ち（Lv 70〜76）', () => {
    for (const h of DESHI_HEADS) {
      checkTeam(TRAINERS[headId(h.leader)], 1, 70);
      checkTeam(TRAINERS[pgId(headId(h.leader))], 70, 76, 3);
    }
    for (const t of [...DOJO_TRAINERS, ...YOTSU_DOJO_TRAINERS, ...NOROSHI_DOJO_TRAINERS]) checkTeam(TRAINERS[pgId(t.id)], 70, 76);
  });
  it('ヨハクだんの ひとり', () => checkTeam(TRAINERS[HOLDOUT_ID], 74, 76, 4));
  it('レベルで 進化する 種は 進化させる', () => {
    expect(grown('kayane', 70)).toBe('hozumi');
    expect(grown('akatsuchi', 60)).toBe('chisouryuu');
    expect(grown('akatsuchi', 10)).toBe('akatsuchi');
  });
});

// ------------------------------------------------------------ しるべ守の 本気
describe('しるべ守の 本気', () => {
  // もとの 会話（試練の まえの 勝負など）は ここでは みない
  const pg2 = (f: Fake) => f.battles.filter((b) => b.startsWith('mh_pg2_'));
  const l = LEADER_REMATCHES[0];
  it('クリアの まえは もとの 会話だけ', async () => {
    const f = fake({});
    await talkTo(f, l.map, l.npc);
    expect(pg2(f)).toEqual([]);
  });
  it('クリアの あと: 勝つと フラグと おおきな ほうび。おなじ 週は もう できない。つぎの 週は ちいさな ほうび', async () => {
    const f = fake(CLEAR, { day: 3 });
    await talkTo(f, l.map, l.npc);
    expect(pg2(f)).toEqual([leaderTrainerId(l.id)]);
    expect(f.flags[leaderFlag(l.id)]).toBe(true);
    expect(f.vars[leaderWeekVar(l.id)]).toBe(weekOf(3));
    expect(f.log).toContain(`give:${LEADER_FIRST_REWARD[0]}:${LEADER_FIRST_REWARD[1]}`);
    f.log.length = 0;
    f.day.v = 6; // おなじ 週
    await talkTo(f, l.map, l.npc);
    expect(pg2(f)).toHaveLength(1);
    f.day.v = 7; // つぎの 週
    await talkTo(f, l.map, l.npc);
    expect(pg2(f)).toHaveLength(2);
    expect(f.log).toContain(`give:${LEADER_WEEKLY_REWARD[0]}:${LEADER_WEEKLY_REWARD[1]}`);
  });
  it('負けても フラグは 立たない（その 週に また いどめる）', async () => {
    const f = fake(CLEAR, { win: false });
    await talkTo(f, l.map, l.npc);
    expect(f.flags[leaderFlag(l.id)]).toBeFalsy();
    await talkTo(f, l.map, l.npc);
    expect(pg2(f)).toHaveLength(2);
  });
  it('ことわると もとの 会話', async () => {
    const f = fake(CLEAR, { yes: false });
    await talkTo(f, l.map, l.npc);
    expect(pg2(f)).toEqual([]);
  });
});

// ------------------------------------------------------------ 四方守・院長
describe('四方守・院長の 再戦と 5 にん れんせん', () => {
  it('クリアの まえは たたかわない', async () => {
    for (const r of SHIHO_REMATCHES.slice(0, 4)) {
      const f = fake({});
      await talkTo(f, r.map, r.npc);
      expect(f.battles).toEqual([]);
    }
  });
  it('5 にん ぜんぶに 勝つと、その 週だけ れんせん（フラグ mh_pg_gauntlet）', async () => {
    const f = fake(CLEAR, { day: 14 });
    for (const r of SHIHO_REMATCHES) await talkTo(f, r.map, r.npc);
    expect(f.battles).toEqual(SHIHO_REMATCHES.map((r) => shihoTrainerId(r.id)));
    for (const r of SHIHO_REMATCHES) {
      expect(f.flags[shihoFlag(r.id)]).toBe(true);
      expect(f.vars[shihoWeekVar(r.id)]).toBe(weekOf(14));
    }
    f.battles.length = 0;
    expect(await gauntlet(f.s)).toBe(true);
    expect(f.battles).toHaveLength(5);
    expect(f.flags[PG2.gauntlet]).toBe(true);
    expect(f.log.filter((l) => l === 'heal')).toEqual([]); // あいだで 回復 しない
    // おなじ 週は もう ない
    expect(await gauntlet(f.s)).toBe(false);
    // つぎの 週は また 5 にんに 勝って から
    f.day.v = 21;
    expect(await gauntlet(f.s)).toBe(false);
  });
});

// ------------------------------------------------------------ ケイ
describe('ケイの 毎週の 勝負', () => {
  it('クリアの あと だけ スミナワ ちずてんに いる', () => {
    const k = npcOf('motoi_suminawa', 'pg2_kei')!;
    expect(present(k, {})).toBe(false);
    expect(present(k, CLEAR)).toBe(true);
  });
  it('週に 1 回・週で 手持ちが かわる・勝つと 回数が ふえる', async () => {
    const f = fake(CLEAR, { day: 0 });
    f.vars.starter = 1;
    await talkTo(f, 'motoi_suminawa', 'pg2_kei');
    expect(f.battles).toEqual([keiWeeklyId(keiVariantOf(weekOf(0)), 1)]);
    expect(f.flags[PG2.keiWeekly]).toBe(true);
    expect(f.vars[PG2V.keiWins]).toBe(1);
    await talkTo(f, 'motoi_suminawa', 'pg2_kei');
    expect(f.battles).toHaveLength(1);
    f.day.v = 7;
    await talkTo(f, 'motoi_suminawa', 'pg2_kei');
    expect(f.battles[1]).toBe(keiWeeklyId(keiVariantOf(weekOf(7)), 1));
    expect(f.battles[1]).not.toBe(f.battles[0]);
  });
});

// ------------------------------------------------------------ 手合わせ所
describe('手合わせ所', () => {
  it('週ごとに 8 にんから ちがう 5 にん', () => {
    for (const fn of [dojoLineup, yotsuDojoLineup, noroshiDojoLineup]) {
      for (let w = 1; w < 10; w++) expect(new Set(fn(w)).size).toBe(5);
      expect(fn(1)).not.toEqual(fn(2));
    }
  });
  it('でし頭は 週で かわり、3 つの 手合わせ所で ちがう', () => {
    for (let w = 1; w < 20; w++) {
      const hs = [0, 3, 6].map((o) => headOfWeek(w, o));
      expect(new Set(hs).size).toBe(3);
      expect(headOfWeek(w, 0)).not.toBe(headOfWeek(w + 1, 0));
    }
  });
  const cfg = { master: 'しはん', weekVar: 'wk', lineup: dojoLineup, headOffset: 0, welcome: ['a', 'b'] as [string, string], clear: 'c', reward: ['good_capsule', 3] as [string, number] };
  it('5 にんと でし頭（クリアの まえは もとの 手持ち）', async () => {
    const f = fake({}, { day: 8 });
    await dojoRun(f.s, cfg);
    const w = weekOf(8);
    expect(f.battles).toEqual([...dojoLineup(w), headId(headOfWeek(w, 0))]);
    expect(f.vars.wk).toBe(w);
    expect(f.log).toContain('give:good_capsule:3');
    await dojoRun(f.s, cfg);
    expect(f.battles).toHaveLength(6);
  });
  it('クリアの あとは クリア後の 手持ち・負けたら おしまい', async () => {
    const f = fake(CLEAR, { day: 8, win: [true, true, false] });
    await dojoRun(f.s, cfg);
    expect(f.battles).toEqual(dojoLineup(weekOf(8)).slice(0, 3).map(pgId));
    expect(f.vars.wk ?? 0).toBe(0);
    for (const id of [...dojoLineup(1), headId('hishi')]) expect(TRAINERS[pgId(id)], id).toBeTruthy();
  });
  it('クリア後の 写しは いちばん うえの 段の 種', () => {
    const t = postgameCopy(DOJO_TRAINERS[0]);
    expect(t.tiers).toBeUndefined();
    expect(t.party.length).toBe(DOJO_TRAINERS[0].tiers![5].length);
  });
});

// ------------------------------------------------------------ ホシヨミ
type Pt = [number, number];
const key = (x: number, y: number) => `${x},${y}`;
function reach(m: MapData, def: MapDef, flags: Flags, env: WorldEnv, extraBlock?: Pt): Set<string> {
  const people = new Set<string>();
  for (const o of def.objects ?? []) if ((o.kind === 'npc' || o.kind === 'trainer') && present(o, flags, env)) people.add(key(o.x, o.y));
  if (extraBlock) people.add(key(...extraBlock));
  const open = (x: number, y: number) => x >= 0 && y >= 0 && x < m.w && y < m.h && !staticBlocked(m, x, y, flags) && !people.has(key(x, y));
  const starts: Pt[] = [...(def.warps ?? []).map((w): Pt => [w.x, w.y]), ...Object.values(def.entries ?? {}).map((e): Pt => [e.x, e.y])].filter(([x, y]) => open(x, y));
  const seen = new Set(starts.map(([x, y]) => key(x, y)));
  const q = [...starts];
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const nx = x + dx, ny = y + dy;
      if (!open(nx, ny) || seen.has(key(nx, ny))) continue;
      seen.add(key(nx, ny));
      q.push([nx, ny]);
    }
  }
  return seen;
}

describe('うろつく ホシヨミ', () => {
  const sv = (flags: Flags = CLEAR, vars: Record<string, number> = {}) => ({ flags: { ...flags }, vars: { ...vars } });

  it('場所は 日と 回数だけで きまる（おなじ なら おなじ）・回数で うつる', () => {
    let moved = 0;
    for (let d = 0; d < 60; d++) {
      expect(hoshiyomiSpotIndex(d, 0)).toBe(hoshiyomiSpotIndex(d, 0));
      const a = hoshiyomiSpotIndex(d, 0), b = hoshiyomiSpotIndex(d, 1);
      if (a !== null && b !== null && a !== b) moved++;
    }
    expect(moved).toBeGreaterThan(30);
    expect(dayHash(5)).toBe(dayHash(5));
  });

  it('はれた エリアだけ・ひとつも なければ いない', () => {
    for (let d = 0; d < 60; d++) {
      const i = hoshiyomiSpotIndex(d, 0);
      if (i !== null) expect(CLEAR_SKY).toContain(areaWeatherOn(HOSHI_SPOTS[i].area, d));
    }
    expect(hoshiyomiSpotIndex(3, 0, () => 'rain' as WeatherKind)).toBeNull();
    expect(hoshiyomiSpotIndex(3, 0, (a) => (a === 'isles' ? 'clear' : 'fog'))).toBe(HOSHI_SPOTS.findIndex((p) => p.area === 'isles'));
  });

  it('クリアの まえ・つかまえた あと・たおした 日は いない', () => {
    const d = [...Array(30).keys()].find((x) => hoshiyomiSpotIndex(x, 0) !== null)!;
    expect(hoshiyomiToday(sv({}), d)).toBeNull();
    expect(hoshiyomiToday(sv(), d)).not.toBeNull();
    expect(hoshiyomiToday(sv({ ...CLEAR, [PG2.hoshiyomiCaught]: true }), d)).toBeNull();
    expect(hoshiyomiActive(sv(CLEAR, { [PG2V.hoshiRest]: d + 1 }), d)).toBe(false);
    expect(hoshiyomiActive(sv(CLEAR, { [PG2V.hoshiRest]: d + 1 }), d + 1)).toBe(true);
    expect(hoshiyomiRumor(sv({}), d)).toBeNull();
    expect(hoshiyomiRumor(sv(), d)).toContain(hoshiyomiToday(sv(), d)!.name);
  });

  it('場所は エリアの マップ・通れる マス・ワープでない・道を ふさがない', () => {
    for (const [i, p] of HOSHI_SPOTS.entries()) {
      const def = map(p.map);
      expect(def.area, p.map).toBe(p.area);
      const m = parseMap(def);
      const flags = { ...CLEAR, [spotFlag(i)]: true };
      expect(staticBlocked(m, p.x, p.y, flags), `${p.map} (${p.x},${p.y})`).toBe(false);
      expect((def.warps ?? []).some((w) => w.x === p.x && w.y === p.y)).toBe(false);
      const env: WorldEnv = { time: 'night', weather: 'clear' };
      const o = npcOf(p.map, spotNpc(i))!;
      expect(present(o, flags, env)).toBe(true);
      expect(present(o, flags, { time: 'day', weather: 'clear' })).toBe(false);
      expect(present(o, flags, { time: 'night', weather: 'rain' })).toBe(false);
      // いない ときに とどく マスへ、いる ときも とどく（いる マス だけ のぞく）。まわりの マスにも とどく
      const off = reach(m, def, { ...CLEAR }, env);
      const onR = reach(m, def, flags, env);
      expect(off.has(key(p.x, p.y)), `${p.map}: とどかない 場所`).toBe(true);
      for (const k of off) if (k !== key(p.x, p.y)) expect(onR.has(k), `${p.map}: ${k} が ふさがれる`).toBe(true);
    }
  });

  it('さいしょの ターンに にげる（ねむって いれば にげない）', () => {
    const mk = (status: 'slp' | null) => {
      const foe = createMonster('hoshiyomi', 75);
      foe.status = status;
      if (status === 'slp') foe.sleep = 3;
      const b = new Battle({ player: [createMonster('kokeyama', 70)], enemy: [foe], kind: 'wild', playerName: 'テスト', wildFlee: true, rng: () => 0.5 });
      b.start();
      b.submit({ kind: 'move', slot: 0 });
      return b;
    };
    const a = mk(null);
    expect(a.result).toBe('flee');
    const b = mk('slp');
    expect(b.result).not.toBe('flee');
  });

  it('HP と 状態が のこる（たおれたら まんたんに もどる）', () => {
    const s = sv();
    const m = createMonster('hoshiyomi', 75);
    const max = maxHp(m);
    restoreHoshi(m, max, s);
    expect(m.hp).toBe(max);
    m.hp = 40;
    m.status = 'slp';
    m.sleep = 2;
    saveHoshi(m, max, s);
    const n = createMonster('hoshiyomi', 75);
    restoreHoshi(n, max, s);
    expect([n.hp, n.status, n.sleep]).toEqual([40, 'slp', 2]);
    n.status = 'par';
    saveHoshi(n, max, s);
    const p = createMonster('hoshiyomi', 75);
    restoreHoshi(p, max, s);
    expect([p.hp, p.status]).toEqual([40, 'par']);
    p.hp = 0;
    saveHoshi(p, max, s);
    const q = createMonster('hoshiyomi', 75);
    restoreHoshi(q, max, s);
    expect([q.hp, q.status]).toEqual([max, null]);
  });
});

// ------------------------------------------------------------ なぞなぞ・ウスズミ
const lines = (t: string) => t.split('\n');
describe('ニジミの なぞなぞ', () => {
  it('3 たく・あたりは 1 つ・2 行 まで', () => {
    expect(RIDDLES.length).toBeGreaterThanOrEqual(8);
    for (const r of RIDDLES) {
      expect(r.choices).toHaveLength(3);
      expect(new Set(r.choices).size).toBe(3);
      expect(r.answer >= 0 && r.answer < 3).toBe(true);
      expect(lines(r.q).length).toBeLessThanOrEqual(2);
      for (const l of lines(r.q)) expect(l.length, l).toBeLessThanOrEqual(24);
    }
    for (const [it] of [...RIDDLE_REWARDS, RIDDLE_BONUS]) expect(ITEMS[it], it).toBeTruthy();
  });
  it('日で えらぶ（おなじ 日は おなじ）・いろいろ でる', () => {
    const seen = new Set<number>();
    for (let d = 0; d < 100; d++) {
      expect(riddleOfDay(d)).toBe(riddleOfDay(d));
      seen.add(riddleOfDay(d));
    }
    expect(seen.size).toBeGreaterThan(RIDDLES.length / 2);
  });
  it('1 日 1 もん・あたると ほうび', async () => {
    const d = 11;
    const r = RIDDLES[riddleOfDay(d)];
    const f = fake(CLEAR, { day: d, choose: r.answer });
    await talkTo(f, 'yotsutsuji_market', 'pg2_nijimi');
    expect(f.vars[PG2V.riddleWins]).toBe(1);
    expect(f.log.some((l) => l.startsWith('give:'))).toBe(true);
    f.log.length = 0;
    await talkTo(f, 'yotsutsuji_market', 'pg2_nijimi');
    expect(f.log.some((l) => l.startsWith('give:'))).toBe(false);
    const g = fake(CLEAR, { day: d, choose: (r.answer + 1) % 3 });
    await talkTo(g, 'yotsutsuji_market', 'pg2_nijimi');
    expect(g.vars[PG2V.riddleWins] ?? 0).toBe(0);
  });
});

describe('霧守ウスズミの 依頼', () => {
  const qs: QuestDef[] = USUZUMI_QUESTS;
  it('4 つ（たたかい・とどけ・さがし・たんけん）・じゅんに ひらく', () => {
    expect(qs.map((q) => q.id)).toEqual([QPG.grunt, QPG.letter, QPG.lantern, QPG.survey]);
    expect(qs.map((q) => q.kind)).toEqual(['battle', 'deliver', 'fetch', 'explore']);
    expect(qs[0].unlock).toEqual({ flag: GAME_CLEAR });
    for (let i = 1; i < qs.length; i++) expect(qs[i].unlock).toEqual({ quest: qs[i - 1].id });
  });
  it('頼む 人・とどけ先・道具が ある', () => {
    for (const q of qs) {
      expect(npcOf(q.giver.map, q.giver.npc!), q.id).toBeTruthy();
      for (const [it] of [...(q.reward.items ?? []), ...(q.gives ?? []), ...(q.takes ?? [])]) expect(ITEMS[it], it).toBeTruthy();
      for (const st of q.steps) if (st.talk) expect(npcOf(st.talk.map, st.talk.npc), st.talk.npc).toBeTruthy();
      for (const l of [...(q.lines?.offer ?? []), ...(q.lines?.thanks ?? [])]) expect(lines(l).length).toBeLessThanOrEqual(2);
    }
  });
  it('ヨハクだんの ひとり・ランタン・しるべに とどく', () => {
    const night: WorldEnv = { time: 'day', weather: 'clear' };
    const check = (m: string, x: number, y: number) => {
      const def = map(m);
      const r = reach(parseMap(def), def, CLEAR, night, undefined);
      const near = [[x, y], [x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].some(([a, b]) => r.has(key(a, b)));
      expect(near, `${m} (${x},${y})`).toBe(true);
    };
    check(HOLDOUT_POS.map, HOLDOUT_POS.x, HOLDOUT_POS.y);
    check(LANTERN_POS.map, LANTERN_POS.x, LANTERN_POS.y);
    for (const p of YOHAKU_SPOTS) check(p.map, p.x, p.y);
  });
  it('しるべは 依頼の あいだ だけ たてられる', async () => {
    const p = YOHAKU_SPOTS[0];
    const o = (map(p.map).objects ?? []).find((x) => x.kind === 'decor' && x.x === p.x && x.y === p.y && x.hideIf === p.flag)!;
    const f = fake(CLEAR, { quests: {} });
    await (o as { script: Script }).script(f.s);
    expect(f.flags[p.flag]).toBeFalsy();
    const g = fake(CLEAR, { quests: { [QPG.survey]: 'active' } });
    await (o as { script: Script }).script(g.s);
    expect(g.flags[p.flag]).toBe(true);
  });
});
