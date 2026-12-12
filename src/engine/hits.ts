/**
 * タップできる場所（ヒット領域）。シーンは update() の中で、描いている物の四角（640×360 の座標）を
 * タップ・長押し・ダブルタップ・ドラッグの処理といっしょに登録し、dispatch() でこのフレームの
 * ジェスチャーを配る。登録は毎フレームやりなおす（main のループが update の前に clear する）。
 * 押している あいだは、押した場所を うすく光らせる（main のループが drawPressed で描く）。
 *
 * iPad（11インチ・mini は 1 ゲームドット = 1.5pt）で 44pt 以上の的にするため、小さい四角は
 * MIN_TARGET まで ひろげて当たりを見る（ちょうど中に入っている四角が いちばん優先）。
 */
import type { GestureEvent, PointerState, Pt } from './gesture';

export interface Rect { x: number; y: number; w: number; h: number }

export interface DragInfo {
  phase: 'start' | 'move' | 'end';
  x: number;
  y: number;
  /** 押しはじめた位置 */
  sx: number;
  sy: number;
  /** 前のフレームからの動き */
  dx: number;
  dy: number;
  /** はなしたときの速さ（end のとき。1 フレームあたり） */
  vx: number;
  vy: number;
}

export interface HitOpts {
  tap?: (p: Pt) => void;
  /** ダブルタップ（あれば 2 回目のタップの かわりに呼ぶ） */
  double?: (p: Pt) => void;
  long?: (p: Pt) => void;
  drag?: (d: DragInfo) => void;
  /** 押しているあいだ 光らせるか（既定: tap・long・double があれば光らせる） */
  highlight?: boolean;
  /** 的の最小の大きさ（ゲームのドット）。既定 MIN_TARGET */
  min?: number;
}

export interface HitRegion extends HitOpts {
  id: string;
  rect: Rect;
}

/** 44pt ÷ 1.5（11インチ・mini の iPad で 1 ゲームドットの大きさ）≒ 30 */
export const MIN_TARGET = 30;

/** ジェスチャーを配るのに要る入力の部分（テストで まねしやすいように小さくしておく） */
export interface GestureSource {
  readonly gestures: readonly GestureEvent[];
  readonly pointer: Readonly<PointerState>;
  claimLong(): void;
}

export function inRect(p: Pt | null | undefined, r: Rect): boolean {
  return !!p && p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
}

/** 小さい四角を、まんなかを そろえたまま min まで ひろげる */
export function expandRect(r: Rect, min: number): Rect {
  const w = Math.max(r.w, min);
  const h = Math.max(r.h, min);
  return { x: r.x - (w - r.w) / 2, y: r.y - (h - r.h) / 2, w, h };
}

export class Hits {
  private list: HitRegion[] = [];
  private dragId: string | null = null;
  private pressId: string | null = null;

  /** 毎フレームの最初（main のループ）。押した場所・ドラッグ中の領域の id は のこす */
  clear(): void {
    this.list = [];
  }

  get regions(): readonly HitRegion[] {
    return this.list;
  }

  add(id: string, rect: Rect, opts: HitOpts = {}): void {
    this.list.push({ ...opts, id, rect });
  }

  get(id: string | null): HitRegion | null {
    if (id === null) return null;
    for (let i = this.list.length - 1; i >= 0; i--) if (this.list[i].id === id) return this.list[i];
    return null;
  }

