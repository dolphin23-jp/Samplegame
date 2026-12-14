/**
 * フィールドの 描画の 流れ（FieldScene.render の 中身）。
 * 描画の順: 地面（かたまりごとに 焼いた 絵。ground.ts）→ 水・溶岩 → 橋 → 立っている物（木・草むら・建物・人・つれあるき・道具の 地形）を足元の y 順に
 *           → つれあるきの しるし → はじけとぶ 葉や いわ・水の底（terrainArt.ts）→ 天気と 時間帯の 色・灯り（fieldLight.ts）→ タッチの 道 → 暗さ → 地名の表示 → タッチの 部品 → 暗転。
 * 画面に 入る マスだけ 描く（カメラの まわり 数マス）。
 */
import { H, W } from '../engine/screen';
import { BUILDINGS, FLAT_DECOR } from '../world/assets';
import { drawWindow, UI } from '../ui/window';
import type { BitmapFont } from '../engine/font';
import { drawTides } from './fieldTide';
import { buildingImage, charSheet, playerSheet, propImage, specialTree, themeArt, type FieldArt, type Img } from './art';
import type { FieldScene } from './field';
import { actorPos, DIRS } from './fieldActor';
import { drawFollowerFx, followerDrawables } from './fieldFollower';
import { drawFieldGuides } from './fieldNav';
import {
  clumpAt, type Drawable, drawBoard, drawCapsule, drawChar, drawExclaim, drawSymbol, fenceImage, GRASS_FRONT, treeAt, wobble,
} from './fieldSprites';
import { drawSky, windowDrawables } from './fieldLight';
import { drawTimeIcon } from '../ui/timeIcon';
import { timeOfDay, type TimeOfDay } from '../game/clock';
import { drawGroundLayers, type Ground, groundNeed, prepareGround, pumpGround } from './ground';
import { objectsMaxH, objectsNear, present, tileAt } from './map';
import { hash, T, TILE } from './tiles';
import { drawRider } from './fieldRide';
import { drawPlayerSpecial, drawTerrainScreen, terrainDrawables } from './terrainArt';
import { drawWinds } from './fieldWind';
import { airRiding, drawAir } from './fieldAir';
import { drawFogs, drawNeedle } from './fieldFog';
import { drawQuicksand, drawSandGlow } from './fieldDesert';
import { drawMonActor, monSprite } from './fieldPush';
import { drawPropFx } from './mihateArt';
import { drawDarkness } from './fieldDark';
import { SNOW_FLAT_PROPS } from './mihateArtSnow';
import { coveredTiles, drawHaze, lookRock, lookRuin, lookSprite, lookTall, lookTree, lookTrees, sceneryDrawables } from './look';
import { drawBadgeGet } from '../ui/trainerCard';

/** カメラ: off は マップが 画面より 小さいときの 寄せ（画面の ドット）、c は 画面の 左上に 来る マップの ドット */
interface Camera { offX: number; offY: number; cx: number; cy: number }

