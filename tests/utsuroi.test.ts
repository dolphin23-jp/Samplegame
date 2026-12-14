/**
 * うつろいの いせき（docs/v2/FEATURES.md §15。src/game/utsuroi.ts・src/world/mihate/utsuroi/）。
 * - 階の 形は シードと 階で きまる（なんど 作っても おなじ）
 * - どの 階も ぜんぶ つながり、かいだんに とどき、物や 着く 場所が かべに 埋まらない（たくさんの シードと 深さで）
 * - 休みの 部屋（5 階ごと）と 主（10 階ごと）
 * - もちこみ（レベル 50 の 写し）・げんちちょうたつ（借りた 1 匹）と、おわった あと ほんものの 手持ちが そのまま
 * - まけた ときの かけら（半分）・そとへ でた ときの かけら（ぜんぶ）・きろく・称号
 * - きょうの いせきの シード
 * - とちゅうの セーブと 読みこみ（階を id から 作りなおす）
 */
import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/data/items';
import { SPECIES } from '../src/data/species';
import { seededRng } from '../src/game/facility';
import { createMonster, type Monster } from '../src/game/monster';
import {
  currentFloorId, dailyBest, dailySeed, descend, endRun, EXCHANGE, exchangeList, floorEncounters, floorKind, floorMapId, generateFloor,
  getUtsuroi, isMasterFloor, isRestFloor, masterBeaten, MOTIKOMI, parseFloorId, RENTAL, rentalChoices, rentalMonster, RUINS_ONLY,
  shardsKept, SHARDS, solidCells, spendShards, START_BAG, startRun, TITLES, UTSUSHIMI_FLOOR, walkDistances, wildLevels,
  type FloorPlan, type Pt, type UtsuroiRule,
} from '../src/game/utsuroi';
import { parseMap, staticBlocked } from '../src/overworld/map';
import { migrate, newSave, type SaveData } from '../src/save/save';
import { NPC_SPRITES, TRAINER_SPRITES, DECOR } from '../src/world/assets';
import { getMapDef, hasMap } from '../src/world/maps';
import { MIHATE_MAPS } from '../src/world/mihate';
import { resolveFloor, trainerId, UT } from '../src/world/mihate/utsuroi/floor';
import { ISLE_SPOT, UTSUROI_ISLE } from '../src/world/mihate/utsuroi/isle';
import { TRAINERS } from '../src/world/trainers';

const RULES: UtsuroiRule[] = ['motikomi', 'genchi'];
const ISLE = { map: 'utsuroi_isle', x: ISLE_SPOT.x, y: ISLE_SPOT.y };
const WALK = new Set(['f', 'g', '"', '^']);

const mon = (species: string, level: number, item: string | null = null): Monster =>
  createMonster(species, level, { item, rng: seededRng(level * 7 + species.length), shinyChance: 0 });

/** クリアした あとの セーブ（手持ち 6 匹・ボックス・バッグ） */
function clearedSave(): SaveData {
  const s = newSave('mihate');
  s.flags.mh_game_clear = true;
  s.party = [mon('hanekoma', 72, 'leftovers'), mon('piichiku', 68), mon('kayane', 75), mon('ichimatsu', 61), mon('kiriga', 55), mon('tekage', 49)];
  s.party[3].hp = 3;
  s.boxes[0].push(mon('moyamushi', 30));
  s.bag = { drop_l: 7, capsule: 20, sokuzucho: 1 };
  s.respawn = { map: 'mitsuke', x: 10, y: 10 };
  s.repel = 40;
  return s;
}

const snapshot = (s: SaveData) => JSON.stringify({ party: s.party, boxes: s.boxes, respawn: s.respawn, repel: s.repel });

const k = (p: Pt, w: number) => p.y * w + p.x;
const around = (p: Pt): Pt[] => [{ x: p.x + 1, y: p.y }, { x: p.x - 1, y: p.y }, { x: p.x, y: p.y + 1 }, { x: p.x, y: p.y - 1 }];

