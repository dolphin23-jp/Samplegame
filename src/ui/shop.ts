/**
 * よろずや（かう・うる）。フィールドの上に重ねて出す。
 * かう: 品物 → 数（上下で ±1、左右で ±10）→ たしかめて 払う。カプセルを 10 こ以上 まとめて買うと 1 こ おまけ。
 * うる: ポケット（◁ ▷）→ 道具 → 数。値段は 買う値段の半分。値段 0 の道具と だいじなものは うれない。
 * どの操作もタップでできる（数は −10 −1 ＋1 ＋10 のボタン、品物は行をタップで えらび もう一度タップで けってい）。
 * 一覧は ドラッグで スクロール。
 */
import { Scroller, type DragInfo, type Rect } from '../engine/hits';
import { Scene, type Game } from '../engine/scene';
import { W } from '../engine/screen';
import { ITEMS } from '../data/items';
import type { ItemPocket } from '../data/schema';
import { addItem, addMoney, ITEM_MAX, itemCount, pocketItems, removeItem } from '../game/state';
import { buyPrice, difficultyOf } from '../game/difficulty';
import { ChoiceScene } from './choice';
import { MessageScene, MSG_BOX } from './message';
import { drawCursor, drawWindow, MENU_ROW, selectOrConfirm, UI } from './window';

const ROW_H = MENU_ROW;

/** うるときに えらべる ポケット（だいじなものは うれない） */
const SELL_POCKETS: { id: ItemPocket; name: string }[] = [
  { id: 'medicine', name: 'くすり' }, { id: 'balls', name: 'カプセル' }, { id: 'battle', name: 'せんとう' },
  { id: 'held', name: 'もちもの' }, { id: 'berries', name: 'きのみ' }, { id: 'evolution', name: 'しんか' },
  { id: 'tm', name: 'わざのまきもの' },
];

const MONEY_WIN = { x: 4, y: 4, w: 224, h: 40 };
const OWN_WIN = { x: 4, y: 48, w: 224, h: 40 };
const LIST_WIN = { x: 232, y: 4, w: W - 236, h: MSG_BOX.y - 8 };
const POCKET_ROW = { y: 10, h: 30 };
/** 行が多いときに一覧の下に出す ページ送り */
const PAGER_W = 92;
const QTY_WIN = { x: 4, y: 92, w: 224, h: 190 };
const QTY_BTNS = [
  { d: -10, label: '－10', x: 10 }, { d: -1, label: '－1', x: 62 }, { d: 1, label: '＋1', x: 114 }, { d: 10, label: '＋10', x: 166 },
] as const;
const QTY_BTN = { y: 170, w: 48, h: 36 };
const QTY_OK = { x: 14, y: 238, w: 100, h: 36 };
const QTY_NO = { x: 118, y: 238, w: 100, h: 36 };

type Mode = 'top' | 'buy' | 'sell';
interface Qty { item: string; n: number; max: number; unit: number; sell: boolean }
interface Row { id: string; count: number }

function button(ctx: CanvasRenderingContext2D, game: Game, label: string, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = UI.frameOuter;
  ctx.fillRect(x + 1, y, w - 2, h);
  ctx.fillRect(x, y + 1, w, h - 2);
  ctx.fillStyle = UI.fill;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = UI.fillShade;
  ctx.fillRect(x + 2, y + h - 5, w - 4, 3);
  game.font.drawCenter(ctx, label, x + w / 2, y + Math.round((h - 18) / 2), UI.text, UI.shadow);
}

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

export class ShopScene extends Scene {
  private stock: string[];
  private mode: Mode = 'top';
  private cursor = 0;
  /** 一覧の スクロール（top = いちばん上の行） */
  private scroller = new Scroller(ROW_H);
  private pocket = 0;
  private qty: Qty | null = null;

  private get top(): number {
    return this.scroller.index;
  }

  private set top(v: number) {
    this.scroller.index = v;
  }

  constructor(game: Game, stock: string[], private onClose?: () => void) {
    super(game);
    this.overlay = true;
    this.stock = stock.filter((id) => ITEMS[id]);
  }

  enter(): void {
    this.askTop('いらっしゃいませ！ なにを しますか？');
  }

  // ------------------------------------------------------------ 流れ
  private askTop(text: string): void {
    const g = this.game;
    this.mode = 'top';
    this.qty = null;
    g.scenes.push(new ChoiceScene(g, text, ['かう', 'うる', 'やめる'], (i) => {
      if (i === 0) this.open('buy');
      else if (i === 1) this.openSell();
      else this.leave();
    }));
  }

