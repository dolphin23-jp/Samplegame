/**
 * バトルエンジンの ターンの 進行（はじめる・行動を うけとる・行動の 順・行動する・ターンの おわりの 入れかえ）。
 * Battle の start・submit・submitSwitch・submitShift は ここを 呼ぶ。
 */
import { displayName, isFainted } from '../../game/monster';
import { throwBall, tryRun, useItemInBattle } from './actions';
import { chooseEnemyAction, chooseEnemyReplacement } from './ai';
import { chooseDoubleActions, chooseReplacementDouble } from './aiDouble';
import type { Battle } from './battle';
import { orderAll, orderSides, priorityOf, speedOf } from './calc';
import { boost } from './effects';
import { checkEnd } from './faint';
import { moveForSlot, useMove } from './moveFlow';
import type { Action, BattleEvent, Combatant, Side } from './state';
import { entryEffectsOf, markParticipants, place, sendOut, switchTo } from './switching';
import { endOfTurn } from './turnEnd';

export interface QueuedAction { side: Side; action: Action; prio: number; speed: number; tie: number; c?: Combatant }

export function start(b: Battle): BattleEvent[] {
  b.ev = [];
  if (b.isDouble) return startDouble(b);
  const e = b.sides[1].party.findIndex((m) => !isFainted(m));
  const p = b.sides[0].party.findIndex((m) => !isFainted(m));
  if (b.opts.kind === 'wild') {
    const m = b.sides[1].party[e];
    b.msg(b.opts.symbol ? `つよい けはいの ${displayName(m)}が あらわれた！` : `やせいの ${displayName(m)}が とびだして きた！`);
  } else {
    b.msg(`${b.opts.trainerName}が しょうぶを しかけて きた！`);
  }
  sendOut(b, 1, e, false);
  sendOut(b, 0, p, false);
  const aura = b.opts.startBoosts;
  if (aura && Object.values(aura).some((v) => v)) {
    const foe = b.sides[1].active!;
    b.msg(`${b.nameOf(foe)}は つよい オーラを まとっている！`);
    boost(b, foe, aura, true);
  }
  const first = orderSides(b);
  entryEffectsOf(b, b.sides[first[0]].active);
  entryEffectsOf(b, b.sides[first[1]].active);
  b.phase = 'action';
  return b.flush();
}

/** ダブル: 2 体ずつ くりだす（1 体しか いなければ 1 体） */
function startDouble(b: Battle): BattleEvent[] {
  b.msg(b.opts.kind === 'wild' ? 'やせいの モンスターが あらわれた！' : `${b.opts.trainerName}が しょうぶを しかけて きた！`);
  for (const side of [1, 0] as Side[]) {
    const ids = b.sides[side].party.map((_m, i) => i).filter((i) => !isFainted(b.sides[side].party[i])).slice(0, 2);
    ids.forEach((idx, slot) => sendOut(b, side, idx, false, slot));
  }
  // オーラ（startBoosts）は 相手 2 体とも
  const aura = b.opts.startBoosts;
  if (aura && Object.values(aura).some((v) => v)) {
    for (const foe of b.fielded(1)) {
      b.msg(`${b.nameOf(foe)}は つよい オーラを まとっている！`);
      boost(b, foe, aura, true);
    }
  }
  for (const c of orderAll(b)) entryEffectsOf(b, c);
  markParticipants(b);
  b.phase = 'action';
  return b.flush();
}

/** 1 ターン 進める。ダブルでは 場の 順に 行動の 配列（あいた 場所は 何でもよい） */
export function submit(b: Battle, actions: Action | (Action | null)[]): BattleEvent[] {
  if (b.phase !== 'action') return [];
  if (b.isDouble) return submitDouble(b, Array.isArray(actions) ? actions : [actions]);
  const action = Array.isArray(actions) ? actions[0]! : actions;
  b.ev = [];
  const pa = forcedAction(b.player) ?? action;
  const ea = forcedAction(b.enemy) ?? chooseEnemyAction(b);
  b.chosen = [pa, ea];
  b.field.turn++;
  b.turnsElapsed++;
  for (const s of [0, 1] as Side[]) {
    const c = b.sides[s].active!;
    c.v.moved = false;
    c.v.damageTaken = null;
    c.v.flinch = false;
    c.v.turnsOut++;
  }
  b.queue = orderActions(b, [{ side: 0, action: pa }, { side: 1, action: ea }]);
  runQueue(b);
  return b.flush();
}

