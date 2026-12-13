/**
 * タイトルの スロットの 画面（3 つの セーブ）と、あたらしく はじめる ときの 地方の えらびかた。
 *  - つづきから: レポートの ある スロットを えらぶ（からっぽは えらべない）
 *  - はじめから: スロットを えらぶ（レポートが あれば 2 回 たずねて うわがき）→ 地方を えらぶ
 *  - データ   : スロットごとに かきだす・よみこむ・けす（けすときは 2 回 たずねる）
 * どれも タップで えらび もう一度 タップで けってい（キーは ↑↓・Z／Enter・X）。
 * ファイルの 書き出し・読み込みは Safari の きまりで HTML の ボタン（ui/dom.ts）から する。
 */
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { hasItem, playTime } from '../game/state';
import {
  deleteSlot, exportSave, migrate, slotUsed, writeSave,
  type SaveData, type SlotId, type SlotInfo,
} from '../save/save';
import { CAMPAIGN_INFO, campaignReady, type Campaign } from '../world/campaign';
import { ChoiceScene } from '../ui/choice';
import { showDialog, type DialogButton } from '../ui/dom';
import { MessageScene } from '../ui/message';
import { drawCursor, drawWindow, selectOrConfirm, UI } from '../ui/window';

/** タイトル（スロットの 画面を 出す 側） */
export interface SlotHost {
  /** 3 つの スロットの ようす（読みおわるまで null） */
  readonly slots: SlotInfo[] | null;
  /** スロットを 読みなおす（よみこむ・けす の あと） */
  refresh(): Promise<void>;
  /** その スロットの つづきから はじめる */
  continueSlot(slot: SlotId): void;
  /** その スロットで あたらしく はじめる（overwrite: いままでの レポートを けす） */
  newGame(slot: SlotId, campaign: Campaign, overwrite: boolean): void;
}

export type SlotMode = 'continue' | 'new' | 'data';

const HEAD: Record<SlotMode, string> = {
  continue: 'つづきから',
  new: 'はじめから',
  data: 'データ（かきだす・よみこむ・けす）',
};

/** スロットの 札（3 まい）・地方の 札（2 まい）・もどるボタン */
const CARD = { x: 16, w: W - 32, y: 40, h: 78, gap: 6 };
const CAMP = { x: 16, w: W - 32, y: 70, h: 84, gap: 12 };
const BACK_BTN = { x: W - 152, y: H - 50, w: 132, h: 40 };
/** 地方の 色（札の 小さな しるし） */
const CAMPAIGN_COLOR: Record<Campaign, string> = { soratsugi: '#3878d8', mihate: '#2a9a74' };

export const slotName = (slot: SlotId) => `スロット${slot}`;

// ------------------------------------------------------------ たずねる・しらせる（シーンを 積んで まつ）
function ask(game: Game, text: string, options: string[]): Promise<number> {
  return new Promise((resolve) => game.scenes.push(new ChoiceScene(game, text, options, resolve)));
}

function say(game: Game, text: string): Promise<void> {
  return new Promise((resolve) => game.scenes.push(new MessageScene(game, text, resolve)));
}

/** 2 回 たずねる（2 回目は「いいえ」が 先。いそいで 2 回 おしても けさない） */
export async function confirmTwice(game: Game, first: string, second: string): Promise<boolean> {
  if ((await ask(game, first, ['はい', 'いいえ'])) !== 0) return false;
  return (await ask(game, second, ['いいえ', 'はい'])) === 1;
}

/** HTML の ダイアログが 出ている あいだは、下の 画面に キーが とどかないように する */
class DialogWait extends Scene {
  constructor(game: Game) {
    super(game);
    this.overlay = true;
  }
  update(): void { /* ダイアログが とじるのを まつ */ }
  render(): void { /* 下の 画面を そのまま 見せる */ }
}

export async function modalDialog(game: Game, title: string, body: string, buttons: DialogButton[]): Promise<void> {
  const wait = new DialogWait(game);
  game.scenes.push(wait);
  await showDialog(title, body, buttons);
  if (game.scenes.top === wait) game.scenes.pop();
}

/** 読みこんだ データを スロットに 書く（せっていは スロットに 共通なので いまの ものに する） */
export async function importInto(game: Game, data: SaveData, slot: SlotId): Promise<void> {
  data.settings = game.save.settings;
  await writeSave(data, slot);
}

