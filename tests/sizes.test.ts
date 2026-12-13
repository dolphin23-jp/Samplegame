/**
 * モンスターの絵の大きさ（サイズクラス）の点検。
 * - すべての種族にクラスがあり、進化で小さくならない
 * - シンボル（フィールドに姿の見える強い個体）と伝説には、一段大きい正面の絵がある
 * - public/sprites/monsters/ の絵の大きさが、クラスの格子どおり（作り直し忘れが無いか）
 */
import { describe, expect, it } from 'vitest';
import { BACK_MAX_H, BIG_FRONT, FRONT_MAX_H, MONSTER_SIZES, SIZE_CLASS, SIZE_ORDER, spriteFrame } from '../src/data/sizes';
import { SPECIES_LIST } from '../src/data/species';
import { ALL_MAPS } from '../src/world/maps';

/** 絵を data URL で読む（ファイル名 → data:image/png;base64,...） */
const files = import.meta.glob('../public/sprites/monsters/*.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
const PNG = new Map(Object.entries(files).map(([k, v]) => [k.split('/').pop()!, v]));

/** PNG の幅と高さ（IHDR）。無ければ null */
function pngSize(name: string): { w: number; h: number } | null {
  const url = PNG.get(name);
  if (!url) return null;
  const b = atob(url.slice(url.indexOf(',') + 1, url.indexOf(',') + 1 + 44));
  const u32 = (i: number) => ((b.charCodeAt(i) << 24) | (b.charCodeAt(i + 1) << 16) | (b.charCodeAt(i + 2) << 8) | b.charCodeAt(i + 3)) >>> 0;
  return { w: u32(16), h: u32(20) };
}

describe('サイズクラス', () => {
  it('すべての種族にクラスと格子がある', () => {
    for (const s of SPECIES_LIST) {
      expect(SIZE_ORDER, s.id).toContain(SIZE_CLASS[s.id]);
      expect(MONSTER_SIZES[s.id].front, s.id).toBeGreaterThan(0);
      expect(MONSTER_SIZES[s.id].back, s.id).toBeGreaterThanOrEqual(MONSTER_SIZES[s.id].front);
    }
  });

  it('進化すると同じか大きいクラスになる', () => {
    for (const s of SPECIES_LIST) {
      for (const e of s.evo ?? []) {
        const to = e.to;
        expect(SIZE_ORDER.indexOf(SIZE_CLASS[to]), `${s.id} → ${to}`).toBeGreaterThanOrEqual(SIZE_ORDER.indexOf(SIZE_CLASS[s.id]));
      }
    }
  });

  it('シンボルと伝説には一段大きい正面の絵がある', () => {
    const want = new Set<string>();
    for (const m of ALL_MAPS) for (const o of m.objects ?? []) if (o.kind === 'symbol') want.add(o.species);
    for (const s of SPECIES_LIST) if (s.habitat.includes('special')) want.add(s.id);
    for (const id of want) {
      expect(BIG_FRONT, id).toContain(id);
      expect(MONSTER_SIZES[id].big, id).toBeGreaterThan(MONSTER_SIZES[id].front);
    }
  });
});

describe('モンスターの絵（public/sprites/monsters）', () => {
  it('正面・背面・大きい正面が、クラスの格子の 2 倍の大きさで そろっている', () => {
    for (const s of SPECIES_LIST) {
      const z = MONSTER_SIZES[s.id];
      const front = pngSize(`${s.id}_front.png`);
      expect(front, `${s.id}_front`).toEqual(spriteFrame(s.id, 'front'));
      expect(front!.h, s.id).toBeLessThanOrEqual(FRONT_MAX_H * 2);
      const back = pngSize(`${s.id}_back.png`);
      expect(back, `${s.id}_back`).toEqual(spriteFrame(s.id, 'back'));
      expect(back!.h, s.id).toBeLessThanOrEqual(BACK_MAX_H * 2);
      const big = pngSize(`${s.id}_front_big.png`);
      if (z.big) expect(big, `${s.id}_front_big`).toEqual(spriteFrame(s.id, 'front_big'));
      else expect(big, `${s.id}_front_big は いらない`).toBeNull();
    }
  });
});
