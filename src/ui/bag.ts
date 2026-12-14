/**
 * バッグ。ポケット（タブ）ごとに道具を並べ、選んでいる道具の説明を下に出す。
 *  - field:  つかう・もたせる・すてる（フィールドのメニューから）
 *  - battle: くすり・カプセル・せんとう・きのみ だけ。使う相手を選んで onPick（道具は減らさない。減らすのは戦闘側）
 *  - give:   持たせる道具を 1 つ選ぶ（だいじなもの・わざのまきもの以外）
 * タップだけでも、ボタンだけでも操作できる。タッチ: 行を タップで えらび、もう一度タップで けってい。
 * 一覧は ドラッグで スクロール（はなすと すべって、行に そろって止まる）。
 */
import { Scroller } from '../engine/hits';
import { Scene, type Game } from '../engine/scene';
import { W } from '../engine/screen';
import type { FieldScene } from '../overworld/field';
import { ITEMS } from '../data/items';
import { MOVES } from '../data/moves';
import type { ItemData, ItemPocket } from '../data/schema';
import { maxPp } from '../game/monster';
import { flag, itemCount, pocketItems, removeItem, setFlag } from '../game/state';
import { canUseInBattle, isBattleItem, needsMoveChoice, NO_EFFECT, targetsMonster } from '../game/useItem';
import { getMapDef, hasMap } from '../world/maps';
import { RIDE_REFUSAL_TEXT, rideRefusal } from '../game/ride';
import { TOOL_USE_TEXT } from '../game/tools';
import { toggleRide } from '../overworld/fieldRide';
import { ChoiceScene } from './choice';
import { FlyScene } from './fly';
import { MapScene } from './regionMap';
import { MessageScene, MSG_BOX } from './message';
import { MovePickScene, PartyScene } from './party';
import {
  CAT_COLORS, CAT_NAMES, drawBadge, drawButton, drawMenuBg, drawTypeBadge, fillRound, hitRect, TYPE_BADGE_W, type Rect, wrapText,
} from './summary';
import { drawCursor, drawWindow, MENU_ROW, selectOrConfirm, UI } from './window';

export interface BagPick { item: string; target: number; moveSlot?: number }
export interface BagOpts {
  mode: 'field' | 'battle' | 'give';
  field?: FieldScene;
  battle?: { wild: boolean; active: number };
  onPick?: (p: BagPick | null) => void;
  onClose?: () => void;
}

const POCKETS: { id: ItemPocket; name: string; tab: string }[] = [
  { id: 'medicine', name: 'くすり', tab: 'くすり' },
  { id: 'balls', name: 'カプセル', tab: 'カプセル' },
  { id: 'battle', name: 'せんとう', tab: 'せんとう' },
  { id: 'held', name: 'もちもの', tab: 'もちもの' },
  { id: 'evolution', name: 'しんか', tab: 'しんか' },
  { id: 'berries', name: 'きのみ', tab: 'きのみ' },
  { id: 'tm', name: 'わざのまきもの', tab: 'まきもの' },
  { id: 'key', name: 'だいじなもの', tab: 'だいじ' },
];
const BATTLE_POCKETS: ItemPocket[] = ['medicine', 'balls', 'battle', 'berries'];
const GIVE_POCKETS: ItemPocket[] = ['medicine', 'balls', 'battle', 'held', 'evolution', 'berries'];

/** 前に開いていたポケットと、ポケットごとのカーソル（バッグを開きなおしても同じ所から） */
const memory = {
  pocket: {} as Partial<Record<BagOpts['mode'], ItemPocket>>,
  cursor: {} as Partial<Record<ItemPocket, number>>,
  top: {} as Partial<Record<ItemPocket, number>>,
};

