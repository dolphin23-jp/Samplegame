import { describe, expect, it } from 'vitest';
import { CHAR_FRAMES, frameIndex, type Facing } from '../src/overworld/characters';

describe('歩行グラフィックのコマ番号', () => {
  it('4 方向 × 3 コマがシートの 12 コマに重複なく対応する', () => {
    const seen = new Set<number>();
    for (const f of ['down', 'left', 'right', 'up'] as Facing[]) {
      for (const s of [0, 1, 2] as const) {
        const i = frameIndex(f, s);
        expect(i).toBeGreaterThanOrEqual(0);
        expect(i).toBeLessThan(CHAR_FRAMES);
        seen.add(i);
      }
    }
    expect(seen.size).toBe(CHAR_FRAMES);
  });

  it('立ちのコマは各段の真ん中', () => {
    expect(frameIndex('down', 0)).toBe(1);
    expect(frameIndex('up', 0)).toBe(10);
  });
});
