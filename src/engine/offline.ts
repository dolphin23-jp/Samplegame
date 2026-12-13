/**
 * 地方の 素材を 端末に のこす（docs/v2/FEATURES.md §13）。
 *  - ビルドが 作る regions/<id>.json（土台と いっしょに 先読み済み）を 読み、
 *  - Service Worker の CacheFirst と おなじ キャッシュ（RUNTIME_ASSET_CACHE）に ぜんぶ 入れる（設定の「ほぞん」）
 *  - 起動の たびに、前の 一覧と くらべて 中身の 変わった 素材を キャッシュから 消す（つぎに 使うとき 取りなおす）
 * Cache API が 使えない（http・古い ブラウザ）ときは なにもしない。
 */
import { url } from './assets';
import {
  REGION_IDS, regionProgress, revisionsOf, RUNTIME_ASSET_CACHE, staleAssetPaths,
  type RegionId, type RegionManifest, type RegionProgress,
} from '../world/regionManifest';

const BASE = import.meta.env.BASE_URL;
/** RUNTIME_ASSET_CACHE の 番号より 前の 部分 */
const ASSET_CACHE_PREFIX = RUNTIME_ASSET_CACHE.replace(/v\d+$/, '');
/** 前に 見た 素材の 中身（パス → rev）。staleAssetPaths で くらべる */
const REVS_KEY = 'samplegame.assetRevs';
/** 同時に 取りにいく 数 */
const PARALLEL = 4;
/** 続けて この 数 失敗したら やめる（オフラインで 何百回も ためさない） */
const MAX_FAILS_IN_ROW = 5;

export function offlineSupported(): boolean {
  return typeof window !== 'undefined' && 'caches' in window && window.isSecureContext;
}

/** セーブの 地方（campaign。セーブ v3 から。無ければ 体験版） → 素材の 地方 */
export function campaignRegion(save: object): RegionId | null {
  const c = (save as { campaign?: string }).campaign ?? 'soratsugi';
  return (REGION_IDS as readonly string[]).includes(c) ? (c as RegionId) : null;
}

const manifests = new Map<string, Promise<RegionManifest>>();

/** 地方の 一覧を 読む（先読み済みなので オフラインでも 読める） */
export function loadRegionManifest(id: string): Promise<RegionManifest> {
  let p = manifests.get(id);
  if (!p) {
    p = fetch(url(`regions/${id}.json`)).then((r) => {
      if (!r.ok) throw new Error(`regions/${id}.json（${r.status}）`);
      return r.json() as Promise<RegionManifest>;
    });
    p.catch(() => manifests.delete(id));
    manifests.set(id, p);
  }
  return p;
}

/** キャッシュに 入っている 素材の パス（public/ からの 相対） */
async function cachedPaths(cache: Cache): Promise<Set<string>> {
  const out = new Set<string>();
  for (const req of await cache.keys()) {
    const p = new URL(req.url).pathname;
    if (p.startsWith(BASE)) out.add(decodeURIComponent(p.slice(BASE.length)));
  }
  return out;
}

export interface RegionStatus extends RegionProgress { name: string }

/** 地方の ほぞんの ぐあい（キャッシュの 中を 見る） */
export async function regionStatus(id: RegionId): Promise<RegionStatus> {
  const m = await loadRegionManifest(id);
  const cache = await caches.open(RUNTIME_ASSET_CACHE);
  return { name: m.name, ...regionProgress(m, await cachedPaths(cache)) };
}

export type SaveEnd = 'done' | 'cancelled' | 'offline' | 'failed' | 'quota';

export interface SaveRun {
  /** 終わりかた（failed は いくつか 取れなかった。progress.failed に 数） */
  done: Promise<SaveEnd>;
  progress: RegionProgress & { failed: number };
  cancel(): void;
}

function isQuotaError(e: unknown): boolean {
  return e instanceof DOMException && (e.name === 'QuotaExceededError' || e.code === 22);
}

/**
 * 地方の 素材を ぜんぶ キャッシュに 入れる。入っている ものは とばす（とちゅうで やめても つづきから）。
 * progress は すすむたびに 書きかわる（画面は 毎フレーム 読む）
 */
