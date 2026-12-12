/**
 * 最初の 1 匹をえらぶ画面。研究所の机の上に 3 匹をならべ、名前とタイプを見せる。
 * えらぶと鳴き声を出して「○○に しますか？」。はい で決定（やめられない）。
 */
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { playCry } from '../audio/cry';
import { SPECIES } from '../data/species';
import { TYPE_NAMES, type TypeId } from '../data/types';
import { monsterSprite } from '../game/sprites';
import { ChoiceScene } from '../ui/choice';
import { drawTypeTag } from '../ui/dex';
import { MessageBox } from '../ui/message';
import { drawWindow, hit, UI } from '../ui/window';

const TABLE_Y = 206;
const SPRITE_BOTTOM = 222;
const PLATE = { y: 232, w: 184, h: 52 };

export class StarterScene extends Scene {
  private cursor = 1;
  private msg: MessageBox;
  private xs: number[];

  constructor(game: Game, private choices: string[], private onPick: (species: string) => void) {
    super(game);
    this.msg = new MessageBox(game);
    this.msg.show('どの モンスターを あいぼうに する？', true);
    const n = Math.max(1, choices.length);
    this.xs = choices.map((_, i) => Math.round((W * (i + 0.5)) / n));
    this.cursor = Math.min(this.cursor, choices.length - 1);
  }

  private nameOf(id: string): string {
    return SPECIES[id]?.name ?? id;
  }

  private ask(): void {
    const g = this.game;
    const id = this.choices[this.cursor];
    if (!id) return;
    g.audio.sfx('confirm');
    void playCry(g, id);
    g.scenes.push(new ChoiceScene(g, `${this.nameOf(id)}に しますか？`, ['はい', 'いいえ'], (i) => {
      if (i !== 0) return;
      g.scenes.pop();
      this.onPick(id);
    }));
  }

  update(): void {
    const g = this.game;
    const inp = g.input;
    const n = this.choices.length;
    this.msg.update();
    if (!n) return;
    const prev = this.cursor;
    if (inp.repeat('right')) this.cursor = (this.cursor + 1) % n;
    if (inp.repeat('left')) this.cursor = (this.cursor + n - 1) % n;
    if (prev !== this.cursor) g.audio.sfx('cursor');
    if (inp.pressed('a')) { this.ask(); return; }
    const tap = inp.tap;
    if (!tap) return;
    const half = Math.round(W / n / 2);
    this.xs.forEach((cx, i) => {
      if (!hit(tap, cx - half, 32, half * 2, PLATE.y + PLATE.h - 32)) return;
      this.cursor = i;
      this.ask();
    });
  }

  render(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const f = g.font;
    this.drawRoom(ctx);
    // 3 匹（えらんでいる 1 匹は はねる）
    this.choices.forEach((id, i) => {
      const cx = this.xs[i];
      const sel = i === this.cursor;
      // 台座
      ctx.fillStyle = sel ? '#fff4c0' : '#d8dce8';
      ctx.beginPath();
      ctx.ellipse(cx, SPRITE_BOTTOM - 4, 46, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = sel ? '#e8c860' : '#a8b0c4';
      ctx.fillRect(cx - 46, SPRITE_BOTTOM - 4, 92, 3);
      const img = monsterSprite(id, 'front');
      const bob = sel ? Math.round(Math.abs(Math.sin(g.frame / 10)) * -5) : 0;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, Math.round(cx - img.width / 2), SPRITE_BOTTOM - img.height + bob);
      if (sel) {
        // 上の矢印
        const ay = 34 + (Math.floor(g.frame / 15) % 2) * 3;
        ctx.fillStyle = UI.accent;
        for (let k = 0; k < 8; k++) ctx.fillRect(cx - 7 + k, ay + k, 15 - k * 2, 1);
      }
      // 名前とタイプの札
      const px = cx - PLATE.w / 2;
      drawWindow(ctx, px, PLATE.y, PLATE.w, PLATE.h);
      f.drawCenter(ctx, this.nameOf(id), cx, PLATE.y + 8, sel ? UI.accent : UI.text, UI.shadow);
      const types: TypeId[] = SPECIES[id]?.types ?? [];
      const widths = types.map((t) => Math.max(64, f.measure(TYPE_NAMES[t]) + 16));
      let tx = Math.round(cx - (widths.reduce((a, b) => a + b, 0) + (types.length - 1) * 4) / 2);
      types.forEach((t, k) => { drawTypeTag(ctx, g, t, tx, PLATE.y + 26); tx += widths[k] + 4; });
    });
    this.msg.render(ctx);
  }

  /** 研究所の部屋（かべ・まど・ゆか・つくえ） */
  private drawRoom(ctx: CanvasRenderingContext2D): void {
    const wall = ctx.createLinearGradient(0, 0, 0, TABLE_Y);
    wall.addColorStop(0, '#f6efdc');
    wall.addColorStop(1, '#e6d8b8');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, W, TABLE_Y);
    // まど
    for (const wx of [56, 488]) {
      ctx.fillStyle = '#8a6a48';
      ctx.fillRect(wx, 24, 96, 72);
      const sky = ctx.createLinearGradient(0, 28, 0, 92);
      sky.addColorStop(0, '#78b8f0');
      sky.addColorStop(1, '#c8e8ff');
      ctx.fillStyle = sky;
      ctx.fillRect(wx + 4, 28, 88, 64);
      ctx.fillStyle = '#8a6a48';
      ctx.fillRect(wx + 46, 28, 4, 64);
      ctx.fillRect(wx + 4, 58, 88, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(wx + 10, 34, 12, 2);
    }
    // こしいた
    ctx.fillStyle = '#c8a878';
    ctx.fillRect(0, 150, W, TABLE_Y - 150);
    ctx.fillStyle = '#b09060';
    ctx.fillRect(0, 150, W, 3);
    for (let x = 0; x < W; x += 40) ctx.fillRect(x, 153, 2, TABLE_Y - 153);
    // ゆか
    for (let y = TABLE_Y; y < H; y += 16) {
      for (let x = 0; x < W; x += 16) {
        ctx.fillStyle = ((x + y) / 16) % 2 ? '#d8c8a4' : '#e2d4b2';
        ctx.fillRect(x, y, 16, 16);
      }
    }
    // つくえ
    ctx.fillStyle = '#6a4428';
    ctx.fillRect(12, TABLE_Y - 2, W - 24, 32);
    ctx.fillStyle = '#b07848';
    ctx.fillRect(14, TABLE_Y, W - 28, 16);
    ctx.fillStyle = '#c89060';
    ctx.fillRect(14, TABLE_Y, W - 28, 3);
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(14, TABLE_Y + 16, W - 28, 12);
  }
}
