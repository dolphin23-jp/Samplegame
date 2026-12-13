/**
 * 地方ごとの読み込み（docs/v2/FEATURES.md §13）の決まりごと。ビルド（vite.config.ts・tools/regions/plugin.ts）と
 * ゲーム（engine/offline.ts）と テストの すべてが使うので、ここには ほかの モジュールを 読みこまない 純粋な 関数だけを置く。
 *
 *  - 土台（core）: いつも 先読み（precache）する素材。CORE_PATTERNS に合う public/ の ファイル。目安 10MB 以下（コードこみ）
 *  - 地方（region）: はじめて使うときに 取りにいき、RUNTIME_ASSET_CACHE に残す素材。
 *    ビルドで regions/<id>.json（その地方で使う素材の一覧）を作る。設定の「この ちほうを たんまつに ほぞん」が ぜんぶ 取りにいく
 */

/** 地方の id（world/regions.ts の REGIONS と 同じ 順）。ミハテは まだ 曲と 環境音だけ（マップが できたら データを 足す） */
export const REGION_IDS = ['soratsugi', 'mihate'] as const;
export type RegionId = (typeof REGION_IDS)[number];

/**
 * 取りにいった 素材を 残す キャッシュの 名前。Workbox の precache を 新しくしても 消えない（名前が ちがう）。
 * 中身を 変えるとき（形が 変わるなど）だけ 番号を 上げる（上げると 前の キャッシュは 使われなくなる）
 */
export const RUNTIME_ASSET_CACHE = 'samplegame-assets-v1';

/** 取りにいく 素材の フォルダ（Workbox の runtimeCaching で CacheFirst にする） */
export const RUNTIME_ASSET_DIRS = ['audio', 'sprites'] as const;

/**
 * 土台（precache）にする public/ の ファイル（glob。* は / をまたがない、** は またぐ、{a,b} は どちらか）。
 * 体験版の 最初（タイトル → 家 → さとやまの むら → 研究所）と、どの 地方でも 使う 絵だけ。
 */
export const CORE_PATTERNS: readonly string[] = [
  'icons/*', 'fonts/*',
  // 曲の ループ位置（どれも 300 バイトくらい）と、さいしょに 鳴る 曲（タイトル・家・村・研究所）
  'audio/bgm/*.json', 'audio/bgm/{title,home,town,lab}.m4a',
  // フィールドの 共通の 絵（地面・木・草むら・置き物・主人公。loadFieldArt が 待つ もの）と、戦闘の 演出
  'sprites/field/*.png', 'sprites/field/props/*.png', 'sprites/fx/*',
  // さいしょの 家・村・研究所の 人と 建物（tests/regions.test.ts が マップから たしかめる）
  'sprites/field/chars/{mama,kai,kai_mama,tsukumo,oldman,girl,boy,scientist}.png', 'sprites/field/buildings/lab.png',
  // タイトルの モンスター（御三家・アマカケル）と 最初の 3 匹、フィールドの シンボル
  'sprites/monsters/{ponha,hokuchi,pachahashi}_{front,back}.png', 'sprites/monsters/amakakeru_front.png',
  'sprites/monsters/runemask_field.png', 'sprites/follow/{ponha,hokuchi,pachahashi}.png',
  // 戦闘の 主人公の うしろすがた・はじめての 勝負（研究所の ライバル・村の そとの 野生）の 背景と 絵
  'sprites/trainers/{player_back,kai}.png', 'sprites/battle/{field,indoor}.png',
];

/** 先読みの 目安（コード・素材 ぜんぶで） */
export const CORE_BUDGET_BYTES = 10 * 1024 * 1024;