const LIST: Rect = { x: 6, y: 42, w: 400, h: 214 };
/** 一覧に一度に見える行の数（1 行 MENU_ROW: iPad で 44pt 以上） */
const VISIBLE = 6;
const LIST_TOP = LIST.y + 17;
function rowRect(r: number): Rect {
  return { x: LIST.x + 8, y: LIST_TOP + r * MENU_ROW, w: LIST.w - 66, h: MENU_ROW };
}
const SCROLL_UP: Rect = { x: LIST.x + LIST.w - 52, y: LIST.y + 10, w: 40, h: 40 };
const SCROLL_DOWN: Rect = { x: LIST.x + LIST.w - 52, y: LIST.y + LIST.h - 50, w: 40, h: 40 };
const SIDE: Rect = { x: 410, y: 42, w: W - 416, h: 214 };
const BACK_BTN: Rect = { x: SIDE.x + 14, y: SIDE.y + SIDE.h - 52, w: SIDE.w - 28, h: 40 };
const DESC: Rect = { x: 6, y: 260, w: W - 12, h: 94 };
/** メッセージ欄の右に置く「もどる」 */
const MSG_BACK: Rect = { x: MSG_BOX.x + MSG_BOX.w - 120, y: MSG_BOX.y + 18, w: 106, h: 36 };

interface SubMenu { items: { label: string; run: () => void }[]; cursor: number }

export class BagScene extends Scene {
  private pockets: { id: ItemPocket; name: string; tab: string }[];
  private pocket = 0;
  private cursor = 0;
  /** 一覧の スクロール（top = いちばん上の行） */
  private scroller = new Scroller(MENU_ROW);
  private sub: SubMenu | null = null;
  private busy = 0;
  private closed = false;

  constructor(game: Game, private opts: BagOpts) {
    super(game);
    const allow = opts.mode === 'battle' ? BATTLE_POCKETS : opts.mode === 'give' ? GIVE_POCKETS : null;
    this.pockets = allow ? POCKETS.filter((p) => allow.includes(p.id)) : POCKETS;
    const last = memory.pocket[opts.mode];
    this.loadPocket(Math.max(0, this.pockets.findIndex((p) => p.id === last)));
  }

  private get top(): number {
    return this.scroller.index;
  }

  private set top(v: number) {
    this.scroller.index = v;
  }

  private get pocketId(): ItemPocket {
    return this.pockets[this.pocket].id;
  }

  private items(): { id: string; count: number }[] {
    return pocketItems(this.game.save, this.pocketId).filter((e) => !!ITEMS[e.id]);
  }

  private loadPocket(i: number): void {
    this.pocket = i;
    this.cursor = memory.cursor[this.pocketId] ?? 0;
    this.scroller.setRows(this.items().length, VISIBLE);
    this.top = memory.top[this.pocketId] ?? 0;
  }

  private saveMemory(): void {
    memory.pocket[this.opts.mode] = this.pocketId;
    memory.cursor[this.pocketId] = this.cursor;
    memory.top[this.pocketId] = this.top;
  }

  private setPocket(i: number): void {
    if (i === this.pocket) return;
    this.saveMemory();
    this.loadPocket(i);
    this.game.audio.sfx('cursor');
  }

  /** カーソルと表示の先頭を、一覧の長さに合わせる */
  private clamp(n: number): void {
    this.scroller.setRows(n, VISIBLE);
    this.cursor = Math.max(0, Math.min(n - 1, this.cursor));
    if (this.scroller.moving) {
      // ドラッグ・慣性で うごいているあいだは カーソルを 見えている行に つれていく
      this.cursor = Math.max(this.top, Math.min(this.top + VISIBLE - 1, this.cursor, n - 1));
      return;
    }
    let top = Math.max(0, Math.min(Math.max(0, n - VISIBLE), this.top, this.cursor));
    if (this.cursor >= top + VISIBLE) top = this.cursor - VISIBLE + 1;
    if (top !== this.top) this.top = top;
  }

  private scroll(d: number, n: number): void {
    if (n <= VISIBLE) return;
    const before = this.top;
    this.top = Math.max(0, Math.min(n - VISIBLE, this.top + d));
    this.cursor = Math.max(this.top, Math.min(this.top + VISIBLE - 1, this.cursor));
    if (before !== this.top) this.game.audio.sfx('cursor');
  }

