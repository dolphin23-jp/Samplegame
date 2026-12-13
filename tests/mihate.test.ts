/**
 * 本編（ミハテ）の 最初の 種族（docs/v2/MONSTERS.md）の 点検。
 * - 体験版の 150 種の 覚える技が かわっていない（tests/fixtures/pilot_learnsets.json）
 * - 本編の 種族・リージョンフォームの データ、図鑑の 順、絵（戦闘・つれあるき）
 * - 潮（tideAt）と 姿（くもがわり・しおどき）
 * - 本編の 技の しくみと 特性（battle/engine/mihate.ts）
 */
import { describe, expect, it } from 'vitest';
import { Battle } from '../src/battle/engine/battle';
import { basePower, grounded, moveEffectiveness, moveType, priorityOf } from '../src/battle/engine/calc';
import { tryStatus } from '../src/battle/engine/effects';
import {
  abilityPowerMod, afterUse, beforeAttack, boostsOf, endTurnV2, entryV2, hitRange, keepsItem, noteFaint, onHit, restSleep,
  SAND_IMMUNE_V2, statusMoveV2,
} from '../src/battle/engine/mihate';
import { ABILITIES } from '../src/data/abilities';
import { MIHATE_DEX } from '../src/data/dexMihate';
import { spriteOf, withForm } from '../src/data/forms';
import { learnsetOf } from '../src/data/learnsets';
import { MOVE_LIST, MOVES, MOVES_V2 } from '../src/data/moves';
import { MONSTER_SIZES, SIZE_CLASS, SIZE_ORDER, spriteFrame } from '../src/data/sizes';
import { SPECIES, SPECIES_LIST } from '../src/data/species';
import { MIHATE_SPECIES_LIST } from '../src/data/speciesMihate';
import { tideAt } from '../src/game/clock';
import { applyForm, formKeyFor } from '../src/game/forms';
import { createMonster, speciesOf, type Monster } from '../src/game/monster';
import PILOT_LEARNSETS from './fixtures/pilot_learnsets.json';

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
const inner = (b: Battle) => b as unknown as { endOfTurn(): void };

