/**
 * フィールドの絵（AI で描いた素材を tools/pixelize でドット化したもの）を読み込む。
 * 元画像は art/field/raw/、変換後は public/sprites/field/。作り方は docs/DESIGN.md §8 を参照。
 *
 * まだ絵が無いもの（新しい地形のテクスチャ・建物・置き物・人）は、コードで描いた仮の絵を使う（fallback.ts）。
 * 絵ができたら public/ に置くだけで差し替わる。
 */
import { isOfflineError, loadImage, retryWhenOnline } from '../engine/assets';
import { playerLook } from '../game/playerLook';
import type { Campaign } from '../world/campaign';
import type { Theme } from '../world/types';
import { fallbackBuilding, fallbackProp, fallbackTexture, recolorSheet, snowify, tint } from './fallback';

export const TREE_KINDS = ['round', 'oak', 'pine', 'sakura'] as const;
export type TreeKind = (typeof TREE_KINDS)[number];
const BASE_PROPS = [
  'rock', 'bush', 'sign', 'stump', 'flowers', 'tufts', 'barrel', 'firewood', 'ruin_broken', 'ruin_wall', 'ruin_block',
] as const;

export type Img = HTMLImageElement | HTMLCanvasElement;

export interface FieldArt {
  trees: Record<TreeKind, HTMLImageElement>;
  /** 草むらの株（9 種とその左右反転。根元の土の色は濃い緑に塗り替え済み） */
  tall: HTMLCanvasElement[];
  props: Record<string, Img>;
  /** 遺跡の柱。ルーン文字の光り方を変えた 4 コマ */
  pillar: HTMLCanvasElement[];
  water: HTMLImageElement;
  player: HTMLImageElement;
  npc: HTMLImageElement;
  symbol: HTMLImageElement;
}

const F = 'sprites/field/';

export function pixels(img: Img): ImageData {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0);
  return g.getImageData(0, 0, img.width, img.height);
}

/**
 * 草むらの株を、並べて使える形に整える。根元に見える土（茶色）を濃い緑に塗り替え、
 * 左右反転した版も作って種類を倍にする（同じ株が並んで見えないように）。
 */
function tallVariants(imgs: HTMLImageElement[]): HTMLCanvasElement[] {
  const out: HTMLCanvasElement[] = [];
  for (const img of imgs) {
    const d = pixels(img);
    const { width: w, height: h, data } = d;
    for (let y = Math.floor(h * 0.55); y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (!data[i + 3] || data[i] < data[i + 1] - 8) continue;
        const l = (data[i] + data[i + 1] + data[i + 2]) / 3;
        const dark = l < 70;
        data[i] = dark ? 26 : 44;
        data[i + 1] = dark ? 56 : 84;
        data[i + 2] = dark ? 28 : 38;
      }
    }
    for (const flip of [false, true]) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d')!;
      if (flip) {
        const t = document.createElement('canvas');
        t.width = w;
        t.height = h;
        t.getContext('2d')!.putImageData(d, 0, 0);
        g.translate(w, 0);
        g.scale(-1, 1);
        g.drawImage(t, 0, 0);
      } else g.putImageData(d, 0, 0);
      out.push(c);
    }
  }
  return out;
}

/** ルーン（水色に光る画素）の明るさを変えたコマを作る */
function glowFrames(img: HTMLImageElement): HTMLCanvasElement[] {
  const src = pixels(img);
  return [0.72, 0.9, 1.12, 0.9].map((k) => {
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d')!;
    const d = new ImageData(new Uint8ClampedArray(src.data), src.width, src.height);
    for (let i = 0; i < d.data.length; i += 4) {
      const r = d.data[i], gg = d.data[i + 1], b = d.data[i + 2];
      if (d.data[i + 3] && b > 150 && gg > 130 && b - r > 50) {
        d.data[i] = Math.min(255, r * k + (k > 1 ? 40 : 0));
        d.data[i + 1] = Math.min(255, gg * k + (k > 1 ? 20 : 0));
        d.data[i + 2] = Math.min(255, b * k);
      }
    }
    g.putImageData(d, 0, 0);
    return c;
  });
}

let cached: Promise<FieldArt> | null = null;