  private tabRect(i: number): Rect {
    const n = this.pockets.length;
    const tw = Math.floor((W - 12 - (n - 1) * 4) / n);
    return { x: 6 + i * (tw + 4), y: 6, w: tw, h: 30 };
  }

  // ------------------------------------------------------------ 流れの道具
  private push<T>(make: (done: (v: T) => void) => Scene): Promise<T> {
    return new Promise((resolve) => this.game.scenes.push(make(resolve)));
  }

  private say(text: string): Promise<void> {
    return this.push<void>((done) => new MessageScene(this.game, text, () => done()));
  }

  private ask(text: string): Promise<boolean> {
    return this.push<boolean>((done) => new ChoiceScene(this.game, text, ['はい', 'いいえ'], (i) => done(i === 0)));
  }

  private flow(fn: () => Promise<void>): void {
    this.busy++;
    void fn().catch((e) => console.error('バッグでエラー', e)).finally(() => { this.busy--; });
  }

  private finish(pick: BagPick | null): void {
    if (this.closed) return;
    this.closed = true;
    this.saveMemory();
    if (this.game.scenes.top === this) this.game.scenes.pop();
    this.opts.onPick?.(pick);
    this.opts.onClose?.();
  }

  /** メニューをすべて閉じてフィールドに戻る（かえりみちのいと・かぜのはね） */
  private closeToField(field: FieldScene): void {
    this.closed = true;
    this.saveMemory();
    const st = this.game.scenes;
    while (st.top && st.top !== field) st.pop();
    this.opts.onClose?.();
  }

  // ------------------------------------------------------------ 更新
  update(): void {
    if (this.busy || this.closed) return;
    if (this.sub) { this.updateSub(); return; }
    const inp = this.game.input;
    const list = this.items();
    this.scroller.update();
    this.clamp(list.length);
    if (inp.pressed('b')) { this.game.audio.sfx('cancel'); this.finish(null); return; }
    const np = this.pockets.length;
    if (inp.repeat('left')) { this.setPocket((this.pocket + np - 1) % np); return; }
    if (inp.repeat('right')) { this.setPocket((this.pocket + 1) % np); return; }
    if (list.length) {
      const prev = this.cursor;
      if (inp.repeat('down')) this.cursor = (this.cursor + 1) % list.length;
      if (inp.repeat('up')) this.cursor = (this.cursor + list.length - 1) % list.length;
      if (prev !== this.cursor) { this.game.audio.sfx('cursor'); this.scroller.vel = 0; this.clamp(list.length); }
    }
    if (inp.pressed('a') && list.length) { this.choose(list[this.cursor].id); return; }
    this.touch(list);
  }

  private touch(list: { id: string; count: number }[]): void {
    const g = this.game;
    const hits = g.hits;
    let done = false;
    hits.add('bag:back', BACK_BTN, { tap: () => { g.audio.sfx('cancel'); this.finish(null); done = true; } });
    for (let i = 0; i < this.pockets.length; i++) hits.add(`bag:tab:${i}`, this.tabRect(i), { tap: () => this.setPocket(i) });
    const drag = (d: Parameters<Scroller['drag']>[0]) => { if (list.length > VISIBLE) this.scroller.drag(d); };
    hits.add('bag:list', LIST, { drag });
    for (let r = 0; r < VISIBLE; r++) {
      const idx = this.top + r;
      if (idx >= list.length) break;
      hits.add(`bag:row:${r}`, rowRect(r), {
        tap: () => {
          if (done) return;
          selectOrConfirm(g, idx, this.cursor, (k) => { this.cursor = k; }, (k) => this.choose(list[k].id));
        },
        drag,
      });
    }
    if (list.length > VISIBLE) {
      hits.add('bag:up', SCROLL_UP, { tap: () => this.scroll(-(VISIBLE - 1), list.length) });
      hits.add('bag:down', SCROLL_DOWN, { tap: () => this.scroll(VISIBLE - 1, list.length) });
    }
    hits.dispatch(g.input);
  }