export function renderField(s: FieldScene, ctx: CanvasRenderingContext2D): void {
  const art = s.art;
  const gr = s.ground;
  if (!art || !gr || !s.map) {
    ctx.fillStyle = '#101018';
    ctx.fillRect(0, 0, W, H);
    return;
  }
  const frame = s.game.frame;
  const m = s.map;
  const theme = m.def.theme;
  const [px, py] = actorPos(s.player);
  const cam = fieldCamera(s, px, py, frame);
  drawGround(s, ctx, gr, cam, frame);

  // 立っている物を 足もとの y 順に
  const ox = cam.offX - cam.cx;
  const oy = cam.offY - cam.cy;
  // 潮の 水・どろ・うきあし（fieldTide.ts）と かぜみちの 風の すじ（fieldWind.ts）。地面の すぐ 上
  drawTides(s, ctx, ox, oy, frame);
  drawWinds(s, ctx, ox, oy, frame);
  drawAir(s, ctx, ox, oy, frame);
  drawQuicksand(s, ctx, ox, oy, frame);
  const base = themeArt(art, theme);
  const ta = m.def.look ? { trees: lookTrees(m.def, base.trees), tall: lookTall(m.def, base.tall) } : base;
  const list: Drawable[] = [];
  tileDrawables(s, ctx, list, art, ta, cam, frame);
  objectDrawables(s, ctx, list, art, ox, oy, frame);
  sceneryDrawables(m, ctx, list, art, ox, oy);
  windowDrawables(s, ctx, list, ox, oy);
  followerDrawables(s, ctx, list, ox, oy, frame, ta.tall);
  actorDrawables(s, ctx, list, art, ta.tall, ox, oy, frame);
  terrainDrawables(s, ctx, list, art, cam.cx, cam.cy, ox, oy, frame);
  list.sort((a, b) => a.y - b.y).forEach((d) => d.draw());
  drawFollowerFx(s, ctx, ox, oy);
  drawTerrainScreen(s, ctx, ox, oy, frame);
  // たき火の 火の粉など（mihateArt.ts）と まよい霧（fieldFog.ts。時間帯の 色の 下）
  drawPropFx(s, ctx, ox, oy, frame);
  drawFogs(s, ctx, ox, oy, frame);
  drawHaze(m.def, ctx, ox, oy, frame);
  drawHiddenGlints(s, ctx, ox, oy, frame);

  // 画面 全体に かける もの（天気・時間帯の 色と 灯り。タッチの 道・UI は その 上）
  drawSky(s, ctx, ox, oy);
  drawSandGlow(s, ctx, ox, oy, frame);
  s.touch.render(ctx);
  drawDarkness(s, ctx, m.def, ox, oy, px + ox, py + oy, frame);
  drawFieldGuides(s, ctx, ox, oy, frame);
  drawNeedle(s, ctx, frame);
  if (s.banner) drawBanner(ctx, s.game.font, s.banner.text, s.banner.t, timeOfDay(s.time.minute));
  if (s.badgeShow) drawBadgeGet(ctx, s.game.font, s.badgeShow.id, s.badgeShow.t);
  s.touch.renderUi(ctx);
  if (s.fade > 0) {
    ctx.fillStyle = `rgba(8,8,12,${s.fade})`;
    ctx.fillRect(0, 0, W, H);
  }
}

/** カメラ（マップが画面より小さいときは真ん中に置く。ゆれ（shake）の あいだは 少し ずらす） */
function fieldCamera(s: FieldScene, px: number, py: number, frame: number): Camera {
  const m = s.map;
  const mw = m.w * TILE;
  const mh = m.h * TILE;
  const offX = mw < W ? Math.floor((W - mw) / 2) : 0;
  const offY = mh < H ? Math.floor((H - mh) / 2) : 0;
  let cx = mw < W ? 0 : Math.round(Math.max(0, Math.min(mw - W, px + TILE / 2 - W / 2)));
  let cy = mh < H ? 0 : Math.round(Math.max(0, Math.min(mh - H, py + TILE / 2 - H / 2)));
  if (s.shakeFrames > 0) { cx += (frame % 4 < 2 ? 2 : -2); cy += (frame % 6 < 3 ? 1 : -1); }
  return { offX, offY, cx, cy };
}

/** 地面（かたまりごとに 焼いた 絵）→ 水・溶岩 → 橋。描いたあと、まわりの かたまりを 少しずつ 先読みする */
function drawGround(s: FieldScene, ctx: CanvasRenderingContext2D, gr: Ground, cam: Camera, frame: number): void {
  const { offX, offY, cx, cy } = cam;
  ctx.fillStyle = '#08080c';
  ctx.fillRect(0, 0, W, H);
  drawGroundLayers(ctx, gr, s.scratch, offX, offY, cx, cy, frame);
  pumpGround(gr, { x: cx - offX, y: cy - offY, w: W, h: H });
}

/** マップに 入ったとき: 最初の 画面に 映る 地面を 先に 焼いておく（暗転の あいだに） */
export function warmFieldGround(s: FieldScene): void {
  if (!s.ground || !s.map) return;
  const [px, py] = actorPos(s.player);
  const { offX, offY, cx, cy } = fieldCamera(s, px, py, s.game.frame);
  prepareGround(s.ground, groundNeed(s.ground, offX, offY, cx, cy));
}