/** えらんだ ファイルを セーブとして 読む（読めない ときは わけを しらせて null） */
export async function readImportFile(game: Game, f: File): Promise<SaveData | null> {
  try {
    return migrate(JSON.parse(await f.text()));
  } catch (e) {
    await say(game, `よみこめませんでした。\n${(e as Error).message}`);
    return null;
  }
}

/** ファイルを えらばせて、読めた セーブを かえす（やめた・読めない ときは null） */
export function pickImportFile(game: Game, slot: SlotId): Promise<SaveData | null> {
  return new Promise((resolve) => {
    let picked = false;
    void modalDialog(game, `${slotName(slot)}に 読み込む`, '書き出した ファイル（.json）を えらんでください。', [
      { label: 'ファイルを えらぶ', primary: true, file: (f) => { picked = true; void readImportFile(game, f).then(resolve); } },
      { label: 'やめる' },
    ]).then(() => { if (!picked) resolve(null); });
  });
}

/** よみこむ スロットを たずねる（ゲームの とちゅうの データの メニューから） */
export async function askImportSlot(game: Game, slots: SlotInfo[]): Promise<SlotId | null> {
  const labels = slots.map((s) => `${slotName(s.slot)} ${slotUsed(s.save) ? s.save.name : s.error ? 'よみこめない' : 'からっぽ'}${s.slot === game.slot ? '（いま）' : ''}`);
  const k = await ask(game, 'どの スロットに よみこみますか？', labels);
  if (k < 0) return null;
  const info = slots[k];
  if ((slotUsed(info.save) || info.error) && !(await confirmImportOverwrite(game, info.slot))) return null;
  return info.slot;
}

function confirmImportOverwrite(game: Game, slot: SlotId): Promise<boolean> {
  return confirmTwice(game, `${slotName(slot)}の レポートに うわがき します。\nよろしいですか？`,
    'いままでの レポートは もとに もどせません。\nほんとうに うわがき しますか？');
}

// ------------------------------------------------------------ 札
function drawCard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, on: boolean, dim = false): void {
  ctx.fillStyle = UI.frameOuter;
  ctx.fillRect(x + 1, y, w - 2, h);
  ctx.fillRect(x, y + 1, w, h - 2);
  ctx.fillStyle = on ? '#cfe0fb' : dim ? '#e6e6e0' : UI.fill;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = on ? '#9ab8ea' : UI.fillShade;
  ctx.fillRect(x + 2, y + h - 5, w - 4, 3);
}

/** 小さな 札（地方・じゅんびちゅう） */
function drawTag(ctx: CanvasRenderingContext2D, game: Game, text: string, x: number, y: number, color: string): number {
  const w = game.font.measure(text) + 16;
  ctx.fillStyle = UI.frameOuter;
  ctx.fillRect(x + 1, y, w - 2, 22);
  ctx.fillRect(x, y + 1, w, 20);
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 2, w - 4, 18);
  game.font.draw(ctx, text, x + 8, y + 2, UI.textLight, '#203040');
  return w;
}

/** タップできる ボタン（もどる） */
function drawButton(ctx: CanvasRenderingContext2D, game: Game, label: string, r: { x: number; y: number; w: number; h: number }): void {
  drawCard(ctx, r.x, r.y, r.w, r.h, false);
  game.font.drawCenter(ctx, label, r.x + r.w / 2, r.y + Math.round((r.h - 18) / 2), UI.text, UI.shadow);
}

