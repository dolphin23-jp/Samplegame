/**
 * タイトル画面。最初のタップで音声を有効にし（iPad の Safari の制約）、メニューを出す。
 *  つづきから … 3 つの スロットから えらんで つづきから（レポートが ある スロットが あるときだけ）
 *  はじめから … スロットを えらび（レポートが あれば 2 回 たずねて うわがき）、地方を えらんで はじめる（せっていは のこす）
 *  データ     … スロットごとに かきだす・よみこむ・けす（scenes/slots.ts）
 *  せってい   … 音の大きさ・文字の速さなど（スロットに 共通）
 * はじめの会話（名前を決める）は マップのイベントが受け持つ。
 * 右上の バージョン（ビルドの 日時）を タップすると さいしんかを しらべる。あたらしい バージョンが とどいたら、
 * タイトルに いる あいだに すぐ 読みなおす（engine/update.ts）。
 */
import { loadImage } from '../engine/assets';
import { Scene } from '../engine/scene';
import { H, W } from '../engine/screen';
import { FieldScene } from '../overworld/field';
import { loadFieldArt } from '../overworld/art';
import { newSave, readSlots, slotUsed, writeMeta, writeSave, type SaveData, type SlotId, type SlotInfo } from '../save/save';
import type { Campaign } from '../world/campaign';
import { NEW_GAME_CLOCK } from '../game/clock';
import { SettingsScene } from '../ui/startMenu';
import { drawCursor, drawWindow, MENU_ROW, selectOrConfirm, UI } from '../ui/window';
import { showDialog, type DialogButton } from '../ui/dom';
import { hideToast, showToast } from '../ui/toast';
import { APP_BUILD, applyUpdate, autoApplyUpdate, check, hardReload, updateReady } from '../engine/update';
import { SlotScene, type SlotHost } from './slots';

type Item = 'continue' | 'new' | 'data' | 'settings';
const LABEL: Record<Item, string> = { continue: 'つづきから', new: 'はじめから', data: 'データ', settings: 'せってい' };

/** 右上の バージョンの 文字 */
function versionText(): string {
  return updateReady() ? 'こうしん します……' : `ver ${APP_BUILD.label}`;
}

/** メニューの まど（行は y + 8 から MENU_ROW ごと。タップで えらび もう一度で けってい） */
const MENU = { x: W / 2 - 84, y: 112, w: 168 };

/** 入れ物は そのままに、セーブの 中身を そっくり 入れかえる（main.ts や 画面が おなじ save を にぎっている） */
function replaceSave(target: SaveData, data: SaveData): void {
  const t = target as unknown as Record<string, unknown>;
  for (const k of Object.keys(t)) delete t[k];
  Object.assign(target, data);
}

export class TitleScene extends Scene implements SlotHost {
  private imgs: (HTMLImageElement | undefined)[] = [];
  private phase: 'tap' | 'menu' | 'leaving' = 'tap';
  private cursor = 0;
  private fade = 0;
  /** 3 つの スロット（読みおわるまで null。メニューは 読みおわってから） */
  slots: SlotInfo[] | null = null;
  /** バージョンを しらべている あいだ */
  private checking = false;
  /** 「あとで」と いわれたら、タイトルでも じどうで 読みなおさない */
  private updateDeclined = false;
  /** 読みなおして いる ところ（なにも うけつけない） */
  private reloading = false;

  /** メニューの 項目（つづきから は レポートの ある スロットが あるときだけ） */
  private get items(): Item[] {
    const any = (this.slots ?? []).some((s) => slotUsed(s.save));
    return any ? ['continue', 'new', 'data', 'settings'] : ['new', 'data', 'settings'];
  }

  /** スロットを 読みなおす（データの 画面で よみこむ・けす の あとも。メニューの カーソルは おなじ 項目に） */
  async refresh(): Promise<void> {
    const keep = this.phase === 'menu' ? this.items[this.cursor] : null;
    this.slots = await readSlots();
    this.cursor = Math.max(0, keep ? this.items.indexOf(keep) : 0);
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
    this.game.audio.setAmbience(null);
    void this.refresh();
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
    // あたらしい バージョンが とどいたら、タイトルに いる あいだに 読みなおす（すすみぐあいは 消えない）
    if (this.reloading) return;
    if (updateReady() && !this.updateDeclined && autoApplyUpdate()) {
      this.reloading = true;
      return;
    }
    // スロットを 読みおわるまでは まつ（ふつうは すぐ）
    if (!this.slots) return;
    if (this.phase === 'tap') {
      if (inp.pressed('a') || inp.pressed('start') || inp.tap) {
        g.audio.sfx('confirm');
        this.phase = 'menu';
      }
      return;
    }
    const items = this.items;
    const n = items.length;
    const prev = this.cursor;
    if (inp.repeat('down')) this.cursor = (this.cursor + 1) % n;
    if (inp.repeat('up')) this.cursor = (this.cursor + n - 1) % n;
    if (prev !== this.cursor) g.audio.sfx('cursor');
    let chosen = inp.pressed('a') || inp.pressed('start') ? this.cursor : -1;
    items.forEach((_, i) => {
      g.hits.add(`title:${i}`, this.rowRect(i), {
        tap: () => selectOrConfirm(g, i, this.cursor, (k) => { this.cursor = k; }, (k) => { chosen = k; }),
      });
    });
    const vw = g.font.measure(versionText());
    g.hits.add('title:version', { x: W - vw - 20, y: 0, w: vw + 20, h: 30 }, { tap: () => { void this.versionCheck(); } });
    g.hits.dispatch(inp);
    if (chosen < 0) return;
    this.cursor = chosen;
    g.audio.sfx('confirm');
    const item = items[chosen];
    if (item === 'settings') g.scenes.push(new SettingsScene(g, null));
    else g.scenes.push(new SlotScene(g, this, item));
  }

