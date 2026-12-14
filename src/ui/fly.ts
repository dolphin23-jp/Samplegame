/**
 * かぜのはね（そらをとぶ）。ソラツギ地方の地図を出し、行ったことのある町（def.fly があり、
 * フラグ visited_<id> が立っている町）をえらぶ。町の位置は MapDef.townMap（0〜1）。
 * 地図は低い解像度でぬってから 2 倍にして、ドット絵の ふうに する（海・本土・島・空にうかぶ アマツシマ）。
 * タップで町をえらび、もう 1 度タップ（または「とぶ」）で決定。
 */
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { CAMPAIGNS } from '../world';
import { getMapDef, MAP_IDS } from '../world/maps';
import type { MapDef } from '../world/types';
import { MessageScene } from './message';
import { drawWindow, hit, UI } from './window';

/** 地図をかく範囲と、ぬるときの解像度（2 倍に のばす） */
export const MAP = { x: 8, y: 8, w: 624, h: 288 };
const SCALE = 2;
const LW = MAP.w / SCALE;
const LH = MAP.h / SCALE;
const BAR = { x: 4, y: 300, w: W - 8, h: 56 };
const FLY_BTN = { x: W - 248, y: 306, w: 116, h: 44 };
const BACK_BTN = { x: W - 126, y: 306, w: 116, h: 44 };

interface Dest { id: string; name: string; x: number; y: number }

type Pt = [number, number];
/** 本土（左下）と、まわりの島（0〜1 の座標）。町は かならず陸の上に のるよう、あとで町の下にも陸をぬる */
const MAINLAND: Pt[] = [
  [0, 0.5], [0.06, 0.4], [0.16, 0.34], [0.27, 0.37], [0.36, 0.33], [0.45, 0.38], [0.52, 0.47], [0.55, 0.58],
  [0.5, 0.66], [0.53, 0.76], [0.47, 0.86], [0.38, 0.95], [0.26, 1], [0, 1],
];
const ISLANDS: [number, number, number, number][] = [
  [0.67, 0.66, 0.055, 0.075], [0.8, 0.85, 0.05, 0.07], [0.9, 0.56, 0.045, 0.065], [0.74, 0.4, 0.06, 0.08], [0.61, 0.9, 0.035, 0.05],
];
/** 空の島（アマツシマ）と、その下の岩・雲 */
const SKY_ISLAND: [number, number, number, number] = [0.5, 0.13, 0.13, 0.065];
const SKY_ROCK: Pt[] = [[0.39, 0.14], [0.61, 0.14], [0.54, 0.27], [0.5, 0.3], [0.46, 0.27]];
const CLOUDS: [number, number, number, number][] = [
  [0.37, 0.22, 0.06, 0.03], [0.62, 0.23, 0.07, 0.035], [0.5, 0.29, 0.09, 0.03], [0.27, 0.11, 0.05, 0.025], [0.73, 0.09, 0.05, 0.025],
];

function hash(x: number, y: number): number {
  let h = Math.imul(x * 374761393 + y * 668265263, 1274126177);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** 図形を白でぬったマスク（低い解像度。にじみは しきい値で消す） */
function mask(draw: (g: CanvasRenderingContext2D) => void): Uint8Array {
  const c = document.createElement('canvas');
  c.width = LW;
  c.height = LH;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#fff';
  draw(g);
  const d = g.getImageData(0, 0, LW, LH).data;
  const out = new Uint8Array(LW * LH);
  for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3] >= 128 ? 1 : 0;
  return out;
}

function poly(g: CanvasRenderingContext2D, pts: Pt[]): void {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x * LW, y * LH) : g.moveTo(x * LW, y * LH)));
  g.closePath();
  g.fill();
}

function ellipse(g: CanvasRenderingContext2D, [x, y, rx, ry]: [number, number, number, number]): void {
  g.beginPath();
  g.ellipse(x * LW, y * LH, rx * LW, ry * LH, 0, 0, Math.PI * 2);
  g.fill();
}

