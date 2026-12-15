/**
 * 本編（ミハテ）第 1 幕と なかほどの 種族（src/data/speciesMihateAct1.ts）の 点検。
 * - 種族値の 帯（docs/v2/MONSTERS.md §1.3）と 分岐の 合計
 * - 進化の 条件（§1.6・§8.3: 持ち物・場所・天気・石。体験版では はたらかない）
 * - 新しい 技（movesMihateAct1.ts）と 特性の 処理（battle/engine/mihate.ts）
 */
import { describe, expect, it } from 'vitest';
import { Battle } from '../src/battle/engine/battle';
import { accuracyOf, basePower, priorityOf, speedOf } from '../src/battle/engine/calc';
import {
  abilityPowerMod, afterUse, beforeAttack, canEvolveHere, endSideV2, endTurnV2, entryV2, hazardsV2, OMIKUJI, onHit,
  SAND_IMMUNE_V2, speedModV2, statusMoveV2,
} from '../src/battle/engine/mihate';
import { ITEMS } from '../src/data/items';
import { canLearnTm, learnsetOf } from '../src/data/learnsets';
import { MOVE_LIST, MOVES } from '../src/data/moves';
import { MOVES_MIHATE_ACT1 } from '../src/data/movesMihateAct1';
import { EXTRA_V2_ACT3 } from '../src/data/movesMihateAct3';
import { SPECIES } from '../src/data/species';
import { effectiveness } from '../src/data/types';
import { MIHATE_SPECIES_LIST } from '../src/data/speciesMihate';
import { EXTRA_V2_ACT1, MIHATE_SPECIES_ACT1 } from '../src/data/speciesMihateAct1';
import { createMonster, evolutionTarget, evolve, type Monster } from '../src/game/monster';
import { setWorldEnv, type WorldEnv } from '../src/game/weather';

function seeded(seed = 1): () => number {
  let h = seed >>> 0;
  return () => {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    return h / 4294967296;
  };
}
function mon(species: string, level: number, moves: string[], extra: Partial<Monster> = {}): Monster {
  const m = createMonster(species, level, { moves, nature: 'hardy', rng: seeded(7), shinyChance: 0 });
  m.ability = 'none';
  return Object.assign(m, extra);
}
function battle(player: Monster[], enemy: Monster[]): Battle {
  const b = new Battle({ player, enemy, kind: 'wild', playerName: 'テスト', rng: seeded(3) });
  b.start();
  return b;
}
/** 戦闘の ことば（ev の msg） */
const msgs = (b: Battle) => b.ev.flatMap((e) => (e.t === 'msg' ? [e.text] : []));
const total = (id: string) => SPECIES[id].base.reduce((a, v) => a + v, 0);
const IDS = [
  'kagiwake', 'orifune', 'samidare', 'dokumi', 'dokumidori', 'kenkadako', 'sunagumo', 'gakeko', 'zeppeki', 'meiseki',
  'taniwatari', 'kazebukuro_mihate', 'akatsuchi', 'sougan', 'chisouryuu', 'daikyou', 'hanegai', 'minawa',
];
const MIHATE: WorldEnv = { time: 'day', weather: 'clear', campaign: 'mihate' };
const PILOT: WorldEnv = { time: 'day', weather: 'clear' };

