/**
 * フィールドで START を押したときのメニュー（右上）と、せってい画面。
 * どの項目もタップで選べる。メニューの外をタップするか B／START で閉じる。
 */
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { MessageBox, MessageScene } from './message';
import { ChoiceScene } from './choice';
import { showDialog } from './dom';
import { drawCursor, drawWindow, hit, ROW_H, UI } from './window';
import { exportSave, migrate, writeSave, writeSettings } from '../save/save';
import { hasItem, playTime } from '../game/state';
import { battleStyleFree, DIFFICULTIES, DIFFICULTY_NAME, difficultyOf } from '../game/difficulty';
import type { FieldScene } from '../overworld/field';
import { PartyScene } from './party';
import { BagScene } from './bag';
import { DexScene } from './dex';
import { TrainerCardScene } from './trainerCard';

type EntryId = 'dex' | 'party' | 'bag' | 'card' | 'report' | 'settings' | 'data' | 'close';
interface Entry { id: EntryId; label: string }

/** 前に選んだ項目（次に開いたとき、そこにカーソルを置く） */
let lastEntry: EntryId = 'party';

export class StartMenu extends Scene {
  private cursor = 0;
  private entries: Entry[] = [];
  /** レポートを書くかたずねている間は、左上に記録の内容を出す */
  private reportInfo = false;

  constructor(game: Game, private field: FieldScene) {
    super(game);
    this.overlay = true;
    this.refresh(lastEntry);
  }

  /** 手持ちやずかんの有無で項目が変わるので、開くたび・戻るたびに作り直す */
  private refresh(keep?: EntryId): void {
    const s = this.game.save;
    const list: Entry[] = [];
    if (hasItem(s, 'dex')) list.push({ id: 'dex', label: 'ずかん' });
    if (s.party.length) list.push({ id: 'party', label: 'モンスター' });
    list.push(
      { id: 'bag', label: 'バッグ' },
      { id: 'card', label: s.name },
      { id: 'report', label: 'レポート' },
      { id: 'settings', label: 'せってい' },
      { id: 'data', label: 'データ' },
      { id: 'close', label: 'とじる' },
    );
    const want = keep ?? this.entries[this.cursor]?.id;
    this.entries = list;
    this.cursor = Math.max(0, list.findIndex((e) => e.id === want));
  }

  resume(): void {
    this.refresh();
  }

  private box() {
    const w = Math.max(160, ...this.entries.map((e) => this.game.font.measure(e.label) + 48));
    return { x: W - w - 8, y: 8, w, h: ROW_H * this.entries.length + 20 };
  }

  private close(): void {
    this.game.audio.sfx('cancel');
    this.game.scenes.pop();
  }

  update(): void {
    const g = this.game;
    const inp = g.input;
    // 道具などでイベントやマップ移動が始まったら、メニューは自分で閉じる
    if (this.field.busy || this.field.runner.running) { g.scenes.pop(); return; }
    const n = this.entries.length;
    const prev = this.cursor;
    if (inp.repeat('down')) this.cursor = (this.cursor + 1) % n;
    if (inp.repeat('up')) this.cursor = (this.cursor + n - 1) % n;
    if (prev !== this.cursor) g.audio.sfx('cursor');
    if (inp.pressed('b') || inp.pressed('start')) { this.close(); return; }
    const b = this.box();
    let chosen = inp.pressed('a') ? this.cursor : -1;
    for (let i = 0; i < n; i++) {
      if (hit(inp.tap, b.x, b.y + 8 + i * ROW_H, b.w, ROW_H)) { this.cursor = i; chosen = i; }
    }
    if (inp.tap && chosen < 0 && !hit(inp.tap, b.x, b.y, b.w, b.h)) { this.close(); return; }
    if (chosen >= 0) this.choose(this.entries[chosen].id);
  }

  private say(text: string, onDone?: () => void): void {
    this.game.scenes.push(new MessageScene(this.game, text, onDone));
  }

  private choose(id: EntryId): void {
    const g = this.game;
    lastEntry = id;
    g.audio.sfx('confirm');
    switch (id) {
      case 'dex': g.scenes.push(new DexScene(g)); break;
      case 'party': g.scenes.push(new PartyScene(g, { mode: 'menu', field: this.field })); break;
      case 'bag': g.scenes.push(new BagScene(g, { mode: 'field', field: this.field })); break;
      case 'card': g.scenes.push(new TrainerCardScene(g)); break;
      case 'report': this.report(); break;
      case 'settings': g.scenes.push(new SettingsScene(g, this.field)); break;
      case 'data': this.dataDialog(); break;
      case 'close': g.scenes.pop(); break;
    }
  }