/** 地図の絵（変わらないので 1 度だけ作る）。roads を false に すると みちの 点線を かかない（ちずの 画面が 自分で かく） */
export function buildMap(defs: MapDef[], roads = true): HTMLCanvasElement {
  const placed = defs.filter((d) => d.townMap && !d.indoor);
  const at = (d: MapDef): Pt => [d.townMap!.x * LW, d.townMap!.y * LH];
  const land = mask((g) => {
    poly(g, MAINLAND);
    ISLANDS.forEach((e) => ellipse(g, e));
    for (const d of placed) {
      if (d.theme === 'sea' || d.theme === 'sky') continue;
      const [x, y] = at(d);
      g.beginPath();
      g.arc(x, y, 7, 0, Math.PI * 2);
      g.fill();
    }
  });
  const sky = mask((g) => {
    ellipse(g, SKY_ISLAND);
    for (const d of placed) {
      if (d.theme !== 'sky') continue;
      const [x, y] = at(d);
      g.beginPath();
      g.arc(x, y, 6, 0, Math.PI * 2);
      g.fill();
    }
  });
  const rock = mask((g) => poly(g, SKY_ROCK));
  const cloud = mask((g) => CLOUDS.forEach((e) => ellipse(g, e)));
  const get = (m: Uint8Array, x: number, y: number) => (x < 0 || y < 0 || x >= LW || y >= LH ? 0 : m[y * LW + x]);
  /** まわり r マス以内（ひし形）に m の点があるか */
  const near = (m: Uint8Array, x: number, y: number, r: number) => {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.abs(dx) + Math.abs(dy) <= r && get(m, x + dx, y + dy)) return true;
    return false;
  };
  /** 上下左右のどこかが m の外なら ふち */
  const edge = (m: Uint8Array, x: number, y: number) => !(get(m, x - 1, y) && get(m, x + 1, y) && get(m, x, y - 1) && get(m, x, y + 1));
  const sea = land.map((v) => (v ? 0 : 1));
  const col = {
    sea: rgb('#3d7cc9'), wave: rgb('#5a94d8'), shallow: rgb('#5d9ade'), coast: rgb('#e2d79a'), land: rgb('#7cbc5c'),
    land2: rgb('#72b254'), hill: rgb('#5c9a48'), skyTop: rgb('#a4dc78'), skyEdge: rgb('#5f8f48'), rock: rgb('#8a6a4a'),
    rockEdge: rgb('#5a4030'), cloud: rgb('#f4f8ff'), cloudEdge: rgb('#c4d2ec'),
  };
  const low = document.createElement('canvas');
  low.width = LW;
  low.height = LH;
  const lg = low.getContext('2d')!;
  const img = lg.createImageData(LW, LH);
  for (let y = 0; y < LH; y++) {
    for (let x = 0; x < LW; x++) {
      let c = col.sea;
      if (get(sky, x, y)) {
        c = edge(sky, x, y) ? col.skyEdge : hash(x, y) < 0.08 ? col.land2 : col.skyTop;
      } else if (get(cloud, x, y)) {
        c = edge(cloud, x, y) ? col.cloudEdge : col.cloud;
      } else if (get(rock, x, y)) {
        c = edge(rock, x, y) || (x + y) % 5 === 0 ? col.rockEdge : col.rock;
      } else if (get(land, x, y)) {
        if (edge(land, x, y)) c = col.coast;
        // 海から はなれた 内陸は ところどころ 山の色
        else if ((!near(sea, x, y, 5) && hash(x >> 2, y >> 2) < 0.35) || hash(x, y) > 0.96) c = col.hill;
        else c = hash(x >> 1, y >> 1) < 0.3 ? col.land2 : col.land;
      } else if (near(land, x, y, 2)) {
        c = col.shallow;
      } else if (y % 6 === 0 && (x + Math.floor(y / 6) * 5) % 13 === 0) {
        c = col.wave;
      }
      const i = (y * LW + x) * 4;
      img.data[i] = c[0];
      img.data[i + 1] = c[1];
      img.data[i + 2] = c[2];
      img.data[i + 3] = 255;
    }
  }
  lg.putImageData(img, 0, 0);
  const out = document.createElement('canvas');
  out.width = MAP.w;
  out.height = MAP.h;
  const og = out.getContext('2d')!;
  og.imageSmoothingEnabled = false;
  og.drawImage(low, 0, 0, MAP.w, MAP.h);
  if (!roads) return out;
  // みち（となりあう マップどうしを 点線で むすぶ）
  const byId = new Map(placed.map((d) => [d.id, d]));
  const done = new Set<string>();
  for (const a of placed) {
    const links = [...Object.values(a.edges ?? {}).map((e) => e?.to), ...(a.warps ?? []).map((w) => w.to)];
    for (const to of links) {
      const b = to ? byId.get(to) : undefined;
      if (!b || b === a) continue;
      const key = [a.id, b.id].sort().join('|');
      if (done.has(key)) continue;
      done.add(key);
      const sea = a.theme === 'sea' || b.theme === 'sea';
      const [x0, y0] = [a.townMap!.x * MAP.w, a.townMap!.y * MAP.h];
      const [x1, y1] = [b.townMap!.x * MAP.w, b.townMap!.y * MAP.h];
      const len = Math.hypot(x1 - x0, y1 - y0);
      og.fillStyle = sea ? '#cfe6ff' : '#f2e2a4';
      for (let t = 0; t <= len; t += sea ? 6 : 4) {
        const k = t / Math.max(1, len);
        og.fillRect(Math.round(x0 + (x1 - x0) * k) - 1, Math.round(y0 + (y1 - y0) * k) - 1, 2, 2);
      }
    }
  }
  return out;
}

