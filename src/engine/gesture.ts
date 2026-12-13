/**
 * タッチ（指・マウス・ペン）の動きを、ゲーム座標の「ジェスチャー」にする（画面やDOMを知らない純粋な部品）。
 *  - down:      さわった
 *  - long:      400ms 動かさずに押しつづけた（1 回だけ）
 *  - tap:       みじかく押して はなした（2 回目が早ければ double: true）
 *  - dragStart / drag / dragEnd: すべらせた（dragEnd は はなしたときの速さつき。リストの慣性に使う）
 *  - up:        はなした
 * 長押しを だれも うけとらなかった（claimLong されなかった）ときは、はなしたときに tap にする
 * （ゆっくり タップしても 押したことに なるように）。
 * 位置はゲーム座標（640×360）。ドラッグとみなす距離（slop）は呼び出し側が CSS px から換算して渡す。
 */
export interface Pt { x: number; y: number }

export type GestureEvent =
  | { kind: 'down'; x: number; y: number }
  | { kind: 'long'; x: number; y: number }
  | { kind: 'tap'; x: number; y: number; double: boolean }
  | { kind: 'dragStart'; x: number; y: number; sx: number; sy: number }
  | { kind: 'drag'; x: number; y: number; dx: number; dy: number; sx: number; sy: number }
  | { kind: 'dragEnd'; x: number; y: number; vx: number; vy: number; sx: number; sy: number }
  | { kind: 'up'; x: number; y: number };

/** いま押している指のようす */
export interface PointerState {
  down: boolean;
  /** 押した回数の通し番号（押すたびに 1 ふえる。同じ押しかたかを見分ける） */
  press: number;
  /** いまの位置 */
  x: number;
  y: number;
  /** 押しはじめた位置 */
  sx: number;
  sy: number;
  /** 押してからの ミリ秒 */
  ms: number;
  dragging: boolean;
  long: boolean;
}

export const LONG_PRESS_MS = 400;
export const DOUBLE_TAP_MS = 350;
/** ダブルタップとみなす 2 回のタップの距離（ゲーム座標） */
export const DOUBLE_TAP_DIST = 24;
/** ドラッグとみなす動き（CSS px）。ゲーム座標へは画面の倍率で割る */
export const DRAG_SLOP_CSS = 10;

export class GestureTracker {
  readonly state: PointerState = { down: false, press: 0, x: 0, y: 0, sx: 0, sy: 0, ms: 0, dragging: false, long: false };
  /** このフレームのジェスチャー（tick で入れかわる） */
  events: GestureEvent[] = [];
  private pending: GestureEvent[] = [];
  private id: number | null = null;
  private t0 = 0;
  private slop = 6;
  private longClaimed = false;
  private last: Pt = { x: 0, y: 0 };
  private samples: { t: number; x: number; y: number }[] = [];
  private lastTap: { t: number; x: number; y: number } | null = null;

  /** 指を置いた。slop はドラッグとみなす距離（ゲーム座標） */
  down(id: number, x: number, y: number, t: number, slop = 6): void {
    if (this.id !== null) return; // 2 本目の指は見ない
    this.id = id;
    this.t0 = t;
    this.slop = slop;
    this.longClaimed = false;
    Object.assign(this.state, { down: true, press: this.state.press + 1, x, y, sx: x, sy: y, ms: 0, dragging: false, long: false });
    this.last = { x, y };
    this.samples = [{ t, x, y }];
    this.pending.push({ kind: 'down', x, y });
  }

  move(id: number, x: number, y: number, t: number): void {
    if (id !== this.id) return;
    const s = this.state;
    s.x = x;
    s.y = y;
    this.samples.push({ t, x, y });
    while (this.samples.length > 2 && t - this.samples[0].t > 100) this.samples.shift();
    if (!s.dragging && Math.hypot(x - s.sx, y - s.sy) > this.slop) {
      s.dragging = true;
      this.pending.push({ kind: 'dragStart', x, y, sx: s.sx, sy: s.sy });
      this.last = { x: s.sx, y: s.sy };
    }
    if (s.dragging) {
      const dx = x - this.last.x;
      const dy = y - this.last.y;
      if (dx || dy) this.pending.push({ kind: 'drag', x, y, dx, dy, sx: s.sx, sy: s.sy });
      this.last = { x, y };
    }
  }

  up(id: number, x: number, y: number, t: number): void {
    if (id !== this.id) return;
    this.move(id, x, y, t);
    const s = this.state;
    if (s.dragging) {
      const [vx, vy] = this.velocity(t);
      this.pending.push({ kind: 'dragEnd', x, y, vx, vy, sx: s.sx, sy: s.sy });
    } else if (!s.long || !this.longClaimed) {
      const lt = this.lastTap;
      const double = !!lt && t - lt.t <= DOUBLE_TAP_MS && Math.hypot(x - lt.x, y - lt.y) <= DOUBLE_TAP_DIST;
      this.pending.push({ kind: 'tap', x, y, double });
      this.lastTap = double ? null : { t, x, y };
    }
    this.pending.push({ kind: 'up', x, y });
    this.reset();
  }

  /** 指がはずれた（ほかの操作に とられた）。tap は出さない */
  cancel(id: number): void {
    if (id !== this.id) return;
    const s = this.state;
    if (s.dragging) this.pending.push({ kind: 'dragEnd', x: s.x, y: s.y, vx: 0, vy: 0, sx: s.sx, sy: s.sy });
    this.pending.push({ kind: 'up', x: s.x, y: s.y });
    this.reset();
  }

  /** 長押しを だれかが うけとった（はなしても tap にしない） */
  claimLong(): void {
    this.longClaimed = true;
  }

  /** いま押している指を「もう使った」ことにする（はなしても tap にしない。画面が切りかわったときなど） */
  consume(): void {
    if (this.state.down) { this.longClaimed = true; this.state.long = true; }
  }

  /** 毎フレーム 1 回。長押しの判定をして、たまったジェスチャーを events に移す */
  tick(t: number): void {
    const s = this.state;
    if (s.down) {
      s.ms = t - this.t0;
      if (!s.dragging && !s.long && s.ms >= LONG_PRESS_MS) {
        s.long = true;
        this.pending.push({ kind: 'long', x: s.x, y: s.y });
      }
    }
    this.events = this.pending;
    this.pending = [];
  }

  /** このフレームのジェスチャーを捨てる（押しているようすは そのまま） */
  clearEvents(): void {
    this.events = [];
  }

  /** はなしたときの速さ（ゲーム座標 / 1 フレーム 60fps） */
  private velocity(t: number): [number, number] {
    const ss = this.samples.filter((p) => t - p.t <= 100);
    if (ss.length < 2) return [0, 0];
    const a = ss[0];
    const b = ss[ss.length - 1];
    const dt = Math.max(1, b.t - a.t);
    return [((b.x - a.x) / dt) * (1000 / 60), ((b.y - a.y) / dt) * (1000 / 60)];
  }

  private reset(): void {
    this.id = null;
    Object.assign(this.state, { down: false, ms: 0, dragging: false, long: false });
  }
}

/** 画面の要素の位置（getBoundingClientRect）から、クライアント座標をゲーム座標にする（レターボックスの外は範囲外の値になる） */
export function clientToGame(clientX: number, clientY: number, rect: { left: number; top: number; width: number; height: number },
  gameW: number, gameH: number): Pt {
  return {
    x: ((clientX - rect.left) / Math.max(1, rect.width)) * gameW,
    y: ((clientY - rect.top) / Math.max(1, rect.height)) * gameH,
  };
}
