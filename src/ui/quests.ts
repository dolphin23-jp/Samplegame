/**
 * 依頼の 画面（docs/v2/FEATURES.md §6）:
 * - QuestLogScene: メニューの「いらい」。受けている・おわった 依頼の 一覧と くわしい ようす（頼んだ 人・段・行く 場所・おれい）。
 * - QuestBoardScene: 依頼板を 調べたとき。受けられる 依頼の 一覧から えらんで「うける」「みせる」「ほうこく」。
 *   えらんだ ことは 呼んだ イベント（script/quests.ts の boardScript）に かえし、会話と ジングルは そちらで 出す。
 * どちらも 左に 一覧（タップで えらぶ・ドラッグで すべらせる）、右に くわしい ようす、下に ボタン。
 */
import { Scroller, type Rect } from '../engine/hits';
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { ITEMS } from '../data/items';
import {
  boardQuests, condProgress, currentStep, type QuestDef, questEnv, type QuestKind, type QuestStatus, questStatus, questWhere,
} from '../game/quests';
import { getMapDef, hasMap } from '../world/maps';
import { outbreakNames } from '../world/outbreaks';
import { drawButton, fillRound, wrapText } from './summary';
import { drawCursor, drawWindow, selectOrConfirm, UI } from './window';
import type { BitmapFont } from '../engine/font';

const WIN: Rect = { x: 4, y: 4, w: W - 8, h: H - 8 };
/** 一覧（左） */
const LIST = { x: 14, y: 46, w: 214, row: 32 };
const LIST_ROWS = 7;
/** くわしい ようす（右） */
const DETAIL: Rect = { x: 236, y: 40, w: W - 236 - 14, h: 258 };
const BACK_BTN: Rect = { x: W - 14 - 120, y: H - 52, w: 120, h: 40 };
const ACT_BTN: Rect = { x: W - 14 - 120 - 8 - 140, y: H - 52, w: 140, h: 40 };
const TAB_W = 104;
const TAB_H = 28;

const KIND_NAME: Record<QuestKind, string> = {
  fetch: 'あつめる', catch: 'つかまえる', battle: 'しょうぶ', deliver: 'とどける', explore: 'たんけん', time: 'じかん', chain: 'つづき', show: 'みせる',
};
const KIND_COLOR: Record<QuestKind, string> = {
  fetch: '#d8a048', catch: '#e86858', battle: '#c85878', deliver: '#58a868', explore: '#5888d8', time: '#8868c8', chain: '#a8a8b8', show: '#e8a038',
};

/** {player} {rival} を 名前に */
function fillNames(game: Game, text: string): string {
  return text.replace(/\{player\}/g, game.save.name).replace(/\{rival\}/g, game.save.rival);
}

/** マップの 名前（無い マップは id のまま） */
export function placeName(game: Game, mapId: string): string {
  return hasMap(mapId) ? fillNames(game, getMapDef(mapId).name) : mapId;
}

/** おれいの 文（「グッドカプセル×3、 1000えん」） */
export function rewardText(def: QuestDef): string {
  const r = def.reward;
  const parts = (r.items ?? []).map(([id, n]) => `${ITEMS[id]?.name ?? id}${n > 1 ? `×${n}` : ''}`);
  if (r.money) parts.push(`${r.money}えん`);
  return parts.join('、 ') || 'なし';
}

