/**
 * バトル画面の 描画（BattleScene.render の 中身）。
 * 描く順: 背景 → 足場 → 演出の 地面 → トレーナー → モンスター（奥から。カプセルは 敵と 味方の あいだ）→ 光の粒 →
 *         演出の 手前・画面全体 → HP の 窓 → 札（能力ランク・場の ようす）→ ねらいの しるし → わざ・メッセージ・コマンド →
 *         くわしい窓・ようすの窓 → レベルアップの 窓 → はじまりの 黒い帯 → 暗転。
 * タッチ向けの 部品（ボタン・札・くわしい窓）の 絵は battleHud.ts。
 */
import { MOVES } from '../data/moves';
import type { MajorStatus } from '../data/schema';
import { effectiveness, TYPE_COLORS, type TypeId } from '../data/types';
import { H, W } from '../engine/screen';
import { isFainted, speciesOf, type Monster } from '../game/monster';
import { playerLook } from '../game/playerLook';
import { trainerSprite } from '../game/trainerSprites';
import { MSG_BOX } from '../ui/message';
import { drawWindow, UI } from '../ui/window';
import { battleBackground, drawPlatform } from './backdrop';
import { isPeekLearned, prevChooser } from './battleCommand';
import {
  drawChip, drawChipColumn, drawChipRow, drawChipsRight, drawColorButton, drawMonInfo, drawMoveButton, drawMoveDetail, effectChip,
  chipWidth, type Chip,
} from './battleHud';
import {
  ALLY, ALLY_BOX, ALLY_PLAT, BACK_BTN, CMD_BOX, cmdRect, D_ALLY, D_ALLY_RX, D_BALLS_Y, D_BOX_W, D_ENEMY, D_ENEMY_RX, dBox, DRAW_ORDER,
  ENEMY, ENEMY_BOX, ENEMY_PLAT, INFO_ORDER, INTEL_BTN_CMD, INTEL_BTN_MOVES, moveRect, posOf, sideOf, slotOf,
} from './battleLayout';
import type { BattleScene } from './battleScene';

const CMD = ['たたかう', 'バッグ', 'モンスター', 'にげる'];
/** タッグの 味方トレーナーの 札の 色 */
const PARTNER_COLOR = '#d07838';
const CMD_COLORS = ['#e06048', '#e0a030', '#48a860', '#4878d8'];

const STATUS_LABEL: Record<MajorStatus, [string, string]> = {
  psn: ['どく', '#a050b0'], tox: ['もうどく', '#802890'], brn: ['やけど', '#e06830'], par: ['まひ', '#c8a820'],
  slp: ['ねむり', '#8890a0'], frz: ['こおり', '#58a8d8'],
};

