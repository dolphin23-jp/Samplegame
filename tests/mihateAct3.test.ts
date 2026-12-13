/**
 * 本編（ミハテ）第 3 幕と クリア後（霧の群島・天のふち高地・消された島・うつろいの遺跡・伝説と幻）の 種族の 点検
 * （docs/v2/MONSTERS.md §2〜§5）。
 * - 種族値の 帯・地方の 姿の 合計・図鑑（ミハテ図鑑の 160 種が ぜんぶ SPECIES に ある）
 * - 進化（コケシン → イチマツ: なつき度 220 かつ 霧の群島。ミハテだけ）・化石・伝説（出現表に ない、大きい 絵）
 * - 戦闘の 天気 霧（fog）: フィールドの 霧から、命中 0.9 倍（ゴースト・フェアリー・必中は のぞく）、霧で かわる 技・特性。
 *   体験版の マップには 霧が なく、霧の ない 戦闘は かわらない
 * - 第 3 幕の 技と 特性（battle/engine/mihateAct3.ts と cond の しくみ）
 */
import { describe, expect, it } from 'vitest';
import { Battle } from '../src/battle/engine/battle';
import { accuracyOf, basePower, moveType, speedOf } from '../src/battle/engine/calc';
import { boost, confuse } from '../src/battle/engine/effects';
import {
  abilityPowerMod, beforeAttack, chanceOf, critStageV2, defenseModV2, endSideV2, onHit, statusMoveV2,
} from '../src/battle/engine/mihate';
import { anchored, flinchBlocked } from '../src/battle/engine/mihateAct3';
import { switchTo } from '../src/battle/engine/switching';
import { ABILITIES } from '../src/data/abilities';
import { MIHATE_DEX } from '../src/data/dexMihate';
import { ITEMS } from '../src/data/items';
import { learnsetOf } from '../src/data/learnsets';
import { MOVE_LIST, MOVES } from '../src/data/moves';
import { MOVES_MIHATE_ACT3 } from '../src/data/movesMihateAct3';
import { BIG_FRONT, SIZE_CLASS } from '../src/data/sizes';
import { SPECIES } from '../src/data/species';
import { MIHATE_ACT3_SPECIES, MIHATE_FOSSILS, MIHATE_LEGENDS } from '../src/data/speciesMihateAct3';
import { createMonster, evolutionTarget, type Monster } from '../src/game/monster';
import { battleWeatherOf, type WorldEnv } from '../src/game/weather';
import { ALL_MAPS } from '../src/world/maps';
import { MIHATE_MAPS } from '../src/world/mihate';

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
function battle(player: Monster[], enemy: Monster[], extra: Record<string, unknown> = {}): Battle {
  const b = new Battle({ player, enemy, kind: 'wild', playerName: 'テスト', rng: seeded(3), ...extra });
  b.start();
  return b;
}
const total = (id: string) => SPECIES[id].base.reduce((a, x) => a + x, 0);
const MIHATE: WorldEnv = { time: 'day', weather: 'clear', campaign: 'mihate' };

const IDS = [
  'moyamushi', 'kiriga', 'ichimatsu',
  'takaneko', 'mineoroshi', 'fuwaishi', 'hakuunseki', 'onikko_mihate', 'kanabou_mihate',
  'hakeko', 'nuritsubushi',
  'kokiba', 'nagakiba', 'hiratsuno', 'hyougajika', 'utsushimi',
  'hitoyojima', 'ishibumi', 'hoshiyomi', 'amanoseki',
];

