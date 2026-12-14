/**
 * タマゴと あずかりや・大量発生と れんさ・しらべの 段階（docs/v2/FEATURES.md §7〜9）
 */
import { describe, expect, it } from 'vitest';
import { Battle } from '../src/battle/engine/battle';
import { SPECIES } from '../src/data/species';
import {
  canBreed, daycareStep, deposit, depositProblem, EGG_CHECK_STEPS, eggGroupsOf, eggStep, ensureDaycare, hatchEgg, hatchStepsFor,
  LEGENDS, makeEgg, NATURE_CHARM, receiveEgg, withdraw, withdrawFee,
} from '../src/game/daycare';
import { breakChain, chainCatch, chainEncounter, chainMultiplier, SHINY_BASE, SHINY_CHARM, shinyChance } from '../src/game/chain';
import { createMonster, displayName, isFainted } from '../src/game/monster';
import {
  bumpResearch, levelForPoints, noteSeen, pendingResearchRewards, RESEARCH_LEVELS, RESEARCH_MAX, RESEARCH_REWARDS,
  researchLevel, researchOf, researchPoints, totalResearchLevel,
} from '../src/game/research';
import { aliveCount, firstAlive } from '../src/game/state';
import { rollWildItem, wildItemOf } from '../src/game/wildItems';
import { migrate, newSave } from '../src/save/save';
import { habitatOf, habitatSummary } from '../src/world/habitat';
import { dailyOutbreaks, OUTBREAK_MIN_BADGES, outbreakCandidates, rollOutbreak, todaysOutbreaks } from '../src/world/outbreaks';
import { MIHATE_AREAS, MIHATE_MAPS } from '../src/world/mihate';

function seeded(seed = 1): () => number {
  let h = seed >>> 0;
  return () => {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    return h / 4294967296;
  };
}

/** いつも おなじ 値 */
const fixed = (v: number) => () => v;

function eggOf(species = 'urinbo') {
  const a = createMonster(species, 20);
  const b = createMonster(species, 20);
  return makeEgg(a, b, { rng: seeded(7) });
}

describe('タマゴは たたかわない', () => {
  it('タマゴは ひんしと おなじ あつかい（名前は タマゴ）', () => {
    const egg = eggOf();
    expect(egg.egg!.steps).toBeGreaterThan(0);
    expect(egg.hp).toBeGreaterThan(0);
    expect(isFainted(egg)).toBe(true);
    expect(displayName(egg)).toBe('タマゴ');
  });

  it('先頭が タマゴでも 場に でるのは うしろの モンスター', () => {
    const egg = eggOf();
    const mon = createMonster('hikoro', 20);
    const b = new Battle({ player: [egg, mon], enemy: [createMonster('urinbo', 5)], kind: 'wild', playerName: 'テスト', rng: seeded(3) });
    b.start();
    expect(b.player.mon).toBe(mon);
  });

  it('のこりが タマゴだけなら 全滅', () => {
    const s = newSave('mihate');
    const mon = createMonster('hikoro', 10);
    s.party = [eggOf(), mon];
    expect(aliveCount(s)).toBe(1);
    expect(firstAlive(s)).toBe(1);
    mon.hp = 0;
    expect(aliveCount(s)).toBe(0);
    expect(firstAlive(s)).toBe(-1);
  });
});

