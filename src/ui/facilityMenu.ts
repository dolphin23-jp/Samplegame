/**
 * バトル施設（かざしるべの やかた）の 画面。
 *  - TeamSelectScene: 手持ちから 3 匹（ダブルは 4 匹）を えらぶ（えらんだ じゅんに 1・2・3…。1 ばんめが さいしょに でる。ダブルは 1・2 ばんめ）。
 *    だめな 理由（ひんし・でられない・おなじ しゅるい・おなじ もちもの）は 枠に 出す。長押しで つよさを みる
 *  - ExchangeScene: BP と 道具の こうかん（もちもの・きたえる・まきもの の 3 つの たな）
 *  - RecordScene: きろくの いたの 中身（シングルと ダブルを ならべる。BP は ひとつ）
 * どれも タップだけ・ボタンだけの どちらでも うごかせる。
 */
import { Scroller, type DragInfo, type Rect } from '../engine/hits';
import { Scene, type Game } from '../engine/scene';
import { W } from '../engine/screen';
import { FACILITY_EXCHANGE, FACILITY_NAME } from '../data/facility';
import { ITEMS } from '../data/items';
import { spriteOf } from '../data/forms';
import {
  canAdd, FACILITY_FORMATS, FACILITY_RULES, facilitySymbol, FORMAT_NAME, getFacility, recordOf, RULESET_NAME, rulesName, spendPoints,
  type FacilityRules, type FacilityRuleset, type TeamIssue,
} from '../game/facility';
import { displayName, type Monster } from '../game/monster';
import { ribbonSummary } from '../game/ribbons';
import { addItem, ITEM_MAX, itemCount } from '../game/state';
import { BattleTeamsScene } from './battleTeams';
import { ChoiceScene } from './choice';
import { MessageScene, MSG_BOX } from './message';
import { drawBadge, drawButton, drawMenuBg, drawMonSprite, fillRound, SummaryScene } from './summary';
import { drawFacilitySymbol } from './trainerCard';
import { drawCursor, drawWindow, MENU_ROW, selectOrConfirm, UI } from './window';

// ============================================================ 3 匹（ダブルは 4 匹）を えらぶ

const ISSUE_TEXT: Record<Exclude<TeamIssue, 'size'>, string> = {
  fainted: 'ひんし', banned: 'でられない', outside: 'でられない', dupSpecies: 'おなじ しゅるい', dupItem: 'おなじ もちもの',
};
const ISSUE_NOTE = (why: TeamIssue, n: number): string => ({
  fainted: 'ひんしの モンスターは でられません。',
  banned: 'この モンスターは ちからが つよすぎて やかたの しょうぶには でられません。',
  outside: 'この ルールに でられるのは ミハテの モンスター だけです。',
  dupSpecies: 'おなじ しゅるいの モンスターは 1ぴき までです。',
  dupItem: 'おなじ もちものを もった モンスターは 1ぴき までです。',
  size: `えらべるのは ${n}ひき までです。 はずす ときは もう いちど タップ。`,
})[why];

function cardRect(i: number): Rect {
  return { x: 6 + (i % 2) * 316, y: 6 + Math.floor(i / 2) * 92, w: 312, h: 88 };
}
const TS_BOTTOM: Rect = { x: 6, y: 286, w: W - 12, h: 68 };
const TS_TEAM: Rect = { x: W - 12 - 104 - 112 - 96, y: 302, w: 90, h: 38 };
const TS_OK: Rect = { x: W - 12 - 104 - 112, y: 302, w: 104, h: 38 };
const TS_BACK: Rect = { x: W - 12 - 104, y: 302, w: 104, h: 38 };

export class TeamSelectScene extends Scene {
  private picked: number[] = [];
  /** 0〜5: 枠、6: けってい、7: もどる */
  private cursor = 0;
  private note = '';
  private t = 0;

  constructor(game: Game, private onDone: (picked: Monster[] | null) => void, private rules: FacilityRules = FACILITY_RULES.single, private pool?: Monster[]) {
    super(game);
  }

  private get party(): Monster[] {
    return this.pool ?? this.game.save.party;
  }

  private team(): Monster[] {
    return this.picked.map((i) => this.party[i]);
  }