/** 幅に 入らない 文は 「…」で きる */
function fit(font: BitmapFont, text: string, w: number): string {
  if (font.measure(text) <= w) return text;
  let t = text;
  while (t.length > 1 && font.measure(`${t}…`) > w) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

/** 小さな しるし（一覧の 左・段の 左） */
function drawStatusIcon(ctx: CanvasRenderingContext2D, st: QuestStatus, x: number, y: number, frame: number): void {
  if (st === 'available') {
    fillRound(ctx, x, y, 14, 16, '#283048', 2);
    fillRound(ctx, x + 1, y + 1, 12, 14, '#f8d040', 1);
    ctx.fillStyle = '#283048';
    ctx.fillRect(x + 6, y + 3, 2, 7);
    ctx.fillRect(x + 6, y + 11, 2, 2);
  } else if (st === 'done') {
    // フィールドの ほうこくの しるしと おなじ 緑の「？」
    const on = Math.floor(frame / 20) % 2 === 0;
    fillRound(ctx, x, y, 14, 16, '#283048', 2);
    fillRound(ctx, x + 1, y + 1, 12, 14, on ? '#78d878' : '#58b858', 1);
    ctx.fillStyle = '#183018';
    QMARK.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (row[i] === '#') ctx.fillRect(x + 4 + i, y + 3 + j, 1, 1);
    });
  } else if (st === 'claimed') {
    drawCheck(ctx, x + 1, y + 3, '#7898c8');
  } else {
    fillRound(ctx, x + 2, y + 3, 10, 10, '#283048', 2);
    fillRound(ctx, x + 3, y + 4, 8, 8, '#58a0e8', 1);
  }
}

const QMARK = ['.####.', '##..##', '....##', '...##.', '..##..', '......', '..##..'];

/** チェックの しるし（12×10） */
function drawCheck(ctx: CanvasRenderingContext2D, x: number, y: number, color: string): void {
  ctx.fillStyle = color;
  const pts: [number, number][] = [[0, 5], [1, 6], [2, 7], [3, 8], [4, 7], [5, 6], [6, 5], [7, 4], [8, 3], [9, 2], [10, 1], [11, 0]];
  for (const [dx, dy] of pts) ctx.fillRect(x + dx, y + dy, 2, 2);
}

/** さいしょの 段で 行く ところ（見せる 段は 頼んだ 人の ところ） */
function firstWhere(def: QuestDef): string | null {
  const st = def.steps[0];
  if (!st) return null;
  return st.where ?? st.talk?.map ?? st.done?.visited ?? (st.done?.show && !def.giver.board ? def.giver.map : null);
}

/** 状態の 名前（一覧の 右・くわしい ようす） */
function statusLabel(st: QuestStatus): string {
  return st === 'available' ? 'うけられる' : st === 'active' ? 'うけている' : st === 'done' ? 'ほうこく' : st === 'claimed' ? 'おわった' : '';
}

/**
 * くわしい ようすを 描く: 題・種類・頼んだ 人・あらまし・段（おわった 段は チェック、いまの 段は ▶ と 数）・行く 場所・おれい。
 * board なら 頼んだ 人の かわりに「いらいばん」。
 */
