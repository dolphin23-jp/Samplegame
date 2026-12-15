/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { corePrecacheFiles, regionAssets } from './tools/regions/plugin.ts';
import { appVersion } from './tools/version/plugin.ts';
import { dexPage } from './tools/dex/plugin.ts';
import { wikiPage } from './tools/wiki/plugin.ts';
import { RUNTIME_ASSET_CACHE } from './src/world/regionManifest.ts';

// GitHub Pages では https://<user>.github.io/Samplegame/ で配信される
export default defineConfig({
  base: '/Samplegame/',
  build: { target: 'es2022', assetsInlineLimit: 0 },
  // 並行作業用の worktree（.claude/worktrees）の中のテストは数えない
  test: { exclude: ['**/node_modules/**', '**/dist/**', '.claude/**'] },
  plugins: [
    // 地方ごとの 素材の 一覧 regions/<id>.json（docs/v2/FEATURES.md §13）
    regionAssets(),
    // ビルドの バージョン（__APP_VERSION__ と version.json。src/engine/update.ts）
    appVersion(),
    // 図鑑ページ（dist/dex/。ゲームの データから 毎回 つくる。tools/dex/）
    dexPage(),
    // 攻略ページ（dist/wiki/。ゲームの データと tools/wiki/content/ の 手がきから つくる）
    wikiPage(),
    VitePWA({
      // あたらしい SW は すぐ 入れかわる（skipWaiting・clientsClaim）。登録と「いつ 読みなおすか」は src/engine/update.ts が きめる
      // （あそんでいる とちゅうで かってに 読みなおさない・もどってきた ときにも 更新を しらべる）
      registerType: 'autoUpdate',
      injectRegister: false,
      // アイコンは 土台の 一覧（icons/*）に 入っているので、manifest の アイコンを 二重に 入れない
      includeManifestIcons: false,
      manifest: {
        name: 'ソラツギ モンスターズ',
        short_name: 'ソラツギ',
        lang: 'ja',
        display: 'fullscreen',
        orientation: 'any',
        background_color: '#101018',
        theme_color: '#101018',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // あたらしい SW は またずに 入れかわり、開いている ページも すぐ うけもつ（→ controllerchange で「とどいた」を しる）
        skipWaiting: true,
        clientsClaim: true,
        // 先読み（precache）は 土台だけ: コード・地方の 一覧・src/world/regionManifest.ts の CORE_PATTERNS に 合う 素材
        globPatterns: ['**/*.{js,css,html}', 'regions/*.json', ...corePrecacheFiles(fileURLToPath(new URL('./public', import.meta.url)))],
        // 攻略ページの 部品（wiki/ui/）は 攻略ページを ひらいた ときだけ よむ ので 先読みしない
        globIgnores: ['wiki/ui/**'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        // それ以外の 曲と 絵は はじめて 使うときに 取りにいって 残す（設定の「ほぞん」も 同じ キャッシュに 入れる）。
        // 期限は つけない（ほぞんした 地方が 消えないように。中身の 変わった 素材は engine/offline.ts が 起動時に 取りなおす）
        runtimeCaching: [{
          urlPattern: /\/(?:audio|sprites)\//,
          handler: 'CacheFirst',
          options: {
            cacheName: RUNTIME_ASSET_CACHE,
            cacheableResponse: { statuses: [200] },
            matchOptions: { ignoreVary: true },
          },
        }],
      },
    }),
  ],
});
