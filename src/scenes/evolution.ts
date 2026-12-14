/**
 * 進化の演出。「おや……？」→ 白く光り、進化前と進化後の すがたが だんだん速く入れかわる（約 4 秒）→ 進化。
 * 演出の あいだは B（または「とめる」）で とめられる（進化の石のように とめられない進化もある）。
 * 進化したら図鑑に登録し、その場で覚える技があれば LearnMoveScene を出す。
 */
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { playCry } from '../audio/cry';
import { displayName, evolve, speciesOf, type Monster } from '../game/monster';
import { markCaught } from '../game/state';
import { bumpResearch } from '../game/research';
import { monsterSprite, spriteBounds, type Img } from '../game/sprites';
import { LearnMoveScene } from '../ui/learnMove';
import { MessageBox } from '../ui/message';
import { drawButton, hitRect, type Rect } from '../ui/summary';

/** すがたの中心と、光の粒を出す範囲の大きさ（絵は戦闘と同じ原寸。進化で大きくなるのが見えるように） */
const CX = W / 2;
const CY = 128;
const SIZE = 160;
/** 白く光りはじめるまで・入れかわる時間（フレーム） */
const GLOW = 50;
const SWAP = 240;
const STOP_BTN: Rect = { x: W - 6 - 112, y: 6, w: 112, h: 38 };

type Phase = 'intro' | 'glow' | 'swap' | 'flash' | 'after' | 'stopped';

interface Spark { x: number; y: number; vx: number; vy: number; life: number; max: number }

export class EvolutionScene extends Scene {
  private msg: MessageBox;
  private phase: Phase = 'intro';
  /** いまの段階に入ってからのフレーム */
  private t = 0;
  /** 入れかわりの位相（1 で 1 往復） */
  private ph = 0;
  private fade = 1;
  private fadeTo = 0;
  private flash = 0;
  private whiten = 0;
  private showNew = false;
  private sparks: Spark[] = [];
  private waiters: { until: () => boolean; resolve: () => void }[] = [];
  private silCache = new WeakMap<Img, HTMLCanvasElement>();
  private readonly from: string;
  private readonly shiny: boolean;

  constructor(game: Game, private mon: Monster, private to: string, private onDone: (evolved: boolean) => void, private canCancel = true) {
    super(game);
    this.msg = new MessageBox(game);
    this.from = mon.species;
    this.shiny = mon.shiny;
    // 進化後の絵を先に読み込んでおく
    monsterSprite(to, 'front', mon.shiny);
  }

  enter(): void {
    void this.run().catch((e) => {
      console.error('進化の処理でエラー', e);
      if (this.game.scenes.top === this) this.game.scenes.pop();
      this.onDone(false);
    });
  }

  // ------------------------------------------------------------ 流れ
  private async run(): Promise<void> {
    const g = this.game;
    const name = displayName(this.mon);
    await this.until(() => this.fade <= 0);
    void playCry(g, this.from);
    await this.say(`おや……？ ${name}の ようすが……！`);
    this.setPhase('glow');
    await this.until(() => this.phase === 'flash' || this.phase === 'stopped');
    if (this.phase === 'stopped') {
      void playCry(g, this.from);
      await this.say(`あれ……？ ${name}の へんかが とまった！`);
      await this.end(false);
      return;
    }
    await this.until(() => this.phase === 'after');
    const pending = evolve(this.mon, this.to);
    markCaught(g.save, this.to);
    bumpResearch(g.save, this.to, 'evolved');
    void playCry(g, this.to);
    const jingle = g.audio.jingle('evolve');
    await Promise.all([
      this.say(`おめでとう！ ${name}は ${speciesOf(this.mon).name}に しんかした！`),
      Promise.race([jingle, g.wait(420)]),
    ]);
    for (const mv of pending) {
      await new Promise<boolean>((resolve) => g.scenes.push(new LearnMoveScene(g, this.mon, mv, resolve)));
    }
    await this.end(true);
  }

  private async end(evolved: boolean): Promise<void> {
    this.fadeTo = 1;
    await this.until(() => this.fade >= 1);
    if (this.game.scenes.top === this) this.game.scenes.pop();
    this.onDone(evolved);
  }

  private until(cond: () => boolean): Promise<void> {
    return new Promise((resolve) => this.waiters.push({ until: cond, resolve }));
  }

  private say(text: string): Promise<void> {
    this.msg.show(text);
    return this.until(() => this.msg.done);
  }

  private setPhase(p: Phase): void {
    this.phase = p;
    this.t = 0;
  }

  private get animating(): boolean {
    return this.phase === 'glow' || this.phase === 'swap';
  }