/** 地形の 立っている物（木・草むら・岩・看板・柱・柵）。画面の まわりの マスだけ */
function tileDrawables(s: FieldScene, ctx: CanvasRenderingContext2D, list: Drawable[], art: FieldArt,
  ta: { trees: Record<string, Img>; tall: Img[] }, cam: Camera, frame: number): void {
  const m = s.map;
  const theme = m.def.theme;
  const { cx, cy } = cam;
  const ox = cam.offX - cx;
  const oy = cam.offY - cy;
  const x0 = Math.floor(cx / TILE) - 2;
  const x1 = Math.floor((cx + W) / TILE) + 2;
  const y0 = Math.floor(cy / TILE) - 1;
  const y1 = Math.floor((cy + H) / TILE) + 4;
  const look = m.def.look;
  const cover = m.def.scenery ? coveredTiles(m) : null;
  const at = (x: number, y: number) => tileAt(m, x, y);
  for (let ty = Math.max(0, y0); ty <= Math.min(m.h - 1, y1); ty++) {
    for (let tx = Math.max(0, x0); tx <= Math.min(m.w - 1, x1); tx++) {
      const id = tileAt(m, tx, ty);
      const sx = tx * TILE + ox;
      const sy = ty * TILE + oy;
      const foot = ty * TILE + TILE - 1;
      if (cover?.has(ty * m.w + tx) && (id === T.TREE || id === T.ROCK || id === T.RUIN || id === T.PINE)) continue;
      if (id === T.TREE) {
        const [timg, jx, jy] = treeAt(m, ta.trees, tx, ty);
        const img = (look?.trees && lookTree(art, m.def, ta.trees, tx, ty)) || timg;
        list.push({ y: foot, draw: () => ctx.drawImage(img, sx + 16 - (img.width >> 1) + jx, sy + TILE - img.height + jy) });
      } else if (id === T.PINE || id === T.PALM) {
        const img = specialTree(art, id === T.PINE ? 'pine_snow' : 'palm');
        const jx = Math.floor(hash(tx, ty, 13) * 5) - 2;
        list.push({ y: foot, draw: () => ctx.drawImage(img, sx + 16 - (img.width >> 1) + jx, sy + TILE - img.height) });
      } else if (id === T.TALL) {
        const [img, jx, jy] = clumpAt(ta.tall, tx, ty);
        const dx = sx + 16 - (img.width >> 1) + jx + wobble(s.shaking, ty * m.w + tx);
        list.push({ y: ty * TILE + 18, draw: () => ctx.drawImage(img, dx, sy + TILE + 2 + jy - img.height) });
      } else if (id === T.ROCK) {
        const img = (look?.rocks && lookRock(art, m.def, tx, ty))
          || (theme === 'cave' || theme === 'volcano' || theme === 'mountain' || theme === 'canyon' || theme === 'desert' || theme === 'highland' || theme === 'fog_sea' ? propImage(art, 'boulder') : art.props.rock);
        list.push({ y: foot, draw: () => ctx.drawImage(img, sx + 16 - (img.width >> 1), sy + TILE - 2 - img.height) });
      } else if (id === T.SIGN) {
        const img = art.props.sign;
        list.push({ y: foot, draw: () => ctx.drawImage(img, sx + 16 - (img.width >> 1), sy + TILE - 1 - img.height) });
      } else if (id === T.RUIN) {
        const img = (look?.ruin && lookRuin(m, tx, ty, at)) || art.pillar[Math.floor(frame / 20) % art.pillar.length];
        list.push({ y: foot, draw: () => ctx.drawImage(img, sx + 16 - (img.width >> 1), sy + TILE - img.height) });
      } else if (id === T.FENCE) {
        const img = fenceImage(s.fences, tileAt(m, tx - 1, ty) === T.FENCE, tileAt(m, tx + 1, ty) === T.FENCE);
        list.push({ y: foot - 4, draw: () => ctx.drawImage(img, sx, sy) });
      }
    }
  }
}

