import { describe, expect, it } from 'vitest';
import { ABILITIES } from '../src/data/abilities';
import { FACILITY_BANNED } from '../src/data/facility';
import { ITEMS } from '../src/data/items';
import { canLearnTm, eggMovesOf, learnsetOf } from '../src/data/learnsets';
import { MOVES } from '../src/data/moves';
import { NATURE_BY_ID } from '../src/data/natures';
import { RANKED_TEAMS } from '../src/data/rankedTeams';
import { SPECIES } from '../src/data/species';
import {
  buildRankedOpponent,
  getRanked,
  pickRankedOpponent,
  preparePlayerRoster,
  RANKED_INIT_RATING,
  RANKED_LOSE_BP,
  rankTierOf,
  recordRankedResult,
  selectCpuThree,
} from '../src/game/ranked';
import { createMonster } from '../src/game/monster';
import { newSave } from '../src/save/save';
import { MAPS as FACILITY_MAPS } from '../src/world/maps/facility';

describe('6→3 ランクバトル（みせあい）', () => {
  it('全 16 構築（96 体）が標準シングルルール・習得可能技・特性・もちもの重複なしをすべて満たす', () => {
    expect(RANKED_TEAMS.length).toBe(16);
    const banned = new Set(FACILITY_BANNED);
    const ids = new Set<string>();

    for (const t of RANKED_TEAMS) {
      expect(ids.has(t.id), `duplicate team id ${t.id}`).toBe(false);
      ids.add(t.id);
      expect(t.team.length).toBe(6);

      const seenSpecies = new Set<string>();
      const seenItems = new Set<string>();
      for (const m of t.team) {
        const sp = SPECIES[m.species];
        expect(sp, `${t.id}: unknown species ${m.species}`).toBeTruthy();
        expect(banned.has(m.species), `${t.id}: banned ${m.species}`).toBe(false);
        expect(seenSpecies.has(m.species), `${t.id}: dup species ${m.species}`).toBe(false);
        seenSpecies.add(m.species);

        expect(ITEMS[m.item], `${t.id}: unknown item ${m.item}`).toBeTruthy();
        expect(seenItems.has(m.item), `${t.id}: dup item ${m.item}`).toBe(false);
        seenItems.add(m.item);

        expect(ABILITIES[m.ability], `${t.id}: unknown ability ${m.ability}`).toBeTruthy();
        const validAbilities = [...sp.abilities, ...(sp.hidden ? [sp.hidden] : [])];
        expect(validAbilities, `${t.id}: ${m.species} cannot have ${m.ability}`).toContain(m.ability);

        expect(NATURE_BY_ID[m.nature], `${t.id}: unknown nature ${m.nature}`).toBeTruthy();
        expect(m.moves.length).toBe(4);
        const learnable = new Set([
          ...learnsetOf(sp).map(([, id]) => id),
          ...eggMovesOf(sp),
        ]);
        for (const mv of m.moves) {
          expect(MOVES[mv], `${t.id}: unknown move ${mv}`).toBeTruthy();
          const ok = learnable.has(mv) || canLearnTm(sp, mv);
          expect(ok, `${t.id}: ${m.species} cannot learn ${mv}`).toBe(true);
        }
      }
    }
  });

  it('CPU 6→3 選出 AI は相手 6 体に応じた 3 体を選び、AI レベル 3 の対戦相手を構築する', () => {
    const playerRoster = [
      createMonster('oobake', 50, { item: 'moss' }),
      createMonster('hibanagiri', 50, { item: 'power_orb' }),
      createMonster('narukamo', 50, { item: 'one_scarf' }),
      createMonster('sunahayate', 50, { item: 'one_band' }),
      createMonster('nagiuta', 50, { item: 'battle_vest' }),
      createMonster('kagurabi', 50, { item: 'endure_sash' }),
    ];

    for (const team of RANKED_TEAMS) {
      const picked = selectCpuThree(team, playerRoster, 42, 1850);
      expect(picked.length).toBe(3);
      expect(new Set(picked.map((x) => x.species)).size).toBe(3);

      const opp = buildRankedOpponent(team, picked);
      expect(opp.trainer.ai).toBe(3);
      expect(opp.trainer.party.length).toBe(3);
      expect(opp.sets.length).toBe(3);
    }

    // 雨パはマスター帯で雨始動（raiun）＋すいすいエースのシナジー選出を高評価する
    const rainTeam = RANKED_TEAMS.find((t) => t.id === 'rain_tempest')!;
    const fireHeavyPlayer = [
      createMonster('hibanagiri', 50),
      createMonster('enzan', 50),
      createMonster('kagariga', 50),
      createMonster('noroshigami', 50),
      createMonster('hibanryu', 50),
      createMonster('yuagari', 50),
    ];
    const rainPicked = selectCpuThree(rainTeam, fireHeavyPlayer, 1, 1850);
    expect(rainPicked.some((m) => m.species === 'raiun')).toBe(true);
    expect(rainPicked.some((m) => m.ability === 'swift_swim')).toBe(true);
  });

  it('プレイヤーの 6 体登録チェックは元手持ちを汚さず Lv50 コピーを返し、ルール違反を検出する', () => {
    const valid = [
      createMonster('oobake', 20, { item: 'moss' }),
      createMonster('hibanagiri', 22, { item: 'power_orb' }),
      createMonster('narukamo', 24, { item: 'one_scarf' }),
      createMonster('kazamidori', 26, { item: 'heavy_boots' }),
    ];
    valid[0].hp = 1;
    const res = preparePlayerRoster(valid);
    expect(res.ok).toBe(true);
    expect(res.roster.length).toBe(4);
    expect(res.roster.every((m) => m.level === 50)).toBe(true);
    expect(valid[0].level).toBe(20);
    expect(valid[0].hp).toBe(1);

    // 2 匹以下・重複・禁止伝説を拒否
    expect(preparePlayerRoster(valid.slice(0, 2)).ok).toBe(false);
    expect(preparePlayerRoster([valid[0], createMonster('oobake', 30), valid[2]]).ok).toBe(false);
    expect(preparePlayerRoster([valid[0], createMonster('hikeri', 30, { item: 'moss' }), valid[2]]).ok).toBe(false);
    expect(preparePlayerRoster([valid[0], valid[1], createMonster('amakakeru', 50)]).ok).toBe(false);
  });

  it('レート戦は 1 戦ごとに Elo レート・階級・BP・履歴を更新し、連勝リセットなしで継続できる', () => {
    const save = newSave();
    const rk = getRanked(save);
    expect(rk.rating).toBe(RANKED_INIT_RATING);
    expect(rankTierOf(rk.rating).id).toBe('silver');

    const opp = RANKED_TEAMS[0]; // R1880
    const winRes = recordRankedResult(save, opp, true);
    expect(winRes.won).toBe(true);
    expect(winRes.delta).toBeGreaterThanOrEqual(8);
    expect(winRes.ratingAfter).toBe(RANKED_INIT_RATING + winRes.delta);
    expect(winRes.bp).toBeGreaterThanOrEqual(5);
    expect(rk.wins).toBe(1);
    expect(rk.losses).toBe(0);
    expect(rk.peakRating).toBe(winRes.ratingAfter);
    expect(rk.history.length).toBe(1);

    // 敗北でも参加賞 BP が入り、レートは下限を下回らない
    const loseRes = recordRankedResult(save, opp, false);
    expect(loseRes.won).toBe(false);
    expect(loseRes.delta).toBeLessThan(0);
    expect(loseRes.bp).toBe(RANKED_LOSE_BP);
    expect(rk.losses).toBe(1);
    expect(rk.history.length).toBe(2);

    // マッチングは前回と同じ相手を連続で避ける
    const nextOpp = pickRankedOpponent(rk.rating, 999, opp.id);
    expect(nextOpp.id).not.toBe(opp.id);

    // ランク帯昇格の確認
    expect(rankTierOf(1800).id).toBe('master');
    expect(rankTierOf(1650).id).toBe('platinum');
    expect(rankTierOf(1550).id).toBe('gold');
  });

  it('かざしるべの館ロビーにランクバトル専用受付（desk_ranked）が配置されている', () => {
    const lobby = FACILITY_MAPS.find((m) => m.id === 'kazashirube_lobby');
    expect(lobby).toBeTruthy();
    const npc = lobby?.objects?.find((o) => o.kind === 'npc' && o.id === 'desk_ranked');
    expect(npc).toBeTruthy();
  });
});
