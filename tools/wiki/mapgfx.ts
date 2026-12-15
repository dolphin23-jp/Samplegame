/**
 * 攻略ページの ちず（tools/wiki/ui/map.js）で マップを ゲームに にた 絵で えがく ための データ。
 * ゲームの 地面の きまり（overworld/ground.ts の themeGround・groundTextures・themeTexture、tiles.ts の GROUND_OF）を
 * そのまま つかって、文字ごとの 地面の 種類と 地面の 絵（public/sprites/field/tex_*.png）の 名前を きめる。
 * 建物・置き物・人の 絵の 名前と、マップの はしの 出口（通れる マスの ならび）も ここで ひろう。
 * マップを なおせば つぎの ビルドで ちずも かわる（手で 書く ところは ない）。
 */
import { groundTextures, themeGround, themeTexture } from '../../src/overworld/ground';
import { parseMap, tileAt } from '../../src/overworld/map';
import { CHARS, GROUND_OF, SOLID, SURF, T } from '../../src/overworld/tiles';
import { BUILDINGS, FLAT_DECOR } from '../../src/world/assets';
import type { MapDef, Theme } from '../../src/world/types';

/** public/sprites/field/ の 下の 絵の 名前（ファイルは よまない。名前の 一覧だけ） */
const FIELD_PNG = new Set(
  Object.keys(import.meta.glob('../../public/sprites/field/**/*.png')).map((k) =>
    k.replace(/^.*\/sprites\/field\//, '').replace(/\.png$/, ''),
  ),
);
/** public/sprites/field/ の 下に その 絵が あるか */
export function hasFieldPng(rel: string): boolean {
  return FIELD_PNG.has(rel);
}

/** art.ts の TEX_FILES と おなじ（地面の 種類 → 絵の ファイル名） */
const TEX_FILES: Record<string, string> = {
  grass: 'tex_grass', grassDark: 'tex_grass_dark', path: 'tex_path', pave: 'tex_pave', sand: 'tex_sand', snow: 'tex_snow',
  cave: 'tex_cave', dirt: 'tex_dirt', ash: 'tex_ash', floor: 'tex_floor', tilef: 'tex_tilef', rock: 'tex_rock',
  iwall: 'tex_iwall', ice: 'tex_ice', lava: 'tex_lava', cloud: 'tex_cloud', ruinfloor: 'tex_ruinfloor',
};
const texFile = (kind: string) => TEX_FILES[kind] ?? 'tex_' + kind;

/** ground.ts の cliffTop と おなじ（崖の 上面の 地面） */
function cliffTop(theme: Theme): string {
  switch (theme) {
    case 'snow': return 'snow';
    case 'village': case 'field': case 'forest': case 'mountain': case 'sky': case 'shrine': case 'city': case 'highland': return 'grass';
    case 'beach': case 'sea': case 'fog_sea': return 'grass';
    default: return 'rock';
  }
}

/** ground.ts の OBJECT_TILES と kindOfFn と おなじ（タイル → 地面の 種類） */
const OBJECT_TILES = new Set<number>([T.TREE, T.ROCK, T.RUIN, T.SIGN, T.FENCE, T.TALL, T.PINE, T.PALM, T.WATER, T.DEEP, T.LAVA, T.BRIDGE]);
function kindOf(theme: Theme, dflt: string, t: number): string {
  if (OBJECT_TILES.has(t)) return dflt;
  if (t === T.MAT || t === T.COUNTER || t === T.STAIRS) return theme === 'indoor' ? 'floor' : dflt;
  const k = GROUND_OF[t] ?? dflt;
  if (k === 'grass' && dflt !== 'grass' && t !== T.GRASS && t !== T.GRASS2 && t !== T.FLOWERS) return dflt;
  return k;
}

type Side = 'n' | 's' | 'e' | 'w';

export function mapGfx(def: MapDef) {
  const m = parseMap(def);
  const theme = def.theme;
  const dflt = themeGround(theme);
  // 文字 → 地面の 種類
  const k: Record<string, string> = {};
  for (const ch of new Set(def.rows.join(''))) {
    const t = CHARS[ch];
    if (t !== undefined) k[ch] = kindOf(theme, dflt, t);
  }
  // 地面の 種類 → 絵（無い 絵は null。ページは 色で ぬる）
  const names = new Set([...groundTextures(m), dflt, cliffTop(theme)]);
  if (m.tiles.includes(T.WATER) || m.tiles.includes(T.DEEP)) names.add('water');
  if (m.tiles.includes(T.LAVA)) names.add('lava');
  const tex: Record<string, string | null> = {};
  for (const n of names) {
    const file = n === 'water' ? 'tex_water' : texFile(def.groundTex?.[n] ?? themeTexture(theme, n));
    tex[n] = hasFieldPng(file) ? file : null;
  }
  // 建物（扉の マスと 行き先）
  const bld = (def.objects ?? []).flatMap((o) => {
    if (o.kind !== 'building') return [];
    const b = BUILDINGS[o.sprite];
    const file = o.sprite.startsWith('house_') ? (hasFieldPng(o.sprite) ? o.sprite : 'house_red') : hasFieldPng('buildings/' + o.sprite) ? 'buildings/' + o.sprite : null;
    return [{
      x: o.x, y: o.y, w: b.w, h: b.h, dx: b.door[0], dy: b.door[1], s: file,
      ...(o.sprite === 'house_green' || o.sprite === 'house_yellow' ? { tint: o.sprite.slice(6) } : {}),
      ...(o.to ? { to: o.to } : {}), ...(o.locked ? { locked: true } : {}),
      ...(o.hideIf || o.showIf ? { cond: true } : {}),
    }];
  });
  // 置き物: [x, y, 絵（無ければ 0）, はば, たかさ, しるし（1 通れない・2 ひらたい・4 とちゅうで 出し入れ）]
  const dec = (def.objects ?? []).flatMap((o): [number, number, string | 0, number, number, number][] => {
    if (o.kind !== 'decor') return [];
    const file = hasFieldPng('props/' + o.sprite) ? 'props/' + o.sprite : hasFieldPng('prop_' + o.sprite) ? 'prop_' + o.sprite : 0;
    const flat = FLAT_DECOR.has(o.sprite) || o.sprite === 'rug' || o.sprite === 'window';
    if (!file && !o.solid) return [];
    return [[o.x, o.y, file, o.w ?? 1, o.h ?? 1, (o.solid ? 1 : 0) | (flat ? 2 : 0) | (o.hideIf || o.showIf ? 4 : 0)]];
  });
  // 人: [x, y, 歩く 絵（'mon:種族' は モンスター）, 向き, とちゅうで 出し入れ なら 1]
  const chr = (def.objects ?? []).flatMap((o): [number, number, string, string, number][] => {
    if (o.kind !== 'npc' && o.kind !== 'trainer') return [];
    let s: string = o.sprite;
    if (!s.startsWith('mon:')) s = s === 'player' || s === 'npc1' ? s : hasFieldPng('chars/' + s) ? 'chars/' + s : 'npc1';
    return [[o.x, o.y, s, o.facing ?? 'down', o.hideIf || o.showIf ? 1 : 0]];
  });
  // はしの 出口（通れる マスの ならびごとに 1 つ）
  const edges: { d: Side; to: string; x: number; y: number; n: number }[] = [];
  for (const d of ['n', 's', 'w', 'e'] as const) {
    const to = def.edges?.[d]?.to;
    if (!to) continue;
    const len = d === 'n' || d === 's' ? m.w : m.h;
    let run: number[] = [];
    const flush = () => {
      if (!run.length) return;
      const mid = run[Math.floor(run.length / 2)];
      edges.push({ d, to, x: d === 'w' ? 0 : d === 'e' ? m.w - 1 : mid, y: d === 'n' ? 0 : d === 's' ? m.h - 1 : mid, n: run.length });
      run = [];
    };
    for (let i = 0; i < len; i++) {
      const x = d === 'w' ? 0 : d === 'e' ? m.w - 1 : i;
      const y = d === 'n' ? 0 : d === 's' ? m.h - 1 : i;
      const t = tileAt(m, x, y);
      const open = (!SOLID.has(t) || SURF.has(t)) && !m.blockers[y * m.w + x];
      if (open) run.push(i);
      else flush();
    }
    flush();
  }
  return {
    d: dflt, top: cliffTop(theme), k, tex, bld, dec, chr, edges,
    ...(def.look?.treeTint ? { treeTint: def.look.treeTint } : {}),
    ...(def.look?.tall ? { tall: def.look.tall } : {}),
    ...(def.look?.path ? { lpath: def.look.path } : {}),
    ...(def.look?.pave ? { lpave: def.look.pave } : {}),
    ...(def.underwater ? { under: true } : {}),
  };
}
export type MapGfx = ReturnType<typeof mapGfx>;
