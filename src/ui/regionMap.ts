/**
 * メニューの「ちず」（docs/v2/FEATURES.md §10）。地方の 地図（かぜのはねと おなじ 絵）に、
 * 入った ことの ある 場所を 明るく、まだの ところは きりで かくして 出す。
 * - 場所は world/mapGraph.ts の regionLayout（家や 館の 中は まわりの 町に まとめる）。となりの 場所は みちで むすぶ
 * - いま いる 場所（黄色の しるし）と つぎの 目あて（赤い はた）。左上に 目あての 文
 * - 下の 帯: えらんだ 場所の 名前・踏破率・「みちしるべ」の 切りかえ（A でも）・もどる
 * 十字キーで 場所を えらび、タップでも えらべる。
 * 図鑑の しらべ（ui/dex.ts）から ひらくと、その 種族の すみかに 色の 点を 出す（docs/v2/FEATURES.md §9）。
 * ナガメの スケッチ（依頼 Q07）が あれば 帯に その 場所の 時間帯・天気も 出す（detail）。
 * ハコベの いきものちず（依頼 Q35）が あれば、入った 場所の 帯に まだ つかまえて いない 種の 数を 出す。
 */
import type { Rect } from '../engine/hits';
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { TIME_NAME } from '../game/clock';
import { isVisited } from '../game/explore';
import { hasItem } from '../game/state';
import { WEATHER_NAME } from '../game/weather';
import { writeSettings } from '../save/save';
import { goalsNow, goalText } from '../script/quests';
import { CAMPAIGNS } from '../world';
import type { HabitatEntry } from '../world/habitat';
import { allEncounters } from '../world/encounters';
import { discovery, type Place, type RegionLayout, regionLayout } from '../world/mapGraph';
import { buildMap, MAP } from './fly';
import { drawButton, fillRound, wrapText } from './summary';
import { drawWindow, UI } from './window';

const BAR: Rect = { x: 4, y: 300, w: W - 8, h: 56 };
const BACK_BTN: Rect = { x: W - 8 - 104, y: 306, w: 104, h: 44 };
const NAV_BTN: Rect = { x: BACK_BTN.x - 8 - 148, y: 306, w: 148, h: 44 };
const GOAL_W = 244;
/** きりを はらう 半径（地図の ドット） */
const CLEAR_R = 30;

/** 図鑑から ひらいた とき: この 種族の すみか */
export interface HabitatView {
  name: string;
  entries: HabitatEntry[];
  /** 帯に 時間帯・天気も 出す（ナガメの スケッチ） */
  detail?: boolean;
}

/** いきものちず（依頼 Q35 の ほうび） */
const IKIMONO_CHIZU = 'ikimono_chizu';

/** すみかの 点の 色（くさむら・どうくつ・みず） */
const HABITAT_COLOR: Record<HabitatEntry['place'], string> = { grass: '#58d068', cave: '#d89048', water: '#58a8f8' };
const HABITAT_LABEL: Record<HabitatEntry['place'], string> = { grass: 'くさむら', cave: 'どうくつ', water: 'みず' };

/** 1 枚の 地図の 絵を 地方ごとに おぼえておく（作るのに すこし 時間が かかる） */
const BG = new Map<string, HTMLCanvasElement>();

export class MapScene extends Scene {
  private layout: RegionLayout;
  private visited = new Set<string>();
  /** 地図に 出す 場所（入った・町・入った 場所の となり） */
  private shown: Place[] = [];
  private cursor = 0;
  private here: Place | null = null;
  private goalPlaces: Place[] = [];
  private goals: string[] = [];
  private disc: { visited: number; total: number; pct: number };
  private overlay2: HTMLCanvasElement | null = null;
  /** すみかの 場所（場所の id → 出る ところ） */
  private habitatAt = new Map<string, HabitatEntry[]>();