/** 絵を data URL で読む（ファイル名 → data:image/png;base64,...） */
const monFiles = import.meta.glob('../public/sprites/monsters/*.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
const followFiles = import.meta.glob('../public/sprites/follow/*.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
const byName = (f: Record<string, string>) => new Map(Object.entries(f).map(([k, v]) => [k.split('/').pop()!, v]));
const MON_PNG = byName(monFiles);
const FOLLOW_PNG = byName(followFiles);
function pngSize(map: Map<string, string>, name: string): { w: number; h: number } | null {
  const url = map.get(name);
  if (!url) return null;
  const b = atob(url.slice(url.indexOf(',') + 1, url.indexOf(',') + 1 + 44));
  const u32 = (i: number) => ((b.charCodeAt(i) << 24) | (b.charCodeAt(i + 1) << 16) | (b.charCodeAt(i + 2) << 8) | b.charCodeAt(i + 3)) >>> 0;
  return { w: u32(16), h: u32(20) };
}

const NEW = MIHATE_SPECIES_LIST;
/** 姿ちがいの 絵の id（ヒツジグモ・シオマチ） */
const FORM_SPRITE_IDS = NEW.flatMap((s) => (s.forms ?? []).flatMap((f) => (f.sprite ? [f.sprite] : [])));

describe('体験版の 種族は かわらない', () => {
  it('150 種の 覚える技が 記録と おなじ（本編の 技は 入らない）', () => {
    const now: Record<string, string> = {};
    for (const s of SPECIES_LIST) now[s.id] = learnsetOf(s).map(([lv, id]) => `${lv}:${id}`).join(' ');
    expect(now).toEqual(PILOT_LEARNSETS);
    const v2 = new Set(MOVES_V2.map((m) => m.id));
    for (const s of SPECIES_LIST) for (const [, id] of learnsetOf(s)) expect(v2.has(id), `${s.id}: ${id}`).toBe(false);
  });

  it('体験版の 150 種は そのまま SPECIES に ある', () => {
    expect(SPECIES_LIST).toHaveLength(150);
    for (const s of SPECIES_LIST) expect(SPECIES[s.id]).toBe(s);
  });
});

describe('本編の 種族データ', () => {
  it('id が 重複せず、SPECIES から ひける', () => {
    const ids = NEW.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of NEW) expect(SPECIES[s.id], s.id).toBe(s);
    expect(NEW.length).toBeGreaterThanOrEqual(37);
  });

  it('新しい 種族は 151 番から。リージョンフォームは もとの 種族と おなじ 番号・名前', () => {
    const nums = new Set<number>();
    for (const s of NEW) {
      if (s.regionalOf) {
        const o = SPECIES[s.regionalOf];
        expect(o, s.id).toBeDefined();
        expect(s.num, s.id).toBe(o.num);
        expect(s.name, s.id).toBe(o.name);
        expect(s.formName, s.id).toBeTruthy();
        expect(s.types, s.id).not.toEqual(o.types);
      } else {
        expect(s.num, s.id).toBeGreaterThan(150);
        expect(nums.has(s.num), `${s.id} の 番号 ${s.num}`).toBe(false);
        nums.add(s.num);
      }
    }
  });

  it('特性は abilities.ts に ある。進化先と 進化前が たがいに もどる', () => {
    for (const s of NEW) {
      for (const a of [...s.abilities, ...(s.hidden ? [s.hidden] : [])]) expect(ABILITIES[a], `${s.id}: ${a}`).toBeDefined();
      for (const e of s.evo ?? []) {
        expect(SPECIES[e.to], `${s.id} → ${e.to}`).toBeDefined();
        expect(SPECIES[e.to].prevo, e.to).toBe(s.id);
      }
      if (s.prevo) expect(SPECIES[s.prevo].evo?.some((e) => e.to === s.id), s.id).toBe(true);
    }
  });

  it('時間帯で 進化する（ミズゴモリ: ゆうがた・よる、コマイ: あさ）', () => {
    expect(SPECIES.mizugomori.evo?.[0]).toMatchObject({ to: 'yuukage', level: 18, time: ['evening', 'night'] });
    expect(SPECIES.komai.evo?.[0]).toMatchObject({ to: 'bugakuhime', level: 28, time: ['morning'] });
  });

  it('図鑑の 文章と 絵の 説明が 決まりの 範囲', () => {
    for (const s of NEW) {
      expect(s.dex.category.endsWith('モンスター'), s.id).toBe(true);
      expect(s.dex.text.endsWith('。'), s.id).toBe(true);
      const kana = [...s.dex.text.replace(/ /g, '')].length;
      expect(kana, `${s.id}: ${s.dex.text}`).toBeGreaterThanOrEqual(30);
      expect(kana, `${s.id}: ${s.dex.text}`).toBeLessThanOrEqual(60);
      expect(s.art, s.id).not.toMatch(/'/);
      expect(s.learnset, s.id).toBeUndefined();
    }
  });

  it('ミハテ図鑑の 順に 新しい 種族が すべて のり、重複が ない', () => {
    expect(new Set(MIHATE_DEX).size).toBe(MIHATE_DEX.length);
    for (const s of NEW) expect(MIHATE_DEX, s.id).toContain(s.id);
  });

  it('本編の 種族は 専用技を 覚え、覚える技は すべて ある', () => {
    for (const s of NEW) {
      const ls = learnsetOf(s);
      expect(ls.length, s.id).toBeGreaterThan(4);
      for (const [, id] of ls) expect(MOVES[id], `${s.id}: ${id}`).toBeDefined();
    }
    const has = (sp: string, mv: string) => learnsetOf(SPECIES[sp]).some(([, id]) => id === mv);
    expect(has('mebaku', 'michihiraki')).toBe(true);
    expect(has('hitsujigumo', 'mukumuku_gumo')).toBe(true);
    expect(has('mizugomori', 'yuugure_no_mure')).toBe(true);
    // 専用技は ほかの 種族の 自動生成に 入らない
    expect(has('hikoro', 'mukumuku_gumo')).toBe(false);
  });
});

describe('本編の 技の データ', () => {
  it('id が 体験版の 技と かさならず、MOVES から ひける', () => {
    const pilot = new Set(MOVE_LIST.map((m) => m.id));
    for (const m of MOVES_V2) {
      expect(pilot.has(m.id), m.id).toBe(false);
      expect(MOVES[m.id], m.id).toBe(m);
    }
  });

  it('条件の ある 技には 条件で かわる 中身が ある', () => {
    for (const m of MOVES_V2) {
      if (m.condPower || m.condPrio || m.condHits || m.condBoosts) expect(m.cond, m.id).toBeDefined();
    }
  });
});

describe('潮（tideAt）', () => {
  it('0〜5 時・12〜17 時は みちしお、6〜11 時・18〜23 時は ひきしお', () => {
    expect(tideAt(0)).toBe('high');
    expect(tideAt(5 * 60 + 59)).toBe('high');
    expect(tideAt(6 * 60)).toBe('low');
    expect(tideAt(11 * 60 + 59)).toBe('low');
    expect(tideAt(12 * 60)).toBe('high');
    expect(tideAt(18 * 60)).toBe('low');
    expect(tideAt(23 * 60 + 59)).toBe('low');
    expect(tideAt(24 * 60)).toBe('high');
    expect(tideAt(-1)).toBe('low');
    expect(tideAt({ minute: 13 * 60 })).toBe('high');
  });
});

describe('姿（くもがわり・しおどき）', () => {
  it('ヒツジグモは フィールドの 天気の 姿。天気が わからなければ 前の まま', () => {
    const m = createMonster('hitsujigumo', 20, { shinyChance: 0 });
    expect(formKeyFor(m, { weather: 'rain', tide: null })).toBe('kosame');
    expect(formKeyFor(m, { weather: 'storm', tide: null })).toBe('kosame');
    expect(formKeyFor(m, { weather: 'sun', tide: null })).toBe('hizakari');
    expect(formKeyFor(m, { weather: 'sand', tide: null })).toBe('sunabokori');
    expect(formKeyFor(m, { weather: 'snow', tide: null })).toBe('yukimoyoi');
    expect(formKeyFor(m, { weather: 'fog', tide: null })).toBe('asagiri');
    expect(formKeyFor(m, { weather: 'clear', tide: null })).toBeUndefined();
    expect(applyForm(m, { weather: 'rain', tide: null })).toBe(true);
    expect(m.formKey).toBe('kosame');
    expect(speciesOf(m).types).toEqual(['water', 'flying']);
    expect(spriteOf(m)).toBe('hitsujigumo_kosame');
    expect(applyForm(m, { weather: null, tide: null })).toBe(false);
    expect(m.formKey).toBe('kosame');
    expect(applyForm(m, { weather: 'cloudy', tide: 'low' })).toBe(true);
    expect(m.formKey).toBeUndefined();
    expect(speciesOf(m).types).toEqual(['normal', 'flying']);
    expect(spriteOf(m)).toBe('hitsujigumo');
  });

  it('シオマチは 潮の 姿（ひきしおで じめん・かくとう、HP は 最大 HP の かわった ぶん だけ）', () => {
    const m = createMonster('shiomachi', 30, { shinyChance: 0 });
    expect(formKeyFor(m, { weather: 'rain', tide: 'high' })).toBeUndefined();
    const hp0 = m.hp;
    expect(applyForm(m, { weather: 'clear', tide: 'low' })).toBe(true);
    expect(m.formKey).toBe('hikishio');
    expect(speciesOf(m).types).toEqual(['ground', 'fighting']);
    expect(spriteOf(m)).toBe('shiomachi_hikishio');
    expect(m.hp).toBe(hp0);
    expect(withForm(SPECIES.shiomachi, 'hikishio').base).toEqual([80, 105, 85, 50, 70, 80]);
    expect(applyForm(m, { weather: null, tide: null })).toBe(false);
    expect(applyForm(m, { weather: null, tide: 'high' })).toBe(true);
    expect(m.formKey).toBeUndefined();
  });

  it('姿の ない 種族は かわらない', () => {
    const m = createMonster('mebaku', 10, { shinyChance: 0 });
    expect(applyForm(m, { weather: 'rain', tide: 'low' })).toBe(false);
    expect(spriteOf(m)).toBe('mebaku');
  });

  it('戦闘では 姿の タイプを つかう', () => {
    const h = mon('hitsujigumo', 30, ['mukumuku_gumo'], { formKey: 'hizakari' });
    const b = battle([h], [mon('mebaku', 30, ['nokake'])]);
    expect(b.player.types).toEqual(['fire', 'flying']);
    // むくむくぐもは 使う者の 1 つめの タイプ
    expect(moveType(b, b.player, MOVES.mukumuku_gumo)).toBe('fire');
    expect(moveType(b, b.enemy, MOVES.mukumuku_gumo)).toBe('grass');
  });
});

describe('本編の 技の しくみ', () => {
  const pair = (a: string, mv: string, extra: Record<string, unknown> = {}) =>
    battle([mon(a, 40, [mv])], [mon('kayane', 40, ['nokake'])], extra);

  it('天気で 威力が かわる（しおどきのなみ: あめで 2 倍、ゆきしまき: ゆきで 1.5 倍）', () => {
    const b = pair('hariko', 'shiodoki_no_nami');
    const mv = MOVES.shiodoki_no_nami;
    const p0 = basePower(b, b.player, b.enemy, mv);
    b.field.weather = 'rain';
    expect(basePower(b, b.player, b.enemy, mv)).toBe(p0 * 2);
    b.field.weather = 'snow';
    expect(basePower(b, b.player, b.enemy, mv)).toBe(p0);
    const y = MOVES.yuki_shimaki;
    expect(basePower(b, b.player, b.enemy, y)).toBe(Math.floor(70 * 1.5));
  });

  it('フィールド・おいかぜで 威力が かわる（やきはらい・まわりでんき）', () => {
    const b = pair('hikoro', 'yakiharai');
    const yk = MOVES.yakiharai;
    expect(basePower(b, b.player, b.enemy, yk)).toBe(80);
    b.field.terrain = { id: 'grassy', turns: 5 };
    expect(basePower(b, b.player, b.enemy, yk)).toBe(120);
    const md = MOVES.mawari_denki;
    expect(basePower(b, b.player, b.enemy, md)).toBe(75);
    b.sides[0].tailwind = 3;
    expect(basePower(b, b.player, b.enemy, md)).toBe(150);
  });

  it('こおりすべり: ゆきで 優先度 +1', () => {
    const b = pair('hariko', 'koori_suberi');
    const mv = MOVES.koori_suberi;
    expect(priorityOf(b.player, mv, b)).toBe(0);
    b.field.weather = 'snow';
    expect(priorityOf(b.player, mv, b)).toBe(1);
    expect(priorityOf(b.player, mv)).toBe(0);
  });

  it('ゆうぐれのむれ: ふだんは 2〜5 回、ゆうがた・よるは 5 回 あたる', () => {
    const night = pair('mizugomori', 'yuugure_no_mure', { time: 'night' });
    expect(hitRange(night, night.player, MOVES.yuugure_no_mure)).toEqual([5, 5]);
    const day = pair('mizugomori', 'yuugure_no_mure', { time: 'day' });
    expect(hitRange(day, day.player, MOVES.yuugure_no_mure)).toEqual(MOVES.yuugure_no_mure.hits);
    expect(MOVES.yuugure_no_mure.hits).toEqual([2, 5]);
  });

  it('のぼりきりゅう・さてつのよろい: 天気で 能力の 上がり方が かわる', () => {
    const b = pair('piichiku', 'nobori_kiryuu');
    expect(boostsOf(b, b.player, MOVES.nobori_kiryuu)).toEqual({ spe: 1 });
    expect(boostsOf(b, b.player, MOVES.satetsu_no_yoroi)).toEqual({ def: 1 });
    b.field.weather = 'sun';
    expect(boostsOf(b, b.player, MOVES.nobori_kiryuu)).toEqual({ spe: 2 });
    b.field.weather = 'sand';
    expect(boostsOf(b, b.player, MOVES.satetsu_no_yoroi)).toEqual({ def: 1, spd: 1 });
  });

  it('ゆうれいぶね: ゴーストと みずの 2 つの タイプで 相性を みる', () => {
    const fire = battle([mon('noroshigami', 40, ['yuureibune'])], [mon('hikoro', 40, ['nokake'])]);
    expect(moveEffectiveness(fire, fire.player, fire.enemy, MOVES.yuureibune)).toBe(2);
    const grass = battle([mon('noroshigami', 40, ['yuureibune'])], [mon('mebaku', 40, ['nokake'])]);
    expect(moveEffectiveness(grass, grass.player, grass.enemy, MOVES.yuureibune)).toBe(0.5);
  });

  it('こおりわりのつの: 相手の 場の かべを こわす', () => {
    const b = pair('namibari', 'koori_wari_no_tsuno');
    b.sides[1].reflect = 5;
    b.sides[1].lightScreen = 3;
    beforeAttack(b, b.player, b.enemy, MOVES.koori_wari_no_tsuno);
    expect(b.sides[1].reflect).toBe(0);
    expect(b.sides[1].lightScreen).toBe(0);
    // ほかの 技では こわれない
    b.sides[1].reflect = 5;
    beforeAttack(b, b.player, b.enemy, MOVES.nokake);
    expect(b.sides[1].reflect).toBe(5);
  });

  it('こけのふとん: あめで 2/3、はれで 1/4、ふだんは 1/2 かいふく', () => {
    for (const [w, frac] of [[null, 1 / 2], ['rain', 2 / 3], ['sun', 1 / 4]] as const) {
      const b = pair('mebaku', 'koke_no_futon');
      b.field.weather = w;
      b.player.mon.hp = 1;
      expect(statusMoveV2(b, b.player, MOVES.koke_no_futon)).toBe(true);
      expect(b.player.mon.hp, String(w)).toBe(1 + Math.floor(b.player.stats.hp * frac));
    }
  });

  it('ふわりいと: 3 ターン 浮いて じめんの 技を うけず、すばやさ +1', () => {
    const b = pair('itomaki_mihate', 'fuwari_ito');
    const c = b.player;
    expect(grounded(c)).toBe(false); // ひこうタイプ
    const g = battle([mon('ayatori', 40, ['fuwari_ito'])], [mon('kayane', 40, ['nokake'])]);
    const a = g.player;
    const was = grounded(a);
    statusMoveV2(g, a, MOVES.fuwari_ito);
    expect(a.v.float).toBe(3);
    expect(a.boosts.spe).toBe(1);
    expect(grounded(a)).toBe(false);
    endTurnV2(g, a); endTurnV2(g, a);
    expect(grounded(a)).toBe(false);
    endTurnV2(g, a);
    expect(a.v.float).toBe(0);
    expect(grounded(a)).toBe(was);
  });

  it('ふゆごもり: ゆきなら ねむりが 短い', () => {
    const b = pair('zazenbo', 'fuyugomori');
    expect(restSleep(b, b.player, MOVES.fuyugomori)).toBe(3);
    b.field.weather = 'snow';
    expect(restSleep(b, b.player, MOVES.fuyugomori)).toBe(2);
  });

  it('やきはらい: わかばのにわを けす', () => {
    const b = pair('hikoro', 'yakiharai');
    b.field.terrain = { id: 'grassy', turns: 5 };
    onHit(b, b.player, b.enemy, MOVES.yakiharai, 10);
    expect(b.field.terrain).toBeNull();
  });
});

describe('本編の 特性', () => {
  it('あとおい: その ターンに 出てきた 相手へ 1.5 倍。ひばりごえ: 音の 技 1.3 倍', () => {
    const b = battle([mon('hikoro', 30, ['nokake'])], [mon('kayane', 30, ['nokake'])]);
    b.player.ability = 'atooi';
    b.enemy.v.turnsOut = 0;
    expect(abilityPowerMod(b.player, b.enemy, MOVES.nokake)).toBe(1.5);
    b.enemy.v.turnsOut = 1;
    expect(abilityPowerMod(b.player, b.enemy, MOVES.nokake)).toBe(1);
    b.player.ability = 'hibarigoe';
    expect(abilityPowerMod(b.player, b.enemy, MOVES.hibari_no_koe)).toBeCloseTo(1.3);
    expect(abilityPowerMod(b.player, b.enemy, MOVES.nokake)).toBe(1);
  });

  it('むれのきずな: 味方が たおれた ターンに 出てくると こうげき・すばやさ +1', () => {
    const b = battle([mon('hanekoma', 30, ['nokake']), mon('hanekoma', 30, ['nokake'])], [mon('kayane', 30, ['nokake'])]);
    const c = b.player;
    c.ability = 'mure_no_kizuna';
    b.field.turn = 3;
    entryV2(b, c);
    expect(c.boosts.atk).toBe(0);
    noteFaint(b, 0);
    entryV2(b, c);
    expect(c.boosts.atk).toBe(1);
    expect(c.boosts.spe).toBe(1);
    b.field.turn = 4;
    entryV2(b, c);
    expect(c.boosts.atk).toBe(1);
  });

  it('すみかえ: もちものを おとされない・うばわれない・入れかえられない', () => {
    const knock = MOVE_LIST.find((m) => m.special === 'knock_off')!;
    const thief = MOVE_LIST.find((m) => m.special === 'thief')!;
    const trick = MOVE_LIST.find((m) => m.special === 'trick')!;
    for (const mv of [knock, thief, trick]) {
      const y = mon('yadomochi', 40, ['nokake'], { item: 'super_belt' });
      const b = battle([mon('susurou', 60, [mv.id], { item: mv.special === 'trick' ? 'power_band' : null })], [y]);
      b.enemy.ability = 'sumikae';
      b.submit({ kind: 'move', slot: 0 });
      expect(y.item, mv.id).toBe('super_belt');
    }
    const b = battle([mon('hikoro', 10, ['nokake'])], [mon('yadomochi', 10, ['nokake'], { item: 'super_belt' })]);
    b.enemy.ability = 'sumikae';
    expect(keepsItem(b, b.enemy)).toBe(true);
    b.enemy.ability = 'none';
    expect(keepsItem(b, b.enemy)).toBe(false);
  });

  it('くもがわり: すなあらしの ダメージを うけない', () => {
    expect(SAND_IMMUNE_V2).toContain('kumogawari');
    const b = battle([mon('hitsujigumo', 30, ['nokake'])], [mon('kayane', 30, ['nokake'])]);
    b.player.ability = 'kumogawari';
    b.field.weather = 'sand';
    b.field.weatherTurns = 5;
    const p0 = b.player.mon.hp;
    const e0 = b.enemy.mon.hp;
    inner(b).endOfTurn();
    expect(b.player.mon.hp).toBe(p0);
    expect(b.enemy.mon.hp).toBeLessThan(e0);
  });

  it('どくのはなびら: 攻撃を うけると 30% で 相手を どくに', () => {
    const b = battle([mon('hikoro', 30, ['nokake'])], [mon('komai', 30, ['nokake'])]);
    b.enemy.ability = 'doku_no_hanabira';
    b.rng = () => 0.5;
    onHit(b, b.player, b.enemy, MOVES.nokake, 10);
    expect(b.player.mon.status).toBeNull();
    b.rng = () => 0;
    onHit(b, b.player, b.enemy, MOVES.nokake, 10);
    expect(b.player.mon.status).toBe('psn');
  });

  it('はつねつ: こおりの 技で かいふくし、こおらない', () => {
    const shimo = MOVE_LIST.find((m) => m.type === 'ice' && m.cat === 'spec' && m.power > 0 && !m.special)!;
    const z = mon('zazenbo', 30, ['koke_no_futon']);
    const b = battle([mon('hariko', 60, [shimo.id])], [z]);
    b.enemy.ability = 'hatsunetsu';
    z.hp = Math.floor(b.enemy.stats.hp / 2);
    const h0 = z.hp;
    b.submit({ kind: 'move', slot: 0 });
    expect(z.hp).toBeGreaterThanOrEqual(h0);
    expect(tryStatus(b, b.player, b.enemy, 'frz', false)).toBe(false);
  });

  it('まわりだす: かぜの 技を つかう・うけると とくこう +1', () => {
    const wind = MOVE_LIST.find((m) => m.flags?.includes('wind') && m.cat === 'spec')!;
    const b = battle([mon('kazaguru', 30, [wind.id])], [mon('kazaguru', 30, ['nokake'])]);
    b.player.ability = 'mawaridasu';
    b.enemy.ability = 'mawaridasu';
    afterUse(b, b.player, wind);
    expect(b.player.boosts.spa).toBe(1);
    afterUse(b, b.player, MOVES.nokake);
    expect(b.player.boosts.spa).toBe(1);
    onHit(b, b.player, b.enemy, wind, 10);
    expect(b.enemy.boosts.spa).toBe(1);
  });

  it('あかはら: ふれた 相手を 30% で もうどくに', () => {
    const contact = MOVES.nokake;
    const s = mon('sansho_mihate', 70, ['koke_no_futon']);
    const b = battle([mon('hikoro', 20, ['nokake'])], [s]);
    b.enemy.ability = 'akahara';
    b.rng = () => 0;
    b.submit({ kind: 'move', slot: 0 });
    expect(contact.flags).toContain('contact');
    expect(b.player.mon.status).toBe('tox');
  });

  it('どくぬま: 場に 出ると 相手の 足もとに どくびしを 1 つ（2 つまで）', () => {
    const b = battle([mon('yagori_mihate', 30, ['nokake'])], [mon('kayane', 30, ['nokake'])]);
    b.player.ability = 'dokunuma';
    entryV2(b, b.player);
    expect(b.sides[1].hazards.tspikes).toBe(1);
    entryV2(b, b.player);
    entryV2(b, b.player);
    expect(b.sides[1].hazards.tspikes).toBe(2);
    expect(b.sides[0].hazards.tspikes).toBe(0);
  });
});

describe('本編の 種族の 絵', () => {
  it('すべての 種族・姿に サイズクラスと 正面・背面の 絵が ある', () => {
    for (const id of [...NEW.map((s) => s.id), ...FORM_SPRITE_IDS]) {
      expect(SIZE_ORDER, id).toContain(SIZE_CLASS[id]);
      expect(pngSize(MON_PNG, `${id}_front.png`), `${id}_front`).toEqual(spriteFrame(id, 'front'));
      expect(pngSize(MON_PNG, `${id}_back.png`), `${id}_back`).toEqual(spriteFrame(id, 'back'));
      const big = pngSize(MON_PNG, `${id}_front_big.png`);
      if (MONSTER_SIZES[id].big) expect(big, `${id}_front_big`).toEqual(spriteFrame(id, 'front_big'));
      else expect(big, `${id}_front_big は いらない`).toBeNull();
    }
  });

  it('リージョンフォームは もとの 種族と おなじ クラス。進化で 小さく ならない', () => {
    for (const s of NEW) {
      if (s.regionalOf) expect(SIZE_CLASS[s.id], s.id).toBe(SIZE_CLASS[s.regionalOf]);
      for (const e of s.evo ?? []) {
        expect(SIZE_ORDER.indexOf(SIZE_CLASS[e.to]), `${s.id} → ${e.to}`).toBeGreaterThanOrEqual(SIZE_ORDER.indexOf(SIZE_CLASS[s.id]));
      }
    }
  });

  it('つれあるきの 絵（6 コマ、コマの 幅は 偶数）が ある', () => {
    for (const id of [...NEW.map((s) => s.id), ...FORM_SPRITE_IDS]) {
      const z = pngSize(FOLLOW_PNG, `${id}.png`);
      expect(z, id).not.toBeNull();
      expect(z!.w % 6, id).toBe(0);
      expect((z!.w / 6) % 2, id).toBe(0);
    }
  });
});