function submitDouble(b: Battle, acts: (Action | null)[]): BattleEvent[] {
  b.ev = [];
  const foeActs = chooseDoubleActions(b, 1);
  b.field.turn++;
  b.turnsElapsed++;
  b.chosenBy.clear();
  const list: { side: Side; action: Action; c: Combatant }[] = [];
  for (const side of [0, 1] as Side[]) {
    b.sides[side].spreadGuard = false;
    b.sides[side].slots.forEach((c, slot) => {
      if (!c || isFainted(c.mon)) return;
      const pick = side === 0 ? acts[slot] : foeActs[slot];
      const action = forcedAction(c) ?? pick ?? fallbackAction(b, c);
      b.chosenBy.set(c, action);
      c.v.moved = false;
      c.v.damageTaken = null;
      c.v.flinch = false;
      c.v.cheer = false;
      c.v.drawFire = false;
      c.v.turnsOut++;
      list.push({ side, action, c });
    });
  }
  markParticipants(b);
  b.queue = orderActions(b, list);
  runQueue(b);
  return b.flush();
}

/** 行動が わたされなかった ときの 技（つかえる 最初の技。なければ やけっぱち） */
function fallbackAction(b: Battle, c: Combatant): Action {
  return { kind: 'move', slot: b.usableMovesOf(c).indexOf(true) };
}

/** ひんしの後の交代、またはとんぼ返り系の交代先を選ぶ（ダブルは b.switchSlot の 場所に 出す） */
export function submitSwitch(b: Battle, index: number): BattleEvent[] {
  b.ev = [];
  if (b.phase === 'pivot') {
    switchTo(b, 0, index, true, false, b.pivotSlot);
    b.pendingPivot = null;
    b.phase = 'action';
    runQueue(b);
    return b.flush();
  }
  if (b.phase !== 'switch') return [];
  if (b.isDouble) {
    const slot = b.pendingSwitch.shift() ?? 0;
    switchTo(b, 0, index, false, false, slot);
    if (!b.ended && !b.pendingSwitch.length) afterTurnDouble(b, true);
    return b.flush();
  }
  switchTo(b, 0, index, false);
  if (!b.ended) afterTurnReplacements(b);
  return b.flush();
}

/** 入れかえ戦: 相手が次を出す前に、こちらも入れかえる（null なら入れかえない） */
export function submitShift(b: Battle, index: number | null): BattleEvent[] {
  b.ev = [];
  if (b.phase !== 'shift') return [];
  if (index !== null && b.canSwitchTo(index)) switchTo(b, 0, index);
  const next = b.pendingEnemy;
  b.pendingEnemy = -1;
  if (!b.ended && next >= 0) switchTo(b, 1, next, false);
  if (!b.ended) enemyReplace(b);
  if (!b.ended) {
    if (b.sides[0].active && isFainted(b.sides[0].active.mon)) b.phase = 'switch';
    else b.phase = 'action';
    checkEnd(b);
  }
  return b.flush();
}

function orderActions(b: Battle, list: { side: Side; action: Action; c?: Combatant }[]): QueuedAction[] {
  const q = list.map(({ side, action, c: who }): QueuedAction => {
    const c = who ?? b.sides[side].active!;
    let prio = 0;
    if (action.kind === 'switch') prio = 7;
    else if (action.kind === 'item' || action.kind === 'ball' || action.kind === 'run') prio = 8;
    else if (action.kind === 'move') prio = priorityOf(c, moveForSlot(c, action.slot), b);
    return { side, action, prio, speed: speedOf(b, c), tie: b.rng(), ...(who ? { c: who } : {}) };
  });
  const tr = b.field.trickRoom > 0;
  q.sort((x, y) => {
    if (x.prio !== y.prio) return y.prio - x.prio;
    if (x.speed !== y.speed) return tr && x.prio < 7 ? x.speed - y.speed : y.speed - x.speed;
    return x.tie - y.tie;
  });
  return q;
}

export function forcedAction(c: Combatant): Action | null {
  if (c.v.recharge) return { kind: 'move', slot: -2 };
  if (c.v.charging) {
    const slot = c.mon.moves.findIndex((s) => s.id === c.v.charging);
    return { kind: 'move', slot: slot >= 0 ? slot : -1 };
  }
  return null;
}