describe('第 3 幕と クリア後の 種族データ', () => {
  it('20 種が そろい、SPECIES・ミハテ図鑑から ひける', () => {
    expect(MIHATE_ACT3_SPECIES.map((s) => s.id).sort()).toEqual([...IDS].sort());
    for (const id of IDS) {
      expect(SPECIES[id], id).toBeDefined();
      expect(MIHATE_DEX, id).toContain(id);
    }
  });

  it('ミハテ図鑑の 160 種が ぜんぶ SPECIES に ある', () => {
    expect(MIHATE_DEX.length).toBe(160);
    expect(new Set(MIHATE_DEX).size).toBe(160);
    expect(MIHATE_DEX.filter((id) => !SPECIES[id])).toEqual([]);
  });

  it('種族値の 帯（たね 290〜320 / 進化 475〜500、新しい 進化 530、単独 490、準伝説・幻 580〜600、伝説 680）', () => {
    for (const s of MIHATE_ACT3_SPECIES) {
      if (s.regionalOf) continue;
      const t = total(s.id);
      if (MIHATE_LEGENDS.includes(s.id)) expect([t >= 580 && t <= 680, s.id]).toEqual([true, s.id]);
      else if (s.evo?.length) expect([t >= 290 && t <= 320, s.id]).toEqual([true, s.id]);
      else if (s.id === 'ichimatsu') expect(t).toBe(530);
      else expect([t >= 475 && t <= 500, s.id]).toEqual([true, s.id]);
    }
    expect(total('hitoyojima')).toBe(680);
    expect(total('ishibumi')).toBe(680);
  });

  it('地方の 姿（オニッコ・カナボウ）は もとの 種族と おなじ 合計・番号で、ミハテの すがた', () => {
    for (const s of MIHATE_ACT3_SPECIES.filter((x) => x.regionalOf)) {
      const o = SPECIES[s.regionalOf!];
      expect(total(s.id), s.id).toBe(total(o.id));
      expect(s.num, s.id).toBe(o.num);
      expect(s.formName, s.id).toBe('ミハテのすがた');
    }
    expect(SPECIES.kanabou_mihate.types).toEqual(['fighting', 'psychic']);
  });

  it('特性は abilities.ts に ある', () => {
    for (const s of MIHATE_ACT3_SPECIES) {
      for (const a of [...s.abilities, ...(s.hidden ? [s.hidden] : [])]) expect(ABILITIES[a], `${s.id}: ${a}`).toBeDefined();
    }
  });

  it('専用技を 覚え、第 3 幕の 技は 専用技か extraOnly で、MOVES から ひける（体験版の 表には 入らない）', () => {
    for (const m of MOVES_MIHATE_ACT3) {
      expect(MOVES[m.id], m.id).toBe(m);
      expect(m.exclusive || m.extraOnly, m.id).toBe(true);
      expect(MOVE_LIST.some((x) => x.id === m.id), m.id).toBe(false);
    }
    const sig: Record<string, string> = {
      hitoyojima: 'shimagakushi_no_kiri', ishibumi: 'chizukizami', amanoseki: 'kanmon_raimei', hoshiyomi: 'yozora_no_shirube',
      kiriga: 'moya_no_rinpun', mineoroshi: 'takane_otoshi', kanabou_mihate: 'takiutare', nuritsubushi: 'chizukeshi',
      ichimatsu: 'mamori_no_shimenawa', moyamushi: 'kiri_no_inori',
    };
    for (const [s, m] of Object.entries(sig)) expect(learnsetOf(SPECIES[s]).map(([, id]) => id), s).toContain(m);
  });
});

describe('第 3 幕の 進化・化石・伝説', () => {
  it('コケシン → イチマツ: なつき度 220 以上で 霧の群島で レベルアップ（ミハテだけ）', () => {
    const m = mon('kokeshin', 30, ['nokake'], { friendship: 230 });
    expect(evolutionTarget(m, { level: true }, { ...MIHATE, area: 'isles' })).toBe('ichimatsu');
    expect(evolutionTarget(m, { level: true }, { ...MIHATE, area: 'highland' })).toBeNull();
    expect(evolutionTarget(m, { level: true }, { time: 'day', weather: 'clear', area: 'isles' })).toBeNull();
    const low = mon('kokeshin', 30, ['nokake'], { friendship: 100 });
    expect(evolutionTarget(low, { level: true }, { ...MIHATE, area: 'isles' })).toBeNull();
  });

  it('レベルで 進化する 系統', () => {
    const cases: [string, number, string][] = [
      ['moyamushi', 26, 'kiriga'], ['takaneko', 32, 'mineoroshi'], ['fuwaishi', 36, 'hakuunseki'],
      ['onikko_mihate', 36, 'kanabou_mihate'], ['hakeko', 32, 'nuritsubushi'], ['kokiba', 40, 'nagakiba'], ['hiratsuno', 40, 'hyougajika'],
    ];
    for (const [from, lv, to] of cases) {
      expect(evolutionTarget(createMonster(from, lv - 1, { rng: seeded(1) }), { level: true }, MIHATE), from).toBeNull();
      expect(evolutionTarget(createMonster(from, lv, { rng: seeded(1) }), { level: true }, MIHATE), from).toBe(to);
    }
  });

  it('化石（きばのかせき・つののかせき）は 道具に あり、遺跡の 種族を さす', () => {
    for (const [item, sp] of MIHATE_FOSSILS) {
      expect(ITEMS[item]?.pocket, item).toBe('key');
      expect(SPECIES[sp].habitat, sp).toContain('ruins');
      expect(SPECIES[sp].rarity, sp).toBe('special');
    }
  });

  it('伝説・幻: レア度 special、どの マップの 出現表にも ない、一段 大きい 正面の 絵が ある', () => {
    const tables = [...ALL_MAPS, ...MIHATE_MAPS].map((m) => JSON.stringify([m.encounters ?? {}, m.zones ?? []])).join('\n');
    for (const id of MIHATE_LEGENDS) {
      const s = SPECIES[id];
      expect(s.rarity, id).toBe('special');
      expect(s.habitat, id).toEqual(['special']);
      expect(s.catchRate, id).toBe(3);
      expect(tables.includes(`"${id}"`), id).toBe(false);
      expect(BIG_FRONT, id).toContain(id);
    }
    expect(SIZE_CLASS.hitoyojima).toBe('XXL');
    expect(SIZE_CLASS.ishibumi).toBe('XXL');
  });
});