export function loadFieldArt(): Promise<FieldArt> {
  cached ??= (async () => {
    const img = (n: string) => loadImage(F + n + '.png');
    const [trees, tall, props, pillar, water, player, npc, symbol] = await Promise.all([
      Promise.all(TREE_KINDS.map((k) => img('tree_' + k))),
      Promise.all([...Array(9).keys()].map((i) => img('tall_' + i))),
      Promise.all(BASE_PROPS.map((n) => img(n.startsWith('ruin_') ? n : 'prop_' + n))),
      img('ruin_pillar'), img('tex_water'),
      img('player'), img('npc1'), loadImage('sprites/monsters/runemask_field.png'),
    ]);
    return {
      trees: Object.fromEntries(TREE_KINDS.map((k, i) => [k, trees[i]])) as Record<TreeKind, HTMLImageElement>,
      tall: tallVariants(tall),
      props: Object.fromEntries(BASE_PROPS.map((n, i) => [n, props[i]])),
      pillar: glowFrames(pillar),
      water, player, npc, symbol,
    };
  })();
  return cached;
}

// ------------------------------------------------------------ 地面のテクスチャ（256×256、継ぎ目なし）
const TEX_FILES: Record<string, string> = {
  grass: 'tex_grass', grassDark: 'tex_grass_dark', path: 'tex_path', pave: 'tex_pave', sand: 'tex_sand', snow: 'tex_snow',
  cave: 'tex_cave', dirt: 'tex_dirt', ash: 'tex_ash', floor: 'tex_floor', tilef: 'tex_tilef', rock: 'tex_rock',
  iwall: 'tex_iwall', ice: 'tex_ice', lava: 'tex_lava', cloud: 'tex_cloud', ruinfloor: 'tex_ruinfloor',
};
const texCache = new Map<string, Promise<ImageData>>();

/** 地面のテクスチャの画素（絵が無ければコードで作る） */
export function texture(kind: string): Promise<ImageData> {
  let p = texCache.get(kind);
  if (!p) {
    const file = TEX_FILES[kind] ?? 'tex_' + kind;
    p = loadImage(F + file + '.png').then(pixels).catch(() => fallbackTexture(kind));
    texCache.set(kind, p);
  }
  return p;
}

// ------------------------------------------------------------ 歩くキャラ・置き物・建物（あとから読み込む）
const charCache = new Map<string, Img>();
const charLoading = new Set<string>();
const propCache = new Map<string, Img>();
const propLoading = new Set<string>();
const bldCache = new Map<string, Img>();
const bldLoading = new Set<string>();

/**
 * 歩くキャラの絵。読み込み中は fallback（ふつうは 手持ちの 人の 絵）、絵が無いときは 手持ちの絵の色違いを返す。
 * 'player' は 体験版の 主人公（地方ごとの 主人公は playerSheet）
 */
export function charSheet(art: FieldArt, name: string, fallback: Img = art.npc): Img {
  if (name === 'player') return art.player;
  const hit = charCache.get(name);
  if (hit) return hit;
  if (!charLoading.has(name)) {
    charLoading.add(name);
    loadImage(`${F}chars/${name}.png`).then((i) => charCache.set(name, i)).catch((e: unknown) => {
      charCache.set(name, fallback === art.npc ? recolorSheet(art.npc, name) : fallback);
      // オフラインで まだ 取っていない 絵は、つながりなおしたら 読みなおす
      if (isOfflineError(e)) retryWhenOnline(() => { charLoading.delete(name); charCache.delete(name); });
    });
  }
  return fallback;
}

/** 主人公の 歩く 絵（地方ごと。game/playerLook.ts）。読み込み中・絵が無いときは 体験版の 主人公 */
export function playerSheet(art: FieldArt, campaign: Campaign | undefined): Img {
  return charSheet(art, playerLook(campaign).char, art.player);
}

/** 置き物の絵 */
export function propImage(art: FieldArt, name: string): Img {
  const base = art.props[name];
  if (base) return base;
  const hit = propCache.get(name);
  if (hit) return hit;
  if (!propLoading.has(name)) {
    propLoading.add(name);
    propCache.set(name, fallbackProp(name));
    loadImage(`${F}props/${name}.png`).then((i) => propCache.set(name, i)).catch(() => undefined);
  }
  return propCache.get(name)!;
}