/** 階の つながりを しらべる（もんだいの 一覧を かえす。空なら よい） */
function floorProblems(plan: FloorPlan, label: string): string[] {
  const out: string[] = [];
  const { w, h, rows } = plan;
  if (rows.length !== h || rows.some((r) => r.length !== w)) out.push(`${label}: 行の 大きさ`);
  if (w < 24 || w > 40 || h < 18 || h > 40) out.push(`${label}: 大きさ ${w}x${h}`);
  const at = (p: Pt) => rows[p.y]?.[p.x] ?? 'X';
  if (!WALK.has(at(plan.start)) || at(plan.start) === '^') out.push(`${label}: 着く 場所が ${at(plan.start)}`);
  if (at(plan.stairs) !== '^') out.push(`${label}: かいだんが ない`);
  const objs: Pt[] = [...plan.items, ...plan.shards, ...plan.trainers, ...plan.props];
  for (const p of [plan.fossil, plan.spring, plan.exit, plan.box, plan.master]) if (p) objs.push(p);
  for (const p of objs) {
    if (!WALK.has(at(p)) || at(p) === '^') out.push(`${label}: (${p.x},${p.y}) の 物が ${at(p)} の 上`);
    if (p.x === plan.start.x && p.y === plan.start.y) out.push(`${label}: 着く 場所に 物`);
  }
  // しらべびとが 見る 線の 上を 歩いて きても、主が いても、ほかの マスに みな とどく
  const trainerSpots: Pt[][] = plan.trainers.map((t) => {
    const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[t.facing];
    return Array.from({ length: t.sight }, (_, s) => ({ x: t.x + d[0] * s, y: t.y + d[1] * s }));
  });
  const variants: Set<number>[] = [solidCells(plan, true)];
  plan.trainers.forEach((t, i) => {
    for (const p of trainerSpots[i].slice(1)) {
      const b = solidCells(plan, true);
      b.delete(k(t, w));
      b.add(k(p, w));
      variants.push(b);
    }
  });
  for (const blocked of variants) {
    const dist = walkDistances(rows, plan.start, blocked);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const c = rows[y][x];
        if (!WALK.has(c) || blocked.has(y * w + x)) continue;
        // 主の 階の かいだん（くぼみ）は 主が どく まで とどかない
        if (plan.master && x === plan.stairs.x && y === plan.stairs.y) continue;
        if (dist[y * w + x] < 0) out.push(`${label}: (${x},${y}) に とどかない`);
      }
    }
    // 物の となりには 立てる（しらべられる・話しかけられる）
    for (const p of objs) if (!around(p).some((q) => dist[k(q, w)] >= 0)) out.push(`${label}: (${p.x},${p.y}) の 物に 近づけない`);
  }
  // 主が どけば かいだんに とどく
  const open = walkDistances(rows, plan.start, solidCells(plan, false));
  if (open[k(plan.stairs, w)] < 0) out.push(`${label}: かいだんに とどかない`);
  return [...new Set(out)];
}

