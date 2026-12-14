/**
 * タマゴが かえる 演出（docs/v2/FEATURES.md §7）。「おや……？」→ タマゴが だんだん 大きく ゆれて ひびが ふえる → 白く 光る →
 * うまれた モンスター。かえす 処理（図鑑・調査）は game/daycare.ts の hatchEgg。ニックネームは hatchFlow が きく。
 */
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { playCry } from '../audio/cry';
import { hatchEgg } from '../game/daycare';
import { speciesOf, type Monster } from '../game/monster';
import { eggSprite, monsterSprite, spriteBounds, type Img } from '../game/sprites';
import { ChoiceScene } from '../ui/choice';
import { MessageBox } from '../ui/message';
import { NameInputScene } from '../ui/nameInput';

const CX = W / 2;
const CY = 140;
/** ゆれる 時間（フレーム）と ひびが はいる ところ */
const SHAKE = 200;
const CRACKS = [60, 120, 170];

type Phase = 'intro' | 'shake' | 'flash' | 'after';

export class HatchScene extends Scene {
  private msg: MessageBox;
  private phase: Phase = 'intro';
  private t = 0;
  private fade = 1;
  private fadeTo = 0;
  private flash = 0;
  private crack = 0;
  private born = false;
  private waiters: { until: () => boolean; resolve: () => void }[] = [];

  constructor(game: Game, private mon: Monster, private mapId: string | undefined, private onDone: () => void) {
    super(game);
    this.msg = new MessageBox(game);
    monsterSprite(mon.species, 'front', mon.shiny);
  }

  enter(): void {
    void this.run().catch((e) => {
      console.error('タマゴの 演出で エラー', e);
      if (this.mon.egg) hatchEgg(this.game.save, this.mon, this.mapId);
      if (this.game.scenes.top === this) this.game.scenes.pop();
      this.onDone();
    });
  }

  private async run(): Promise<void> {
    const g = this.game;
    await this.until(() => this.fade <= 0);
    await this.say('おや……？\nタマゴの ようすが……！');
    this.setPhase('shake');
    await this.until(() => this.phase === 'after');
    hatchEgg(g.save, this.mon, this.mapId);
    void playCry(g, this.mon.species);
    const jingle = g.audio.jingle('evolve');
    await Promise.all([
      this.say(`タマゴから ${speciesOf(this.mon).name}が うまれた！`),
      Promise.race([jingle, g.wait(360)]),
    ]);
    this.fadeTo = 1;
    await this.until(() => this.fade >= 1);
    if (g.scenes.top === this) g.scenes.pop();
    this.onDone();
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

  update(): void {
    if (this.fade < this.fadeTo) this.fade = Math.min(this.fadeTo, this.fade + 1 / 12);
    else if (this.fade > this.fadeTo) this.fade = Math.max(this.fadeTo, this.fade - 1 / 16);
    this.msg.update();
    this.t++;
    if (this.phase === 'shake') {
      const k = CRACKS.indexOf(this.t);
      if (k >= 0) { this.crack = k + 1; this.game.audio.sfx('bump'); }
      if (this.t >= SHAKE) { this.setPhase('flash'); this.game.audio.sfx('shine'); }
    } else if (this.phase === 'flash') {
      if (this.t < 16) this.flash = this.t / 16;
      else {
        this.born = true;
        this.flash = Math.max(0, 1 - (this.t - 16) / 40);
        if (this.t >= 56) { this.flash = 0; this.setPhase('after'); }
      }
    }
    for (const w of [...this.waiters]) {
      if (w.until()) {
        this.waiters.splice(this.waiters.indexOf(w), 1);
        w.resolve();
      }
    }
  }

  private drawCentered(ctx: CanvasRenderingContext2D, img: Img, scale: number, dx = 0, angle = 0): void {
    const b = spriteBounds(img);
    const w = Math.max(1, Math.round(b.w * scale));
    const h = Math.max(1, Math.round(b.h * scale));
    ctx.save();
    // 足もと（下の まんなか）を 軸に ゆらす
    ctx.translate(Math.round(CX + dx), Math.round(CY + h / 2));
    ctx.rotate(angle);
    ctx.drawImage(img, b.x, b.y, b.w, b.h, Math.round(-w / 2), -h, w, h);
    ctx.restore();
  }

  render(ctx: CanvasRenderingContext2D): void {
    ctx.imageSmoothingEnabled = false;
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#f4e8c8');
    bg.addColorStop(0.65, '#e8d0a0');
    bg.addColorStop(1, '#c8a878');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    // わらの しきもの
    ctx.fillStyle = 'rgba(120,88,40,0.25)';
    ctx.beginPath();
    ctx.ellipse(CX, CY + 52, 110, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    if (this.born) {
      this.drawCentered(ctx, monsterSprite(this.mon.species, 'front', this.mon.shiny), 1);
    } else {
      let angle = 0;
      if (this.phase === 'shake') {
        // ときどき ゆれる（だんだん つよく、はやく）
        const u = this.t / SHAKE;
        const beat = Math.floor(this.t / Math.max(8, 40 - u * 30)) % 2 === 0;
        angle = beat ? Math.sin(this.t * (0.5 + u)) * (0.08 + u * 0.22) : 0;
      }
      this.drawCentered(ctx, eggSprite(this.crack), 2, 0, angle);
    }
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${this.flash})`;
      ctx.fillRect(0, 0, W, H);
    }
    this.msg.render(ctx);
    if (this.fade > 0) {
      ctx.fillStyle = `rgba(8,8,16,${this.fade})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
}

/** タマゴが かえる（演出 → ニックネーム）。フィールドの 1 歩から よぶ */
export async function hatchFlow(game: Game, m: Monster, mapId?: string): Promise<void> {
  await new Promise<void>((done) => game.scenes.push(new HatchScene(game, m, mapId, done)));
  const name = speciesOf(m).name;
  const yes = await new Promise<boolean>((done) => game.scenes.push(new ChoiceScene(game,
    `うまれた ${name}に\nニックネームを つけますか？`, ['はい', 'いいえ'], (c) => done(c === 0), false)));
  if (!yes) return;
  await new Promise<void>((done) => game.scenes.push(new NameInputScene(game, `${name}の ニックネームは？`, name, 6, (n) => {
    if (n && n !== name) m.nickname = n;
    done();
  })));
}