  private subBox(): Rect {
    const s = this.sub!;
    const w = Math.max(96, ...s.items.map((it) => this.game.font.measure(it.label))) + 44;
    const h = s.items.length * MENU_ROW + 16;
    return { x: W - 6 - w, y: DESC.y - h - 2, w, h };
  }

  private subRow(i: number): Rect {
    const b = this.subBox();
    return { x: b.x + 6, y: b.y + 8 + i * MENU_ROW, w: b.w - 12, h: MENU_ROW };
  }

  private updateSub(): void {
    const s = this.sub!;
    const inp = this.game.input;
    const b = this.subBox();
    const n = s.items.length;
    const prev = s.cursor;
    if (inp.repeat('down')) s.cursor = (s.cursor + 1) % n;
    if (inp.repeat('up')) s.cursor = (s.cursor + n - 1) % n;
    if (prev !== s.cursor) this.game.audio.sfx('cursor');
    let chosen = inp.pressed('a') ? s.cursor : -1;
    let cancel = inp.pressed('b');
    // タッチ: 行を タップで すぐ決める（窓の外を タップで とじる）
    const hits = this.game.hits;
    hits.add('bag:sub', b);
    for (let i = 0; i < n; i++) hits.add(`bag:sub:${i}`, this.subRow(i), { tap: () => { s.cursor = i; chosen = i; } });
    hits.dispatch(inp, () => { cancel = true; });
    if (chosen >= 0) {
      const it = s.items[chosen];
      this.sub = null;
      this.game.audio.sfx(it.label === 'やめる' ? 'cancel' : 'confirm');
      it.run();
      return;
    }
    if (cancel) {
      this.game.audio.sfx('cancel');
      this.sub = null;
    }
  }

  // ------------------------------------------------------------ 道具を選んだとき
  /** フィールドで「つかう」が出る道具か */
  private fieldUsable(it: ItemData): boolean {
    return it.pocket === 'key' || it.pocket === 'tm' || targetsMonster(it.id) || !!it.repel || it.id === 'return_thread';
  }

  private choose(id: string): void {
    const it = ITEMS[id];
    if (!it) return;
    this.game.audio.sfx('confirm');
    const entries: [string, () => void][] = [];
    if (this.opts.mode === 'field') {
      if (this.fieldUsable(it)) entries.push(['つかう', () => this.flow(() => this.useField(id))]);
      if (it.pocket !== 'key' && it.pocket !== 'tm') {
        entries.push(['もたせる', () => this.flow(() => this.giveField(id))]);
        entries.push(['すてる', () => this.flow(() => this.toss(id))]);
      }
    } else if (this.opts.mode === 'battle') {
      entries.push(['つかう', () => this.flow(() => this.useBattle(id))]);
    } else {
      entries.push(['もたせる', () => this.finish({ item: id, target: -1 })]);
    }
    entries.push(['やめる', () => undefined]);
    this.sub = { items: entries.map(([label, run]) => ({ label, run })), cursor: 0 };
  }

  /** フィールドで使う */
  private async useField(id: string): Promise<void> {
    const g = this.game;
    const save = g.save;
    const it = ITEMS[id];
    const field = this.opts.field;
    if (it.repel) {
      if (save.repel > 0) { await this.say('まえに つかった おこうの\nまだ こうかが のこっている！'); return; }
      removeItem(save, id);
      save.repel = it.repel;
      g.audio.sfx('sparkle');
      await this.say(`${save.name}は ${it.name}を つかった！\nよわい モンスターが よってこなく なった。`);
      return;
    }
    if (id === 'return_thread') {
      const theme = field?.map?.def.theme;
      if (!field || (theme !== 'cave' && theme !== 'ruins')) { await this.say('ここでは つかえない。'); return; }
      removeItem(save, id);
      await this.say(`${save.name}は ${it.name}を つかった！`);
      this.closeToField(field);
      const r = save.respawn;
      void field.loadMap(r.map, r.x, r.y, 'down');
      return;
    }
    if (it.pocket === 'key') { await this.useKey(id); return; }
    if (targetsMonster(id)) {
      await this.push<void>((done) => new PartyScene(g, { mode: 'item', item: id, field, onClose: () => done() }));
      return;
    }
    await this.say('ここでは つかえない。');
  }