/** スロットの 札の 中身（なまえ・地方・プレイじかん・バッジ・ずかん。からっぽ・よみこめない） */
export function drawSlotCard(ctx: CanvasRenderingContext2D, game: Game, info: SlotInfo, x: number, y: number, w: number, h: number, on: boolean): void {
  const f = game.font;
  const s = info.save;
  const used = slotUsed(s);
  drawCard(ctx, x, y, w, h, on, !used);
  if (on) drawCursor(ctx, x + 10, y + 10);
  f.draw(ctx, slotName(info.slot), x + 24, y + 10, UI.text, UI.shadow);
  if (!used) {
    const empty = info.error ? 'よみこめない データ' : 'からっぽ';
    f.drawCenter(ctx, empty, x + w / 2 + 40, y + Math.round((h - 18) / 2), info.error ? UI.accent : UI.dim);
    return;
  }
  drawTag(ctx, game, CAMPAIGN_INFO[s.campaign].short, x + 24, y + 42, CAMPAIGN_COLOR[s.campaign]);
  const col = x + 160;
  f.draw(ctx, s.name, col, y + 10, UI.text, UI.shadow);
  f.draw(ctx, `プレイじかん ${playTime(s)}`, col, y + 44, UI.text, UI.shadow);
  f.drawRight(ctx, `バッジ ${s.badges.length}こ`, x + w - 18, y + 10, UI.text, UI.shadow);
  if (hasItem(s, 'dex')) f.drawRight(ctx, `ずかん ${s.caught.length}ひき`, x + w - 18, y + 44, UI.text, UI.shadow);
}

// ------------------------------------------------------------ スロットの 画面
export class SlotScene extends Scene {
  cursor = 0;
  /** よみこみ・けす の とちゅう（キーを うけない） */
  private busy = false;

  constructor(game: Game, private host: SlotHost, readonly mode: SlotMode) {
    super(game);
    this.overlay = true;
    const slots = host.slots ?? [];
    const at = (pred: (s: SlotInfo) => boolean) => slots.findIndex(pred);
    const cur = at((s) => s.slot === game.slot);
    let k = cur;
    if (mode === 'continue' && !slotUsed(slots[cur]?.save)) k = at((s) => slotUsed(s.save));
    if (mode === 'new') k = at((s) => !slotUsed(s.save) && !s.error);
    this.cursor = Math.max(0, k);
  }

  private get slots(): SlotInfo[] {
    return this.host.slots ?? [];
  }

  private cardRect(i: number) {
    return { x: CARD.x, y: CARD.y + i * (CARD.h + CARD.gap), w: CARD.w, h: CARD.h };
  }

  private back(): void {
    if (this.game.scenes.top !== this) return;
    this.game.audio.sfx('cancel');
    this.game.scenes.pop();
  }

  update(): void {
    const g = this.game;
    const inp = g.input;
    if (this.busy) return;
    const n = this.slots.length;
    if (!n) { if (inp.pressed('b')) this.back(); return; }
    const prev = this.cursor;
    if (inp.repeat('down')) this.cursor = (this.cursor + 1) % n;
    if (inp.repeat('up')) this.cursor = (this.cursor + n - 1) % n;
    if (prev !== this.cursor) g.audio.sfx('cursor');
    if (inp.pressed('b')) { this.back(); return; }
    if (inp.pressed('a') || inp.pressed('start')) { this.choose(this.cursor); return; }
    // 窓の 地（いちばん 下。あとから 足した ものが 上に なる）: 札の あいだを タップしても なにも しない
    g.hits.add('slot:win', { x: 4, y: 4, w: W - 8, h: H - 8 }, { highlight: false, tap: () => undefined });
    for (let i = 0; i < n; i++) {
      g.hits.add(`slot:${i}`, this.cardRect(i), {
        tap: () => selectOrConfirm(g, i, this.cursor, (k) => { this.cursor = k; }, (k) => this.choose(k)),
      });
    }
    g.hits.add('slot:back', BACK_BTN, { tap: () => this.back() });
    g.hits.dispatch(inp);
  }

  private choose(i: number): void {
    const info = this.slots[i];
    if (!info) return;
    const g = this.game;
    const used = slotUsed(info.save);
    if (this.mode === 'continue') {
      if (!used) { g.audio.sfx('bump'); return; }
      g.audio.sfx('confirm');
      this.host.continueSlot(info.slot);
      return;
    }
    g.audio.sfx('confirm');
    if (this.mode === 'new') void this.newIn(info);
    else void this.dataMenu(info);
  }

  /** つぎの 画面・問いの あいだは キーを うけない */
  private async run(fn: () => Promise<void>): Promise<void> {
    this.busy = true;
    try { await fn(); } finally { this.busy = false; }
  }