  constructor(game: Game, private onClose?: () => void, private habitat?: HabitatView) {
    super(game);
    const s = game.save;
    const camp = CAMPAIGNS[s.campaign];
    this.layout = regionLayout(camp.maps);
    this.disc = discovery(this.layout, s, camp.landmarks);
    for (const p of this.layout.places) if (p.members.some((m) => isVisited(s, m))) this.visited.add(p.id);
    // mapIf の フラグが まだの 場所（クリア後の 島など）は 出さない
    const hidden = new Set(camp.maps.filter((d) => d.mapIf && !s.flags[d.mapIf]).map((d) => d.id));
    this.shown = this.layout.places.filter((p) => !hidden.has(p.id)
      && (this.visited.has(p.id) || p.town || p.links.some((l) => this.visited.has(l))));
    const hereId = this.layout.placeOf.get(s.player.map);
    this.here = this.shown.find((p) => p.id === hereId) ?? null;
    for (const goal of goalsNow(game)) {
      this.goals.push(goalText(game, goal));
      const pid = goal.target ? this.layout.placeOf.get(goal.target) : undefined;
      const p = pid ? this.layout.byId.get(pid) : undefined;
      if (p && !this.goalPlaces.includes(p)) this.goalPlaces.push(p);
    }
    // 目あての 場所は まだ 行っていなくても 出す
    for (const p of this.goalPlaces) if (!this.shown.includes(p)) this.shown.push(p);
    this.cursor = Math.max(0, this.here ? this.shown.indexOf(this.here) : 0);
    if (habitat) {
      for (const e of habitat.entries) {
        const pid = this.layout.placeOf.get(e.map);
        if (!pid) continue;
        const list = this.habitatAt.get(pid) ?? [];
        list.push(e);
        this.habitatAt.set(pid, list);
      }
      // すみかは まだ 行っていなくても 出す。さいしょは すみかの 1 つを えらぶ
      for (const pid of this.habitatAt.keys()) {
        const p = this.layout.byId.get(pid);
        if (p && !this.shown.includes(p)) this.shown.push(p);
      }
      const first = this.shown.findIndex((p) => this.habitatAt.has(p.id));
      if (first >= 0) this.cursor = first;
    }
  }

  private sx(p: Place): number {
    return MAP.x + p.x * MAP.w;
  }

  private sy(p: Place): number {
    return MAP.y + p.y * MAP.h;
  }

  private close(): void {
    const g = this.game;
    g.audio.sfx('cancel');
    if (g.scenes.top === this) g.scenes.pop();
    this.onClose?.();
  }

  private toggleNav(): void {
    const g = this.game;
    const st = g.save.settings;
    st.navArrow = !st.navArrow;
    g.audio.sfx(st.navArrow ? 'confirm' : 'cancel');
    void writeSettings(st);
  }

  /** 押した向きに いちばん 近い 場所へ（fly.ts と おなじ きめかた） */
  private moveDir(dx: number, dy: number): void {
    const cur = this.shown[this.cursor];
    if (!cur) return;
    let best = -1;
    let bestScore = Infinity;
    this.shown.forEach((p, i) => {
      if (i === this.cursor) return;
      const vx = this.sx(p) - this.sx(cur);
      const vy = this.sy(p) - this.sy(cur);
      const along = vx * dx + vy * dy;
      if (along <= 0) return;
      const score = along + Math.abs(vx * dy - vy * dx) * 2;
      if (score < bestScore) { bestScore = score; best = i; }
    });
    if (best >= 0) { this.cursor = best; this.game.audio.sfx('cursor'); }
    else this.game.audio.sfx('bump');
  }

  private pick(x: number, y: number): void {
    let best = -1;
    let bestD = 22;
    this.shown.forEach((p, i) => {
      const d = Math.hypot(this.sx(p) - x, this.sy(p) - y);
      if (d < bestD) { bestD = d; best = i; }
    });
    if (best < 0 || best === this.cursor) return;
    this.cursor = best;
    this.game.audio.sfx('cursor');
  }

