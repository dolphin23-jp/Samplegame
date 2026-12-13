/**
 * 地方の マップの つながり（docs/v2/FEATURES.md §10）。画面を もたない（テストで たしかめられる）。
 * - mapLinks / mapRoute: マップの 出口（端・出入口・建物の 扉）を たどって、目あての マップまでの 道（マップの 並び）を 幅優先で さがす。
 *   目的地の 矢印（overworld/fieldNav.ts）が つかう。
 * - regionLayout: 地図の 画面に 出す「場所」。屋内でない マップ（町・道路・洞窟・すいどう など）が 1 つずつ 場所に なり、
 *   屋内の マップ（家・試練の 館・塔の 中）は いちばん 近い 場所に まとめる。位置は MapDef.townMap の ある 町を 釘に して、
 *   つながっている 場所の まんなかに おく（道路は 町と 町の あいだ、行き止まりの 洞窟は 町の そばに ずらす）。
 * - discovery: 踏破率（入った 場所＋見つけた 名所 / 全部）。
 */
import { envMatches, worldEnv } from '../game/weather';
import { isVisited } from '../game/explore';
import { doorOf, parseMap, staticBlocked, tileAt } from '../overworld/map';
import { SOLID, SURF } from '../overworld/tiles';
import type { Facing, SaveData } from '../save/save';
import type { MapDef } from './types';

type Flags = Record<string, boolean>;

export type LinkKind = 'edge' | 'warp' | 'door';
export interface MapLink { to: string; kind: LinkKind }

/** フラグで 出し入れする 物が いまあるか（overworld/map.ts の present と おなじ きまり。flags が 無ければ いつも ある） */
function present(o: { hideIf?: string; showIf?: string }, flags?: Flags): boolean {
  if (!flags) return true;
  if (o.hideIf && flags[o.hideIf]) return false;
  if (o.showIf && !flags[o.showIf]) return false;
  return true;
}

/** そのマップから 出られる 先（同じ 行き先・同じ 種類は 1 つに まとめる） */
export function mapLinks(def: MapDef, flags?: Flags): MapLink[] {
  const out: MapLink[] = [];
  const seen = new Set<string>();
  const add = (to: string, kind: LinkKind) => {
    const k = `${kind}:${to}`;
    if (seen.has(k)) return;
    seen.add(k);
    out.push({ to, kind });
  };
  for (const d of ['n', 's', 'e', 'w'] as const) {
    const e = def.edges?.[d];
    if (e) add(e.to, 'edge');
  }
  // いま しまっている 出入口（when）は つかわない
  for (const w of def.warps ?? []) if (!w.when || envMatches(w.when, worldEnv())) add(w.to, 'warp');
  for (const o of def.objects ?? []) if (o.kind === 'building' && o.to && present(o, flags)) add(o.to, 'door');
  return out;
}

const INDEX = new WeakMap<readonly MapDef[], Map<string, MapDef>>();
function indexOf(maps: readonly MapDef[]): Map<string, MapDef> {
  let m = INDEX.get(maps);
  if (!m) {
    m = new Map(maps.map((d) => [d.id, d]));
    INDEX.set(maps, m);
  }
  return m;
}

/**
 * from から to までの 道（マップの id の 並び。from と to を ふくむ）。つながっていなければ null。
 * flags を わたすと、フラグで 消えている 建物の 扉は 通らない。
 */
export function mapRoute(maps: readonly MapDef[], from: string, to: string, flags?: Flags): string[] | null {
  const byId = indexOf(maps);
  if (!byId.has(from) || !byId.has(to)) return null;
  if (from === to) return [from];
  const prev = new Map<string, string | null>([[from, null]]);
  const q = [from];
  for (let i = 0; i < q.length; i++) {
    const cur = q[i];
    for (const l of mapLinks(byId.get(cur)!, flags)) {
      if (prev.has(l.to) || !byId.has(l.to)) continue;
      prev.set(l.to, cur);
      if (l.to === to) {
        const path = [to];
        for (let p = prev.get(to); p; p = prev.get(p)) path.unshift(p);
        return path;
      }
      q.push(l.to);
    }
  }
  return null;
}

/** いまの マップから となりの マップへ 出る マス */
export interface MapExit {
  x: number;
  y: number;
  kind: LinkKind;
  /** 端なら 出る 向き */
  dir?: Facing;
}

/**
 * def から next へ 出られる マス: 端（その 辺の 通れる マス。水は なみのりで 通れる）・出入口（warps）・建物の 扉。
 * 目的地の 矢印は この中で 主人公から いちばん 近い マスを さす。flags が 無ければ フラグで 消える 扉も ふくめる。
 */