function drawDetail(ctx: CanvasRenderingContext2D, game: Game, def: QuestDef, r: Rect): void {
  const f = game.font;
  const env = questEnv(game.save);
  const st = questStatus(def, env);
  const sv = game.save.quests?.[def.id];
  const x = r.x + 12;
  const w = r.w - 24;
  let y = r.y + 10;
  // 題と 種類
  const kind = KIND_NAME[def.kind];
  const kw = f.measure(kind) + 16;
  f.draw(ctx, fit(f, def.title, w - kw - 8), x, y, UI.accent, UI.shadow);
  fillRound(ctx, x + w - kw, y - 1, kw, 20, '#303040', 2);
  fillRound(ctx, x + w - kw + 1, y, kw - 2, 18, KIND_COLOR[def.kind], 1);
  f.drawCenter(ctx, kind, x + w - kw / 2, y + 1, UI.textLight, '#303040');
  y += 26;
  f.draw(ctx, def.giver.board ? 'いらいぬし' : 'たのんだ ひと', x, y, UI.dim);
  f.draw(ctx, fit(f, def.giver.name, w - 116), x + 116, y, UI.text, UI.shadow);
  y += 22;
  ctx.fillStyle = UI.fillShade;
  ctx.fillRect(x, y + 2, w, 1);
  y += 8;
  for (const line of wrapText(f, def.summary, w).slice(0, 3)) {
    f.draw(ctx, line, x, y, UI.text, UI.shadow);
    y += 20;
  }
  y += 6;
  // 段
  const shown = st === 'available' || st === 'locked' ? 0 : st === 'active' ? (sv?.step ?? 0) + 1 : def.steps.length;
  for (let i = 0; i < Math.min(shown, def.steps.length); i++) {
    const step = def.steps[i];
    const doneStep = st !== 'active' || i < (sv?.step ?? 0);
    let text = step.text;
    if (!doneStep) {
      const p = condProgress(step.done, env);
      if (p) text += `（${p[0]}/${p[1]}）`;
    }
    const lines = wrapText(f, text, w - 22);
    if (doneStep) drawCheck(ctx, x, y + 4, '#58a868');
    else drawCursor(ctx, x + 2, y, UI.accent);
    lines.slice(0, 2).forEach((l, k) => f.draw(ctx, l, x + 20, y + k * 20, doneStep ? UI.dim : UI.text, doneStep ? undefined : UI.shadow));
    y += 20 * Math.min(2, lines.length) + 2;
  }
  if (st === 'done') {
    const lines = wrapText(f, `→ ${def.giver.board ? 'いらいばんで' : `${def.giver.name}に`} ほうこく しよう`, w);
    lines.slice(0, 2).forEach((l, k) => f.draw(ctx, l, x, y + k * 20, '#2f8f4f', UI.shadow));
    y += 20 * Math.min(2, lines.length) + 2;
  }
  // 行く 場所・おれい（下に そろえる）
  const bottom = r.y + r.h - 10;
  // 受ける まえは さいしょの 段で 行く ところ（依頼板の 依頼は 板の 町では ない）
  const where = st === 'claimed' ? null : st === 'available' || st === 'locked' ? firstWhere(def) : questWhere(def, env);
  const rows: [string, string][] = [];
  if (where) rows.push(['いくところ', placeName(game, where)]);
  rows.push(['おれい', rewardText(def)]);
  if (def.repeat) rows.push(['くりかえし', def.repeat === 'daily' ? 'まいにち うけられる' : 'まいしゅう うけられる']);
  let ry = Math.max(y + 4, bottom - rows.length * 22);
  for (const [k, v] of rows) {
    f.draw(ctx, k, x, ry, UI.dim);
    f.draw(ctx, fit(f, v, w - 116), x + 116, ry, UI.text, UI.shadow);
    ry += 22;
  }
}

/** 一覧と くわしい ようすの 画面の 共通の ところ */
abstract class QuestListScene extends Scene {
  protected cursor = 0;
  protected scroller = new Scroller(LIST.row);

  constructor(game: Game) {
    super(game);
    this.overlay = true;
  }

  protected abstract items(): QuestDef[];
  protected abstract title(): string;
  protected abstract emptyText(): string;
  protected abstract close(): void;

  protected rowRect(k: number): Rect {
    return { x: LIST.x, y: LIST.y + k * LIST.row, w: LIST.w, h: LIST.row };
  }

  protected selected(): QuestDef | undefined {
    return this.items()[this.cursor];
  }

  /** 上下・タップ・ドラッグで 一覧を えらぶ（えらんでいる 行を もう 1 回 タップ → onConfirm） */
  protected updateList(onConfirm: () => void): void {
    const g = this.game;
    const inp = g.input;
    const list = this.items();
    const n = list.length;
    if (this.cursor >= n) this.cursor = Math.max(0, n - 1);
    const prev = this.cursor;
    if (n) {
      if (inp.repeat('down')) this.cursor = (this.cursor + 1) % n;
      if (inp.repeat('up')) this.cursor = (this.cursor + n - 1) % n;
    }
    if (prev !== this.cursor) {
      g.audio.sfx('cursor');
      if (this.cursor < this.scroller.index) this.scroller.index = this.cursor;
      if (this.cursor >= this.scroller.index + LIST_ROWS) this.scroller.index = this.cursor - LIST_ROWS + 1;
    }
    this.scroller.setRows(n, LIST_ROWS);
    const top = this.scroller.index;
    const drag = (d: Parameters<Scroller['drag']>[0]) => this.scroller.drag(d);
    g.hits.add('q:list', { x: LIST.x, y: LIST.y, w: LIST.w, h: LIST.row * LIST_ROWS }, { drag, highlight: false });
    for (let k = 0; k < LIST_ROWS && top + k < n; k++) {
      const i = top + k;
      g.hits.add(`q:row:${k}`, this.rowRect(k), {
        tap: () => selectOrConfirm(g, i, this.cursor, (j) => { this.cursor = j; }, () => onConfirm()),
        drag,
      });
    }
    this.scroller.update();
  }

