/**
 * あたらしい バージョンを とどける（GitHub Pages に のせたあと、iPad の ホーム画面の アプリが 古いままに ならないように）。
 *
 * なぜ 古いままに なるか:
 *  1. Service Worker（SW）が 先読みした 古い index.html を 出す。あたらしい SW は うらで 入って ページを うけもつが、
 *     いま 開いている ページは 古い コードの まま。つぎに 開いた とき やっと あたらしくなる（2 回 開きなおす ことに なる）。
 *  2. ホーム画面の アプリは、うらに まわして もどしても ページを 読みなおさないので、そもそも 更新を しらべない。
 *
 * そこで:
 *  - SW は ここで 登録する（vite.config.ts の injectRegister: false）。もどってきた とき・ネットに つながった とき・
 *    15 分ごとに reg.update() で しらべる
 *  - あたらしい SW が ページを うけもったら（controllerchange）「こうしんの じゅんびが できた」（updateReady）
 *  - タイトル画面なら すぐ 読みなおす（すすみぐあいは 消えない）。あそんでいる ときは お知らせだけ 出して、
 *    レポートを かいた あとに「いま こうしん しますか？」と たずねる（scenes/title.ts・ui/startMenu.ts）
 *  - version.json（先読みしない・no-store）で いちばん あたらしい ビルドを しる。タイトルの バージョンを タップで 手で しらべる。
 *    うまく いかない ときは「キャッシュを けして よみなおす」（hardReload。レポートと ほぞんした 地方の 素材は のこす）
 */
import { RUNTIME_ASSET_CACHE } from '../world/regionManifest';

export interface BuildInfo {
  /** ビルドの 時刻（日本時間）- コミット。文字の 大小で 新旧を くらべられる */
  id: string;
  /** 画面に 出す みじかい もの（12/13 15:04） */
  label: string;
  sha: string;
}

declare const __APP_VERSION__: BuildInfo | undefined;

/** いま うごいている ビルド（tools/version/plugin.ts が 入れる。テストでは dev） */
export const APP_BUILD: BuildInfo = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : { id: 'dev', label: 'dev', sha: 'dev' };

const BASE = import.meta.env.BASE_URL;
/** あそんでいる あいだ、これごとに しらべる */
export const CHECK_EVERY_MS = 15 * 60 * 1000;
/** これより みじかい 間では しらべなおさない（もどる・つながる が つづいた とき） */
export const MIN_CHECK_GAP_MS = 60 * 1000;
/** タイトルで じどうで 読みなおしたら、これの あいだは もう じどうでは 読みなおさない（くりかえし 読みなおすのを ふせぐ） */
export const AUTO_RELOAD_GUARD_MS = 30 * 1000;
const AUTO_RELOAD_KEY = 'samplegame.autoReloadAt';
/** hardReload が つける しるし（起動したら アドレスから けす） */
const RELOAD_PARAM = 'reload';

export function isBuildInfo(x: unknown): x is BuildInfo {
  const o = x as Partial<BuildInfo> | null;
  return !!o && typeof o.id === 'string' && typeof o.label === 'string' && typeof o.sha === 'string' && o.id.length > 0;
}

/** remote が local より あたらしいか（id の 文字の 大小。dev は くらべない） */
export function isNewer(remote: BuildInfo, local: BuildInfo): boolean {
  if (local.id === 'dev' || remote.id === 'dev') return false;
  return remote.id > local.id;
}

/** タイトルで じどうで 読みなおして よいか（さっき 読みなおした ばかり なら しない） */
export function mayAutoReload(lastAt: number | null, now: number): boolean {
  return lastAt === null || !(now - lastAt >= 0 && now - lastAt < AUTO_RELOAD_GUARD_MS);
}

export type CheckResult =
  /** remote: version.json の ビルド（読めなかった ときは null）。ready: とどいていて 読みなおせば かわる */
  | { kind: 'newer'; remote: BuildInfo | null; ready: boolean }
  | { kind: 'latest' }
  | { kind: 'offline' }
  | { kind: 'unsupported' };

let registration: Promise<ServiceWorkerRegistration | null> = Promise.resolve(null);
let ready = false;
let started = false;
let lastCheck = 0;
/** さいごに 読めた version.json（読めなかったら null） */
let lastRemote: BuildInfo | null = null;
const readyListeners = new Set<() => void>();
const readyWaiters = new Set<() => void>();

function supported(): boolean {
  return !import.meta.env.DEV && typeof navigator !== 'undefined' && 'serviceWorker' in navigator && window.isSecureContext;
}

/** あたらしい バージョンが とどいて、読みなおせば かわる */
export function updateReady(): boolean {
  return ready;
}

/** とどいた ときに よぶ（いちど だけ） */
export function onUpdateReady(fn: () => void): () => void {
  readyListeners.add(fn);
  return () => readyListeners.delete(fn);
}

