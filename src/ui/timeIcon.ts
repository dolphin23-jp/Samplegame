/**
 * 時間帯の 小さな 絵（13×13 の ドット絵）と、メニューの 時計の 窓（docs/v2/FEATURES.md §2）。
 * 地名の 表示（overworld/fieldRender.ts）と スタートメニュー（ui/startMenu.ts）で つかう。
 */
import type { Game } from '../engine/scene';
import { currentClock, formatClock, TIME_NAME, timeOfDay, type TimeOfDay } from '../game/clock';
import { drawWindow, UI } from './window';

const ICONS: Record<TimeOfDay, { rows: string[]; colors: Record<string, string> }> = {
  morning: {
    colors: { Y: '#f8c840', O: '#e88838', P: '#f09898', B: '#6890c8' },
    rows: [
      '.............',
      '......P......',
      '..P.......P..',
      '....P...P....',
      '.....OOO.....',
      '...OOYYYOO...',
      '..OYYYYYYYO..',
      '.OYYYYYYYYYO.',
      'BBBBBBBBBBBBB',
      '.............',
      '..BBB.BBBBB..',
      '.............',
      '....BBB.BB...',
    ],
  },
  day: {
    colors: { Y: '#f8d040', O: '#e09028' },
    rows: [
      '......Y......',
      '..Y...Y...Y..',
      '...Y.....Y...',
      '.....OOO.....',
      '....OYYYO....',
      '...OYYYYYO...',
      'YY.OYYYYYO.YY',
      '...OYYYYYO...',
      '....OYYYO....',
      '.....OOO.....',
      '...Y.....Y...',
      '..Y...Y...Y..',
      '......Y......',
    ],
  },
  evening: {
    colors: { Y: '#f8a040', O: '#d85030', B: '#8060a8' },
    rows: [
      '.............',
      '.............',
      '.............',
      '.............',
      '.....OOO.....',
      '...OOYYYOO...',
      '..OYYYYYYYO..',
      '.OYYYYYYYYYO.',
      'BBBBBBBBBBBBB',
      '.............',
      '..BBBB.BBBB..',
      '.............',
      '....BB.BBB...',
    ],
  },
  night: {
    colors: { M: '#f0d870', D: '#c0a040', S: '#f8f0c0' },
    rows: [
      '...DMMM......',
      '..DMMM.......',
      '.DMMM.....S..',
      '.DMM.....SSS.',
      'DMMM......S..',
      'DMMM.........',
      'DMMM.........',
      'DMMMM........',
      '.DMMMM....S..',
      '.DMMMMMM.....',
      '..DDMMMMMMM..',
      '....DDDDD....',
      '.............',
    ],
  },
};

const iconCache = new Map<TimeOfDay, HTMLCanvasElement>();
/** 時間帯の 小さな 絵（13×13）を (x, y) に 描く */
export function drawTimeIcon(ctx: CanvasRenderingContext2D, x: number, y: number, t: TimeOfDay): void {
  let c = iconCache.get(t);
  if (!c) {
    const icon = ICONS[t];
    c = document.createElement('canvas');
    c.width = 13;
    c.height = 13;
    const g = c.getContext('2d')!;
    icon.rows.forEach((row, yy) => {
      [...row].forEach((ch, xx) => {
        const col = icon.colors[ch];
        if (!col) return;
        g.fillStyle = col;
        g.fillRect(xx, yy, 1, 1);
      });
    });
    iconCache.set(t, c);
  }
  ctx.drawImage(c, Math.round(x), Math.round(y));
}

/** メニューの 時計の 窓（右はしを right に そろえる）: 時間帯の 絵と「よる 21:04」 */
export function drawClockBadge(ctx: CanvasRenderingContext2D, game: Game, right: number, top: number): void {
  const c = currentClock(game.save);
  const t = timeOfDay(c.minute);
  const text = `${TIME_NAME[t]} ${formatClock(c.minute)}`;
  const f = game.font;
  const w = f.measure(text) + 50;
  const x = right - w;
  drawWindow(ctx, x, top, w, 36);
  drawTimeIcon(ctx, x + 14, top + 12, t);
  f.draw(ctx, text, x + 33, top + 9, UI.text, UI.shadow);
}
