/**
 * モンスターの絵を描く（新しい絵は使わない。いまの絵を のばす・ずらす・色を のせる だけ）。
 *
 * - 休みの動き（体つきで かえる）: ふつう・小さい = 息をする（上下に 1〜2px のびる）、重い = ゆっくり わずかに、
 *   飛ぶ = 上下に ただよい 羽ばたく、浮く = ゆっくり上下＋横に ゆらゆら（よこ帯ごとに ずらす）。
 * - 技の動き（player.ts の Motion）・出し入れの拡大縮小・たおれて沈む・白く光る・状態異常の色。
 * - 当たり判定や演出の基準（battleScene の monRect / center）は 休んでいる位置のまま。動きは 数 px なので ずれない。
 * - 毎フレームの new は しない。色をのせるときは 作業用のキャンバス 1 枚を 使いまわす。
 */
import type { MajorStatus } from '../../data/schema';
import { SIZE_CLASS } from '../../data/sizes';
import { SPECIES } from '../../data/species';
import { spriteBounds, type Img } from '../../game/sprites';
import { parJolt } from './ambient';
import type { Motion } from './player';

/** 体つき（休みの動き） */
export type Body = 'normal' | 'small' | 'heavy' | 'fly' | 'hover' | 'float';

/** 大きな体で ゆったり 空に うかぶもの */
const HOVER = new Set(['kumoei', 'amakakeru', 'tenkuuki']);
/** ふわふわ 浮かぶもの（ゴースト・ふゆう の ほかに、雲・わた・くらげ・星・龍の 雲など 見た目で） */
const FLOAT = new Set([
  'watabo', 'watagumo', 'birikura', 'dengasa', 'mokumoku', 'raiun', 'kiraboshi', 'daikichi', 'kujiko', 'sorakko',
  'kumotatsu', 'unryu', 'shiokaze', 'kazebukuro', 'senbazuru', 'fuuriri', 'shimakujira',
]);

const bodies = new Map<string, Body>();

export function bodyOf(species: string): Body {
  const hit = bodies.get(species);
  if (hit) return hit;
  const sp = SPECIES[species];
  let b: Body = 'normal';
  if (sp) {
    const size = SIZE_CLASS[species] ?? 'M';
    const lev = sp.abilities.includes('levitate') || sp.hidden === 'levitate';
    if (HOVER.has(species)) b = 'hover';
    else if (FLOAT.has(species) || sp.types.includes('ghost') || lev) b = 'float';
    else if (sp.types.includes('flying')) b = 'fly';
    else if (sp.dex.weight >= 150 || size === 'XL' || size === 'XXL') b = 'heavy';
    else if (size === 'XS' || size === 'S') b = 'small';
  }
  bodies.set(species, b);
  return b;
}

/** 体つきごとの 休みの動き（周期は フレーム） */
interface Idle {
  /** 息: のびる px と 周期 */
  breath: number; breathT: number;
  /** 上下: px と 周期 */
  bob: number; bobT: number;
  /** 羽ばたき（横の のび 割合）と 周期 */
  flap: number; flapT: number;
  /** よこ帯の ゆれ px（浮くもの） */
  sway: number;
}
const IDLE: Record<Body, Idle> = {
  normal: { breath: 2, breathT: 84, bob: 0, bobT: 1, flap: 0, flapT: 1, sway: 0 },
  small: { breath: 2, breathT: 60, bob: 1, bobT: 60, flap: 0, flapT: 1, sway: 0 },
  heavy: { breath: 2, breathT: 150, bob: 0, bobT: 1, flap: 0, flapT: 1, sway: 0 },
  fly: { breath: 0, breathT: 1, bob: 4, bobT: 52, flap: 0.025, flapT: 13, sway: 0 },
  hover: { breath: 2, breathT: 120, bob: 3, bobT: 120, flap: 0, flapT: 1, sway: 0 },
  float: { breath: 1, breathT: 96, bob: 3, bobT: 100, flap: 0, flapT: 1, sway: 1.6 },
};

/** 描くときの 表示の状態（battleScene の Disp の一部） */
export interface MonView {
  visible: boolean;
  flash: number;
  offX: number;
  offY: number;
  scale: number;
  white: number;
  sink: number;
  status: MajorStatus | null;
  snap: { species: string } | null;
}

const TAU = Math.PI * 2;
/** よこ帯の 高さ（px。1 ドット = 2px なので 偶数） */
const BAND = 4;

export class MonDrawer {
  private tmp: HTMLCanvasElement | null = null;
  /** 休みの動きで 持ち上がった px（状態異常の 粒も いっしょに 動かす）。表示の 番号（slot * 2 + side）ごと */
  readonly lift: number[] = [0, 0, 0, 0];

