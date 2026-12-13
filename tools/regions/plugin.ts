/**
 * 地方ごとの 素材の 一覧（docs/v2/FEATURES.md §13）を 作る Vite の プラグイン。
 *  - ビルド: dist/regions/<id>.json（地方の 素材）と dist/regions/core.json（先読みする 土台）を 出す
 *  - 開発サーバー: /Samplegame/regions/<id>.json を その場で 作って 返す（設定の「ほぞん」を ためせる）
 * 地方の データ（src/world/regions.ts）は Vite の module runner で 読む（vite.config.ts が マップを 読みこまないように）。
 * 先読みの 一覧（corePrecacheFiles）は vite.config.ts の workbox.globPatterns に そのまま わたす。
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { runnerImport, type Plugin, type ResolvedConfig } from 'vite';
import { CORE_BUDGET_BYTES, coreManifest, formatMB, isCoreAsset, type AssetFile, type RegionManifest } from '../../src/world/regionManifest.ts';

type RegionsModule = typeof import('../../src/world/regions');

const hashMemo = new Map<string, { key: string; rev: string }>();

/** public/ の ファイル（パス・大きさ・中身の ハッシュ）。. で はじまる ものは のぞく */
export function listPublicFiles(publicDir: string): AssetFile[] {
  const out: AssetFile[] = [];
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name.startsWith('.')) continue;
      const abs = path.join(dir, e.name);
      if (e.isDirectory()) { walk(abs); continue; }
      const st = fs.statSync(abs);
      const key = `${st.size}:${st.mtimeMs}`;
      let memo = hashMemo.get(abs);
      if (!memo || memo.key !== key) {
        memo = { key, rev: crypto.createHash('sha1').update(fs.readFileSync(abs)).digest('hex').slice(0, 10) };
        hashMemo.set(abs, memo);
      }
      out.push({ path: path.relative(publicDir, abs).split(path.sep).join('/'), bytes: st.size, rev: memo.rev });
    }
  };
  if (fs.existsSync(publicDir)) walk(publicDir);
  return out.sort((a, b) => (a.path < b.path ? -1 : 1));
}

/** 先読みする public/ の ファイル（workbox の globPatterns に そのまま 使える 文字どおりの パス） */
export function corePrecacheFiles(publicDir: string): string[] {
  return listPublicFiles(publicDir).filter((f) => isCoreAsset(f.path)).map((f) => f.path);
}

async function buildManifests(root: string, files: AssetFile[]): Promise<{ manifests: RegionManifest[]; log: string[] }> {
  const { module } = await runnerImport<RegionsModule>(path.join(root, 'src/world/regions.ts'), {
    root, configFile: false, logLevel: 'error', server: { watch: null },
  });
  const results = module.buildAllRegionManifests(files);
  const core = coreManifest(files);
  const log = [`土台（先読み）: ${core.files.length} こ ${formatMB(core.bytes)}`];
  for (const r of results) {
    log.push(`${r.manifest.id}: ${r.manifest.files.length} こ ${formatMB(r.manifest.bytes)}（データから ${r.fromData}・保険 ${r.fromCatchAll}・絵の 無い 名前 ${r.missing.length}）`);
  }
  const inRegion = new Set(results.flatMap((r) => r.manifest.files.map((f) => f.path)));
  const rest = files.filter((f) => !isCoreAsset(f.path) && !inRegion.has(f.path));
  if (rest.length) log.push(`どの 地方にも 入らない 素材: ${rest.length} こ（${rest.slice(0, 5).map((f) => f.path).join(', ')}…）`);
  if (core.bytes > CORE_BUDGET_BYTES * 0.85) log.push(`注意: 土台が 大きい（${formatMB(core.bytes)}）。コードと あわせて ${formatMB(CORE_BUDGET_BYTES)} 以下に`);
  return { manifests: [core, ...results.map((r) => r.manifest)], log };
}

export function regionAssets(): Plugin {
  let config: ResolvedConfig;
  return {
    name: 'samplegame-region-assets',
    config(c) {
      const dir = path.resolve(c.root ?? process.cwd(), typeof c.publicDir === 'string' ? c.publicDir : 'public', 'audio/bgm');
      const tracks = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.m4a')).map((f) => f.slice(0, -4)).sort() : [];
      // audio.ts の KNOWN_TRACKS（ある 曲だけ 取りにいく）
      return { define: { __BGM_TRACKS__: JSON.stringify(tracks) } };
    },
    configResolved(c) {
      config = c;
    },
    async generateBundle() {
      if (config.command !== 'build') return;
      const { manifests, log } = await buildManifests(config.root, listPublicFiles(config.publicDir));
      for (const m of manifests) this.emitFile({ type: 'asset', fileName: `regions/${m.id}.json`, source: JSON.stringify(m) });
      config.logger.info(['', '地方の 素材（regions/*.json）', ...log.map((l) => '  ' + l)].join('\n'));
    },
    configureServer(server) {
      const prefix = `${config.base}regions/`;
      server.middlewares.use((req, res, next) => {
        const u = req.url?.split('?')[0] ?? '';
        const m = u.startsWith(prefix) ? /^([a-z0-9_]+)\.json$/.exec(u.slice(prefix.length)) : null;
        if (!m) { next(); return; }
        buildManifests(config.root, listPublicFiles(config.publicDir)).then(({ manifests }) => {
          const hit = manifests.find((x) => x.id === m[1]);
          if (!hit) { next(); return; }
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Cache-Control', 'no-cache');
          res.end(JSON.stringify(hit));
        }, next);
      });
    },
  };
}
