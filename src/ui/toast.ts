/**
 * 画面の上の みじかい お知らせ（オートセーブしたときなど）。どの画面の上にも出て、すこしたつと消える。
 * main のループが毎フレーム drawToast を呼ぶ。\n で 2 行以上にも できる。
 */
import type { BitmapFont } from '../engine/font';
import { W } from '../engine/screen';
import { drawWindow, UI } from './window';

let current: { lines: string[]; t: number; show: number } | null = null;
const SHOW = 150;
const LINE_H = 20;

/** frames: 出しておく フレーム数（ふつうは 2.5 秒） */
export function showToast(text: string, frames = SHOW): void {
  current = { lines: text.split('\n'), t: 0, show: frames };
}

/** いま 出ている お知らせを けす */
export function hideToast(): void {
  current = null;
}

export function drawToast(ctx: CanvasRenderingContext2D, font: BitmapFont, _frame: number): void {
  if (!current) return;
  const c = current;
  c.t++;
  if (c.t > c.show) { current = null; return; }
  const h = 34 + (c.lines.length - 1) * LINE_H;
  const out = Math.ceil((h + 6) / 10);  // 10 フレームで 画面の 外まで（1 行なら 4）
  const slide = c.t < 10 ? (10 - c.t) * out : c.t > c.show - 10 ? (c.t - (c.show - 10)) * out : 0;
  const w = Math.max(...c.lines.map((l) => font.measure(l))) + 36;
  const x = Math.round((W - w) / 2);
  drawWindow(ctx, x, 4 - slide, w, h);
  c.lines.forEach((l, i) => font.draw(ctx, l, x + 18, 12 - slide + i * LINE_H, UI.text, UI.shadow));
}