  /** この 枠を 足せない 理由（もう えらんでいる 枠は null） */
  private issue(i: number): TeamIssue | null {
    if (this.picked.includes(i)) return null;
    return canAdd(this.team(), this.party[i], this.rules);
  }

  private ready(): boolean {
    return this.picked.length === this.rules.teamSize;
  }

  private toggle(i: number): void {
    const g = this.game;
    const k = this.picked.indexOf(i);
    if (k >= 0) {
      this.picked.splice(k, 1);
      g.audio.sfx('cancel');
      this.note = '';
      return;
    }
    const why = this.issue(i);
    if (why) {
      g.audio.sfx('bump');
      this.note = ISSUE_NOTE(why, this.rules.teamSize);
      return;
    }
    this.picked.push(i);
    g.audio.sfx('confirm');
    const n = this.rules.teamSize;
    this.note = !this.ready() ? '' : this.rules.format === 'double' ? `この ${n}ひきで いいですか？\n1・2ばんめが さきに でます。` : `この ${n}ひきで いいですか？`;
    if (this.ready()) this.cursor = 6;
  }

  private finish(ok: boolean): void {
    const g = this.game;
    if (ok && !this.ready()) { g.audio.sfx('bump'); this.note = `${this.rules.teamSize}ひき えらんでください。`; return; }
    g.audio.sfx(ok ? 'confirm' : 'cancel');
    g.scenes.pop();
    this.onDone(ok ? this.team() : null);
  }

  private tapCard(i: number): void {
    if (i >= this.party.length) return;
    // 1 回目の タップで えらぶ（キーの カーソルも そこへ）。はずすのも 1 回
    this.cursor = i;
    this.toggle(i);
  }

  update(): void {
    this.t++;
    const g = this.game;
    const inp = g.input;
    const n = this.party.length;
    const prev = this.cursor;
    if (this.cursor < 6) {
      if (inp.repeat('right') && this.cursor % 2 === 0 && this.cursor + 1 < n) this.cursor++;
      else if (inp.repeat('left') && this.cursor % 2 === 1) this.cursor--;
      else if (inp.repeat('down')) this.cursor = this.cursor + 2 < n ? this.cursor + 2 : 6;
      else if (inp.repeat('up') && this.cursor >= 2) this.cursor -= 2;
    } else {
      if (inp.repeat('left') || inp.repeat('right')) this.cursor = this.cursor === 6 ? 7 : 6;
      else if (inp.repeat('up')) this.cursor = Math.max(0, n - 1 - ((n - 1) % 2));
    }
    if (prev !== this.cursor) g.audio.sfx('cursor');
    if (inp.pressed('start')) { this.finish(true); return; }
    if (inp.pressed('b')) {
      if (this.picked.length) { this.picked.pop(); g.audio.sfx('cancel'); this.note = ''; } else this.finish(false);
      return;
    }
    if (inp.pressed('a')) {
      if (this.cursor === 6) { this.finish(true); return; }
      if (this.cursor === 7) { this.finish(false); return; }
      this.toggle(this.cursor);
      return;
    }
    const hits = g.hits;
    for (let i = 0; i < n; i++) {
      hits.add(`fac:card:${i}`, cardRect(i), {
        tap: () => this.tapCard(i),
        long: () => { g.audio.sfx('confirm'); g.scenes.push(new SummaryScene(g, this.party, i)); },
      });
    }
    if (!this.pool) {
      hits.add('fac:team', TS_TEAM, {
        tap: () => {
          g.audio.sfx('confirm');
          g.scenes.push(new BattleTeamsScene(g, 'pick', {
            rules: this.rules,
            onPick: (picked) => {
              if (!picked) return;
              g.scenes.pop();
              this.onDone(picked);
            },
          }));
        },
      });
    }
    hits.add('fac:ok', TS_OK, { tap: () => this.finish(true) });
    hits.add('fac:back', TS_BACK, { tap: () => this.finish(false) });
    hits.dispatch(inp);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const f = g.font;
    drawMenuBg(ctx, g.frame, '#88a8d8', '#d8e4f4');
    for (let i = 0; i < 6; i++) this.drawCard(ctx, i);
    drawWindow(ctx, TS_BOTTOM.x, TS_BOTTOM.y, TS_BOTTOM.w, TS_BOTTOM.h);
    const n = this.rules.teamSize;
    const text = this.note || `${rulesName(this.rules)}：${n}ひき えらんでください（${this.picked.length}/${n}）\nレベルは ${this.rules.level}に そろいます。 ながおしで つよさ。`;
    const textRight = this.pool ? TS_OK.x : TS_TEAM.x;
    f.wrap(text, textRight - TS_BOTTOM.x - 20).slice(0, 2).forEach((l, k) => f.draw(ctx, l, TS_BOTTOM.x + 14, TS_BOTTOM.y + 12 + k * 24, UI.text, UI.shadow));
    if (!this.pool) drawButton(ctx, f, 'チーム', TS_TEAM, false);
    drawButton(ctx, f, 'けってい', TS_OK, this.ready() && (this.cursor === 6 || Math.floor(this.t / 30) % 2 === 0));
    drawButton(ctx, f, 'もどる', TS_BACK, this.cursor === 7);
    if (this.cursor === 6) drawCursor(ctx, TS_OK.x - 14, TS_OK.y + 11);
    if (this.cursor === 7) drawCursor(ctx, TS_BACK.x - 14, TS_BACK.y + 11);
  }

