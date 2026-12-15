import { describe, expect, it } from 'vitest';
import {
  EV_SPREADS, FACILITY_BANNED, FACILITY_CLASSES, FACILITY_DOUBLE_SETS, FACILITY_EXCHANGE, FACILITY_MASTER, FACILITY_SETS, type FacilitySet,
} from '../src/data/facility';
import { expForLevel } from '../src/data/growth';
import { ITEMS } from '../src/data/items';
import { canLearnTm, eggMovesOf, learnsetOf } from '../src/data/learnsets';
import { MOVES } from '../src/data/moves';
import { NATURE_BY_ID } from '../src/data/natures';
import { SPECIES } from '../src/data/species';
import { Battle } from '../src/battle/engine/battle';
import { buildTrainerParty } from '../src/battle/launch';
import { simulateBattle } from '../src/battle/engine/sim';
import {
  aiOf, battleParty, canAdd, doubleRoles, endChallenge, evScaleOf, FACILITY_RULES, facilitySymbol, fitsDoubles, flatLevelCopy, getFacility, hasValidTeam,
  masterAt, masterTeam, mixSeed, opponentFor, pointsForWin, recordWin, roundOpponents, seededRng, spendPoints, startChallenge, validateTeam,
  withFacilityParty,
} from '../src/game/facility';
import { calcStats, createMonster, EV_MAX, EV_TOTAL, maxHp, slotFor, STAT_KEYS, type Monster } from '../src/game/monster';
import { migrate, newSave } from '../src/save/save';
import { NPC_SPRITES, TRAINER_SPRITES } from '../src/world/assets';

const RULES = FACILITY_RULES.single;
const DOUBLE = FACILITY_RULES.double;
const mon = (species: string, level: number, item: string | null = null, extra: Partial<Monster> = {}): Monster => {
  const m = createMonster(species, level, { item, nature: 'いじっぱり', evs: { atk: 252, spe: 252, hp: 4 }, rng: seededRng(level), shinyChance: 0 });
  return Object.assign(m, extra);
};
const allSets = (): FacilitySet[] => [
  ...FACILITY_SETS, ...FACILITY_MASTER.silver, ...FACILITY_MASTER.gold,
  ...FACILITY_DOUBLE_SETS, ...FACILITY_MASTER.double.silver, ...FACILITY_MASTER.double.gold,
];

