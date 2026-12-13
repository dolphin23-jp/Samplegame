/**
 * スタッフロール。夜明けへ ゆっくり うつる空の上を、文字が下から上へ流れる。
 * 横には いっしょに旅をした てもちの モンスター。さいごに「おわり」を出し、A／タップで閉じる。
 * A／B を おしている間は はやく流れる。曲は 'ending'（無ければ audio が近い曲で代わりに鳴らす）。
 */
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { displayName } from '../game/monster';
import { drawSpriteAt, fitScale, monsterSprite, spriteBounds } from '../game/sprites';

type Line = { kind: 'title' | 'head' | 'name'; text: string } | { kind: 'gap'; size: number };

const LINES: Line[] = [
  { kind: 'title', text: 'ソラツギの そらへ' },
  { kind: 'gap', size: 72 },
  { kind: 'head', text: 'ゲームデザイン・プログラム' },
  { kind: 'name', text: 'Claude' },
  { kind: 'gap', size: 56 },
  { kind: 'head', text: 'え' },
  { kind: 'name', text: 'Higgsfield・Gemini による せいせい' },
  { kind: 'gap', size: 56 },
  { kind: 'head', text: 'おんがく' },
  { kind: 'name', text: 'AI せいせい ＋ プログラムの ジングル' },
  { kind: 'gap', size: 56 },
  { kind: 'head', text: 'とくべつ かんしゃ' },
  { kind: 'name', text: 'あそんでくれた あなた' },
];

const SPEED = 0.5;
/** 空の島が のぼってくる 道のり（さいごの この ぶんだけ スクロールする あいだ） */
const ISLAND_RISE = 330;
/** モンスターの絵と名前の たかさ（だいたい） */
const MON_H = 150;

function lineHeight(l: Line): number {
  if (l.kind === 'gap') return l.size;
  return l.kind === 'title' ? 48 : 28;
}

export class CreditsScene extends Scene {
  private scroll = 0;
  private phase: 'roll' | 'end' | 'fade' = 'roll';
  private endT = 0;
  private fade = 0;
  private textH: number;
  private total: number;
  /** てもちの モンスターの たての間かく（文字と いっしょに 流れおわるように） */
  private monGap: number;
  private sky: HTMLCanvasElement | null = null;
  private stars: [number, number, number][] = [];

  constructor(game: Game, private onDone: () => void) {
    super(game);
    this.textH = LINES.reduce((a, l) => a + lineHeight(l), 0);
    const n = game.save.party.length;
    this.monGap = Math.max(90, Math.min(130, Math.floor(this.textH / Math.max(1, n))));
    // 文字も モンスターも 上へ ぬけきったら おわり（そのころ 空の島が 下から のぼりきる）
    const monsEnd = n ? 40 + (n - 1) * this.monGap + MON_H : 0;
    this.total = Math.max(this.textH + 8, monsEnd) + H;
    for (let i = 0; i < 90; i++) this.stars.push([(i * 151) % W, (i * 67) % (H - 60), i % 7]);
  }

  enter(): void {
    void this.game.audio.playBgm('ending', { fadeIn: 1 });
    this.game.audio.setAmbience(null, 1, 2);
  }

  private get progress(): number {
    return Math.min(1, this.scroll / this.total);
  }

  update(): void {
    const g = this.game;
    const inp = g.input;
    if (this.phase === 'roll') {
      const fast = inp.down('a') || inp.down('b');
      this.scroll += SPEED * (fast ? 4 : 1);
      if (this.scroll >= this.total) { this.scroll = this.total; this.phase = 'end'; }
      return;
    }
    if (this.phase === 'end') {
      this.endT++;
      if (this.endT > 60 && (inp.pressed('a') || inp.pressed('start') || inp.tap)) {
        g.audio.sfx('confirm');
        g.audio.stopBgm(1.5);
        this.phase = 'fade';
      }
      return;
    }
    this.fade = Math.min(1, this.fade + 1 / 45);
    if (this.fade >= 1) {
      g.scenes.pop();
      this.onDone();
    }
  }

  /** 夜（上）から朝（下）までの 3 画面ぶんの空。進み具合で見る位置を下へずらす */
  private skyCanvas(): HTMLCanvasElement {
    if (this.sky) return this.sky;
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = H * 3;
    const g = c.getContext('2d')!;
    const grd = g.createLinearGradient(0, 0, 0, H * 3);
    grd.addColorStop(0, '#0a0e2a');
    grd.addColorStop(0.25, '#23306e');
    grd.addColorStop(0.45, '#5c4c9c');
    grd.addColorStop(0.6, '#d07a7a');
    grd.addColorStop(0.72, '#f4b888');
    grd.addColorStop(0.85, '#a8d4f0');
    grd.addColorStop(1, '#78b8ec');
    g.fillStyle = grd;
    g.fillRect(0, 0, 1, H * 3);
    this.sky = c;
    return c;
  }