  private drawCard(ctx: CanvasRenderingContext2D, i: number): void {
    const f = this.game.font;
    const r = cardRect(i);
    const m = this.party[i];
    if (!m) {
      fillRound(ctx, r.x, r.y, r.w, r.h, 'rgba(40,48,72,0.22)', 2);
      return;
    }
    const order = this.picked.indexOf(i);
    const why = this.issue(i);
    const blocked = why !== null && why !== 'size';
    drawWindow(ctx, r.x, r.y, r.w, r.h);
    if (order >= 0) { ctx.fillStyle = 'rgba(248,200,80,0.22)'; ctx.fillRect(r.x + 6, r.y + 6, r.w - 12, r.h - 12); }
    else if (blocked) { ctx.fillStyle = 'rgba(120,120,140,0.18)'; ctx.fillRect(r.x + 6, r.y + 6, r.w - 12, r.h - 12); }
    if (i === this.cursor) {
      ctx.fillStyle = Math.floor(this.t / 20) % 2 ? '#f8a030' : '#f8c050';
      ctx.fillRect(r.x + 2, r.y, r.w - 4, 3);
      ctx.fillRect(r.x + 2, r.y + r.h - 3, r.w - 4, 3);
      ctx.fillRect(r.x, r.y + 2, 3, r.h - 4);
      ctx.fillRect(r.x + r.w - 3, r.y + 2, 3, r.h - 4);
    }
    drawMonSprite(ctx, spriteOf(m), m.shiny, r.x + 48, r.y + 82, 72, blocked ? 0.45 : 1);
    const tc = blocked ? UI.dim : UI.text;
    f.draw(ctx, displayName(m), r.x + 96, r.y + 12, tc, UI.shadow);
    f.draw(ctx, m.level === this.rules.level ? `Lv${m.level}` : `Lv${m.level}→${this.rules.level}`, r.x + 96, r.y + 36, tc, UI.shadow);
    f.draw(ctx, m.item ? ITEMS[m.item]?.name ?? m.item : 'もちもの なし', r.x + 96, r.y + 60, m.item ? tc : UI.dim, m.item ? UI.shadow : undefined);
    if (order >= 0) {
      // えらんだ じゅん（大きな 数字の まる）
      const cx = r.x + r.w - 30;
      const cy = r.y + 26;
      ctx.fillStyle = UI.frameOuter;
      ctx.beginPath(); ctx.arc(cx, cy, 17, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f8c848';
      ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.fill();
      f.drawScaled(ctx, String(order + 1), cx - 8, cy - 15, 2, UI.text);
    } else if (blocked && why) {
      const label = ISSUE_TEXT[why];
      const w = f.measure(label) + 12;
      drawBadge(ctx, f, label, r.x + r.w - 12 - w, r.y + 34, w, '#c85050');
    }
  }
}

// ============================================================ こうかん

const BP_WIN = { x: 4, y: 4, w: 224, h: 40 };
const OWN_WIN = { x: 4, y: 48, w: 224, h: 40 };
const LIST_WIN = { x: 232, y: 4, w: W - 236, h: MSG_BOX.y - 8 };
const TAB_ROW = { y: 10, h: 30 };
const ROW_H = MENU_ROW;
const PAGER_W = 92;
const QTY_WIN = { x: 4, y: 92, w: 224, h: 190 };
const QTY_BTNS = [
  { d: -10, label: '－10', x: 10 }, { d: -1, label: '－1', x: 62 }, { d: 1, label: '＋1', x: 114 }, { d: 10, label: '＋10', x: 166 },
] as const;
const QTY_BTN = { y: 170, w: 48, h: 36 };
const QTY_OK = { x: 14, y: 238, w: 100, h: 36 };
const QTY_NO = { x: 118, y: 238, w: 100, h: 36 };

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

interface ExQty { item: string; n: number; max: number; unit: number }

/** BP で 道具と こうかんする（たな ◁ ▷ → 品物 → 数 → たしかめる） */
export class ExchangeScene extends Scene {
  private tab = 0;
  private cursor = 0;
  private scroller = new Scroller(ROW_H);
  private qty: ExQty | null = null;
  private open = false;

