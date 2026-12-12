/** ウィンドウ枠やカーソルなど、UI の共通描画 */
import type { BitmapFont } from '../engine/font';
import type { Game } from '../engine/scene';

export const UI = {
  frameOuter: '#283048',
  frameInner: '#6878b8',
  frameLight: '#a8b8f0',
  fill: '#f8f8f0',
  fillShade: '#e4e4dc',
  text: '#303040',
  shadow: '#c8c8d0',
  textLight: '#f8f8f8',
  dim: '#9898a8',
  accent: '#e85848',
};

/** メニューの 1 行の高さ（16 ドットの文字 + すき間） */
export const ROW_H = 24;
/** ウィンドウの枠の太さ（中身はこの内側から） */
export const PAD = 6;

/** 角の丸い二重枠のウィンドウ（外枠・色帯・内枠・地） */
export function drawWindow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = UI.frameOuter;
  ctx.fillRect(x + 2, y, w - 4, h);
  ctx.fillRect(x, y + 2, w, h - 4);
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = UI.frameInner;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = UI.frameLight;
  ctx.fillRect(x + 3, y + 2, w - 6, 1);
  ctx.fillRect(x + 2, y + 3, 1, h - 6);
  ctx.fillStyle = UI.frameOuter;
  ctx.fillRect(x + 5, y + 5, w - 10, h - 10);
  ctx.fillStyle = UI.fill;
  ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
  ctx.fillStyle = UI.fillShade;
  ctx.fillRect(x + 6, y + 6, w - 12, 1);
  ctx.fillRect(x + 6, y + 7, 1, h - 13);
}

/** 右向きの三角カーソル（6×11）。y は文字の行の上端 */
export function drawCursor(ctx: CanvasRenderingContext2D, x: number, y: number, color = UI.text): void {
  ctx.fillStyle = color;
  for (let i = 0; i < 6; i++) ctx.fillRect(x + i, y + 3 + i, 1, 11 - i * 2);
}

/** 下向きの三角（次のページへ） */
export function drawNextArrow(ctx: CanvasRenderingContext2D, x: number, y: number, frame: number): void {
  const dy = Math.floor(frame / 16) % 2;
  ctx.fillStyle = UI.accent;
  for (let i = 0; i < 6; i++) ctx.fillRect(x + i, y + dy + i, 11 - i * 2, 1);
}

/** 縦に並ぶ選択肢リストを描く */
export function drawList(ctx: CanvasRenderingContext2D, font: BitmapFont, items: string[], x: number, y: number,
  cursor: number, lineH = ROW_H): void {
  items.forEach((it, i) => {
    font.draw(ctx, it, x + 14, y + i * lineH, UI.text, UI.shadow);
    if (i === cursor) drawCursor(ctx, x + 2, y + i * lineH);
  });
}

/** ゲーム座標のタップが矩形内か */
export function hit(tap: { x: number; y: number } | null, x: number, y: number, w: number, h: number): boolean {
  return !!tap && tap.x >= x && tap.x < x + w && tap.y >= y && tap.y < y + h;
}

/** タッチで選ぶメニューの 1 行の高さ（iPad で 44pt 以上: 1 ゲームドット = 1.5pt） */
export const MENU_ROW = 30;

/**
 * タップで えらぶ → えらんでいる物を もう一度タップで けってい（キーボードの カーソルと同じ選択を使う）。
 * えらんでいる物を タップしたら confirm、ちがう物なら select して カーソルの音。
 */
export function selectOrConfirm(game: Game, i: number, cur: number, select: (i: number) => void, confirm: (i: number) => void): void {
  if (i === cur) { confirm(i); return; }
  select(i);
  game.audio.sfx('cursor');
}
