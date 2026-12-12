/** タイトル画面。最初のタップで音声を有効にし（iPad の Safari の制約）、ゲームを始める。 */
import { loadImage } from '../engine/assets';
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { FieldScene } from '../overworld/field';
import { drawCursor, drawWindow, hit, UI } from '../ui/window';
import { newSave, writeSave } from '../save/save';

export class TitleScene extends Scene {
  private imgs: HTMLImageElement[] = [];
  private phase: 'tap' | 'menu' | 'leaving' = 'tap';
  private cursor = 0;
  private fade = 0;
  private items: string[];

  constructor(game: Game, private hasSave: boolean) {
    super(game);
    this.items = hasSave ? ['つづきから', 'はじめから'] : ['はじめから'];
  }

  enter(): void {
    for (const id of ['shiokaze', 'watabo', 'runemask']) void loadImage(`sprites/monsters/${id}_front.png`).then((i) => this.imgs.push(i));
  }

  update(): void {
    const g = this.game;
    const inp = g.input;
    if (this.phase === 'leaving') {
      this.fade = Math.min(1, this.fade + 0.05);
      if (this.fade >= 1) g.scenes.reset(new FieldScene(g));
      return;
    }
    if (this.phase === 'tap') {
      if (inp.pressed('a') || inp.pressed('start') || inp.tap) {
        g.audio.sfx('confirm');
        this.phase = 'menu';
      }
      return;
    }
    const prev = this.cursor;
    if (inp.repeat('down')) this.cursor = (this.cursor + 1) % this.items.length;
    if (inp.repeat('up')) this.cursor = (this.cursor + this.items.length - 1) % this.items.length;
    if (prev !== this.cursor) g.audio.sfx('cursor');
    let chosen = inp.pressed('a') ? this.cursor : -1;
    this.items.forEach((_, i) => { if (hit(inp.tap, W / 2 - 56, 109 + i * 18, 112, 18)) chosen = i; });
    if (chosen < 0) return;
    g.audio.sfx('confirm');
    if (this.items[chosen] === 'はじめから') {
      const settings = g.save.settings;
      Object.assign(g.save, newSave(), { settings });
      if (this.hasSave) void writeSave(g.save);
    }
    this.phase = 'leaving';
  }

  render(ctx: CanvasRenderingContext2D): void {
    const t = this.game.frame;
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#2a3a78');
    sky.addColorStop(0.6, '#5a8ad8');
    sky.addColorStop(1, '#a8d8f0');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    // 星
    for (let i = 0; i < 70; i++) {
      const x = (i * 73) % W;
      const y = (i * 37) % 130;
      if ((t / 20 + i) % 7 > 1) { ctx.fillStyle = '#e8f0ff'; ctx.fillRect(x, y, 1, 1); }
    }
    // 浮遊大陸のシルエット
    ctx.fillStyle = '#3a4a88';
    ctx.beginPath();
    const fy = 92 + Math.sin(t / 60) * 3;
    ctx.ellipse(372, fy, 72, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath(); ctx.moveTo(318, fy + 4); ctx.lineTo(372, fy + 40); ctx.lineTo(426, fy + 4); ctx.fill();
    ctx.fillRect(348, fy - 24, 10, 24);
    ctx.fillRect(372, fy - 32, 7, 32);
    ctx.fillRect(390, fy - 18, 12, 18);
    // 丘
    ctx.fillStyle = '#4a8a58';
    for (let x = 0; x < W; x += 2) {
      const h = 64 + Math.sin(x / 60) * 12 + Math.sin(x / 17) * 3;
      ctx.fillRect(x, H - h, 2, h);
    }
    // モンスター
    const pos = [[100, 262], [240, 268], [380, 262]];
    this.imgs.forEach((img, i) => {
      const [cx, by] = pos[i];
      const bob = Math.round(Math.sin(t / 25 + i) * 2);
      ctx.drawImage(img, cx - img.width / 2, by - img.height + bob);
    });
    const f = this.game.font;
    const title = 'PROJECT SAMPLEGAME';
    f.draw(ctx, title, W / 2 - f.measure(title) / 2, 26, '#f8f8f8', '#283060');
    const sub = '〜 さとやまと そらの しま 〜（仮）';
    f.draw(ctx, sub, W / 2 - f.measure(sub) / 2, 46, '#f8e8a0', '#283060');
    if (this.phase === 'tap') {
      if (Math.floor(t / 30) % 2 === 0) {
        const s = 'タップして スタート';
        drawWindow(ctx, W / 2 - 64, 112, 128, 26);
        f.draw(ctx, s, W / 2 - f.measure(s) / 2, 119, UI.text, UI.shadow);
      }
    } else {
      drawWindow(ctx, W / 2 - 62, 104, 124, this.items.length * 18 + 14);
      this.items.forEach((it, i) => {
        f.draw(ctx, it, W / 2 - 38, 111 + i * 18, UI.text, UI.shadow);
        if (i === this.cursor) drawCursor(ctx, W / 2 - 50, 113 + i * 18);
      });
    }
    const v = 'パイロット版 v0.0.2';
    f.draw(ctx, v, W - f.measure(v) - 4, H - 14, '#e8f0ff', '#203040');
    if (this.fade > 0) {
      ctx.fillStyle = `rgba(16,16,24,${this.fade})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
}