  private open(mode: 'buy' | 'sell'): void {
    this.mode = mode;
    this.cursor = 0;
    this.top = 0;
  }

  private openSell(): void {
    const pockets = this.sellPockets();
    if (!pockets.length) {
      this.say('うれる ものを もっていない みたいですね。', () => this.askTop('ほかに なにか ごようは ありますか？'));
      return;
    }
    this.pocket = Math.min(this.pocket, pockets.length - 1);
    this.open('sell');
  }

  private leave(): void {
    const g = this.game;
    this.say('ありがとう ございました！\nまた おこしくださいませ！', () => {
      if (g.scenes.top === this) g.scenes.pop();
      this.onClose?.();
    });
  }

  private backToTop(): void {
    this.game.audio.sfx('cancel');
    this.askTop('ほかに なにか ごようは ありますか？');
  }

  private say(text: string, onDone?: () => void): void {
    this.game.scenes.push(new MessageScene(this.game, text, onDone));
  }

  /** 道具が 1 つ以上ある ポケット */
  private sellPockets(): { id: ItemPocket; name: string }[] {
    return SELL_POCKETS.filter((p) => pocketItems(this.game.save, p.id).length > 0);
  }

  /** いまの一覧の品物（このあとに「やめる」の行が続く） */
  private rows(): Row[] {
    if (this.mode === 'buy') return this.stock.map((id) => ({ id, count: itemCount(this.game.save, id) }));
    const p = this.sellPockets()[this.pocket];
    return p ? pocketItems(this.game.save, p.id) : [];
  }

  private listTop(): number {
    return LIST_WIN.y + (this.mode === 'sell' ? POCKET_ROW.y + POCKET_ROW.h + 10 : 14);
  }

  /** 1 画面に出す行の数（ページ送りが要るときは 1 行ぶん あける） */
  private visibleRows(n: number): number {
    const all = Math.floor((LIST_WIN.y + LIST_WIN.h - 8 - this.listTop()) / ROW_H);
    return n > all ? all - 1 : all;
  }

  /** k 行目の文字の y */
  private rowY(k: number): number {
    return this.listTop() + k * ROW_H + 6;
  }

  private rowRect(k: number): Rect {
    return { x: LIST_WIN.x + 6, y: this.listTop() + k * ROW_H, w: LIST_WIN.w - 12, h: ROW_H };
  }

  private sellPrice(id: string): number {
    const it = ITEMS[id];
    return it.pocket === 'key' ? 0 : Math.floor(it.price / 2);
  }

  private setPocket(d: number): void {
    const pockets = this.sellPockets();
    if (pockets.length < 2) return;
    this.pocket = (this.pocket + d + pockets.length) % pockets.length;
    this.cursor = 0;
    this.top = 0;
    this.game.audio.sfx('cursor');
  }

  /** 品物をえらんだ */
  private pick(id: string): void {
    const s = this.game.save;
    const it = ITEMS[id];
    if (this.mode === 'buy') {
      const owned = itemCount(s, id);
      const room = it.pocket === 'key' ? 1 - Math.min(1, owned) : ITEM_MAX - owned;
      const price = buyPrice(it, difficultyOf(s.settings));
      const afford = price > 0 ? Math.floor(s.money / price) : 99;
      if (room <= 0) { this.say(`${it.name}は もう これいじょう もてません。`); return; }
      if (afford <= 0) { this.say('おかねが たりない みたいですね……'); return; }
      this.qty = { item: id, n: 1, max: Math.min(99, room, afford), unit: price, sell: false };
    } else {
      const price = this.sellPrice(id);
      if (price <= 0) { this.say(`${it.name}は かいとれません。`); return; }
      this.qty = { item: id, n: 1, max: Math.min(99, itemCount(s, id)), unit: price, sell: true };
    }
  }

  private changeQty(d: number): void {
    const q = this.qty!;
    let n = q.n + d;
    // ±1 は はしで ひとまわり、±10 は はしで とまる
    if (Math.abs(d) === 1) n = n < 1 ? q.max : n > q.max ? 1 : n;
    else n = Math.max(1, Math.min(q.max, n));
    if (n !== q.n) { q.n = n; this.game.audio.sfx('cursor'); }
  }