  /** だいじなものを使う */
  private async useKey(id: string): Promise<void> {
    const g = this.game;
    const save = g.save;
    const it = ITEMS[id];
    const field = this.opts.field;
    switch (id) {
      case 'learn_ring': {
        const on = !flag(save, 'learn_ring_on');
        setFlag(save, 'learn_ring_on', on);
        g.audio.sfx('confirm');
        await this.say(`${it.name}の スイッチを ${on ? 'オン' : 'オフ'}に した。`);
        return;
      }
      case 'wind_feather':
      case 'shirube_bell': {
        // しるべの すず（ミハテ）: かぜのはねと おなじ しくみで 町の しるべへ わたる（しるべわたり）
        const bell = id === 'shirube_bell';
        const def = field?.map?.def;
        // ほらあなの 中は だめ（しるべの ある 地下の 町（fly の ある マップ）からは わたれる）
        if (!field || !def || def.indoor || (def.theme === 'cave' && !def.fly) || def.theme === 'indoor') {
          await this.say('ここでは つかえない。');
          return;
        }
        const to = await this.push<string | null>((done) => new FlyScene(g, done, bell ? 'どの まちへ わたりますか？' : undefined));
        if (!to || !hasMap(to)) return;
        const dest = getMapDef(to).fly;
        if (!dest) { await this.say('そこへは とんで いけない。'); return; }
        g.audio.sfx(bell ? 'chime' : 'jump');
        this.closeToField(field);
        void field.loadMap(to, dest.x, dest.y, 'down');
        return;
      }
      case 'tide_board':
      case 'ukigu':
        await this.say('みずべで つかおう。');
        return;
      case 'norikura': {
        // 乗る・おりる（フィールドの 「のる」ボタン・c キーと おなじ）
        if (!field?.map) { await this.say('ここでは つかえない。'); return; }
        const why = field.riding ? null : rideRefusal({ def: field.map.def, surfing: field.surfing });
        if (why) { await this.say(RIDE_REFUSAL_TEXT[why]); return; }
        this.closeToField(field);
        toggleRide(field);
        return;
      }
      case 'yabukiri':
      case 'iwawari':
      case 'yojinobori':
      case 'mogurimen':
      case 'kazauke':
        await this.say(TOOL_USE_TEXT[id]);
        return;
      case 'town_map': {
        // フィールドからは 地方の ちず（メニューの「ちず」と おなじ）
        if (field?.map) { await this.push<void>((done) => new MapScene(g, () => done())); return; }
        await this.say(`${it.name}を ひろげた。`);
        return;
      }
      default:
        await this.say('ここでは つかえない。');
    }
  }

  private async giveField(id: string): Promise<void> {
    await this.push<number>((done) => new PartyScene(this.game, { mode: 'give', item: id, field: this.opts.field, onPick: done }));
  }

  private async toss(id: string): Promise<void> {
    const save = this.game.save;
    const it = ITEMS[id];
    const have = itemCount(save, id);
    if (have <= 0) return;
    const n = have === 1 ? 1 : await this.push<number>((done) => new QtyPickScene(this.game, have, `${it.name}を いくつ すてる？`, done));
    if (n <= 0) return;
    if (!(await this.ask(`${it.name}を ${n}こ すてますか？`))) return;
    removeItem(save, id, n);
    this.game.audio.sfx('confirm');
    await this.say(`${it.name}を ${n}こ すてた。`);
  }