describe('うつろいの いせき: 階の 形', () => {
  it('おなじ シード・階・ルールなら いつも おなじ 形（ちがう シードなら ちがう）', () => {
    for (const rule of RULES) {
      for (const f of [1, 2, 5, 7, 10, 23, 40]) {
        const a = generateFloor(12345, f, rule);
        const b = generateFloor(12345, f, rule);
        expect(JSON.stringify(a)).toBe(JSON.stringify(b));
      }
    }
    expect(generateFloor(1, 3, 'motikomi').rows).not.toEqual(generateFloor(2, 3, 'motikomi').rows);
    expect(generateFloor(1, 3, 'motikomi').rows).not.toEqual(generateFloor(1, 4, 'motikomi').rows);
    // 階の 形は ルールに よらない（出る レベルだけ ちがう）
    expect(generateFloor(77, 6, 'motikomi').rows).toEqual(generateFloor(77, 6, 'genchi').rows);
  });

  it('どの 階も ぜんぶ つながり、かいだんに とどき、物や 着く 場所は 歩ける マスの 上', () => {
    const problems: string[] = [];
    let n = 0;
    for (let seed = 0; seed < 90; seed++) {
      for (let f = 1; f <= 32; f++) {
        const rule = RULES[(seed + f) % 2];
        problems.push(...floorProblems(generateFloor(seed * 7919 + 13, f, rule), `seed ${seed} f${f} ${rule}`));
        n++;
      }
    }
    for (const f of [57, 60, 99, 100, 150]) problems.push(...floorProblems(generateFloor(424242, f, 'motikomi'), `deep f${f}`));
    expect(n).toBeGreaterThan(2000);
    expect(problems.slice(0, 20)).toEqual([]);
  }, 60_000);

  it('ゲームの マップに しても（当たり判定と 人で）かいだんと 物に とどく', () => {
    for (let seed = 1; seed <= 25; seed++) {
      for (const f of [1, 4, 5, 9, 10, 13, 20]) {
        const rule = RULES[seed % 2];
        const id = floorMapId(rule, seed * 1009, f);
        const r = resolveFloor(id)!;
        expect(r.map.id).toBe(id);
        const m = parseMap(r.map);
        const people = new Set((r.map.objects ?? []).filter((o) => o.kind === 'npc' || o.kind === 'trainer').map((o) => o.y * m.w + o.x));
        const start = r.map.entries!.start;
        const seen = new Set([start.y * m.w + start.x]);
        const q: Pt[] = [start];
        while (q.length) {
          const p = q.shift()!;
          for (const n of around(p)) {
            const key = n.y * m.w + n.x;
            if (seen.has(key) || people.has(key) || staticBlocked(m, n.x, n.y, {})) continue;
            seen.add(key);
            q.push(n);
          }
        }
        expect(staticBlocked(m, start.x, start.y, {}), `${id} start`).toBe(false);
        const st = r.plan.stairs;
        if (r.plan.master) expect(around(st).some((n) => n.x === r.plan.master!.x && n.y === r.plan.master!.y && around(n).some((q2) => seen.has(q2.y * m.w + q2.x)))).toBe(true);
        else expect(seen.has(st.y * m.w + st.x), `${id} stairs`).toBe(true);
      }
    }
  });

  it('階の 絵・人・道具・トレーナーは あるもの', () => {
    const npc = new Set<string>(NPC_SPRITES);
    const trainerArt = new Set<string>(TRAINER_SPRITES);
    const decor = new Set<string>(DECOR);
    for (let f = 1; f <= 30; f++) {
      for (const rule of RULES) {
        const r = resolveFloor(floorMapId(rule, 99, f))!;
        expect(r.map.bgm).toBe('mh_mystery');
        expect(r.map.theme).toBe('ruins');
        for (const o of r.map.objects ?? []) {
          if (o.kind === 'decor') expect(decor.has(o.sprite), o.sprite).toBe(true);
          if (o.kind === 'item') expect(ITEMS[o.item], o.item).toBeTruthy();
          if (o.kind === 'trainer') expect(npc.has(o.sprite), o.sprite).toBe(true);
          if (o.kind === 'npc') expect(SPECIES[o.sprite.replace('mon:', '')], o.sprite).toBeTruthy();
          for (const fl of [o.showIf, o.hideIf]) if (fl) expect(fl.startsWith('ut_'), fl).toBe(true);
          if (o.kind === 'item') expect(o.flag.startsWith('ut_')).toBe(true);
        }
        for (const t of r.trainers) {
          expect(trainerArt.has(t.sprite), t.sprite).toBe(true);
          expect(t.id.startsWith('utsuroi_')).toBe(true);
          for (const p of t.party) expect(SPECIES[p.species], p.species).toBeTruthy();
        }
        for (const e of r.map.encounters?.grass ?? []) expect(SPECIES[e.species], e.species).toBeTruthy();
      }
    }
  });
});

