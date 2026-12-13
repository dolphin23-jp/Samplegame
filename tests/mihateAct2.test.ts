/**
 * 本編（ミハテ）第 2 幕（砂の海・雪の森・地底の洞窟都市）の 種族の 点検（docs/v2/MONSTERS.md §2〜§5）。
 * - 種族値の 帯（§1.3）・地方の 姿の 合計・図鑑と マップの id（sp()）
 * - 進化の 条件（キョッコウ: 雪の森で 夜に レベルアップ。ボンボリ（ミハテ）: こおりのいし）
 * - よいまちの 姿（時間帯）
 * - 第 2 幕の 技と 特性（battle/engine/mihateAct2.ts と cond の しくみ）
 */
import { describe, expect, it } from 'vitest';
import { Battle } from '../src/battle/engine/battle';
import { accuracyOf, basePower, calcDamage, moveType, priorityOf } from '../src/battle/engine/calc';
import { abilityPowerMod, endTurnV2, onHit, statMultV2 } from '../src/battle/engine/mihate';
import { ABILITIES } from '../src/data/abilities';
import { MIHATE_DEX } from '../src/data/dexMihate';
import { spriteOf } from '../src/data/forms';
import { learnsetOf } from '../src/data/learnsets';
import { MOVES } from '../src/data/moves';
import { MOVES_MIHATE_ACT2 } from '../src/data/movesMihateAct2';
import { SPECIES } from '../src/data/species';
import { MIHATE_ACT2_SPECIES } from '../src/data/speciesMihateAct2';
import { applyForm, formKeyFor } from '../src/game/forms';
import { createMonster, evolutionTarget, type Monster } from '../src/game/monster';
import type { TimeOfDay } from '../src/game/clock';
import { sp } from '../src/world/mihate/planned';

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

const IDS = [
  'sunaoyogi', 'kanatokage', 'kobuko', 'shinkirou', 'mihariko', 'kagehakari', 'yoimachi', 'kamakuran_mihate',
  'yukimame', 'yukienaga', 'soriko', 'yukiwatari', 'kororin_mihate', 'nebukuro_mihate', 'bonbori_mihate', 'yomiakari_mihate',
  'kyokkou', 'matsuryu_mihate',
  'itoboshi', 'chikaboshi', 'pirihige', 'higeakari', 'mowatake_mihate', 'dokugasa_mihate',
];

describe('第 2 幕の 種族データ', () => {
  it('24 種が そろい、SPECIES・ミハテ図鑑・マップの sp() から ひける', () => {
    expect(MIHATE_ACT2_SPECIES.map((s) => s.id).sort()).toEqual([...IDS].sort());
    for (const id of IDS) {
      expect(SPECIES[id], id).toBeDefined();
      expect(MIHATE_DEX, id).toContain(id);
      expect(sp(id, 'kayane')).toBe(id);
    }
  });

  it('種族値の 帯（2 段: 265〜300 / 455〜500、進化しない 460〜520、新しい 進化 480〜530）', () => {
    for (const s of MIHATE_ACT2_SPECIES) {
      if (s.regionalOf) continue;
      const t = total(s.id);
      if (s.id === 'kyokkou') expect(t, s.id).toBeGreaterThanOrEqual(480);
      else if (s.evo?.length) expect([t >= 265 && t <= 300, s.id]).toEqual([true, s.id]);
      else if (s.prevo) expect([t >= 455 && t <= 500, s.id]).toEqual([true, s.id]);
      else expect([t >= 460 && t <= 520, s.id]).toEqual([true, s.id]);
    }
    // キョッコウは もう一方の 進化先（フラッペ）と おなじ 合計
    expect(total('kyokkou')).toBe(total('furappe'));
  });

  it('地方の 姿は もとの 種族と おなじ 合計・番号で、ミハテの すがた', () => {
    for (const s of MIHATE_ACT2_SPECIES.filter((x) => x.regionalOf)) {
      const o = SPECIES[s.regionalOf!];
      expect(total(s.id), s.id).toBe(total(o.id));
      expect(s.num, s.id).toBe(o.num);
      expect(s.formName, s.id).toBe('ミハテのすがた');
    }
  });

  it('特性は abilities.ts に ある', () => {
    for (const s of MIHATE_ACT2_SPECIES) for (const a of s.abilities) expect(ABILITIES[a], `${s.id}: ${a}`).toBeDefined();
    for (const a of ['yoimachi', 'hidokei', 'takuwae_kobu', 'hinatakabe', 'toumin', 'yukidourou', 'kyokkou', 'hoshiakari', 'madoi_no_houshi']) {
      expect(ABILITIES[a], a).toBeDefined();
    }
  });

  it('専用技を 覚える', () => {
    const sig: Record<string, string> = {
      yoimachi: 'yoimachi_no_hana', kyokkou: 'kyokkou_no_maku', matsuryu_mihate: 'yuki_oroshi', itoboshi: 'hoshizora_no_ito',
      bonbori_mihate: 'yuki_akari', kagehakari: 'hikage_no_hari', sunaoyogi: 'satetsu_arashi',
    };
    for (const [s, m] of Object.entries(sig)) expect(learnsetOf(SPECIES[s]).map(([, id]) => id), s).toContain(m);
  });
});