  /** その点の領域（あとから登録したものが上）。ちょうど入るものが無ければ、ひろげた的のうち中心がいちばん近いもの */
  find(x: number, y: number): HitRegion | null {
    const p = { x, y };
    for (let i = this.list.length - 1; i >= 0; i--) if (inRect(p, this.list[i].rect)) return this.list[i];
    let best: HitRegion | null = null;
    let bestD = Infinity;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const r = this.list[i];
      if (!inRect(p, expandRect(r.rect, r.min ?? MIN_TARGET))) continue;
      const d = Math.hypot(x - (r.rect.x + r.rect.w / 2), y - (r.rect.y + r.rect.h / 2));
      if (d < bestD) { bestD = d; best = r; }
    }
    return best;
  }

  /**
   * このフレームのジェスチャーを、登録した領域に配る。何かの処理を呼んだら true。
   * tap が どの領域にも当たらなかったときは onMiss（窓の外をタップしたら閉じる などに使う）。
   */
  dispatch(input: GestureSource, onMiss?: (p: Pt) => void): boolean {
    let used = false;
    for (const e of input.gestures) {
      switch (e.kind) {
        case 'down':
          this.pressId = this.find(e.x, e.y)?.id ?? null;
          break;
        case 'long': {
          const r = this.get(this.pressId);
          if (r?.long && inRect(e, expandRect(r.rect, r.min ?? MIN_TARGET))) { input.claimLong(); r.long(e); used = true; }
          break;
        }
        case 'dragStart': {
          const r = this.find(e.sx, e.sy);
          if (r?.drag) {
            this.dragId = r.id;
            r.drag({ phase: 'start', x: e.x, y: e.y, sx: e.sx, sy: e.sy, dx: e.x - e.sx, dy: e.y - e.sy, vx: 0, vy: 0 });
            used = true;
          }
          break;
        }
        case 'drag': {
          const r = this.get(this.dragId);
          if (r?.drag) { r.drag({ phase: 'move', x: e.x, y: e.y, sx: e.sx, sy: e.sy, dx: e.dx, dy: e.dy, vx: 0, vy: 0 }); used = true; }
          break;
        }
        case 'dragEnd': {
          const r = this.get(this.dragId);
          this.dragId = null;
          if (r?.drag) { r.drag({ phase: 'end', x: e.x, y: e.y, sx: e.sx, sy: e.sy, dx: 0, dy: 0, vx: e.vx, vy: e.vy }); used = true; }
          break;
        }
        case 'tap': {
          const r = this.find(e.x, e.y);
          if (r && e.double && r.double) { r.double(e); used = true; }
          else if (r?.tap) { r.tap(e); used = true; }
          else if (!r && onMiss) { onMiss(e); used = true; }
          break;
        }
        case 'up':
          this.pressId = null;
          break;
      }
    }
    return used;
  }

  /** いま押している（光らせる）領域 */
  pressed(pointer: Readonly<PointerState>): HitRegion | null {
    if (!pointer.down || pointer.dragging) return null;
    const r = this.get(this.pressId);
    if (!r) return null;
    const on = r.highlight ?? !!(r.tap || r.long || r.double);
    if (!on) return null;
    return inRect(pointer, expandRect(r.rect, r.min ?? MIN_TARGET)) ? r : null;
  }

  /** ドラッグ中の領域の id */
  get dragging(): string | null {
    return this.dragId;
  }
}

/** 押している的を うすく光らせる（どの画面でも同じ見た目） */
export function drawPressed(ctx: CanvasRenderingContext2D, r: Rect): void {
  const x = Math.round(r.x);
  const y = Math.round(r.y);
  const w = Math.round(r.w);
  const h = Math.round(r.h);
  ctx.fillStyle = 'rgba(255,236,150,0.30)';
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = 'rgba(255,250,220,0.95)';
  ctx.fillRect(x + 2, y, w - 4, 2);
  ctx.fillRect(x + 2, y + h - 2, w - 4, 2);
  ctx.fillRect(x, y + 2, 2, h - 4);
  ctx.fillRect(x + w - 2, y + 2, 2, h - 4);
}

/**
 * リストのスクロール（ドラッグで動かし、はなすと慣性で すべって、行にそろって止まる）。
 * pos はドット。index は いちばん上の行。
 */
export class Scroller {
  pos = 0;
  vel = 0;
  max = 0;
  dragging = false;

  constructor(public step = 24) {}

  /** 行の数と見える行の数から、動ける範囲を決める */
  setRows(total: number, visible: number): void {
    this.max = Math.max(0, total - visible) * this.step;
    if (this.pos > this.max) this.pos = this.max;
    if (this.pos < 0) this.pos = 0;
  }

  get index(): number {
    return Math.round(this.pos / this.step);
  }

  set index(i: number) {
    this.pos = Math.max(0, Math.min(this.max, i * this.step));
    this.vel = 0;
  }

  /** 動いている（ドラッグ中か慣性で すべっている） */
  get moving(): boolean {
    return this.dragging || Math.abs(this.vel) > 0.05;
  }

  drag(d: DragInfo): void {
    if (d.phase === 'start') { this.dragging = true; this.vel = 0; this.pos = this.clamp(this.pos - d.dy); return; }
    if (d.phase === 'move') { this.pos = this.clamp(this.pos - d.dy); return; }
    this.dragging = false;
    this.vel = Math.max(-40, Math.min(40, -d.vy));
  }

  /** 毎フレーム。慣性で すべり、止まったら行にそろえる */
  update(): void {
    if (this.dragging) return;
    if (Math.abs(this.vel) > 0.3) {
      this.pos += this.vel;
      this.vel *= 0.93;
      if (this.pos <= 0 || this.pos >= this.max) { this.pos = this.clamp(this.pos); this.vel = 0; }
      return;
    }
    this.vel = 0;
    const target = this.index * this.step;
    const d = target - this.pos;
    this.pos = Math.abs(d) < 0.5 ? target : this.pos + d * 0.35;
  }

  private clamp(v: number): number {
    return Math.max(0, Math.min(this.max, v));
  }
}
