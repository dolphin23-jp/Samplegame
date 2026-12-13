/**
 * 戦闘で見せるトレーナーの絵（public/sprites/trainers/<name>.png）。
 * 絵が無いとき（オフラインで まだ 取っていないときも）は、名前から色を決めた人の形（影絵）を描いて代わりにする。
 */
import { isOfflineError, loadImage, retryWhenOnline } from '../engine/assets';
import type { Img } from './sprites';

const cache = new Map<string, Img>();
const loading = new Set<string>();

function hashStr(s: string): number {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

export function trainerSprite(name: string): Img {
  const hit = cache.get(name);
  if (hit) return hit;
  const ph = placeholder(name);
  cache.set(name, ph);
  if (!loading.has(name)) {
    loading.add(name);
    loadImage(`sprites/trainers/${name}.png`).then((i) => cache.set(name, i)).catch((e: unknown) => {
      if (isOfflineError(e)) retryWhenOnline(() => { loading.delete(name); cache.delete(name); });
    });
  }
  return ph;
}

function placeholder(name: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 152;
  const g = c.getContext('2d')!;
  const h = hashStr(name);
  const hue = h % 360;
  const coat = `hsl(${hue},45%,48%)`;
  const dark = `hsl(${hue},40%,30%)`;
  const hair = `hsl(${(h >> 9) % 360},35%,${25 + ((h >> 5) % 30)}%)`;
  const back = name.endsWith('_back');
  g.fillStyle = '#2a2a38';
  // 足
  g.fillRect(34, 112, 11, 36);
  g.fillRect(51, 112, 11, 36);
  // 胴
  g.fillStyle = dark;
  g.fillRect(24, 58, 48, 60);
  g.fillStyle = coat;
  g.fillRect(27, 60, 42, 54);
  // 腕
  g.fillStyle = dark;
  g.fillRect(14, 62, 12, 44);
  g.fillRect(70, 62, 12, 44);
  // 頭
  g.fillStyle = back ? hair : '#f4d4b4';
  g.beginPath(); g.ellipse(48, 38, 20, 22, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = hair;
  g.beginPath(); g.ellipse(48, 28, 21, 14, 0, Math.PI, Math.PI * 2); g.fill();
  if (!back) {
    g.fillStyle = '#303040';
    g.fillRect(40, 38, 4, 6);
    g.fillRect(53, 38, 4, 6);
  }
  // 輪郭
  g.globalCompositeOperation = 'destination-over';
  g.fillStyle = '#202028';
  g.fillRect(13, 57, 70, 92);
  g.beginPath(); g.ellipse(48, 37, 23, 25, 0, 0, Math.PI * 2); g.fill();
  return c;
}
