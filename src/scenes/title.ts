/** タイトル画面。最初のタップで音声を有効にし（iPad の Safari の制約）、ゲームを始める。 */
import { loadImage } from '../engine/assets';
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { FieldScene } from '../overworld/field';
import { loadFieldArt } from '../overworld/art';
import { drawCursor, drawWindow, hit, ROW_H, UI } from '../ui/window';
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
    // フィールドの絵は先に読み込んでおく（タイトルを見ているあいだに終わる）
    void loadFieldArt();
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
    this.items.forEach((_, i) => { if (hit(inp.tap, W / 2 - 80, 150 + i * ROW_H, 160, ROW_H)) chosen = i; });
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
    sky.addColorStop(0, '#22306a');
    sky.addColorStop(0.55, '#5a8ad8');
    sky.addColorStop(1, '#b0e0f4');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    // 星
    for (let i = 0; i < 110; i++) {
      const x = (i * 97) % W;
      const y = (i * 41) % 170;
      if ((t / 20 + i) % 7 > 1) { ctx.fillStyle = i % 9 ? '#e8f0ff' : '#fff6c0'; ctx.fillRect(x, y, 1, 1); }
    }
    // 浮遊大陸のシルエット（島・塔・下に垂れる岩）
    const fy = Math.round(122 + Math.sin(t / 60) * 4);
    ctx.fillStyle = '#34447e';
    ctx.beginPath();
    ctx.ellipse(500, fy, 98, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath(); ctx.moveTo(426, fy + 5); ctx.lineTo(500, fy + 58); ctx.lineTo(574, fy + 5); ctx.fill();
    ctx.fillRect(462, fy - 34, 14, 34);
    ctx.fillRect(496, fy - 46, 10, 46);
    ctx.fillRect(520, fy - 25, 16, 25);
    ctx.fillStyle = '#4a5c98';
    ctx.fillRect(498, fy - 46, 3, 46);
    ctx.fillRect(464, fy - 34, 3, 34);
    // 遠くの山と手前の丘
    ctx.fillStyle = '#5a78b8';
    for (let x = 0; x < W; x += 2) {
      const h = 120 + Math.sin(x / 90 + 1) * 22 + Math.sin(x / 31) * 6;
      ctx.fillRect(x, H - h, 2, h);
    }
    ctx.fillStyle = '#4a8a58';
    for (let x = 0; x < W; x += 2) {
      const h = 86 + Math.sin(x / 80) * 16 + Math.sin(x / 23) * 4;
      ctx.fillRect(x, H - h, 2, h);
    }
    ctx.fillStyle = '#5a9a62';
    for (let x = 0; x < W; x += 2) {
      const h = 86 + Math.sin(x / 80) * 16 + Math.sin(x / 23) * 4;
      ctx.fillRect(x, H - h, 2, 2);
    }
    // モンスター
    const pos = [[128, 356], [320, 362], [512, 356]];
    this.imgs.forEach((img, i) => {
      const [cx, by] = pos[i];
      const bob = Math.round(Math.sin(t / 25 + i) * 2);
      ctx.drawImage(img, Math.round(cx - img.width / 2), by - img.height + bob);
    });
    const f = this.game.font;
    const title = 'PROJECT SAMPLEGAME';
    f.drawScaled(ctx, title, Math.round(W / 2 - f.measure(title)), 22, 2, '#fff8e8', '#283060');
    const sub = '〜 さとやまと そらの しま 〜（仮）';
    f.drawOutlined(ctx, sub, Math.round(W / 2 - f.measure(sub) / 2), 70, '#f8e8a0', '#283060');
    if (this.phase === 'tap') {
      if (Math.floor(t / 30) % 2 === 0) {
        const s = 'タップして スタート';
        drawWindow(ctx, W / 2 - 96, 150, 192, 36);
        f.drawCenter(ctx, s, W / 2, 159, UI.text, UI.shadow);
      }
    } else {
      drawWindow(ctx, W / 2 - 84, 142, 168, this.items.length * ROW_H + 20);
      this.items.forEach((it, i) => {
        f.draw(ctx, it, W / 2 - 44, 152 + i * ROW_H, UI.text, UI.shadow);
        if (i === this.cursor) drawCursor(ctx, W / 2 - 62, 152 + i * ROW_H);
      });
    }
    const v = 'パイロット版 v0.0.3';
    f.drawRight(ctx, v, W - 8, 6, '#f0f6ff', '#203040');
    if (this.fade > 0) {
      ctx.fillStyle = `rgba(16,16,24,${this.fade})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
}
