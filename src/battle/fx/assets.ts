/**
 * 技の演出の素材（public/sprites/fx/<family>.png と manifest.json）の読み込みと、作りおきの絵。
 *
 * - 絵はコマを横に並べた帯（1 コマ = frame px の正方形）。モンスターと同じ密度なので 1:1 で描く。
 * - blend 'add' の帯は黒い背景で、加算（'lighter'）で描く。'normal' は本物の透明。
 * - tint の帯は白黒。タイプの色を かけた帯を、色ごとに 1 度だけ作って使いまわす（毎フレーム作らない）。
 * - 明るい背景では加算が白く とぶので、明るさを不透明度に変えた帯（keyed）を作り、ふつうに重ねる。
 */
import { loadImage, loadJson } from '../../engine/assets';

/** 素材の種類（manifest.json のキー。tests/fx.test.ts が ファイルと そろっているか確かめる） */
export const FX_FAMILIES = [
  'slash', 'claw', 'punch', 'kick', 'bite', 'drill', 'needles', 'beam', 'orb', 'explosion', 'wave', 'splash', 'bubbles',
  'flame', 'fire_pillar', 'embers', 'lightning', 'sparks', 'ice_shards', 'blizzard', 'leaves', 'vine', 'rocks', 'dust',
  'quake', 'wind', 'smoke', 'poison', 'psychic', 'ghost', 'dark', 'steel', 'dragon', 'fairy', 'sound', 'sparkle', 'heal',
  'barrier', 'drain', 'stat_up', 'stat_down',
] as const;
export type FxFamily = (typeof FX_FAMILIES)[number];

/** manifest.json の 1 件（art/README_assets.md の Battle effects） */
export interface FxDef {
  /** 1 コマの大きさ（px、正方形） */
  frame: number;
  frames: number;
  fps: number;
  blend: 'add' | 'normal';
  anchor: 'center' | 'bottom';
  /** 白黒で、タイプの色を かけて使える */
  tint: boolean;
  /** いちばん強いコマ */
  peak?: number;
  /** 絵の動きの向き（左から右へ攻めるときは そのまま、右から左は反転） */
  dir?: 'left' | 'right';
  /** ビームの胴体（横に つなげられる） */
  loop?: boolean;
}

let manifest: Partial<Record<FxFamily, FxDef>> = {};
const images = new Map<FxFamily, HTMLImageElement>();
let loading: Promise<void> | null = null;

/** 素材を読み込む（戦闘の はじめに呼ぶ。2 回目からは同じ Promise） */
export function preloadFx(): Promise<void> {
  if (!loading) {
    loading = (async () => {
      manifest = await loadJson<Partial<Record<FxFamily, FxDef>>>('sprites/fx/manifest.json');
      await Promise.all(FX_FAMILIES.map(async (f) => {
        if (!manifest[f]) return;
        try { images.set(f, await loadImage(`sprites/fx/${f}.png`)); } catch { /* 無い絵は描かない */ }
      }));
    })().catch(() => { loading = null; });
  }
  return loading;
}

export function fxDef(f: FxFamily): FxDef | undefined {
  return manifest[f];
}

/** 読み込みずみの絵（まだなら null。演出はその素材だけ とばす） */
export function fxImage(f: FxFamily): HTMLImageElement | null {
  return images.get(f) ?? null;
}

// ------------------------------------------------------------ 作りおき（色づけ・明るい背景用）
type Src = HTMLImageElement | HTMLCanvasElement;
const tinted = new Map<string, HTMLCanvasElement>();
const keyed = new Map<string, HTMLCanvasElement>();

function canvasOf(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })!];
}

/**
 * 帯の絵（tint の帯に color を かける。color が null や 色をつけない帯は そのまま）。
 * 色は かけ算でのせ、白いしんの部分は少し白く もどす（光って見えるように）。'normal' の帯は透明を もとにもどす。
 */
export function fxStrip(f: FxFamily, color: string | null): Src | null {
  const img = images.get(f);
  const def = manifest[f];
  if (!img || !def) return null;
  if (!color || !def.tint) return img;
  const k = `${f}|${color}`;
  const hit = tinted.get(k);
  if (hit) return hit;
  const [c, g] = canvasOf(img.width, img.height);
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = 0.3;
  g.drawImage(img, 0, 0);
  g.globalAlpha = 1;
  if (def.blend === 'normal') {
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(img, 0, 0);
  }
  g.globalCompositeOperation = 'source-over';
  tinted.set(k, c);
  return c;
}

/**
 * 加算の帯を、明るさ → 不透明度に かえた帯（明るい背景で ふつうに重ねる用。黒は透明、色は くすまない）。
 * 1 回だけ画素を読むので、戦闘の はじめ（warmKeyed）か 最初に使うときに作る。
 */
export function fxKeyed(f: FxFamily, color: string | null): Src | null {
  const def = manifest[f];
  if (!def || def.blend !== 'add') return null;
  const k = `${f}|${color ?? ''}`;
  const hit = keyed.get(k);
  if (hit) return hit;
  const src = fxStrip(f, color);
  if (!src) return null;
  const [c, g] = canvasOf(src.width, src.height);
  g.drawImage(src, 0, 0);
  try {
    const d = g.getImageData(0, 0, c.width, c.height);
    const p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const m = Math.max(p[i], p[i + 1], p[i + 2]);
      if (m < 10) { p[i + 3] = 0; continue; }
      const s = 255 / m;
      p[i] = Math.min(255, p[i] * s);
      p[i + 1] = Math.min(255, p[i + 1] * s);
      p[i + 2] = Math.min(255, p[i + 2] * s);
      // 暗い ふちは うすく、明るい しんは しっかり
      p[i + 3] = Math.min(255, m * 1.25);
    }
    g.putImageData(d, 0, 0);
  } catch { return null; }
  keyed.set(k, c);
  return c;
}

/** 明るい背景のときに、加算の帯を 前もって作っておく（1 回に 1 つ。作ったら true） */
export function warmKeyed(f: FxFamily, color: string | null): boolean {
  const k = `${f}|${color ?? ''}`;
  if (keyed.has(k) || !images.get(f)) return false;
  return !!fxKeyed(f, color);
}