describe('第 1 幕と なかほどの 種族', () => {
  it('18 種が そろい、本編の 種族の 一覧に のる', () => {
    expect(MIHATE_SPECIES_ACT1.map((s) => s.id).sort()).toEqual([...IDS].sort());
    for (const id of IDS) expect(MIHATE_SPECIES_LIST.some((s) => s.id === id), id).toBe(true);
  });

  it('種族値の 帯（§1.3）', () => {
    expect([total('akatsuchi'), total('sougan'), total('chisouryuu')]).toEqual([300, 420, 600]);
    for (const id of ['gakeko', 'dokumi', 'hanegai']) {
      expect(total(id), id).toBeGreaterThanOrEqual(265);
      expect(total(id), id).toBeLessThanOrEqual(300);
    }
    for (const id of ['zeppeki', 'dokumidori', 'minawa']) {
      expect(total(id), id).toBeGreaterThanOrEqual(455);
      expect(total(id), id).toBeLessThanOrEqual(500);
    }
    expect(total('taniwatari')).toBeGreaterThanOrEqual(460);
    expect(total('taniwatari')).toBeLessThanOrEqual(520);
    // 体験版の 単体の 新しい 進化は 525〜530
    expect(total('kenkadako')).toBeGreaterThanOrEqual(525);
    expect(total('kenkadako')).toBeLessThanOrEqual(530);
  });

  it('分岐の 進化は もう一方の 進化先と おなじ 合計。地方の 姿は 元と おなじ 合計', () => {
    const pairs: [string, string][] = [
      ['kagiwake', 'hanasakainu'], ['samidare', 'sumougaeru'], ['meiseki', 'raiseki'], ['daikyou', 'daikichi'],
      ['sunagumo', 'raiun'], ['orifune', 'senbazuru'], ['kazebukuro_mihate', 'kazebukuro'],
    ];
    for (const [a, b] of pairs) expect(total(a), `${a} / ${b}`).toBe(total(b));
  });

  it('経験値と 捕獲率の 帯', () => {
    expect([SPECIES.akatsuchi.expYield, SPECIES.sougan.expYield, SPECIES.chisouryuu.expYield]).toEqual([60, 144, 270]);
    for (const id of ['gakeko', 'dokumi', 'hanegai']) {
      expect(SPECIES[id].expYield, id).toBeGreaterThanOrEqual(52);
      expect(SPECIES[id].expYield, id).toBeLessThanOrEqual(58);
      expect(SPECIES[id].catchRate, id).toBeGreaterThanOrEqual(190);
    }
    for (const id of ['zeppeki', 'dokumidori', 'minawa', 'kenkadako', 'daikyou', 'meiseki', 'orifune', 'samidare', 'sunagumo', 'kagiwake']) {
      expect(SPECIES[id].expYield, id).toBeGreaterThanOrEqual(220);
      expect(SPECIES[id].expYield, id).toBeLessThanOrEqual(230);
      expect(SPECIES[id].catchRate, id).toBe(45);
    }
  });

  it('覚える技に 専用技が あり、新しい 技は EXTRA_V2_ACT1（と 第 3 幕の EXTRA_V2_ACT3）の 種族だけが 覚える', () => {
    const own = new Map<string, Set<string>>();
    for (const [sid, list] of [...Object.entries(EXTRA_V2_ACT1), ...Object.entries(EXTRA_V2_ACT3)]) for (const [, mv] of list) {
      if (!own.has(mv)) own.set(mv, new Set());
      own.get(mv)!.add(sid);
    }
    for (const mv of MOVES_MIHATE_ACT1) {
      expect(mv.extraOnly || mv.exclusive, mv.id).toBe(true);
      expect(own.has(mv.id), `${mv.id} を 覚える 種族が ある`).toBe(true);
    }
    for (const s of MIHATE_SPECIES_LIST) {
      for (const [, mv] of learnsetOf(s)) {
        if (!MOVES_MIHATE_ACT1.some((m) => m.id === mv)) continue;
        expect(own.get(mv)?.has(s.id), `${s.id} が ${mv}`).toBe(true);
      }
    }
  });
});