  /** 数を決めたら、たしかめてから 売り買いする */
  private confirmQty(): void {
    const g = this.game;
    const s = g.save;
    const q = this.qty!;
    const it = ITEMS[q.item];
    const total = q.n * q.unit;
    g.audio.sfx('confirm');
    const text = q.sell
      ? `${it.name}を ${q.n}こ ですね。\n${total}リンで かいとります。 よろしいですか？`
      : `${it.name}を ${q.n}こ ですね。\nぜんぶで ${total}リンに なります。 よろしいですか？`;
    g.scenes.push(new ChoiceScene(g, text, ['はい', 'いいえ'], (i) => {
      this.qty = null;
      if (i !== 0) return;
      if (q.sell) {
        if (!removeItem(s, q.item, q.n)) return;
        addMoney(s, total);
        g.audio.sfx('buy');
        this.say(`${it.name}を わたして ${total}リン うけとった！`, () => {
          // ポケットが空になったら つぎの ポケットへ。うる物が なくなったら はじめに もどる
          const pockets = this.sellPockets();
          if (!pockets.length) { this.askTop('ほかに なにか ごようは ありますか？'); return; }
          this.pocket = Math.min(this.pocket, pockets.length - 1);
          this.cursor = Math.min(this.cursor, this.rows().length);
        });
        return;
      }
      if (s.money < total) { this.say('おかねが たりない みたいですね……'); return; }
      addMoney(s, -total);
      addItem(s, q.item, q.n);
      g.audio.sfx('buy');
      this.say('まいど ありがとう ございます！', () => {
        if (q.item !== 'capsule' || q.n < 10 || itemCount(s, 'capsule') >= ITEM_MAX) return;
        addItem(s, 'capsule', 1);
        this.say('おまけに カプセルを 1こ どうぞ！');
      });
    }));
  }

  // ------------------------------------------------------------ 入力
  update(): void {
    if (this.mode === 'top') return;
    if (this.qty) this.updateQty();
    else this.updateList();
  }

  private updateList(): void {
    const g = this.game;
    const inp = g.input;
    const rows = this.rows();
    const n = rows.length + 1; // さいごに「やめる」
    const vis = this.visibleRows(n);
    const prev = this.cursor;
    if (inp.repeat('down')) this.cursor = (this.cursor + 1) % n;
    if (inp.repeat('up')) this.cursor = (this.cursor + n - 1) % n;
    if (prev !== this.cursor) g.audio.sfx('cursor');
    if (this.mode === 'sell') {
      if (inp.repeat('right')) this.setPocket(1);
      else if (inp.repeat('left')) this.setPocket(-1);
    }
    if (inp.pressed('b')) { this.backToTop(); return; }
    let chosen = inp.pressed('a') ? this.cursor : -1;
    let leave = false;
    this.scroller.setRows(n, vis);
    // キーで動かしたら カーソルが見えるように並びをずらす
    if (prev !== this.cursor) {
      if (this.cursor < this.top) this.top = this.cursor;
      if (this.cursor >= this.top + vis) this.top = this.cursor - vis + 1;
    }
    const hits = g.hits;
    // お金の窓・説明の欄は タップしても なにもしない。それ いがいの 窓の外は もどる
    hits.add('shop:info', { x: 0, y: 0, w: MONEY_WIN.x + MONEY_WIN.w, h: OWN_WIN.y + OWN_WIN.h });
    hits.add('shop:msg', MSG_BOX);
    const drag = (d: DragInfo) => this.scroller.drag(d);
    hits.add('shop:list', LIST_WIN, { drag });
    for (let k = 0; k < vis && this.top + k < n; k++) {
      const i = this.top + k;
      hits.add(`shop:row:${k}`, this.rowRect(k), {
        tap: () => selectOrConfirm(g, i, this.cursor, (j) => { this.cursor = j; }, (j) => { chosen = j; }),
        drag,
      });
    }
    if (n > vis) {
      const py = this.rowY(vis) - 8;
      const right = LIST_WIN.x + LIST_WIN.w - 12;
      hits.add('shop:prev', { x: right - PAGER_W * 2 - 6, y: py, w: PAGER_W, h: ROW_H }, {
        tap: () => { this.top = Math.max(0, this.top - vis); this.cursor = this.top; g.audio.sfx('cursor'); },
      });
      hits.add('shop:next', { x: right - PAGER_W, y: py, w: PAGER_W, h: ROW_H }, {
        tap: () => { this.top = this.top + vis; this.cursor = Math.min(n - 1, this.top); g.audio.sfx('cursor'); },
      });
    }
    if (this.mode === 'sell') {
      const py = LIST_WIN.y + POCKET_ROW.y;
      hits.add('shop:pl', { x: LIST_WIN.x + 6, y: py, w: 64, h: POCKET_ROW.h }, { tap: () => this.setPocket(-1) });
      hits.add('shop:pr', { x: LIST_WIN.x + LIST_WIN.w - 70, y: py, w: 64, h: POCKET_ROW.h }, { tap: () => this.setPocket(1) });
    }
    hits.dispatch(inp, () => { leave = true; });
    this.scroller.update();
    if (this.scroller.moving) this.cursor = Math.max(this.top, Math.min(this.top + vis - 1, this.cursor, n - 1));
    if (leave) { this.backToTop(); return; }
    if (chosen < 0) return;
    if (chosen >= rows.length) { this.backToTop(); return; }
    g.audio.sfx('confirm');
    this.pick(rows[chosen].id);
  }