  update(): void {
    const g = this.game;
    const inp = g.input;
    if (inp.pressed('b') || inp.pressed('start')) { this.close(); return; }
    if (inp.pressed('a')) { this.toggleNav(); return; }
    if (inp.repeat('up')) this.moveDir(0, -1);
    else if (inp.repeat('down')) this.moveDir(0, 1);
    else if (inp.repeat('left')) this.moveDir(-1, 0);
    else if (inp.repeat('right')) this.moveDir(1, 0);
    g.hits.add('map:area', MAP, { highlight: false, tap: (p) => this.pick(p.x, p.y) });
    g.hits.add('map:bar', BAR, { highlight: false, tap: () => undefined });
    g.hits.add('map:nav', NAV_BTN, { tap: () => this.toggleNav() });
    g.hits.add('map:back', BACK_BTN, { tap: () => this.close() });
    g.hits.dispatch(inp, () => undefined);
  }

  // ------------------------------------------------------------ 描画
  /** きり（行っていない ところ）と みち。かわらないので 1 回だけ 作る */
  private buildOverlay(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = MAP.w;
    c.height = MAP.h;
    const g = c.getContext('2d')!;
    const lit = this.layout.places.filter((p) => this.visited.has(p.id)).map((p) => [p.x * MAP.w, p.y * MAP.h]);
    // 2 ドット ごとに ぬる（ふちは あみめで ぼかす）
    for (let y = 0; y < MAP.h; y += 2) {
      for (let x = 0; x < MAP.w; x += 2) {
        let d = Infinity;
        for (const [px, py] of lit) d = Math.min(d, Math.hypot(px - x - 1, py - y - 1));
        if (d < CLEAR_R) continue;
        const edge = d < CLEAR_R + 10;
        if (edge && ((x >> 1) + (y >> 1)) % 2 === 0) continue;
        g.fillStyle = d < CLEAR_R + 10 ? 'rgba(18,26,48,0.35)' : 'rgba(18,26,48,0.55)';
        g.fillRect(x, y, 2, 2);
      }
    }
    // みち（どちらかに 入った ことの ある 場所どうし）
    const done = new Set<string>();
    for (const a of this.layout.places) {
      for (const id of a.links) {
        const b = this.layout.byId.get(id);
        if (!b) continue;
        const key = [a.id, b.id].sort().join('|');
        if (done.has(key)) continue;
        done.add(key);
        const va = this.visited.has(a.id);
        const vb = this.visited.has(b.id);
        if (!va && !vb) continue;
        const sea = a.theme === 'sea' || b.theme === 'sea' || a.theme === 'fog_sea' || b.theme === 'fog_sea';
        const x0 = a.x * MAP.w;
        const y0 = a.y * MAP.h;
        const x1 = b.x * MAP.w;
        const y1 = b.y * MAP.h;
        const len = Math.hypot(x1 - x0, y1 - y0);
        const both = va && vb;
        for (let t = 0; t <= len; t += both ? (sea ? 6 : 4) : 6) {
          const k = t / Math.max(1, len);
          const x = Math.round(x0 + (x1 - x0) * k);
          const y = Math.round(y0 + (y1 - y0) * k);
          g.fillStyle = 'rgba(40,48,72,0.6)';
          g.fillRect(x - 1, y, 3, 2);
          g.fillStyle = both ? (sea ? '#d8ecff' : '#f8eab0') : 'rgba(200,204,216,0.7)';
          g.fillRect(x - 1, y - 1, 2, 2);
        }
      }
    }
    return c;
  }