  constructor(game: Game, private onClose?: () => void) {
    super(game);
    this.overlay = true;
  }

  enter(): void {
    this.open = true;
  }

  private get top(): number { return this.scroller.index; }
  private set top(v: number) { this.scroller.index = v; }

  private rows(): { id: string; cost: number }[] {
    return FACILITY_EXCHANGE[this.tab].items.filter((it) => ITEMS[it.id]);
  }

  private listTop(): number { return LIST_WIN.y + TAB_ROW.y + TAB_ROW.h + 10; }
  private visibleRows(n: number): number {
    const all = Math.floor((LIST_WIN.y + LIST_WIN.h - 8 - this.listTop()) / ROW_H);
    return n > all ? all - 1 : all;
  }
  private rowY(k: number): number { return this.listTop() + k * ROW_H + 6; }
  private rowRect(k: number): Rect { return { x: LIST_WIN.x + 6, y: this.listTop() + k * ROW_H, w: LIST_WIN.w - 12, h: ROW_H }; }

  private say(text: string, onDone?: () => void): void {
    this.game.scenes.push(new MessageScene(this.game, text, onDone));
  }

  private setTab(d: number): void {
    const n = FACILITY_EXCHANGE.length;
    this.tab = (this.tab + d + n) % n;
    this.cursor = 0;
    this.top = 0;
    this.game.audio.sfx('cursor');
  }

  private leave(): void {
    const g = this.game;
    g.audio.sfx('cancel');
    if (g.scenes.top === this) g.scenes.pop();
    this.onClose?.();
  }

  private pick(id: string, cost: number): void {
    const s = this.game.save;
    const it = ITEMS[id];
    const owned = itemCount(s, id);
    const reusable = it.pocket === 'tm' || it.pocket === 'key';
    const room = reusable ? 1 - Math.min(1, owned) : ITEM_MAX - owned;
    const afford = Math.floor(getFacility(s).points / cost);
    if (room <= 0) { this.say(reusable ? `${it.name}は もう もっています。` : `${it.name}は もう これいじょう もてません。`); return; }
    if (afford <= 0) { this.say('BPが たりない みたいですね。\nやかたで かつと BPが もらえます。'); return; }
    this.qty = { item: id, n: 1, max: Math.min(99, room, afford), unit: cost };
  }

  private changeQty(d: number): void {
    const q = this.qty!;
    let n = q.n + d;
    if (Math.abs(d) === 1) n = n < 1 ? q.max : n > q.max ? 1 : n;
    else n = Math.max(1, Math.min(q.max, n));
    if (n !== q.n) { q.n = n; this.game.audio.sfx('cursor'); }
  }

  private confirmQty(): void {
    const g = this.game;
    const s = g.save;
    const q = this.qty!;
    const it = ITEMS[q.item];
    const total = q.n * q.unit;
    g.audio.sfx('confirm');
    g.scenes.push(new ChoiceScene(g, `${it.name}を ${q.n}こ ですね。\n${total}BPで こうかん します。 よろしいですか？`, ['はい', 'いいえ'], (i) => {
      this.qty = null;
      if (i !== 0) return;
      if (!spendPoints(s, total)) { this.say('BPが たりない みたいですね。'); return; }
      addItem(s, q.item, q.n);
      g.audio.sfx('buy');
      this.say(`${it.name}を ${q.n}こ うけとった！`);
    }));
  }