  /** つづきから（スロットの 画面から よぶ）。せっていは スロットに 共通なので いまの ものを のこす */
  continueSlot(slot: SlotId): void {
    const g = this.game;
    const info = this.slots?.find((s) => s.slot === slot);
    if (!info || !slotUsed(info.save)) return;
    replaceSave(g.save, { ...structuredClone(info.save), settings: g.save.settings, started: true });
    g.slot = slot;
    void writeMeta({ lastSlot: slot, settings: g.save.settings }).catch(() => { /* おぼえられなくても あそべる */ });
    this.leave();
  }

  /** あたらしく はじめる（overwrite なら いままでの レポートを すぐ けす。せっていだけ のこす） */
  newGame(slot: SlotId, campaign: Campaign, overwrite: boolean): void {
    const g = this.game;
    // あたらしい セーブは 1 日目の 8:00（あさ）から（game/clock.ts）
    replaceSave(g.save, { ...newSave(campaign), clock: { ...NEW_GAME_CLOCK }, settings: g.save.settings, started: true });
    g.slot = slot;
    if (overwrite) void writeSave(g.save, slot).catch(() => { /* つぎの レポートで かく */ });
    else void writeMeta({ lastSlot: slot, settings: g.save.settings }).catch(() => { /* おぼえられなくても あそべる */ });
    this.leave();
  }

  /** バージョンを しらべる（右上を タップ）。結果を ダイアログで 出す */
  private async versionCheck(): Promise<void> {
    if (this.checking) return;
    this.checking = true;
    this.game.audio.sfx('confirm');
    showToast('さいしんの バージョンを しらべています……', 60 * 30);
    const r = await check({ force: true, waitMs: 20000 });
    hideToast();
    this.checking = false;
    const now = `いまの バージョン: ${APP_BUILD.label}`;
    const close: DialogButton = { label: 'とじる', primary: true };
    const later: DialogButton = { label: 'あとで', onClick: () => { this.updateDeclined = true; } };
    if (r.kind === 'unsupported') {
      await showDialog('バージョン', `${now}\n（この かんきょうでは じどうの こうしんを つかいません）`, [close]);
    } else if (r.kind === 'offline') {
      await showDialog('バージョン', `${now}\n\nインターネットに つながって いないので しらべられませんでした。`, [close]);
    } else if (r.kind === 'latest') {
      await showDialog('バージョン', `${now}\nさいしん です。\n\nあたらしく ならない ときは「キャッシュを けして よみなおす」を ためして ください（レポートは きえません）。`, [
        { label: 'キャッシュを けして よみなおす', onClick: () => { void hardReload(); } },
        close,
      ]);
    } else {
      const to = r.remote ? `（${r.remote.label}）` : '';
      if (r.ready) {
        await showDialog('バージョン', `${now}\nあたらしい バージョン${to}を よみこみました。`, [
          { label: 'いま こうしん する', primary: true, onClick: applyUpdate },
          later,
        ]);
      } else {
        await showDialog('バージョン', `${now}\nあたらしい バージョン${to}が あります。\nダウンロードして よみなおします（レポートは きえません）。`, [
          { label: 'こうしん する', primary: true, onClick: () => { void hardReload(); } },
          later,
        ]);
      }
    }
  }

  /** スロットの 画面などを とじて、フェードして フィールドへ */
  private leave(): void {
    const g = this.game;
    while (g.scenes.top && g.scenes.top !== this) g.scenes.pop();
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
      const items = this.items;
      drawWindow(ctx, MENU.x, MENU.y, MENU.w, items.length * MENU_ROW + 16);
      items.forEach((it, i) => {
        f.draw(ctx, LABEL[it], MENU.x + 40, this.rowY(i), UI.text, UI.shadow);
        if (i === this.cursor) drawCursor(ctx, MENU.x + 22, this.rowY(i));
      });
    }
    f.drawRight(ctx, versionText(), W - 8, 6, '#f0f6ff', '#203040');
    if (this.fade > 0) {
      ctx.fillStyle = `rgba(16,16,24,${this.fade})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
}
