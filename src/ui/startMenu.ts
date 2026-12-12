/**
 * フィールドで START を押したときのメニュー。パイロットではレポート（セーブ）と設定、セーブの書き出し・読み込み。
 */
import { Scene, type Game } from '../engine/scene';
import { W } from '../engine/screen';
import { MessageScene } from './message';
import { showDialog } from './dom';
import { drawCursor, drawWindow, hit, ROW_H, UI } from './window';
import { exportSave, migrate, writeSave, writeSettings } from '../save/save';
import type { FieldScene } from '../overworld/field';

const ITEMS = ['ずかん', 'なかま', 'バッグ', 'レポート', 'せってい', 'データ', 'とじる'];

export class StartMenu extends Scene {
  private cursor = 0;
  constructor(game: Game, private field: FieldScene) {
    super(game);
    this.overlay = true;
  }

  private box() {
    return { x: W - 168, y: 8, w: 160, h: ROW_H * ITEMS.length + 20 };
  }

  update(): void {
    const g = this.game;
    const inp = g.input;
    const prev = this.cursor;
    if (inp.repeat('down')) this.cursor = (this.cursor + 1) % ITEMS.length;
    if (inp.repeat('up')) this.cursor = (this.cursor + ITEMS.length - 1) % ITEMS.length;
    if (prev !== this.cursor) g.audio.sfx('cursor');
    if (inp.pressed('b') || inp.pressed('start')) { g.audio.sfx('cancel'); g.scenes.pop(); return; }
    const b = this.box();
    let chosen = inp.pressed('a') ? this.cursor : -1;
    ITEMS.forEach((_, i) => { if (hit(inp.tap, b.x, b.y + 8 + i * ROW_H, b.w, ROW_H)) { this.cursor = i; chosen = i; } });
    if (inp.tap && chosen < 0 && !hit(inp.tap, b.x, b.y, b.w, b.h)) { g.audio.sfx('cancel'); g.scenes.pop(); return; }
    if (chosen >= 0) this.choose(ITEMS[chosen]);
  }

  private say(text: string): void {
    this.game.scenes.push(new MessageScene(this.game, text));
  }

  private choose(item: string): void {
    const g = this.game;
    g.audio.sfx('confirm');
    switch (item) {
      case 'ずかん': case 'なかま': case 'バッグ':
        this.say(`${item}は 体験版で つくります。`);
        break;
      case 'レポート':
        void writeSave(g.save).then(() => {
          void g.audio.jingle('save');
          this.say('レポートに しっかり かきのこした！');
        }).catch(() => this.say('レポートを かけませんでした……'));
        break;
      case 'せってい':
        g.scenes.push(new SettingsScene(g, this.field));
        break;
      case 'データ':
        void showDialog('セーブデータ', 'iPad の Safari は、しばらく開かないサイトのデータを消すことがあります。ときどき「書き出す」で「ファイル」アプリに保存しておくと安心です。', [
          { label: '書き出す', primary: true, onClick: () => { exportSave(g.save); void writeSave(g.save); } },
          {
            label: '読み込む', file: (f) => {
              void f.text().then((t) => {
                const data = migrate(JSON.parse(t));
                Object.assign(g.save, data);
                void writeSave(g.save);
                location.reload();
              }).catch((e: Error) => this.say(`読み込めませんでした。\n${e.message}`));
            },
          },
          { label: 'とじる' },
        ]);
        break;
      default:
        g.scenes.pop();
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    const b = this.box();
    drawWindow(ctx, b.x, b.y, b.w, b.h);
    ITEMS.forEach((it, i) => {
      const dim = ['ずかん', 'なかま', 'バッグ'].includes(it);
      this.game.font.draw(ctx, it, b.x + 30, b.y + 11 + i * ROW_H, dim ? UI.dim : UI.text, UI.shadow);
      if (i === this.cursor) drawCursor(ctx, b.x + 14, b.y + 11 + i * ROW_H);
    });
  }
}

type Row = { label: string; value: () => string; change: (d: number) => void };

export class SettingsScene extends Scene {
  private cursor = 0;
  private rows: Row[];

  constructor(game: Game, field: FieldScene | null) {
    super(game);
    this.overlay = true;
    const s = game.save.settings;
    const vol = (v: number) => '■'.repeat(Math.round(v * 10)) + '□'.repeat(10 - Math.round(v * 10));
    const clamp = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 10) / 10;
    this.rows = [
      { label: 'BGM', value: () => vol(s.bgmVolume), change: (d) => { s.bgmVolume = clamp(s.bgmVolume + d * 0.1); } },
      { label: 'こうかおん', value: () => vol(s.sfxVolume), change: (d) => { s.sfxVolume = clamp(s.sfxVolume + d * 0.1); game.audio.sfx('cursor'); } },
      { label: 'もじの はやさ', value: () => ['おそい', 'ふつう', 'はやい'][s.textSpeed], change: (d) => { s.textSpeed = ((s.textSpeed + d + 3) % 3) as 0 | 1 | 2; } },
      { label: 'タッチそうさ', value: () => ({ auto: 'じどう', always: 'いつも', hidden: 'かくす' })[s.touchControls], change: (d) => {
        const o = ['auto', 'always', 'hidden'] as const;
        s.touchControls = o[(o.indexOf(s.touchControls) + d + 3) % 3];
      } },
      { label: 'どうろのBGM', value: () => (s.routeBgm === 'route1' ? 'ElevenLabs' : 'Lyria'), change: () => {
        s.routeBgm = s.routeBgm === 'route1' ? 'route1_lyria' : 'route1';
        field?.playFieldBgm();
      } },
    ];
  }

  update(): void {
    const g = this.game;
    const inp = g.input;
    const prev = this.cursor;
    if (inp.repeat('down')) this.cursor = (this.cursor + 1) % this.rows.length;
    if (inp.repeat('up')) this.cursor = (this.cursor + this.rows.length - 1) % this.rows.length;
    if (prev !== this.cursor) g.audio.sfx('cursor');
    let d = inp.repeat('right') || inp.pressed('a') ? 1 : inp.repeat('left') ? -1 : 0;
    this.rows.forEach((_, i) => {
      if (hit(inp.tap, 8, 44 + i * ROW_H, W - 16, ROW_H)) { this.cursor = i; d = inp.tap!.x > W / 2 ? 1 : -1; }
    });
    if (d) {
      this.rows[this.cursor].change(d);
      g.onSettingsChanged();
    }
    if (inp.pressed('b') || inp.pressed('start')) {
      g.audio.sfx('cancel');
      void writeSettings(g.save.settings);
      g.scenes.pop();
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    drawWindow(ctx, 4, 4, W - 8, 44 + this.rows.length * ROW_H + 16);
    const f = this.game.font;
    f.draw(ctx, 'せってい（左右で かえる・B で もどる）', 20, 16, UI.text, UI.shadow);
    this.rows.forEach((r, i) => {
      const y = 46 + i * ROW_H;
      f.draw(ctx, r.label, 36, y, UI.text, UI.shadow);
      f.draw(ctx, `← ${r.value()} →`, 230, y, UI.text, UI.shadow);
      if (i === this.cursor) drawCursor(ctx, 20, y);
    });
  }
}