describe('バトル施設: データ', () => {
  it('くみあわせは どれも その種族が おぼえる わざ・もてる とくせい・ある 道具・ただしい どりょくち', () => {
    for (const s of allSets()) {
      const sp = SPECIES[s.species];
      expect(sp, s.species).toBeTruthy();
      expect(FACILITY_BANNED).not.toContain(s.species);
      expect([...sp.abilities, sp.hidden].filter(Boolean), `${s.species} ${s.ability}`).toContain(s.ability);
      expect(ITEMS[s.item]?.pocket === 'held' || ITEMS[s.item]?.pocket === 'berries', `${s.species} ${s.item}`).toBe(true);
      expect(NATURE_BY_ID[s.nature], `${s.species} ${s.nature}`).toBeTruthy();
      expect(s.moves.length).toBe(4);
      expect(new Set(s.moves).size).toBe(4);
      const learn = new Set([...learnsetOf(sp).map(([, m]) => m), ...eggMovesOf(sp)]);
      for (const m of s.moves) {
        expect(MOVES[m], m).toBeTruthy();
        expect(learn.has(m) || canLearnTm(sp, m), `${s.species} は ${m} を おぼえない`).toBe(true);
      }
      const ev = EV_SPREADS[s.ev];
      const vals = Object.values(ev) as number[];
      expect(Math.max(...vals)).toBeLessThanOrEqual(EV_MAX);
      expect(vals.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(EV_TOTAL);
    }
  });

  it('どの ランクにも じゅうぶんな 数が あり、あるじの てもちは 種族・もちものが かさならない', () => {
    for (const t of [1, 2, 3, 4, 5]) expect(FACILITY_SETS.filter((s) => s.tier === t).length).toBeGreaterThanOrEqual(20);
    for (const team of [FACILITY_MASTER.silver, FACILITY_MASTER.gold]) {
      expect(new Set(team.map((s) => s.species)).size).toBe(3);
      expect(new Set(team.map((s) => s.item)).size).toBe(3);
    }
  });

  it('ダブル向けの くみあわせ: ランクごとに 10 いじょう（ぜんぶで 40 いじょう）、どれも ダブルで はたらく ところが あり、あるじは 4 ひき', () => {
    expect(FACILITY_DOUBLE_SETS.length).toBeGreaterThanOrEqual(40);
    for (const t of [1, 2, 3, 4, 5]) expect(FACILITY_DOUBLE_SETS.filter((s) => s.tier === t).length, `ランク ${t}`).toBeGreaterThanOrEqual(10);
    for (const s of FACILITY_DOUBLE_SETS) expect(fitsDoubles(s), `${s.species} ${s.moves.join(',')}`).toBe(true);
    // まとめて あたる 技・まもる・ひきつけ／おうえん／まとめてガード・天気や にわ・すばやさの 調整が どれも ある
    const has = (id: string) => FACILITY_DOUBLE_SETS.filter((s) => s.moves.includes(id)).length;
    for (const id of ['hibikiwataru_koe', 'oonami_zabun', 'gake_kuzushi', 'gacchiri_guard', 'kocchi_kocchi', 'ouen_yell', 'matomete_guard',
      'bikkuri_pachin', 'soyokaze_march', 'sakasama_heya', 'shimokaze']) expect(has(id), id).toBeGreaterThan(0);
    expect(FACILITY_DOUBLE_SETS.filter((s) => doubleRoles(s).includes('weather')).length).toBeGreaterThanOrEqual(6);
    expect(FACILITY_DOUBLE_SETS.filter((s) => doubleRoles(s).includes('terrain')).length).toBeGreaterThanOrEqual(2);
    // シングルの くみあわせも ダブルに まざる（ぜんぶ では ない）
    const reused = FACILITY_SETS.filter(fitsDoubles).length;
    expect(reused).toBeGreaterThan(40);
    expect(reused).toBeLessThan(FACILITY_SETS.length);
    for (const team of [FACILITY_MASTER.double.silver, FACILITY_MASTER.double.gold]) {
      expect(team.length).toBe(4);
      expect(new Set(team.map((s) => s.species)).size).toBe(4);
      expect(new Set(team.map((s) => s.item)).size).toBe(4);
    }
  });

  it('トレーナーの 絵は 戦闘・歩く絵の どちらにも ある。こうかんの しなものは ある 道具', () => {
    for (const c of [...FACILITY_CLASSES, { sprite: FACILITY_MASTER.sprite }]) {
      expect(TRAINER_SPRITES as readonly string[]).toContain(c.sprite);
      expect(NPC_SPRITES as readonly string[]).toContain(c.sprite);
    }
    for (const tab of FACILITY_EXCHANGE) for (const it of tab.items) {
      expect(ITEMS[it.id], it.id).toBeTruthy();
      expect(it.cost).toBeGreaterThan(0);
    }
  });
});

describe('バトル施設: レベルを そろえる', () => {
  it('写しは レベル 50 の 能力（自分の どりょくち・せいかく）で、もとの モンスターは かわらない', () => {
    for (const lv of [12, 50, 87]) {
      const m = mon('hibanagiri', lv, 'one_band');
      m.hp = 1;
      m.status = 'par';
      m.moves[0].pp = 0;
      const before = structuredClone(m);
      const c = flatLevelCopy(m, 50);
      expect(m).toEqual(before);
      expect(c.level).toBe(50);
      expect(c.exp).toBe(expForLevel(SPECIES.hibanagiri.growth, 50));
      expect(c.hp).toBe(maxHp(c));
      expect(c.status).toBeNull();
      expect(c.moves[0].pp).toBeGreaterThan(0);
      expect(c.evs).toEqual(m.evs);
      expect(c.nature).toBe(m.nature);
      expect(c.item).toBe('one_band');
      const ref = createMonster('hibanagiri', 50, { nature: 'いじっぱり', evs: { atk: 252, spe: 252, hp: 4 }, rng: seededRng(1) });
      expect(calcStats(c)).toEqual(calcStats(ref));
    }
  });

  it('しょうぶの あいだだけ 写しに さしかわり、おわると もとの 手持ちに もどる（経験値・賞金なし。エラーでも もどる）', async () => {
    const save = newSave();
    const orig = [mon('hibanagiri', 80), mon('narukamo', 30), mon('oobake', 64), mon('watahime', 12)];
    save.party = orig;
    const keep = structuredClone(orig);
    const team = orig.slice(0, 3).map((m) => flatLevelCopy(m, 50));
    const foe = buildTrainerParty(opponentFor(7, 1, RULES).trainer);
    const r = await withFacilityParty(save, team, (party) => {
      expect(save.party).toBe(party);
      expect(party.map((m) => m.level)).toEqual([50, 50, 50]);
      const events: { t: string }[] = [];
      const res = simulateBattle(save.party, foe, { levelA: 2, levelB: 2, rng: seededRng(3), battle: { noExp: true, noPrize: true }, onEvents: (e) => events.push(...e) });
      return { res, events };
    });
    expect(r.res.winner).not.toBeNull();
    expect(r.events.some((e) => e.t === 'exp' || e.t === 'money' || e.t === 'level')).toBe(false);
    const fought = r.res.battle.sides[0].party;
    expect(fought.some((m) => m.hp < maxHp(m))).toBe(true);
    expect(fought.every((m) => m.level === 50)).toBe(true);
    expect(fought.map((m) => m.evs)).toEqual(team.map((m) => m.evs));
    expect(save.party).toBe(orig);
    expect(orig).toEqual(keep);
    await expect(withFacilityParty(save, team, () => { throw new Error('x'); })).rejects.toThrow('x');
    expect(save.party).toBe(orig);
    // つぎの しょうぶも また 全回復の 写しから
    expect(battleParty(team).every((m) => m.hp === maxHp(m))).toBe(true);
  });
});

describe('バトル施設: 手持ちの えらび方', () => {
  it('3 匹・同じ種族なし・同じ もちものなし・ひんしなし・禁止なし', () => {
    const a = mon('hibanagiri', 50, 'one_band');
    const b = mon('narukamo', 50, 'moss');
    const c = mon('oobake', 50, null);
    const d = mon('watahime', 50, null);
    expect(validateTeam([a, b, c], RULES).ok).toBe(true);
    // もちもの なしは かさなっても よい
    expect(validateTeam([a, c, d], RULES).ok).toBe(true);
    expect(validateTeam([a, b], RULES).issues).toContainEqual({ index: -1, reason: 'size' });
    expect(validateTeam([a, mon('hibanagiri', 40), c], RULES).issues).toContainEqual({ index: 1, reason: 'dupSpecies' });
    expect(validateTeam([a, mon('narukamo', 50, 'one_band'), c], RULES).issues).toContainEqual({ index: 1, reason: 'dupItem' });
    expect(validateTeam([a, b, mon('oobake', 50, null, { hp: 0 })], RULES).issues).toContainEqual({ index: 2, reason: 'fainted' });
    expect(validateTeam([a, b, mon('amakakeru', 70)], RULES).issues).toContainEqual({ index: 2, reason: 'banned' });
    expect(validateTeam([a, b, mon('enzan', 70)], RULES).ok).toBe(true);
    expect(canAdd([a], mon('hibanagiri', 9), RULES)).toBe('dupSpecies');
    expect(canAdd([a, b, c], d, RULES)).toBe('size');
    expect(canAdd([a], b, RULES)).toBeNull();
  });

  it('手持ちで くめるか', () => {
    expect(hasValidTeam([mon('hibanagiri', 50), mon('narukamo', 50), mon('oobake', 50)], RULES)).toBe(true);
    expect(hasValidTeam([mon('hibanagiri', 50), mon('hibanagiri', 50), mon('oobake', 50)], RULES)).toBe(false);
    expect(hasValidTeam([mon('hibanagiri', 50, 'moss'), mon('narukamo', 50, 'moss'), mon('oobake', 50, 'moss'), mon('watahime', 5)], RULES)).toBe(false);
    expect(hasValidTeam([mon('hibanagiri', 50, 'moss'), mon('narukamo', 50, 'moss'), mon('oobake', 50), mon('watahime', 5)], RULES)).toBe(true);
  });
});

describe('バトル施設: あいて', () => {
  it('おなじ シードなら おなじ あいて。シードが ちがえば ちがう', () => {
    const a = roundOpponents(1234, 0, RULES);
    const b = roundOpponents(1234, 0, RULES);
    expect(a).toEqual(b);
    const c = roundOpponents(99, 0, RULES);
    expect(c.map((o) => o.sets.map((s) => s.species))).not.toEqual(a.map((o) => o.sets.map((s) => s.species)));
    expect(opponentFor(1234, 5, RULES)).toEqual(a[4]);
    // 乱数そのもの
    const r1 = seededRng(mixSeed(5, 6));
    const r2 = seededRng(mixSeed(5, 6));
    expect([r1(), r1(), r1()]).toEqual([r2(), r2(), r2()]);
  });

  it('ラウンドが すすむと ランク（と AI）が 上がり、ひとつ前の ランクも まざる', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      for (let round = 0; round < 8; round++) {
        const t = Math.min(5, round + 1);
        for (const o of roundOpponents(seed, round, RULES)) {
          if (o.master) continue;
          for (const s of o.sets) expect([t, t - 1]).toContain(s.tier);
          expect(o.trainer.ai).toBe(round >= 3 ? 3 : 2);
          expect(o.trainer.party.every((p) => p.level === 50)).toBe(true);
          expect(new Set(o.sets.map((s) => s.species)).size).toBe(3);
          expect(new Set(o.sets.map((s) => s.item)).size).toBe(3);
        }
      }
    }
    // ランク 1 だけの ラウンドは ランク 1 だけ
    expect(roundOpponents(8, 0, RULES).every((o) => o.sets.every((s) => s.tier === 1))).toBe(true);
  });

  it('どりょくちは 1 ラウンドめ なし・2 ラウンドめ はんぶん・3 ラウンドめから ぜんぶ（あるじは いつも ぜんぶ）', () => {
    const total = (o: ReturnType<typeof opponentFor>) => o.trainer.party.map((p) => STAT_KEYS.reduce((a, k) => a + (p.evs?.[k] ?? 0), 0));
    expect([0, 1, 2, 3].map((r) => evScaleOf(r))).toEqual([0, 0.5, 1, 1]);
    // ダブルは すこし はやい（どりょくち 0.25 → 0.75 → 1、AI は 3 ラウンドめ = round 2 から 3）
    expect([0, 1, 2, 3].map((r) => evScaleOf(r, 'double'))).toEqual([0.25, 0.75, 1, 1]);
    expect([0, 1, 2, 3].map((r) => aiOf(r, 'double'))).toEqual([2, 2, 3, 3]);
    expect([0, 1, 2, 3].map((r) => aiOf(r))).toEqual([2, 2, 2, 3]);
    for (const seed of [3, 4]) {
      for (let n = 1; n <= 7; n++) expect(total(opponentFor(seed, n, RULES))).toEqual([0, 0, 0]);
      for (let n = 8; n <= 14; n++) for (const t of total(opponentFor(seed, n, RULES))) expect(t).toBe(248);
      for (let n = 15; n <= 20; n++) for (const t of total(opponentFor(seed, n, RULES))) expect(t).toBeGreaterThanOrEqual(504);
      for (const t of total(opponentFor(seed, 21, RULES))) expect(t).toBeGreaterThanOrEqual(504);
    }
    // 4 の ばいすう（つよさの 計算が ずれない）
    for (const p of opponentFor(5, 9, RULES).trainer.party) for (const k of STAT_KEYS) expect((p.evs?.[k] ?? 0) % 4).toBe(0);
  });

  it('ラウンドの中では 種族が かさならない（あるじの ラウンドも）', () => {
    for (const seed of [11, 22, 33]) for (const round of [0, 1, 2, 3, 4, 6, 9]) {
      const sp = roundOpponents(seed, round, RULES).flatMap((o) => o.sets.map((s) => s.species));
      expect(new Set(sp).size, `seed ${seed} round ${round}`).toBe(sp.length);
    }
  });

  it('21 せんめ・49 せんめ（その あと 49 せんごと）は やかたの あるじ', () => {
    expect(masterAt(21)).toBe('silver');
    expect(masterAt(49)).toBe('gold');
    expect(masterAt(98)).toBe('gold');
    expect(masterAt(42)).toBeNull();
    expect(masterAt(20)).toBeNull();
    const o = opponentFor(42, 21, RULES);
    expect(o.master).toBe('silver');
    expect(o.trainer.sprite).toBe('mikaze');
    expect(o.trainer.ai).toBe(3);
    expect(o.trainer.bgm).toBe('leader_battle');
    expect(opponentFor(42, 49, RULES).trainer.bgm).toBe('champion_battle');
    expect(opponentFor(42, 49, RULES).sets.map((s) => s.species)).toEqual(FACILITY_MASTER.gold.map((s) => s.species));
  });
});