export function renderBattle(s: BattleScene, ctx: CanvasRenderingContext2D): void {
  ctx.save();
  s.fx.camera(ctx);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(battleBackground(s.setup.symbol || s.setup.legend ? s.setup.bg : s.setup.bg), 0, 0, W, H);
  if (s.setup.symbol || s.setup.legend) {
    ctx.fillStyle = 'rgba(40,20,80,0.18)';
    ctx.fillRect(0, 0, W, H);
  }
  if (s.double) {
    // 1 体ずつの 足場（奥から）
    for (const p of DRAW_ORDER) {
      const a = s.anchor(p);
      if (sideOf(p) === 1) drawPlatform(ctx, s.setup.bg, a.x, a.y - 4, D_ENEMY_RX);
      else drawPlatform(ctx, s.setup.bg, a.x, a.y + 4, D_ALLY_RX);
    }
  } else {
    drawPlatform(ctx, s.setup.bg, ENEMY_PLAT.x, ENEMY_PLAT.y, ENEMY_PLAT.rx);
    drawPlatform(ctx, s.setup.bg, ALLY_PLAT.x, ALLY_PLAT.y, ALLY_PLAT.rx);
  }
  s.fx.drawGround(ctx);
  drawTrainers(s, ctx);
  if (s.double) {
    drawMon(s, ctx, 3);
    drawMon(s, ctx, 1);
    drawCapsule(s, ctx);
    drawMon(s, ctx, 2);
    drawMon(s, ctx, 0);
  } else {
    drawMon(s, ctx, 1);
    drawCapsule(s, ctx);
    drawMon(s, ctx, 0);
  }
  drawParticles(s, ctx);
  s.fx.drawFront(ctx);
  ctx.restore();
  s.fx.drawOverlay(ctx);

  if (s.double) drawSlotBoxes(s, ctx);
  else {
    if (s.disp[1].info) drawEnemyInfo(s, ctx);
    if (s.disp[0].info) drawAllyInfo(s, ctx);
  }
  if (s.bars === 0) drawHud(s, ctx);
  if (s.mode === 'target') drawTargets(s, ctx);
  if (s.mode === 'moves') drawMoves(s, ctx);
  else {
    s.msg.render(ctx);
    if (s.mode === 'command') drawCommand(s, ctx);
    if (s.mode === 'target') drawColorButton(ctx, s.game.font, 'もどる', BACK_BTN, '#707890', false);
  }
  drawPopups(s, ctx);
  if (s.levelWin) drawLevelWin(s, ctx);
  if (s.bars > 0) {
    const hb = Math.round((H / 2) * s.bars);
    ctx.fillStyle = '#101018';
    ctx.fillRect(0, 0, W, hb);
    ctx.fillRect(0, H - hb, W, hb);
  }
  if (s.fade > 0) {
    ctx.fillStyle = `rgba(16,16,24,${s.fade})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawTrainers(s: BattleScene, ctx: CanvasRenderingContext2D): void {
  const tr = s.setup.trainer;
  if (s.showTrainer.enemy && tr && s.double && tr.sprite2) {
    // 2 人組（ダブル）: 2 体の 立つ 所に 1 人ずつ
    [tr.sprite, tr.sprite2].forEach((sp, k) => {
      const img = trainerSprite(sp);
      const a = D_ENEMY[k];
      ctx.drawImage(img, Math.round(a.x - img.width / 2 + s.trainerOff.enemy), Math.round(a.y - img.height + 4));
    });
  } else if (s.showTrainer.enemy && tr) {
    const img = trainerSprite(tr.sprite);
    ctx.drawImage(img, Math.round(ENEMY.x - img.width / 2 + s.trainerOff.enemy), Math.round(ENEMY.y - img.height + 4));
  }
  if (s.tag) {
    // タッグ: 味方トレーナー（右の 奥）と プレイヤー（左の 手前）が ならぶ。味方の 背中の 絵が なければ 正面の 絵
    const pt = s.setup.partner?.def;
    if (s.showTrainer.partner && pt) {
      const img = trainerSprite(pt.back ?? pt.sprite);
      ctx.drawImage(img, Math.round(D_ALLY[1].x + 6 - img.width / 2 + s.trainerOff.partner), Math.round(ALLY_PLAT.y + 12 - img.height));
    }
    if (s.showTrainer.player) {
      const img = trainerSprite(playerLook(s.game.save.campaign).back);
      ctx.drawImage(img, Math.round(D_ALLY[0].x + 24 - img.width / 2 + s.trainerOff.player), Math.round(ALLY_PLAT.y + 22 - img.height));
    }
    return;
  }
  if (s.showTrainer.player) {
    const img = trainerSprite(playerLook(s.game.save.campaign).back);
    ctx.drawImage(img, Math.round(ALLY.x - img.width / 2 + s.trainerOff.player - 20), Math.round(ALLY_PLAT.y + 22 - img.height));
  }
}

/** p は 表示の 番号 */
function drawMon(s: BattleScene, ctx: CanvasRenderingContext2D, p: number): void {
  const d = s.disp[p];
  if (!d.visible || !d.snap) return;
  const img = s.monImg(p)!;
  s.fx.drawMon(ctx, p, img, s.monBase(p, img), d);
}

function drawCapsule(s: BattleScene, ctx: CanvasRenderingContext2D): void {
  const c = s.capsule;
  if (!c.visible) return;
  drawCapsuleIcon(ctx, c.x, c.y, 8, c.item, c.rot);
}

function drawParticles(s: BattleScene, ctx: CanvasRenderingContext2D): void {
  for (const p of s.particles) {
    const a = p.life / p.max;
    ctx.globalAlpha = Math.min(1, a * 1.4);
    ctx.fillStyle = p.color;
    const sz = p.size;
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    if (p.shape === 'star') {
      ctx.fillRect(x - sz, y, sz * 2 + 1, 1);
      ctx.fillRect(x, y - sz, 1, sz * 2 + 1);
      ctx.fillRect(x - 1, y - 1, 3, 3);
    } else if (p.shape === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, (1 - a) * 18 + 2, 0, Math.PI * 2); ctx.stroke();
    } else if (p.shape === 'arrow') {
      const up = p.vy < 0;
      for (let i = 0; i < 5; i++) ctx.fillRect(x - i, y + (up ? i : -i), i * 2 + 1, 1);
      ctx.fillRect(x - 1, up ? y + 5 : y - 11, 3, 7);
    } else {
      ctx.fillRect(x - (sz >> 1), y - (sz >> 1), sz, sz);
    }
  }
  ctx.globalAlpha = 1;
}

function drawBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, ratio: number): void {
  ctx.fillStyle = '#383848';
  ctx.fillRect(x - 1, y - 1, w + 2, 10);
  ctx.fillStyle = '#f0f0e8';
  ctx.fillRect(x, y, w, 8);
  const r = Math.max(0, Math.min(1, ratio));
  const fill = Math.round(w * r);
  ctx.fillStyle = r > 0.5 ? '#40c060' : r > 0.2 ? '#f0c030' : '#f05038';
  ctx.fillRect(x, y, fill, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(x, y, fill, 2);
}

function drawStatus(s: BattleScene, ctx: CanvasRenderingContext2D, st: MajorStatus | null, x: number, y: number): void {
  if (!st) return;
  const [label, color] = STATUS_LABEL[st];
  const f = s.game.font;
  const w = f.measure(label) + 10;
  ctx.fillStyle = '#303040';
  ctx.fillRect(x - 1, y - 1, w + 2, 20);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, 18);
  f.draw(ctx, label, x + 5, y + 1, '#ffffff');
}

function drawTypeBadges(ctx: CanvasRenderingContext2D, types: readonly TypeId[], x: number, y: number): void {
  types.forEach((t, i) => {
    const px = x + i * 22;
    ctx.fillStyle = '#383848';
    ctx.fillRect(px, y, 18, 12);
    ctx.fillStyle = TYPE_COLORS[t] ?? '#888';
    ctx.fillRect(px + 1, y + 1, 16, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.38)';
    ctx.fillRect(px + 2, y + 2, 14, 3);
  });
}

function drawEnemyInfo(s: BattleScene, ctx: CanvasRenderingContext2D): void {
  const d = s.disp[1];
  const { x, y, w, h } = ENEMY_BOX;
  drawWindow(ctx, x, y, w, h);
  const f = s.game.font;
  f.draw(ctx, d.name, x + 16, y + 9, UI.text, UI.shadow);
  f.drawRight(ctx, `Lv${d.level}`, x + w - 16, y + 9, UI.text, UI.shadow);
  const sp = d.snap ? speciesOf({ species: d.snap.species } as Monster) : null;
  let bx = x + 24 + f.measure(d.name);
  if (s.setup.kind === 'wild' && d.snap && s.game.save.caught.includes(d.snap.species)) {
    drawCapsuleIcon(ctx, bx + 6, y + 18, 5, 'capsule', 0);
    bx += 16;
  }
  if (sp) drawTypeBadges(ctx, sp.types, bx, y + 13);
  f.draw(ctx, 'HP', x + 16, y + 30, '#d86020', UI.shadow);
  drawBar(ctx, x + 44, y + 36, w - 60, d.shownHp / d.maxHp);
  drawStatus(s, ctx, d.status, x + w - 84, y + h - 2);
  if (s.setup.kind === 'trainer') {
    // 相手の残りの数（カプセルの列）
    s.setup.enemy.forEach((m, i) => {
      const cx = x + 20 + i * 16;
      const cy = y + h + 9;
      if (isFainted(m) && !(d.visible && d.index === i)) {
        ctx.fillStyle = '#585868';
        ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
      } else drawCapsuleIcon(ctx, cx, cy, 5, 'capsule', 0);
    });
  }
}

function drawAllyInfo(s: BattleScene, ctx: CanvasRenderingContext2D): void {
  const d = s.disp[0];
  const { x, y, w, h } = ALLY_BOX;
  drawWindow(ctx, x, y, w, h);
  const f = s.game.font;
  f.draw(ctx, d.name, x + 16, y + 9, UI.text, UI.shadow);
  f.drawRight(ctx, `Lv${d.level}`, x + w - 16, y + 9, UI.text, UI.shadow);
  f.draw(ctx, 'HP', x + 16, y + 30, '#d86020', UI.shadow);
  drawBar(ctx, x + 44, y + 36, w - 60, d.shownHp / d.maxHp);
  f.drawRight(ctx, `${Math.ceil(d.shownHp)}/${d.maxHp}`, x + w - 16, y + 48, UI.text, UI.shadow);
  drawStatus(s, ctx, d.status, x + 16, y + 49);
  // 経験値
  const ex = x + 44;
  const ew = w - 60;
  ctx.fillStyle = '#383848';
  ctx.fillRect(ex - 1, y + h - 15, ew + 2, 6);
  ctx.fillStyle = '#e0e0d8';
  ctx.fillRect(ex, y + h - 14, ew, 4);
  ctx.fillStyle = '#48a8f0';
  ctx.fillRect(ex, y + h - 14, Math.round(ew * Math.max(0, Math.min(1, d.shownExp))), 4);
  f.draw(ctx, 'EXP', x + 12, y + h - 22, '#4888c8');
}

function drawCommand(s: BattleScene, ctx: CanvasRenderingContext2D): void {
  drawWindow(ctx, CMD_BOX.x, CMD_BOX.y, CMD_BOX.w, CMD_BOX.h);
  const canForfeit = s.b.canForfeit();
  CMD.forEach((c, i) => {
    const label = i === 3 && canForfeit ? 'こうさん' : c;
    const color = i === 3 && canForfeit ? '#785080' : CMD_COLORS[i];
    const dim = i === 3 && !s.b.canRun() && !canForfeit;
    drawColorButton(ctx, s.game.font, label, cmdRect(i), color, i === s.cursor, dim);
  });
  // ダブルの 2 体目: 1 体目に もどる ／ ランク戦（見せ合いあり）: あいて 6 体確認
  if (prevChooser(s) >= 0) drawColorButton(ctx, s.game.font, 'もどる', BACK_BTN, '#707890', false);
  else if (s.b.previewSpecies(1).length > 0) drawColorButton(ctx, s.game.font, 'あいて6たい', INTEL_BTN_CMD, '#3c6298', false);
}

/** わざの こうかの札を出すか（設定が「だす」で、たたかう前から ずかんで 見たことのある あいて。p は 表示の 番号） */
function showEffect(s: BattleScene, p = 1): boolean {
  const sp = s.disp[p].snap?.species;
  return s.game.save.settings.typeHints !== false && !!sp && s.known.has(sp);
}

/** わざの ボタンの こうかの札（ダブルは 場の 相手 みんなに おなじ ときだけ。ちがえば ねらいを えらぶ ときに 出す） */
function moveChip(s: BattleScene, type: TypeId): Chip | null {
  if (!s.double) return showEffect(s) ? effectChip(effectiveness(type, s.b.enemy.types)) : null;
  const foes = [1, 3].filter((p) => s.disp[p].info && s.combatantAt(p));
  if (!foes.length || !foes.every((p) => showEffect(s, p))) return null;
  const effs = foes.map((p) => effectiveness(type, s.combatantAt(p)!.types));
  return effs.every((e) => e === effs[0]) ? effectChip(effs[0]) : null;
}

function drawMoves(s: BattleScene, ctx: CanvasRenderingContext2D): void {
  const b = MSG_BOX;
  const f = s.game.font;
  drawWindow(ctx, b.x, b.y, b.w, b.h);
  // もどるボタン（タップ用）
  drawColorButton(ctx, f, 'もどる', BACK_BTN, '#707890', false);
  const hasIntel = s.b.previewSpecies(1).length > 0;
  if (hasIntel) {
    drawColorButton(ctx, f, 'あいて6たい', INTEL_BTN_MOVES, '#3c6298', false);
  } else if (!isPeekLearned() && s.hud.detail === null) {
    drawChip(ctx, f, { text: 'わざを ながおしで せつめい', color: '#485070' }, BACK_BTN.x + BACK_BTN.w + 6, BACK_BTN.y + 6);
  }
  const c = s.chooserMon();
  const usable = s.b.usableMovesOf(c);
  for (let i = 0; i < 4; i++) {
    const sl = c.mon.moves[i];
    const mv = sl ? MOVES[sl.id] : undefined;
    const type = mv ? s.b.moveType(c, mv) : null;
    const chip = mv && type && mv.cat !== 'status' ? moveChip(s, type) : null;
    drawMoveButton(ctx, f, moveRect(i), mv, sl, type, i === s.moveCursor, !!usable[i], chip);
  }
}

/** 能力ランク・かべ・しかけ・てんきの札（いつも出す） */
function drawHud(s: BattleScene, ctx: CanvasRenderingContext2D): void {
  const f = s.game.font;
  drawChipsRight(ctx, f, s.hud.fieldChips(s.weather), W - 6, 6);
  if (s.double) {
    // 能力ランクは HP の 窓の よこ（相手は 右・味方は 左）。かべ・しかけは 相手は カプセルの 列の 右、味方は 窓の 上
    for (const slot of [0, 1]) {
      const e = posOf(1, slot);
      const eb = dBox(1, slot);
      if (s.disp[e].info) drawChipRow(ctx, f, s.hud.stageChips(e), eb.x + eb.w + 4, eb.y + 13, eb.x + eb.w + 150, eb.x + eb.w + 4);
      const a = posOf(0, slot);
      const ab = dBox(0, slot);
      // タッグの 味方トレーナーの モンスターは 窓の よこに 味方の 名前の 札（能力ランクは その 左）
      const owner = s.isPartnerPos(a) ? [{ text: s.partnerName, color: PARTNER_COLOR }] : [];
      if (s.disp[a].info) drawChipsRight(ctx, f, [...owner, ...s.hud.stageChips(a)], ab.x - 4, ab.y + 13);
    }
    const fx = s.setup.kind === 'trainer' ? 10 + 14 + s.setup.enemy.length * 16 : 10;
    drawChipRow(ctx, f, s.hud.sideChips(1), fx, D_BALLS_Y - 9, 10 + D_BOX_W + 40, 10);
    const ab = dBox(0, 0);
    drawChipsRight(ctx, f, s.hud.sideChips(0), ab.x + ab.w, ab.y - 21);
    return;
  }
  const foe = [...(s.disp[1].info ? s.hud.stageChips(1) : []), ...s.hud.sideChips(1)];
  const fx = s.setup.kind === 'trainer' ? ENEMY_BOX.x + 14 + s.setup.enemy.length * 16 : ENEMY_BOX.x;
  drawChipRow(ctx, f, foe, fx, ENEMY_BOX.y + ENEMY_BOX.h + 4, ENEMY_BOX.x + ENEMY_BOX.w + 40, ENEMY_BOX.x);
  const ally = [...(s.disp[0].info ? s.hud.stageChips(0) : []), ...s.hud.sideChips(0)];
  drawChipColumn(ctx, f, ally, ALLY_BOX.x - 4, ALLY_BOX.y, ALLY_BOX.y + ALLY_BOX.h);
}

/** わざの くわしい窓・ようすの窓 */
function drawPopups(s: BattleScene, ctx: CanvasRenderingContext2D): void {
  const f = s.game.font;
  if (s.mode === 'moves' && s.hud.detail !== null) {
    const c = s.chooserMon();
    const sl = c.mon.moves[s.hud.detail];
    const mv = sl ? MOVES[sl.id] : undefined;
    if (sl && mv) drawMoveDetail(ctx, f, mv, s.b.moveType(c, mv), sl, MSG_BOX.y);
  }
  const p = s.hud.info;
  if ((s.mode === 'command' || s.mode === 'moves') && p !== null) {
    const c = s.combatantAt(p);
    if (!c) return;
    const known = sideOf(p) === 0 || s.hud.revealed.has(c.index);
    const d = s.disp[p];
    if (sideOf(p) === 1) {
      const y = s.double ? D_BALLS_Y + 12 : ENEMY_BOX.y + ENEMY_BOX.h + 6;
      drawMonInfo(ctx, f, d.name, c, known, s.hud.stages[p], d.status, ENEMY_BOX.x, y);
    } else drawMonInfo(ctx, f, d.name, c, known, s.hud.stages[p], d.status, W - 348, 16);
  }
}

// ---- ダブルの HP の 窓・ねらいの しるし
/** ダブル: HP の 窓（2 つずつ）と 相手の 手持ちの 数 */
function drawSlotBoxes(s: BattleScene, ctx: CanvasRenderingContext2D): void {
  for (const p of INFO_ORDER) if (s.disp[p].info) drawSlotBox(s, ctx, p);
  if (s.setup.kind !== 'trainer' || !(s.disp[1].info || s.disp[3].info)) return;
  s.setup.enemy.forEach((m, i) => {
    const cx = 10 + 20 + i * 16;
    const out = [1, 3].some((p) => s.disp[p].visible && s.disp[p].index === i);
    if (isFainted(m) && !out) {
      ctx.fillStyle = '#585868';
      ctx.beginPath(); ctx.arc(cx, D_BALLS_Y, 5, 0, Math.PI * 2); ctx.fill();
    } else drawCapsuleIcon(ctx, cx, D_BALLS_Y, 5, 'capsule', 0);
  });
}

/** 枠を 光らせるか（行動を えらんでいる 味方は 水色、ねらう 相手は 黄色の 点滅） */
function boxMark(s: BattleScene, p: number): string | null {
  const a = s.aim;
  if (s.mode === 'target' && a) {
    const i = a.targets.findIndex((t) => posOf(t.side, t.slot) === p);
    if (i >= 0 && (!a.pick || i === a.cursor)) return Math.floor(s.t / 16) % 2 ? '#f8e070' : '#fff8c8';
  }
  if ((s.mode === 'command' || s.mode === 'moves' || s.mode === 'target') && p === s.chooserPos) return '#78c8f8';
  return null;
}

/** ダブルの 小さな HP の 窓（1 行目: 名前・タイプ（相手）・状態（味方）・レベル、2 行目: HP の バー・数（味方）・状態（相手）） */
function drawSlotBox(s: BattleScene, ctx: CanvasRenderingContext2D, p: number): void {
  const d = s.disp[p];
  const side = sideOf(p);
  const { x, y, w, h } = dBox(side, slotOf(p));
  const f = s.game.font;
  const mark = boxMark(s, p);
  if (mark) {
    ctx.fillStyle = mark;
    ctx.fillRect(x - 2, y, w + 4, h);
    ctx.fillRect(x, y - 2, w, h + 4);
  }
  drawWindow(ctx, x, y, w, h);
  f.draw(ctx, d.name, x + 12, y + 5, UI.text, UI.shadow);
  f.drawRight(ctx, `Lv${d.level}`, x + w - 12, y + 5, UI.text, UI.shadow);
  const after = x + 18 + f.measure(d.name);
  const ratio = d.shownHp / d.maxHp;
  if (side === 1) {
    const sp = d.snap ? speciesOf({ species: d.snap.species } as Monster) : null;
    if (sp) drawTypeBadges(ctx, sp.types, after, y + 9);
    const sw = d.status ? f.measure(STATUS_LABEL[d.status][0]) + 10 : 0;
    drawBar(ctx, x + 12, y + 27, w - 24 - (sw ? sw + 6 : 0), ratio);
    drawSmallStatus(s, ctx, d.status, x + w - 12 - sw, y + 23);
  } else {
    drawSmallStatus(s, ctx, d.status, after, y + 5);
    drawBar(ctx, x + 12, y + 27, w - 24 - 72, ratio);
    f.drawRight(ctx, `${Math.ceil(d.shownHp)}/${d.maxHp}`, x + w - 12, y + 21, UI.text, UI.shadow);
    // 経験値（下の ふちに 細く。タッグの 味方トレーナーの モンスターは 経験値を もらわないので なし）
    if (s.isPartnerPos(p)) return;
    const ew = w - 24;
    ctx.fillStyle = '#383848';
    ctx.fillRect(x + 12, y + h - 5, ew, 2);
    ctx.fillStyle = '#48a8f0';
    ctx.fillRect(x + 12, y + h - 5, Math.round(ew * Math.max(0, Math.min(1, d.shownExp))), 2);
  }
}

/** 小さな 状態異常の 札（高さ 16） */
function drawSmallStatus(s: BattleScene, ctx: CanvasRenderingContext2D, st: MajorStatus | null, x: number, y: number): void {
  if (!st) return;
  const [label, color] = STATUS_LABEL[st];
  const f = s.game.font;
  const w = f.measure(label) + 10;
  ctx.fillStyle = '#303040';
  ctx.fillRect(x - 1, y - 1, w + 2, 18);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, 16);
  f.draw(ctx, label, x + 5, y - 1, '#ffffff');
}

/** ねらいの しるし（あたる モンスターの 上の 矢じるし・四すみ・こうかの札） */
function drawTargets(s: BattleScene, ctx: CanvasRenderingContext2D): void {
  const a = s.aim;
  if (!a) return;
  const f = s.game.font;
  const me = s.chooserMon();
  const mv = MOVES[me.mon.moves[a.slot]?.id ?? ''];
  const type = mv && mv.cat !== 'status' ? s.b.moveType(me, mv) : null;
  a.targets.forEach((t, i) => {
    const p = posOf(t.side, t.slot);
    const r = s.monRect(t.side, t.slot);
    const bottom = Math.min(r.y + r.h, MSG_BOX.y - 2);
    const on = !a.pick || i === a.cursor;
    const color = on ? '#f8e070' : 'rgba(255,255,255,0.8)';
    const cx = Math.round(r.x + r.w / 2);
    const ay = Math.max(4, r.y - 20) + (on ? Math.round(Math.sin(s.t / 6) * 2) : 0);
    // 下向きの 矢じるし（ふちどり つき）
    for (let k = 0; k < 8; k++) {
      ctx.fillStyle = '#202030';
      ctx.fillRect(cx - (9 - k), ay + k - 1, (9 - k) * 2 + 1, 2);
    }
    ctx.fillStyle = color;
    for (let k = 0; k < 7; k++) ctx.fillRect(cx - (7 - k), ay + k, (7 - k) * 2 + 1, 1);
    // 四すみ
    if (on) {
      const L = 12;
      const x0 = r.x - 4;
      const y0 = Math.max(2, r.y - 4);
      const x1 = r.x + r.w + 4;
      const y1 = bottom + 2;
      ctx.fillStyle = color;
      for (const [x, y, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
        ctx.fillRect(dx > 0 ? x : x - L, dy > 0 ? y : y - 2, L, 2);
        ctx.fillRect(dx > 0 ? x : x - 2, dy > 0 ? y : y - L, 2, L);
      }
    }
    // こうかの札（ずかんで 見たことのある 相手）
    const c = s.combatantAt(p);
    if (type && c && t.side === 1 && showEffect(s, p)) {
      const chip = effectChip(effectiveness(type, c.types));
      if (chip) {
        // 矢じるしの 右（画面の 右はしでは 左）
        const w = chipWidth(f, chip);
        drawChip(ctx, f, chip, cx + 12 + w > W - 4 ? cx - 12 - w : cx + 12, ay - 4);
      }
    }
  });
}

function drawLevelWin(s: BattleScene, ctx: CanvasRenderingContext2D): void {
  const lw = s.levelWin!;
  const names = ['HP', 'こうげき', 'ぼうぎょ', 'とくこう', 'とくぼう', 'すばやさ'];
  const x = W - 236;
  const y = 30;
  drawWindow(ctx, x, y, 224, 168);
  const f = s.game.font;
  names.forEach((n, i) => {
    const yy = y + 12 + i * 24;
    f.draw(ctx, n, x + 16, yy, UI.text, UI.shadow);
    const v = lw.showTotals ? `${lw.after[i]}` : `+${lw.after[i] - lw.before[i]}`;
    f.drawRight(ctx, v, x + 208, yy, UI.text, UI.shadow);
  });
}

/** カプセルの絵（上半分が色、下半分が白、まんなかに帯とボタン） */
export function drawCapsuleIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, item: string, rot: number): void {
  const top: Record<string, string> = {
    capsule: '#e85848', good_capsule: '#4878d8', high_capsule: '#f0c030', quick_capsule: '#48b8e8', dusk_capsule: '#405048',
    net_capsule: '#48a0a0', repeat_capsule: '#e89030', timer_capsule: '#e8e8e8', heal_capsule: '#f088b8', dive_capsule: '#3868b8',
    rune_capsule: '#8058d0',
  };
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(rot);
  ctx.fillStyle = '#202028';
  ctx.beginPath(); ctx.arc(0, 0, r + 1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4f4f0';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI); ctx.fill();
  ctx.fillStyle = top[item] ?? top.capsule;
  ctx.beginPath(); ctx.arc(0, 0, r, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#202028';
  ctx.fillRect(-r, -1, r * 2, 2);
  ctx.fillStyle = '#f4f4f0';
  ctx.fillRect(-2, -2, 4, 4);
  ctx.restore();
}