  // ------------------------------------------------------------ 更新
  update(): void {
    const inp = this.game.input;
    if (this.fade < this.fadeTo) this.fade = Math.min(this.fadeTo, this.fade + 1 / 12);
    else if (this.fade > this.fadeTo) this.fade = Math.max(this.fadeTo, this.fade - 1 / 16);
    this.msg.update();
    this.t++;
    if (this.animating && this.canCancel && (inp.pressed('b') || hitRect(inp.tap, STOP_BTN))) {
      this.game.audio.sfx('cancel');
      this.whiten = 0;
      this.showNew = false;
      this.setPhase('stopped');
    }
    switch (this.phase) {
      case 'glow':
        this.whiten = Math.min(1, this.t / (GLOW - 10));
        this.spawn(1);
        if (this.t >= GLOW) { this.setPhase('swap'); this.ph = 0; }
        break;
      case 'swap': {
        const u = Math.min(1, this.t / SWAP);
        // 1 秒あたりの入れかわりが だんだん増える
        this.ph += (0.35 + 5.5 * u * u) / 60;
        this.spawn(1 + Math.floor(u * 3));
        if (this.t >= SWAP) { this.setPhase('flash'); this.game.audio.sfx('shine'); }
        break;
      }
      case 'flash':
        if (this.t < 16) this.flash = this.t / 16;
        else {
          if (!this.showNew) { this.showNew = true; this.whiten = 0; }
          this.flash = Math.max(0, 1 - (this.t - 16) / 40);
          if (this.t >= 56) { this.flash = 0; this.setPhase('after'); }
        }
        break;
      case 'after':
        if (this.t % 20 === 0) this.spawn(2);
        break;
    }
    for (const s of this.sparks) { s.x += s.vx; s.y += s.vy; s.life--; }
    this.sparks = this.sparks.filter((s) => s.life > 0);
    for (const w of [...this.waiters]) {
      if (w.until()) {
        this.waiters.splice(this.waiters.indexOf(w), 1);
        w.resolve();
      }
    }
  }

  /** 光の粒（下からのぼる） */
  private spawn(n: number): void {
    for (let i = 0; i < n; i++) {
      const life = 50 + Math.floor(Math.random() * 50);
      this.sparks.push({
        x: CX + (Math.random() - 0.5) * 240, y: CY + SIZE / 2 + 10 - Math.random() * 30,
        vx: (Math.random() - 0.5) * 0.6, vy: -(0.8 + Math.random() * 1.6), life, max: life,
      });
    }
  }

  // ------------------------------------------------------------ 描画
  /** 白い影絵（絵の形だけ白くぬったもの） */
  private silhouette(img: Img): HTMLCanvasElement {
    let c = this.silCache.get(img);
    if (!c) {
      c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext('2d')!;
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, c.width, c.height);
      this.silCache.set(img, c);
    }
    return c;
  }

  /** 見える部分の中心を (CX, CY) にそろえて、原寸の scale 倍で描く */
  private drawCentered(ctx: CanvasRenderingContext2D, img: Img, scale: number, alpha = 1): void {
    const b = spriteBounds(img);
    const w = Math.max(1, Math.round(b.w * scale));
    const h = Math.max(1, Math.round(b.h * scale));
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, b.x, b.y, b.w, b.h, Math.round(CX - w / 2), Math.round(CY - h / 2), w, h);
    ctx.globalAlpha = 1;
  }

  render(ctx: CanvasRenderingContext2D): void {
    ctx.imageSmoothingEnabled = false;
    // 背景（暗い グラデーション）
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0a0a20');
    bg.addColorStop(0.6, '#20184a');
    bg.addColorStop(1, '#382a60');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    const u = this.phase === 'swap' ? Math.min(1, this.t / SWAP) : 0;
    const power = this.phase === 'glow' ? (this.t / GLOW) * 0.3 : this.phase === 'swap' ? 0.3 + u * 0.5
      : this.phase === 'flash' || this.phase === 'after' ? 0.6 : 0.12;
    // 回る光の すじ
    if (this.animating || this.phase === 'flash') {
      ctx.save();
      ctx.translate(CX, CY);
      ctx.rotate(this.game.frame * 0.012);
      ctx.fillStyle = `rgba(200,210,255,${0.05 + power * 0.12})`;
      for (let i = 0; i < 12; i++) {
        ctx.rotate(Math.PI / 6);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-14, -420);
        ctx.lineTo(14, -420);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    // 後ろの光
    const glow = ctx.createRadialGradient(CX, CY, 8, CX, CY, 170);
    glow.addColorStop(0, `rgba(190,200,255,${power})`);
    glow.addColorStop(1, 'rgba(190,200,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    // すがた
    const oldImg = monsterSprite(this.from, 'front', this.shiny);
    const newImg = monsterSprite(this.to, 'front', this.shiny);
    if (this.phase === 'swap') {
      const c = Math.cos(this.ph * Math.PI * 2);
      const img = c >= 0 ? oldImg : newImg;
      this.drawCentered(ctx, this.silhouette(img), 0.45 + 0.55 * Math.abs(c));
    } else if (this.phase === 'flash' && !this.showNew) {
      this.drawCentered(ctx, this.silhouette(newImg), 1);
    } else {
      const img = this.showNew ? newImg : oldImg;
      this.drawCentered(ctx, img, 1);
      if (this.whiten > 0) this.drawCentered(ctx, this.silhouette(img), 1, this.whiten);
    }
    // 光の粒
    for (const s of this.sparks) {
      const a = Math.min(1, s.life / s.max * 1.5);
      ctx.fillStyle = s.life % 8 < 4 ? `rgba(255,255,255,${a})` : `rgba(255,236,160,${a})`;
      const sz = s.life > s.max / 2 ? 3 : 2;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), sz, sz);
    }
    // 白い フラッシュ
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${this.flash})`;
      ctx.fillRect(0, 0, W, H);
    }
    this.msg.render(ctx);
    if (this.animating && this.canCancel) drawButton(ctx, this.game.font, 'とめる', STOP_BTN);
    if (this.fade > 0) {
      ctx.fillStyle = `rgba(8,8,16,${this.fade})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
}