  /** レポート（セーブ）。たずねてから書き、書けたらメニューを閉じる */
  private report(): void {
    const g = this.game;
    this.reportInfo = true;
    g.scenes.push(new ChoiceScene(g, 'レポートを かきますか？', ['はい', 'いいえ'], (i) => {
      if (i !== 0) { this.reportInfo = false; return; }
      g.scenes.push(new SavingScene(g, (ok) => {
        this.reportInfo = false;
        if (!ok) { this.say('レポートを かけませんでした……\nもういちど ためしてください。'); return; }
        void g.audio.jingle('save');
        this.say(`${g.save.name}は\nレポートに しっかり かきのこした！`, () => {
          if (g.scenes.top === this) g.scenes.pop();
        });
      }));
    }));
  }

  private dataDialog(): void {
    const g = this.game;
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
  }

  render(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    const b = this.box();
    drawWindow(ctx, b.x, b.y, b.w, b.h);
    this.entries.forEach((e, i) => {
      const y = b.y + 11 + i * ROW_H;
      f.draw(ctx, e.label, b.x + 30, y, UI.text, UI.shadow);
      if (i === this.cursor) drawCursor(ctx, b.x + 14, y);
    });
    if (this.reportInfo) this.drawReportInfo(ctx);
  }

  /** レポートの内容（名前・場所・バッジ・ずかん・プレイ時間） */
  private drawReportInfo(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const s = g.save;
    const f = g.font;
    const place = (this.field.map?.def.name ?? '').replace(/\{player\}/g, s.name).replace(/\{rival\}/g, s.rival);
    const rows: [string, string][] = [['ばしょ', place]];
    rows.push(['バッジ', `${s.badges.length}こ`]);
    if (hasItem(s, 'dex')) rows.push(['ずかん', `${s.caught.length}ひき`]);
    rows.push(['プレイじかん', playTime(s)]);
    const w = 272;
    const h = 44 + rows.length * ROW_H;
    drawWindow(ctx, 8, 8, w, h);
    f.draw(ctx, s.name, 26, 20, UI.accent, UI.shadow);
    rows.forEach(([k, v], i) => {
      f.draw(ctx, k, 26, 44 + i * ROW_H, UI.text, UI.shadow);
      f.drawRight(ctx, v, 8 + w - 18, 44 + i * ROW_H, UI.text, UI.shadow);
    });
  }
}

/** 「レポートに かきこんでいます」を出しながらセーブし、終わったら閉じる */
class SavingScene extends Scene {
  private box: MessageBox;
  private t = 0;
  private result: boolean | null = null;

  constructor(game: Game, private onDone: (ok: boolean) => void) {
    super(game);
    this.overlay = true;
    this.box = new MessageBox(game);
    this.box.show('レポートに かきこんでいます……\nでんげんを きらないで ください。', true);
  }

  enter(): void {
    writeSave(this.game.save).then(() => { this.result = true; }, () => { this.result = false; });
  }

  update(): void {
    this.box.update();
    // すぐ終わっても、文字が読めるくらいは待つ
    if (++this.t < 50 || this.result === null) return;
    this.game.scenes.pop();
    this.onDone(this.result);
  }

  render(ctx: CanvasRenderingContext2D): void {
    this.box.render(ctx);
  }
}

// ------------------------------------------------------------ せってい
type SettingRow =
  | { kind: 'volume'; label: string; help: string; get: () => number; set: (v: number) => void }
  | { kind: 'option'; label: string; help: string; options: string[]; get: () => number; set: (i: number) => void }
  | { kind: 'back'; label: string; help: string };

/** 1 行の高さ（タップしやすいように広め） */
const SET_ROW = 33;
const SET_Y = 44;
/** 音量の目盛り（10 こ）と左右の矢印の位置 */
const VOL = { minus: 228, blocks: 270, block: 18, plus: 456, value: 520 };
/** 選択肢の札 */
const CHIP = { x: 232, w: 112, gap: 8 };
const BACK_BTN = { x: W - 152, y: H - 60, w: 132, h: 40 };

export class SettingsScene extends Scene {
  private cursor = 0;
  private rows: SettingRow[];