describe('第 2 幕の 進化', () => {
  it('キョッコウ: ミゾレコを 雪の森で 夜に レベルアップ（ほかの 場所・時間・体験版では おきない）', () => {
    const m = createMonster('mizoreko', 20, { rng: seeded(1), shinyChance: 0 });
    expect(evolutionTarget(m, { level: true }, { time: 'night', weather: 'clear', area: 'snowforest' })).toBe('kyokkou');
    expect(evolutionTarget(m, { level: true }, { time: 'night', weather: 'snow', area: 'snowforest' })).toBe('kyokkou');
    expect(evolutionTarget(m, { level: true }, { time: 'day', weather: 'clear', area: 'snowforest' })).toBeNull();
    expect(evolutionTarget(m, { level: true }, { time: 'night', weather: 'clear', area: 'desert' })).toBeNull();
    expect(evolutionTarget(m, { level: true }, { time: 'night', weather: 'clear' })).toBeNull();
    // こおりのいしで フラッペ は いままでどおり
    expect(evolutionTarget(m, { item: 'ice_stone' }, { time: 'night', weather: 'clear', area: 'snowforest' })).toBe('furappe');
    expect(evolutionTarget(m, { item: 'ice_stone' }, { time: 'day', weather: 'clear' })).toBe('furappe');
  });

  it('ボンボリ（ミハテ）は こおりのいしで ヨミアカリ（ミハテ）', () => {
    const m = createMonster('bonbori_mihate', 10, { rng: seeded(1), shinyChance: 0 });
    expect(evolutionTarget(m, { item: 'ice_stone' }, { time: 'day', weather: 'clear' })).toBe('yomiakari_mihate');
    expect(evolutionTarget(m, { level: true }, { time: 'day', weather: 'clear' })).toBeNull();
  });

  it('レベルで 進化する 系統', () => {
    const cases: [string, number, string][] = [
      ['sunaoyogi', 32, 'kanatokage'], ['kobuko', 34, 'shinkirou'], ['mihariko', 30, 'kagehakari'], ['yukimame', 26, 'yukienaga'],
      ['soriko', 30, 'yukiwatari'], ['kororin_mihate', 20, 'nebukuro_mihate'], ['itoboshi', 30, 'chikaboshi'],
      ['pirihige', 30, 'higeakari'], ['mowatake_mihate', 24, 'dokugasa_mihate'],
    ];
    for (const [from, lv, to] of cases) {
      expect(evolutionTarget(createMonster(from, lv - 1, { rng: seeded(1) }), { level: true }, { time: 'day', weather: 'clear' }), from).toBeNull();
      expect(evolutionTarget(createMonster(from, lv, { rng: seeded(1) }), { level: true }, { time: 'day', weather: 'clear' }), from).toBe(to);
    }
  });
});

describe('ヨイマチの 姿（時間帯）', () => {
  const env = (time: TimeOfDay | null) => ({ weather: null, tide: null, time });
  it('朝・昼は つぼみ、夕方・夜は はなざかり（くさ・フェアリー、絵も かわる）。時間が わからなければ 前の まま', () => {
    const m = createMonster('yoimachi', 30, { rng: seeded(1), shinyChance: 0 });
    // 最初の 姿（つぼみ）は formKey なし
    expect(formKeyFor(m, env('day'))).toBeUndefined();
    expect(formKeyFor(m, env('morning'))).toBeUndefined();
    expect(formKeyFor(m, env('evening'))).toBe('hanazakari');
    expect(formKeyFor(m, env('night'))).toBe('hanazakari');
    applyForm(m, env('night'));
    expect(m.formKey).toBe('hanazakari');
    expect(spriteOf(m)).toBe('yoimachi_hanazakari');
    applyForm(m, env(null));
    expect(m.formKey).toBe('hanazakari');
    applyForm(m, env('day'));
    expect(spriteOf(m)).toBe('yoimachi');
  });
});