describe('進化の 条件（§1.6・§8.3）', () => {
  it('ホレワン: さぐりのふりこを 持たせて レベルアップで カギワケ（持ち物は なくなる）。なつき → ハナサカイヌ より 先', () => {
    expect(ITEMS.dowsing_pendulum).toBeDefined();
    const m = mon('horewan', 12, ['nokake'], { item: 'dowsing_pendulum', friendship: 255 });
    expect(evolutionTarget(m, { level: true }, MIHATE)).toBe('kagiwake');
    expect(evolutionTarget(m, { level: true }, PILOT)).toBe('hanasakainu');
    evolve(m, 'kagiwake');
    expect(m.species).toBe('kagiwake');
    expect(m.item).toBeNull();
    const plain = mon('horewan', 12, ['nokake'], { friendship: 255 });
    expect(evolutionTarget(plain, { level: true }, MIHATE)).toBe('hanasakainu');
    const other = mon('horewan', 12, ['nokake'], { item: 'bite_berry', friendship: 0 });
    expect(evolutionTarget(other, { level: true }, MIHATE)).toBeNull();
  });

  it('天気: ヌマピョン（あめ）・モクモク（すなあらし）・ハネガイ（霧）。条件の ない 進化は あとで しらべる', () => {
    const numa = mon('numapyon', 24, ['nokake']);
    expect(evolutionTarget(numa, { level: true }, { ...MIHATE, weather: 'rain' })).toBe('samidare');
    expect(evolutionTarget(numa, { level: true }, { ...MIHATE, weather: 'storm' })).toBe('samidare');
    expect(evolutionTarget(numa, { level: true }, MIHATE)).toBe('sumougaeru');
    expect(evolutionTarget(numa, { level: true }, { ...PILOT, weather: 'rain' })).toBe('sumougaeru');
    expect(evolutionTarget(mon('numapyon', 23, ['nokake']), { level: true }, { ...MIHATE, weather: 'rain' })).toBeNull();
    const moku = mon('mokumoku', 36, ['nokake']);
    expect(evolutionTarget(moku, { level: true }, { ...MIHATE, weather: 'sand' })).toBe('sunagumo');
    expect(evolutionTarget(moku, { level: true }, MIHATE)).toBe('raiun');
    const hane = mon('hanegai', 30, ['nokake']);
    expect(evolutionTarget(hane, { level: true }, { ...MIHATE, weather: 'fog' })).toBe('minawa');
    expect(evolutionTarget(hane, { level: true }, MIHATE)).toBeNull();
    expect(evolutionTarget(mon('hanegai', 29, ['nokake']), { level: true }, { ...MIHATE, weather: 'fog' })).toBeNull();
  });

  it('場所: ヤッコダコ（ハテナシの はら）・キラセキ（地底の 洞窟都市）', () => {
    const tako = mon('yakkodako', 5, ['nokake']);
    expect(evolutionTarget(tako, { level: true }, { ...MIHATE, map: 'hatenashi' })).toBe('kenkadako');
    expect(evolutionTarget(tako, { level: true }, { ...MIHATE, area: 'prairie', map: 'wadachi' })).toBeNull();
    expect(evolutionTarget(tako, { level: true }, { ...MIHATE, map: 'sokusen1' })).toBeNull();
    expect(evolutionTarget(tako, { level: true }, { ...PILOT, map: 'hatenashi' })).toBeNull();
    const kira = mon('kiraseki', 38, ['nokake']);
    expect(evolutionTarget(kira, { level: true }, { ...MIHATE, area: 'undercity' })).toBe('meiseki');
    expect(evolutionTarget(kira, { level: true }, MIHATE)).toBe('raiseki');
  });

  it('石: クジコ（たそがれいし → ダイキョウ）・オリコ（しずくいし → オリフネ）。体験版では つかえない', () => {
    const kuji = mon('kujiko', 10, ['nokake']);
    expect(evolutionTarget(kuji, { item: 'dusk_stone' }, MIHATE)).toBe('daikyou');
    expect(evolutionTarget(kuji, { item: 'shiny_stone' }, MIHATE)).toBe('daikichi');
    expect(evolutionTarget(kuji, { item: 'dusk_stone' }, PILOT)).toBeNull();
    const ori = mon('oriko', 10, ['nokake']);
    expect(evolutionTarget(ori, { item: 'water_stone' }, MIHATE)).toBe('orifune');
    expect(evolutionTarget(ori, { item: 'water_stone' }, PILOT)).toBeNull();
  });

  it('レベル: ガケコ 30・アカツチ 30 / 55・ドクミ 28', () => {
    expect(evolutionTarget(mon('gakeko', 30, ['nokake']), { level: true }, PILOT)).toBe('zeppeki');
    expect(evolutionTarget(mon('gakeko', 29, ['nokake']), { level: true }, PILOT)).toBeNull();
    expect(evolutionTarget(mon('akatsuchi', 30, ['nokake']), { level: true }, PILOT)).toBe('sougan');
    expect(evolutionTarget(mon('sougan', 54, ['nokake']), { level: true }, PILOT)).toBeNull();
    expect(evolutionTarget(mon('sougan', 55, ['nokake']), { level: true }, PILOT)).toBe('chisouryuu');
    expect(evolutionTarget(mon('dokumi', 28, ['nokake']), { level: true }, PILOT)).toBe('dokumidori');
  });

  it('体験版の ヤッコダコは 進化しない あつかいの まま（しんかのきせき・はんどうの 技マシン）', () => {
    const recharge = MOVE_LIST.filter((m) => m.special === 'recharge');
    expect(recharge.length).toBeGreaterThan(0);
    // はんどうの 技は 進化しない 種族だけ。地方を かぎった 分岐は かぞえないので 体験版と おなじく 覚えられる
    for (const m of recharge) expect(canLearnTm(SPECIES.yakkodako, m.id), m.id).toBe(true);
    for (const m of recharge) expect(canLearnTm(SPECIES.horewan, m.id), m.id).toBe(false);
    setWorldEnv(PILOT);
    expect(canEvolveHere('yakkodako')).toBe(false);
    setWorldEnv(MIHATE);
    expect(canEvolveHere('yakkodako')).toBe(true);
    setWorldEnv(null);
  });
});

