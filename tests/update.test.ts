import { describe, expect, it } from 'vitest';
import { APP_BUILD, AUTO_RELOAD_GUARD_MS, isBuildInfo, isNewer, mayAutoReload, check } from '../src/engine/update';
import { formatBuild } from '../tools/version/info';

const b = (id: string) => ({ id, label: id, sha: 'abc1234' });

describe('バージョンの しらべかた（engine/update.ts）', () => {
  it('version.json の かたちを たしかめる', () => {
    expect(isBuildInfo(b('20261213150400-abc1234'))).toBe(true);
    expect(isBuildInfo({ id: '', label: 'x', sha: 'y' })).toBe(false);
    expect(isBuildInfo({ id: 'x', label: 1, sha: 'y' })).toBe(false);
    expect(isBuildInfo(null)).toBe(false);
    expect(isBuildInfo('20261213')).toBe(false);
  });

  it('id の 大小で 新旧を くらべる（古い version.json では さげない）', () => {
    const local = b('20261213150400-aaaaaaa');
    expect(isNewer(b('20261213160000-bbbbbbb'), local)).toBe(true);
    expect(isNewer(b('20261214000000-0000000'), local)).toBe(true);
    expect(isNewer(local, local)).toBe(false);
    // CDN が まだ 古い version.json を 出していても「あたらしい」とは しない
    expect(isNewer(b('20261212090000-ccccccc'), local)).toBe(false);
    // 開発中は くらべない
    expect(isNewer(b('20261213160000-bbbbbbb'), b('dev'))).toBe(false);
  });

  it('タイトルで じどうで 読みなおすのは しばらく 1 回だけ', () => {
    const now = 1_000_000;
    expect(mayAutoReload(null, now)).toBe(true);
    expect(mayAutoReload(now - 1000, now)).toBe(false);
    expect(mayAutoReload(now - AUTO_RELOAD_GUARD_MS, now)).toBe(true);
    // 時計が もどった ときは ゆるす
    expect(mayAutoReload(now + 5000, now)).toBe(true);
  });

  it('テスト・開発では つかわない', async () => {
    expect(APP_BUILD.id).toBe('dev');
    expect(await check({ force: true })).toEqual({ kind: 'unsupported' });
  });
});

describe('ビルドの バージョン（tools/version/info.ts）', () => {
  it('id は 日本時間の 時刻から はじまり、あとの ビルドほど 大きい', () => {
    const a = formatBuild(new Date('2026-12-13T06:04:05Z'), 'abc1234');
    const c = formatBuild(new Date('2026-12-13T16:00:00Z'), 'abc1234');
    expect(a.id).toBe('20261213150405-abc1234');
    expect(a.label).toBe('12/13 15:04');
    // 日本時間で 日付が かわる
    expect(c.id.startsWith('20261214010000-')).toBe(true);
    expect(c.label).toBe('12/14 01:00');
    expect(c.id > a.id).toBe(true);
    expect(isBuildInfo(a)).toBe(true);
  });
});
