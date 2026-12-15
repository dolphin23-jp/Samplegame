/**
 * 攻略ページを ビルドに 入れる Vite の プラグイン（dist/wiki/index.html と dist/wiki/data.json → GitHub Pages の /Samplegame/wiki/）。
 * データは ゲームの データ（tools/wiki/collect.ts）から 毎回 つくる。図鑑（dist/dex/）へは ../dex/ で つなぐ。
 * data.json は おおきいので PWA の 先読み（workbox の globPatterns は js・css・html）には 入らない。
 */
import fs from 'node:fs';
import path from 'node:path';
import { runnerImport, type Plugin, type ResolvedConfig } from 'vite';

type CollectModule = typeof import('./collect');

export async function buildWikiData(root: string, opts: { dexHref?: string } = {}) {
  const { module } = await runnerImport<CollectModule>(path.join(root, 'tools/wiki/collect.ts'), {
    root, configFile: false, logLevel: 'error', server: { watch: null },
  });
  return module.collectWiki(opts);
}

export function wikiPage(): Plugin {
  let config: ResolvedConfig;
  return {
    name: 'wiki-page',
    apply: 'build',
    configResolved(c) {
      config = c;
    },
    async generateBundle() {
      const data = await buildWikiData(config.root);
      this.emitFile({ type: 'asset', fileName: 'wiki/index.html', source: fs.readFileSync(path.join(config.root, 'tools/wiki/index.html'), 'utf8') });
      this.emitFile({ type: 'asset', fileName: 'wiki/data.json', source: JSON.stringify(data) });
      const n = (f: (c: (typeof data.camps)[number]) => number) => data.camps.map(f).join('/');
      config.logger.info(`攻略ページ（wiki/）: マップ ${n((c) => c.maps.length)}・トレーナー ${n((c) => c.trainers.length)}・依頼 ${n((c) => c.quests.length)}（ミハテ/体験版）`);
    },
  };
}