  /** はじめから: レポートが あれば 2 回 たずねてから、地方を えらぶ */
  private newIn(info: SlotInfo): Promise<void> {
    return this.run(async () => {
      const g = this.game;
      const overwrite = slotUsed(info.save) || !!info.error;
      if (overwrite) {
        const ok = await confirmTwice(g, `${slotName(info.slot)}の レポートを けして\nあたらしく はじめますか？`,
          'いままでの レポートは もとに もどせません。\nほんとうに よろしいですか？');
        if (!ok) return;
      }
      g.scenes.push(new CampaignScene(g, (c) => this.host.newGame(info.slot, c, overwrite)));
    });
  }

  /** データ: かきだす・よみこむ・けす */
  private dataMenu(info: SlotInfo): Promise<void> {
    return this.run(async () => {
      const g = this.game;
      const used = slotUsed(info.save);
      const opts = used ? ['かきだす', 'よみこむ', 'けす', 'やめる'] : info.error ? ['よみこむ', 'けす', 'やめる'] : ['よみこむ', 'やめる'];
      const q = used ? `${slotName(info.slot)}（${info.save!.name}）を どうしますか？`
        : info.error ? `${slotName(info.slot)}は よみこめません。\n${info.error}` : `${slotName(info.slot)}は からっぽです。`;
      const pick = opts[await ask(g, q, opts)];
      if (pick === 'かきだす' && info.save) await this.exportSlot(info.slot, info.save);
      else if (pick === 'よみこむ') await this.importSlot(info);
      else if (pick === 'けす') await this.deleteSlot(info.slot);
    });
  }

  private exportSlot(slot: SlotId, save: SaveData): Promise<void> {
    const g = this.game;
    const data = { ...save, settings: g.save.settings };
    return modalDialog(g, `${slotName(slot)}を 書き出す`,
      `${save.name}（${CAMPAIGN_INFO[save.campaign].short}・プレイじかん ${playTime(save)}）の レポートを ファイルに 書き出します。「ファイル」アプリに 保存しておくと安心です。`, [
        { label: '書き出す', primary: true, onClick: () => exportSave(data, slot) },
        { label: 'やめる' },
      ]);
  }

  private async importSlot(info: SlotInfo): Promise<void> {
    const g = this.game;
    if ((slotUsed(info.save) || info.error) && !(await confirmImportOverwrite(g, info.slot))) return;
    const data = await pickImportFile(g, info.slot);
    if (!data) return;
    try {
      await importInto(g, data, info.slot);
    } catch (e) {
      await say(g, `よみこめませんでした。\n${(e as Error).message}`);
      return;
    }
    await this.host.refresh();
    g.audio.sfx('confirm');
    await say(g, `${slotName(info.slot)}に ${data.name}の レポートを よみこんだ。`);
  }

  private async deleteSlot(slot: SlotId): Promise<void> {
    const g = this.game;
    const ok = await confirmTwice(g, `${slotName(slot)}の レポートを けしますか？`, 'けした レポートは もとに もどせません。\nほんとうに けしますか？');
    if (!ok) return;
    try {
      await deleteSlot(slot);
    } catch (e) {
      await say(g, `けせませんでした。\n${(e as Error).message}`);
      return;
    }
    await this.host.refresh();
    await say(g, `${slotName(slot)}の レポートを けした。`);
  }

  private help(): string {
    const info = this.slots[this.cursor];
    if (!info) return 'よみこんでいます……';
    const used = slotUsed(info.save);
    switch (this.mode) {
      case 'continue': return used ? 'この レポートの つづきから あそぶ' : 'からっぽの スロットです';
      case 'new': return used || info.error ? 'いまの レポートを けして はじめる' : 'この スロットで あたらしく はじめる';
      case 'data': return used ? 'かきだす・よみこむ・けす を えらべる' : 'ファイルから よみこめる';
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const f = g.font;
    drawWindow(ctx, 4, 4, W - 8, H - 8);
    f.draw(ctx, HEAD[this.mode], 24, 14, UI.text, UI.shadow);
    if (this.mode !== 'data') f.drawRight(ctx, 'スロットを えらんでください', W - 24, 14, UI.dim);
    this.slots.forEach((info, i) => {
      const r = this.cardRect(i);
      drawSlotCard(ctx, g, info, r.x, r.y, r.w, r.h, i === this.cursor);
    });
    ctx.fillStyle = UI.fillShade;
    ctx.fillRect(16, BACK_BTN.y - 8, W - 32, 1);
    f.draw(ctx, this.help(), 24, BACK_BTN.y + 11, UI.text, UI.shadow);
    drawButton(ctx, g, 'もどる', BACK_BTN);
  }
}

// ------------------------------------------------------------ 地方を えらぶ
export class CampaignScene extends Scene {
  cursor: number;
  readonly campaigns: Campaign[] = ['mihate', 'soratsugi'];
  /** えらべない 地方を えらんだ ときの おしらせ（しばらく 出す） */
  private notReady = 0;

