/**
 * フィールドの絵（AI で描いた素材を tools/pixelize でドット化したもの）をまとめて読み込む。
 * 元画像は art/field/raw/、変換後は public/sprites/field/。作り方は docs/DESIGN.md §8 を参照。
 */
import { loadImage } from '../engine/assets';

export const TREE_KINDS = ['round', 'oak', 'pine', 'sakura'] as const;
export type TreeKind = (typeof TREE_KINDS)[number];
export const PROP_NAMES = [
  'rock', 'bush', 'sign', 'stump', 'flowers', 'tufts', 'barrel', 'firewood', 'ruin_broken', 'ruin_wall', 'ruin_block',
] as const;

export interface FieldArt {
  trees: Record<TreeKind, HTMLImageElement>;
  /** 草むらの株（9 種とその左右反転。根元の土の色は濃い緑に塗り替え済み） */
  tall: HTMLCanvasElement[];
  props: Record<string, HTMLImageElement>;
  houses: Record<'red' | 'blue', HTMLImageElement>;
  /** 遺跡の柱。ルーン文字の光り方を変えた 4 コマ */
  pillar: HTMLCanvasElement[];
  /** 地面のテクスチャ（256×256、継ぎ目なし）の画素 */
  tex: { grass: ImageData; grassDark: ImageData; path: ImageData };
  water: HTMLImageElement;
  player: HTMLImageElement;
  npc: HTMLImageElement;
  symbol: HTMLImageElement;
}

const F = 'sprites/field/';

function pixels(img: HTMLImageElement): ImageData {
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
    const [trees, tall, props, red, blue, pillar, grass, grassDark, path, water, player, npc, symbol] = await Promise.all([
      Promise.all(TREE_KINDS.map((k) => img('tree_' + k))),
      Promise.all([...Array(9).keys()].map((i) => img('tall_' + i))),
      Promise.all(PROP_NAMES.map((n) => img(n.startsWith('ruin_') ? n : 'prop_' + n))),
      img('house_red'), img('house_blue'), img('ruin_pillar'),
      img('tex_grass'), img('tex_grass_dark'), img('tex_path'), img('tex_water'),
      img('player'), img('npc1'), loadImage('sprites/monsters/runemask_field.png'),
    ]);
    return {
      trees: Object.fromEntries(TREE_KINDS.map((k, i) => [k, trees[i]])) as Record<TreeKind, HTMLImageElement>,
      tall: tallVariants(tall),
      props: Object.fromEntries(PROP_NAMES.map((n, i) => [n, props[i]])),
      houses: { red, blue },
      pillar: glowFrames(pillar),
      tex: { grass: pixels(grass), grassDark: pixels(grassDark), path: pixels(path) },
      water, player, npc, symbol,
    };
  })();
  return cached;
}