describe('第 1 幕の 技', () => {
  const pair = (a: string, mv: string, e = 'kayane') => battle([mon(a, 40, [mv])], [mon(e, 40, ['nokake'])]);

  it('すなあらしで 威力・優先度・命中（やけいしなげ・ちみゃくのうねり・すなもぐり・すなかみなり）', () => {
    const b = pair('akatsuchi', 'yakeishi_nage');
    expect(basePower(b, b.player, b.enemy, MOVES.yakeishi_nage)).toBe(85);
    expect(basePower(b, b.player, b.enemy, MOVES.chimyaku_no_uneri)).toBe(85);
    expect(priorityOf(b.player, MOVES.suna_moguri, b)).toBe(0);
    const acc0 = accuracyOf(b, b.player, b.enemy, MOVES.suna_kaminari);
    expect(acc0).toBeCloseTo(0.9);
    b.field.weather = 'sand';
    expect(basePower(b, b.player, b.enemy, MOVES.yakeishi_nage)).toBe(Math.floor(85 * 1.3));
    expect(basePower(b, b.player, b.enemy, MOVES.chimyaku_no_uneri)).toBe(Math.floor(85 * 1.3));
    expect(priorityOf(b.player, MOVES.suna_moguri, b)).toBe(1);
    expect(accuracyOf(b, b.player, b.enemy, MOVES.suna_kaminari)).toBe(1);
  });

  it('どくみのさえずり: 相手が どくなら 2 倍。だんそうずれ: 自分の すばやさ -1', () => {
    const b = pair('dokumidori', 'dokumi_no_saezuri');
    expect(basePower(b, b.player, b.enemy, MOVES.dokumi_no_saezuri)).toBe(70);
    b.enemy.mon.status = 'psn';
    expect(basePower(b, b.player, b.enemy, MOVES.dokumi_no_saezuri)).toBe(140);
    expect(MOVES.dansou_zure).toMatchObject({ boosts: { spe: -1 }, boostSelf: true, target: 'all' });
  });

  it('ふきつなおみくじ: 当たると 1 回 ひいて その 威力。出やすさは 20/30/25/15/10%', () => {
    expect(OMIKUJI.reduce((a, [, w]) => a + w, 0)).toBe(100);
    const b = pair('daikyou', 'fukitsu_na_omikuji');
    const mv = MOVES.fukitsu_na_omikuji;
    expect(basePower(b, b.player, b.enemy, mv)).toBe(90); // ひく まえ（AI の 見積もり）は 平均
    const cases: [number, number][] = [[0.1, 40], [0.3, 70], [0.6, 100], [0.8, 130], [0.95, 160]];
    for (const [r, p] of cases) {
      b.rng = () => r;
      beforeAttack(b, b.player, b.enemy, mv);
      expect(basePower(b, b.player, b.enemy, mv), `rng ${r}`).toBe(p);
      b.rng = () => 0.99;
      beforeAttack(b, b.player, b.enemy, mv); // まとめて あてる ときも ひきなおさない
      expect(basePower(b, b.player, b.enemy, mv)).toBe(p);
      afterUse(b, b.player, mv);
      expect(b.player.v.rollPower).toBeUndefined();
    }
  });

  it('すいしょうのめ: 相手の 回避の 上がりを 無視する', () => {
    const b = pair('meiseki', 'suishou_no_me');
    b.enemy.boosts.eva = 6;
    expect(accuracyOf(b, b.player, b.enemy, MOVES.suishou_no_me)).toBe(1);
    expect(accuracyOf(b, b.player, b.enemy, MOVES.kuronuri)).toBeLessThan(0.5);
  });

  it('さぐりのふりこ: 持ち物を 知り、つぎの ターンまで 技が 必ず 当たる', () => {
    const b = battle([mon('kagiwake', 40, ['saguri_no_furiko'])], [mon('kayane', 40, ['nokake'], { item: 'bite_berry' })]);
    b.enemy.boosts.eva = 6;
    const before = accuracyOf(b, b.player, b.enemy, MOVES.dansou_zure);
    expect(before).toBeLessThan(0.5);
    expect(statusMoveV2(b, b.player, MOVES.saguri_no_furiko, b.enemy)).toBe(true);
    expect(msgs(b).some((l) => l.includes(ITEMS.bite_berry.name))).toBe(true);
    expect(accuracyOf(b, b.player, b.enemy, MOVES.dansou_zure)).toBe(1);
    endTurnV2(b, b.player); // つかった ターンの おわり
    expect(accuracyOf(b, b.player, b.enemy, MOVES.dansou_zure)).toBe(1);
    endTurnV2(b, b.player); // つぎの ターンの おわり
    expect(accuracyOf(b, b.player, b.enemy, MOVES.dansou_zure)).toBeCloseTo(before);
  });

  it('ひびわれのち: 出てきた 相手に じめんの 相性で 1/12。ひこう・浮いている 相手は うけない。2 回目は 失敗', () => {
    const b = battle([mon('akatsuchi', 40, ['hibiware_no_chi'])], [mon('kayane', 40, ['nokake'])]);
    expect(statusMoveV2(b, b.player, MOVES.hibiware_no_chi, b.enemy)).toBe(true);
    expect(b.sides[1].hazards.crack).toBe(true);
    statusMoveV2(b, b.player, MOVES.hibiware_no_chi, b.enemy);
    expect(msgs(b).at(-1)).toContain('うまく きまらなかった');
    // じめんが ばつぐんの 相手（いわ・はがねなど）は 2/12
    const e = b.enemy;
    const eff = effectiveness('ground', e.types);
    const hp0 = e.mon.hp;
    expect(hazardsV2(b, e)).toBe(false);
    expect(hp0 - e.mon.hp).toBe(Math.max(1, Math.floor((e.stats.hp * eff) / 12)));
    const bird = battle([mon('taniwatari', 40, ['nokake'])], [mon('kayane', 40, ['nokake'])]);
    bird.sides[0].hazards.crack = true;
    const h1 = bird.player.mon.hp;
    hazardsV2(bird, bird.player);
    expect(bird.player.mon.hp).toBe(h1);
  });

  it('がけのぼり: しかけを うけない（いわ・ひびわれ）', () => {
    const b = battle([mon('gakeko', 40, ['nokake']), mon('gakeko', 40, ['nokake'])], [mon('kayane', 40, ['nokake'])]);
    b.sides[0].hazards.rocks = true;
    b.sides[0].hazards.crack = true;
    b.player.ability = 'gake_nobori';
    expect(hazardsV2(b, b.player)).toBe(true);
    b.player.ability = 'none';
    expect(hazardsV2(b, b.player)).toBe(false);
  });

  it('ちずをひろげる・しるべいし・しおだまり: 5 ターンの 場の 状態', () => {
    const b = battle([mon('kagiwake', 40, ['chizu_wo_hirogeru'])], [mon('kayane', 40, ['nokake'])]);
    const mv = MOVES.dansou_zure;
    const a0 = accuracyOf(b, b.player, b.enemy, mv);
    statusMoveV2(b, b.player, MOVES.chizu_wo_hirogeru);
    expect(b.sides[0].survey).toBe(5);
    expect(accuracyOf(b, b.player, b.enemy, mv)).toBeCloseTo(Math.min(1, a0 * 1.3));
    statusMoveV2(b, b.player, MOVES.shirube_ishi);
    const s0 = b.player.boosts.spe;
    hazardsV2(b, b.player);
    expect(b.player.boosts.spe).toBe(s0 + 1);
    statusMoveV2(b, b.player, MOVES.shiodamari);
    b.player.mon.hp = 1;
    endTurnV2(b, b.player);
    expect(b.player.mon.hp).toBe(1 + Math.max(1, Math.floor(b.player.stats.hp / 16)));
    for (let i = 0; i < 4; i++) endSideV2(b, 0);
    expect(b.sides[0].survey).toBe(1);
    endSideV2(b, 0);
    expect([b.sides[0].survey, b.sides[0].guidepost, b.sides[0].tidepool]).toEqual([0, 0, 0]);
    expect(accuracyOf(b, b.player, b.enemy, mv)).toBeCloseTo(a0);
  });
});