  /** 戦闘中に使う（道具は減らさない。選んだ相手と技を onPick で返す） */
  private async useBattle(id: string): Promise<void> {
    const g = this.game;
    const it = ITEMS[id];
    const b = this.opts.battle ?? { wild: false, active: 0 };
    const party = g.save.party;
    if (it.pocket === 'balls') {
      if (!b.wild) { await this.say('ひとの モンスターは とれない！'); return; }
      this.finish({ item: id, target: -1 });
      return;
    }
    if (!isBattleItem(id)) { await this.say('ここでは つかえない。'); return; }
    if (it.battleBoost) {
      const m = party[b.active];
      if (!m || !canUseInBattle(m, id, true)) { await this.say(NO_EFFECT); return; }
      this.finish({ item: id, target: b.active });
      return;
    }
    const target = await this.push<number>((done) => new PartyScene(g, {
      mode: 'select', prompt: `${it.name}を だれに つかう？`, onPick: done,
      check: (i) => (canUseInBattle(party[i], id, i === b.active) ? null : NO_EFFECT),
    }));
    if (target < 0) return;
    let moveSlot: number | undefined;
    if (needsMoveChoice(id)) {
      const m = party[target];
      const k = await this.push<number>((done) => new MovePickScene(g, m, 'どの わざを かいふくする？', done,
        (s) => (m.moves[s] && m.moves[s].pp < maxPp(m.moves[s]) ? null : NO_EFFECT)));
      if (k < 0) return;
      moveSlot = k;
    }
    this.finish({ item: id, target, moveSlot });
  }

  // ------------------------------------------------------------ 描画
  render(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    drawMenuBg(ctx, this.game.frame, '#c89868', '#f0dcc0');
    // ポケットのタブ
    this.pockets.forEach((p, i) => {
      const r = this.tabRect(i);
      const on = i === this.pocket;
      fillRound(ctx, r.x, r.y, r.w, r.h, UI.frameOuter, 2);
      fillRound(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, on ? '#fff0c0' : UI.frameInner, 1);
      f.drawCenter(ctx, p.tab, r.x + r.w / 2, r.y + 6, on ? UI.text : UI.textLight, on ? UI.shadow : UI.frameOuter);
    });
    const list = this.items();
    this.drawList(ctx, list);
    const sel = list[this.cursor];
    this.drawSide(ctx, sel?.id, sel?.count ?? 0);
    this.drawDesc(ctx, sel?.id);
    if (this.sub) {
      const b = this.subBox();
      drawWindow(ctx, b.x, b.y, b.w, b.h);
      this.sub.items.forEach((it, i) => {
        const r = this.subRow(i);
        if (i === this.sub!.cursor) {
          fillRound(ctx, r.x, r.y + 1, r.w, r.h - 2, '#fff0c0', 2);
          drawCursor(ctx, b.x + 14, r.y + 6);
        }
        f.draw(ctx, it.label, b.x + 30, r.y + 6, UI.text, UI.shadow);
      });
    }
  }

