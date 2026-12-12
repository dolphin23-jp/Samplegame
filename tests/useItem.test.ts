import { describe, expect, it, vi } from 'vitest';

// 種族と技は他のファイルの作業に左右されないよう、テスト用の小さなデータに差しかえる
vi.mock('../src/data/moves', () => {
  const t = (id: string, name: string, type: string, cat: string, power: number, pp: number) =>
    ({ id, name, type, cat, power, acc: 100, pp, desc: 'テストよう の わざ。' });
  const list = [
    t('t_tackle', 'テストアタック', 'normal', 'phys', 40, 35),
    t('t_growl', 'テストなきごえ', 'normal', 'status', 0, 40),
    t('t_ember', 'テストひのこ', 'fire', 'spec', 40, 25),
    t('t_kick', 'テストキック', 'fighting', 'phys', 60, 20),
    t('t_blaze', 'テストかえん', 'fire', 'spec', 90, 15),
    t('t_wave', 'テストなみ', 'water', 'spec', 90, 15),
  ];
  return { MOVE_LIST: list, MOVES: Object.fromEntries(list.map((m) => [m.id, m])) };
});

vi.mock('../src/data/species', () => {
  const common = {
    abilities: ['blaze'], catchRate: 45, expYield: 60, growth: 'medium_fast', evYield: {}, habitat: ['field'],
    rarity: 'common', dex: { category: 'テスト', height: 1, weight: 10, text: 'テスト' }, art: '',
  };
  const fireLs = [[1, 't_tackle'], [1, 't_growl'], [5, 't_ember'], [10, 't_kick'], [16, 't_blaze']];
  return {
    SPECIES: {
      hibana: { ...common, id: 'hibana', num: 1, name: 'ヒバナ', types: ['fire'], base: [45, 50, 45, 60, 50, 60], evo: [{ to: 'hibanaryu', level: 16 }], learnset: fireLs },
      hibanaryu: { ...common, id: 'hibanaryu', num: 2, name: 'ヒバナリュウ', types: ['fire'], base: [65, 70, 60, 85, 65, 80], prevo: 'hibana', learnset: fireLs },
      shizuku: { ...common, id: 'shizuku', num: 3, name: 'シズク', types: ['water'], base: [50, 45, 50, 55, 50, 45], evo: [{ to: 'shizukuhime', item: 'water_stone' }], learnset: [[1, 't_tackle'], [1, 't_growl']] },
      shizukuhime: { ...common, id: 'shizukuhime', num: 4, name: 'シズクヒメ', types: ['water'], base: [75, 60, 70, 95, 80, 65], prevo: 'shizuku', learnset: [[1, 't_tackle']] },
    },
  };
});

import { MAX_LEVEL } from '../src/data/growth';
import { ITEMS, registerItems } from '../src/data/items';
import { createMonster, EV_MAX, maxHp, maxPp, type Monster } from '../src/game/monster';
import { canUseInBattle, canUseOutside, isBattleItem, NO_EFFECT, targetsMonster, tmCompat, useOutside } from '../src/game/useItem';
import { newSave } from '../src/save/save';

registerItems([{ id: 'tm_test_blaze', name: 'わざのまきもの99', pocket: 'tm', price: 0, tmMove: 't_blaze', desc: 'テスト' }]);

const mk = (species = 'hibana', level = 10, opts: Parameters<typeof createMonster>[2] = {}): Monster =>
  createMonster(species, level, { nature: 'がんばりや', shinyChance: 0, ...opts });
const save = newSave();

describe('HP の回復', () => {
  it('へった HP を道具の量だけ回復し、最大をこえない', () => {
    const m = mk();
    const max = maxHp(m);
    m.hp = max - 25;
    const r = useOutside(save, m, 'drop_s');
    expect(r.ok).toBe(true);
    expect(m.hp).toBe(max - 5);
    expect(r.text).toContain('20 かいふくした');
    const r2 = useOutside(save, m, 'drop_m');
    expect(r2.ok).toBe(true);
    expect(m.hp).toBe(max);
    expect(r2.text).toContain('5 かいふくした');
  });

  it('HP が満タン・ひんしのときは効果がない', () => {
    const m = mk();
    expect(canUseOutside(m, 'drop_s')).toBe(false);
    expect(useOutside(save, m, 'drop_s')).toEqual({ ok: false, text: NO_EFFECT });
    m.hp = 0;
    expect(canUseOutside(m, 'drop_max')).toBe(false);
    expect(useOutside(save, m, 'drop_max').ok).toBe(false);
    expect(m.hp).toBe(0);
  });

  it('割合で回復するきのみ', () => {
    const m = mk();
    m.hp = 1;
    expect(useOutside(save, m, 'full_berry').ok).toBe(true);
    expect(m.hp).toBe(1 + Math.floor(maxHp(m) * 0.25));
  });
});

