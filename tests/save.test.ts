import { describe, expect, it } from 'vitest';
import { BOX_COUNT, migrate, newSave, SAVE_VERSION } from '../src/save/save';

describe('セーブデータの読み込み（migrate）', () => {
  it('v1（パイロット版）は進行を引き継がず、設定だけ残す', () => {
    const s = migrate({ version: 1, flags: { a: true }, settings: { bgmVolume: 0.3, routeBgm: 'route1' }, player: { map: 'test_village', x: 1, y: 2, facing: 'up' } });
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.flags).toEqual({});
    expect(s.settings.bgmVolume).toBe(0.3);
    expect('routeBgm' in s.settings).toBe(false);
    expect(s.settings.sfxVolume).toBe(newSave().settings.sfxVolume);
    expect(s.player).toEqual(newSave().player);
    expect(s.savedAt).toBeNull();
  });

  it('足りない項目は初期値で補う', () => {
    const s = migrate({ version: 2, flags: { a: true }, money: 500 });
    expect(s.flags).toEqual({ a: true });
    expect(s.money).toBe(500);
    expect(s.boxes.length).toBe(BOX_COUNT);
    expect(s.party).toEqual([]);
  });

  it('書き出したものをそのまま読み戻せる', () => {
    const a = newSave();
    a.playSeconds = 123;
    a.player = { map: 'satoyama', x: 3, y: 4, facing: 'left' };
    a.bag = { capsule: 5 };
    a.badges = ['kazami'];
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