describe('バトル施設: れんしょうと BP', () => {
  it('BP は ラウンドで ふえ、7 せんめと あるじで ボーナス', () => {
    expect(pointsForWin(1, RULES).total).toBe(1);
    expect(pointsForWin(7, RULES)).toMatchObject({ base: 1, round: 3, total: 4 });
    expect(pointsForWin(8, RULES).total).toBe(2);
    expect(pointsForWin(21, RULES)).toMatchObject({ base: 3, round: 7, master: 20, total: 30 });
    expect(pointsForWin(49, RULES)).toMatchObject({ base: 5, round: 13, master: 30 });
    expect(pointsForWin(200, RULES).base).toBe(5);
  });

  it('かつ → れんしょうと さいこう きろく、まける → とまる（さいこうは のこる）', () => {
    const save = newSave();
    const team = [mon('hibanagiri', 50), mon('narukamo', 50), mon('oobake', 50)];
    startChallenge(save, team, RULES, 77);
    let pts = 0;
    for (let i = 1; i <= 21; i++) {
      const w = recordWin(save, RULES);
      expect(w.battleNo).toBe(i);
      pts += w.total;
      if (i === 21) { expect(w.masterKind).toBe('silver'); expect(w.firstMasterWin).toBe(true); }
      if (i % 7 === 0) expect(w.roundClear).toBe(true);
    }
    const f = getFacility(save);
    expect(f.points).toBe(pts);
    expect(f.earned).toBe(pts);
    expect(f.records.single.best).toBe(21);
    expect(facilitySymbol(save)).toBe('silver');
    expect(facilitySymbol(save, 'double')).toBeNull();
    expect(f.records.double).toMatchObject({ best: 0, last: 0, master: { silver: { wins: 0 } } });
    const end = endChallenge(save);
    expect(end).toEqual({ streak: 21, best: 21, firstMasterLoss: null });
    expect(f.challenge).toBeNull();
    // 2 かいめは 3 れんしょうで まける → さいこうは 21 の まま
    startChallenge(save, team, RULES, 78);
    for (let i = 0; i < 3; i++) recordWin(save, RULES);
    expect(endChallenge(save)).toMatchObject({ streak: 3, best: 21 });
    expect(getFacility(save).records.single.last).toBe(3);
    // あるじに はじめて まけた
    startChallenge(save, team, RULES, 79);
    expect(endChallenge(save, 'gold').firstMasterLoss).toBe('gold');
    expect(endChallenge(save, 'gold').firstMasterLoss).toBeNull();
    // BP を つかう
    const have = getFacility(save).points;
    expect(have).toBe(pts + 3);
    expect(spendPoints(save, have + 1)).toBe(false);
    expect(spendPoints(save, 10)).toBe(true);
    expect(getFacility(save).points).toBe(have - 10);
  });

  it('やすんだ ちょうせんは セーブに のこり、読みなおしても つづきから（写しの 3 匹も）', () => {
    const save = newSave();
    const team = [mon('hibanagiri', 70, 'one_band'), mon('narukamo', 30, 'moss'), mon('oobake', 50)];
    save.party = team;
    startChallenge(save, team, RULES, 4242);
    recordWin(save, RULES);
    recordWin(save, RULES);
    getFacility(save).challenge!.status = 'resting';
    const loaded = migrate(JSON.parse(JSON.stringify(save)));
    const f = getFacility(loaded);
    expect(f.challenge?.status).toBe('resting');
    expect(f.challenge?.wins).toBe(2);
    expect(f.challenge?.team.map((m) => m.level)).toEqual([50, 50, 50]);
    expect(f.challenge?.uids).toEqual(team.map((m) => m.uid));
    expect(loaded.party.map((m) => m.level)).toEqual([70, 30, 50]);
    expect(opponentFor(f.challenge!.seed, 3, RULES)).toEqual(opponentFor(4242, 3, RULES));
  });

  it('古い セーブ（facility なし）も 読めて、はじめて つかうときに 作られる', () => {
    const old = migrate({ version: 2, flags: { game_clear: true }, money: 500 });
    expect(old.facility).toBeUndefined();
    expect(facilitySymbol(old)).toBeNull();
    expect(old.facility).toBeUndefined();
    const f = getFacility(old);
    expect(f).toMatchObject({ v: 2, points: 0, challenge: null, records: { single: { best: 0 }, double: { best: 0 } } });
    expect(old.facility).toBe(f);
    expect(getFacility(old)).toBe(f);
    // とちゅうまで しか ない きろくも うめる
    const part = migrate({ version: 2, facility: { points: 12 } });
    expect(getFacility(part)).toMatchObject({ points: 12, records: { single: { master: { silver: { wins: 0 } } }, double: { master: { gold: { losses: 0 } } } } });
    expect(facilitySymbol(newSave())).toBeNull();
  });
});

