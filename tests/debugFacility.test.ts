import { describe, expect, it } from 'vitest';
import { ABILITIES } from '../src/data/abilities';
import { MOVES } from '../src/data/moves';
import { SPECIES } from '../src/data/species';
import {
  allDoublesArchetypes,
  allPwtEntrants,
  attachFacilityDebugApi,
  buildDebugFacilityOpponent,
  buildDebugFacilityTeam,
  buildDebugRentalPool,
  facilityLobbyMapId,
  grantDebugBp,
} from '../src/game/debugFacility';
import { rulesFor, type FacilityFormat, type FacilityRuleset } from '../src/game/facility';
import { createMonster } from '../src/game/monster';
import { newSave } from '../src/save/save';
import type { Game } from '../src/engine/scene';

describe('debugFacility', () => {
  it('全 5 ルール × シングル／ダブルで通常戦・銀あるじ(21)・金あるじ(49)の相手を生成できる', () => {
    const rulesets: FacilityRuleset[] = ['open', 'standard', 'mihate', 'ubers', 'factory'];
    const formats: FacilityFormat[] = ['single', 'double'];
    for (const ruleset of rulesets) {
      for (const format of formats) {
        const expectedSize = format === 'double' ? 4 : 3;
        for (const battleNo of [1, 15, 21, 22, 49]) {
          const preview = buildDebugFacilityOpponent({ kind: 'tower', ruleset, format, battleNo, seed: 12345 });
          expect(preview.format).toBe(format);
          expect(preview.opponent.sets.length).toBe(expectedSize);
          expect(preview.opponent.trainer.party.length).toBe(expectedSize);
          if (battleNo === 21) expect(preview.opponent.master).toBe('silver');
          if (battleNo === 49) expect(preview.opponent.master).toBe('gold');
          for (const s of preview.opponent.sets) {
            expect(SPECIES[s.species]).toBeTruthy();
            expect(ABILITIES[s.ability]).toBeTruthy();
            for (const mv of s.moves) expect(MOVES[mv]).toBeTruthy();
          }
        }
      }
    }
  });

  it('PWT 全 24 名（シングル・ダブル）およびダブル構築 全 8 種をすべて生成できる', () => {
    const entrants = allPwtEntrants();
    expect(entrants.length).toBe(24);
    for (const { cup, entrant } of entrants) {
      for (const format of ['single', 'double'] as FacilityFormat[]) {
        const preview = buildDebugFacilityOpponent({ kind: 'pwt', cup, entrantId: entrant.id, format });
        expect(preview.opponent.sets.length).toBe(format === 'double' ? 4 : 3);
        expect(preview.opponent.trainer.name).toBe(entrant.name);
        expect(preview.ai).toBeGreaterThanOrEqual(2);
      }
    }

    const archs = allDoublesArchetypes();
    expect(archs.length).toBe(8);
    for (const arch of archs) {
      const preview = buildDebugFacilityOpponent({ kind: 'archetype', archetypeId: arch.id });
      expect(preview.format).toBe('double');
      expect(preview.opponent.sets.length).toBe(4);
      expect(preview.opponent.trainer.format).toBe('double');
      expect(preview.ai).toBe(3);
    }
  });

  it('出場チームは元の手持ちを変更せずに Lv50 全回復コピーを作り、ルール適合判定も返す', () => {
    const save = newSave();
    const a = createMonster('oobake', 18, { item: 'moss' });
    const b = createMonster('hibanagiri', 22, { item: 'power_orb' });
    const c = createMonster('narukamo', 25, { item: 'one_scarf' });
    a.hp = 1;
    save.party.push(a, b, c);

    const rules = rulesFor('single', 'open');
    const res = buildDebugFacilityTeam(save.party, [0, 1, 2], rules);
    expect(res.ruleOk).toBe(true);
    expect(res.issueLabels).toEqual([]);
    expect(res.team.length).toBe(3);
    expect(res.team.every((m) => m.level === 50)).toBe(true);
    // 元の手持ちは一切変わらない
    expect(save.party[0].level).toBe(18);
    expect(save.party[0].hp).toBe(1);

    // 伝説モンスターは通常ルールでは警告が出るが、チーム自体は生成される（デバッグ戦可能）
    const leg = createMonster('amakakeru', 30);
    const resWarn = buildDebugFacilityTeam([a, b, leg], [0, 1, 2], rules);
    expect(resWarn.ruleOk).toBe(false);
    expect(resWarn.issueLabels.length).toBeGreaterThan(0);
    expect(resWarn.team.length).toBe(3);
  });

  it('レンタル候補・ロビーマップ判定・BP 付与・コンソール API 拡張が正しく動く', () => {
    const poolSingle = buildDebugRentalPool(777, 1, 'single');
    expect(poolSingle.length).toBe(6);
    expect(poolSingle.every((m) => m.level === 50)).toBe(true);

    const save = newSave();
    save.campaign = 'soratsugi';
    expect(facilityLobbyMapId(save)).toBe('kazashirube_lobby');
    save.campaign = 'mihate';
    expect(facilityLobbyMapId(save)).toBe('sg_kazashirube_lobby');

    expect(grantDebugBp(save, 500)).toBe(500);
    expect(grantDebugBp(save, 250)).toBe(750);

    const fakeGame = { save, debug: { keepMe: true } } as unknown as Game & { debug?: Record<string, unknown> };
    attachFacilityDebugApi(fakeGame);
    expect(fakeGame.debug?.keepMe).toBe(true);
    expect(typeof fakeGame.debug?.facilityBattle).toBe('function');
    expect(typeof fakeGame.debug?.pwtBattle).toBe('function');
    expect(typeof fakeGame.debug?.warpFacility).toBe('function');
    expect(typeof fakeGame.debug?.returnFromFacility).toBe('function');
    expect((fakeGame.debug?.addBp as (n?: number) => number)(100)).toBe(850);
  });
});
