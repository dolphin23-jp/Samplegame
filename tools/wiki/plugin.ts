/**
 * 攻略ページを ビルドに 入れる Vite の プラグイン（dist/wiki/index.html と dist/wiki/data.json → GitHub Pages の /Samplegame/wiki/）。
 * データは ゲームの データ（tools/wiki/collect.ts）から 毎回 つくる。図鑑（dist/dex/）へは ../dex/ で つなぐ。
 * data.json は おおきいので PWA の 先読み（workbox の globPatterns は js・css・html）には 入らない。
 * ふかい じょうほう（tools/wiki/strategy/）は wiki/strat/*.json（ページが あとから よむ）、ページの 部品は wiki/ui/*.js
 * （vite.config.ts の globIgnores で 先読みから はずす）。
 */
import fs from 'node:fs';
import path from 'node:path';
import { runnerImport, type Plugin, type ResolvedConfig } from 'vite';

type CollectModule = typeof import('./collect');
type StrategyModule = typeof import('./strategy/collect');

export async function buildWikiData(root: string, opts: { dexHref?: string; assetBase?: string } = {}) {
  const { module } = await runnerImport<CollectModule>(path.join(root, 'tools/wiki/collect.ts'), {
    root, configFile: false, logLevel: 'error', server: { watch: null },
  });
  return module.collectWiki({ ...opts, root, fs });
}

/** ふかい じょうほうの JSON（strat/*.json → 中身）。シミュの 結果は tools/wiki/strategy/simcache.json から */
export async function buildStrategyData(root: string, wiki: Awaited<ReturnType<typeof buildWikiData>>) {
  const { module } = await runnerImport<StrategyModule>(path.join(root, 'tools/wiki/strategy/collect.ts'), {
    root, configFile: false, logLevel: 'error', server: { watch: null, hmr: false },
  });
  return module.collectStrategy(wiki, root);
}

/** ページが あとから よむ 部品（tools/wiki/ui/ → ui/。map.css・map.js は index.html に うめこむ ので ここには 入れない） */
const UI_MODULES = ['dmg.js', 'strategy.js', 'tools.js', 'archive.js'];
export function wikiUiFiles(root: string): string[] {
  return UI_MODULES.filter((f) => fs.existsSync(path.join(root, 'tools/wiki/ui', f)));
}

/** 攻略ページの HTML（ちずの 部品 tools/wiki/ui/map.css・map.js を <!--WIKI-MAP--> に うめこむ） */
export function wikiHtml(root: string): string {
  const read = (f: string) => fs.readFileSync(path.join(root, 'tools/wiki', f), 'utf8');
  const ui = `<style>\n${read('ui/map.css')}</style>\n<script>\n${read('ui/map.js').replace(/<\/script/gi, '<\\/script')}</script>`;
  return read('index.html').replace('<!--WIKI-MAP-->', () => ui);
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
      this.emitFile({ type: 'asset', fileName: 'wiki/index.html', source: wikiHtml(config.root) });
      this.emitFile({ type: 'asset', fileName: 'wiki/data.json', source: JSON.stringify(data) });
      const strat = await buildStrategyData(config.root, data);
      for (const [f, v] of Object.entries(strat)) this.emitFile({ type: 'asset', fileName: `wiki/${f}`, source: JSON.stringify(v) });
      for (const f of wikiUiFiles(config.root)) this.emitFile({ type: 'asset', fileName: `wiki/ui/${f}`, source: fs.readFileSync(path.join(config.root, 'tools/wiki/ui', f), 'utf8') });
      const n = (f: (c: (typeof data.camps)[number]) => number) => data.camps.map(f).join('/');
      config.logger.info(`攻略ページ（wiki/）: マップ ${n((c) => c.maps.length)}・トレーナー ${n((c) => c.trainers.length)}・依頼 ${n((c) => c.quests.length)}（ミハテ/体験版）`);
    },
  };
}