describe('うつろいの いせき: 休みの 部屋と 主', () => {
  it('5 階ごとに 休みの 部屋、10 階ごとに 主', () => {
    expect([1, 2, 3, 4, 5, 6, 9, 10, 15, 20, 25, 30].map(floorKind))
      .toEqual(['normal', 'normal', 'normal', 'normal', 'rest', 'normal', 'normal', 'master', 'rest', 'master', 'rest', 'master']);
    for (let f = 1; f <= 60; f++) {
      expect(isRestFloor(f)).toBe(f % 5 === 0);
      expect(isMasterFloor(f)).toBe(f % 10 === 0);
    }
  });

  it('休みの 階: いずみ・そとへ でる いし・かいだん（しらべびと・野生は いない）', () => {
    for (const f of [5, 15, 25, 35]) {
      for (const rule of RULES) {
        const p = generateFloor(31337, f, rule);
        expect(p.kind).toBe('rest');
        expect(p.spring && p.exit).toBeTruthy();
        expect(!!p.box).toBe(rule === 'genchi');
        expect(p.trainers).toEqual([]);
        expect(p.master).toBeNull();
        const def = resolveFloor(floorMapId(rule, 31337, f))!.map;
        expect(def.encounters).toBeUndefined();
        // いずみと いしは いつも 出ている
        expect((def.objects ?? []).filter((o) => o.kind === 'decor' && (o.sprite === 'light_spring' || o.sprite === 'rune_stone') && !o.showIf)).toHaveLength(2);
      }
    }
  });

  it('主の 階: かいだんの まえに 主。しずめると いずみと そとへの いし', () => {
    for (let seed = 0; seed < 300; seed++) {
      for (const f of [10, 20, 30, 50]) {
        const p = generateFloor(seed, f, RULES[seed % 2]);
        expect(p.kind).toBe('master');
        expect(p.master, `seed ${seed} f${f}`).toBeTruthy();
        expect(p.spring && p.exit, `seed ${seed} f${f}`).toBeTruthy();
        expect(Math.abs(p.master!.x - p.stairs.x) + Math.abs(p.master!.y - p.stairs.y)).toBe(1);
        expect(SPECIES[p.master!.species]).toBeTruthy();
        expect(p.master!.level).toBeGreaterThan(wildLevels(RULES[seed % 2], f)[1]);
        const def = resolveFloor(floorMapId(RULES[seed % 2], seed, f))!.map;
        for (const o of def.objects ?? []) if (o.kind === 'decor' && (o.sprite === 'light_spring' || o.sprite === 'rune_stone')) expect(o.showIf).toBe(UT.master);
      }
    }
  });

  it('野生は 深いほど 強い。遺跡だけの 種族が まれに 出る（ウツシミは 深い 階から）', () => {
    for (const rule of RULES) {
      let last = 0;
      for (let f = 1; f <= 40; f++) {
        const [lo, hi] = wildLevels(rule, f);
        expect(lo).toBeGreaterThanOrEqual(last);
        expect(hi).toBeLessThanOrEqual(100);
        last = lo;
        const enc = floorEncounters(5, f, rule);
        expect(enc.length).toBeGreaterThanOrEqual(6);
        expect(enc.some((e) => (RUINS_ONLY as readonly string[]).includes(e.species))).toBe(true);
        expect(enc.some((e) => e.species === 'utsushimi')).toBe(f >= UTSUSHIMI_FLOOR);
        for (const e of enc) expect(e.min).toBeGreaterThanOrEqual(lo);
      }
      expect(wildLevels(rule, 30)[0]).toBeGreaterThan(wildLevels(rule, 1)[0]);
    }
    expect(wildLevels('motikomi', 1)[0]).toBeGreaterThanOrEqual(40);
    expect(wildLevels('genchi', 1)[1]).toBeLessThanOrEqual(RENTAL.level + 2);
  });
});

