/**
 * 入力: キーボード・ゲームパッド・画面上のタッチボタンを、ひとつの仮想パッドにまとめる。
 */
export type Btn = 'up' | 'down' | 'left' | 'right' | 'a' | 'b' | 'start' | 'select';
export const BUTTONS: Btn[] = ['up', 'down', 'left', 'right', 'a', 'b', 'start', 'select'];
export type Source = 'touch' | 'keyboard' | 'gamepad';

const KEYMAP: Record<string, Btn> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
  KeyZ: 'a', Space: 'a', KeyX: 'b', Escape: 'b', Backspace: 'b',
  Enter: 'start', ShiftLeft: 'select', ShiftRight: 'select',
};

const REPEAT_DELAY = 18; // フレーム
const REPEAT_RATE = 5;

export class Input {
  private keyboard = new Set<Btn>();
  private touch = new Set<Btn>();
  private pad = new Set<Btn>();
  /** フレームの間に押して離された入力も取りこぼさないように、押された瞬間を記録する */
  private latched = new Set<Btn>();
  private cur = new Set<Btn>();
  private prev = new Set<Btn>();
  private held: Record<Btn, number> = { up: 0, down: 0, left: 0, right: 0, a: 0, b: 0, start: 0, select: 0 };
  lastSource: Source = 'touch';
  onSourceChange?: (s: Source) => void;
  /** 画面のタップ（メニュー項目の直接選択用）。ゲーム座標。1 フレームだけ有効。 */
  tap: { x: number; y: number } | null = null;
  private pendingTap: { x: number; y: number } | null = null;

  constructor() {
    window.addEventListener('keydown', (e) => {
      const b = KEYMAP[e.code];
      if (!b) return;
      e.preventDefault();
      this.keyboard.add(b);
      this.latched.add(b);
      this.setSource('keyboard');
    });
    window.addEventListener('keyup', (e) => {
      const b = KEYMAP[e.code];
      if (b) this.keyboard.delete(b);
    });
    window.addEventListener('blur', () => { this.keyboard.clear(); this.touch.clear(); });
  }

  private setSource(s: Source): void {
    if (this.lastSource !== s) {
      this.lastSource = s;
      this.onSourceChange?.(s);
    }
  }

  setTouch(b: Btn, down: boolean): void {
    if (down) { this.touch.add(b); this.latched.add(b); this.setSource('touch'); } else this.touch.delete(b);
  }

  queueTap(x: number, y: number): void {
    this.pendingTap = { x, y };
    this.setSource('touch');
  }

  private pollGamepad(): void {
    this.pad.clear();
    const pads = navigator.getGamepads?.() ?? [];
    for (const gp of pads) {
      if (!gp) continue;
      const p = (i: number) => !!gp.buttons[i]?.pressed;
      const ax = gp.axes[0] ?? 0;
      const ay = gp.axes[1] ?? 0;
      if (p(12) || ay < -0.5) this.pad.add('up');
      if (p(13) || ay > 0.5) this.pad.add('down');
      if (p(14) || ax < -0.5) this.pad.add('left');
      if (p(15) || ax > 0.5) this.pad.add('right');
      if (p(0)) this.pad.add('a');
      if (p(1)) this.pad.add('b');
      if (p(9)) this.pad.add('start');
      if (p(8)) this.pad.add('select');
    }
    if (this.pad.size) this.setSource('gamepad');
  }

  /** 毎フレームの最初に呼ぶ */
  update(): void {
    this.pollGamepad();
    this.prev = this.cur;
    this.cur = new Set([...this.keyboard, ...this.touch, ...this.pad, ...this.latched]);
    this.latched.clear();
    for (const b of BUTTONS) this.held[b] = this.cur.has(b) ? this.held[b] + 1 : 0;
    this.tap = this.pendingTap;
    this.pendingTap = null;
  }

  down(b: Btn): boolean { return this.cur.has(b); }
  pressed(b: Btn): boolean { return this.cur.has(b) && !this.prev.has(b); }
  released(b: Btn): boolean { return !this.cur.has(b) && this.prev.has(b); }
  /** メニュー用: 押した瞬間と、押し続けたときの連続入力 */
  repeat(b: Btn): boolean {
    const h = this.held[b];
    return h === 1 || (h > REPEAT_DELAY && (h - REPEAT_DELAY) % REPEAT_RATE === 0);
  }
  /** 押されている方向（最後に押されたものを優先しない単純版） */
  dir(): Btn | null {
    for (const b of ['up', 'down', 'left', 'right'] as Btn[]) if (this.cur.has(b)) return b;
    return null;
  }
  clear(): void {
    this.keyboard.clear();
    this.touch.clear();
    this.cur.clear();
    this.prev.clear();
  }
}