/** マップの 置き物（建物・置き物・看板・落ちている道具・シンボル） */
function objectDrawables(s: FieldScene, ctx: CanvasRenderingContext2D, list: Drawable[], art: FieldArt, ox: number, oy: number, frame: number): void {
  const flags = s.game.save.flags;
  const m = s.map;
  const objs = m.def.objects ?? [];
  // 画面の まわりの 区画の 物だけ（下の 切り捨てと 同じ 範囲を、背の 高い 物の ぶん 広めに さがす）。番号の 順は 前と 同じ
  const near = objectsNear(m, Math.floor((-320 - ox) / TILE), Math.floor((-64 - objectsMaxH(m) - oy) / TILE),
    Math.ceil((W + 64 - ox) / TILE), Math.ceil((H + 320 - oy) / TILE));
  for (const i of near) {
    const o = objs[i];
    if (!present(o, flags)) continue;
    const sx = o.x * TILE + ox;
    const sy = o.y * TILE + oy;
    // 背の高い 建物や 置き物は 上の はしが 画面の 外でも 足もとが 見えて いれば 描く
    const oh = o.kind === 'building' ? BUILDINGS[o.sprite].h * TILE : o.kind === 'decor' ? (o.h ?? 1) * TILE : TILE;
    if (sx < -320 || sx > W + 64 || sy + oh < -64 || sy > H + 320) continue;
    if (o.kind === 'building') {
      const b = BUILDINGS[o.sprite];
      const img = buildingImage(o.sprite, b.w, b.h, m.def.look?.buildings);
      const foot = (o.y + b.h) * TILE - 1;
      // 絵の扉は絵の真ん中にあるので、扉のマスの真ん中にそろえる（幅が偶数の建物は半マス右へ）
      list.push({ y: foot, draw: () => ctx.drawImage(img, sx + b.door[0] * TILE + (TILE >> 1) - (img.width >> 1), sy + b.h * TILE + 3 - img.height) });
    } else if (o.kind === 'decor') {
      const spr = lookSprite(m.def, o.sprite);
      const img = propImage(art, spr);
      const flat = spr === 'rug' || spr === 'window' || FLAT_DECOR.has(spr) || SNOW_FLAT_PROPS.has(spr);
      const fw = o.w ?? 1;
      const fh = o.h ?? 1;
      const y = flat ? o.y * TILE : (o.y + fh) * TILE - 1;
      list.push({ y, draw: () => ctx.drawImage(img, sx + ((fw * TILE) >> 1) - (img.width >> 1), sy + fh * TILE - 2 - img.height + (flat ? 2 : 0)) });
    } else if (o.kind === 'sign' && o.style !== 'none') {
      const img = o.style === 'board' ? propImage(art, 'sign_board') : art.props.sign;
      list.push({ y: o.y * TILE + TILE - 1, draw: () => ctx.drawImage(img, sx + 16 - (img.width >> 1), sy + TILE - 1 - img.height) });
    } else if (o.kind === 'item' && !o.hidden) {
      list.push({ y: o.y * TILE + TILE - 2, draw: () => drawCapsule(ctx, sx, sy) });
    } else if (o.kind === 'symbol') {
      list.push({ y: o.y * TILE + TILE - 2, draw: () => drawSymbol(ctx, o, sx, sy, frame) });
    }
  }
}

/** ひかる はりばこ（本編の 依頼 Q03 の ほうび。world/mihate/irai/common.ts の QF.haribakoGlow） */
const HARIBAKO_GLOW = 'mh_haribako_hikari';

/** 霧の 中（まよい霧の ある マップか 霧の 天気）で かくれた 道具が ちかちか ひかる（はりばこが ひかって いる とき） */
function drawHiddenGlints(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number): void {
  const flags = s.game.save.flags;
  if (!flags[HARIBAKO_GLOW]) return;
  const m = s.map;
  if (!m.def.fogs?.length && s.weather !== 'fog') return;
  for (const o of m.def.objects ?? []) {
    if (o.kind !== 'item' || !o.hidden || !present(o, flags)) continue;
    const sx = o.x * TILE + ox + 16;
    const sy = o.y * TILE + oy + 16;
    if (sx < -16 || sx > W + 16 || sy < -16 || sy > H + 16) continue;
    // 40 フレームに 1 ど、マスごとに ずらして またたく
    const t = (frame + o.x * 7 + o.y * 13) % 40;
    if (t >= 16) continue;
    const r = t < 8 ? t >> 1 : (16 - t) >> 1;
    ctx.fillStyle = '#fff8c0';
    ctx.fillRect(sx - r, sy, r * 2 + 1, 1);
    ctx.fillRect(sx, sy - r, 1, r * 2 + 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 1, sy - 1, 3, 3);
  }
}

