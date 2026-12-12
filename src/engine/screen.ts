/**
 * 画面管理: ゲームは 640x360 の内部バッファに描き、表示用キャンバスへ整数倍で拡大する。
 * （iPad 11インチ・mini 横向きで 3倍＝1920x1080 端末ピクセル、12.9/13インチで 4倍＝2560x1440。
 *   どちらも下に操作ボタンが入る）
 * iPad の画面サイズ・向き・タッチ操作の有無から、ゲーム画面と操作ボタンの配置を決める。
 */
export const W = 640;
export const H = 360;

export type ControlsMode = 'below' | 'sides' | 'overlay' | 'none';

export interface Layout {
  /** 表示上の 1 ゲームピクセルあたりの CSS ピクセル */
  cssScale: number;
  /** デバイスピクセルでの倍率（整数） */
  devScale: number;
  left: number;
  top: number;
  width: number;
  height: number;
  mode: ControlsMode;
  viewportW: number;
  viewportH: number;
  safe: { top: number; right: number; bottom: number; left: number };
}

/** 操作ボタン群が必要とする大きさ（CSS px） */
const CTRL_BELOW_H = 150;
const CTRL_SIDE_W = 150;

export function computeLayout(vw: number, vh: number, dpr: number, touch: boolean,
  safe: Layout['safe']): Layout {
  const aw = vw - safe.left - safe.right;
  const ah = vh - safe.top - safe.bottom;
  const maxK = Math.max(1, Math.floor(Math.min((aw * dpr) / W, (ah * dpr) / H)));
  const mk = (k: number, mode: ControlsMode): Layout => {
    const width = (W * k) / dpr;
    const height = (H * k) / dpr;
    const left = safe.left + (aw - width) / 2;
    const top = mode === 'below' ? safe.top + Math.min(8, (ah - height - CTRL_BELOW_H) / 2)
      : safe.top + (ah - height) / 2;
    return { cssScale: k / dpr, devScale: k, left, top, width, height, mode, viewportW: vw, viewportH: vh, safe };
  };
  if (!touch) return mk(maxK, 'none');
  // 操作ボタンを避けるために縮めるのは 3/4 程度まで。それ以上小さくなるなら重ねて表示する
  const minK = Math.max(1, Math.ceil(maxK * 0.75));
  for (let k = maxK; k >= minK; k--) {
    const width = (W * k) / dpr;
    const height = (H * k) / dpr;
    if (ah - height >= CTRL_BELOW_H) return mk(k, 'below');
    if ((aw - width) / 2 >= CTRL_SIDE_W) return mk(k, 'sides');
  }
  return mk(maxK, 'overlay');
}

export class Screen {
  readonly buffer: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly display: HTMLCanvasElement;
  private readonly dctx: CanvasRenderingContext2D;
  layout!: Layout;

  constructor(display: HTMLCanvasElement) {
    this.display = display;
    this.buffer = document.createElement('canvas');
    this.buffer.width = W;
    this.buffer.height = H;
    this.ctx = this.buffer.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;
    this.dctx = display.getContext('2d')!;
  }

  applyLayout(layout: Layout): void {
    this.layout = layout;
    const d = this.display;
    d.width = W * layout.devScale;
    d.height = H * layout.devScale;
    d.style.width = `${layout.width}px`;
    d.style.height = `${layout.height}px`;
    d.style.left = `${layout.left}px`;
    d.style.top = `${layout.top}px`;
    this.dctx.imageSmoothingEnabled = false;
  }

  present(): void {
    this.dctx.imageSmoothingEnabled = false;
    this.dctx.drawImage(this.buffer, 0, 0, this.display.width, this.display.height);
  }
}

/** CSS の safe-area-inset を数値で読む */
export function readSafeArea(): Layout['safe'] {
  const probe = document.getElementById('safe-probe');
  if (!probe) return { top: 0, right: 0, bottom: 0, left: 0 };
  const s = getComputedStyle(probe);
  const n = (v: string) => parseFloat(v) || 0;
  return { top: n(s.paddingTop), right: n(s.paddingRight), bottom: n(s.paddingBottom), left: n(s.paddingLeft) };
}