describe('うつろいの いせき: ルール', () => {
  it('もちこみ: レベル 50 の 写しで はいり、ほんものの 手持ち・ボックス・バッグは しまわれ、でたら そのまま もどる', () => {
    const s = clearedSave();
    const before = snapshot(s);
    const bag = { ...s.bag };
    const real = s.party;
    const picked = [real[0], real[2], real[5]];
    startRun(s, { rule: 'motikomi', mode: 'free', seed: 9, team: picked, respawn: ISLE });
    expect(s.party.map((m) => m.species)).toEqual(['hanekoma', 'kayane', 'tekage']);
    expect(s.party.every((m) => m.level === MOTIKOMI.level)).toBe(true);
    expect(s.party.every((m, i) => m !== picked[i] && m.uid === picked[i].uid)).toBe(true);
    expect(s.boxes.every((b) => b.length === 0)).toBe(true);
    expect(s.bag).toEqual(START_BAG.motikomi);
    expect(s.respawn).toEqual(ISLE);
    expect(s.repel).toBe(0);
    // 探検の あいだ 写しが たたかって 経験値・ひんし・つかまえた なかま
    s.party[0].level = 58;
    s.party[1].hp = 0;
    s.party.push(mon('kokeshin', 50));
    s.boxes[0].push(mon('minawa', 50));
    s.bag.drop_m = 0;
    const r = endRun(s, 'exit')!;
    expect(r.reason).toBe('exit');
    expect(s.party).toBe(real);
    expect(snapshot(s)).toBe(before);
    expect(s.bag).toEqual(bag);
    expect(getUtsuroi(s).run).toBeNull();
  });

  it('もちこみ: 3〜6 匹だけ', () => {
    const s = clearedSave();
    expect(() => startRun(s, { rule: 'motikomi', mode: 'free', seed: 1, team: s.party.slice(0, 2), respawn: ISLE })).toThrow();
    startRun(s, { rule: 'motikomi', mode: 'free', seed: 1, team: s.party.slice(0, 6), respawn: ISLE });
    expect(s.party).toHaveLength(6);
    expect(() => startRun(s, { rule: 'motikomi', mode: 'free', seed: 1, team: s.party.slice(0, 3), respawn: ISLE })).toThrow();
  });

  it('げんちちょうたつ: シードで きまる 3 匹から 借りた 1 匹で はいり、つかまえた なかまも でたら 返す', () => {
    const a = rentalChoices(dailySeed(100));
    expect(a).toEqual(rentalChoices(dailySeed(100)));
    expect(a).toHaveLength(RENTAL.choices);
    expect(new Set(a).size).toBe(a.length);
    for (const id of a) {
      expect(SPECIES[id].prevo).toBeFalsy();
      expect((SPECIES[id].evo ?? []).length).toBeGreaterThan(0);
    }
    const s = clearedSave();
    const before = snapshot(s);
    const rental = rentalMonster(a[0], seededRng(3));
    expect(rental.level).toBe(RENTAL.level);
    startRun(s, { rule: 'genchi', mode: 'daily', seed: dailySeed(100), day: 100, team: [rental], respawn: ISLE });
    expect(s.party).toHaveLength(1);
    expect(s.party[0].species).toBe(a[0]);
    expect(s.bag).toEqual(START_BAG.genchi);
    // つかまえた（手持ちと、いっぱいなら ボックス）
    for (let i = 0; i < 7; i++) s.party.length < 6 ? s.party.push(mon('kokeshin', 12)) : s.boxes[0].push(mon('kokeshin', 12));
    endRun(s, 'lose');
    expect(snapshot(s)).toBe(before);
    expect(s.party.some((m) => m.species === a[0] && m.level === RENTAL.level)).toBe(false);
  });

  it('探検中に もう 1 つ はじめられない・探検して いないのに おえても なにも おきない', () => {
    const s = clearedSave();
    expect(endRun(s, 'exit')).toBeNull();
    startRun(s, { rule: 'genchi', mode: 'free', seed: 1, team: [rentalMonster('kokeshin')], respawn: ISLE });
    expect(() => startRun(s, { rule: 'genchi', mode: 'free', seed: 2, team: [rentalMonster('kokeshin')], respawn: ISLE })).toThrow();
  });
});