  constructor(game: Game, _field: FieldScene | null) {
    super(game);
    this.overlay = true;
    const s = game.save.settings;
    const level = (v: number) => Math.round(v * 10);
    const touch = ['auto', 'always', 'hidden'] as const;
    this.rows = [
      { kind: 'volume', label: 'BGM', help: 'おんがくの おおきさ', get: () => level(s.bgmVolume), set: (v) => { s.bgmVolume = v / 10; } },
      { kind: 'volume', label: 'こうかおん', help: 'こうかおんと なきごえの おおきさ', get: () => level(s.sfxVolume), set: (v) => { s.sfxVolume = v / 10; } },
      { kind: 'option', label: 'もじの はやさ', help: 'メッセージの もじが でる はやさ', options: ['おそい', 'ふつう', 'はやい'],
        get: () => s.textSpeed, set: (i) => { s.textSpeed = i as 0 | 1 | 2; } },
      { kind: 'option', label: 'タッチそうさ', help: 'がめんの ボタン（じどう: さわったら だす）', options: ['じどう', 'いつも', 'かくす'],
        get: () => touch.indexOf(s.touchControls), set: (i) => { s.touchControls = touch[i]; } },
      { kind: 'option', label: 'たたかいの えんしゅつ', help: 'わざの アニメーションを みるか どうか', options: ['みる', 'みない'],
        get: () => (s.battleAnim ? 0 : 1), set: (i) => { s.battleAnim = i === 0; } },
      { kind: 'option', label: 'むずかしさ', help: 'あいての つよさ（いつでも かえられる）', options: DIFFICULTIES.map((d) => DIFFICULTY_NAME[d]),
        get: () => DIFFICULTIES.indexOf(difficultyOf(s)), set: (i) => { s.difficulty = DIFFICULTIES[i]; } },
      { kind: 'option', label: 'しあいの ルール', help: 'たおしたとき いれかえるか きく（ふつう だけ）', options: ['いれかえ', 'かちぬき'],
        get: () => (battleStyleFree(difficultyOf(s)) && s.battleStyle === 'shift' ? 0 : 1),
        set: (i) => { if (battleStyleFree(difficultyOf(s))) s.battleStyle = i === 0 ? 'shift' : 'set'; } },
      { kind: 'back', label: 'もどる', help: 'せっていを おわる' },
    ];
  }

  private rowY(i: number): number {
    return SET_Y + i * SET_ROW;
  }

  private close(): void {
    const g = this.game;
    g.audio.sfx('cancel');
    void writeSettings(g.save.settings);
    g.scenes.pop();
  }

  /** 値を変えて、すぐに反映する */
  private apply(row: SettingRow, value: number): void {
    const g = this.game;
    if (row.kind === 'volume') {
      const v = Math.max(0, Math.min(10, value));
      if (v === row.get()) { g.audio.sfx('bump'); return; }
      row.set(v);
    } else if (row.kind === 'option') {
      const n = row.options.length;
      const v = ((value % n) + n) % n;
      if (v === row.get()) return;
      row.set(v);
    } else return;
    g.onSettingsChanged();
    g.audio.sfx('cursor'); // こうかおんの大きさは、この音で確かめられる
  }

  update(): void {
    const g = this.game;
    const inp = g.input;
    const n = this.rows.length;
    const prev = this.cursor;
    if (inp.repeat('down')) this.cursor = (this.cursor + 1) % n;
    if (inp.repeat('up')) this.cursor = (this.cursor + n - 1) % n;
    if (prev !== this.cursor) g.audio.sfx('cursor');
    if (inp.pressed('b') || inp.pressed('start')) { this.close(); return; }
    const row = this.rows[this.cursor];
    const d = inp.repeat('right') ? 1 : inp.repeat('left') ? -1 : 0;
    if (d && row.kind !== 'back') this.apply(row, row.get() + d);
    if (inp.pressed('a')) {
      if (row.kind === 'back') { this.close(); return; }
      if (row.kind === 'option') this.apply(row, row.get() + 1);
    }
    const tap = inp.tap;
    if (!tap) return;
    if (hit(tap, BACK_BTN.x, BACK_BTN.y, BACK_BTN.w, BACK_BTN.h)) { this.close(); return; }
    for (let i = 0; i < n; i++) {
      const r = this.rows[i];
      const y = this.rowY(i);
      if (r.kind === 'back' || !hit(tap, 12, y, W - 24, SET_ROW)) continue;
      if (this.cursor !== i) { this.cursor = i; g.audio.sfx('cursor'); }
      if (r.kind === 'volume') {
        if (hit(tap, VOL.minus - 8, y, 40, SET_ROW)) this.apply(r, r.get() - 1);
        else if (hit(tap, VOL.plus - 8, y, 40, SET_ROW)) this.apply(r, r.get() + 1);
        else if (tap.x >= VOL.blocks && tap.x < VOL.blocks + VOL.block * 10) this.apply(r, Math.floor((tap.x - VOL.blocks) / VOL.block) + 1);
      } else {
        r.options.forEach((_, k) => {
          if (hit(tap, CHIP.x + k * (CHIP.w + CHIP.gap), y, CHIP.w, SET_ROW)) this.apply(r, k);
        });
      }
    }
    // 窓の外をタップしたら閉じる
    if (!hit(tap, 4, 4, W - 8, H - 8)) this.close();
  }