  render(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const s = g.save;
    ctx.fillStyle = '#203050';
    ctx.fillRect(0, 0, W, H);
    const camp = CAMPAIGNS[s.campaign];
    let bg = BG.get(s.campaign);
    if (!bg) { bg = buildMap(camp.maps, false); BG.set(s.campaign, bg); }
    this.overlay2 ??= this.buildOverlay();
    ctx.fillStyle = UI.frameOuter;
    ctx.fillRect(MAP.x - 2, MAP.y - 2, MAP.w + 4, MAP.h + 4);
    ctx.drawImage(bg, MAP.x, MAP.y);
    ctx.drawImage(this.overlay2, MAP.x, MAP.y);

    // 場所
    const cur = this.shown[this.cursor];
    for (const p of this.shown) if (p !== cur) this.marker(ctx, p, false);
    // すみかの 点（ゆっくり ふくらむ）
    if (this.habitat) {
      const pulse = Math.floor(g.frame / 16) % 2;
      for (const [pid, list] of this.habitatAt) {
        const p = this.layout.byId.get(pid);
        if (!p) continue;
        const places = [...new Set(list.map((e) => e.place))];
        places.forEach((pl, i) => {
          const x = Math.round(this.sx(p)) + (i - (places.length - 1) / 2) * 9;
          const y = Math.round(this.sy(p)) + 9;
          const r = 3 + pulse;
          ctx.fillStyle = UI.frameOuter;
          ctx.fillRect(x - r - 1, y - r - 1, r * 2 + 2, r * 2 + 2);
          ctx.fillStyle = HABITAT_COLOR[pl];
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        });
      }
    }
    // いま いる 場所
    if (this.here) {
      const bob = Math.floor(g.frame / 20) % 2;
      const x = Math.round(this.sx(this.here));
      const y = Math.round(this.sy(this.here));
      ctx.fillStyle = UI.frameOuter;
      ctx.fillRect(x - 5, y - 17 - bob, 11, 11);
      ctx.fillRect(x - 2, y - 7 - bob, 5, 2);
      ctx.fillStyle = '#f8f0a0';
      ctx.fillRect(x - 4, y - 16 - bob, 9, 9);
      ctx.fillStyle = '#e8a020';
      ctx.fillRect(x - 1, y - 14 - bob, 3, 5);
    }
    // えらんでいる 場所（大きく 点滅）
    if (cur) {
      this.marker(ctx, cur, true);
      const k = 11 + (Math.floor(g.frame / 6) % 3);
      ctx.strokeStyle = '#fff8d0';
      ctx.lineWidth = 2;
      ctx.strokeRect(Math.round(this.sx(cur)) - k, Math.round(this.sy(cur)) - k, k * 2, k * 2);
    }
    // 目あて（赤い はた。いちばん 上に）
    const wave = Math.floor(g.frame / 14) % 2;
    // 地図の 上の はしでは はたが はみでないように 下げる
    for (const p of this.goalPlaces) this.flag(ctx, this.sx(p) + 3, Math.max(MAP.y + 20, this.sy(p) - 4), wave);

    if (this.habitat) this.drawHabitat(ctx);
    else this.drawGoal(ctx);
    this.drawBar(ctx, cur);
  }

  /** 町は 四角、道や 洞窟は 小さな 点。行っていない ところは 灰色 */
  private marker(ctx: CanvasRenderingContext2D, p: Place, sel: boolean): void {
    const v = this.visited.has(p.id);
    const x = Math.round(this.sx(p));
    const y = Math.round(this.sy(p));
    let r = p.town ? (v ? 5 : 4) : v ? 3 : 2;
    let fill = v ? (p.town ? '#e85848' : themeColor(p.theme)) : '#9098a8';
    const edge = sel ? UI.frameOuter : v && p.town ? '#702018' : '#404858';
    if (sel) {
      r += 2;
      fill = Math.floor(this.game.frame / 12) % 2 === 0 ? '#fff070' : '#f8b830';
    }
    ctx.fillStyle = edge;
    ctx.fillRect(x - r - 1, y - r - 1, r * 2 + 2, r * 2 + 2);
    ctx.fillStyle = fill;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    if (r >= 3) {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(x - r, y - r, r * 2, 2);
    }
  }

  /** 目あての はた（さおの 根もとが x・y） */
  private flag(ctx: CanvasRenderingContext2D, x: number, y: number, wave: number): void {
    const rx = Math.round(x);
    const ry = Math.round(y);
    ctx.fillStyle = UI.frameOuter;
    ctx.fillRect(rx - 1, ry - 18, 3, 19);
    ctx.fillRect(rx + 1, ry - 19, 11, 9 + wave);
    ctx.fillStyle = '#f8f8f8';
    ctx.fillRect(rx, ry - 17, 1, 17);
    ctx.fillStyle = '#e84838';
    ctx.fillRect(rx + 2, ry - 18, 9, 7 + wave);
    ctx.fillStyle = '#f88870';
    ctx.fillRect(rx + 2, ry - 18, 9, 2);
  }

