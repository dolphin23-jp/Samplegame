/**
 * 特性を 変える 道具（きりかえのすず・ひめたるしずく）の点検。
 */
import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/data/items';
import { SPECIES } from '../src/data/species';
import { createMonster } from '../src/game/monster';
import { abilityTarget, canUseOutside, targetsMonster, useOutside } from '../src/game/useItem';
import { newSave } from '../src/save/save';
import { shouldRemindExport } from '../src/ui/exportReminder';

const species = Object.values(SPECIES);
const twoAbilities = species.find((s) => s.abilities.length >= 2 && s.abilities[0] !== s.abilities[1]);
const oneAbility = species.find((s) => s.abilities.length === 1);
const withHidden = species.find((s) => !!s.hidden && !s.abilities.includes(s.hidden));
const noHidden = species.find((s) => !s.hidden);

describe('特性を 変える 道具', () => {
  it('道具の データが ある（手持ちに 使う 道具）', () => {
    expect(ITEMS.switch_bell?.abilityChange).toBe('swap');
    expect(ITEMS.hidden_drop?.abilityChange).toBe('hidden');
    expect(targetsMonster('switch_bell')).toBe(true);
    expect(targetsMonster('hidden_drop')).toBe(true);
  });

  it('きりかえのすず: ふつうの 特性の もう一方に なる（もう一度で もとに もどる）', () => {
    expect(twoAbilities).toBeDefined();
    const m = createMonster(twoAbilities!.id, 20);
    m.ability = twoAbilities!.abilities[0];
    m.hiddenAbility = false;
    expect(abilityTarget(m, 'swap')).toBe(twoAbilities!.abilities[1]);
    const r = useOutside(newSave(), m, 'switch_bell');
    expect(r.ok).toBe(true);
    expect(m.ability).toBe(twoAbilities!.abilities[1]);
    useOutside(newSave(), m, 'switch_bell');
    expect(m.ability).toBe(twoAbilities!.abilities[0]);
  });

  it('きりかえのすず: 特性が 1 つの種族・かくれた特性には 効かない', () => {
    if (oneAbility) {
      const m = createMonster(oneAbility.id, 20);
      m.hiddenAbility = false;
      m.ability = oneAbility.abilities[0];
      expect(canUseOutside(m, 'switch_bell')).toBe(false);
      expect(useOutside(newSave(), m, 'switch_bell').ok).toBe(false);
    }
    if (withHidden && withHidden.abilities.length >= 2) {
      const m = createMonster(withHidden.id, 20, { hidden: true });
      expect(m.hiddenAbility).toBe(true);
      expect(canUseOutside(m, 'switch_bell')).toBe(false);
    }
  });

  it('ひめたるしずく: かくれた 特性に めざめる（2 回目は 効かない）', () => {
    expect(withHidden).toBeDefined();
    const m = createMonster(withHidden!.id, 20);
    m.hiddenAbility = false;
    m.ability = withHidden!.abilities[0];
    const r = useOutside(newSave(), m, 'hidden_drop');
    expect(r.ok).toBe(true);
    expect(m.ability).toBe(withHidden!.hidden);
    expect(m.hiddenAbility).toBe(true);
    expect(useOutside(newSave(), m, 'hidden_drop').ok).toBe(false);
  });

  it('ひめたるしずく: かくれた 特性の ない 種族には 効かない', () => {
    if (!noHidden) return;
    const m = createMonster(noHidden.id, 20);
    expect(canUseOutside(m, 'hidden_drop')).toBe(false);
  });
});

describe('書き出しの おすすめ', () => {
  it('きょう まだ 書き出して いなくて、まだ すすめて いない日だけ', () => {
    expect(shouldRemindExport('2026-12-12', null, null)).toBe(true);
    expect(shouldRemindExport('2026-12-12', '2026-12-11', '2026-12-11')).toBe(true);
    expect(shouldRemindExport('2026-12-12', '2026-12-12', null)).toBe(false);
    expect(shouldRemindExport('2026-12-12', null, '2026-12-12')).toBe(false);
  });
});