describe('バトル施設: ダブル', () => {
  const team4 = () => [mon('hibanagiri', 50, 'one_band'), mon('narukamo', 50, 'moss'), mon('oobake', 50, 'one_scarf'), mon('watahime', 50)];

  it('4 匹・同じ種族なし・同じ もちものなし・ひんしなし・禁止なし', () => {
    const [a, b, c, d] = team4();
    expect(DOUBLE).toMatchObject({ format: 'double', teamSize: 4, level: 50, roundLength: 7 });
    expect(validateTeam([a, b, c, d], DOUBLE).ok).toBe(true);
    expect(validateTeam([a, b, c], DOUBLE).issues).toContainEqual({ index: -1, reason: 'size' });
    expect(validateTeam([a, b, c], RULES).ok).toBe(true);
    expect(validateTeam([a, b, c, mon('hibanagiri', 30)], DOUBLE).issues).toContainEqual({ index: 3, reason: 'dupSpecies' });
    expect(validateTeam([a, b, c, mon('enzan', 50, 'moss')], DOUBLE).issues).toContainEqual({ index: 3, reason: 'dupItem' });
    expect(validateTeam([a, b, c, mon('kakehashi', 70)], DOUBLE).issues).toContainEqual({ index: 3, reason: 'banned' });
    expect(validateTeam([a, b, c, mon('enzan', 50, null, { hp: 0 })], DOUBLE).issues).toContainEqual({ index: 3, reason: 'fainted' });
    expect(canAdd([a, b, c], d, DOUBLE)).toBeNull();
    expect(canAdd([a, b, c], d, RULES)).toBe('size');
    expect(canAdd([a, b, c, d], mon('enzan', 50), DOUBLE)).toBe('size');
    // 3 匹しか くめない 手持ちは シングルだけ
    const three = [a, b, c, mon('narukamo', 40), mon('amakakeru', 70)];
    expect(hasValidTeam(three, RULES)).toBe(true);
    expect(hasValidTeam(three, DOUBLE)).toBe(false);
    expect(hasValidTeam([...three, d], DOUBLE)).toBe(true);
  });

  it('あいては シードで きまる 4 匹（シングルとは べつの ならび）。2 たい 2 の トレーナー。ランクは シングルと おなじ、AI・どりょくちは すこし はやく 上がる', () => {
    const a = roundOpponents(1234, 0, DOUBLE);
    expect(roundOpponents(1234, 0, DOUBLE)).toEqual(a);
    expect(opponentFor(1234, 5, DOUBLE)).toEqual(a[4]);
    expect(roundOpponents(99, 0, DOUBLE).map((o) => o.sets.map((s) => s.species))).not.toEqual(a.map((o) => o.sets.map((s) => s.species)));
    expect(roundOpponents(1234, 0, RULES).map((o) => o.sets.map((s) => s.species))).not.toEqual(a.map((o) => o.sets.map((s) => s.species)));
    const ev = (p: { evs?: Partial<Record<string, number>> }) => STAT_KEYS.reduce((x, k) => x + (p.evs?.[k] ?? 0), 0);
    const dbl = new Set(FACILITY_DOUBLE_SETS);
    let fromDouble = 0;
    let all = 0;
    let roleClash = 0;
    for (const seed of [1, 2, 3, 4, 5]) {
      for (let round = 0; round < 8; round++) {
        const t = Math.min(5, round + 1);
        for (const o of roundOpponents(seed, round, DOUBLE)) {
          expect(o.trainer.format).toBe('double');
          expect(o.sets.length).toBe(4);
          expect(o.trainer.party.length).toBe(4);
          if (o.master) continue;
          for (const s of o.sets) {
            expect([t, t - 1]).toContain(s.tier);
            // シングルの くみあわせは ダブルに むく ものだけ
            expect(dbl.has(s) || fitsDoubles(s)).toBe(true);
            all++;
            if (dbl.has(s)) fromDouble++;
          }
          expect(o.trainer.ai).toBe(round >= 2 ? 3 : 2);
          expect(o.trainer.party.every((p) => p.level === 50)).toBe(true);
          expect(new Set(o.sets.map((s) => s.species)).size).toBe(4);
          expect(new Set(o.sets.map((s) => s.item)).size).toBe(4);
          for (const p of o.trainer.party) expect(ev(p)).toBe(round === 0 ? 120 : round === 1 ? 376 : 508);
          const roles = o.sets.flatMap(doubleRoles);
          if (new Set(roles).size !== roles.length) roleClash++;
        }
      }
    }
    // ダブル向けの くみあわせが 半分 いじょう。天気・そよかぜマーチ などの やくわりは チームで ほぼ かさならない
    expect(fromDouble / all).toBeGreaterThan(0.5);
    expect(roleClash).toBeLessThanOrEqual(2);
  });

  it('21 せんめ・49 せんめは あるじの ダブルの てもち（4 ひき・AI 3・2 たい 2）', () => {
    const s = opponentFor(42, 21, DOUBLE);
    expect(s.master).toBe('silver');
    expect(s.sets).toEqual(FACILITY_MASTER.double.silver);
    expect(masterTeam('silver', 'double')).toBe(FACILITY_MASTER.double.silver);
    expect(masterTeam('gold', 'single')).toBe(FACILITY_MASTER.gold);
    expect(s.trainer).toMatchObject({ sprite: 'mikaze', ai: 3, format: 'double', bgm: 'leader_battle', intro: FACILITY_MASTER.introDouble.silver });
    expect(s.trainer.party.map((p) => p.species)).toEqual(FACILITY_MASTER.double.silver.map((x) => x.species));
    const g = opponentFor(42, 49, DOUBLE);
    expect(g.master).toBe('gold');
    expect(g.trainer).toMatchObject({ format: 'double', bgm: 'champion_battle' });
    expect(g.sets.map((x) => x.species)).toEqual(FACILITY_MASTER.double.gold.map((x) => x.species));
    expect(opponentFor(42, 98, DOUBLE).master).toBe('gold');
    // あるじの ラウンドの ほかの あいてには あるじの 種族が 出ない
    const others = roundOpponents(42, 2, DOUBLE).filter((o) => !o.master).flatMap((o) => o.sets.map((x) => x.species));
    for (const m of FACILITY_MASTER.double.silver) expect(others).not.toContain(m.species);
    // シングルの あるじは そのまま
    expect(opponentFor(42, 21, RULES).trainer.format).toBeUndefined();
    expect(opponentFor(42, 21, RULES).sets.length).toBe(3);
  });

  it('きろくは たたかいかたごと（れんしょう・さいこう・あるじの しるし）、BP は ひとつ', () => {
    const save = newSave();
    startChallenge(save, team4(), DOUBLE, 501);
    expect(getFacility(save).challenge).toMatchObject({ format: 'double', wins: 0 });
    expect(getFacility(save).challenge!.team.length).toBe(4);
    let pts = 0;
    for (let i = 1; i <= 21; i++) {
      const w = recordWin(save, DOUBLE);
      pts += w.total;
      if (i === 21) expect(w).toMatchObject({ masterKind: 'silver', firstMasterWin: true });
    }
    const f = getFacility(save);
    expect(f.records.double).toMatchObject({ best: 21, master: { silver: { wins: 1, losses: 0 } } });
    expect(f.records.single).toMatchObject({ best: 0, last: 0, master: { silver: { wins: 0 } } });
    expect(facilitySymbol(save, 'double')).toBe('silver');
    expect(facilitySymbol(save, 'single')).toBeNull();
    expect(endChallenge(save)).toEqual({ streak: 21, best: 21, firstMasterLoss: null });
    expect(f.records.double.last).toBe(21);
    // つぎは シングルで 2 しょう → シングルの きろくだけ かわる。BP は たしざん
    startChallenge(save, team4().slice(0, 3), RULES, 502);
    pts += recordWin(save, RULES).total + recordWin(save, RULES).total;
    expect(endChallenge(save, 'silver')).toMatchObject({ streak: 2, best: 2, firstMasterLoss: 'silver' });
    expect(f.records.single).toMatchObject({ best: 2, last: 2, master: { silver: { wins: 0, losses: 1 } } });
    expect(f.records.double).toMatchObject({ best: 21, last: 21, master: { silver: { wins: 1, losses: 0 } } });
    expect(f.points).toBe(pts);
    expect(f.earned).toBe(pts);
    // ダブルで あるじに はじめて まけた（シングルで まけた ことは かぞえない）
    startChallenge(save, team4(), DOUBLE, 503);
    expect(endChallenge(save, 'silver').firstMasterLoss).toBe('silver');
    expect(f.records.double.master.silver.losses).toBe(1);
  });

  it('やすんだ ダブルの ちょうせんは セーブに のこり、読みなおしても つづきから（4 匹の 写し・おなじ あいて）', () => {
    const save = newSave();
    const team = [mon('hibanagiri', 70, 'one_band'), mon('narukamo', 30, 'moss'), mon('oobake', 50), mon('watahime', 12)];
    save.party = team;
    startChallenge(save, team, DOUBLE, 777);
    recordWin(save, DOUBLE);
    getFacility(save).challenge!.status = 'resting';
    const loaded = migrate(JSON.parse(JSON.stringify(save)));
    const f = getFacility(loaded);
    expect(f.challenge).toMatchObject({ format: 'double', status: 'resting', wins: 1 });
    expect(f.challenge!.team.map((m) => m.level)).toEqual([50, 50, 50, 50]);
    expect(f.challenge!.uids).toEqual(team.map((m) => m.uid));
    expect(loaded.party.map((m) => m.level)).toEqual([70, 30, 50, 12]);
    expect(opponentFor(f.challenge!.seed, 2, FACILITY_RULES[f.challenge!.format])).toEqual(opponentFor(777, 2, DOUBLE));
  });

  it('むかしの セーブ（v1・シングルだけ）の きろくは なくさずに うつす（あるじの きろくは シングルへ。ちょうせんの とちゅうも のこる）', () => {
    const save = newSave();
    const team = [mon('hibanagiri', 70), mon('narukamo', 30), mon('oobake', 50)];
    const keepTeam = team.map((m) => flatLevelCopy(m, 50));
    const v1 = {
      ...JSON.parse(JSON.stringify(save)),
      facility: {
        v: 1, points: 37, earned: 120, records: { single: { best: 23, last: 5 } },
        challenge: { format: 'single', uids: team.map((m) => m.uid), team: keepTeam, wins: 4, seed: 99, status: 'resting' },
        master: { silver: { wins: 2, losses: 1 }, gold: { wins: 0, losses: 3 } },
      },
    };
    const loaded = migrate(JSON.parse(JSON.stringify(v1)));
    expect(facilitySymbol(loaded)).toBe('silver');
    const f = getFacility(loaded);
    expect(f.v).toBe(2);
    expect(f.points).toBe(37);
    expect(f.earned).toBe(120);
    expect(f.records.single).toEqual({ best: 23, last: 5, master: { silver: { wins: 2, losses: 1 }, gold: { wins: 0, losses: 3 } } });
    expect(f.records.double).toEqual({ best: 0, last: 0, master: { silver: { wins: 0, losses: 0 }, gold: { wins: 0, losses: 0 } } });
    expect('master' in f).toBe(false);
    expect(f.challenge).toMatchObject({ format: 'single', wins: 4, seed: 99, status: 'resting' });
    expect(f.challenge!.team).toEqual(JSON.parse(JSON.stringify(keepTeam)));
    expect(facilitySymbol(loaded, 'double')).toBeNull();
    // うつした あとも つづきが できて、もう いちど 読んでも かわらない
    recordWin(loaded, RULES);
    expect(f.challenge!.wins).toBe(5);
    const again = migrate(JSON.parse(JSON.stringify(loaded)));
    expect(getFacility(again)).toEqual(f);
  });

  it('つよさの めやす: ランク 5 の ダブルの チームは ランク 1 の チームに ほぼ 勝つ（AI どうし・2 たい 2）', () => {
    const team = (t: number, seed: number) => buildTrainerParty(roundOpponents(seed, t - 1, DOUBLE).filter((x) => !x.master)[0].trainer);
    let hi = 0;
    const N = 8;
    for (let i = 0; i < N; i++) {
      const r = simulateBattle(team(1, i), team(5, 100 + i), { levelA: 2, levelB: 2, rng: seededRng(i + 1), battle: { format: 'double' } });
      if (r.winner === 1) hi++;
    }
    expect(hi).toBeGreaterThanOrEqual(N * 0.75);
  });
});

