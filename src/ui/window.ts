/** ウィンドウ枠やカーソルなど、UI の共通描画 */
import type { BitmapFont } from '../engine/font';

export const UI = {
  frameOuter: '#283048',
  frameInner: '#6878b8',
  fill: '#f8f8f0',
  text: '#303040',
  shadow: '#c8c8d0',
  textLight: '#f8f8f8',
  accent: '#e85848',
};

/** 角の丸い二重枠のウィンドウ */
export function drawWindow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = UI.frameOuter;
  ctx.fillRect(x + 1, y, w - 2, h);
  ctx.fillRect(x, y + 1, w, h - 2);
  ctx.fillStyle = UI.frameInner;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = UI.fill;
  ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
}

/** 右向きの三角カーソル */
export function drawCursor(ctx: CanvasRenderingContext2D, x: number, y: number, color = UI.text): void {
  ctx.fillStyle = color;
  for (let i = 0; i < 4; i++) ctx.fillRect(x + i, y + i, 1, 7 - i * 2);
}

/** 下向きの三角（次のページへ） */
export function drawNextArrow(ctx: CanvasRenderingContext2D, x: number, y: number, frame: number): void {
  const dy = Math.floor(frame / 16) % 2;
  ctx.fillStyle = UI.accent;
  for (let i = 0; i < 4; i++) ctx.fillRect(x + i, y + dy + i, 7 - i * 2, 1);
}

/** 縦に並ぶ選択肢リストを描き、タップされた項目の番号を返す */
export function drawList(ctx: CanvasRenderingContext2D, font: BitmapFont, items: string[], x: number, y: number,
  cursor: number, lineH = 14): void {
  items.forEach((it, i) => {
    font.draw(ctx, it, x + 10, y + i * lineH, UI.text, UI.shadow);
    if (i === cursor) drawCursor(ctx, x + 1, y + i * lineH + 2);
  });
}

/** ゲーム座標のタップが矩形内か */
export function hit(tap: { x: number; y: number } | null, x: number, y: number, w: number, h: number): boolean {
  return !!tap && tap.x >= x && tap.x < x + w && tap.y >= y && tap.y < y + h;
}