/** 人（町の人・トレーナー・主人公。なみのり中は うしおボード）と、草むらの中なら 足もとを かくす 手前の草 */
function actorDrawables(s: FieldScene, ctx: CanvasRenderingContext2D, list: Drawable[], art: FieldArt, tall: Img[], ox: number, oy: number, frame: number): void {
  const m = s.map;
  for (const a of [...s.actors, s.player]) {
    if (!a.visible) continue;
    const [ax, ay] = actorPos(a);
    const sx = ax + ox;
    const sy = ay + oy;
    if (sx < -64 || sx > W + 32 || sy < -64 || sy > H + 64) continue;
    // こおりの 床で すべって いる 主人公は 足を うごかさない
    const stepFrame: 0 | 1 | 2 = a.progress > TILE / 2 && a.jump === 0 && !(a === s.player && (s.iceRide || airRiding(s))) ? (a.step ? 1 : 2) : 0;
    // モンスターの 人（群れ・押して 運ぶ 子。fieldPush.ts）
    const mon = a === s.player ? null : monSprite(a.sprite);
    if (mon) {
      list.push({ y: a.y * TILE - DIRS[a.facing][1] * a.progress + TILE - 2, draw: () => { drawMonActor(ctx, a, mon, sx, sy, frame); if (a.exclaim > 0) drawExclaim(ctx, sx, sy); } });
      continue;
    }
    const sheet = a === s.player ? playerSheet(art, s.game.save.campaign) : charSheet(art, a.sprite);
    const footY = a.y * TILE - DIRS[a.facing][1] * a.progress + TILE - 2;
    const surf = a === s.player && s.surfing;
    list.push({ y: footY, draw: () => {
      // 乗っている・滑空・もぐる・つたを のぼる ときの 主人公（fieldRide.ts・terrainArt.ts）
      if (a === s.player && ((s.riding && drawRider(s, ctx, sheet, sx, sy, frame)) || drawPlayerSpecial(s, ctx, sheet, sx, sy, oy, frame))) return;
      if (surf) drawBoard(ctx, sx, sy, frame);
      drawChar(ctx, sheet, sx, sy - (surf ? 6 + Math.round(Math.sin(frame / 12)) : 0), a.facing, stepFrame, !surf && a.jump === 0);
      if (a.exclaim > 0) drawExclaim(ctx, sx, sy);
    } });
    // 草むらの中にいるときは、足元を手前の草で隠す
    if (tileAt(m, a.x, a.y) === T.TALL && a.progress < TILE / 2 && a.jump === 0) {
      const [img, jx, jy] = clumpAt(tall, a.x, a.y);
      const dx = a.x * TILE + ox + 16 - (img.width >> 1) + jx + wobble(s.shaking, a.y * m.w + a.x);
      const top = img.height - GRASS_FRONT;
      list.push({
        y: footY + 0.5,
        draw: () => ctx.drawImage(img, 0, top, img.width, GRASS_FRONT, dx, a.y * TILE + oy + TILE + 2 + jy - GRASS_FRONT, img.width, GRASS_FRONT),
      });
    }
  }
}

/** 地名の 表示（上から すべりこみ、しばらくして もどる）。右に 時間帯の 小さな 絵 */
function drawBanner(ctx: CanvasRenderingContext2D, f: BitmapFont, text: string, t: number, time?: TimeOfDay): void {
  const w = f.measure(text) + 40 + (time ? 19 : 0);
  const slide = t < 16 ? (16 - t) * 4 : t > 150 ? (t - 150) * 4 : 0;
  drawWindow(ctx, 6, 6 - slide, w, 36);
  f.draw(ctx, text, 26, 15 - slide, UI.text, UI.shadow);
  if (time) drawTimeIcon(ctx, 6 + w - 33, 18 - slide, time);
}