describe('うつろいの いせき: ごほうび・きろく', () => {
  it('まけたら かけらは 半分（切り上げ）、そとへ でたら ぜんぶ。深さの きろくと 回数', () => {
    expect(shardsKept(11, 'lose')).toBe(6);
    expect(shardsKept(11, 'exit')).toBe(11);
    expect(shardsKept(0, 'lose')).toBe(0);
    const s = clearedSave();
    startRun(s, { rule: 'motikomi', mode: 'free', seed: 4, team: s.party.slice(0, 3), respawn: ISLE });
    let gained = 0;
    for (let i = 0; i < 6; i++) gained += descend(s, i === 2 ? 1 : 0).gained;
    const run = getUtsuroi(s).run!;
    expect(run.floor).toBe(7);
    let want = SHARDS.trainer;
    for (let f = 2; f <= 7; f++) want += SHARDS.floor(f);
    expect(gained).toBe(want);
    expect(run.shards).toBe(want);
    const r = endRun(s, 'lose', 2)!;
    const total = want + 2 * SHARDS.trainer;
    expect(r.shards).toBe(total);
    expect(r.kept).toBe(Math.ceil(total / 2));
    const u = getUtsuroi(s);
    expect(u.shards).toBe(r.kept);
    expect(u.records.motikomi).toEqual({ best: 7, runs: 1 });
    expect(u.records.genchi.best).toBe(0);
    expect(u.last).toMatchObject({ reason: 'lose', floor: 7, kept: r.kept });
    // そとへ でた（主も しずめた）
    startRun(s, { rule: 'motikomi', mode: 'free', seed: 5, team: s.party.slice(0, 3), respawn: ISLE });
    for (let i = 0; i < 9; i++) descend(s);
    const run2 = getUtsuroi(s).run!;
    expect(run2.floor).toBe(10);
    expect(masterBeaten(run2)).toBe(SHARDS.master(10));
    const r2 = endRun(s, 'exit')!;
    expect(r2.kept).toBe(r2.shards);
    expect(r2.newBest).toBe(true);
    expect(r2.newTitles).toEqual([TITLES[0].title]);
    expect(s.title).toBe(TITLES[0].title);
    expect(getUtsuroi(s).records.motikomi).toEqual({ best: 10, runs: 2 });
    expect(getUtsuroi(s).shards).toBe(r.kept + r2.kept);
  });

  it('みつけた かせきは まけても もちかえる。階の フラグは けす', () => {
    const s = clearedSave();
    startRun(s, { rule: 'genchi', mode: 'free', seed: 8, team: [rentalMonster('kokeshin')], respawn: ISLE });
    getUtsuroi(s).run!.finds.fang_fossil = 1;
    s.flags[UT.master] = true;
    s.flags[`trainer_${trainerId(currentFloorId(getUtsuroi(s).run!), 0)}`] = true;
    s.flags.mh_game_clear = true;
    endRun(s, 'lose');
    expect(s.bag.fang_fossil).toBe(1);
    expect(s.bag.drop_l).toBe(7);
    expect(Object.keys(s.flags).filter((f) => f.startsWith('ut_') || f.startsWith('trainer_utsuroi_'))).toEqual([]);
    expect(s.flags.mh_game_clear).toBe(true);
  });

  it('こうかん: 深さで しなが ふえる・かけらが たりなければ つかえない', () => {
    const s = clearedSave();
    expect(exchangeList(s).every((e) => !e.needBest)).toBe(true);
    getUtsuroi(s).records.genchi.best = 20;
    expect(exchangeList(s)).toHaveLength(EXCHANGE.length);
    for (const e of EXCHANGE) expect(e.kind === 'mon' ? SPECIES[e.id] : ITEMS[e.id], e.id).toBeTruthy();
    expect(spendShards(s, 1)).toBe(false);
    getUtsuroi(s).shards = 10;
    expect(spendShards(s, 6)).toBe(true);
    expect(getUtsuroi(s).shards).toBe(4);
  });
});

describe('うつろいの いせき: きょうの いせき', () => {
  it('日で きまる シード（おなじ 日は おなじ 形・ちがう 日は ちがう 形）', () => {
    expect(dailySeed(20000)).toBe(dailySeed(20000));
    expect(dailySeed(20000)).not.toBe(dailySeed(20001));
    const a = generateFloor(dailySeed(20000), 3, 'genchi');
    expect(generateFloor(dailySeed(20000), 3, 'genchi').rows).toEqual(a.rows);
    expect(generateFloor(dailySeed(20001), 3, 'genchi').rows).not.toEqual(a.rows);
  });

  it('きょうの きろくは ルールごと・日ごと', () => {
    const s = clearedSave();
    startRun(s, { rule: 'genchi', mode: 'daily', seed: dailySeed(300), day: 300, team: [rentalMonster('kokeshin')], respawn: ISLE });
    descend(s);
    descend(s);
    endRun(s, 'lose');
    expect(dailyBest(s, 300, 'genchi')).toBe(3);
    expect(dailyBest(s, 300, 'motikomi')).toBe(0);
    expect(dailyBest(s, 301, 'genchi')).toBe(0);
    // ちがう 日の 探検で 日の きろくは あたらしく
    startRun(s, { rule: 'genchi', mode: 'daily', seed: dailySeed(301), day: 301, team: [rentalMonster('kokeshin')], respawn: ISLE });
    endRun(s, 'exit');
    expect(dailyBest(s, 301, 'genchi')).toBe(1);
    expect(dailyBest(s, 300, 'genchi')).toBe(0);
    // うつろう いせき（free）は きょうの きろくに 入れない
    startRun(s, { rule: 'motikomi', mode: 'free', seed: 7, team: s.party.slice(0, 3), respawn: ISLE });
    for (let i = 0; i < 4; i++) descend(s);
    endRun(s, 'exit');
    expect(dailyBest(s, 301, 'motikomi')).toBe(0);
    expect(getUtsuroi(s).records.motikomi.best).toBe(5);
  });

  it('階の id は ルール・シード・階から 作り、読みなおせる', () => {
    for (const rule of RULES) {
      for (const seed of [0, 1, 0xffffffff, dailySeed(12345)]) {
        const id = floorMapId(rule, seed, 17);
        expect(parseFloorId(id)).toEqual({ rule, seed: seed >>> 0, floor: 17 });
      }
    }
    expect(parseFloorId('utsuroi_isle')).toBeNull();
    expect(parseFloorId('utsuroi_m1_0')).toBeNull();
    expect(MIHATE_MAPS.some((m) => parseFloorId(m.id))).toBe(false);
  });
});

