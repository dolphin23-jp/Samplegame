import { describe, expect, it } from 'vitest';
import { migrate, newSave, SAVE_VERSION } from '../src/save/save';

describe('セーブデータの読み込み（migrate）', () => {
  it('足りない項目は初期値で補う', () => {
    const s = migrate({ version: 1, flags: { a: true }, settings: { bgmVolume: 0.3 } });
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.flags).toEqual({ a: true });
    expect(s.settings.bgmVolume).toBe(0.3);
    expect(s.settings.sfxVolume).toBe(newSave().settings.sfxVolume);
    expect(s.player).toEqual(newSave().player);
  });

  it('書き出したものをそのまま読み戻せる', () => {
    const a = newSave();
    a.playSeconds = 123;
    a.player = { map: 'test_village', x: 3, y: 4, facing: 'left' };
    const b = migrate(JSON.parse(JSON.stringify(a)));
    expect(b).toEqual(a);
  });

  it('新しすぎるバージョンや壊れたデータは拒否する', () => {
    expect(() => migrate({ version: SAVE_VERSION + 1 })).toThrow();
    expect(() => migrate(null)).toThrow();
    expect(() => migrate('abc')).toThrow();
    expect(() => migrate({})).toThrow();
  });
});