  constructor(game: Game, private onPick: (c: Campaign) => void) {
    super(game);
    this.overlay = true;
    this.cursor = Math.max(0, this.campaigns.findIndex((c) => campaignReady(c)));
  }

  private cardRect(i: number) {
    return { x: CAMP.x, y: CAMP.y + i * (CAMP.h + CAMP.gap), w: CAMP.w, h: CAMP.h };
  }

  private back(): void {
    if (this.game.scenes.top !== this) return;
    this.game.audio.sfx('cancel');
    this.game.scenes.pop();
  }

  private choose(i: number): void {
    const g = this.game;
    const c = this.campaigns[i];
    if (!campaignReady(c)) { g.audio.sfx('bump'); this.notReady = 120; return; }
    if (g.scenes.top !== this) return;
    g.audio.sfx('confirm');
    g.scenes.pop();
    this.onPick(c);
  }

  update(): void {
    const g = this.game;
    const inp = g.input;
    if (this.notReady > 0) this.notReady--;
    const n = this.campaigns.length;
    const prev = this.cursor;
    if (inp.repeat('down')) this.cursor = (this.cursor + 1) % n;
    if (inp.repeat('up')) this.cursor = (this.cursor + n - 1) % n;
    if (prev !== this.cursor) { g.audio.sfx('cursor'); this.notReady = 0; }
    if (inp.pressed('b')) { this.back(); return; }
    if (inp.pressed('a') || inp.pressed('start')) { this.choose(this.cursor); return; }
    g.hits.add('campaign:win', { x: 4, y: 4, w: W - 8, h: H - 8 }, { highlight: false, tap: () => undefined });
    for (let i = 0; i < n; i++) {
      g.hits.add(`campaign:${i}`, this.cardRect(i), {
        tap: () => selectOrConfirm(g, i, this.cursor, (k) => { this.cursor = k; this.notReady = 0; }, (k) => this.choose(k)),
      });
    }
    g.hits.add('campaign:back', BACK_BTN, { tap: () => this.back() });
    g.hits.dispatch(inp);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const f = g.font;
    drawWindow(ctx, 4, 4, W - 8, H - 8);
    f.draw(ctx, 'どの たびを はじめますか？', 24, 14, UI.text, UI.shadow);
    this.campaigns.forEach((c, i) => {
      const info = CAMPAIGN_INFO[c];
      const r = this.cardRect(i);
      const on = i === this.cursor;
      const ready = campaignReady(c);
      drawCard(ctx, r.x, r.y, r.w, r.h, on, !ready);
      if (on) drawCursor(ctx, r.x + 10, r.y + 14);
      ctx.fillStyle = ready ? CAMPAIGN_COLOR[c] : UI.dim;
      ctx.fillRect(r.x + 24, r.y + 16, 6, 16);
      f.draw(ctx, info.label, r.x + 38, r.y + 14, ready ? UI.text : UI.dim, ready ? UI.shadow : undefined);
      f.draw(ctx, info.help, r.x + 38, r.y + 48, ready ? UI.text : UI.dim);
      if (!ready) {
        const t = 'じゅんびちゅう';
        drawTag(ctx, g, t, r.x + r.w - f.measure(t) - 32, r.y + 12, '#c07838');
      }
    });
    ctx.fillStyle = UI.fillShade;
    ctx.fillRect(16, BACK_BTN.y - 8, W - 32, 1);
    const cur = this.campaigns[this.cursor];
    const help = campaignReady(cur) ? 'えらんで けってい すると はじまります' : 'まだ あそべません（じゅんびちゅう）';
    f.draw(ctx, help, 24, BACK_BTN.y + 11, this.notReady > 0 ? UI.accent : UI.text, UI.shadow);
    drawButton(ctx, g, 'もどる', BACK_BTN);
  }
}