function runQueue(b: Battle): void {
  while (b.queue.length && !b.ended) {
    const q = b.queue.shift()!;
    if (b.isDouble) {
      // 交代・ひんしで 場を はなれた モンスターの 行動は とばす
      const qc = q.c!;
      if (b.sides[q.side].slots[qc.slot] !== qc || isFainted(qc.mon)) continue;
      doAction(b, q.side, q.action, qc);
      if (b.ended) return;
      if (b.pendingPivot === 0) { b.phase = 'pivot'; return; }
      continue;
    }
    const c = b.sides[q.side].active;
    if (!c || isFainted(c.mon)) continue;
    doAction(b, q.side, q.action);
    if (b.ended) return;
    if (b.pendingPivot === 0) { b.phase = 'pivot'; return; }
  }
  if (b.ended) return;
  endOfTurn(b);
  if (b.ended) return;
  if (b.isDouble) afterTurnDouble(b);
  else afterTurnReplacements(b);
}

function doAction(b: Battle, side: Side, a: Action, c: Combatant = b.sides[side].active!): void {
  b.acting = c;
  switch (a.kind) {
    case 'switch':
      if (b.isDouble && !b.benchOf(side).includes(a.to)) return; // もう 場に いる・たおれた
      switchTo(b, side, a.to, true, false, c.slot);
      return;
    case 'run':
      tryRun(b);
      return;
    case 'ball':
      throwBall(b, a.item);
      return;
    case 'item':
      useItemInBattle(b, side, a.item, a.target, a.moveSlot);
      return;
    case 'move': {
      if (a.slot === -2) { // 反動で動けない
        c.v.recharge = false;
        b.msg(`${b.nameOf(c)}は はんどうで うごけない！`);
        c.v.moved = true;
        return;
      }
      useMove(b, c, a.slot, a.aim);
      c.v.moved = true;
    }
  }
}

/**
 * ダブル: ターンの 終わりに あいた 場所を 控えから うめる（プレイヤーが 先、相手が あと）。
 * 控えが たりなければ その 場所は あける。playerDone は プレイヤーが 出し終えた とき。
 */
function afterTurnDouble(b: Battle, playerDone = false): void {
  if (checkEnd(b)) return;
  if (!playerDone) {
    b.pendingSwitch = [];
    let bench = b.benchOf(0).length;
    b.sides[0].slots.forEach((c, slot) => {
      if (c && !isFainted(c.mon)) return;
      if (bench > 0) { b.pendingSwitch.push(slot); bench--; } else if (c) place(b, 0, slot, null);
    });
    if (b.pendingSwitch.length) { b.phase = 'switch'; return; }
  }
  enemyFillDouble(b);
  if (b.ended) return;
  b.phase = 'action';
}

function enemyFillDouble(b: Battle): void {
  // 出てすぐ しかけで たおれたら、続けて次を出す
  for (let guard = 0; guard < 12 && !b.ended; guard++) {
    const sd = b.sides[1];
    const slot = sd.slots.findIndex((c) => !c || isFainted(c.mon));
    if (slot < 0) return;
    const next = b.benchOf(1).length ? chooseReplacementDouble(b, 1, slot, false) : -1;
    if (next < 0) {
      sd.slots.forEach((c, i) => { if (c && isFainted(c.mon)) place(b, 1, i, null); });
      return;
    }
    switchTo(b, 1, next, false, false, slot);
  }
}

function afterTurnReplacements(b: Battle): void {
  if (checkEnd(b)) return;
  const playerDown = b.sides[0].active && isFainted(b.sides[0].active.mon);
  if (playerDown) { b.phase = 'switch'; return; }
  const enemyDown = b.sides[1].active && isFainted(b.sides[1].active.mon);
  if (enemyDown && b.opts.shift && b.opts.kind === 'trainer' && b.sides[0].party.some((m, i) => !isFainted(m) && i !== b.player.index)) {
    const next = chooseEnemyReplacement(b);
    if (next >= 0) {
      b.pendingEnemy = next;
      b.msg(`${b.opts.trainerName}は ${displayName(b.sides[1].party[next])}を くりだそうと している。`);
      b.phase = 'shift';
      return;
    }
  }
  if (enemyDown) enemyReplace(b);
  if (b.ended) return;
  if (b.sides[0].active && isFainted(b.sides[0].active.mon)) { b.phase = 'switch'; return; }
  b.phase = 'action';
}

function enemyReplace(b: Battle): void {
  // 出てすぐ ステルスロックなどで たおれたら、続けて次を出す
  for (let guard = 0; guard < 6; guard++) {
    const a = b.sides[1].active;
    if (b.ended || (a && !isFainted(a.mon))) return;
    const next = chooseEnemyReplacement(b);
    if (next < 0) return;
    switchTo(b, 1, next, false);
  }
}