  protected renderBase(ctx: CanvasRenderingContext2D, statusOf: (d: QuestDef) => QuestStatus): void {
    const g = this.game;
    const f = g.font;
    drawWindow(ctx, WIN.x, WIN.y, WIN.w, WIN.h);
    f.draw(ctx, this.title(), 24, 16, UI.text, UI.shadow);
    const list = this.items();
    // 一覧
    ctx.fillStyle = '#e8ecf4';
    ctx.fillRect(LIST.x - 2, LIST.y - 4, LIST.w + 4, LIST.row * LIST_ROWS + 8);
    const first = Math.floor(this.scroller.pos / LIST.row);
    const off = Math.round(this.scroller.pos - first * LIST.row);
    ctx.save();
    ctx.beginPath();
    ctx.rect(LIST.x - 2, LIST.y - 2, LIST.w + 4, LIST.row * LIST_ROWS + 4);
    ctx.clip();
    for (let k = 0; k <= LIST_ROWS && first + k < list.length; k++) {
      const i = first + k;
      const d = list[i];
      const ry = LIST.y + k * LIST.row - off;
      if (i === this.cursor) {
        fillRound(ctx, LIST.x, ry + 1, LIST.w, LIST.row - 2, '#283048', 2);
        fillRound(ctx, LIST.x + 1, ry + 2, LIST.w - 2, LIST.row - 4, '#fff8d8', 1);
      }
      drawStatusIcon(ctx, statusOf(d), LIST.x + 8, ry + 8, g.frame);
      f.draw(ctx, fit(f, d.title, LIST.w - 40), LIST.x + 30, ry + 8, UI.text, UI.shadow);
    }
    ctx.restore();
    if (list.length > LIST_ROWS) {
      const total = LIST.row * LIST_ROWS;
      const th = Math.max(16, Math.round((total * LIST_ROWS) / list.length));
      const ty = LIST.y + Math.round(((total - th) * this.scroller.pos) / Math.max(1, this.scroller.max));
      ctx.fillStyle = '#b8c0d8';
      ctx.fillRect(LIST.x + LIST.w + 1, ty, 3, th);
    }
    // くわしい ようす
    fillRound(ctx, DETAIL.x, DETAIL.y, DETAIL.w, DETAIL.h, '#c8d0e4', 2);
    fillRound(ctx, DETAIL.x + 1, DETAIL.y + 1, DETAIL.w - 2, DETAIL.h - 2, UI.fill, 1);
    const sel = this.selected();
    if (sel) drawDetail(ctx, g, sel, DETAIL);
    else {
      wrapText(f, this.emptyText(), DETAIL.w - 40).forEach((l, k) => f.draw(ctx, l, DETAIL.x + 20, DETAIL.y + 24 + k * 22, UI.dim));
    }
  }
}

// ------------------------------------------------------------ いらいの きろく（メニュー）
type LogTab = 'open' | 'closed';

export class QuestLogScene extends QuestListScene {
  private tab: LogTab = 'open';

  constructor(game: Game, private defs: readonly QuestDef[]) {
    super(game);
  }