const variantCache = new Map<string, { src: Img; out: HTMLCanvasElement }>();

/**
 * 建物の絵（家の赤・青は既存の絵。ほかは仮の絵 → 絵ができたら差し替わる）。
 * variant を わたすと 色を かえた 絵（MapDef.look.buildings。もとの 絵が かわったら 作りなおす）
 */
export function buildingImage(name: string, w: number, h: number, variant?: 'weathered'): Img {
  if (variant) {
    const src = buildingImage(name, w, h);
    const key = name + '@' + variant;
    const v = variantCache.get(key);
    if (v && v.src === src) return v.out;
    const out = tint(src, variant);
    variantCache.set(key, { src, out });
    return out;
  }
  const hit = bldCache.get(name);
  if (hit) return hit;
  if (!bldLoading.has(name)) {
    bldLoading.add(name);
    bldCache.set(name, fallbackBuilding(name, w, h));
    loadImage(`${F}${name.startsWith('house_') ? '' : 'buildings/'}${name}.png`).then((i) => bldCache.set(name, i)).catch(async (e: unknown) => {
      if (isOfflineError(e)) retryWhenOnline(() => { bldLoading.delete(name); bldCache.delete(name); });
      // 色違いの家は、赤い家の色を変えて作る
      if (name === 'house_green' || name === 'house_yellow') {
        const red = await loadImage(F + 'house_red.png');
        bldCache.set(name, tint(red, name === 'house_green' ? 'green' : 'yellow'));
      }
    });
  }
  return bldCache.get(name)!;
}

// ------------------------------------------------------------ テーマごとの木と草むら
const themeCache = new Map<string, { trees: Record<string, Img>; tall: Img[] }>();

/** テーマに合わせた木・草むらの絵（雪のテーマは白くするなど） */
export function themeArt(art: FieldArt, theme: Theme): { trees: Record<string, Img>; tall: Img[] } {
  const hit = themeCache.get(theme);
  if (hit) return hit;
  let trees: Record<string, Img> = { ...art.trees };
  let tall: Img[] = art.tall;
  if (theme === 'snow') {
    trees = Object.fromEntries(Object.entries(art.trees).map(([k, v]) => [k, snowify(v)]));
    tall = art.tall.map((t) => snowify(t));
  } else if (theme === 'volcano') {
    trees = Object.fromEntries(Object.entries(art.trees).map(([k, v]) => [k, tint(v, 'ash')]));
    tall = art.tall.map((t) => tint(t, 'ash'));
  } else if (theme === 'beach' || theme === 'sea') {
    tall = art.tall.map((t) => tint(t, 'dry'));
  } else if (theme === 'fog_sea') {
    // きりの うみ: しおかぜと 霧で あおみがかった 木と 草
    trees = Object.fromEntries(Object.entries(art.trees).map(([k, v]) => [k, tint(v, 'teal')]));
    tall = art.tall.map((t) => tint(t, 'teal'));
  } else if (theme === 'canyon' || theme === 'desert') {
    trees = Object.fromEntries(Object.entries(art.trees).map(([k, v]) => [k, tint(v, 'dry')]));
    tall = art.tall.map((t) => tint(t, 'dry'));
  } else if (theme === 'sky') {
    tall = art.tall.map((t) => tint(t, 'teal'));
  } else if (theme === 'highland') {
    // 雲より 上の 高原: 草むらは かぜに さらされた 金いろ、木は すこし 青みの ある みどり
    trees = Object.fromEntries(Object.entries(art.trees).map(([k, v]) => [k, tint(v, 'teal')]));
    tall = art.tall.map((t) => tint(t, 'dry'));
  }
  const out = { trees, tall };
  themeCache.set(theme, out);
  return out;
}

/** 雪の松・ヤシの木（専用の絵が無ければ作る） */
const special = new Map<string, Img>();
export function specialTree(art: FieldArt, kind: 'pine_snow' | 'palm'): Img {
  const hit = special.get(kind);
  if (hit) return hit;
  const fb: Img = kind === 'pine_snow' ? snowify(art.trees.pine) : fallbackProp('palm');
  special.set(kind, fb);
  loadImage(`${F}tree_${kind}.png`).then((i) => special.set(kind, i)).catch(() => undefined);
  return fb;
}
