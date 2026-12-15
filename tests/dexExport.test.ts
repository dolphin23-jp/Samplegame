import { describe, expect, it } from 'vitest';
import { collectDex } from '../tools/dex/collect';
import { ALL_SPECIES_LIST } from '../src/data/species';

describe('図鑑ページの データ（tools/dex/collect.ts）', () => {
  const d = collectDex();
  it('すべての 種族が 入る', () => {
    expect(d.species.length).toBe(ALL_SPECIES_LIST.length);
  });
  it('覚える 技は すべて 技の 一覧に ある', () => {
    const ids = new Set(d.moves.map((m) => m.id));
    for (const s of d.species) for (const id of [...s.ls.map(([, m]) => m), ...s.tm, ...s.egg]) expect(ids.has(id), `${s.id} の ${id}`).toBe(true);
  });
  it('出現表の 種族は すべて 実在し、体験版・ミハテの どちらの 場所も ある', () => {
    const sp = new Set(d.species.map((s) => s.id));
    for (const p of d.places) for (const s of p.slots) expect(sp.has(s.sp), `${p.map} の ${s.sp}`).toBe(true);
    expect(d.places.some((p) => p.game === 'trial')).toBe(true);
    expect(d.places.some((p) => p.game === 'mihate')).toBe(true);
  });
  it('トコハルの 種族は 150 しゅ すべてに 手に いれかたが ある（さけめ・いせき・しんか）', () => {
    const tk = d.species.filter((s) => s.tk);
    expect(tk.length).toBe(150);
    for (const s of tk) expect(s.get.length, s.id).toBeGreaterThan(0);
    const rift = d.places.find((p) => p.map === 'tokoharu_rift');
    expect(rift && rift.slots.length).toBeGreaterThan(50);
    expect(d.places.filter((p) => p.map.startsWith('tokoharu_ruins_')).length).toBe(2);
  });
  it('進化の 条件が 文に なっている', () => {
    for (const s of d.species) for (const e of s.evo) expect(e.how.length, `${s.id} → ${e.to}`).toBeGreaterThan(0);
  });
});