describe('タマゴグループ', () => {
  it('伝説・幻は つくれない', () => {
    for (const id of LEGENDS) {
      if (!SPECIES[id]) continue;
      expect(eggGroupsOf(SPECIES[id]), id).toEqual(['none']);
    }
    const legend = [...LEGENDS].find((id) => SPECIES[id])!;
    expect(canBreed(createMonster(legend, 50), createMonster(legend, 50))).toBe(false);
  });

  it('おなじ グループが 1 つ あれば つくれる・なければ つくれない', () => {
    const ids = Object.keys(SPECIES).filter((id) => !LEGENDS.has(id));
    const g = (id: string) => eggGroupsOf(SPECIES[id]);
    const a = ids[0];
    const same = ids.find((id) => id !== a && g(id).some((x) => g(a).includes(x)))!;
    const other = ids.find((id) => !g(id).some((x) => g(a).includes(x)) && !g(id).includes('none'))!;
    expect(canBreed(createMonster(a, 20), createMonster(same, 20))).toBe(true);
    expect(canBreed(createMonster(a, 20), createMonster(other, 20))).toBe(false);
  });

  it('タマゴどうしは つくれない', () => {
    expect(canBreed(eggOf(), createMonster('urinbo', 20))).toBe(false);
  });
});

describe('うけつぐ もの', () => {
  it('種族は 1 匹目の いちばん 前の 進化前', () => {
    const evolved = Object.values(SPECIES).find((s) => s.prevo && SPECIES[s.prevo] && !LEGENDS.has(s.id))!;
    const egg = makeEgg(createMonster(evolved.id, 40), createMonster(evolved.id, 40), { rng: seeded(1) });
    expect(SPECIES[egg.species].prevo ?? null).toBeNull();
    expect(egg.level).toBe(1);
    expect(egg.egg!.steps).toBe(hatchStepsFor(egg.species));
  });

  it('かわらずのおまもりを もった 親の 性格', () => {
    const a = createMonster('urinbo', 20);
    const b = createMonster('urinbo', 20);
    a.nature = 'brave';
    b.nature = 'timid';
    b.item = NATURE_CHARM;
    for (let seed = 1; seed < 20; seed++) expect(makeEgg(a, b, { rng: seeded(seed) }).nature).toBe('timid');
  });

  it('隠れ特性は 6 わりで うけつぐ（1 匹目の 特性）', () => {
    const sp = Object.values(SPECIES).find((s) => s.hidden && s.abilities.length && !LEGENDS.has(s.id) && !s.prevo)!;
    const a = createMonster(sp.id, 20, { hidden: true });
    const b = createMonster(sp.id, 20);
    expect(a.ability).toBe(sp.hidden);
    expect(makeEgg(a, b, { rng: fixed(0.1) }).ability).toBe(sp.hidden);
    const no = makeEgg(a, b, { rng: fixed(0.9) });
    expect(no.ability).not.toBe(sp.hidden);
    expect(no.hiddenAbility).toBeFalsy();
  });

  it('親が しっている タマゴ技を おぼえて うまれる', () => {
    const sp = SPECIES.urinbo;
    expect(sp.eggMoves?.length).toBeGreaterThan(0);
    const em = sp.eggMoves![0];
    const a = createMonster('urinbo', 20);
    const b = createMonster('urinbo', 20);
    b.moves[0] = { id: em, pp: 5 } as never;
    const egg = makeEgg(a, b, { rng: seeded(2) });
    expect(egg.moves.map((m) => m.id)).toContain(em);
    const plain = makeEgg(createMonster('urinbo', 20), createMonster('urinbo', 20), { rng: seeded(2) });
    expect(plain.moves.map((m) => m.id)).not.toContain(em);
  });

  it('ミハテの 最初の 3 匹には タマゴ技が ある', () => {
    for (const id of ['mebaku', 'hikoro', 'hariko']) expect(SPECIES[id].eggMoves?.length, id).toBeGreaterThan(0);
  });
});

