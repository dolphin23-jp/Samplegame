import { describe, expect, it } from 'vitest';
import { computeLayout, H, W } from '../src/engine/screen';

const noSafe = { top: 0, right: 0, bottom: 0, left: 0 };

describe('computeLayout（画面の整数倍スケールとタッチ操作の配置）', () => {
  it('iPad 11インチ横向き（1180×820, DPR2）では 3 倍（1920×1080）で、画面の下に操作ボタンを置く', () => {
    const l = computeLayout(1180, 820, 2, true, noSafe);
    expect(l.mode).toBe('below');
    expect(Number.isInteger(l.devScale)).toBe(true);
    expect(l.devScale).toBe(3);
    expect(l.width).toBe((W * 3) / 2);
    expect(l.top + l.height).toBeLessThanOrEqual(820);
  });

  it('iPad 12.9/13インチ横向き（1366×1024）では 4 倍（2560×1440）で下に置く', () => {
    const l = computeLayout(1366, 1024, 2, true, { top: 24, right: 0, bottom: 20, left: 0 });
    expect(l.mode).toBe('below');
    expect(l.devScale).toBe(4);
  });

  it('タッチ無しなら操作ボタンを出さず、入る最大の整数倍にする', () => {
    const l = computeLayout(1180, 820, 2, false, noSafe);
    expect(l.mode).toBe('none');
    expect(l.devScale).toBe(Math.floor(Math.min((1180 * 2) / W, (820 * 2) / H)));
  });

  it('iPad mini 横向き（1133×744）でも 3 倍で下に置ける', () => {
    const l = computeLayout(1133, 744, 2, true, { top: 24, right: 0, bottom: 20, left: 0 });
    expect(l.mode).toBe('below');
    expect(l.devScale).toBe(3);
  });

  it('縦向きの iPad でも下に置ける', () => {
    const l = computeLayout(820, 1180, 2, true, noSafe);
    expect(l.mode).toBe('below');
    expect(l.left).toBeGreaterThanOrEqual(0);
    expect(l.left + l.width).toBeLessThanOrEqual(820);
  });

  it('横長のスマホでは左右か重ね表示になり、はみ出さない', () => {
    const l = computeLayout(844, 390, 3, true, { top: 0, right: 47, bottom: 21, left: 47 });
    expect(['sides', 'overlay']).toContain(l.mode);
    expect(l.left).toBeGreaterThanOrEqual(47);
    expect(l.left + l.width).toBeLessThanOrEqual(844 - 47 + 0.001);
  });

  it('どのサイズでも端末ピクセル上は整数倍（にじまない）', () => {
    for (const [vw, vh, dpr] of [[1024, 768, 2], [1366, 1024, 2], [1194, 834, 2], [744, 1133, 2], [1920, 1080, 1]]) {
      for (const touch of [true, false]) {
        const l = computeLayout(vw, vh, dpr, touch, noSafe);
        expect(Number.isInteger(l.devScale)).toBe(true);
        expect(l.devScale).toBeGreaterThanOrEqual(1);
      }
    }
  });
});