  /**
   * 1 体を描く。p は 表示の 番号（slot * 2 + side。奇数が あいて）。base は 絵の下端の中央（足元）。t は 画面の フレーム。
   * stopped: ヒットストップ中（点滅せず 白く光る）
   */
  draw(ctx: CanvasRenderingContext2D, p: number, img: Img, base: { x: number; y: number }, d: MonView, m: Motion, t: number, stopped: boolean): void {
    this.lift[p] = 0;
    if (!d.visible || !d.snap) return;
    if (!stopped && d.flash > 0 && Math.floor(d.flash / 3) % 2 === 0) return;
    const st = d.status;
    const frozen = st === 'frz';
    const iw = img.width;
    const ih = img.height;
    // ---- 休みの動き（出し入れ・沈む・技の動きの あいだも つづける。こおりは 止まる）
    let stretch = 0;
    let bob = 0;
    let flap = 0;
    let sway = 0;
    if (!frozen && d.scale === 1 && d.sink === 0 && m.park === 0) {
      const q = IDLE[bodyOf(d.snap.species)];
      const slow = st === 'slp' ? 1.7 : 1;
      const ph = p * 37;
      if (q.breath) stretch = Math.round(((1 - Math.cos(((t + ph) * TAU) / (q.breathT * slow))) / 2) * q.breath);
      if (q.bob) bob = Math.round(Math.sin(((t + ph) * TAU) / (q.bobT * slow)) * q.bob * (st === 'slp' ? 0.4 : 1));
      if (q.flap && st !== 'slp') flap = Math.sin(((t + ph) * TAU) / q.flapT) * q.flap;
      if (q.sway && st !== 'slp') sway = q.sway;
    }
    // まひ: 火花の ときに ぴくっと
    const jolt = st === 'par' && parJolt(t) ? ((t >> 1) % 2 ? 2 : -2) : 0;
    const sx = d.scale * m.sx * (1 + flap);
    const sy = d.scale * m.sy;
    const w = Math.max(1, Math.round(iw * Math.abs(sx)));
    const h = Math.max(1, Math.round(ih * sy)) + stretch;
    const cx = base.x + d.offX + m.ox + jolt;
    const x = Math.round(cx - w / 2);
    const y = Math.round(base.y - h + d.offY + m.oy + bob);
    this.lift[p] = Math.min(0, bob) - stretch;
    // ---- 色（白く光る・状態異常）
    let white = Math.max(d.white, m.white);
    if (stopped) white = Math.max(white, 0.85);
    let tint: string | null = null;
    let tintA = 0;
    if (frozen) { tint = '#8ee0ff'; tintA = 0.3; white = Math.max(white, 0.2); }
    else if (st === 'par' && jolt) { tint = '#fff060'; tintA = 0.45; }
    else if (st === 'brn') { tint = '#ff5020'; tintA = 0.24 * Math.max(0, Math.sin((t * TAU) / 90)) ** 2; }
    else if (st === 'psn' || st === 'tox') { tint = '#b040e0'; tintA = (st === 'tox' ? 0.3 : 0.22) * Math.max(0, Math.sin((t * TAU) / 110)) ** 2; }
    const src: Img = white > 0.01 || tintA > 0.01 ? this.paint(img, tint, tintA, white, frozen) : img;
    // ---- 足元の影（敵だけ。味方の足元はメッセージ欄の下）。浮いているほど 小さく うすく
    const sink = Math.max(d.sink, m.crop);
    if ((p & 1) === 1 && d.scale > 0.5 && sink === 0 && m.park === 0) {
      const b = spriteBounds(img);
      const up = Math.max(0, -(bob + Math.min(0, m.oy)));
      const k = Math.max(0.5, 1 - up / 60);
      const rx = Math.max(14, b.w * 0.36) * d.scale * k;
      ctx.globalAlpha = 0.16 * k;
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.ellipse(base.x + d.offX + m.ox, base.y - 4, rx, Math.min(10, Math.max(5, rx * 0.16)), 0, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // ---- 沈む（たおれた・もぐる）: 上の方だけを 足元に そろえて描く
    if (sink > 0) {
      if (sink >= 1) return;
      const vis = Math.max(1, Math.round(ih * (1 - sink)));
      const vh = Math.max(1, Math.round(vis * (h / ih)));
      ctx.drawImage(src, 0, 0, iw, vis, x, y + (h - vh), w, vh);
      return;
    }
    if (sx < 0) {
      // 回る（裏返し）
      ctx.save();
      ctx.translate(Math.round(cx), 0);
      ctx.scale(-1, 1);
      ctx.drawImage(src, 0, 0, iw, ih, -Math.round(w / 2), y, w, h);
      ctx.restore();
      return;
    }
    if (sway > 0) {
      // よこ帯ごとに ずらして ゆらゆら（上ほど 大きく）
      const fy = h / ih;
      for (let by = 0; by < ih; by += BAND) {
        const bh = Math.min(BAND, ih - by);
        const k = 1 - by / ih;
        const off = Math.round(Math.sin((t + p * 50) / 16 + by / 22) * sway * (0.4 + 0.6 * k));
        const dy = Math.round(y + by * fy);
        const dh = Math.round(y + (by + bh) * fy) - dy;
        if (dh > 0) ctx.drawImage(src, 0, by, iw, bh, x + off, dy, w, dh);
      }
      return;
    }
    ctx.drawImage(src, 0, 0, iw, ih, x, y, w, h);
  }

  /** 色を のせた 絵（作業用の キャンバスに描く。描いたら すぐ使う） */
  /** 色をのせた スプライトを 使いまわしの キャンバスに 描く（ice: 色相ごと 氷の 青に 置きかえる） */
  private paint(img: Img, tint: string | null, tintA: number, white: number, ice: boolean): HTMLCanvasElement {
    let c = this.tmp;
    if (!c) {
      c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      this.tmp = c;
    }
    if (c.width < img.width || c.height < img.height) {
      c.width = Math.max(c.width, img.width);
      c.height = Math.max(c.height, img.height);
    }
    const g = c.getContext('2d')!;
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.clearRect(0, 0, img.width, img.height);
    g.drawImage(img, 0, 0);
    if (ice) {
      // 明るさは そのまま 色だけ 氷の 青へ → 形を もどす
      g.globalCompositeOperation = 'color';
      g.fillStyle = '#48b8ff';
      g.fillRect(0, 0, img.width, img.height);
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(img, 0, 0);
    }
    g.globalCompositeOperation = 'source-atop';
    if (tint && tintA > 0.01) {
      g.globalAlpha = tintA;
      g.fillStyle = tint;
      g.fillRect(0, 0, img.width, img.height);
    }
    if (white > 0.01) {
      g.globalAlpha = Math.min(1, white);
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, img.width, img.height);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    return c;
  }
}
