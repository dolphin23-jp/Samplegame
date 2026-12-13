/**
 * ビルドの バージョン（src/engine/update.ts）。
 *  - __APP_VERSION__ に { id, label, sha } を 入れる（タイトルの 右上に label を 出す）
 *  - dist/version.json に 同じ ものを 出す（先読み しない。アプリが no-store で 読んで、もっと あたらしい ビルドが あるかを しる）
 * id は「ビルドした 時刻（日本時間）- コミット」で、文字の 大小で 新旧を くらべられる。
 * APP_VERSION_ID・APP_VERSION_LABEL で 上書きできる（tools/dev/updatecheck.mjs が 2 つの 版を 作るのに 使う）。
 */
import { execSync } from 'node:child_process';
import type { Plugin, ResolvedConfig } from 'vite';
import { formatBuild, type BuildInfo } from './info';

function gitSha(): string {
  const env = process.env.GITHUB_SHA;
  if (env) return env.slice(0, 7);
  try {
    return execSync('git rev-parse --short=7 HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || 'local';
  } catch {
    return 'local';
  }
}

export function buildInfo(now = new Date()): BuildInfo {
  const t = formatBuild(now, gitSha());
  return { ...t, id: process.env.APP_VERSION_ID ?? t.id, label: process.env.APP_VERSION_LABEL ?? t.label };
}

export function appVersion(): Plugin {
  let config: ResolvedConfig;
  let info: BuildInfo;
  return {
    name: 'samplegame-app-version',
    config(_c, env) {
      info = env.command === 'build' ? buildInfo() : { id: 'dev', label: 'dev', sha: 'dev' };
      return { define: { __APP_VERSION__: JSON.stringify(info) } };
    },
    configResolved(c) {
      config = c;
    },
    generateBundle() {
      if (config.command !== 'build') return;
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(info) });
      config.logger.info(`\nバージョン: ${info.label}（${info.id}）`);
    },
  };
}
