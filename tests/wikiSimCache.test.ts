import { describe, expect, it } from 'vitest';

// こうりゃく ずかんの シミュレーションの 結果（tools/wiki/strategy/simcache.json）が いまの データと あっているか。
// 種族・技・特性・持ち物・やかた・ボスの チーム・分析の コードの どれかが かわると おちる。
// おちたら `npm run wiki:sim`（1〜2 ふん）で つくりなおして いっしょに コミットする。
// （分析の コードは node の ファイル よみこみと tools/dev/ を つかうので、型しらべの 外に おく ため 動的に よむ）
const load = (p: string) => import(/* @vite-ignore */ p);

describe('こうりゃくの シミュレーション キャッシュ', () => {
  it('入力の ハッシュが いまの データと おなじ（ふるければ npm run wiki:sim）', async () => {
    const root = decodeURIComponent(new URL('..', import.meta.url).pathname);
    const { collectWiki } = await load('../tools/wiki/collect');
    const { analyzeStory } = await load('../tools/wiki/strategy/stages');
    const { CACHE_PATH, inputHash, readCache } = await load('../tools/wiki/strategy/sim');
    const cache = readCache(root);
    expect(cache, `${CACHE_PATH} が ない（npm run wiki:sim）`).toBeTruthy();
    const quiet = console.warn;
    console.warn = () => {};
    let hash: string;
    try {
      hash = inputHash(root, analyzeStory(await collectWiki()));
    } finally {
      console.warn = quiet;
    }
    expect(cache.hash, `${CACHE_PATH} が ふるい: npm run wiki:sim で つくりなおして ください`).toBe(hash);
  }, 120_000);
});