export function mapExits(def: MapDef, next: string, flags?: Flags): MapExit[] {
  const m = parseMap(def);
  const out: MapExit[] = [];
  const sides = [['n', 'up'], ['s', 'down'], ['w', 'left'], ['e', 'right']] as const;
  for (const [k, dir] of sides) {
    if (def.edges?.[k]?.to !== next) continue;
    const n = k === 'n' || k === 's' ? m.w : m.h;
    for (let i = 0; i < n; i++) {
      const x = k === 'w' ? 0 : k === 'e' ? m.w - 1 : i;
      const y = k === 'n' ? 0 : k === 's' ? m.h - 1 : i;
      const t = tileAt(m, x, y);
      if (SOLID.has(t) && !SURF.has(t)) continue;
      if (staticBlocked(m, x, y, flags ?? {}, true)) continue;
      out.push({ x, y, kind: 'edge', dir });
    }
  }
  for (const w of def.warps ?? []) if (w.to === next && (!w.when || envMatches(w.when, worldEnv()))) out.push({ x: w.x, y: w.y, kind: 'warp' });
  for (const o of def.objects ?? []) {
    if (o.kind !== 'building' || o.to !== next || !present(o, flags)) continue;
    const [x, y] = doorOf(o);
    out.push({ x, y, kind: 'door' });
  }
  return out;
}

// ------------------------------------------------------------ 地図の 場所
export interface Place {
  /** 代表の マップの id */
  id: string;
  /** 地図に 出す 名前（{player} などは 画面で 置きかえる） */
  name: string;
  /** 地図の 上の 位置（0〜1） */
  x: number;
  y: number;
  /** MapDef.townMap の ある 町 */
  town: boolean;
  theme: MapDef['theme'];
  /** この 場所に まとめた マップ（代表を ふくむ） */
  members: string[];
  /** となりの 場所（屋内を とおって つながる ものも ふくむ） */
  links: string[];
}

export interface RegionLayout {
  places: Place[];
  /** マップの id → 場所の id（どこにも つながらない マップは のらない） */
  placeOf: Map<string, string>;
  byId: Map<string, Place>;
}

/** 行き止まりの 場所を 町から ずらす 距離（地図の 横幅に たいする わりあい）と、地図の 縦横の 比 */
const SPREAD = 0.034;
const ASPECT = 624 / 288;

const LAYOUTS = new WeakMap<readonly MapDef[], RegionLayout>();

/**
 * 地図の 場所を つくる。pins は 位置を 手で きめる 場所（町の townMap より 優先）。
 * 屋内で ない マップと townMap の ある マップが 場所。ほかは いちばん 近い 場所に まとめる。
 */
export function regionLayout(maps: readonly MapDef[], pins: Record<string, { x: number; y: number }> = {}): RegionLayout {
  const hit = LAYOUTS.get(maps);
  if (hit) return hit;
  const byId = indexOf(maps);
  // つながり（向きは 見ない）
  const adj = new Map<string, string[]>(maps.map((d) => [d.id, []]));
  const join = (a: string, b: string) => {
    if (a === b || !adj.has(a) || !adj.has(b)) return;
    if (!adj.get(a)!.includes(b)) adj.get(a)!.push(b);
    if (!adj.get(b)!.includes(a)) adj.get(b)!.push(a);
  };
  for (const d of maps) for (const l of mapLinks(d)) join(d.id, l.to);
  const isPlace = (d: MapDef) => !d.indoor || !!d.townMap;
  const placeIds = maps.filter(isPlace).map((d) => d.id);
  const placeSet = new Set(placeIds);

  // 屋内の マップ → いちばん 近い 場所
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

  // 場所どうしの つながり（屋内の マップを とおる ものも）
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

  // 位置: 釘（pins・townMap）は そのまま、ほかは つながる 場所の まんなかへ（くりかえして ならす）
  const pos = new Map<string, { x: number; y: number }>();
  const fixed = new Set<string>();
  for (const id of placeIds) {
    const p = pins[id] ?? byId.get(id)!.townMap;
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
  // かさなった 場所（行き止まりの 洞窟・何階もの ダンジョン）は 先の ものの まわりに ずらす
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
      // 町から 海や 道の ない ほう（上 → 右上 → 左上 …）へ
      const k = spun.get(base) ?? 0;
      spun.set(base, k + 1);
      const a = -Math.PI / 2 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.9;
      const q = pos.get(base)!;
      p.x = Math.min(0.98, Math.max(0.02, q.x + Math.cos(a) * SPREAD));
      p.y = Math.min(0.97, Math.max(0.03, q.y + Math.sin(a) * SPREAD * ASPECT));
    }
    kept.push(id);
  }

  const places: Place[] = placeIds.map((id) => {
    const d = byId.get(id)!;
    const p = pos.get(id)!;
    return {
      id, name: d.name, x: p.x, y: p.y, town: !!d.townMap, theme: d.theme,
      members: maps.filter((m) => placeOf.get(m.id) === id).map((m) => m.id), links: links.get(id)!,
    };
  });
  const layout: RegionLayout = { places, placeOf, byId: new Map(places.map((p) => [p.id, p])) };
  LAYOUTS.set(maps, layout);
  return layout;
}

/** 踏破率: 入った 場所（まとめた マップの どれかに 入った）＋見つけた 名所 / 場所の 数＋名所の 数 */
export function discovery(layout: RegionLayout, save: SaveData, landmarks: readonly string[] = []): { visited: number; total: number; pct: number } {
  const placesVisited = layout.places.filter((p) => p.members.some((m) => isVisited(save, m))).length;
  const marks = landmarks.filter((l) => save.landmarks?.includes(l)).length;
  const visited = placesVisited + marks;
  const total = layout.places.length + landmarks.length;
  return { visited, total, pct: total ? Math.floor((visited * 100) / total) : 0 };
}