describe('第 1 幕の 特性', () => {
  it('のぼりかぜ: はれで ひこうの 技 1.5 倍。すなつむじ: かぜの 技 1.3 倍・すなあらしを うけない', () => {
    const b = battle([mon('taniwatari', 40, ['nokake'])], [mon('kayane', 40, ['nokake'])]);
    const fly = MOVE_LIST.find((m) => m.type === 'flying' && m.cat !== 'status')!;
    const wind = MOVE_LIST.find((m) => m.flags?.includes('wind') && m.cat !== 'status')!;
    b.player.ability = 'noborikaze';
    expect(abilityPowerMod(b.player, b.enemy, fly, b, 'flying')).toBe(1);
    b.field.weather = 'sun';
    expect(abilityPowerMod(b.player, b.enemy, fly, b, 'flying')).toBe(1.5);
    expect(abilityPowerMod(b.player, b.enemy, MOVES.nokake, b, 'normal')).toBe(1);
    b.player.ability = 'sunatsumuji';
    expect(abilityPowerMod(b.player, b.enemy, wind, b)).toBeCloseTo(1.3);
    expect(SAND_IMMUNE_V2).toContain('sunatsumuji');
  });

  it('ちそうのよろい: こうかばつぐんの 技を うけると ぼうぎょ・とくぼう +1', () => {
    const b = battle([mon('kayane', 40, ['nokake'])], [mon('sougan', 40, ['nokake'])]);
    b.enemy.ability = 'chisou_no_yoroi';
    onHit(b, b.player, b.enemy, MOVES.nokake, 10);
    expect(b.enemy.boosts.def).toBe(0);
    const ice = MOVE_LIST.find((m) => m.type === 'ice' && m.cat !== 'status' && !m.special)!;
    onHit(b, b.player, b.enemy, ice, 10);
    expect([b.enemy.boosts.def, b.enemy.boosts.spd]).toEqual([1, 1]);
  });

  it('ふきつ: 場に 出ると 相手の 上がった 能力だけ もとに もどす', () => {
    const b = battle([mon('daikyou', 40, ['nokake'])], [mon('kayane', 40, ['nokake'])]);
    b.enemy.boosts.atk = 2;
    b.enemy.boosts.spe = -1;
    b.player.ability = 'fukitsu';
    entryV2(b, b.player);
    expect(b.enemy.boosts.atk).toBe(0);
    expect(b.enemy.boosts.spe).toBe(-1);
  });

  it('きりおよぎ: 霧の ときだけ すばやさ 2 倍（霧は まだ 戦闘の 天気に ない）', () => {
    const b = battle([mon('hanegai', 40, ['nokake'])], [mon('kayane', 40, ['nokake'])]);
    b.player.ability = 'kiri_oyogi';
    const s0 = speedOf(b, b.player);
    expect(speedModV2(b, b.player)).toBe(1);
    (b.field as { weather: string | null }).weather = 'fog';
    expect(speedModV2(b, b.player)).toBe(2);
    expect(speedOf(b, b.player)).toBe(s0 * 2);
  });

  it('どくみ: どくの 技を うけると ダメージの かわりに とくこう +1', () => {
    const b = battle([mon('dokumidori', 40, ['dokumi_no_saezuri'])], [mon('dokumi', 40, ['nokake'])]);
    b.enemy.ability = 'dokumi';
    const hp0 = b.enemy.mon.hp;
    b.submit({ kind: 'move', slot: 0 });
    expect(b.enemy.mon.hp).toBe(hp0);
    expect(b.enemy.boosts.spa).toBe(1);
  });
});
