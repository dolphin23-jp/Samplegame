/**
 * ライド（のりくら）を フィールドに つなぐ所（きまりは game/ride.ts）:
 * 乗る・おりる（キーの c・タッチの「のる」ボタン・バッグ）、自動で おりる、速さ、乗っている 絵、開発用の __game.debug。
 *
 * 絵: 乗る モンスターの つれあるきの 絵（public/sprites/follow/<id>.png）を 少し 大きく 描き（M より 小さい 種族は 1.25 倍）、
 * その 背に 主人公の 上半身（歩く 絵の 腰から 上）を のせる。正面を 向いている ときは 主人公を 先に 描いて
 * モンスターの 頭の うしろに すわって 見えるように する。乗っている 間は つれあるきを 出さない。
 */
import { playCry } from '../audio/cry';
import type { Game } from '../engine/scene';
import { canDismountOn, mountFor, mountScale, moveSpeed, RIDE_REFUSAL_TEXT, rideRefusal } from '../game/ride';
import { hasItem } from '../game/state';
import { TOOL } from '../game/tools';
import type { FieldScene } from './field';
import type { Img } from './art';
import { CHAR_W, frameIndex } from './characters';
import { followSprite, FOLLOW_FRAMES } from './followArt';
import { tileAt } from './map';
import { T, TILE } from './tiles';

/** 主人公の 歩く 絵の 腰の 高さ（コマの 上から。ここより 上を 乗っている 絵に 使う） */
const WAIST = 34;

/** 背の 高さ（絵の 高さに 対する 割合）の 種族ごとの なおし（首が 長い・背が 低い など。絵を 見て きめた） */
const SEAT: Record<string, number> = {
  hikeri: 0.56, nishikimori: 0.56, ginsetsu: 0.58, kazamidori: 0.5, nagakubi: 0.5, kodairyu: 0.52, torokkon: 0.72,
  tamategame: 0.66, maruuroko: 0.62, hanzaki: 0.56, kirizou: 0.6,
};

/** 乗る モンスター（いまの 手持ちから） */
export function currentMount(s: FieldScene): string {
  return mountFor(s.game.save.party).species;
}

/** 主人公の 1 フレームの 速さ（歩き 2・走り 4・ライド 8） */
export function playerSpeed(s: FieldScene, run: boolean): number {
  return moveSpeed({ riding: s.riding, surfing: s.surfing, run });
}

/** のりくらを もっていて、ボタンを 出す マップか（屋内では 出さない） */
export function rideButtonShown(s: FieldScene): boolean {
  return !!s.map && hasItem(s.game.save, TOOL.ride) && !s.map.def.indoor;
}

/** 乗る・おりる（キーの c・「のる」ボタン・バッグ） */
export function toggleRide(s: FieldScene): void {
  const g = s.game;
  const p = s.player;
  if (s.busy || s.runner.running || p.progress > 0 || !s.map) return;
  if (!hasItem(g.save, TOOL.ride)) return;
  s.touch.cancel();
  if (s.riding) {
    if (!canDismountOn(tileAt(s.map, p.x, p.y))) {
      void s.runner.run(async (sc) => sc.say(RIDE_REFUSAL_TEXT.rideOnly));
      return;
    }
    dismount(s);
    g.audio.sfx('cancel');
    return;
  }
  const why = rideRefusal({ def: s.map.def, surfing: s.surfing });
  if (why) {
    void s.runner.run(async (sc) => sc.say(RIDE_REFUSAL_TEXT[why]));
    return;
  }
  mount(s);
}

/** 乗る（つれあるきは 背の 下に かくれる） */
export function mount(s: FieldScene, quiet = false): void {
  const p = s.player;
  s.riding = true;
  s.rideT0 = s.game.frame;
  s.followPoof = { x: p.x * TILE, y: p.y * TILE, t: 0 };
  s.follow = { ...s.follow, x: p.x, y: p.y, fromX: p.x, fromY: p.y, hidden: true, jump: false };
  const sp = currentMount(s);
  void followSprite.load(sp);
  if (quiet) return;
  s.game.audio.sfx('jump');
  void playCry(s.game, sp).catch(() => undefined);
}

/** おりる（つれあるきは 次の 1 歩で 出てくる） */
export function dismount(s: FieldScene): void {
  if (!s.riding) return;
  const p = s.player;
  s.riding = false;
  s.followPoof = { x: p.x * TILE, y: p.y * TILE, t: 0 };
}