describe('うつろいの いせき: セーブ', () => {
  it('とちゅうで セーブして 読みこむと、おなじ 階・おなじ 形から つづき、おわれば ほんものの 手持ちが もどる', () => {
    const s = clearedSave();
    const before = snapshot(s);
    startRun(s, { rule: 'motikomi', mode: 'daily', seed: dailySeed(55), day: 55, team: s.party.slice(1, 5), respawn: ISLE });
    descend(s);
    descend(s);
    const run = getUtsuroi(s).run!;
    const id = currentFloorId(run);
    const plan = resolveFloor(id)!.plan;
    s.player = { map: id, x: plan.start.x, y: plan.start.y, facing: 'down' };
    s.flags[UT.item(0)] = true;
    s.party[0].hp = 1;
    const loaded = migrate(JSON.parse(JSON.stringify(s)));
    const u = getUtsuroi(loaded);
    expect(u.run).toBeTruthy();
    expect(u.run!.floor).toBe(3);
    expect(u.run!.shards).toBe(run.shards);
    expect(currentFloorId(u.run!)).toBe(loaded.player.map);
    expect(loaded.flags[UT.item(0)]).toBe(true);
    expect(loaded.party[0].hp).toBe(1);
    // 階は id から 作りなおせる（トレーナーも 足される）
    expect(hasMap(loaded.player.map)).toBe(true);
    const def = getMapDef(loaded.player.map);
    expect(def.id).toBe(id);
    expect(def.rows).toEqual(plan.rows);
    for (let t = 0; t < plan.trainers.length; t++) expect(TRAINERS[trainerId(id, t)]).toBeTruthy();
    endRun(loaded, 'exit');
    expect(snapshot(loaded)).toBe(before);
    expect(getUtsuroi(loaded).records.motikomi.best).toBe(3);
  });

  it('古い セーブ（utsuroi なし）・こわれた 項目も 読める', () => {
    const old = migrate({ version: 3, campaign: 'mihate', flags: { mh_game_clear: true } });
    expect(old.utsuroi).toBeUndefined();
    const u = getUtsuroi(old);
    expect(u).toMatchObject({ v: 1, shards: 0, run: null, titles: [] });
    expect(old.utsuroi).toBe(u);
    const broken = migrate({ version: 3, campaign: 'mihate', utsuroi: { shards: -3, records: { genchi: { best: 4 } }, run: { rule: 'nope' }, daily: 5 } });
    const b = getUtsuroi(broken);
    expect(b.shards).toBe(0);
    expect(b.records.genchi).toEqual({ best: 4, runs: 0 });
    expect(b.records.motikomi).toEqual({ best: 0, runs: 0 });
    expect(b.run).toBeNull();
    expect(b.daily).toBeNull();
  });

  it('うつろいじま: もどる 場所は 歩ける・クリアまで ミシラズの うみが おしもどす', () => {
    const m = parseMap(UTSUROI_ISLE);
    for (const e of Object.values(UTSUROI_ISLE.entries!)) expect(staticBlocked(m, e.x, e.y, {})).toBe(false);
    expect(UTSUROI_ISLE.entries!.from_ruins).toMatchObject({ x: ISLE_SPOT.x, y: ISLE_SPOT.y });
    expect(MIHATE_MAPS.filter((d) => d.id === 'utsuroi_isle')).toHaveLength(1);
    for (const id of ['ut_desk', 'ut_guide', 'ut_trader']) expect(UTSUROI_ISLE.objects!.some((o) => o.kind === 'npc' && o.id === id)).toBe(true);
  });
});
