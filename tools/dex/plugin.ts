/**
 * 図鑑ページを ビルドに 入れる Vite の プラグイン（dist/dex/index.html と dist/dex/data.json → GitHub Pages の /Samplegame/dex/）。
 * データは ゲームの データ（tools/dex/collect.ts）から 毎回 つくるので、バランス調整を して ビルドすれば ページも かわる。
 * 絵は ゲームと おなじ public/sprites/monsters/ を つかう（dex/ から ../sprites/monsters/）。
 */
import fs from 'node:fs';
import path from 'node:path';
import { runnerImport, type Plugin, type ResolvedConfig } from 'vite';

type CollectModule = typeof import('./collect');

export async function buildDexData(root: string, sprites: Record<string, unknown>) {
  const { module } = await runnerImport<CollectModule>(path.join(root, 'tools/dex/collect.ts'), {
    root, configFile: false, logLevel: 'error', server: { watch: null },
  });
  return { ...module.collectDex(), sprites };
}

export function dexPage(): Plugin {
  let config: ResolvedConfig;
  return {
    name: 'dex-page',
    apply: 'build',
    configResolved(c) {
      config = c;
    },
    async generateBundle() {
      const data = await buildDexData(config.root, { dir: '../sprites/monsters/' });
      this.emitFile({ type: 'asset', fileName: 'dex/index.html', source: fs.readFileSync(path.join(config.root, 'tools/dex/index.html'), 'utf8') });
      this.emitFile({ type: 'asset', fileName: 'dex/data.json', source: JSON.stringify(data) });
      config.logger.info(`図鑑ページ（dex/）: 種族 ${data.species.length}・技 ${data.moves.length}・出現 ${data.places.length} か所`);
    },
  };
}