  /** 左上: つぎの 目あて */
  private drawGoal(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    const lines: string[] = [];
    for (const t of this.goals.slice(0, 2)) {
      const ws = wrapText(f, t, GOAL_W - 30);
      lines.push(...ws.slice(0, 2));
    }
    if (!lines.length) lines.push('じゆうに たびを しよう');
    const h = 34 + lines.length * 20 + 6;
    drawWindow(ctx, 14, 14, GOAL_W, h);
    // 小さな はた
    this.flag(ctx, 28, 40, 0);
    f.draw(ctx, 'つぎの もくてき', 44, 24, UI.accent, UI.shadow);
    lines.forEach((l, i) => f.draw(ctx, l, 28, 46 + i * 20, UI.text, UI.shadow));
  }

  /** 左上（図鑑から）: どの 種族の すみかか と 点の 色 */
  private drawHabitat(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    const hv = this.habitat!;
    const kinds = [...new Set(hv.entries.map((e) => e.place))];
    drawWindow(ctx, 14, 14, GOAL_W, 34 + kinds.length * 20 + 6);
    f.draw(ctx, `${hv.name}の すみか`, 28, 24, UI.accent, UI.shadow);
    kinds.forEach((k, i) => {
      ctx.fillStyle = UI.frameOuter;
      ctx.fillRect(28, 50 + i * 20, 10, 10);
      ctx.fillStyle = HABITAT_COLOR[k];
      ctx.fillRect(29, 51 + i * 20, 8, 8);
      f.draw(ctx, HABITAT_LABEL[k], 46, 46 + i * 20, UI.text, UI.shadow);
    });
  }

  /** いきものちず: その 場所（まとめた マップ ぜんぶ）の 出現表で まだ つかまえて いない 種の 数 */
  private uncaught(p: Place): number {
    const s = this.game.save;
    const maps = CAMPAIGNS[s.campaign].maps;
    const species = new Set<string>();
    for (const id of p.members) {
      const def = maps.find((m) => m.id === id);
      if (!def) continue;
      for (const e of allEncounters(def)) for (const place of ['grass', 'cave', 'water'] as const) for (const sl of e[place] ?? []) species.add(sl.species);
    }
    const caught = new Set(s.caught);
    return [...species].filter((sp) => !caught.has(sp)).length;
  }

