/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages では https://<user>.github.io/Samplegame/ で配信される
export default defineConfig({
  base: '/Samplegame/',
  build: { target: 'es2022', assetsInlineLimit: 0 },
  // 並行作業用の worktree（.claude/worktrees）の中のテストは数えない
  test: { exclude: ['**/node_modules/**', '**/dist/**', '.claude/**'] },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png', 'fonts/*', 'sprites/**/*.png', 'audio/**/*'],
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
        globPatterns: ['**/*.{js,css,html,png,json,m4a,txt}'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
      },
    }),
  ],
});