describe('状態異常の回復', () => {
  it('合った状態異常だけ治す', () => {
    const m = mk();
    m.status = 'brn';
    expect(canUseOutside(m, 'cure_psn')).toBe(false);
    expect(useOutside(save, m, 'cure_psn').ok).toBe(false);
    expect(m.status).toBe('brn');
    const r = useOutside(save, m, 'cure_brn');
    expect(r.ok).toBe(true);
    expect(m.status).toBeNull();
  });

  it('どくけしそうは もうどくも治し、なんでもなおしは何でも治す', () => {
    const m = mk();
    m.status = 'tox';
    expect(useOutside(save, m, 'cure_psn').ok).toBe(true);
    m.status = 'slp';
    m.sleep = 2;
    const r = useOutside(save, m, 'cure_all');
    expect(r.ok).toBe(true);
    expect(r.text).toContain('めを さました');
    expect(m.status).toBeNull();
    expect(m.sleep).toBeUndefined();
    expect(useOutside(save, m, 'cure_all').ok).toBe(false);
  });

  it('ばんのうしずくは HP と状態異常を両方治す', () => {
    const m = mk();
    m.hp = 3;
    m.status = 'par';
    const r = useOutside(save, m, 'drop_all');
    expect(r.ok).toBe(true);
    expect(m.hp).toBe(maxHp(m));
    expect(m.status).toBeNull();
    expect(r.text.split('\n').length).toBe(2);
  });
});

describe('ひんしからの回復', () => {
  it('ひんしのときだけ使え、決まった割合で戻る', () => {
    const m = mk();
    expect(canUseOutside(m, 'revive')).toBe(false);
    m.hp = 0;
    m.status = 'psn';
    expect(canUseOutside(m, 'revive')).toBe(true);
    expect(useOutside(save, m, 'revive').ok).toBe(true);
    expect(m.hp).toBe(Math.floor(maxHp(m) / 2));
    expect(m.status).toBeNull();
    m.hp = 0;
    useOutside(save, m, 'revive_max');
    expect(m.hp).toBe(maxHp(m));
  });
});

describe('PP の回復', () => {
  it('選んだ技だけ回復する（技を選ばないと使えない）', () => {
    const m = mk();
    const s = m.moves[0];
    expect(canUseOutside(m, 'pp_drop')).toBe(false);
    s.pp = 1;
    expect(canUseOutside(m, 'pp_drop')).toBe(true);
    expect(canUseOutside(m, 'pp_drop', 1)).toBe(false);
    expect(useOutside(save, m, 'pp_drop').ok).toBe(false);
    expect(useOutside(save, m, 'pp_drop', 1).ok).toBe(false);
    const r = useOutside(save, m, 'pp_drop', 0);
    expect(r.ok).toBe(true);
    expect(s.pp).toBe(11);
    useOutside(save, m, 'pp_spring', 0);
    expect(s.pp).toBe(maxPp(s));
  });

  it('全部の技を回復する道具', () => {
    const m = mk();
    m.moves.forEach((s) => { s.pp = 0; });
    expect(useOutside(save, m, 'pp_all').ok).toBe(true);
    m.moves.forEach((s) => expect(s.pp).toBe(Math.min(10, maxPp(s))));
  });
});

describe('努力値', () => {
  it('エキスで 10 ふえ、上限では効果がない', () => {
    const m = mk();
    expect(useOutside(save, m, 'ex_atk').ok).toBe(true);
    expect(m.evs.atk).toBe(10);
    m.evs.atk = EV_MAX;
    const r = useOutside(save, m, 'ex_atk');
    expect(r.ok).toBe(false);
    expect(r.text).toContain('もう あがらない');
    m.evs = { hp: 252, atk: 6, def: 252, spa: 0, spd: 0, spe: 0 };
    expect(canUseOutside(m, 'ex_spe')).toBe(false);
  });

  it('わすれのみで すべて 0 にもどる（もともと 0 なら効果なし）', () => {
    const m = mk();
    expect(useOutside(save, m, 'forget_berry').ok).toBe(false);
    m.evs = { hp: 100, atk: 0, def: 4, spa: 0, spd: 0, spe: 252 };
    expect(useOutside(save, m, 'forget_berry').ok).toBe(true);
    expect(m.evs).toEqual({ hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 });
  });
});

