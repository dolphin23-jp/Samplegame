import { afterEach, describe, expect, it } from 'vitest';
import { ABILITIES } from '../src/data/abilities';
import { withForm } from '../src/data/forms';
import { movesAtLevel } from '../src/data/learnsets';
import { MOVES } from '../src/data/moves';
import { ALL_SPECIES_LIST } from '../src/data/species';
import {
  attachDebugApi,
  bstOf,
  buildDebugMonster,
  filterSpecies,
  holdableItems,
  isDebugMode,
  learnableMovesFor,
  makePartyLead,
  normalizeQuery,
  partyReferenceLevel,
  recommendedMovesFor,
  regionOfSpecies,
  resetDebugMode,
  sendPartySlotToBox,
  setDebugMode,
  setMonsterLevel,
  spawnDebugMonster,
} from '../src/game/debugSpawn';
import { calcStats, createMonster, maxHp } from '../src/game/monster';
import { BOX_SIZE, newSave } from '../src/save/save';

describe('debugSpawn', () => {
  afterEach(() => {
    resetDebugMode();
  });

  it('テスト環境では既定でデバッグモード OFF（通常メニューに影響しない）', () => {
    expect(isDebugMode()).toBe(false);
  });

  it('全種族（ソラツギ・ミハテ・トコハル・つわもの）を検索・絞り込みできる', () => {
    const all = filterSpecies();
    expect(all.length).toBe(ALL_SPECIES_LIST.length);
    expect(all.length).toBeGreaterThanOrEqual(400);

    // 4 地方すべてに種族が存在する
    for (const region of ['soratsugi', 'mihate', 'tokoharu', 'tsuwamono'] as const) {
      expect(filterSpecies({ region }).length).toBeGreaterThan(0);
    }

    // ひらがな・カタカナ同一視検索
    expect(normalizeQuery('ポンハ')).toBe(normalizeQuery('ぽんは'));
    expect(filterSpecies({ query: 'ぽんは' }).some((s) => s.id === 'ponha')).toBe(true);
    expect(filterSpecies({ query: 'amakakeru' }).some((s) => s.id === 'amakakeru')).toBe(true);
    expect(filterSpecies({ query: '148' }).some((s) => s.id === 'amakakeru')).toBe(true);

    // タイプ・進化段階・ソート
    const finalFire = filterSpecies({ type: 'fire', stage: 'final', sort: 'bst_desc' });
    expect(finalFire.length).toBeGreaterThan(0);
    for (let i = 0; i < finalFire.length; i++) {
      expect(finalFire[i].types).toContain('fire');
      expect(finalFire[i].evo?.length ?? 0).toBe(0);
      if (i > 0) expect(bstOf(finalFire[i - 1])).toBeGreaterThanOrEqual(bstOf(finalFire[i]));
    }
  });

  it('全 410 種および全フォームをストーリー準拠設定でエラーなく生成できる', () => {
    for (const s of ALL_SPECIES_LIST) {
      const m = buildDebugMonster({ speciesId: s.id, level: 30, movePreset: 'level' });
      expect(m.species).toBe(s.id);
      expect(m.level).toBe(30);
      expect(m.hp).toBe(maxHp(m));
      expect(m.hp).toBeGreaterThan(0);
      expect(ABILITIES[m.ability]).toBeTruthy();
      expect(m.moves.length).toBeGreaterThan(0);
      expect(m.moves.length).toBeLessThanOrEqual(4);
      for (const mv of m.moves) expect(MOVES[mv.id]).toBeTruthy();
      expect(['soratsugi', 'mihate', 'tokoharu', 'tsuwamono']).toContain(regionOfSpecies(s));

      // 姿（フォーム）がある場合もすべて生成可能
      if (s.forms && s.forms.length > 1) {
        for (let i = 1; i < s.forms.length; i++) {
          const fk = s.forms[i].key;
          if (!fk) continue;
          const fm = buildDebugMonster({ speciesId: s.id, formKey: fk, level: 50 });
          expect(fm.formKey).toBe(fk);
          const eff = withForm(s, fk);
          expect(fm.hp).toBe(maxHp(fm));
          expect(eff.abilities.includes(fm.ability) || eff.hidden === fm.ability).toBe(true);
        }
      }
    }
  });

  it('ストーリー検証モード：手持ち平均レベル・現在Lv習得技・努力値0・図鑑非汚染', () => {
    const save = newSave();
    save.party.push(createMonster('ponha', 14), createMonster('hokuchi', 18));
    expect(partyReferenceLevel(save, 'avg')).toBe(16);
    expect(partyReferenceLevel(save, 'max')).toBe(18);
    expect(partyReferenceLevel(save, 'min')).toBe(14);

    const res = spawnDebugMonster(save, { speciesId: 'hibanagiri' });
    expect(res.ok).toBe(true);
    expect(res.where).toBe('party');
    expect(res.slot).toBe(2);
    expect(res.monster.level).toBe(16);
    expect(res.monster.evs).toEqual({ hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 });
    expect(res.monster.moves.map((x) => x.id)).toEqual(movesAtLevel(ALL_SPECIES_LIST.find((s) => s.id === 'hibanagiri')!, 16));
    // 既定では図鑑を汚さない
    expect(save.seen).not.toContain('hibanagiri');
    expect(save.caught).not.toContain('hibanagiri');

    // registerDex: true なら図鑑にも登録される
    const res2 = spawnDebugMonster(save, { speciesId: 'narukamo', level: 36, registerDex: true });
    expect(res2.ok).toBe(true);
    expect(save.seen).toContain('narukamo');
    expect(save.caught).toContain('narukamo');
  });

  it('対戦カスタムモード：夢特性・性格・努力値プリセット・個体値0・持ち物・自由技・色違い', () => {
    const save = newSave();
    const res = spawnDebugMonster(save, {
      speciesId: 'oobake',
      level: 50,
      hidden: true,
      nature: 'ようき',
      evPreset: 'AS',
      ivZero: { spe: true },
      moves: ['dashinuki_attack', 'isami_mai'],
      item: 'power_orb',
      shiny: true,
    });
    expect(res.ok).toBe(true);
    const m = res.monster;
    expect(m.hiddenAbility).toBe(true);
    expect(m.ability).toBe('prankster');
    expect(m.nature).toBe('ようき');
    expect(m.evs).toEqual({ hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 });
    expect(m.ivZero).toEqual({ spe: true });
    expect(m.moves.map((x) => x.id)).toEqual(['dashinuki_attack', 'isami_mai']);
    expect(m.item).toBe('power_orb');
    expect(m.shiny).toBe(true);

    // 個体値 0 が実数値に反映されていること
    const m31 = buildDebugMonster({ speciesId: 'oobake', level: 50, nature: 'ようき', evPreset: 'AS' });
    expect(calcStats(m).spe).toBeLessThan(calcStats(m31).spe);

    // おすすめ育成技・覚える技グループ・持たせられる道具カタログ
    const oobake = ALL_SPECIES_LIST.find((s) => s.id === 'oobake')!;
    const rec = recommendedMovesFor(oobake, 50);
    expect(rec.length).toBeGreaterThan(0);
    expect(rec.length).toBeLessThanOrEqual(4);
    const groups = learnableMovesFor(oobake, 30);
    expect(groups.levelNow.length).toBeGreaterThan(0);
    expect(holdableItems().length).toBeGreaterThan(20);
  });

  it('手持ち満員時の自動ボックス格納・安全な枠入れ替え・ベンチ操作', () => {
    const save = newSave();
    for (let i = 0; i < 6; i++) save.party.push(createMonster('ponha', 10 + i));

    // 手持ち満員 → 自動でボックス 1 へ
    const overflow = spawnDebugMonster(save, { speciesId: 'hokuchi', level: 20 });
    expect(overflow.ok).toBe(true);
    expect(overflow.where).toBe('box');
    expect(overflow.box).toBe(0);
    expect(save.boxes[0].length).toBe(1);

    // 指定枠と入れ替え → 元の手持ちは安全にボックスへ退避
    const originalLead = save.party[0];
    originalLead.hp = 1;
    const swapped = spawnDebugMonster(save, { speciesId: 'amakakeru', level: 40, destination: { replaceSlot: 0 } });
    expect(swapped.ok).toBe(true);
    expect(swapped.where).toBe('party');
    expect(swapped.slot).toBe(0);
    expect(save.party[0].species).toBe('amakakeru');
    expect(swapped.displaced?.uid).toBe(originalLead.uid);
    expect(save.boxes[0]).toContain(originalLead);
    expect(originalLead.hp).toBe(maxHp(originalLead)); // 退避時に全回復

    // 先頭入れ替え・レベル上下・ボックス送り
    expect(makePartyLead(save, 2)).toBe(true);
    expect(save.party[0].species).toBe('ponha');
    expect(save.party[2].species).toBe('amakakeru');

    setMonsterLevel(save.party[2], 25, true);
    expect(save.party[2].level).toBe(25);
    expect(save.party[2].hp).toBe(maxHp(save.party[2]));

    const sent = sendPartySlotToBox(save, 2);
    expect(sent.ok).toBe(true);
    expect(save.party.length).toBe(5);

    // 最後の 1 匹はボックス送り不可（ソフトロック防止）
    const singleSave = newSave();
    singleSave.party.push(createMonster('ponha', 10));
    expect(sendPartySlotToBox(singleSave, 0).ok).toBe(false);

    // ボックス全満杯時は入れ替えが元の個体を消さずに安全にエラー終了
    const fullSave = newSave();
    fullSave.party.push(createMonster('ponha', 10));
    for (const box of fullSave.boxes) {
      while (box.length < BOX_SIZE) box.push(createMonster('kororin', 5));
    }
    const failSwap = spawnDebugMonster(fullSave, { speciesId: 'hokuchi', level: 10, destination: { replaceSlot: 0 } });
    expect(failSwap.ok).toBe(false);
    expect(fullSave.party[0].species).toBe('ponha');
  });

  it('attachDebugApi が既存の debug プロパティを消さずに API を拡張する', () => {
    const save = newSave();
    let opened = 0;
    const game: { save: typeof save; debug?: Record<string, unknown> } = {
      save,
      debug: { existing: 42 },
    };
    attachDebugApi(game, () => { opened++; });
    expect(game.debug?.existing).toBe(42);
    const dbg = game.debug as {
      spawn: (id: string, opts?: { level?: number }) => { ok: boolean };
      heal: () => void;
      setLevel: (slot: number, lv: number) => { level: number } | null;
      openSpawner: () => void;
      listSpecies: (q?: string) => unknown[];
      party: () => unknown[];
    };
    expect(dbg.spawn('pachahashi', { level: 12 }).ok).toBe(true);
    save.party[0].hp = 1;
    dbg.heal();
    expect(save.party[0].hp).toBe(maxHp(save.party[0]));
    expect(dbg.setLevel(0, 30)?.level).toBe(30);
    expect(dbg.party().length).toBe(1);
    expect(dbg.listSpecies('パチャ').length).toBeGreaterThan(0);
    dbg.openSpawner();
    expect(opened).toBe(1);

    // setDebugMode は localStorage が無い環境でも例外を投げない
    expect(() => setDebugMode(true)).not.toThrow();
  });
});