/** そらとぶ 地図に のる マップか（外の マップで townMap が あり、mapIf の フラグが 立っている） */
export function onFlyMap(d: MapDef, flags: Record<string, boolean>): boolean {
  return !!d.townMap && !d.indoor && (!d.mapIf || !!flags[d.mapIf]);
}

export class FlyScene extends Scene {
  private defs: MapDef[] = [];
  private dests: Dest[] = [];
  /** 地図にのっているが、まだ行っていない町（とべない） */
  private unvisited: Dest[] = [];
  private here: Dest | null = null;
  private cursor = 0;
  private bg: HTMLCanvasElement | null = null;

  /** title: うえの 見出し（しるべの すずは「どの まちへ わたりますか？」） */
  constructor(game: Game, private onPick: (mapId: string | null) => void, private title = 'どこへ とびますか？') {
    super(game);
    const s = game.save;
    const fill = (t: string) => t.replace(/\{player\}/g, s.name).replace(/\{rival\}/g, s.rival);
    // 体験版は MAP_IDS、ほかの 地方は その 地方の マップ（world/index.ts の CAMPAIGNS）
    if (s.campaign !== 'soratsugi') this.defs = [...CAMPAIGNS[s.campaign].maps];
    else for (const id of MAP_IDS) {
      try {
        const d = getMapDef(id);
        if (d.id === id) this.defs.push(d);
      } catch { /* 読めないマップは のせない */ }
    }
    for (const d of this.defs) {
      if (!onFlyMap(d, s.flags)) continue;
      const tm = d.townMap!;
      const dest = { id: d.id, name: fill(d.name), x: MAP.x + tm.x * MAP.w, y: MAP.y + tm.y * MAP.h };
      if (d.id === s.player.map) this.here = dest;
      if (!d.fly) continue;
      if (s.flags[`visited_${d.id}`]) this.dests.push(dest);
      else this.unvisited.push(dest);
    }
    const i = this.dests.findIndex((d) => d.id === s.player.map);
    this.cursor = Math.max(0, i);
  }

  enter(): void {
    const g = this.game;
    if (!this.dests.length) {
      g.scenes.push(new MessageScene(g, 'まだ とんで いける ばしょが ない。', () => this.finish(null)));
    }
  }

  private finish(id: string | null): void {
    if (this.game.scenes.top === this) this.game.scenes.pop();
    this.onPick(id);
  }

  private fly(): void {
    const d = this.dests[this.cursor];
    if (!d) return;
    this.game.audio.sfx('confirm');
    this.finish(d.id);
  }

  /** 押した向きに いちばん近い町へ */
  private moveDir(dx: number, dy: number): void {
    const cur = this.dests[this.cursor];
    if (!cur) return;
    let best = -1;
    let bestScore = Infinity;
    this.dests.forEach((d, i) => {
      if (i === this.cursor) return;
      const vx = d.x - cur.x;
      const vy = d.y - cur.y;
      const along = vx * dx + vy * dy;
      if (along <= 0) return;
      const across = Math.abs(vx * dy - vy * dx);
      const score = along + across * 2;
      if (score < bestScore) { bestScore = score; best = i; }
    });
    if (best >= 0) { this.cursor = best; this.game.audio.sfx('cursor'); }
    else this.game.audio.sfx('bump');
  }