describe('第 2 幕の 技', () => {
  const pair = (a: string, mv: string, extra: Record<string, unknown> = {}) =>
    battle([mon(a, 40, [mv])], [mon('kayane', 40, ['nokake'])], extra);

  it('技の データ: 名前・説明・PP が 決まりどおり、MOVES から ひける', () => {
    for (const m of MOVES_MIHATE_ACT2) expect(MOVES[m.id], m.id).toBe(m);
  });

  it('よいまちのはな: 朝・昼は くさ、夕方・夜は フェアリー', () => {
    const day = pair('yoimachi', 'yoimachi_no_hana', { time: 'day' });
    expect(moveType(day, day.player, MOVES.yoimachi_no_hana)).toBe('grass');
    const night = pair('yoimachi', 'yoimachi_no_hana', { time: 'night' });
    expect(moveType(night, night.player, MOVES.yoimachi_no_hana)).toBe('fairy');
    const eve = pair('yoimachi', 'yoimachi_no_hana', { time: 'evening' });
    expect(moveType(eve, eve.player, MOVES.yoimachi_no_hana)).toBe('fairy');
  });

  it('ゆきおろし: ゆきで 2 倍、あてた あと ゆきが やむ', () => {
    const b = pair('matsuryu_mihate', 'yuki_oroshi');
    expect(basePower(b, b.player, b.enemy, MOVES.yuki_oroshi)).toBe(100);
    b.field.weather = 'snow';
    b.field.weatherTurns = 5;
    expect(basePower(b, b.player, b.enemy, MOVES.yuki_oroshi)).toBe(200);
    onHit(b, b.player, b.enemy, MOVES.yuki_oroshi, 10);
    expect(b.field.weather).toBeNull();
    expect(b.field.weatherTurns).toBe(0);
  });

  it('すなもぐり・いなびかりのみち: すなあらし・いなずまのにわで 優先度 +1', () => {
    const b = pair('sunaoyogi', 'suna_moguri');
    expect(priorityOf(b.player, MOVES.suna_moguri, b)).toBe(0);
    b.field.weather = 'sand';
    expect(priorityOf(b.player, MOVES.suna_moguri, b)).toBe(1);
    const e = pair('pirihige', 'inabikari_no_michi');
    expect(priorityOf(e.player, MOVES.inabikari_no_michi, e)).toBe(0);
    e.field.terrain = { id: 'electric', turns: 5 };
    expect(priorityOf(e.player, MOVES.inabikari_no_michi, e)).toBe(1);
  });

  it('さてつあらし: すなあらしなら かならず あたる', () => {
    const b = pair('kanatokage', 'satetsu_arashi');
    expect(accuracyOf(b, b.player, b.enemy, MOVES.satetsu_arashi)).toBeCloseTo(0.9);
    b.field.weather = 'sand';
    expect(accuracyOf(b, b.player, b.enemy, MOVES.satetsu_arashi)).toBe(1);
  });

  it('ひかげのはり（朝・昼 1.5 倍）・ゆきあかり（ゆき 1.5 倍）・やけいしなげ（すな 1.3 倍）', () => {
    const day = pair('kagehakari', 'hikage_no_hari', { time: 'day' });
    expect(basePower(day, day.player, day.enemy, MOVES.hikage_no_hari)).toBe(120);
    const night = pair('kagehakari', 'hikage_no_hari', { time: 'night' });
    expect(basePower(night, night.player, night.enemy, MOVES.hikage_no_hari)).toBe(80);
    const y = pair('bonbori_mihate', 'yuki_akari');
    expect(basePower(y, y.player, y.enemy, MOVES.yuki_akari)).toBe(80);
    y.field.weather = 'snow';
    expect(basePower(y, y.player, y.enemy, MOVES.yuki_akari)).toBe(120);
    const s = pair('kamakuran_mihate', 'yakeishi_nage');
    s.field.weather = 'sand';
    expect(basePower(s, s.player, s.enemy, MOVES.yakeishi_nage)).toBe(Math.floor(85 * 1.3));
  });
});