  private drawList(ctx: CanvasRenderingContext2D, list: { id: string; count: number }[]): void {
    const f = this.game.font;
    drawWindow(ctx, LIST.x, LIST.y, LIST.w, LIST.h);
    if (!list.length) {
      f.draw(ctx, 'なにも ない', LIST.x + 30, LIST.y + 13, UI.dim, UI.shadow);
      return;
    }
    // ドラッグ中は ドット単位で ずらして描く（窓の中だけ）
    const sc = this.scroller;
    const first = Math.floor(sc.pos / MENU_ROW);
    const off = Math.round(sc.pos - first * MENU_ROW);
    ctx.save();
    ctx.beginPath();
    ctx.rect(LIST.x + 4, LIST.y + 6, LIST.w - 8, LIST.h - 12);
    ctx.clip();
    for (let r = 0; r <= VISIBLE; r++) {
      const idx = first + r;
      if (idx >= list.length) break;
      const base = rowRect(r);
      const row = { ...base, y: base.y - off };
      const e = list[idx];
      const it = ITEMS[e.id];
      if (idx === this.cursor) {
        fillRound(ctx, row.x, row.y + 1, row.w, row.h - 2, '#fff0c0', 2);
        drawCursor(ctx, row.x + 6, row.y + 6, UI.accent);
      }
      // 戦闘中に使えない道具は うすく
      const ok = this.opts.mode !== 'battle' || isBattleItem(e.id);
      f.draw(ctx, it.name, row.x + 20, row.y + 6, ok ? UI.text : UI.dim, UI.shadow);
      if (it.pocket !== 'key') f.drawRight(ctx, `×${e.count}`, row.x + row.w - 4, row.y + 6, ok ? UI.text : UI.dim, UI.shadow);
    }
    ctx.restore();
    // スクロール（▲▼ と つまみ）
    if (list.length > VISIBLE) {
      drawButton(ctx, f, '▲', SCROLL_UP, false);
      drawButton(ctx, f, '▼', SCROLL_DOWN, false);
      const tx = SCROLL_UP.x + SCROLL_UP.w / 2 - 3;
      const ty = SCROLL_UP.y + SCROLL_UP.h + 6;
      const th = SCROLL_DOWN.y - 6 - ty;
      ctx.fillStyle = UI.fillShade;
      ctx.fillRect(tx, ty, 6, th);
      const kh = Math.max(10, Math.round((th * VISIBLE) / list.length));
      const ky = ty + Math.round(((th - kh) * this.scroller.pos) / Math.max(1, (list.length - VISIBLE) * MENU_ROW));
      ctx.fillStyle = UI.frameInner;
      ctx.fillRect(tx, ky, 6, kh);
    }
  }

  private drawSide(ctx: CanvasRenderingContext2D, id: string | undefined, count: number): void {
    const f = this.game.font;
    const save = this.game.save;
    drawWindow(ctx, SIDE.x, SIDE.y, SIDE.w, SIDE.h);
    const cx = SIDE.x + SIDE.w / 2;
    f.drawCenter(ctx, this.pockets[this.pocket].name, cx, SIDE.y + 12, '#a05828', UI.shadow);
    ctx.fillStyle = UI.fillShade;
    ctx.fillRect(SIDE.x + 14, SIDE.y + 34, SIDE.w - 28, 1);
    const it = id ? ITEMS[id] : undefined;
    const x0 = SIDE.x + 16;
    const xr = SIDE.x + SIDE.w - 16;
    if (it?.tmMove && MOVES[it.tmMove]) {
      // わざのまきもの: 覚える技の くわしい情報
      const mv = MOVES[it.tmMove];
      drawTypeBadge(ctx, f, mv.type, x0, SIDE.y + 44);
      drawBadge(ctx, f, CAT_NAMES[mv.cat], x0 + TYPE_BADGE_W + 4, SIDE.y + 44, xr - x0 - TYPE_BADGE_W - 4, CAT_COLORS[mv.cat]);
      const rows: [string, string][] = [
        ['いりょく', mv.power > 0 ? String(mv.power) : '---'],
        ['めいちゅう', mv.acc > 0 ? String(mv.acc) : '---'],
        ['PP', String(mv.pp)],
      ];
      rows.forEach(([k, v], i) => {
        f.draw(ctx, k, x0, SIDE.y + 72 + i * 24, '#5868a8', UI.shadow);
        f.drawRight(ctx, v, xr, SIDE.y + 72 + i * 24, UI.text, UI.shadow);
      });
    } else if (it) {
      if (it.pocket !== 'key') {
        f.draw(ctx, 'もっている かず', x0, SIDE.y + 48, '#5868a8', UI.shadow);
        f.drawRight(ctx, `×${count}`, xr, SIDE.y + 72, UI.text, UI.shadow);
      }
      if (id === 'learn_ring') {
        f.draw(ctx, 'いまは', x0, SIDE.y + 48, '#5868a8', UI.shadow);
        f.drawRight(ctx, flag(save, 'learn_ring_on') ? 'オン' : 'オフ', xr, SIDE.y + 72, UI.text, UI.shadow);
      }
      if (it.repel && save.repel > 0) {
        f.draw(ctx, 'こうかの のこり', x0, SIDE.y + 104, '#5868a8', UI.shadow);
        f.drawRight(ctx, `${save.repel}ぽ`, xr, SIDE.y + 128, UI.text, UI.shadow);
      }
    }
    drawButton(ctx, f, 'もどる', BACK_BTN);
  }