describe('戦闘の 天気 霧（fog）', () => {
  const pair = (a: string, mv: string, extra: Record<string, unknown> = {}, foe = 'kayane') =>
    battle([mon(a, 40, [mv])], [mon(foe, 40, ['nokake'])], extra);

  it('フィールドの 霧から 戦闘の 霧（ずっと つづく）。体験版の マップに 霧は ない', () => {
    expect(battleWeatherOf('fog')).toBe('fog');
    const b = pair('kayane', 'nokake', { weather: battleWeatherOf('fog') });
    expect(b.field.weather).toBe('fog');
    expect(b.field.weatherTurns).toBe(9999);
    for (const m of ALL_MAPS) expect(m.weather, m.id).not.toBe('fog');
    for (const m of MOVE_LIST) expect(m.weather, m.id).not.toBe('fog');
  });

  it('命中 0.9 倍（ゴースト・フェアリーの 技、必ず あたる 技は そのまま）。霧の ない ときは かわらない', () => {
    const b = pair('kayane', 'nokake');
    expect(accuracyOf(b, b.player, b.enemy, MOVES.nokake)).toBe(1);
    b.field.weather = 'rain';
    expect(accuracyOf(b, b.player, b.enemy, MOVES.nokake)).toBe(1);
    b.field.weather = 'fog';
    expect(accuracyOf(b, b.player, b.enemy, MOVES.nokake)).toBeCloseTo(0.9);
    expect(accuracyOf(b, b.player, b.enemy, MOVES.kiri_no_shizuku)).toBe(1);
    expect(accuracyOf(b, b.player, b.enemy, MOVES.madowashi_akari)).toBe(1);
    // しまがくしのきり: ふだんは 85、霧なら 必中
    expect(accuracyOf(b, b.player, b.enemy, MOVES.shimagakushi_no_kiri)).toBe(1);
    b.field.weather = null;
    expect(accuracyOf(b, b.player, b.enemy, MOVES.shimagakushi_no_kiri)).toBeCloseTo(0.85);
  });

  it('きりのいのりで 5 ターンの 霧。そらそうじ（きりばらい）で 晴れる', () => {
    const b = pair('hitoyojima', 'kiri_no_inori');
    b.submit({ kind: 'move', slot: 0 });
    expect(b.field.weather).toBe('fog');
    expect(b.field.weatherTurns).toBe(4);
    b.player.mon.moves = [{ id: 'sora_souji', pp: 15, ppUp: 0 }];
    b.submit({ kind: 'move', slot: 0 });
    expect(b.field.weather).toBeNull();
  });

  it('そらもようボールは フェアリー、きりのしずくは 2 倍、きりおよぎは すばやさ 2 倍', () => {
    const b = pair('minawa', 'kiri_no_shizuku', { weather: 'fog' });
    expect(moveType(b, b.player, MOVES.soramoyou_ball)).toBe('fairy');
    expect(basePower(b, b.player, b.enemy, MOVES.kiri_no_shizuku)).toBe(140);
    const s = speedOf(b, b.player);
    b.player.ability = 'kiri_oyogi';
    expect(speedOf(b, b.player)).toBe(s * 2);
  });

  it('うきしまのかげ: 命中を さげる 確率が 霧なら 60%（ふだんは 30%）', () => {
    const b = pair('kiriga', 'ukishima_no_kage');
    expect(chanceOf(b, b.player, MOVES.ukishima_no_kage, 30)).toBe(30);
    b.field.weather = 'fog';
    expect(chanceOf(b, b.player, MOVES.ukishima_no_kage, 30)).toBe(60);
  });
});