describe('あずかりや', () => {
  function withTwo() {
    const s = newSave('mihate');
    s.party = [createMonster('hikoro', 20), createMonster('urinbo', 10), createMonster('urinbo', 12)];
    expect(deposit(s, 1)).not.toBeNull();
    expect(deposit(s, 1)).not.toBeNull();
    return s;
  }

  it('2 匹まで。さいごの 1 匹は あずけられない', () => {
    const s = withTwo();
    expect(ensureDaycare(s).mons.length).toBe(2);
    expect(s.party.length).toBe(1);
    expect(depositProblem(s, 0)).not.toBeNull();
  });

  it('あるくと 経験値。256 歩ごとに タマゴの 判定', () => {
    const s = withTwo();
    const exp0 = s.daycare!.mons[0].exp;
    for (let i = 0; i < EGG_CHECK_STEPS - 1; i++) expect(daycareStep(s, fixed(0))).toBe(false);
    expect(s.daycare!.mons[0].exp).toBe(exp0 + EGG_CHECK_STEPS - 1);
    expect(daycareStep(s, fixed(0))).toBe(true);
    expect(s.daycare!.egg).toBe(true);
    // できている あいだは もう 判定しない
    for (let i = 0; i < EGG_CHECK_STEPS; i++) expect(daycareStep(s, fixed(0))).toBe(false);
  });

  it('タマゴを うけとる（手持ちが いっぱいなら ボックス）', () => {
    const s = withTwo();
    s.daycare!.egg = true;
    const r = receiveEgg(s, { rng: seeded(4) })!;
    expect(r.where).toBe('party');
    expect(s.party[1].egg).toBeTruthy();
    expect(s.daycare!.egg).toBe(false);
    // 図鑑には まだ のせない
    expect(s.caught).not.toContain('urinbo');
    while (s.party.length < 6) s.party.push(createMonster('hikoro', 5));
    s.daycare!.egg = true;
    const r2 = receiveEgg(s, { rng: seeded(5) })!;
    expect(r2.where).toBe('box');
    expect(s.boxes[r2.box!].at(-1)!.egg).toBeTruthy();
  });

  it('ひきとる: 上がった レベルで りょうきん', () => {
    const s = withTwo();
    const m = s.daycare!.mons[0];
    expect(withdrawFee(m)).toBe(100);
    for (let i = 0; i < 3000; i++) daycareStep(s, fixed(0.99));
    const fee = withdrawFee(m);
    expect(fee).toBeGreaterThan(100);
    const r = withdraw(s, 0)!;
    expect(r.levels).toBe((fee - 100) / 100);
    expect(r.mon.level).toBe(10 + r.levels);
    expect(s.daycare!.mons.length).toBe(1);
  });
});

describe('タマゴが かえる', () => {
  it('手持ちの タマゴだけ 1 歩 1 ずつ へる。ねっするからだが いれば 2 ずつ', () => {
    const egg = eggOf();
    egg.egg!.steps = 5;
    const lead = createMonster('hikoro', 20);
    lead.ability = 'blaze';
    const party = [lead, egg];
    expect(eggStep(party)).toEqual([]);
    expect(egg.egg!.steps).toBe(4);
    lead.ability = 'flame_body';
    expect(eggStep(party)).toEqual([]);
    expect(egg.egg!.steps).toBe(2);
    expect(eggStep(party)).toEqual([egg]);
  });

  it('かえると 図鑑・しらべ・出会った 場所', () => {
    const s = newSave('mihate');
    const egg = eggOf();
    s.party = [createMonster('hikoro', 20), egg];
    hatchEgg(s, egg, 'yotsutsuji');
    expect(egg.egg).toBeUndefined();
    expect(isFainted(egg)).toBe(false);
    expect(egg.metMap).toBe('yotsutsuji');
    expect(s.caught).toContain('urinbo');
    expect(researchOf(s, 'urinbo').hatched).toBe(1);
  });
});

