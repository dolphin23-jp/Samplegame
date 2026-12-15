/**
 * 攻略ページの「ばしょ」の 全体図（地方の 地図）の データ。
 * ゲームの メニューの「ちず」（ui/regionMap.ts）と おなじ きめかた（world/mapGraph.ts の regionLayout）で 場所を つくる:
 *  - 屋内で ない マップ（町・道路・洞窟 など）と MapDef.townMap の ある マップが 1 つずつ「場所」
 *  - 屋内の マップ（家・館・塔の 中）は いちばん 近い 場所に まとめる
 *  - 位置は townMap の ある 町を 釘に して、つながる 場所の まんなかへ（行き止まりは 町の そばへ ずらす）
 * ゲームの 地図と ちがい、時間帯で ひらく 出入口（warps の when）も つながりに 入れる（ビルドの 時刻で かわらないように）。
 */
import type { MapDef } from '../../src/world/types';

const SPREAD = 0.034;
const ASPECT = 624 / 288;

export interface WikiPlace {
  id: string;
  x: number;
  y: number;
  town: boolean;
  /** 代表の マップを ふくむ、まとめた マップ */
  members: string[];
  /** となりの 場所（屋内を とおる ものも） */
  links: string[];
  /** 海を わたる つながり（どちらかが 海の マップ） */
  sea: string[];
}

function linksOf(d: MapDef): string[] {
  const out = new Set<string>();
  for (const s of ['n', 's', 'e', 'w'] as const) { const e = d.edges?.[s]; if (e) out.add(e.to); }
  for (const w of d.warps ?? []) out.add(w.to);
  for (const o of d.objects ?? []) if (o.kind === 'building' && o.to) out.add(o.to);
  for (const v of d.dives ?? []) out.add(v.to);
  out.delete(d.id);
  return [...out];
}