  private updateQty(): void {
    const g = this.game;
    const inp = g.input;
    if (inp.repeat('up')) this.changeQty(1);
    if (inp.repeat('down')) this.changeQty(-1);
    if (inp.repeat('right')) this.changeQty(10);
    if (inp.repeat('left')) this.changeQty(-10);
    if (inp.pressed('b')) { g.audio.sfx('cancel'); this.qty = null; return; }
    if (inp.pressed('a')) { this.confirmQty(); return; }
    const hits = g.hits;
    let relist = false;
    for (const b of QTY_BTNS) {
      hits.add(`shop:q${b.d}`, { x: QTY_WIN.x + b.x, y: QTY_BTN.y, w: QTY_BTN.w, h: QTY_BTN.h }, { tap: () => this.changeQty(b.d) });
    }
    hits.add('shop:qok', QTY_OK, { tap: () => this.confirmQty() });
    hits.add('shop:qno', QTY_NO, { tap: () => { g.audio.sfx('cancel'); this.qty = null; } });
    // 一覧をタップしたら、数の窓を閉じて そのまま一覧で えらびなおす
    hits.add('shop:qlist', LIST_WIN, { tap: () => { this.qty = null; relist = true; }, highlight: false });
    hits.dispatch(inp);
    if (relist) g.audio.sfx('cancel');
  }

  // ------------------------------------------------------------ 描画
  render(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const f = g.font;
    const s = g.save;
    drawWindow(ctx, MONEY_WIN.x, MONEY_WIN.y, MONEY_WIN.w, MONEY_WIN.h);
    f.draw(ctx, 'おかね', MONEY_WIN.x + 16, MONEY_WIN.y + 12, UI.text, UI.shadow);
    f.drawRight(ctx, `${s.money}リン`, MONEY_WIN.x + MONEY_WIN.w - 16, MONEY_WIN.y + 12, UI.text, UI.shadow);
    if (this.mode === 'top') return;

    const rows = this.rows();
    const id = this.qty?.item ?? rows[this.cursor]?.id;
    drawWindow(ctx, OWN_WIN.x, OWN_WIN.y, OWN_WIN.w, OWN_WIN.h);
    f.draw(ctx, 'もっている かず', OWN_WIN.x + 16, OWN_WIN.y + 12, UI.text, UI.shadow);
    f.drawRight(ctx, id ? String(itemCount(s, id)) : '−', OWN_WIN.x + OWN_WIN.w - 16, OWN_WIN.y + 12, UI.text, UI.shadow);

    this.renderList(ctx, rows);

    // 説明
    drawWindow(ctx, MSG_BOX.x, MSG_BOX.y, MSG_BOX.w, MSG_BOX.h);
    const desc = id ? ITEMS[id].desc : this.mode === 'buy' ? 'かいものを おわります。' : 'うるのを おわります。';
    f.wrap(desc, MSG_BOX.w - 40).slice(0, 2).forEach((l, i) => f.draw(ctx, l, MSG_BOX.x + 20, MSG_BOX.y + 15 + i * 24, UI.text, UI.shadow));

    if (this.qty) this.renderQty(ctx, this.qty);
  }