describe('大量発生', () => {
  it('おなじ 日・おなじ 証の 数なら いつも おなじ', () => {
    for (let day = 0; day < 30; day++) {
      const a = dailyOutbreaks(day, 4);
      expect(dailyOutbreaks(day, 4)).toEqual(a);
      expect(a.length).toBeGreaterThanOrEqual(1);
      expect(a.length).toBeLessThanOrEqual(2);
      if (a.length === 2) expect(a[0].map).not.toBe(a[1].map);
    }
    // 日が かわれば いつかは かわる
    const seen = new Set(Array.from({ length: 30 }, (_, d) => JSON.stringify(dailyOutbreaks(d, 4))));
    expect(seen.size).toBeGreaterThan(5);
  });

  it('証の 数で 行ける 区域だけ', () => {
    const allowed = (badges: number) => new Set(MIHATE_AREAS.filter((a) => (OUTBREAK_MIN_BADGES[a.id] ?? 99) <= badges).flatMap((a) => a.maps.map((m) => m.id)));
    const early = allowed(0);
    for (let day = 0; day < 60; day++) for (const o of dailyOutbreaks(day, 0)) expect(early.has(o.map), o.map).toBe(true);
    expect(outbreakCandidates(0).length).toBeLessThan(outbreakCandidates(5).length);
    expect(outbreakCandidates(0).every((c) => early.has(c.map))).toBe(true);
  });

  it('その 場所の 出現表に いる ときだけ、半分の 確率で おきかえる', () => {
    const o = dailyOutbreaks(3, 4)[0];
    const table = [{ species: o.species, min: 2, max: 3, rate: 10 }, { species: 'zzz', min: 2, max: 3, rate: 90 }] as never;
    expect(rollOutbreak(o, o.place, table, fixed(0.1))?.species).toBe(o.species);
    expect(rollOutbreak(o, o.place, table, fixed(0.9))).toBeNull();
    expect(rollOutbreak(o, o.place, [{ species: 'zzz', min: 2, max: 3, rate: 100 }] as never, fixed(0.1))).toBeNull();
    const other = o.place === 'grass' ? 'water' : 'grass';
    expect(rollOutbreak(o, other, table, fixed(0.1))).toBeNull();
  });

  it('体験版（ソラツギの 旅）では おきない', () => {
    const s = newSave();
    s.badges = ['a', 'b', 'c', 'd'];
    expect(todaysOutbreaks(s)).toEqual([]);
    const m = newSave('mihate');
    m.badges = ['a', 'b', 'c', 'd'];
    expect(todaysOutbreaks(m).length).toBeGreaterThan(0);
  });
});

describe('れんさと いろちがい', () => {
  it('れんさの 段（10・20・30 で ×2・×3・×4）', () => {
    expect(chainMultiplier(0)).toBe(1);
    expect(chainMultiplier(9)).toBe(1);
    expect(chainMultiplier(10)).toBe(2);
    expect(chainMultiplier(20)).toBe(3);
    expect(chainMultiplier(29)).toBe(3);
    expect(chainMultiplier(30)).toBe(4);
    expect(chainMultiplier(500)).toBe(4);
  });

  it('おなじ 種族で のびて、ちがう 種族・マップを かえると きれる', () => {
    const s = newSave('mihate');
    for (let i = 0; i < 10; i++) chainEncounter(s, 'urinbo');
    expect(s.chain).toEqual({ species: 'urinbo', count: 10 });
    expect(shinyChance(s, 'urinbo')).toBeCloseTo(SHINY_BASE * 2);
    expect(shinyChance(s, 'hikoro')).toBeCloseTo(SHINY_BASE);
    chainCatch(s, 'urinbo');
    expect(s.chain!.count).toBe(11);
    chainEncounter(s, 'hikoro');
    expect(s.chain).toEqual({ species: 'hikoro', count: 1 });
    breakChain(s);
    expect(s.chain).toBeUndefined();
  });

  it('ひかりのおまもりで ×3', () => {
    const s = newSave('mihate');
    s.bag[SHINY_CHARM] = 1;
    expect(shinyChance(s, 'urinbo')).toBeCloseTo(SHINY_BASE * 3);
    for (let i = 0; i < 30; i++) chainEncounter(s, 'urinbo');
    expect(shinyChance(s, 'urinbo')).toBeCloseTo(SHINY_BASE * 12);
  });
});