export function wikiLayout(maps: readonly MapDef[]): WikiPlace[] {
  const byId = new Map(maps.map((d) => [d.id, d]));
  const adj = new Map<string, string[]>(maps.map((d) => [d.id, []]));
  const join = (a: string, b: string) => {
    if (a === b || !adj.has(a) || !adj.has(b)) return;
    if (!adj.get(a)!.includes(b)) adj.get(a)!.push(b);
    if (!adj.get(b)!.includes(a)) adj.get(b)!.push(a);
  };
  for (const d of maps) for (const to of linksOf(d)) join(d.id, to);
  const isPlace = (d: MapDef) => !d.indoor || !!d.townMap;
  const placeIds = maps.filter(isPlace).map((d) => d.id);
  const placeSet = new Set(placeIds);
  const placeOf = new Map<string, string>();
  for (const id of placeIds) placeOf.set(id, id);
  for (const d of maps) {
    if (placeSet.has(d.id)) continue;
    const seen = new Set([d.id]);
    const q = [d.id];
    for (let i = 0; i < q.length; i++) {
      const found = adj.get(q[i])!.find((n) => placeSet.has(n));
      if (found) { placeOf.set(d.id, found); break; }
      for (const n of adj.get(q[i])!) if (!seen.has(n)) { seen.add(n); q.push(n); }
    }
  }
  // つながりの ない へや（イベントで だけ はいる へや）は、 id の あたまが いちばん ながく おなじ へやの ばしょへ
  const parts = (id: string) => id.split('_');
  for (const d of maps) {
    if (placeOf.has(d.id)) continue;
    const me = parts(d.id);
    let best: string | undefined, bestN = 0;
    for (const [id, pl] of placeOf) {
      const o = parts(id);
      let n = 0;
      while (n < me.length && n < o.length && me[n] === o[n]) n++;
      if (n > bestN) { bestN = n; best = pl; }
    }
    if (best) placeOf.set(d.id, best);
  }
  const links = new Map<string, string[]>();
  for (const id of placeIds) {
    const out: string[] = [];
    const seen = new Set([id]);
    const q = [id];
    for (let i = 0; i < q.length; i++) {
      for (const n of adj.get(q[i])!) {
        if (seen.has(n)) continue;
        seen.add(n);
        if (placeSet.has(n)) out.push(n);
        else q.push(n);
      }
    }
    links.set(id, out);
  }
  const pos = new Map<string, { x: number; y: number }>();
  const fixed = new Set<string>();
  for (const id of placeIds) {
    const p = byId.get(id)!.townMap;
    if (p) { pos.set(id, { x: p.x, y: p.y }); fixed.add(id); }
  }
  const anchors = [...fixed].map((id) => pos.get(id)!);
  const cx = anchors.length ? anchors.reduce((a, p) => a + p.x, 0) / anchors.length : 0.5;
  const cy = anchors.length ? anchors.reduce((a, p) => a + p.y, 0) / anchors.length : 0.5;
  for (const id of placeIds) if (!pos.has(id)) pos.set(id, { x: cx, y: cy });
  for (let it = 0; it < 400; it++) {
    for (const id of placeIds) {
      if (fixed.has(id)) continue;
      const ns = links.get(id)!;
      if (!ns.length) continue;
      const p = pos.get(id)!;
      p.x = ns.reduce((a, n) => a + pos.get(n)!.x, 0) / ns.length;
      p.y = ns.reduce((a, n) => a + pos.get(n)!.y, 0) / ns.length;
    }
  }
  const order = [...placeIds].sort((a, b) => Number(fixed.has(b)) - Number(fixed.has(a)) || links.get(b)!.length - links.get(a)!.length);
  const kept: string[] = [];
  const spun = new Map<string, number>();
  for (const id of order) {
    const p = pos.get(id)!;
    const base = kept.find((k) => {
      const q = pos.get(k)!;
      return Math.hypot(q.x - p.x, (q.y - p.y) / ASPECT) < SPREAD * 0.6;
    });
    if (base && !fixed.has(id)) {
      const k = spun.get(base) ?? 0;
      spun.set(base, k + 1);
      const a = -Math.PI / 2 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.9;
      const q = pos.get(base)!;
      p.x = Math.min(0.98, Math.max(0.02, q.x + Math.cos(a) * SPREAD));
      p.y = Math.min(0.97, Math.max(0.03, q.y + Math.sin(a) * SPREAD * ASPECT));
    }
    kept.push(id);
  }
  // 攻略ページは 大きく できるので、かさなった 場所を すこし おしひろげる（釘の ある 場所は すこしだけ）
  const MIN = 0.026;
  for (let it = 0; it < 120; it++) {
    let moved = false;
    for (let i = 0; i < placeIds.length; i++) {
      for (let j = i + 1; j < placeIds.length; j++) {
        const a = pos.get(placeIds[i])!, b = pos.get(placeIds[j])!;
        const fa = fixed.has(placeIds[i]), fb = fixed.has(placeIds[j]);
        let dx = b.x - a.x, dy = (b.y - a.y) / ASPECT;
        let d = Math.hypot(dx, dy);
        const min = fa && fb ? MIN * 0.8 : MIN;
        if (d >= min) continue;
        if (d < 1e-6) { const t = (i * 7 + j * 13) % 360 * Math.PI / 180; dx = Math.cos(t); dy = Math.sin(t); d = 1; }
        const push = (min - Math.min(d, min)) / 2 + 0.0005;
        const ux = (dx / d) * push, uy = (dy / d) * push * ASPECT;
        const ka = fa && !fb ? 0 : fb && !fa ? 2 : 1, kb = fb && !fa ? 0 : fa && !fb ? 2 : 1;
        a.x -= ux * ka; a.y -= uy * ka; b.x += ux * kb; b.y += uy * kb;
        moved = true;
      }
    }
    for (const id of placeIds) { const p = pos.get(id)!; p.x = Math.min(0.985, Math.max(0.015, p.x)); p.y = Math.min(0.98, Math.max(0.02, p.y)); }
    if (!moved) break;
  }
  const r = (v: number) => Math.round(v * 10000) / 10000;
  const isSea = (id: string) => byId.get(id)?.theme === 'sea' || byId.get(id)?.theme === 'fog_sea';
  return placeIds.map((id) => {
    const p = pos.get(id)!;
    const ls = links.get(id)!;
    return {
      id, x: r(p.x), y: r(p.y), town: !!byId.get(id)!.townMap,
      members: maps.filter((m) => placeOf.get(m.id) === id).map((m) => m.id), links: ls,
      sea: ls.filter((l) => isSea(l) || isSea(id)),
    };
  });
}
