/**
 * フィールドのタッチ操作。
 *  - タップした マスまで 道を さがして 1 歩ずつ歩く（遠ければ 走る）。行き先に しるしを出す。新しくタップすると 道を かえる。
 *    1 歩ずつ ふつうに歩くので、草むら・トレーナーの視線・踏むと動くイベント・出入口は いつもどおり起き、そこで止まる。
 *  - 人・看板・道具・扉などを タップすると、となりまで歩いて そちらを向き、話しかける（調べる・入る）。
 *  - 何もない所を 押しつづける（または すべらせる）と、押した所を まんなかにした スティックになり、指の向きへ歩きつづける。
 *  - 主人公を タップするか、右上の「メニュー」（タッチだけの せってい）で メニューを開く。
 *  - のりくらを もっていれば その下の「のる」で 乗る・おりる（ボタンの 置き場所は fieldButtons.ts）。
 *  - うしろを ついてくる 手持ち（つれあるき）を タップすると 話しかける。
 * キーボード・ゲームパッドで動かすと、タッチの道は やめる。
 */
import type { Facing } from '../save/save';
import type { Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { drawButton } from '../ui/summary';
import { StartMenu } from '../ui/startMenu';
import { BUILDINGS } from '../world/assets';
import type { FieldScene } from './field';
import { doorOf, inside, present, tileAt } from './map';
import { adjacentGoals, findPath, type Goal, type PathGrid } from './pathfind';
import { SURF, T, TILE } from './tiles';
import { FIELD_BUTTONS } from './fieldButtons';
import { playerSpeed, rideButtonShown, toggleRide } from './fieldRide';
import { touchInteracts } from './fieldTools';

const DIR: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
/** この歩数より遠ければ走る */
const RUN_STEPS = 6;
/** スティックの あそび・走りはじめる距離（ゲームのドット） */
const STICK_DEAD = 9;
const STICK_RUN = 56;
const STICK_R = 30;
const MENU_BTN = FIELD_BUTTONS.menu;
const RIDE_BTN = FIELD_BUTTONS.ride;

interface Route {
  dirs: Facing[];
  /** しるしを出すマス */
  mark: { x: number; y: number };
  /** 着いたら向く方向（話しかける・マットで外へ出る・マップの端を こえる） */
  last: Facing | null;
  /** 着いたら A（話しかける・調べる） */
  interact: boolean;
  /** 着いたら last の方向へ もう 1 歩（マットで外へ・マップの端を こえる） */
  push: boolean;
  run: boolean;
  /** 道が ふさがって さがしなおした回数 */
  retries: number;
  /** さがしなおすときの ゴール */
  goals: Goal[];
}

export class FieldTouch {
  private route: Route | null = null;
  private stick: { ox: number; oy: number; x: number; y: number; press: number } | null = null;
  private markT = 0;

  constructor(private game: Game, private f: FieldScene) {}

  /** タッチの道・スティックを やめる */
  cancel(): void {
    this.route = null;
    this.stick = null;
  }

  get active(): boolean {
    return !!this.route || !!this.stick;
  }

  private get showMenuButton(): boolean {
    return this.game.save.settings.touchControls === 'touch';
  }

  /** 「のる」ボタン: のりくらを もっていて、タッチで あそんでいる（画面の ボタンを 出す せってい・さいごに さわったのが タッチ） */
  private get showRideButton(): boolean {
    const c = this.game.save.settings.touchControls;
    const touchy = c === 'touch' || c === 'always' || (c === 'auto' && this.game.input.lastSource === 'touch');
    return touchy && rideButtonShown(this.f);
  }

  // ------------------------------------------------------------ 毎フレーム（歩いている途中も）
  /** タッチを読む。イベント中は 何もしない（道も やめる） */
  frame(): void {
    const f = this.f;
    const g = this.game;
    this.markT++;
    if (f.busy || f.runner.running) { this.cancel(); return; }
    const inp = g.input;
    // スティック: 指を はなしたら おわり
    if (this.stick) {
      const p = inp.pointer;
      if (!p.down || p.press !== this.stick.press) this.stick = null;
      else { this.stick.x = p.x; this.stick.y = p.y; }
    }
    const hits = g.hits;
    hits.add('field:ground', { x: -W, y: -H, w: W * 3, h: H * 3 }, {
      highlight: false,
      tap: (p) => this.tapAt(p.x, p.y),
      long: (p) => this.startStick(p.x, p.y),
      drag: (d) => { if (d.phase === 'start') this.startStick(d.sx, d.sy); },
    });
    // メニューの ボタンは 地面より 上（あとから 登録した ほうが 先に 当たる）
    if (this.showMenuButton) hits.add('field:menu', MENU_BTN, { tap: () => this.openMenu() });
    if (this.showRideButton) hits.add('field:ride', RIDE_BTN, { tap: () => toggleRide(f) });
    hits.dispatch(inp);
  }

  private openMenu(): void {
    const g = this.game;
    if (this.f.busy || this.f.runner.running || g.scenes.top !== this.f) return;
    this.cancel();
    g.audio.sfx('menu');
    g.scenes.push(new StartMenu(g, this.f));
  }

  private startStick(x: number, y: number): void {
    this.route = null;
    this.stick = { ox: x, oy: y, x, y, press: this.game.input.pointer.press };
  }

  private stickDir(): { d: Facing; run: boolean } | null {
    const s = this.stick;
    if (!s) return null;
    const dx = s.x - s.ox;
    const dy = s.y - s.oy;
    const dist = Math.hypot(dx, dy);
    if (dist < STICK_DEAD) return null;
    const d: Facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    return { d, run: dist > STICK_RUN };
  }

  // ------------------------------------------------------------ 主人公が止まっているとき
  /** タッチで 1 歩うごかした（向きを変えた・話しかけた）なら true */
  step(): boolean {
    const f = this.f;
    const p = f.player;
    const st = this.stickDir();
    if (st) {
      p.facing = st.d;
      p.speed = playerSpeed(f, st.run);
      f.tryMove(st.d);
      return true;
    }
    const r = this.route;
    if (!r) return false;
    if (!r.dirs.length) {
      this.route = null;
      if (r.last) p.facing = r.last;
      if (r.interact) f.interact();
      else if (r.push && r.last) f.tryMove(r.last);
      return true;
    }
    const d = r.dirs[0];
    const [dx, dy] = DIR[d];
    const nx = p.x + dx;
    const ny = p.y + dy;
    // 人が道に 入ってきたら さがしなおす（段差・マップの外・扉は tryMove に まかせる）
    if (inside(f.map, nx, ny) && tileAt(f.map, nx, ny) !== T.LEDGE && f.actorAt(nx, ny, p)) { this.replan(); return true; }
    p.speed = playerSpeed(f, r.run);
    const before = `${p.x},${p.y},${f.map.id}`;
    f.tryMove(d);
    if (p.progress > 0 || f.busy || `${p.x},${p.y},${f.map.id}` !== before) r.dirs.shift();
    else this.replan();
    return true;
  }

  private replan(): void {
    const r = this.route;
    if (!r) return;
    if (++r.retries > 3) { this.route = null; return; }
    const res = findPath(this.grid(), this.f.player, r.goals, { surfing: this.f.surfing });
    if (!res) { this.route = null; return; }
    r.dirs = res.dirs;
    r.last = res.last ?? r.last;
  }

  // ------------------------------------------------------------ タップした所へ
  /** マップの見えている左上（ゲーム座標でのマップの原点） */
  private origin(): { ox: number; oy: number } {
    const f = this.f;
    const m = f.map;
    const p = f.player;
    const [dx, dy] = DIR[p.facing];
    const px = p.x * TILE - dx * p.progress;
    const py = p.y * TILE - dy * p.progress;
    const mw = m.w * TILE;
    const mh = m.h * TILE;
    const offX = mw < W ? Math.floor((W - mw) / 2) : 0;
    const offY = mh < H ? Math.floor((H - mh) / 2) : 0;
    const cx = mw < W ? 0 : Math.round(Math.max(0, Math.min(mw - W, px + TILE / 2 - W / 2)));
    const cy = mh < H ? 0 : Math.round(Math.max(0, Math.min(mh - H, py + TILE / 2 - H / 2)));
    return { ox: offX - cx, oy: offY - cy };
  }

  /** フィールドの道さがし用の地図（いまの当たり判定のまま） */
  grid(): PathGrid {
    const f = this.f;
    const m = f.map;
    const flags = this.game.save.flags;
    const trig = new Set<number>();
    for (const o of m.def.objects ?? []) {
      if (o.kind !== 'trigger' || !present(o, flags)) continue;
      for (let y = o.y; y < o.y + (o.h ?? 1); y++) for (let x = o.x; x < o.x + (o.w ?? 1); x++) trig.add(y * m.w + x);
    }
    return {
      w: m.w,
      h: m.h,
      tile: (x, y) => tileAt(m, x, y),
      blocked: (x, y) => f.blocked(x, y, f.player),
      warp: (x, y) => !!f.warpAt(x, y),
      trigger: (x, y) => trig.has(y * m.w + x),
    };
  }

  /** ゲーム座標 (x, y) をタップした */
  tapAt(x: number, y: number): void {
    const f = this.f;
    const g = this.game;
    if (g.scenes.top !== f || f.busy || f.runner.running) return;
    const { ox, oy } = this.origin();
    const tx = Math.floor((x - ox) / TILE);
    const ty = Math.floor((y - oy) / TILE);
    const p = f.player;
    this.stick = null;
    // うしろを ついてくる 手持ちを タップ → 話しかける（主人公と 重なる所は 手前に いるほう）
    if (p.progress === 0 && f.followerTapped(x - ox, y - oy)) { this.route = null; f.talkToFollower(); return; }
    // 主人公（絵は 1 マスより 背が高い）をタップ → メニュー
    if ((tx === p.x && (ty === p.y || ty === p.y - 1)) && p.progress === 0) { this.openMenu(); return; }
    const plan = this.planFor(tx, ty);
    if (!plan) { g.audio.sfx('bump'); this.route = null; return; }
    const res = findPath(this.grid(), p, plan.goals, { surfing: f.surfing });
    if (!res) { g.audio.sfx('bump'); this.route = null; return; }
    this.route = {
      dirs: res.dirs, mark: plan.mark, last: res.last, interact: plan.interact, push: plan.push,
      run: res.dirs.length > RUN_STEPS, retries: 0, goals: plan.goals,
    };
    this.markT = 0;
    g.audio.sfx('cursor');
  }

  /** タップしたマスで 何をするか（行き先と、着いたら 話しかけるか） */
  private planFor(tx: number, ty: number): { goals: Goal[]; mark: { x: number; y: number }; interact: boolean; push: boolean } | null {
    const f = this.f;
    const m = f.map;
    const grid = this.grid();
    const flags = this.game.save.flags;
    const talk = (x: number, y: number) => ({ goals: adjacentGoals(grid, x, y), mark: { x, y }, interact: true, push: false });
    // 人（足もとのマスか、その 1 つ上の 頭のあたり）
    for (const [ax, ay] of [[tx, ty], [tx, ty + 1]]) {
      const a = f.actorAt(ax, ay, f.player);
      if (a && a.obj) return talk(ax, ay);
    }
    if (!inside(m, tx, ty)) {
      // マップの外（となりのマップ）: 端のマスまで行って こえる
      return this.edgePlan(tx, ty);
    }
    // 置き物（看板・調べられる物・道具・シンボル・建物）
    for (const o of m.def.objects ?? []) {
      if (!present(o, flags)) continue;
      if (o.kind === 'building') {
        const b = BUILDINGS[o.sprite];
        if (!(tx >= o.x && tx < o.x + b.w && ty >= o.y && ty < o.y + b.h)) continue;
        const [dx, dy] = doorOf(o);
        if (o.to) return { goals: [{ x: dx, y: dy, last: 'up', door: true }], mark: { x: dx, y: dy }, interact: false, push: false };
        return { goals: [{ x: dx, y: dy + 1, last: 'up' }], mark: { x: dx, y: dy }, interact: true, push: false };
      }
      const big = o.kind === 'decor' && (o.w || o.h);
      const hitObj = big ? tx >= o.x && ty >= o.y && tx < o.x + (o.w ?? 1) && ty < o.y + (o.h ?? 1) : o.x === tx && o.y === ty;
      if (!hitObj) continue;
      if (o.kind === 'sign' || o.kind === 'symbol' || (o.kind === 'item' && !o.hidden)
        || (o.kind === 'decor' && (o.script || o.text))) {
        if (big) {
          // 大きな置き物は まわりの どこかから
          const goals: Goal[] = [];
          for (let y = o.y; y < o.y + (o.h ?? 1); y++) for (let x = o.x; x < o.x + (o.w ?? 1); x++) goals.push(...adjacentGoals(grid, x, y));
          return { goals, mark: { x: tx, y: ty }, interact: true, push: false };
        }
        return talk(tx, ty);
      }
    }
    const t = tileAt(m, tx, ty);
    // 水: なみのり中なら そこまで。陸からは 水ぎわで 水のほうを向いて A（うしおボード）
    if (SURF.has(t) && !f.surfing) return talk(tx, ty);
    // 出入口（マットは 下へ 踏み出して 外へ）
    const w = f.warpAt(tx, ty);
    if (w) {
      const mat = t === T.MAT;
      return { goals: [{ x: tx, y: ty, last: mat ? 'down' : null, door: true }], mark: { x: tx, y: ty }, interact: false, push: mat };
    }
    if (grid.blocked(tx, ty)) {
      // 木や岩など: そのとなりまで行って そちらを向く（道具の 地形・もぐれる ふち・とびだし台の 先なら 調べる。fieldTools.ts）
      const goals = adjacentGoals(grid, tx, ty).filter((gl) => Math.abs(gl.x - tx) + Math.abs(gl.y - ty) === 1);
      return goals.length ? { goals, mark: { x: tx, y: ty }, interact: touchInteracts(f, tx, ty), push: false } : null;
    }
    // マップの端の マスで、となりのマップに つながっていれば こえる
    const edge = this.edgeDir(tx, ty);
    return { goals: [{ x: tx, y: ty, last: edge }], mark: { x: tx, y: ty }, interact: false, push: !!edge };
  }

  /** 端のマスの、となりのマップへ つながる方向 */
  private edgeDir(tx: number, ty: number): Facing | null {
    const m = this.f.map;
    const e = m.def.edges ?? {};
    if (ty === 0 && e.n) return 'up';
    if (ty === m.h - 1 && e.s) return 'down';
    if (tx === 0 && e.w) return 'left';
    if (tx === m.w - 1 && e.e) return 'right';
    return null;
  }

  /** マップの外を タップした: いちばん近い 端のマスから こえる */
  private edgePlan(tx: number, ty: number): { goals: Goal[]; mark: { x: number; y: number }; interact: boolean; push: boolean } | null {
    const m = this.f.map;
    const e = m.def.edges ?? {};
    const goals: Goal[] = [];
    const cx = Math.max(0, Math.min(m.w - 1, tx));
    const cy = Math.max(0, Math.min(m.h - 1, ty));
    if (ty < 0 && e.n) for (let x = 0; x < m.w; x++) goals.push({ x, y: 0, last: 'up' });
    if (ty >= m.h && e.s) for (let x = 0; x < m.w; x++) goals.push({ x, y: m.h - 1, last: 'down' });
    if (tx < 0 && e.w) for (let y = 0; y < m.h; y++) goals.push({ x: 0, y, last: 'left' });
    if (tx >= m.w && e.e) for (let y = 0; y < m.h; y++) goals.push({ x: m.w - 1, y, last: 'right' });
    if (!goals.length) return null;
    // タップした所に 近い順（同じ距離なら BFS が 近いほうを えらぶ）
    goals.sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
    return { goals: goals.slice(0, 5), mark: { x: cx, y: cy }, interact: false, push: true };
  }

  // ------------------------------------------------------------ 描画
  render(ctx: CanvasRenderingContext2D): void {
    const f = this.f;
    if (!f.map) return;
    const r = this.route;
    if (r) {
      const { ox, oy } = this.origin();
      const x = r.mark.x * TILE + ox;
      const y = r.mark.y * TILE + oy;
      const k = Math.sin(this.markT / 6) * 2;
      // 足もとの しるし（ひし形の わく）
      ctx.fillStyle = r.interact ? 'rgba(255,214,90,0.9)' : 'rgba(255,255,255,0.85)';
      const cx = x + TILE / 2;
      const cy = y + TILE - 9;
      const rw = 11 + k;
      const rh = 5 + k / 2;
      for (let i = -rw; i <= rw; i++) {
        const hy = Math.round(rh * (1 - Math.abs(i) / rw));
        ctx.fillRect(Math.round(cx + i), Math.round(cy - hy), 1, 2);
        ctx.fillRect(Math.round(cx + i), Math.round(cy + hy) - 1, 1, 2);
      }
      // 上で はねる 矢じるし
      const by = Math.round(y - 6 + Math.abs(Math.sin(this.markT / 8)) * -6);
      ctx.fillStyle = 'rgba(40,48,72,0.9)';
      for (let i = 0; i < 7; i++) ctx.fillRect(Math.round(cx) - 7 + i, by + i, 15 - i * 2, 1);
      ctx.fillStyle = r.interact ? '#f8d050' : '#f8f8f0';
      for (let i = 1; i < 6; i++) ctx.fillRect(Math.round(cx) - 6 + i, by + i - 1, 13 - i * 2, 1);
    }
    const s = this.stick;
    if (s) {
      ctx.fillStyle = 'rgba(16,20,40,0.28)';
      ctx.beginPath(); ctx.arc(s.ox, s.oy, STICK_R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(s.ox, s.oy, STICK_R, 0, Math.PI * 2); ctx.stroke();
      const dx = s.x - s.ox;
      const dy = s.y - s.oy;
      const d = Math.hypot(dx, dy);
      const k = d > STICK_R ? STICK_R / d : 1;
      const run = d > STICK_RUN;
      ctx.fillStyle = run ? 'rgba(255,200,90,0.9)' : 'rgba(240,240,255,0.85)';
      ctx.beginPath(); ctx.arc(s.ox + dx * k, s.oy + dy * k, 12, 0, Math.PI * 2); ctx.fill();
    }
  }

  /** 天気や暗さの上に出す部品（メニューのボタン） */
  renderUi(ctx: CanvasRenderingContext2D): void {
    const f = this.f;
    if (this.showMenuButton && f.map && !f.busy && !f.runner.running && f.fade < 0.5) {
      drawButton(ctx, this.game.font, 'メニュー', MENU_BTN);
    }
    if (this.showRideButton && !f.busy && !f.runner.running && f.fade < 0.5) {
      drawButton(ctx, this.game.font, f.riding ? 'おりる' : 'のる', RIDE_BTN, f.riding);
    }
  }
}