export function saveRegion(id: RegionId): SaveRun {
  const ctrl = new AbortController();
  const progress: SaveRun['progress'] = { files: 0, totalFiles: 0, bytes: 0, totalBytes: 0, complete: false, failed: 0 };
  const work = async (): Promise<SaveEnd> => {
    const m = await loadRegionManifest(id);
    const cache = await caches.open(RUNTIME_ASSET_CACHE);
    const have = await cachedPaths(cache);
    Object.assign(progress, regionProgress(m, have));
    if (progress.complete) return 'done';
    if (navigator.onLine === false) return 'offline';
    // 消されにくく する（iPad の Safari は ユーザーが 押した ときの ほうが みとめられやすい）
    void navigator.storage?.persist?.().catch(() => false);
    const queue = m.files.filter((f) => !have.has(f.path));
    let failsInRow = 0;
    let end: SaveEnd | null = null;
    const worker = async () => {
      while (queue.length && !end) {
        if (ctrl.signal.aborted) { end = 'cancelled'; break; }
        const f = queue.shift()!;
        try {
          const r = await fetch(url(f.path), { cache: 'no-cache', signal: ctrl.signal });
          if (!r.ok) throw new Error(String(r.status));
          await cache.put(url(f.path), r);
          progress.files++;
          progress.bytes += f.bytes;
          failsInRow = 0;
        } catch (e) {
          if (end) break;
          if (ctrl.signal.aborted) { end = 'cancelled'; break; }
          if (isQuotaError(e)) { end = 'quota'; ctrl.abort(); break; }
          progress.failed++;
          if (++failsInRow >= MAX_FAILS_IN_ROW) { end = navigator.onLine === false ? 'offline' : 'failed'; ctrl.abort(); break; }
        }
      }
    };
    await Promise.all(Array.from({ length: PARALLEL }, worker));
    progress.complete = progress.files === progress.totalFiles;
    if (end) return end;
    return progress.complete ? 'done' : 'failed';
  };
  // 一覧が 読めない などの 思わぬ 失敗も、画面には「うまく いかなかった」と だけ 出す
  const done = work().catch((e: unknown): SaveEnd => (isQuotaError(e) ? 'quota' : navigator.onLine === false ? 'offline' : 'failed'));
  return { done, progress, cancel: () => ctrl.abort() };
}

/**
 * 前の 起動から 中身の 変わった 素材を キャッシュから 消す（起動の たびに 1 回）。
 * 消した ものが まだ 一覧に あって オンラインなら、すぐ 新しい ものを 取りなおす（ほぞんずみの 地方が 欠けないように）
 */
export async function reconcileAssetCache(): Promise<string[]> {
  if (!offlineSupported()) return [];
  // 名前の 番号を 上げた ときの 古い キャッシュは まるごと 消す
  for (const name of await caches.keys()) {
    if (name.startsWith(ASSET_CACHE_PREFIX) && name !== RUNTIME_ASSET_CACHE) await caches.delete(name);
  }
  const list = await Promise.all(REGION_IDS.map((id) => loadRegionManifest(id)));
  const next = revisionsOf(list);
  let prev: Record<string, string> | null = null;
  try { prev = JSON.parse(localStorage.getItem(REVS_KEY) ?? 'null') as Record<string, string> | null; } catch { prev = null; }
  const stale = staleAssetPaths(prev, next);
  const refetch: string[] = [];
  if (stale.length && (await caches.has(RUNTIME_ASSET_CACHE))) {
    const cache = await caches.open(RUNTIME_ASSET_CACHE);
    await Promise.all(stale.map(async (p) => {
      if ((await cache.delete(url(p), { ignoreVary: true })) && next[p]) refetch.push(p);
    }));
    if (navigator.onLine !== false) {
      for (const p of refetch) {
        try {
          const r = await fetch(url(p), { cache: 'no-cache' });
          if (r.ok) await cache.put(url(p), r);
        } catch { /* つぎに 使うときに 取る */ }
      }
    }
  }
  try { localStorage.setItem(REVS_KEY, JSON.stringify(next)); } catch { /* いっぱいでも 遊べる */ }
  return stale;
}

/** 端末の あき（わからなければ null） */
export async function storageLeft(): Promise<number | null> {
  try {
    const e = await navigator.storage?.estimate?.();
    if (!e?.quota) return null;
    return Math.max(0, e.quota - (e.usage ?? 0));
  } catch {
    return null;
  }
}