describe('せいちょうキャンディ', () => {
  it('レベルが 1 あがり、結果を返す', () => {
    const m = mk('hibana', 7);
    const r = useOutside(save, m, 'grow_candy');
    expect(r.ok).toBe(true);
    expect(m.level).toBe(8);
    expect(r.levels?.[0].level).toBe(8);
    expect(r.evolveTo).toBeUndefined();
  });

  it('技がいっぱいなら覚えたい技は pending に入り、進化レベルなら進化先を返す', () => {
    const m = mk('hibana', 15);
    expect(m.moves.length).toBe(4);
    const r = useOutside(save, m, 'grow_candy');
    expect(r.levels?.[0].pending).toEqual(['t_blaze']);
    expect(r.evolveTo).toBe('hibanaryu');
    m.item = 'stay_stone';
    m.level = 15;
    expect(useOutside(save, m, 'grow_candy').evolveTo).toBeUndefined();
  });

  it('レベル 100 では効果がない', () => {
    const m = mk('hibana', MAX_LEVEL);
    expect(canUseOutside(m, 'grow_candy')).toBe(false);
    expect(useOutside(save, m, 'grow_candy').ok).toBe(false);
  });
});

describe('進化の石・わざのまきもの・ミント', () => {
  it('合う石なら進化先を返し、合わなければ効果なし（その場では進化させない）', () => {
    const m = mk('shizuku', 10);
    expect(useOutside(save, m, 'fire_stone').ok).toBe(false);
    const r = useOutside(save, m, 'water_stone');
    expect(r).toMatchObject({ ok: true, evolveTo: 'shizukuhime' });
    expect(m.species).toBe('shizuku');
  });

  it('わざのまきもの: 覚えられるか・もう覚えているかを判定する', () => {
    const fire = mk('hibana', 10);
    expect(tmCompat(fire, 't_blaze')).toBe('ok');
    expect(useOutside(save, fire, 'tm_test_blaze')).toMatchObject({ ok: true, learn: 't_blaze' });
    const water = mk('shizuku', 10);
    const r = useOutside(save, water, 'tm_test_blaze');
    expect(r.ok).toBe(false);
    expect(r.text).toContain('おぼえられない');
    const knows = mk('hibana', 20);
    expect(knows.moves.some((s) => s.id === 't_blaze')).toBe(true);
    expect(useOutside(save, knows, 'tm_test_blaze').text).toContain('もう テストかえんを おぼえている');
  });

  it('きまぐれミントは選んだ性格にする（同じ性格は効果なし）', () => {
    const m = mk();
    expect(canUseOutside(m, 'nature_mint')).toBe(true);
    expect(useOutside(save, m, 'nature_mint').ok).toBe(false);
    expect(useOutside(save, m, 'nature_mint', undefined, 'がんばりや').ok).toBe(false);
    expect(useOutside(save, m, 'nature_mint', undefined, 'ひかえめ').ok).toBe(true);
    expect(m.nature).toBe('ひかえめ');
  });

  it('手持ちに使う道具ではないものは効果なし', () => {
    const m = mk();
    m.hp = 1;
    for (const id of ['repel_s', 'capsule', 'x_atk', 'moss', 'learn_ring', 'no_such_item']) {
      expect(canUseOutside(m, id)).toBe(false);
      expect(useOutside(save, m, id).ok).toBe(false);
    }
    expect(targetsMonster('repel_s')).toBe(false);
    expect(targetsMonster('drop_s')).toBe(true);
    expect(targetsMonster('tm_test_blaze')).toBe(true);
  });
});

describe('戦闘中に使えるか', () => {
  it('回復: 減っているときだけ・ひんしには使えない', () => {
    const m = mk();
    expect(canUseInBattle(m, 'drop_s', true)).toBe(false);
    m.hp -= 1;
    expect(canUseInBattle(m, 'drop_s', false)).toBe(true);
    m.hp = 0;
    expect(canUseInBattle(m, 'drop_s', false)).toBe(false);
    expect(canUseInBattle(m, 'revive', false)).toBe(true);
  });

  it('状態異常・PP・能力アップ', () => {
    const m = mk();
    expect(canUseInBattle(m, 'cure_all', true)).toBe(false);
    m.status = 'frz';
    expect(canUseInBattle(m, 'cure_frz', true)).toBe(true);
    expect(canUseInBattle(m, 'cure_par', true)).toBe(false);
    expect(canUseInBattle(m, 'pp_drop', true)).toBe(false);
    m.moves[1].pp = 0;
    expect(canUseInBattle(m, 'pp_drop', false)).toBe(true);
    expect(canUseInBattle(m, 'x_atk', true)).toBe(true);
    expect(canUseInBattle(m, 'x_atk', false)).toBe(false);
    expect(canUseInBattle(m, 'grow_candy', true)).toBe(false);
  });

  it('戦闘で使える道具の種類', () => {
    expect(isBattleItem('capsule')).toBe(true);
    expect(isBattleItem('drop_s')).toBe(true);
    expect(isBattleItem('x_spe')).toBe(true);
    expect(isBattleItem('clear_berry')).toBe(true);
    expect(isBattleItem('grow_candy')).toBe(false);
    expect(isBattleItem('forget_berry')).toBe(false);
    expect(isBattleItem('repel_s')).toBe(false);
    expect(ITEMS.drop_s.pocket).toBe('medicine');
  });
});