  /** 受けている・おわった（ほうこく まち）は 「うけている」、ほうこく した ものは 「おわった」 */
  protected items(): QuestDef[] {
    const env = questEnv(this.game.save);
    const st = (d: QuestDef) => questStatus(d, env);
    if (this.tab === 'open') {
      const open = this.defs.filter((d) => st(d) === 'active' || st(d) === 'done');
      // ほうこく できる ものを 先に
      return [...open.filter((d) => st(d) === 'done'), ...open.filter((d) => st(d) === 'active')];
    }
    return this.defs.filter((d) => this.game.save.quests?.[d.id]?.state === 'claimed');
  }

  protected title(): string {
    return 'いらいの きろく';
  }

  protected emptyText(): string {
    return this.tab === 'open'
      ? 'いま うけている いらいは ない。 まちの ひとの あたまの うえの 「！」や いらいばんを さがして みよう。'
      : 'まだ おわった いらいは ない。';
  }

  protected close(): void {
    const g = this.game;
    g.audio.sfx('cancel');
    if (g.scenes.top === this) g.scenes.pop();
  }

  private tabRect(i: number): Rect {
    return { x: W - 18 - (2 - i) * (TAB_W + 6), y: 10, w: TAB_W, h: TAB_H };
  }

  private setTab(t: LogTab): void {
    if (this.tab === t) return;
    this.tab = t;
    this.cursor = 0;
    this.scroller.index = 0;
    this.game.audio.sfx('cursor');
  }

  update(): void {
    const g = this.game;
    const inp = g.input;
    if (inp.pressed('b') || inp.pressed('start')) { this.close(); return; }
    if (inp.repeat('left') || inp.repeat('right')) this.setTab(this.tab === 'open' ? 'closed' : 'open');
    g.hits.add('q:win', WIN, { highlight: false, tap: () => undefined });
    g.hits.add('q:tab0', this.tabRect(0), { tap: () => this.setTab('open') });
    g.hits.add('q:tab1', this.tabRect(1), { tap: () => this.setTab('closed') });
    g.hits.add('q:back', BACK_BTN, { tap: () => this.close() });
    this.updateList(() => undefined);
    g.hits.dispatch(inp, () => this.close());
  }

  render(ctx: CanvasRenderingContext2D): void {
    const env = questEnv(this.game.save);
    this.renderBase(ctx, (d) => questStatus(d, env));
    const f = this.game.font;
    (['open', 'closed'] as LogTab[]).forEach((t, i) => {
      const r = this.tabRect(i);
      const on = this.tab === t;
      fillRound(ctx, r.x, r.y, r.w, r.h, UI.frameOuter, 2);
      fillRound(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, on ? '#3878d8' : UI.fillShade, 1);
      f.drawCenter(ctx, t === 'open' ? 'うけている' : 'おわった', r.x + r.w / 2, r.y + 5, on ? UI.textLight : UI.dim, on ? '#203060' : undefined);
    });
    const counts = this.counts();
    f.draw(ctx, `うけている ${counts.open}けん ・ おわった ${counts.closed}けん`, 24, H - 40, UI.dim);
    // きょうの 大量発生（ミハテの 旅だけ。docs/v2/FEATURES.md §8）
    const ob = this.game.save.campaign === 'mihate' ? outbreakNames(this.game.save) : [];
    if (ob.length) {
      // 2 か所なら 3 びょうごとに かわりばんこ
      const o = ob[Math.floor(this.game.frame / 180) % ob.length];
      f.draw(ctx, fit(f, `うわさ: ${o.place}に ${o.name}が たくさん`, BACK_BTN.x - 32), 24, H - 62, '#e8a038');
    }
    drawButton(ctx, f, 'もどる', BACK_BTN);
  }

  private counts(): { open: number; closed: number } {
    const all = this.game.save.quests ?? {};
    const ids = new Set(this.defs.map((d) => d.id));
    let open = 0;
    let closed = 0;
    for (const [id, q] of Object.entries(all)) {
      if (!ids.has(id)) continue;
      if (q.state === 'claimed') closed++;
      else open++;
    }
    return { open, closed };
  }
}

// ------------------------------------------------------------ 依頼板
export interface BoardPick {
  id: string;
  action: 'accept' | 'show' | 'report';
}