  private drawDesc(ctx: CanvasRenderingContext2D, id: string | undefined): void {
    const f = this.game.font;
    drawWindow(ctx, DESC.x, DESC.y, DESC.w, DESC.h);
    const it = id ? ITEMS[id] : undefined;
    if (!it) return;
    f.draw(ctx, it.name, DESC.x + 16, DESC.y + 12, '#a05828', UI.shadow);
    // わざのまきものは 技の説明を出す
    const text = it.tmMove && MOVES[it.tmMove] ? MOVES[it.tmMove].desc : it.desc;
    wrapText(f, text, DESC.w - 32).slice(0, 2).forEach((line, i) => {
      f.draw(ctx, line, DESC.x + 16, DESC.y + 38 + i * 24, UI.text, UI.shadow);
    });
  }
}

// ============================================================ 数を選ぶ（すてる）

const QTY_BOX: Rect = { x: W - 6 - 232, y: MSG_BOX.y - 2 - 98, w: 232, h: 98 };
const QTY_UP: Rect = { x: QTY_BOX.x + 122, y: QTY_BOX.y + 10, w: 46, h: 36 };
const QTY_DOWN: Rect = { x: QTY_BOX.x + 174, y: QTY_BOX.y + 10, w: 46, h: 36 };
const QTY_OK: Rect = { x: QTY_BOX.x + 12, y: QTY_BOX.y + 52, w: QTY_BOX.w - 24, h: 36 };

/** 1〜max の数を選ぶ。上下で ±1、左右で ±10。0 を返すと やめた */
class QtyPickScene extends Scene {
  private n = 1;

  constructor(game: Game, private max: number, private prompt: string, private onPick: (n: number) => void) {
    super(game);
    this.overlay = true;
  }

  private done(n: number): void {
    this.game.audio.sfx(n > 0 ? 'confirm' : 'cancel');
    if (this.game.scenes.top === this) this.game.scenes.pop();
    this.onPick(n);
  }

  update(): void {
    const inp = this.game.input;
    const tap = inp.tap;
    const prev = this.n;
    if (inp.repeat('up') || hitRect(tap, QTY_UP)) this.n = this.n >= this.max ? 1 : this.n + 1;
    else if (inp.repeat('down') || hitRect(tap, QTY_DOWN)) this.n = this.n <= 1 ? this.max : this.n - 1;
    else if (inp.repeat('right')) this.n = Math.min(this.max, this.n + 10);
    else if (inp.repeat('left')) this.n = Math.max(1, this.n - 10);
    if (prev !== this.n) this.game.audio.sfx('cursor');
    if (inp.pressed('a') || hitRect(tap, QTY_OK)) { this.done(this.n); return; }
    if (inp.pressed('b') || hitRect(tap, MSG_BACK)) this.done(0);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    drawWindow(ctx, MSG_BOX.x, MSG_BOX.y, MSG_BOX.w, MSG_BOX.h);
    f.draw(ctx, this.prompt, MSG_BOX.x + 20, MSG_BOX.y + 15, UI.text, UI.shadow);
    drawButton(ctx, f, 'もどる', MSG_BACK);
    const b = QTY_BOX;
    drawWindow(ctx, b.x, b.y, b.w, b.h);
    f.draw(ctx, `× ${String(this.n).padStart(String(this.max).length, '0')}`, b.x + 20, b.y + 19, UI.text, UI.shadow);
    f.draw(ctx, `/${this.max}`, b.x + 20 + f.measure(`× ${'0'.repeat(String(this.max).length)}`) + 4, b.y + 19, UI.dim, UI.shadow);
    drawButton(ctx, f, '▲', QTY_UP);
    drawButton(ctx, f, '▼', QTY_DOWN);
    drawButton(ctx, f, 'けってい', QTY_OK, true);
  }
}