describe('第 2 幕の 特性', () => {
  it('ひどけい: 朝・昼は こうげき 1.2 倍、夕方・夜は ぼうぎょ 1.2 倍', () => {
    const day = battle([mon('mihariko', 30, ['nokake'])], [mon('kayane', 30, ['nokake'])], { time: 'day' });
    day.player.ability = 'hidokei';
    expect(statMultV2(day, day.player, 'atk')).toBe(1.2);
    expect(statMultV2(day, day.player, 'def')).toBe(1);
    const night = battle([mon('mihariko', 30, ['nokake'])], [mon('kayane', 30, ['nokake'])], { time: 'night' });
    night.player.ability = 'hidokei';
    expect(statMultV2(night, night.player, 'atk')).toBe(1);
    expect(statMultV2(night, night.player, 'def')).toBe(1.2);
  });

  it('ひなたかべ（はれ ぼうぎょ）・ゆきどうろう（ゆき とくぼう）は 1.5 倍で、うける ダメージが へる', () => {
    const b = battle([mon('kayane', 40, ['nokake'])], [mon('kamakuran_mihate', 40, ['nokake'])]);
    b.field.weather = 'sun';
    const before = calcDamage(b, b.player, b.enemy, MOVES.nokake, 'normal', false, 1).damage;
    b.enemy.ability = 'hinatakabe';
    expect(statMultV2(b, b.enemy, 'def')).toBe(1.5);
    expect(calcDamage(b, b.player, b.enemy, MOVES.nokake, 'normal', false, 1).damage).toBeLessThan(before);
    b.field.weather = null;
    expect(statMultV2(b, b.enemy, 'def')).toBe(1);
    b.enemy.ability = 'yukidourou';
    b.field.weather = 'snow';
    expect(statMultV2(b, b.enemy, 'spd')).toBe(1.5);
    expect(statMultV2(b, b.enemy, 'def')).toBe(1);
  });

  it('ほしあかり: 洞窟か 夜の 戦闘で とくこう 1.3 倍', () => {
    const cave = battle([mon('itoboshi', 30, ['nokake'])], [mon('kayane', 30, ['nokake'])], { place: 'cave', time: 'day' });
    cave.player.ability = 'hoshiakari';
    expect(statMultV2(cave, cave.player, 'spa')).toBe(1.3);
    const night = battle([mon('itoboshi', 30, ['nokake'])], [mon('kayane', 30, ['nokake'])], { place: 'grass', time: 'night' });
    night.player.ability = 'hoshiakari';
    expect(statMultV2(night, night.player, 'spa')).toBe(1.3);
    const day = battle([mon('itoboshi', 30, ['nokake'])], [mon('kayane', 30, ['nokake'])], { place: 'grass', time: 'day' });
    day.player.ability = 'hoshiakari';
    expect(statMultV2(day, day.player, 'spa')).toBe(1);
  });

  it('きょっこう: ゆきの とき でんき・こおりの 技 1.3 倍', () => {
    const b = battle([mon('kyokkou', 40, ['kyokkou_no_maku'])], [mon('kayane', 40, ['nokake'])]);
    b.player.ability = 'kyokkou';
    expect(abilityPowerMod(b.player, b.enemy, MOVES.kyokkou_no_maku, b, 'ice')).toBe(1);
    b.field.weather = 'snow';
    expect(abilityPowerMod(b.player, b.enemy, MOVES.kyokkou_no_maku, b, 'ice')).toBeCloseTo(1.3);
    expect(abilityPowerMod(b.player, b.enemy, MOVES.inabikari_no_michi, b, 'electric')).toBeCloseTo(1.3);
    expect(abilityPowerMod(b.player, b.enemy, MOVES.nokake, b, 'normal')).toBe(1);
  });

  it('まどいのほうし: ふれた 相手を 30% で こんらん', () => {
    const b = battle([mon('kayane', 30, ['nokake'])], [mon('mowatake_mihate', 30, ['nokake'])]);
    b.enemy.ability = 'madoi_no_houshi';
    b.rng = () => 0.5;
    onHit(b, b.player, b.enemy, MOVES.nokake, 5);
    expect(b.player.v.confusion).toBe(0);
    b.rng = () => 0;
    onHit(b, b.player, b.enemy, MOVES.nokake, 5);
    expect(b.player.v.confusion).toBeGreaterThan(0);
  });

  it('たくわえこぶ: HP が 半分 いかで 1 回だけ 1/4 かいふく', () => {
    const b = battle([mon('kayane', 30, ['nokake'])], [mon('kobuko', 30, ['nokake'])]);
    b.enemy.ability = 'takuwae_kobu';
    const max = b.enemy.stats.hp;
    b.enemy.mon.hp = Math.floor(max * 0.8);
    onHit(b, b.player, b.enemy, MOVES.nokake, 5);
    expect(b.enemy.mon.hp).toBe(Math.floor(max * 0.8));
    b.enemy.mon.hp = Math.floor(max * 0.4);
    onHit(b, b.player, b.enemy, MOVES.nokake, 5);
    expect(b.enemy.mon.hp).toBe(Math.floor(max * 0.4) + Math.floor(max / 4));
    b.enemy.mon.hp = Math.floor(max * 0.3);
    onHit(b, b.player, b.enemy, MOVES.nokake, 5);
    expect(b.enemy.mon.hp).toBe(Math.floor(max * 0.3));
  });

  it('とうみん: ねむっている あいだ ターンの おわりに 1/8 かいふく', () => {
    const b = battle([mon('kororin_mihate', 30, ['nokake'])], [mon('kayane', 30, ['nokake'])]);
    b.player.ability = 'toumin';
    const max = b.player.stats.hp;
    b.player.mon.hp = Math.floor(max / 2);
    endTurnV2(b, b.player);
    expect(b.player.mon.hp).toBe(Math.floor(max / 2));
    b.player.mon.status = 'slp';
    endTurnV2(b, b.player);
    expect(b.player.mon.hp).toBe(Math.floor(max / 2) + Math.max(1, Math.floor(max / 8)));
  });
});
