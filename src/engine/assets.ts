/** アセットの読み込み。パスは公開ディレクトリ（public/）からの相対。 */
const BASE = import.meta.env.BASE_URL;

export function url(path: string): string {
  return BASE + path.replace(/^\//, '');
}

const imageCache = new Map<string, Promise<HTMLImageElement>>();

export function loadImage(path: string): Promise<HTMLImageElement> {
  let p = imageCache.get(path);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`画像を読み込めません: ${path}`));
      img.src = url(path);
    });
    imageCache.set(path, p);
  }
  return p;
}

export async function loadJson<T>(path: string): Promise<T> {
  const r = await fetch(url(path));
  if (!r.ok) throw new Error(`読み込めません: ${path}`);
  return (await r.json()) as T;
}

export async function loadArrayBuffer(path: string): Promise<ArrayBuffer> {
  const r = await fetch(url(path));
  if (!r.ok) throw new Error(`読み込めません: ${path}`);
  return r.arrayBuffer();
}