describe('第 3 幕の 技', () => {
  const pair = (a: string, mv: string, extra: Record<string, unknown> = {}, foe = 'kayane') =>
    battle([mon(a, 40, [mv])], [mon(foe, 40, ['nokake'])], extra);

  it('たかねおとし: ひこうタイプに 2 倍', () => {
    const b = pair('mineoroshi', 'takane_otoshi');
    expect(basePower(b, b.player, b.enemy, MOVES.takane_otoshi)).toBe(90);
    const f = pair('mineoroshi', 'takane_otoshi', {}, 'taniwatari');
    expect(SPECIES.taniwatari.types).toContain('flying');
    expect(basePower(f, f.player, f.enemy, MOVES.takane_otoshi)).toBe(180);
  });

  it('かんもんらいめい: この ターンに 交代で 出てきた 相手に 2 倍（戦闘の はじめの 相手には ふつう）', () => {
    const b = battle([mon('amanoseki', 50, ['kanmon_raimei'])], [mon('kayane', 40, ['nokake']), mon('hozumi', 40, ['nokake'])], { kind: 'trainer', trainerName: 'テスト' });
    expect(basePower(b, b.player, b.enemy, MOVES.kanmon_raimei)).toBe(100);
    b.field.turn = 1;
    switchTo(b, 1, 1);
    expect(b.enemy.v.turnsOut).toBe(0);
    expect(basePower(b, b.player, b.enemy, MOVES.kanmon_raimei)).toBe(200);
  });

  it('よぞらのしるべ: 夜は 1.5 倍', () => {
    const d = pair('hoshiyomi', 'yozora_no_shirube', { time: 'day' });
    expect(basePower(d, d.player, d.enemy, MOVES.yozora_no_shirube)).toBe(95);
    const n = pair('hoshiyomi', 'yozora_no_shirube', { time: 'night' });
    expect(basePower(n, n.player, n.enemy, MOVES.yozora_no_shirube)).toBe(142);
  });

  it('たきうたれ: ぼうぎょ・とくぼう +1 で どく・やけど・まひが なおる', () => {
    const b = pair('kanabou_mihate', 'takiutare');
    b.player.mon.status = 'psn';
    expect(statusMoveV2(b, b.player, MOVES.takiutare)).toBe(true);
    expect(b.player.mon.status).toBeNull();
    expect(b.player.boosts.def).toBe(1);
    expect(b.player.boosts.spd).toBe(1);
  });

  it('ちずきざみ: 相手の かべと おいかぜを こわす。ちずけし: 両方の 場の しかけと かべを けす', () => {
    const b = pair('ishibumi', 'chizukizami');
    const foe = b.sides[1];
    foe.reflect = 5; foe.lightScreen = 5; foe.tailwind = 3;
    beforeAttack(b, b.player, b.enemy, MOVES.chizukizami);
    expect([foe.reflect, foe.lightScreen, foe.tailwind]).toEqual([0, 0, 0]);
    const e = pair('nuritsubushi', 'chizukeshi');
    e.sides[0].hazards.rocks = true;
    e.sides[1].hazards.spikes = 2;
    e.sides[1].hazards.crack = true;
    e.sides[0].reflect = 4;
    onHit(e, e.player, e.enemy, MOVES.chizukeshi, 10);
    expect(e.sides[0].hazards.rocks).toBe(false);
    expect(e.sides[1].hazards.spikes).toBe(0);
    expect(e.sides[1].hazards.crack).toBe(false);
    expect(e.sides[0].reflect).toBe(0);
  });

  it('まもりのしめなわ: 5 ターン ひるまず こんらんしない。こころのちず: 5 ターン 急所ランク +1', () => {
    const b = pair('ichimatsu', 'mamori_no_shimenawa');
    statusMoveV2(b, b.player, MOVES.mamori_no_shimenawa);
    expect(b.sides[0].shimenawa).toBe(5);
    expect(confuse(b, b.player)).toBe(false);
    b.player.v.flinch = true;
    expect(flinchBlocked(b, b.player)).toBe(true);
    expect(flinchBlocked(b, b.enemy)).toBe(false);
    expect(critStageV2(b, b.player)).toBe(0);
    statusMoveV2(b, b.player, MOVES.kokoro_no_chizu);
    expect(critStageV2(b, b.player)).toBe(1);
    for (let i = 0; i < 5; i++) endSideV2(b, 0);
    expect(b.sides[0].shimenawa).toBe(0);
    expect(critStageV2(b, b.player)).toBe(0);
    expect(confuse(b, b.player)).toBe(true);
  });
});

