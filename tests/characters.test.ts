import { describe, expect, it } from 'vitest';
import { CHAR_H, CHAR_W, FRAMES, PLAYER_PALETTE } from '../src/overworld/characters';

describe('歩くキャラのドット絵', () => {
  it('すべてのコマが 24x32 で、パレットにない色を使っていない', () => {
    for (const [dir, frames] of Object.entries(FRAMES)) {
      frames.forEach((rows, i) => {
        expect(rows.length, `${dir} ${i}`).toBe(CHAR_H);
        rows.forEach((r, y) => {
          expect(r.length, `${dir} ${i} 行${y}`).toBe(CHAR_W);
          for (const ch of r) if (ch !== '.') expect(PLAYER_PALETTE[ch], `${dir} ${i} 行${y} 「${ch}」`).toBeDefined();
        });
      });
    }
  });
});
