/**
 * タイトル画面。最初のタップで音声を有効にし（iPad の Safari の制約）、メニューを出す。
 *  つづきから … レポートの つづきから（レポートが あるときだけ）
 *  はじめから … あたらしく はじめる（レポートが あれば けしてよいか たずねる。せっていは のこす）
 *  せってい   … 音の大きさ・文字の速さなど
 * はじめの会話（名前を決める）は マップのイベントが受け持つ。
 */
import { loadImage } from '../engine/assets';
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { hasItem, playTime } from '../game/state';
import { FieldScene } from '../overworld/field';
import { loadFieldArt } from '../overworld/art';
import { newSave, writeSave } from '../save/save';
import { ChoiceScene } from '../ui/choice';
import { SettingsScene } from '../ui/startMenu';
import { drawCursor, drawWindow, MENU_ROW, selectOrConfirm, UI } from '../ui/window';

type Item = 'continue' | 'new' | 'settings';
const LABEL: Record<Item, string> = { continue: 'つづきから', new: 'はじめから', settings: 'せってい' };

/** メニューの まど（行は y + 8 から MENU_ROW ごと。タップで えらび もう一度で けってい） */
const MENU = { x: W / 2 - 84, y: 112, w: 168 };
/** つづきからの ときに出す レポートの なかみ */
const INFO = { x: 20, y: 112, w: 196 };

export class TitleScene extends Scene {
  private imgs: (HTMLImageElement | undefined)[] = [];
  private phase: 'tap' | 'menu' | 'leaving' = 'tap';
  private cursor = 0;
  private fade = 0;
  private items: Item[];
  private canContinue: boolean;

  constructor(game: Game, hasSave: boolean) {
    super(game);
    const s = game.save;
    // started を まだ持っていない セーブでも、すすめた あとが あれば つづきから を出す
    this.canContinue = hasSave && (s.started || s.party.length > 0 || Object.keys(s.flags).length > 0);
    this.items = this.canContinue ? ['continue', 'new', 'settings'] : ['new', 'settings'];
  }

  enter(): void {
    // 下の丘に 御三家、空に アマカケル
    ['ponha', 'hokuchi', 'pachahashi', 'amakakeru'].forEach((id, k) => {
      loadImage(`sprites/monsters/${id}_front.png`).then((img) => { this.imgs[k] = img; }, () => {});
    });
    // フィールドの絵は先に読み込んでおく（タイトルを見ているあいだに終わる）
    void loadFieldArt();
    // 音声が まだ使えないときは、さいしょの タップで 鳴りはじめる
    void this.game.audio.playBgm('title', { fadeIn: 1 });
  }

  /** i 行目の 文字の y */
  private rowY(i: number): number {
    return MENU.y + 14 + i * MENU_ROW;
  }

  private rowRect(i: number): { x: number; y: number; w: number; h: number } {
    return { x: MENU.x + 6, y: MENU.y + 8 + i * MENU_ROW, w: MENU.w - 12, h: MENU_ROW };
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
    const n = this.items.length;
    const prev = this.cursor;
    if (inp.repeat('down')) this.cursor = (this.cursor + 1) % n;
    if (inp.repeat('up')) this.cursor = (this.cursor + n - 1) % n;
    if (prev !== this.cursor) g.audio.sfx('cursor');
    let chosen = inp.pressed('a') || inp.pressed('start') ? this.cursor : -1;
    this.items.forEach((_, i) => {
      g.hits.add(`title:${i}`, this.rowRect(i), {
        tap: () => selectOrConfirm(g, i, this.cursor, (k) => { this.cursor = k; }, (k) => { chosen = k; }),
      });
    });
    g.hits.dispatch(inp);
    if (chosen < 0) return;
    this.cursor = chosen;
    g.audio.sfx('confirm');
    const item = this.items[chosen];
    if (item === 'settings') {
      g.scenes.push(new SettingsScene(g, null));
    } else if (item === 'continue') {
      this.start(false);
    } else if (this.canContinue) {
      g.scenes.push(new ChoiceScene(g, 'いままでの レポートは きえてしまいます。\nよろしいですか？', ['はい', 'いいえ'], (i) => {
        if (i === 0) this.start(true);
      }));
    } else {
      this.start(true);
    }
  }

  /** フェードして フィールドへ。fresh なら あたらしい データで（せっていだけ のこす） */
  private start(fresh: boolean): void {
    const g = this.game;
    if (fresh) {
      // main.ts は はじめの save を にぎっているので、入れ物は そのままに 中身を入れかえる
      const settings = g.save.settings;
      Object.assign(g.save, newSave(), { settings, started: true });
      if (this.canContinue) void writeSave(g.save);
    } else {
      g.save.started = true;
    }
    g.audio.stopBgm(0.8);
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
    const pos = [[176, 352], [320, 358], [464, 352], [112, 236]];
    this.imgs.forEach((img, i) => {
      if (!img) return;
      const [cx, by] = pos[i];
      const bob = Math.round(Math.sin(t / (i === 3 ? 40 : 25) + i) * (i === 3 ? 5 : 2));
      ctx.drawImage(img, Math.round(cx - img.width / 2), by - img.height + bob);
    });
    const f = this.game.font;
    const title = 'ソラツギ モンスターズ';
    f.drawScaled(ctx, title, Math.round(W / 2 - f.measure(title)), 22, 2, '#fff8e8', '#283060');
    const sub = '〜 さとやまと そらの しま 〜';
    f.drawOutlined(ctx, sub, Math.round(W / 2 - f.measure(sub) / 2), 70, '#f8e8a0', '#283060');
    if (this.phase === 'tap') {
      if (Math.floor(t / 30) % 2 === 0) {
        const s = 'タップして スタート';
        drawWindow(ctx, W / 2 - 96, 150, 192, 36);
        f.drawCenter(ctx, s, W / 2, 159, UI.text, UI.shadow);
      }
    } else {
      drawWindow(ctx, MENU.x, MENU.y, MENU.w, this.items.length * MENU_ROW + 16);
      this.items.forEach((it, i) => {
        f.draw(ctx, LABEL[it], MENU.x + 40, this.rowY(i), UI.text, UI.shadow);
        if (i === this.cursor) drawCursor(ctx, MENU.x + 22, this.rowY(i));
      });
      if (this.items[this.cursor] === 'continue') this.drawInfo(ctx);
    }
    const v = 'v0.9';
    f.drawRight(ctx, v, W - 8, 6, '#f0f6ff', '#203040');
    if (this.fade > 0) {
      ctx.fillStyle = `rgba(16,16,24,${this.fade})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  /** レポートの なかみ（なまえ・バッジ・ずかん・プレイじかん） */
  private drawInfo(ctx: CanvasRenderingContext2D): void {
    const s = this.game.save;
    const f = this.game.font;
    const rows: [string, string][] = [['なまえ', s.name], ['バッジ', `${s.badges.length}こ`]];
    if (hasItem(s, 'dex')) rows.push(['ずかん', `${s.caught.length}ひき`]);
    rows.push(['プレイじかん', playTime(s)]);
    drawWindow(ctx, INFO.x, INFO.y, INFO.w, rows.length * 22 + 18);
    rows.forEach(([k, v], i) => {
      const y = INFO.y + 10 + i * 22;
      f.draw(ctx, k, INFO.x + 14, y, UI.text, UI.shadow);
      f.drawRight(ctx, v, INFO.x + INFO.w - 14, y, UI.text, UI.shadow);
    });
  }
}
