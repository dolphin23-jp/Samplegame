import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Battle } from '../src/battle/engine/battle';
import { calcDamage, moveEffectiveness, moveType, speedOf } from '../src/battle/engine/calc';
import { ABILITIES } from '../src/data/abilities';
import { ITEMS } from '../src/data/items';
import { MOVES } from '../src/data/moves';
import { NATURES } from '../src/data/natures';
import { ALL_SPECIES_LIST } from '../src/data/species';
import { TYPES, effectiveness } from '../src/data/types';
import { seededRng } from '../src/game/facility';
import { createMonster } from '../src/game/monster';
import { setWorldEnv } from '../src/game/weather';
import * as port from '../tools/wiki/ui/dmg.js';
import { dmgLookup } from '../tools/wiki/strategy/data';

// 攻略ページの ダメージけいさんき（tools/wiki/ui/dmg.js）が ゲームの エンジン（src/battle/engine/calc.ts）と
// おなじ 数を 出すか、でたらめな 場面 たくさんで くらべる。エンジンの 計算を かえたら ここが おちる → dmg.js を あわせる。
describe('こうりゃく ずかんの ダメージけいさん（tools/wiki/ui/dmg.js）は エンジンと おなじ', () => {
  beforeAll(() => setWorldEnv({ time: 'day', weather: 'clear', campaign: 'mihate' } as never));
  afterAll(() => setWorldEnv(null));

  const L = dmgLookup('mihate');
  const rng = seededRng(20261215);
  const pick = <T>(a: readonly T[]): T => a[Math.floor(rng() * a.length)];
  const damaging = Object.values(MOVES).filter((m) => m.cat !== 'status' && m.power > 0);
  const specialMoves = damaging.filter((m) => m.special || m.cond || m.dualType || m.flags?.length);
  const held = Object.values(ITEMS).filter((i) => i.held).map((i) => i.id);
  const abil = Object.keys(ABILITIES);
  const weathers = [null, 'sun', 'rain', 'sand', 'snow', 'fog'] as const;
  const terrains = [null, 'electric', 'grassy', 'psychic', 'misty'] as const;
  const statuses = [null, null, null, 'brn', 'par', 'psn', 'tox', 'slp'] as const;
  const boost = () => (rng() < 0.6 ? 0 : Math.floor(rng() * 13) - 6);

  function scene(i: number) {
    const mk = () => {
      const s = pick(ALL_SPECIES_LIST);
      const m = createMonster(s.id, 1 + Math.floor(rng() * 100), {
        rng, nature: pick(NATURES).id, item: rng() < 0.7 ? pick(held) : null,
        evs: { hp: pick([0, 252]), atk: pick([0, 252]), def: pick([0, 84]), spa: pick([0, 252]), spd: pick([0, 84]), spe: pick([0, 252]) },
      });
      return m;
    };
    const b = new Battle({ player: [mk()], enemy: [mk()], kind: 'trainer', playerName: 'A', trainerName: 'B', rng, format: i % 7 === 0 ? 'double' : 'single', time: pick(['morning', 'day', 'evening', 'night'] as const), place: pick(['grass', 'cave', 'night', 'other'] as const) });
    b.start();
    const [c, t] = [b.sides[0].slots[0]!, b.sides[1].slots[0]!];
    for (const x of [c, t]) {
      x.ability = rng() < 0.5 ? pick(abil) : x.ability;
      if (rng() < 0.15) x.types = [pick(TYPES)];
      for (const k of Object.keys(x.boosts) as (keyof typeof x.boosts)[]) x.boosts[k] = boost();
      x.mon.status = pick(statuses);
      x.mon.hp = rng() < 0.5 ? x.stats.hp : 1 + Math.floor(rng() * x.stats.hp);
      x.v.flashFire = rng() < 0.1;
      x.v.cheer = rng() < 0.1;
      x.v.turnsOut = rng() < 0.3 ? 0 : 1;
      x.v.moved = rng() < 0.5;
      x.v.float = rng() < 0.1 ? 2 : 0;
      x.v.balloonPopped = rng() < 0.2;
      if (rng() < 0.2) x.v.rollPower = pick([40, 70, 100, 130, 160]);
    }
    b.field.weather = pick(weathers);
    b.field.terrain = rng() < 0.4 ? { id: pick(terrains.filter(Boolean)) as never, turns: 3 } : null;
    b.field.turn = Math.floor(rng() * 3);
    for (const s of b.sides) { s.reflect = rng() < 0.2 ? 3 : 0; s.lightScreen = rng() < 0.2 ? 3 : 0; s.tailwind = rng() < 0.2 ? 2 : 0; }
    return { b, c, t };
  }

  it('タイプ相性の 表は おなじ', () => {
    for (const a of TYPES) for (const d of TYPES) for (const d2 of TYPES) expect(L.eff(a, [d, d2])).toBe(effectiveness(a, [d, d2]));
  });

  it('でたらめな 4000 の 場面で ダメージ・タイプ・相性・すばやさが おなじ', () => {
    let n = 0;
    for (let i = 0; i < 4000; i++) {
      const { b, c, t } = scene(i);
      const mv = rng() < 0.5 ? pick(specialMoves) : pick(damaging);
      const type = moveType(b, c, mv);
      expect(port.moveType(L, b, c, mv), `タイプ ${mv.id}`).toBe(type);
      expect(port.moveEffectiveness(L, b, c, t, mv, type), `相性 ${mv.id}`).toBe(moveEffectiveness(b, c, t, mv, type));
      expect(port.speedOf(L, b, c)).toBe(speedOf(b, c));
      for (const crit of [false, true]) {
        const roll = (85 + Math.floor(rng() * 16)) / 100;
        const spread = b.isDouble && rng() < 0.5;
        const want = calcDamage(b, c, t, mv, type, crit, roll, spread);
        const got = port.calcDamage(L, b, c, t, mv, type, crit, roll, spread);
        expect(got, `${i}: ${c.mon.species}(${c.ability}) → ${t.mon.species}(${t.ability}) ${mv.id}`).toEqual(want);
        n++;
      }
    }
    expect(n).toBe(8000);
  });

  it('ページで つくる 1 体（combatant）の 能力値は ゲームと おなじ', () => {
    for (let i = 0; i < 300; i++) {
      const s = pick(ALL_SPECIES_LIST);
      const nat = pick(NATURES);
      const evs = { hp: pick([0, 4, 252]), atk: pick([0, 252]), def: pick([0, 128]), spa: pick([0, 252]), spd: pick([0, 4]), spe: pick([0, 252]) };
      const lv = 1 + Math.floor(rng() * 100);
      const m = createMonster(s.id, lv, { rng, nature: nat.id, evs });
      const c = port.combatant({ species: s.id, base: s.base, types: s.types, level: lv, nature: nat, evs });
      expect(c.stats.hp).toBe(m.hp);
      const b = new Battle({ player: [m], enemy: [createMonster(s.id, lv, { rng })], kind: 'trainer', playerName: 'A' });
      b.start();
      expect(c.stats).toEqual(b.sides[0].active!.stats);
    }
  });
});