describe('しらべの 段階', () => {
  it('点数と 段（0〜5）', () => {
    expect(levelForPoints(0)).toBe(0);
    expect(levelForPoints(RESEARCH_LEVELS[0] - 1)).toBe(0);
    expect(levelForPoints(RESEARCH_LEVELS[0])).toBe(1);
    expect(levelForPoints(RESEARCH_LEVELS.at(-1)!)).toBe(RESEARCH_MAX);
    expect(levelForPoints(9999)).toBe(RESEARCH_MAX);
    // 見る だけ では 上限で とまる
    expect(researchPoints({ seen: 1000 })).toBeLessThan(RESEARCH_LEVELS[2]);
    expect(researchLevel({ seen: 1000, caught: 10, defeated: 20, evolved: 3, seenNight: 5, seenWeather: 5, hatched: 3 })).toBe(RESEARCH_MAX);
  });

  it('数える（夜・天気の 日も）', () => {
    const s = newSave('mihate');
    noteSeen(s, 'urinbo', { time: 'night', weather: 'rain' });
    noteSeen(s, 'urinbo', { time: 'day', weather: 'clear' });
    bumpResearch(s, 'urinbo', 'caught');
    expect(researchOf(s, 'urinbo')).toEqual({ seen: 2, seenNight: 1, seenWeather: 1, caught: 1 });
    expect(totalResearchLevel(s)).toBe(researchLevel(researchOf(s, 'urinbo')));
    expect(totalResearchLevel(s, ['hikoro'])).toBe(0);
  });

  it('ごほうびの 段', () => {
    expect(pendingResearchRewards(0, 0)).toEqual([]);
    expect(pendingResearchRewards(RESEARCH_REWARDS[1].total, 0)).toEqual([0, 1]);
    expect(pendingResearchRewards(RESEARCH_REWARDS[1].total, 1)).toEqual([1]);
    expect(pendingResearchRewards(999, RESEARCH_REWARDS.length)).toEqual([]);
  });

  it('すみか（出現表から）', () => {
    const h = habitatOf('urinbo', MIHATE_MAPS);
    expect(h.length).toBeGreaterThan(0);
    expect(habitatOf('no_such_species', MIHATE_MAPS)).toEqual([]);
    expect(habitatSummary([]).times).toEqual([]);
  });

  it('野生の もちもの（タイプで きまる）', () => {
    const item = wildItemOf(SPECIES.urinbo);
    expect(rollWildItem(SPECIES.urinbo, fixed(0))).toBe(item);
    expect(rollWildItem(SPECIES.urinbo, fixed(0.99))).toBeNull();
  });
});

describe('セーブ', () => {
  it('あたらしい 項目（あずかりや・れんさ・しらべ・タマゴ）を 書き出して 読み戻せる', () => {
    const s = newSave('mihate');
    s.party = [createMonster('hikoro', 20), eggOf()];
    s.daycare = { mons: [createMonster('urinbo', 10), createMonster('urinbo', 12)], steps: 40, egg: true };
    s.chain = { species: 'urinbo', count: 12 };
    s.research = { urinbo: { seen: 3, hatched: 1 } };
    const b = migrate(JSON.parse(JSON.stringify(s)));
    expect(b).toEqual(s);
    expect(b.party[1].egg).toEqual(s.party[1].egg);
  });

  it('むかしの セーブ（新しい 項目が ない）も 読める', () => {
    const old = JSON.parse(JSON.stringify(newSave('mihate')));
    delete old.daycare;
    delete old.chain;
    delete old.research;
    const b = migrate(old);
    expect(b.daycare).toBeUndefined();
    expect(ensureDaycare(b)).toEqual({ mons: [], steps: 0, egg: false });
    expect(researchOf(b, 'urinbo')).toEqual({});
    expect(shinyChance(b, 'urinbo')).toBeCloseTo(SHINY_BASE);
  });
});
