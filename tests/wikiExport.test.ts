import { beforeAll, describe, expect, it } from 'vitest';
import { collectWiki, type WikiData } from '../tools/wiki/collect';
import { CONTENT } from '../tools/wiki/content';
import { CAMPAIGNS } from '../src/world';

// こうりゃく ずかん（tools/wiki/）の 手書きの 文が、ゲームの データと ずれていないか しらべる。
// ゲームの id（マップ・トレーナー・どうぐ・もくてき など）が なくなったり かわったりしたら ここが おちる。
describe('こうりゃく ずかんの データ（tools/wiki/collect.ts）', () => {
  let d: WikiData;
  beforeAll(async () => {
    d = await collectWiki();
  }, 60_000);

  it('手書きの 文が つかう id は すべて ゲームに ある', () => {
    expect(d.missing).toEqual([]);
  });

  it('つぎの もくてき すべてに かいせつが ある（体験版・ミハテ とも）', () => {
    for (const c of d.camps) {
      expect(c.goals.length).toBe(CAMPAIGNS[c.id === 'trial' ? 'soratsugi' : 'mihate'].goals.length);
      const keys = new Set<string>();
      for (const g of c.goals) {
        expect(keys.has(g.key), `${c.id}:${g.key} が かぶる`).toBe(false);
        keys.add(g.key);
        expect(CONTENT.goalNotes[`${c.id}:${g.key}`], `${c.id}:${g.key} の かいせつ`).toBeTruthy();
      }
    }
  });

  it('こうりゃくの ながれの しょうは すべての もくてきを どこかで あつかう', () => {
    for (const c of d.camps) {
      const used = new Set(CONTENT.walk[c.id].flatMap((ch) => ch.goals));
      for (const g of c.goals) expect(used.has(g.key), `${c.id}:${g.key}`).toBe(true);
    }
  });

  it('トレーナーは みんな どこで たたかうか わかる', () => {
    for (const c of d.camps) {
      const lost = c.trainers.filter((t) => !t.where.length).map((t) => t.id);
      expect(lost, c.id).toEqual([]);
    }
  });

  it('こおりの すべりかたは すべて こたえが みつかる', () => {
    for (const p of CONTENT.puzzles.filter((p) => p.ice?.length)) {
      const got = d.puzzleIce[p.id] ?? [];
      expect(got.length, p.id).toBe(p.ice!.length);
      for (const r of got) expect(r.path.length, `${p.id} ${r.label}`).toBeGreaterThan(1);
    }
  });

  it('でんしょうは すべて ばしょが わかる', () => {
    for (const l of d.lore) expect(l.map, `でんしょう ${l.n}`).toBeTruthy();
  });

  it('しせつの ルール・マスター・きたえや が でる', () => {
    expect(d.facility.modes.length).toBeGreaterThanOrEqual(3);
    for (const m of d.facility.modes) expect(m.teams.silver.length, m.id).toBeGreaterThan(0);
    expect(d.facility.evPresets.length).toBeGreaterThan(0);
    expect(d.facility.boxes.count).toBeGreaterThan(0);
  });
});
