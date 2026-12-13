/**
 * アセットの読み込み。パスは公開ディレクトリ（public/）からの相対。
 * 土台（regionManifest.ts の CORE_PATTERNS）は いつも 先読み されているが、地方の 曲や 絵は はじめて 使うときに
 * 取りにいく。オフラインで まだ 取っていない ものは 読めないので、呼ぶ側は 仮の 絵・無音で つづける。
 */
const BASE = import.meta.env.BASE_URL;

export function url(path: string): string {
  return BASE + path.replace(/^\//, '');
}

/** 通信できずに 読めなかった（オフライン・圏外）。ファイルが 無い（404）のとは 分けて あつかう */
export class OfflineError extends Error {
  constructor(path: string) {
    super(`つうしん できず よみこめません: ${path}`);
    this.name = 'OfflineError';
  }
}

export function isOfflineError(e: unknown): boolean {
  return e instanceof OfflineError;
}

/** いま オフラインか（わからないときは オンライン あつかい） */
export function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

const retries = new Set<() => void>();
let retryListening = false;

/**
 * 通信できずに 読めなかった ものを、つながりなおしたとき（online）に 1 回だけ もういちど ためす。
 * 失敗の たびに すぐ 取りなおすと 止まらないので、つながりなおすまで 待つ
 */
export function retryWhenOnline(fn: () => void): void {
  if (typeof window === 'undefined') return;
  retries.add(fn);
  if (retryListening) return;
  retryListening = true;
  window.addEventListener('online', () => {
    const fns = [...retries];
    retries.clear();
    for (const f of fns) f();
  });
}

const imageCache = new Map<string, Promise<HTMLImageElement>>();

/**
 * 絵を読む（同じ パスは 同じ Promise）。オフラインで 読めなかった ときは OfflineError で、覚えておかない
 * （あとで つながったら 読みなおせる）。それ以外の 失敗（絵が 無い）は 覚えておく
 */
export function loadImage(path: string): Promise<HTMLImageElement> {
  let p = imageCache.get(path);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => {
        if (isOffline()) {
          imageCache.delete(path);
          reject(new OfflineError(path));
        } else reject(new Error(`画像を読み込めません: ${path}`));
      };
      img.src = url(path);
    });
    imageCache.set(path, p);
  }
  return p;
}

/** fetch そのものの 失敗（通信できない）は OfflineError、とどいたが 404 などは ふつうの Error */
async function fetchAsset(path: string): Promise<Response> {
  let r: Response;
  try {
    r = await fetch(url(path));
  } catch {
    throw new OfflineError(path);
  }
  if (!r.ok) throw new Error(`読み込めません: ${path}（${r.status}）`);
  return r;
}

export async function loadJson<T>(path: string): Promise<T> {
  return (await (await fetchAsset(path)).json()) as T;
}

export async function loadArrayBuffer(path: string): Promise<ArrayBuffer> {
  const r = await fetchAsset(path);
  try {
    return await r.arrayBuffer();
  } catch {
    throw new OfflineError(path);  // とちゅうで 切れた
  }
}