  update(): void {
    if (!this.open) return;
    if (this.qty) this.updateQty();
    else this.updateList();
  }

  private updateList(): void {
    const g = this.game;
    const inp = g.input;
    const rows = this.rows();
    const n = rows.length + 1;
    const vis = this.visibleRows(n);
    const prev = this.cursor;
    if (inp.repeat('down')) this.cursor = (this.cursor + 1) % n;
    if (inp.repeat('up')) this.cursor = (this.cursor + n - 1) % n;
    if (prev !== this.cursor) g.audio.sfx('cursor');
    if (inp.repeat('right')) { this.setTab(1); return; }
    if (inp.repeat('left')) { this.setTab(-1); return; }
    if (inp.pressed('b')) { this.leave(); return; }
    let chosen = inp.pressed('a') ? this.cursor : -1;
    let leave = false;
    this.scroller.setRows(n, vis);
    if (prev !== this.cursor) {
      if (this.cursor < this.top) this.top = this.cursor;
      if (this.cursor >= this.top + vis) this.top = this.cursor - vis + 1;
    }
    const hits = g.hits;
    hits.add('ex:info', { x: 0, y: 0, w: BP_WIN.x + BP_WIN.w, h: OWN_WIN.y + OWN_WIN.h });
    hits.add('ex:msg', MSG_BOX);
    const drag = (d: DragInfo) => this.scroller.drag(d);
    hits.add('ex:list', LIST_WIN, { drag });
    for (let k = 0; k < vis && this.top + k < n; k++) {
      const i = this.top + k;
      hits.add(`ex:row:${k}`, this.rowRect(k), {
        tap: () => selectOrConfirm(g, i, this.cursor, (j) => { this.cursor = j; }, (j) => { chosen = j; }),
        drag,
      });
    }
    if (n > vis) {
      const py = this.rowY(vis) - 8;
      const right = LIST_WIN.x + LIST_WIN.w - 12;
      hits.add('ex:prev', { x: right - PAGER_W * 2 - 6, y: py, w: PAGER_W, h: ROW_H }, {
        tap: () => { this.top = Math.max(0, this.top - vis); this.cursor = this.top; g.audio.sfx('cursor'); },
      });
      hits.add('ex:next', { x: right - PAGER_W, y: py, w: PAGER_W, h: ROW_H }, {
        tap: () => { this.top = this.top + vis; this.cursor = Math.min(n - 1, this.top); g.audio.sfx('cursor'); },
      });
    }
    const py = LIST_WIN.y + TAB_ROW.y;
    hits.add('ex:tl', { x: LIST_WIN.x + 6, y: py, w: 64, h: TAB_ROW.h }, { tap: () => this.setTab(-1) });
    hits.add('ex:tr', { x: LIST_WIN.x + LIST_WIN.w - 70, y: py, w: 64, h: TAB_ROW.h }, { tap: () => this.setTab(1) });
    hits.dispatch(inp, () => { leave = true; });
    this.scroller.update();
    if (this.scroller.moving) this.cursor = Math.max(this.top, Math.min(this.top + vis - 1, this.cursor, n - 1));
    if (leave) { this.leave(); return; }
    if (chosen < 0) return;
    if (chosen >= rows.length) { this.leave(); return; }
    g.audio.sfx('confirm');
    this.pick(rows[chosen].id, rows[chosen].cost);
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
    for (const b of QTY_BTNS) hits.add(`ex:q${b.d}`, { x: QTY_WIN.x + b.x, y: QTY_BTN.y, w: QTY_BTN.w, h: QTY_BTN.h }, { tap: () => this.changeQty(b.d) });
    hits.add('ex:qok', QTY_OK, { tap: () => this.confirmQty() });
    hits.add('ex:qno', QTY_NO, { tap: () => { g.audio.sfx('cancel'); this.qty = null; } });
    hits.add('ex:qlist', LIST_WIN, { tap: () => { this.qty = null; g.audio.sfx('cancel'); }, highlight: false });
    hits.dispatch(inp);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const f = g.font;
    const s = g.save;
    const bp = getFacility(s).points;
    drawWindow(ctx, BP_WIN.x, BP_WIN.y, BP_WIN.w, BP_WIN.h);
    f.draw(ctx, 'もっている BP', BP_WIN.x + 16, BP_WIN.y + 12, UI.text, UI.shadow);
    f.drawRight(ctx, `${bp}BP`, BP_WIN.x + BP_WIN.w - 16, BP_WIN.y + 12, UI.text, UI.shadow);
    const rows = this.rows();
    const id = this.qty?.item ?? rows[this.cursor]?.id;
    drawWindow(ctx, OWN_WIN.x, OWN_WIN.y, OWN_WIN.w, OWN_WIN.h);
    f.draw(ctx, 'もっている かず', OWN_WIN.x + 16, OWN_WIN.y + 12, UI.text, UI.shadow);
    f.drawRight(ctx, id ? String(itemCount(s, id)) : '−', OWN_WIN.x + OWN_WIN.w - 16, OWN_WIN.y + 12, UI.text, UI.shadow);
    this.renderList(ctx, rows, bp);
    drawWindow(ctx, MSG_BOX.x, MSG_BOX.y, MSG_BOX.w, MSG_BOX.h);
    const desc = id ? ITEMS[id].desc : 'こうかんを おわります。';
    f.wrap(desc, MSG_BOX.w - 40).slice(0, 2).forEach((l, i) => f.draw(ctx, l, MSG_BOX.x + 20, MSG_BOX.y + 15 + i * 24, UI.text, UI.shadow));
    if (this.qty) this.renderQty(ctx, this.qty);
  }