  render(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const f = g.font;
    const p = this.progress;
    ctx.imageSmoothingEnabled = false;
    // 空（ゆっくり夜明けへ）
    ctx.drawImage(this.skyCanvas(), 0, Math.round(p * H * 2), 1, H, 0, 0, W, H);
    // 星（夜のうちだけ）
    const starA = Math.max(0, 1 - p * 2.2);
    if (starA > 0) {
      for (const [x, y, k] of this.stars) {
        if ((g.frame / 24 + k) % 7 < 1) continue;
        ctx.fillStyle = `rgba(240,244,255,${starA.toFixed(2)})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    this.drawClouds(ctx, p);
    this.drawIsland(ctx);

    // 文字（下から上へ）
    let y = H + 8 - this.scroll;
    for (const l of LINES) {
      const h = lineHeight(l);
      if (l.kind !== 'gap' && y > -40 && y < H + 40) {
        if (l.kind === 'title') {
          f.drawScaled(ctx, l.text, Math.round(W / 2 - f.measure(l.text)), y, 2, '#fff8e8', '#283060');
        } else {
          const color = l.kind === 'head' ? '#f8e8a0' : '#ffffff';
          f.drawOutlined(ctx, l.text, Math.round(W / 2 - f.measure(l.text) / 2), y, color, '#202848');
        }
      }
      y += h;
    }
    // いっしょに旅をした なかま（左右に こうごに）
    g.save.party.forEach((m, i) => {
      if (m.egg) return;
      const my = H + 40 + i * this.monGap - this.scroll;
      if (my < -140 || my > H + 20) return;
      const cx = i % 2 ? W - 92 : 92;
      const img = monsterSprite(m.species, 'front', m.shiny);
      // 原寸（1 ドット = 2px）で、112px の四角に入らない大きい種族だけ縮める
      const s = fitScale(img, 112, 112);
      const dh = Math.round(spriteBounds(img).h * s);
      drawSpriteAt(ctx, img, cx, Math.round(my + dh), s);
      const name = displayName(m);
      f.drawOutlined(ctx, name, Math.round(cx - f.measure(name) / 2), Math.round(my + dh + 2), '#ffffff', '#202848');
    });

    if (this.phase !== 'roll') {
      const a = Math.min(1, this.endT / 60);
      ctx.globalAlpha = a;
      const t = 'おわり';
      f.drawScaled(ctx, t, Math.round(W / 2 - f.measure(t)), 104, 2, '#fff8e8', '#283060');
      ctx.globalAlpha = 1;
    }
    if (this.fade > 0) {
      ctx.fillStyle = `rgba(8,8,16,${this.fade.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  /** ながれる雲（明るさは夜明けに合わせる） */
  private drawClouds(ctx: CanvasRenderingContext2D, p: number): void {
    const t = this.game.frame;
    const light = Math.min(1, p * 1.6);
    const shade = (k: number) => Math.round(70 + (230 - 70) * light * k + 20);
    for (let i = 0; i < 7; i++) {
      const speed = 0.12 + (i % 3) * 0.08;
      const w = 90 + (i * 37) % 80;
      const x = ((i * 173 + t * speed) % (W + w * 2)) - w;
      const y = 40 + ((i * 89) % 220);
      const c = shade(i % 2 ? 0.9 : 1);
      ctx.fillStyle = `rgba(${c},${c},${Math.min(255, c + 24)},0.55)`;
      ctx.fillRect(Math.round(x), y, w, 10);
      ctx.fillRect(Math.round(x + w * 0.15), y - 6, Math.round(w * 0.55), 6);
      ctx.fillRect(Math.round(x + w * 0.4), y - 10, Math.round(w * 0.3), 4);
    }
  }

  /** さいごに下から のぼってくる 空の島（アマツシマ） */
  private drawIsland(ctx: CanvasRenderingContext2D): void {
    const k = Math.min(1, Math.max(0, (this.scroll - (this.total - ISLAND_RISE)) / ISLAND_RISE));
    if (k <= 0) return;
    const t = this.game.frame;
    // ゆっくり止まるように（さいごは 画面の 下の ほうで ふわふわ）
    const e = 1 - (1 - k) * (1 - k);
    const fy = Math.round(H + 70 - e * (H + 70 - 244) + Math.sin(t / 60) * 3);
    ctx.fillStyle = '#3c4c84';
    ctx.beginPath();
    ctx.ellipse(W / 2, fy, 120, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(W / 2 - 92, fy + 6);
    ctx.lineTo(W / 2, fy + 64);
    ctx.lineTo(W / 2 + 92, fy + 6);
    ctx.fill();
    ctx.fillRect(W / 2 - 40, fy - 36, 14, 36);
    ctx.fillRect(W / 2 - 6, fy - 50, 12, 50);
    ctx.fillRect(W / 2 + 24, fy - 26, 16, 26);
    ctx.fillStyle = '#56689e';
    ctx.fillRect(W / 2 - 4, fy - 50, 3, 50);
    ctx.fillRect(W / 2 - 38, fy - 36, 3, 36);
  }
}
