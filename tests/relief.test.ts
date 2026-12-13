/**
 * お金の きゅうさい（src/game/relief.ts）の 点検。
 */
import { describe, expect, it } from 'vitest';
import { Battle } from '../src/battle/engine/battle';
import { SPECIES } from '../src/data/species';
import { createMonster } from '../src/game/monster';
import { ballCount, markRelief, reliefFloor, reliefFor, whiteoutLoss, wildPrize, WHITEOUT_KEEP } from '../src/game/relief';
import { newSave } from '../src/save/save';

function seeded(seed = 1): () => number {
  let h = seed >>> 0;
  return () => {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    return h / 4294967296;
  };
}

describe('お金の きゅうさい', () => {
  it('野生を たおすと レベル × 5 ひろう（こばんで 2 倍）', () => {
    expect(wildPrize([10], false)).toBe(50);
    expect(wildPrize([10], true)).toBe(100);
    expect(wildPrize([3, 4], false)).toBe(35);
  });

  it('全滅しても 半分より 多くは おとさず、500 は のこる', () => {
    expect(whiteoutLoss(10000, 50, 8)).toBe(5000); // もとの 式なら 6000
    expect(whiteoutLoss(3000, 10, 0)).toBe(80); // 少ない ときは もとの 式
    expect(whiteoutLoss(800, 50, 8)).toBe(300);
    expect(whiteoutLoss(WHITEOUT_KEEP, 50, 8)).toBe(0);
    expect(whiteoutLoss(0, 50, 8)).toBe(0);
    for (let m = 0; m <= 20000; m += 137) {
      const lost = whiteoutLoss(m, 70, 8);
      expect(lost).toBeGreaterThanOrEqual(0);
      expect(m - lost).toBeGreaterThanOrEqual(Math.min(m, WHITEOUT_KEEP));
      expect(lost).toBeLessThanOrEqual(Math.floor(m / 2));
    }
  });

  it('いこいのいえ: お金と カプセルが 少ないと 1 日 1 回 もらえる', () => {
    const s = newSave();
    s.money = 200;
    s.bag = { capsule: 1 };
    const r = reliefFor(s, 3)!;
    expect(r.money).toBe(reliefFloor(0) - 200);
    expect(r.capsules).toBe(4);
    markRelief(s, 3);
    expect(reliefFor(s, 3)).toBeNull();
    expect(reliefFor(s, 4)).not.toBeNull();
  });

  it('いこいのいえ: じゅうぶん あれば なにも ない。証が ふえると もどる 額も ふえる', () => {
    const s = newSave();
    s.money = reliefFloor(0);
    s.bag = { capsule: 3 };
    expect(reliefFor(s, 0)).toBeNull();
    s.badges = ['b1', 'b2', 'b3'];
    expect(reliefFor(s, 0)?.money).toBe(reliefFloor(3) - reliefFloor(0));
    expect(reliefFor(s, 0)?.capsules).toBe(0);
  });

  it('カプセルは 種類を あわせて 数える', () => {
    const s = newSave();
    s.bag = { capsule: 1, good_capsule: 1, high_capsule: 1, potion: 9 };
    expect(ballCount(s)).toBe(3);
  });

  it('野生の たたかいに かつと お金の できごとが でる（施設など noPrize では でない）', () => {
    const sp = Object.values(SPECIES).find((x) => x.types.includes('normal'))!.id;
    const mk = (lv: number) => createMonster(sp, lv, { rng: seeded(5), shinyChance: 0 });
    for (const noPrize of [false, true]) {
      const b = new Battle({ player: [mk(60)], enemy: [mk(5)], kind: 'wild', playerName: 'テスト', rng: seeded(9), noPrize });
      b.start();
      let evs = [] as ReturnType<Battle['submit']>;
      for (let i = 0; i < 10 && !b.ended; i++) evs = evs.concat(b.submit({ kind: 'move', slot: 0 }));
      expect(b.result).toBe('win');
      const money = evs.filter((e) => e.t === 'money');
      expect(money.length).toBe(noPrize ? 0 : 1);
    }
  });
});