function markReady(): void {
  if (ready) return;
  ready = true;
  for (const fn of readyListeners) fn();
  for (const fn of readyWaiters) fn();
  readyWaiters.clear();
}

/** 起動の とき いちど よぶ */
export function startUpdates(): void {
  if (started || !supported()) return;
  started = true;
  dropReloadParam();
  const sw = navigator.serviceWorker;
  // はじめて 入った SW が うけもつ ときも controllerchange は くるが、それは 更新では ない
  let hadController = !!sw.controller;
  sw.addEventListener('controllerchange', () => {
    if (hadController) markReady();
    hadController = true;
  });
  registration = sw.register(`${BASE}sw.js`, { scope: BASE, updateViaCache: 'none' }).catch((e: unknown) => {
    console.warn('Service Worker を 登録できなかった', e);
    return null;
  });
  const soon = () => { if (document.visibilityState === 'visible') void check(); };
  document.addEventListener('visibilitychange', soon);
  window.addEventListener('pageshow', (e) => { if (e.persisted) soon(); });
  window.addEventListener('online', soon);
  setInterval(soon, CHECK_EVERY_MS);
}

async function fetchRemote(): Promise<BuildInfo | null> {
  try {
    const r = await fetch(`${BASE}version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return null;
    const j: unknown = await r.json();
    return isBuildInfo(j) ? j : null;
  } catch {
    return null;
  }
}

/**
 * 更新を しらべる（SW の 更新を うながし、version.json を 読む）。
 * waitMs を わたすと、あたらしい ビルドが あるのに まだ とどいて いない とき、その あいだ とどくのを まつ。
 */
export async function check(opts: { force?: boolean; waitMs?: number } = {}): Promise<CheckResult> {
  if (!supported()) return { kind: 'unsupported' };
  const now = Date.now();
  if (opts.force || now - lastCheck >= MIN_CHECK_GAP_MS) {
    lastCheck = now;
    const reg = await registration;
    const [remote] = await Promise.all([
      fetchRemote(),
      reg?.update().catch(() => { /* オフラインなど */ }),
    ]);
    lastRemote = remote;
  }
  const newer = !!lastRemote && isNewer(lastRemote, APP_BUILD);
  if (newer && !ready && opts.waitMs) await waitReady(opts.waitMs);
  if (newer || ready) return { kind: 'newer', remote: newer ? lastRemote : null, ready };
  return lastRemote ? { kind: 'latest' } : { kind: 'offline' };
}

function waitReady(ms: number): Promise<void> {
  if (ready) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => { clearTimeout(timer); readyWaiters.delete(done); resolve(); };
    const timer = setTimeout(done, ms);
    readyWaiters.add(done);
  });
}

/** とどいた バージョンに する（SW が あたらしい index.html を 出す） */
export function applyUpdate(): void {
  location.reload();
}

/** タイトルで じどうで 読みなおす（さっき 読みなおした ばかり なら false） */
export function autoApplyUpdate(): boolean {
  let last: number | null = null;
  try {
    const v = sessionStorage.getItem(AUTO_RELOAD_KEY);
    last = v === null ? null : Number(v);
  } catch { /* 読めなくても すすめる */ }
  const now = Date.now();
  if (!mayAutoReload(last, now)) return false;
  try { sessionStorage.setItem(AUTO_RELOAD_KEY, String(now)); } catch { /* おぼえられなくても 読みなおす */ }
  applyUpdate();
  return true;
}

/**
 * キャッシュを けして よみなおす（SW を はずし、先読みの キャッシュを けす）。
 * レポート（IndexedDB）と ほぞんした 地方の 素材（RUNTIME_ASSET_CACHE）は のこす。
 * HTTP の キャッシュの 古い index.html を さけるため、しるしを つけた アドレスで 開きなおす。
 */
export async function hardReload(): Promise<void> {
  const keep = RUNTIME_ASSET_CACHE.replace(/v\d+$/, '');
  try {
    const regs = (await navigator.serviceWorker?.getRegistrations?.()) ?? [];
    await Promise.all(regs.map((r) => r.unregister()));
    if (typeof caches !== 'undefined') {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => !n.startsWith(keep)).map((n) => caches.delete(n)));
    }
  } catch (e) {
    console.warn('キャッシュを けせなかった', e);
  }
  const u = new URL(location.href);
  u.searchParams.set(RELOAD_PARAM, String(Date.now()));
  location.replace(u.toString());
}

/** hardReload の しるしを アドレスから けす（ほかの ?time= などは のこす） */
function dropReloadParam(): void {
  const u = new URL(location.href);
  if (!u.searchParams.has(RELOAD_PARAM)) return;
  u.searchParams.delete(RELOAD_PARAM);
  history.replaceState(history.state, '', u.toString());
}