  update(): void {
    const g = this.game;
    const inp = g.input;
    if (!this.dests.length) return;
    if (inp.repeat('up')) this.moveDir(0, -1);
    else if (inp.repeat('down')) this.moveDir(0, 1);
    else if (inp.repeat('left')) this.moveDir(-1, 0);
    else if (inp.repeat('right')) this.moveDir(1, 0);
    if (inp.pressed('b')) { g.audio.sfx('cancel'); this.finish(null); return; }
    if (inp.pressed('a')) { this.fly(); return; }
    const tap = inp.tap;
    if (!tap) return;
    if (hit(tap, BACK_BTN.x, BACK_BTN.y, BACK_BTN.w, BACK_BTN.h)) { g.audio.sfx('cancel'); this.finish(null); return; }
    if (hit(tap, FLY_BTN.x, FLY_BTN.y, FLY_BTN.w, FLY_BTN.h)) { this.fly(); return; }
    // いちばん近い町（24 ドット以内）。えらんでいる町を もう 1 度タップしたら とぶ
    let best = -1;
    let bestD = 24;
    this.dests.forEach((d, i) => {
      const dist = Math.hypot(d.x - tap.x, d.y - tap.y);
      if (dist < bestD) { bestD = dist; best = i; }
    });
    if (best < 0) return;
    if (best === this.cursor) { this.fly(); return; }
    this.cursor = best;
    g.audio.sfx('cursor');
  }

  render(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const f = g.font;
    ctx.fillStyle = '#203050';
    ctx.fillRect(0, 0, W, H);
    this.bg ??= buildMap(this.defs, this.game.save.campaign === 'soratsugi');
    ctx.fillStyle = UI.frameOuter;
    ctx.fillRect(MAP.x - 2, MAP.y - 2, MAP.w + 4, MAP.h + 4);
    ctx.drawImage(this.bg, MAP.x, MAP.y);

    // まだ行っていない町（灰色）
    for (const d of this.unvisited) this.marker(ctx, d, '#9098a8', '#505868', 4);
    // とべる町
    this.dests.forEach((d, i) => {
      if (i !== this.cursor) this.marker(ctx, d, '#e85848', '#702018', 5);
    });
    // いまいる場所
    if (this.here) {
      const bob = Math.floor(g.frame / 20) % 2;
      const { x, y } = this.here;
      ctx.fillStyle = UI.frameOuter;
      ctx.fillRect(Math.round(x) - 4, Math.round(y) - 15 - bob, 9, 9);
      ctx.fillStyle = '#f8f0a0';
      ctx.fillRect(Math.round(x) - 3, Math.round(y) - 14 - bob, 7, 7);
    }
    // えらんでいる町（大きく、点滅）
    const cur = this.dests[this.cursor];
    if (cur) {
      const on = Math.floor(g.frame / 12) % 2 === 0;
      this.marker(ctx, cur, on ? '#fff070' : '#f8b830', UI.frameOuter, 7);
      const s = 12 + (Math.floor(g.frame / 6) % 3);
      ctx.strokeStyle = '#fff8d0';
      ctx.lineWidth = 2;
      ctx.strokeRect(Math.round(cur.x) - s, Math.round(cur.y) - s, s * 2, s * 2);
    }

    drawWindow(ctx, 14, 14, Math.max(228, f.measure(this.title) + 34), 38);
    f.draw(ctx, this.title, 30, 25, UI.text, UI.shadow);
    drawWindow(ctx, BAR.x, BAR.y, BAR.w, BAR.h);
    f.draw(ctx, cur ? cur.name : '', BAR.x + 20, BAR.y + 19, UI.text, UI.shadow);
    this.button(ctx, 'とぶ', FLY_BTN, !!cur);
    this.button(ctx, 'もどる', BACK_BTN, true);
  }

  private marker(ctx: CanvasRenderingContext2D, d: Dest, fill: string, edge: string, r: number): void {
    const x = Math.round(d.x);
    const y = Math.round(d.y);
    ctx.fillStyle = edge;
    ctx.fillRect(x - r - 1, y - r - 1, r * 2 + 2, r * 2 + 2);
    ctx.fillStyle = fill;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(x - r, y - r, r * 2, 2);
  }

  private button(ctx: CanvasRenderingContext2D, label: string, b: { x: number; y: number; w: number; h: number }, enabled: boolean): void {
    const f = this.game.font;
    ctx.fillStyle = UI.frameOuter;
    ctx.fillRect(b.x + 1, b.y, b.w - 2, b.h);
    ctx.fillRect(b.x, b.y + 1, b.w, b.h - 2);
    ctx.fillStyle = enabled ? UI.fill : '#c8c8d0';
    ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
    ctx.fillStyle = UI.fillShade;
    ctx.fillRect(b.x + 2, b.y + b.h - 5, b.w - 4, 3);
    f.drawCenter(ctx, label, b.x + b.w / 2, b.y + 13, enabled ? UI.text : UI.dim, enabled ? UI.shadow : undefined);
  }
}
