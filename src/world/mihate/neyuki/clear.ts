/**
 * 人・看板・置き物の 下の まつ（P）を ゆき（n）に する（まつの 林の 中に 置いても 木に うまらない）。
 * 地形を つくる 関数と 置き物の 並びを べつに 書くので、さいごに ここで あわせる。
 */
import type { MapObj } from '../../types';

export function clearUnder(rows: string[], objs: readonly MapObj[]): string[] {
  const g = rows.map((r) => [...r]);
  for (const o of objs) {
    if (o.kind === 'building') continue;
    if (o.kind === 'item' && o.hidden) continue;
    if (o.kind === 'sign' && o.style === 'none') continue;
    if (g[o.y]?.[o.x] === 'P') g[o.y][o.x] = 'n';
  }
  return g.map((r) => r.join(''));
}
