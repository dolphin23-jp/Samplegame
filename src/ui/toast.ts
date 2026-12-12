/**
 * 画面の上の みじかい お知らせ（オートセーブしたときなど）。どの画面の上にも出て、すこしたつと消える。
 * main のループが毎フレーム drawToast を呼ぶ。
 */
import type { BitmapFont } from '../engine/font';
import { W } from '../engine/screen';
import { drawWindow, UI } from './window';

let current: { text: string; t: number } | null = null;
const SHOW = 150;

export function showToast(text: string): void {
  current = { text, t: 0 };
}

export function drawToast(ctx: CanvasRenderingContext2D, font: BitmapFont, _frame: number): void {
  if (!current) return;
  const c = current;
  c.t++;
  if (c.t > SHOW) { current = null; return; }
  const slide = c.t < 10 ? (10 - c.t) * 4 : c.t > SHOW - 10 ? (c.t - (SHOW - 10)) * 4 : 0;
  const w = font.measure(c.text) + 36;
  const x = Math.round((W - w) / 2);
  drawWindow(ctx, x, 4 - slide, w, 34);
  font.draw(ctx, c.text, x + 18, 12 - slide, UI.text, UI.shadow);
}