describe('バトル施設: 戦闘エンジン（noExp / noPrize）', () => {
  it('noExp なら 経験値・どりょくちが 入らず、noPrize なら 賞金が ない', () => {
    const mk = () => [mon('hibanagiri', 50, null, { evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, moves: [slotFor('nagareboshi_punch')] })];
    const foe = () => [createMonster('ponha', 5, { rng: seededRng(2) })];
    const run = (opts: { noExp?: boolean; noPrize?: boolean }) => {
      const p = mk();
      const b = new Battle({ player: p, enemy: foe(), kind: 'trainer', playerName: 'A', trainerName: 'B', aiLevel: 1, rng: seededRng(9), ...opts });
      const evs = b.start();
      for (let i = 0; i < 50 && b.phase === 'action'; i++) evs.push(...b.submit({ kind: 'move', slot: 0 }));
      return { evs, mon: p[0] };
    };
    const normal = run({});
    expect(normal.evs.some((e) => e.t === 'money')).toBe(true);
    expect(STAT_KEYS.some((k) => normal.mon.evs[k] > 0) || normal.mon.exp > expForLevel(SPECIES.hibanagiri.growth, 50)).toBe(true);
    const fac = run({ noExp: true, noPrize: true });
    expect(fac.evs.some((e) => e.t === 'money' || e.t === 'exp')).toBe(false);
    expect(fac.mon.exp).toBe(expForLevel(SPECIES.hibanagiri.growth, 50));
    expect(STAT_KEYS.every((k) => fac.mon.evs[k] === 0)).toBe(true);
    // 勝ったという ことばは のこる
    expect(fac.evs.some((e) => e.t === 'msg' && /しょうぶに かった/.test(e.text))).toBe(true);
  });
});

describe('バトル施設: つよさの めやす（AI どうし）', () => {
  it('ランクが 上がるほど あいてが つよい（ランク 1 の チームに ランク 5 は ほぼ 勝つ）', () => {
    const team = (t: number, seed: number) => {
      const o = roundOpponents(seed, t - 1, RULES).filter((x) => !x.master)[0];
      return buildTrainerParty(o.trainer);
    };
    let hi = 0;
    const N = 12;
    for (let i = 0; i < N; i++) {
      const r = simulateBattle(team(1, i), team(5, 100 + i), { levelA: 2, levelB: 2, rng: seededRng(i + 1) });
      if (r.winner === 1) hi++;
    }
    expect(hi).toBeGreaterThanOrEqual(N * 0.75);
  });
});