export class QuestBoardScene extends QuestListScene {
  private name: string;

  constructor(game: Game, private board: string, private defs: readonly QuestDef[], private onPick: (p: BoardPick | null) => void) {
    super(game);
    this.name = defs.find((d) => d.giver.board === board)?.giver.name ?? 'いらいばん';
    // ほうこく できる もの → 受けられる もの の 順に カーソルを おく
    const list = this.items();
    const env = questEnv(game.save);
    const k = list.findIndex((d) => questStatus(d, env) === 'done');
    this.cursor = Math.max(0, k >= 0 ? k : list.findIndex((d) => questStatus(d, env) === 'available'));
  }

  protected items(): QuestDef[] {
    return boardQuests(this.defs, questEnv(this.game.save), this.board);
  }

  protected title(): string {
    return this.name;
  }

  protected emptyText(): string {
    return 'いまは はりだされて いる いらいが ない。 また あとで みに こよう。';
  }

  protected close(): void {
    this.finish(null);
  }

  private finish(p: BoardPick | null): void {
    const g = this.game;
    if (!p) g.audio.sfx('cancel');
    if (g.scenes.top === this) g.scenes.pop();
    this.onPick(p);
  }

  /** えらんでいる 依頼で できる こと（ボタンの 名前） */
  private action(): { label: string; pick: BoardPick | null } {
    const d = this.selected();
    if (!d) return { label: '', pick: null };
    const env = questEnv(this.game.save);
    const st = questStatus(d, env);
    if (st === 'available') return { label: 'うける', pick: { id: d.id, action: 'accept' } };
    if (st === 'done') return { label: 'ほうこくする', pick: { id: d.id, action: 'report' } };
    if (st === 'active' && currentStep(d, env)?.done?.show) return { label: 'みせる', pick: { id: d.id, action: 'show' } };
    return { label: 'うけている', pick: null };
  }

  private act(): void {
    const a = this.action();
    if (!a.pick) { this.game.audio.sfx('bump'); return; }
    this.game.audio.sfx('confirm');
    this.finish(a.pick);
  }

  update(): void {
    const g = this.game;
    const inp = g.input;
    if (inp.pressed('b') || inp.pressed('start')) { this.close(); return; }
    if (inp.pressed('a')) { this.act(); return; }
    g.hits.add('q:win', WIN, { highlight: false, tap: () => undefined });
    g.hits.add('q:back', BACK_BTN, { tap: () => this.close() });
    if (this.selected()) g.hits.add('q:act', ACT_BTN, { tap: () => this.act() });
    this.updateList(() => this.act());
    g.hits.dispatch(inp, () => this.close());
  }

  render(ctx: CanvasRenderingContext2D): void {
    const env = questEnv(this.game.save);
    this.renderBase(ctx, (d) => questStatus(d, env));
    const f = this.game.font;
    const sel = this.selected();
    if (sel) {
      const st = questStatus(sel, env);
      f.drawRight(ctx, statusLabel(st), W - 24, 16, st === 'done' ? '#2f8f4f' : st === 'available' ? UI.accent : UI.dim, UI.shadow);
      const a = this.action();
      if (a.pick) drawButton(ctx, f, a.label, ACT_BTN, Math.floor(this.game.frame / 30) % 2 === 0);
      else {
        fillRound(ctx, ACT_BTN.x, ACT_BTN.y, ACT_BTN.w, ACT_BTN.h, '#b8bcc8', 2);
        fillRound(ctx, ACT_BTN.x + 2, ACT_BTN.y + 2, ACT_BTN.w - 4, ACT_BTN.h - 4, '#dcdee4', 1);
        f.drawCenter(ctx, a.label, ACT_BTN.x + ACT_BTN.w / 2, ACT_BTN.y + 11, UI.dim);
      }
    }
    f.draw(ctx, 'A: えらぶ   B: とじる', 24, H - 40, UI.dim);
    drawButton(ctx, f, 'もどる', BACK_BTN);
  }
}
