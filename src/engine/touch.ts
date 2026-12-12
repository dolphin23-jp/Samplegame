/**
 * 画面上の操作ボタン（十字キー・A・B・START・SELECT）。
 * HTML 要素として重ね、レイアウトに応じて「ゲーム画面の下」「左右」「重ねて半透明」に配置する。
 */
import type { Btn, Input } from './input';
import type { Layout } from './screen';

export class TouchControls {
  readonly root: HTMLDivElement;
  private pad: HTMLDivElement;
  private knob: HTMLDivElement;
  private a: HTMLDivElement;
  private b: HTMLDivElement;
  private start: HTMLDivElement;
  private select: HTMLDivElement;
  private padDir: Btn | null = null;
  visible = true;

  constructor(private input: Input) {
    this.root = el('div', 'touch-root');
    this.pad = el('div', 'tc-pad');
    this.pad.innerHTML = '<div class="tc-pad-h"></div><div class="tc-pad-v"></div>';
    this.knob = el('div', 'tc-pad-knob');
    this.pad.appendChild(this.knob);
    this.a = el('div', 'tc-btn tc-a', 'A');
    this.b = el('div', 'tc-btn tc-b', 'B');
    this.start = el('div', 'tc-small', 'START');
    this.select = el('div', 'tc-small', 'SELECT');
    this.root.append(this.pad, this.a, this.b, this.start, this.select);
    document.body.appendChild(this.root);

    this.bindPad();
    this.bindButton(this.a, 'a');
    this.bindButton(this.b, 'b');
    this.bindButton(this.start, 'start');
    this.bindButton(this.select, 'select');
  }

  private bindButton(node: HTMLElement, btn: Btn): void {
    const ids = new Set<number>();
    const update = () => {
      this.input.setTouch(btn, ids.size > 0);
      node.classList.toggle('on', ids.size > 0);
    };
    node.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      node.setPointerCapture(e.pointerId);
      ids.add(e.pointerId);
      update();
      navigator.vibrate?.(8);
    });
    const up = (e: PointerEvent) => { ids.delete(e.pointerId); update(); };
    node.addEventListener('pointerup', up);
    node.addEventListener('pointercancel', up);
    node.addEventListener('lostpointercapture', up);
  }

  private bindPad(): void {
    let active: number | null = null;
    const setDir = (d: Btn | null) => {
      if (d === this.padDir) return;
      if (this.padDir) this.input.setTouch(this.padDir, false);
      this.padDir = d;
      if (d) this.input.setTouch(d, true);
      const off = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as Record<string, number[]>;
      const [x, y] = d ? off[d] : [0, 0];
      this.knob.style.transform = `translate(${x * 22}%, ${y * 22}%)`;
      this.pad.classList.toggle('on', !!d);
    };
    const fromEvent = (e: PointerEvent) => {
      const r = this.pad.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      if (Math.hypot(dx, dy) < r.width * 0.1) return null;
      return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    };
    this.pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      active = e.pointerId;
      this.pad.setPointerCapture(e.pointerId);
      setDir(fromEvent(e));
    });
    this.pad.addEventListener('pointermove', (e) => {
      if (e.pointerId === active) setDir(fromEvent(e));
    });
    const end = (e: PointerEvent) => {
      if (e.pointerId !== active) return;
      active = null;
      setDir(null);
    };
    this.pad.addEventListener('pointerup', end);
    this.pad.addEventListener('pointercancel', end);
    this.pad.addEventListener('lostpointercapture', end);
  }

  layout(l: Layout): void {
    const show = this.visible && l.mode !== 'none';
    this.root.style.display = show ? 'block' : 'none';
    if (!show) return;
    this.root.dataset.mode = l.mode;
    const s = l.safe;
    const padSize = 132;
    const btn = 64;
    let padX: number, padY: number, abX: number, abY: number;
    if (l.mode === 'below') {
      const areaTop = l.top + l.height;
      const areaH = l.viewportH - s.bottom - areaTop;
      const cy = areaTop + areaH / 2;
      padX = s.left + 28;
      padY = cy - padSize / 2;
      abX = l.viewportW - s.right - 28 - (btn * 2 + 12);
      abY = cy - btn / 2 - 14;
      this.placeSmall(l.viewportW / 2 - 92, Math.min(l.viewportH - s.bottom - 40, cy + 40));
    } else if (l.mode === 'sides') {
      padX = s.left + Math.max(12, (l.left - s.left - padSize) / 2);
      padY = l.top + l.height - padSize - 8;
      abX = l.left + l.width + Math.max(8, (l.viewportW - s.right - l.left - l.width - (btn * 2 + 12)) / 2);
      abY = l.top + l.height - btn - 40;
      this.placeSmall(l.viewportW / 2 - 92, l.viewportH - s.bottom - 34);
    } else {
      padX = s.left + 16;
      padY = l.viewportH - s.bottom - padSize - 16;
      abX = l.viewportW - s.right - 16 - (btn * 2 + 12);
      abY = l.viewportH - s.bottom - btn - 40;
      this.placeSmall(l.viewportW / 2 - 92, l.viewportH - s.bottom - 34);
    }
    Object.assign(this.pad.style, { left: `${padX}px`, top: `${padY}px`, width: `${padSize}px`, height: `${padSize}px` });
    Object.assign(this.b.style, { left: `${abX}px`, top: `${abY + 26}px`, width: `${btn}px`, height: `${btn}px` });
    Object.assign(this.a.style, { left: `${abX + btn + 12}px`, top: `${abY}px`, width: `${btn}px`, height: `${btn}px` });
  }

  private placeSmall(x: number, y: number): void {
    Object.assign(this.select.style, { left: `${x}px`, top: `${y}px` });
    Object.assign(this.start.style, { left: `${x + 100}px`, top: `${y}px` });
  }
}

function el(tag: string, cls: string, text?: string): HTMLDivElement {
  const n = document.createElement(tag) as HTMLDivElement;
  n.className = cls;
  if (text) n.textContent = text;
  return n;
}