/** マップに 入った: 乗れない マップなら おりる。セーブから はじめて 乗っている はずの 所（すな・ゆき）なら 乗る */
export function rideOnEnter(s: FieldScene, first: boolean): void {
  const def = s.map.def;
  const p = s.player;
  if (s.riding && (rideRefusal({ def, surfing: s.surfing }) || s.surfing)) dismount(s);
  if (!s.riding && first && !canDismountOn(tileAt(s.map, p.x, p.y)) && hasItem(s.game.save, TOOL.ride)) mount(s, true);
  if (s.riding) void followSprite.load(currentMount(s));
}

// ------------------------------------------------------------ 絵
/**
 * 乗っている 主人公を 描く（sx, sy は 主人公の マスの 左上の 画面の 位置）。
 * 乗る モンスターの 絵が まだ 読めて いなければ false（ふつうに 歩く 絵を 描く）
 */
export function drawRider(s: FieldScene, ctx: CanvasRenderingContext2D, sheet: Img, sx: number, sy: number, frame: number): boolean {
  const species = currentMount(s);
  const img = followSprite.get(species);
  if (!img) return false;
  const p = s.player;
  const k = mountScale(species);
  const fw = img.width / FOLLOW_FRAMES;
  const fh = img.height;
  const dw = Math.round(fw * k);
  const dh = Math.round(fh * k);
  const moving = p.progress > 0;
  // コマ（下・上・左。右は 左を 反転）と 一歩。走ると はやく 足を 入れかえる
  let col = p.facing === 'up' ? 2 : p.facing === 'down' ? 0 : 4;
  const phase = moving ? Math.floor((frame / 3)) % 2 : Math.floor(frame / 32) % 2;
  if (phase) col += 1;
  // はずみ（乗った 直後の ぴょん・走る ゆれ・息）
  const since = frame - s.rideT0;
  const hopUp = since < 12 ? Math.round(Math.sin((since / 12) * Math.PI) * 7) : 0;
  const bob = moving ? (phase ? 2 : 0) : 0;
  const t = tileAt(s.map, p.x, p.y);
  const sink = t === T.DEEPSNOW && p.progress < TILE / 2 ? 5 : 0;
  const foot = Math.round(sy) + TILE - 2;
  const cx = Math.round(sx) + (TILE >> 1);
  const mx = cx - (dw >> 1);
  const my = foot - dh - bob - hopUp + sink;
  // 影
  const sw = Math.max(14, Math.min(44, Math.round(dw * 0.62)));
  ctx.fillStyle = 'rgba(8,24,12,0.3)';
  ctx.fillRect(cx - (sw >> 1), foot - 2, sw, 3);
  ctx.fillRect(cx - (sw >> 1) + 3, foot - 3, sw - 6, 5);
  // 背の 高さと 主人公の 位置
  const seat = SEAT[species] ?? (p.facing === 'down' ? 0.56 : 0.6);
  const seatY = my + Math.round(dh * (1 - seat));
  const flip = p.facing === 'right';
  const lean = p.facing === 'left' ? 2 : p.facing === 'right' ? -2 : 0;
  const rx = cx - (CHAR_W >> 1) + lean;
  const ry = seatY - WAIST + 3 - (moving && !phase ? 1 : 0);
  const riderFrame = frameIndex(p.facing, 0);
  const drawMount = () => {
    ctx.save();
    if (sink) { ctx.beginPath(); ctx.rect(mx - 4, my - 4, dw + 8, foot - my + 4 - sink + 2); ctx.clip(); }
    if (flip) {
      ctx.translate(mx + dw, my);
      ctx.scale(-1, 1);
      ctx.drawImage(img, col * fw, 0, fw, fh, 0, 0, dw, dh);
    } else ctx.drawImage(img, col * fw, 0, fw, fh, mx, my, dw, dh);
    ctx.restore();
    if (sink) drawSnowRim(ctx, cx, foot, dw, frame);
  };
  const drawRiderBody = () => ctx.drawImage(sheet, riderFrame * CHAR_W, 0, CHAR_W, WAIST, rx, ry, CHAR_W, WAIST);
  if (p.facing === 'down') {
    // 正面: 主人公は モンスターの 頭の うしろ。くらの はしだけ 見せる
    drawRiderBody();
    drawMount();
  } else {
    drawMount();
    drawSaddle(ctx, cx + lean, seatY + 1, p.facing);
    if (p.facing !== 'up') drawLeg(ctx, cx + lean, seatY, p.facing);
    drawRiderBody();
  }
  if (moving && t === T.SOFTSAND) drawDust(ctx, cx, foot, p.facing, frame, '#e8d0a0');
  if (moving && t === T.DEEPSNOW) drawDust(ctx, cx, foot, p.facing, frame, '#f4f8ff');
  return true;
}