  /** 下の 帯: えらんだ 場所・踏破率・ボタン */
  private drawBar(ctx: CanvasRenderingContext2D, cur: Place | undefined): void {
    const g = this.game;
    const f = g.font;
    const s = g.save;
    drawWindow(ctx, BAR.x, BAR.y, BAR.w, BAR.h);
    let x = BAR.x + 16;
    if (cur) {
      const name = this.visited.has(cur.id) || cur.town ? cur.name.replace(/\{player\}/g, s.name).replace(/\{rival\}/g, s.rival) : '？？？';
      f.draw(ctx, name, x, BAR.y + 9, UI.text, UI.shadow);
      x += f.measure(name) + 8;
      if (cur === this.here) x = chip(ctx, f, 'いま ここ', x, BAR.y + 8, '#f8d040', UI.text) + 4;
      if (this.goalPlaces.includes(cur)) x = chip(ctx, f, 'もくてき', x, BAR.y + 8, '#e84838', UI.textLight) + 4;
      const hab = this.habitatAt.get(cur.id);
      if (hab) {
        const min = Math.min(...hab.map((e) => e.min));
        const max = Math.max(...hab.map((e) => e.max));
        x = chip(ctx, f, `Lv.${min}〜${max}`, x, BAR.y + 8, '#58d068', UI.text) + 4;
        if (this.habitat?.detail) {
          // ナガメの スケッチ: その 場所の 時間帯・天気（はみ出す ものは 出さない）
          const times = hab.some((e) => e.times === null) ? null : [...new Set(hab.flatMap((e) => e.times ?? []))];
          const weathers = hab.some((e) => e.weathers === null) ? [] : [...new Set(hab.flatMap((e) => e.weathers ?? []))];
          const words = [times === null || times.length === 4 ? 'いつでも' : times.map((t) => TIME_NAME[t]).join('・'), ...weathers.map((w) => WEATHER_NAME[w])];
          for (const w of words) {
            if (x + f.measure(w) + 12 > NAV_BTN.x - 4) break;
            x = chip(ctx, f, w, x, BAR.y + 8, '#f0e0b0', UI.text) + 4;
          }
        }
      } else if (!this.habitat && hasItem(s, IKIMONO_CHIZU) && this.visited.has(cur.id)) {
        const n = this.uncaught(cur);
        const t = n ? `まだの いきもの ${n}` : 'いきもの コンプリート';
        if (x + f.measure(t) + 12 <= NAV_BTN.x - 4) chip(ctx, f, t, x, BAR.y + 8, n ? '#a8d8f8' : '#f8d040', UI.text);
      }
    }
    // 踏破率
    const y2 = BAR.y + 31;
    f.draw(ctx, 'とうはりつ', BAR.x + 16, y2, UI.dim);
    const bx = BAR.x + 104;
    const bw = 120;
    fillRound(ctx, bx, y2 + 4, bw, 10, UI.frameOuter, 2);
    ctx.fillStyle = '#d8dce8';
    ctx.fillRect(bx + 2, y2 + 6, bw - 4, 6);
    ctx.fillStyle = '#48b868';
    ctx.fillRect(bx + 2, y2 + 6, Math.round(((bw - 4) * this.disc.pct) / 100), 6);
    ctx.fillStyle = '#88e098';
    ctx.fillRect(bx + 2, y2 + 6, Math.round(((bw - 4) * this.disc.pct) / 100), 2);
    f.draw(ctx, `${this.disc.pct}％`, bx + bw + 8, y2, UI.text, UI.shadow);
    // ボタン
    const on = !!s.settings.navArrow;
    drawButton(ctx, f, '', NAV_BTN, on);
    f.draw(ctx, 'みちしるべ', NAV_BTN.x + 12, NAV_BTN.y + 13, UI.text, UI.shadow);
    const cw = 38;
    const cx = NAV_BTN.x + NAV_BTN.w - cw - 10;
    fillRound(ctx, cx, NAV_BTN.y + 11, cw, 22, UI.frameOuter, 2);
    fillRound(ctx, cx + 1, NAV_BTN.y + 12, cw - 2, 20, on ? '#48b868' : '#a8acb8', 1);
    f.drawCenter(ctx, on ? 'ON' : 'OFF', cx + cw / 2, NAV_BTN.y + 13, UI.textLight, UI.frameOuter);
    drawButton(ctx, f, 'もどる', BACK_BTN);
  }
}

/** 名札（右の はしの x を かえす） */
function chip(ctx: CanvasRenderingContext2D, f: Game['font'], text: string, x: number, y: number, bg: string, fg: string): number {
  const w = f.measure(text) + 12;
  fillRound(ctx, x, y, w, 20, UI.frameOuter, 2);
  fillRound(ctx, x + 1, y + 1, w - 2, 18, bg, 1);
  f.draw(ctx, text, x + 6, y + 2, fg);
  return x + w;
}

function themeColor(t: Place['theme']): string {
  switch (t) {
    case 'cave': case 'mountain': case 'volcano': return '#d89858';
    case 'canyon': return '#e08868';
    case 'desert': return '#e8c878';
    case 'forest': return '#68c068';
    case 'sea': case 'beach': return '#88c8f8';
    case 'fog_sea': return '#a8c0c8';
    case 'snow': return '#e8f0ff';
    case 'ruins': case 'shrine': return '#c8a8e8';
    case 'sky': return '#f8f8c8';
    case 'highland': return '#b8e0a0';
    default: return '#f8e8a0';
  }
}