  render(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    drawWindow(ctx, 4, 4, W - 8, H - 8);
    f.draw(ctx, 'せってい', 24, 16, UI.text, UI.shadow);
    f.drawRight(ctx, '←→で かえる', W - 24, 16, UI.dim);
    this.rows.forEach((r, i) => {
      if (r.kind === 'back') return;
      const y = this.rowY(i);
      const ty = y + 10;
      if (i === this.cursor) {
        ctx.fillStyle = UI.fillShade;
        ctx.fillRect(12, y + 2, W - 24, SET_ROW - 4);
        drawCursor(ctx, 18, ty);
      }
      f.draw(ctx, r.label, 32, ty, UI.text, UI.shadow);
      if (r.kind === 'volume') this.drawVolume(ctx, r.get(), ty);
      else this.drawOptions(ctx, r.options, r.get(), y);
    });
    // 下の段: 説明ともどるボタン
    ctx.fillStyle = UI.fillShade;
    ctx.fillRect(16, BACK_BTN.y - 12, W - 32, 1);
    f.draw(ctx, this.rows[this.cursor].help, 24, BACK_BTN.y + 12, UI.text, UI.shadow);
    drawButton(ctx, this.game, 'もどる', BACK_BTN.x, BACK_BTN.y, BACK_BTN.w, BACK_BTN.h, this.rows[this.cursor].kind === 'back');
  }

  private drawVolume(ctx: CanvasRenderingContext2D, level: number, ty: number): void {
    tri(ctx, VOL.minus + 6, ty + 2, 'l', level > 0 ? UI.text : UI.dim);
    for (let k = 0; k < 10; k++) {
      const x = VOL.blocks + k * VOL.block;
      ctx.fillStyle = UI.frameOuter;
      ctx.fillRect(x, ty, VOL.block - 4, 15);
      ctx.fillStyle = k < level ? (k < 7 ? '#58a8e8' : '#e8a048') : UI.fill;
      ctx.fillRect(x + 1, ty + 1, VOL.block - 6, 13);
    }
    tri(ctx, VOL.plus + 6, ty + 2, 'r', level < 10 ? UI.text : UI.dim);
    this.game.font.drawRight(ctx, String(level), VOL.value + 16, ty, UI.text, UI.shadow);
  }

  private drawOptions(ctx: CanvasRenderingContext2D, options: string[], cur: number, y: number): void {
    options.forEach((o, k) => {
      const x = CHIP.x + k * (CHIP.w + CHIP.gap);
      if (k === cur) {
        ctx.fillStyle = UI.frameOuter;
        ctx.fillRect(x, y + 5, CHIP.w, SET_ROW - 10);
        ctx.fillStyle = '#3878d8';
        ctx.fillRect(x + 2, y + 7, CHIP.w - 4, SET_ROW - 14);
        this.game.font.drawCenter(ctx, o, x + CHIP.w / 2, y + 10, UI.textLight, '#203060');
      } else {
        this.game.font.drawCenter(ctx, o, x + CHIP.w / 2, y + 10, UI.dim);
      }
    });
  }
}

/** タップできるボタン（on のときは色を変える） */
function drawButton(ctx: CanvasRenderingContext2D, game: Game, label: string, x: number, y: number, w: number, h: number, on = false): void {
  ctx.fillStyle = UI.frameOuter;
  ctx.fillRect(x + 1, y, w - 2, h);
  ctx.fillRect(x, y + 1, w, h - 2);
  ctx.fillStyle = on ? '#a8c8f8' : UI.fill;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = on ? '#7898d8' : UI.fillShade;
  ctx.fillRect(x + 2, y + h - 5, w - 4, 3);
  game.font.drawCenter(ctx, label, x + w / 2, y + Math.round((h - 18) / 2), UI.text, UI.shadow);
}

/** 小さな三角（l/r: 幅 6・高さ 11、u/d: 幅 11・高さ 6） */
function tri(ctx: CanvasRenderingContext2D, x: number, y: number, dir: 'l' | 'r' | 'u' | 'd', color: string): void {
  ctx.fillStyle = color;
  for (let i = 0; i < 6; i++) {
    const len = 11 - i * 2;
    if (dir === 'r') ctx.fillRect(x + i, y + i, 1, len);
    else if (dir === 'l') ctx.fillRect(x + 5 - i, y + i, 1, len);
    else if (dir === 'd') ctx.fillRect(x + i, y + i, len, 1);
    else ctx.fillRect(x + i, y + 5 - i, len, 1);
  }
}