/** のりくら（くら と しきもの） */
function drawSaddle(ctx: CanvasRenderingContext2D, cx: number, y: number, facing: string): void {
  const w = facing === 'up' ? 18 : 20;
  const x = cx - (w >> 1);
  ctx.fillStyle = '#3a1e10';
  ctx.fillRect(x - 1, y - 1, w + 2, 7);
  ctx.fillStyle = '#b8402c';
  ctx.fillRect(x, y, w, 5);
  ctx.fillStyle = '#e8b048';
  ctx.fillRect(x, y + 3, w, 1);
  ctx.fillStyle = '#8a5028';
  ctx.fillRect(x + 4, y - 2, w - 8, 3);
  ctx.fillStyle = '#c88848';
  ctx.fillRect(x + 5, y - 2, w - 10, 1);
}

/** 横から 見た ときの 足（くらから たれる） */
function drawLeg(ctx: CanvasRenderingContext2D, cx: number, seatY: number, facing: string): void {
  const x = facing === 'left' ? cx - 1 : cx - 5;
  ctx.fillStyle = '#141a30';
  ctx.fillRect(x - 1, seatY + 1, 8, 11);
  ctx.fillStyle = '#26345c';
  ctx.fillRect(x, seatY + 2, 6, 8);
  ctx.fillStyle = '#5a3418';
  ctx.fillRect(facing === 'left' ? x - 2 : x, seatY + 9, 8, 3);
  ctx.fillStyle = '#8a5a30';
  ctx.fillRect(facing === 'left' ? x - 1 : x + 1, seatY + 9, 5, 1);
}

/** 走ると 足もとに 立つ すなけむり・ゆきけむり */
function drawDust(ctx: CanvasRenderingContext2D, cx: number, foot: number, facing: string, frame: number, color: string): void {
  const back = facing === 'left' ? 1 : facing === 'right' ? -1 : 0;
  const vy = facing === 'up' ? 1 : facing === 'down' ? -1 : 0;
  for (let i = 0; i < 3; i++) {
    const a = ((frame + i * 5) % 15) / 15;
    const x = cx + back * (8 + a * 14) + (i - 1) * 6;
    const y = foot - 2 + vy * a * 10 - a * 4;
    const r = 2 + a * 4;
    ctx.globalAlpha = 0.55 * (1 - a);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(Math.round(x), Math.round(y), r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** ふかい ゆきに しずんだ 足もとの ゆきの ふち（足に かかる まるい こぶ。両はしは ひくく） */
function drawSnowRim(ctx: CanvasRenderingContext2D, cx: number, foot: number, dw: number, frame: number): void {
  const w = Math.max(18, Math.round(dw * 0.86));
  const x0 = cx - (w >> 1);
  for (let i = 0; i < w; i++) {
    const t = (i + 0.5) / w * 2 - 1;
    const h = Math.max(1, Math.round((1 - t * t) * 5 + Math.sin(i * 0.8 + (frame >> 3)) * 1.2));
    const y = foot - 1 - h;
    ctx.fillStyle = '#8ea6d8';
    ctx.fillRect(x0 + i, y + h - 1, 1, 2);
    ctx.fillStyle = i % 4 === 1 ? '#dfe8fa' : '#f4f8ff';
    ctx.fillRect(x0 + i, y, 1, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x0 + i, y, 1, 1);
  }
}

// ------------------------------------------------------------ 開発用
let installed = false;
let activeField: FieldScene | null = null;
/**
 * 開発用の 上書き（__game.debug に たす）:
 *   __game.debug.giveTools()   道具を ぜんぶ もらう（のりくら・うきぐ・…・はりばこ）
 *   __game.debug.toolTest()    道具を ぜんぶ もらって 試しの マップ（dev_tools。ふつうには 行けない）へ
 */
export function installRideDebug(game: Game, field: FieldScene): void {
  activeField = field;
  if (installed) return;
  installed = true;
  const g = game as Game & { debug?: Record<string, unknown> };
  const giveTools = (): void => {
    for (const id of [...Object.values(TOOL), 'harikobako']) game.save.bag[id] = 1;
  };
  g.debug = {
    ...(g.debug ?? {}),
    giveTools,
    async toolTest(x = 4, y = 20): Promise<void> {
      giveTools();
      if (activeField) await activeField.loadMap('dev_tools', x, y, 'up');
    },
  };
}