  private renderList(ctx: CanvasRenderingContext2D, rows: Row[]): void {
    const g = this.game;
    const f = g.font;
    const { x, y, w, h } = LIST_WIN;
    drawWindow(ctx, x, y, w, h);
    if (this.mode === 'sell') {
      const pockets = this.sellPockets();
      const py = y + POCKET_ROW.y;
      ctx.fillStyle = '#dce4f4';
      ctx.fillRect(x + 8, py, w - 16, POCKET_ROW.h);
      if (pockets.length > 1) {
        tri(ctx, x + 30, py + 9, 'l', UI.accent);
        tri(ctx, x + w - 36, py + 9, 'r', UI.accent);
      }
      f.drawCenter(ctx, pockets[this.pocket]?.name ?? '', x + w / 2, py + 7, UI.text, UI.shadow);
    }
    const n = rows.length + 1;
    const vis = this.visibleRows(n);
    // ドラッグ中は ドット単位で ずらして描く（窓の中だけ）
    const first = Math.floor(this.scroller.pos / ROW_H);
    const off = Math.round(this.scroller.pos - first * ROW_H);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 4, this.listTop() - 2, w - 8, vis * ROW_H + 4);
    ctx.clip();
    for (let k = 0; k <= vis && first + k < n; k++) {
      const i = first + k;
      const ry = this.rowY(k) - off;
      if (i === this.cursor) {
        ctx.fillStyle = this.qty ? '#eceff4' : '#e4ecf8';
        ctx.fillRect(x + 8, ry - 5, w - 16, ROW_H - 2);
        drawCursor(ctx, x + 14, ry, this.qty ? UI.dim : UI.text);
      }
      if (i >= rows.length) { f.draw(ctx, 'やめる', x + 30, ry, UI.text, UI.shadow); continue; }
      const it = ITEMS[rows[i].id];
      f.draw(ctx, it.name, x + 30, ry, UI.text, UI.shadow);
      if (this.mode === 'buy') {
        f.drawRight(ctx, `${buyPrice(it, difficultyOf(this.game.save.settings))}リン`, x + w - 24, ry, UI.text, UI.shadow);
      } else {
        const price = this.sellPrice(it.id);
        f.drawRight(ctx, `×${rows[i].count}`, x + w - 132, ry, UI.text, UI.shadow);
        f.drawRight(ctx, price > 0 ? `${price}リン` : 'うれない', x + w - 24, ry, price > 0 ? UI.text : UI.dim, price > 0 ? UI.shadow : undefined);
      }
    }
    ctx.restore();
    if (n > vis) {
      const py = this.rowY(vis) - 8;
      const right = x + w - 12;
      button(ctx, g, '▲まえ', right - PAGER_W * 2 - 6, py, PAGER_W, ROW_H);
      button(ctx, g, '▼つぎ', right - PAGER_W, py, PAGER_W, ROW_H);
      f.draw(ctx, `${Math.floor(this.top / vis) + 1}/${Math.ceil(n / vis)}`, x + 30, py + 7, UI.dim);
    }
  }

  private renderQty(ctx: CanvasRenderingContext2D, q: Qty): void {
    const g = this.game;
    const f = g.font;
    const { x, y, w, h } = QTY_WIN;
    drawWindow(ctx, x, y, w, h);
    f.draw(ctx, ITEMS[q.item].name, x + 16, y + 12, UI.text, UI.shadow);
    // 数（大きく）と、上下で かえられる しるし
    const num = `×${String(q.n).padStart(2, '0')}`;
    f.drawScaled(ctx, num, Math.round(x + w / 2 - f.measure(num)), y + 34, 2, UI.text, UI.shadow);
    tri(ctx, x + 24, y + 42, 'u', UI.accent);
    tri(ctx, x + 24, y + 58, 'd', UI.accent);
    for (const b of QTY_BTNS) button(ctx, g, b.label, x + b.x, QTY_BTN.y, QTY_BTN.w, QTY_BTN.h);
    f.draw(ctx, q.sell ? 'うりね' : 'ごうけい', x + 16, 216, UI.dim);
    f.drawRight(ctx, `${q.n * q.unit}リン`, x + w - 16, 216, UI.text, UI.shadow);
    button(ctx, g, 'けってい', QTY_OK.x, QTY_OK.y, QTY_OK.w, QTY_OK.h);
    button(ctx, g, 'やめる', QTY_NO.x, QTY_NO.y, QTY_NO.w, QTY_NO.h);
  }
}