/** glob（*, **, ?, {a,b}）を 正規表現に。パスは / 区切り・先頭の / なし */
export function globToRegExp(glob: string): RegExp {
  let re = '';
  let depth = 0;
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*') {
      if (glob[i + 1] === '*') {
        i++;
        if (glob[i + 1] === '/') { i++; re += '(?:.*/)?'; } else re += '.*';
      } else re += '[^/]*';
    } else if (c === '?') re += '[^/]';
    else if (c === '{') { depth++; re += '(?:'; }
    else if (c === '}' && depth > 0) { depth--; re += ')'; }
    else if (c === ',' && depth > 0) re += '|';
    else re += c.replace(/[.+^$()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`);
}

const CORE_RES = CORE_PATTERNS.map(globToRegExp);

/** 土台（先読み）の 素材か（パスは public/ からの 相対） */
export function isCoreAsset(path: string): boolean {
  return CORE_RES.some((r) => r.test(path));
}

/** 取りにいく（キャッシュに残す）素材か */
export function isRuntimeAsset(path: string): boolean {
  return RUNTIME_ASSET_DIRS.some((d) => path.startsWith(d + '/')) && !isCoreAsset(path);
}

/** public/ の 1 ファイル（rev は 中身の ハッシュの 先頭。変わったら 取りなおす） */
export interface AssetFile { path: string; bytes: number; rev: string }

/** regions/<id>.json の 中身 */
export interface RegionManifest {
  id: string;
  /** 画面に出す 名前（「ソラツギ」） */
  name: string;
  /** files の 大きさの 合計 */
  bytes: number;
  files: AssetFile[];
}

export interface RegionBuildInput {
  id: string;
  name: string;
  /** データから 拾った 素材の パス（無い ファイルも まざってよい） */
  refs: Iterable<string>;
  /**
   * 保険（体験版だけ）: これらの フォルダの、土台でも ほかの 地方の データの ものでもない ファイルを ぜんぶ 入れる。
   * データ（イベントの 中の s.bgm など）から 拾いきれない ものが あっても、ほぞん すれば かならず オフラインで 遊べるように
   */
  catchAll?: readonly string[];
}

export interface RegionBuildResult {
  manifest: RegionManifest;
  /** データから 入った 数・保険で 入った 数 */
  fromData: number;
  fromCatchAll: number;
  /** データに 名前は あるが ファイルが 無い もの（仮の 絵で 表示される） */
  missing: string[];
}

/**
 * 地方の 素材の 一覧を 作る。土台の ファイルは 入れない（いつも 先読みされている）。
 * files は public/ の ぜんぶの ファイル、regions は ぜんぶの 地方（保険の ときに ほかの 地方の ものを よけるため）
 */
export function buildRegionManifests(files: readonly AssetFile[], regions: readonly RegionBuildInput[]): RegionBuildResult[] {
  const byPath = new Map(files.map((f) => [f.path, f]));
  const refSets = regions.map((r) => new Set(r.refs));
  return regions.map((r, i) => {
    const picked = new Map<string, AssetFile>();
    const missing: string[] = [];
    for (const p of refSets[i]) {
      if (isCoreAsset(p)) continue;
      const f = byPath.get(p);
      if (f) picked.set(p, f);
      else missing.push(p);
    }
    const fromData = picked.size;
    for (const dir of r.catchAll ?? []) {
      for (const f of files) {
        if (!f.path.startsWith(dir.replace(/\/?$/, '/')) || isCoreAsset(f.path) || picked.has(f.path)) continue;
        if (refSets.some((s, k) => k !== i && s.has(f.path))) continue;
        picked.set(f.path, f);
      }
    }
    const list = [...picked.values()].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
    return {
      manifest: { id: r.id, name: r.name, bytes: list.reduce((s, f) => s + f.bytes, 0), files: list },
      fromData,
      fromCatchAll: list.length - fromData,
      missing: missing.sort(),
    };
  });
}

/** 土台の 一覧（regions/core.json。先読みする public/ の ファイル） */
export function coreManifest(files: readonly AssetFile[]): RegionManifest {
  const list = files.filter((f) => isCoreAsset(f.path)).sort((a, b) => (a.path < b.path ? -1 : 1));
  return { id: 'core', name: 'きほん', bytes: list.reduce((s, f) => s + f.bytes, 0), files: list };
}

/** キャッシュに 入っている パスから、地方の ほぞんの ぐあいを 数える */
export interface RegionProgress { files: number; totalFiles: number; bytes: number; totalBytes: number; complete: boolean }

export function regionProgress(m: RegionManifest, cached: ReadonlySet<string>): RegionProgress {
  let files = 0;
  let bytes = 0;
  for (const f of m.files) {
    if (!cached.has(f.path)) continue;
    files++;
    bytes += f.bytes;
  }
  return { files, totalFiles: m.files.length, bytes, totalBytes: m.bytes, complete: files === m.files.length };
}

/** 前に 見た 一覧と くらべて、中身が 変わった・無くなった 素材（キャッシュから 消して 取りなおす） */
export function staleAssetPaths(prev: Readonly<Record<string, string>> | null, next: Readonly<Record<string, string>>): string[] {
  if (!prev) return [];
  return Object.keys(prev).filter((p) => next[p] !== prev[p]).sort();
}

/** 地方の 一覧たちから パス → rev */
export function revisionsOf(manifests: readonly RegionManifest[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of manifests) for (const f of m.files) out[f.path] = f.rev;
  return out;
}

/** 画面に 出す 大きさ（12.3MB。1MB 未満は 0.4MB のように） */
export function formatMB(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return `${mb >= 100 ? Math.round(mb) : mb.toFixed(1)}MB`;
}