  private renderList(ctx: CanvasRenderingContext2D, rows: { id: string; cost: number }[], bp: number): void {
    const g = this.game;
    const f = g.font;
    const { x, y, w, h } = LIST_WIN;
    drawWindow(ctx, x, y, w, h);
    const py = y + TAB_ROW.y;
    ctx.fillStyle = '#dce4f4';
    ctx.fillRect(x + 8, py, w - 16, TAB_ROW.h);
    tri(ctx, x + 30, py + 9, 'l', UI.accent);
    tri(ctx, x + w - 36, py + 9, 'r', UI.accent);
    f.drawCenter(ctx, `${FACILITY_EXCHANGE[this.tab].name}（${this.tab + 1}/${FACILITY_EXCHANGE.length}）`, x + w / 2, py + 7, UI.text, UI.shadow);
    const n = rows.length + 1;
    const vis = this.visibleRows(n);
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
      const ok = rows[i].cost <= bp;
      f.draw(ctx, it.name, x + 30, ry, UI.text, UI.shadow);
      f.drawRight(ctx, `${rows[i].cost}BP`, x + w - 24, ry, ok ? UI.text : UI.dim, ok ? UI.shadow : undefined);
    }
    ctx.restore();
    if (n > vis) {
      const by = this.rowY(vis) - 8;
      const right = x + w - 12;
      drawButton(ctx, f, '▲まえ', { x: right - PAGER_W * 2 - 6, y: by, w: PAGER_W, h: ROW_H });
      drawButton(ctx, f, '▼つぎ', { x: right - PAGER_W, y: by, w: PAGER_W, h: ROW_H });
      f.draw(ctx, `${Math.floor(this.top / vis) + 1}/${Math.ceil(n / vis)}`, x + 30, by + 7, UI.dim);
    }
  }

  private renderQty(ctx: CanvasRenderingContext2D, q: ExQty): void {
    const f = this.game.font;
    const { x, y, w, h } = QTY_WIN;
    drawWindow(ctx, x, y, w, h);
    f.draw(ctx, ITEMS[q.item].name, x + 16, y + 12, UI.text, UI.shadow);
    const num = `×${String(q.n).padStart(2, '0')}`;
    f.drawScaled(ctx, num, Math.round(x + w / 2 - f.measure(num)), y + 34, 2, UI.text, UI.shadow);
    tri(ctx, x + 24, y + 42, 'u', UI.accent);
    tri(ctx, x + 24, y + 58, 'd', UI.accent);
    for (const b of QTY_BTNS) drawButton(ctx, f, b.label, { x: x + b.x, y: QTY_BTN.y, w: QTY_BTN.w, h: QTY_BTN.h });
    f.draw(ctx, 'ごうけい', x + 16, 216, UI.dim);
    f.drawRight(ctx, `${q.n * q.unit}BP`, x + w - 16, 216, UI.text, UI.shadow);
    drawButton(ctx, f, 'けってい', QTY_OK);
    drawButton(ctx, f, 'やめる', QTY_NO);
  }
}