describe('第 3 幕の 特性', () => {
  it('はくし: 攻撃を あてた 相手の 能力変化を もとに もどす', () => {
    const b = battle([mon('hakeko', 30, ['nokake'], { ability: 'hakushi' })], [mon('kayane', 30, ['nokake'])]);
    b.enemy.boosts.atk = 2;
    b.enemy.boosts.spe = -1;
    onHit(b, b.player, b.enemy, MOVES.nokake, 10);
    expect(b.enemy.boosts.atk).toBe(0);
    expect(b.enemy.boosts.spe).toBe(0);
  });

  it('かげうつし: 場に 出ると 相手と おなじ タイプに なる', () => {
    const b = battle([mon('kayane', 30, ['nokake'])], [mon('utsushimi', 30, ['nokake'], { ability: 'kageutsushi' })]);
    expect(b.enemy.types).toEqual(SPECIES.kayane.types);
  });

  it('あとかたなし: 場に 出ると 5 ターンの 霧。霧の あいだ こうかばつぐんを 0.75 倍', () => {
    const b = battle([mon('kayane', 30, ['nokake'])], [mon('hitoyojima', 50, ['nokake'], { ability: 'atokata_nashi' })]);
    expect(b.field.weather).toBe('fog');
    expect(b.field.weatherTurns).toBe(5);
    expect(defenseModV2(b, b.enemy, 2)).toBe(0.75);
    expect(defenseModV2(b, b.enemy, 1)).toBe(1);
    b.field.weather = null;
    expect(defenseModV2(b, b.enemy, 2)).toBe(1);
  });

  it('いしずえ: 場に 出ると 霧を はらう。のうりょくを さげられず、いれかえさせられない', () => {
    const b = battle([mon('kayane', 30, ['nokake'])], [mon('ishibumi', 50, ['nokake'], { ability: 'ishizue' })], { weather: 'fog' });
    expect(b.field.weather).toBeNull();
    expect(boost(b, b.enemy, { atk: -1 }, false, b.player)).toBe(false);
    expect(b.enemy.boosts.atk).toBe(0);
    expect(anchored(b, b.enemy)).toBe(true);
    expect(anchored(b, b.player)).toBe(false);
  });

  it('てんそく: 夜は わざが 1.2 倍、めいちゅうが さがらない', () => {
    const n = battle([mon('hoshiyomi', 50, ['nokake'], { ability: 'tensoku' })], [mon('kayane', 30, ['nokake'])], { time: 'night' });
    expect(abilityPowerMod(n.player, n.enemy, MOVES.nokake, n, 'normal')).toBeCloseTo(1.2);
    expect(boost(n, n.player, { acc: -1 }, false, n.enemy)).toBe(false);
    const d = battle([mon('hoshiyomi', 50, ['nokake'], { ability: 'tensoku' })], [mon('kayane', 30, ['nokake'])], { time: 'day' });
    expect(abilityPowerMod(d.player, d.enemy, MOVES.nokake, d, 'normal')).toBe(1);
  });

  it('かんもん: 相手が 交代で 出てくると その すばやさ -1（戦闘の はじめは なし）', () => {
    const b = battle([mon('kayane', 30, ['nokake']), mon('hozumi', 30, ['nokake'])], [mon('amanoseki', 50, ['nokake'], { ability: 'kanmon' })]);
    expect(b.player.boosts.spe).toBe(0);
    switchTo(b, 0, 1);
    expect(b.player.mon.species).toBe('hozumi');
    expect(b.player.boosts.spe).toBe(-1);
  });

  it('ぎょうじゃ: こんらんせず ひるまない', () => {
    const b = battle([mon('kanabou_mihate', 40, ['nokake'], { ability: 'gyouja' })], [mon('kayane', 30, ['nokake'])]);
    expect(confuse(b, b.player)).toBe(false);
    b.player.v.flinch = true;
    expect(flinchBlocked(b, b.player)).toBe(true);
  });
});