// ============================================================ きろくの いた

const REC_WIN: Rect = { x: 40, y: 44, w: 560, h: 272 };
/** シングル・ダブルの 列の 右はし（REC_WIN.x から） */
const REC_COL = [372, 536];

/** きろくの いた（A・B・タップで とじる） */
export class RecordScene extends Scene {
  private t = 0;

  constructor(game: Game, private onClose?: () => void, private ruleset: FacilityRuleset = 'open') {
    super(game);
    this.overlay = true;
  }

  private close(): void {
    this.game.audio.sfx('cancel');
    this.game.scenes.pop();
    this.onClose?.();
  }

  update(): void {
    this.t++;
    const inp = this.game.input;
    if (this.t > 8 && (inp.pressed('a') || inp.pressed('b') || inp.pressed('start'))) { this.close(); return; }
    this.game.hits.add('rec:win', { x: 0, y: 0, w: W, h: 360 }, { tap: () => { if (this.t > 8) this.close(); }, highlight: false });
    this.game.hits.dispatch(inp);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const f = g.font;
    const fac = getFacility(g.save);
    const { x, y, w, h } = REC_WIN;
    drawWindow(ctx, x, y, w, h);
    const open = this.ruleset === 'open';
    f.drawCenter(ctx, open ? `${FACILITY_NAME}  きろく` : `「${RULESET_NAME[this.ruleset]}」  きろく`, x + w / 2, y + 14, UI.accent, UI.shadow);
    const ch = fac.challenge;
    // 見出し（シングル・ダブル）と しるし
    const hy = y + 44;
    ctx.fillStyle = '#dce4f4';
    ctx.fillRect(x + 12, hy - 4, w - 24, 26);
    FACILITY_FORMATS.forEach((fm, c) => {
      const right = x + REC_COL[c];
      const label = FORMAT_NAME[fm];
      f.drawRight(ctx, label, right, hy, UI.accent, UI.shadow);
      const sym = open ? facilitySymbol(g.save, fm) : null;
      if (sym) drawFacilitySymbol(ctx, right - f.measure(label) - 16, hy + 8, sym, 9, fm);
    });
    const rows: [string, (r: typeof fac.records.single, fm: (typeof FACILITY_FORMATS)[number]) => string][] = [
      ['いまの ちょうせん', (_, fm) => (ch && ch.format === fm && (ch.ruleset ?? 'open') === this.ruleset ? `${ch.wins}れんしょう ちゅう` : '−')],
      ['さいこう れんしょう', (r) => `${r.best}れんしょう`],
      ['まえの ちょうせん', (r) => `${r.last}れんしょう`],
      ['あるじ（ぎん）', (r) => `${r.master.silver.wins}しょう ${r.master.silver.losses}はい`],
      ['あるじ（きん）', (r) => `${r.master.gold.wins}しょう ${r.master.gold.losses}はい`],
    ];
    rows.forEach(([k, v], i) => {
      const ry = hy + 30 + i * 26;
      f.draw(ctx, k, x + 24, ry, UI.text, UI.shadow);
      FACILITY_FORMATS.forEach((fm, c) => f.drawRight(ctx, v(recordOf(fac, fm, this.ruleset), fm), x + REC_COL[c], ry, UI.text, UI.shadow));
    });
    // BP は ふたつで ひとつ
    const by = hy + 30 + rows.length * 26 + 6;
    ctx.fillStyle = UI.dim;
    ctx.fillRect(x + 20, by - 6, w - 40, 1);
    const rs = ribbonSummary(g.save);
    ([
      ['もっている BP', `${fac.points}BP`],
      ['もらった BP の ごうけい', `${fac.earned}BP`],
      ['しゅぞく リボン', `${rs.speciesCount}しゅ（のべ ${rs.totalRibbons}こ）`],
    ] as const).forEach(([k, v], i) => {
      const ry = by + 2 + i * 22;
      f.draw(ctx, k, x + 24, ry, UI.text, UI.shadow);
      f.drawRight(ctx, v, x + REC_COL[1], ry, UI.text, UI.shadow);
    });
  }
}
