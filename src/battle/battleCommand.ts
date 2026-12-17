/**
 * バトルの コマンド入力: たたかう・バッグ・モンスター・にげる、わざの パネル、ようすの窓、ダブルの ねらい。
 * ダブルでは 場の 左の 味方から 1 体ずつ えらび（2 体目で B なら 1 体目に もどる）、相手 1 体の技は
 * 相手を タップ（または カーソル）で えらぶ。まとめて あたる技は あたる 全員を 光らせて たしかめる。
 * 描画は battleDraw.ts。
 */
import { ITEMS } from '../data/items';
import { isSpread, MOVES, targetOf } from '../data/moves';
import type { Rect } from '../engine/hits';
import { H, W } from '../engine/screen';
import { displayName, isFainted } from '../game/monster';
import { addItem, removeItem } from '../game/state';
import { BagScene, PartyScene, type BagPick } from '../ui/menus';
import { BattleIntelScene } from '../ui/battleIntel';
import { ChoiceScene } from '../ui/choice';
import { MSG_BOX } from '../ui/message';
import type { BattleScene } from './battleScene';
import {
  ALLY, ALLY_BOX, BACK_BTN, cmdRect, dBox, DRAW_ORDER, ENEMY, ENEMY_BOX, INFO_ORDER, INTEL_BTN_CMD, INTEL_BTN_MOVES, moveRect, posOf, sideOf, slotOf,
} from './battleLayout';
import type { Action, Combatant } from './engine/state';

function openIntel(s: BattleScene, returnMode: 'command' | 'moves'): void {
  s.game.audio.sfx('confirm');
  s.hud.info = null;
  s.hud.detail = null;
  s.peekTouch = false;
  s.mode = 'wait';
  s.game.scenes.push(new BattleIntelScene(s.game, s.b, () => {
    s.mode = returnMode;
  }));
}

/** わざの長押しで くわしい窓が出ると 一度でも知ったか（知るまでは「ながおしで せつめい」を出す） */
let peekLearned = false;
export function isPeekLearned(): boolean {
  return peekLearned;
}

// ---- ダブル: 味方 1 体ずつ 行動を えらぶ
/**
 * その 場所の 味方が 行動を えらぶか（いない・たおれた・ため技などで きまっている ときは えらばない）。
 * タッグの 味方トレーナーの 枠は AI が きめるので きかない。
 */
function needsChoice(s: BattleScene, slot: number): boolean {
  const c = s.b.sides[0].slots[slot];
  return !!c && !isFainted(c.mon) && !s.b.isForced(0, slot) && s.b.slotOwner(0, slot) === 0;
}

export function beginChoices(s: BattleScene): void {
  s.picks = [null, null];
  s.aim = null;
  const first = [0, 1].find((sl) => needsChoice(s, sl));
  if (first === undefined) { submitPicks(s); return; }
  s.chooser = first;
  openCommand(s);
}

/** ひとつ前に えらんだ 味方（いなければ -1） */
export function prevChooser(s: BattleScene): number {
  if (!s.double) return -1;
  for (let sl = s.chooser - 1; sl >= 0; sl--) if (needsChoice(s, sl)) return sl;
  return -1;
}

/** 行動を きめる（シングルは すぐ ターンを 進める。ダブルは つぎの 味方へ、2 体 そろったら 進める） */
function commit(s: BattleScene, a: Action): void {
  if (!s.double) { s.submit(a); return; }
  s.picks[s.chooser] = a;
  s.aim = null;
  for (let sl = s.chooser + 1; sl < 2; sl++) {
    if (needsChoice(s, sl)) { s.chooser = sl; openCommand(s); return; }
  }
  submitPicks(s);
}

function submitPicks(s: BattleScene): void {
  s.mode = 'steps';
  s.play(s.b.submit(s.picks));
}

/** 2 体目で B: 1 体目の えらびなおし（つかう つもりだった 道具は バッグに もどす） */
function undoChoice(s: BattleScene): boolean {
  const pv = prevChooser(s);
  if (pv < 0) return false;
  const a = s.picks[pv];
  if (a && (a.kind === 'item' || a.kind === 'ball')) addItem(s.game.save, a.item, 1);
  s.picks[pv] = null;
  s.chooser = pv;
  s.game.audio.sfx('cancel');
  openCommand(s);
  return true;
}

export function openCommand(s: BattleScene): void {
  s.mode = 'command';
  s.aim = null;
  s.hud.sync(s.b);
  s.hud.info = null;
  s.hud.detail = null;
  s.peekTouch = false;
  s.msg.show(`${s.disp[s.chooserPos].name}は どうする？`, true);
}

// ------------------------------------------------------------ 入力
/** あいて・みかたの すがたと HP の窓（タップで ようすの窓） */
function touchTargets(s: BattleScene): void {
  const hits = s.game.hits;
  const open = (p: number) => () => {
    if (!s.disp[p].info || !s.combatantAt(p)) return;
    s.hud.info = p;
    s.game.audio.sfx('cursor');
  };
  if (s.double) {
    // 手前に 描く ものほど あとに（あとから 登録した 方が 上）
    for (const p of DRAW_ORDER) if (s.disp[p].info) hits.add(`bt:mon:${p}`, tapRect(s, p), { tap: open(p), highlight: false });
    for (const p of INFO_ORDER) if (s.disp[p].info) hits.add(`bt:box:${p}`, dBox(sideOf(p), slotOf(p)), { tap: open(p) });
    return;
  }
  hits.add('bt:foe-mon', { x: ENEMY.x - 80, y: ENEMY.y - 150, w: 160, h: 150 }, { tap: open(1), highlight: false });
  hits.add('bt:ally-mon', { x: ALLY.x - 80, y: ALLY.y - 140, w: 160, h: 140 }, { tap: open(0), highlight: false });
  hits.add('bt:foe-box', ENEMY_BOX, { tap: open(1) });
  hits.add('bt:ally-box', ALLY_BOX, { tap: open(0) });
}

/**
 * ようすの窓（コマンドで select、または すがたを タップで開く）。開いているあいだは ほかの入力を止める。
 * 左右で あいて・みかたを かえ、a・b・select・どこかを タップで閉じる。
 */
function updateInfo(s: BattleScene): boolean {
  const inp = s.game.input;
  if (s.hud.info === null) {
    const first = s.double ? INFO_ORDER.find((p) => sideOf(p) === 1 && s.disp[p].info && s.combatantAt(p)) : 1;
    if (s.mode !== 'command' || !inp.pressed('select') || first === undefined || !s.disp[first].info) return false;
    s.hud.info = first;
    s.game.audio.sfx('cursor');
    return true;
  }
  if (inp.pressed('left') || inp.pressed('right')) {
    // あいて → みかたの 順に めぐる（シングルは あいて ⇔ みかた）
    const list = INFO_ORDER.filter((p) => s.disp[p].info && s.combatantAt(p));
    const i = list.indexOf(s.hud.info);
    const nx = list[(i + (inp.pressed('right') ? 1 : list.length - 1)) % list.length];
    if (list.length > 1 && nx !== undefined && nx !== s.hud.info) { s.hud.info = nx; s.game.audio.sfx('cursor'); }
  }
  let close = inp.pressed('a') || inp.pressed('b') || inp.pressed('select');
  s.game.hits.add('bt:info-close', { x: 0, y: 0, w: W, h: H }, { tap: () => { close = true; }, highlight: false });
  s.game.hits.dispatch(inp);
  if (close) { s.hud.info = null; s.game.audio.sfx('cancel'); }
  return true;
}

export function updateCommand(s: BattleScene): void {
  const inp = s.game.input;
  s.msg.update();
  if (updateInfo(s)) return;
  const hasIntel = s.b.previewSpecies(1).length > 0;
  if (hasIntel && inp.pressed('start')) { openIntel(s, 'command'); return; }
  const prev = s.cursor;
  if (inp.repeat('right') && s.cursor % 2 === 0) s.cursor++;
  if (inp.repeat('left') && s.cursor % 2 === 1) s.cursor--;
  if (inp.repeat('down') && s.cursor < 2) s.cursor += 2;
  if (inp.repeat('up') && s.cursor >= 2) s.cursor -= 2;
  if (prev !== s.cursor) s.game.audio.sfx('cursor');
  let chosen = inp.pressed('a') ? s.cursor : -1;
  // ダブルの 2 体目: B・もどるで 1 体目へ
  const canBack = prevChooser(s) >= 0;
  let back = canBack && inp.pressed('b');
  let wantIntel = false;
  touchTargets(s);
  for (let i = 0; i < 4; i++) s.game.hits.add(`bt:cmd:${i}`, cmdRect(i), { tap: () => { s.cursor = i; chosen = i; } });
  if (canBack) s.game.hits.add('bt:back', BACK_BTN, { tap: () => { back = true; } });
  else if (hasIntel) s.game.hits.add('bt:intel', INTEL_BTN_CMD, { tap: () => { wantIntel = true; } });
  s.game.hits.dispatch(inp);
  if (wantIntel) { openIntel(s, 'command'); return; }
  if (back && undoChoice(s)) return;
  if (chosen < 0) return;
  s.game.audio.sfx('confirm');
  const b = s.b;
  const save = s.game.save;
  const me = s.chooserMon();
  switch (chosen) {
    case 0:
      if (b.mustStruggle(me)) { s.mode = 'steps'; commit(s, { kind: 'move', slot: -1 }); return; }
      s.mode = 'moves';
      if (s.moveCursor >= me.mon.moves.length) s.moveCursor = 0;
      return;
    case 1:
      const itemBlock = s.setup.facility ? 'この しょうぶでは どうぐは つかえない！' : b.itemBlockReason;
      if (itemBlock) {
        s.mode = 'steps';
        s.queue(s.say(itemBlock), s.call(() => openCommand(s)));
        return;
      }
      s.mode = 'wait';
      s.game.scenes.push(new BagScene(s.game, {
        mode: 'battle',
        battle: { wild: b.isWild, active: me.index },
        onPick: (p: BagPick | null) => useBag(s, p),
      }));
      return;
    case 2:
      s.mode = 'wait';
      s.game.scenes.push(new PartyScene(s.game, {
        mode: 'battle',
        prompt: 'どの モンスターと いれかえる？',
        active: me.index,
        skip: s.double ? [...b.onField(0), ...s.picks.flatMap((a) => (a?.kind === 'switch' ? [a.to] : []))] : undefined,
        check: (i) => {
          const m = save.party[i];
          if (!m) return 'えらべません';
          if (s.double ? b.onField(0).includes(i) : i === b.player.index) return `${displayName(m)}は もう でている！`;
          if (isFainted(m)) return `${displayName(m)}は たたかえる じょうたいでは ない！`;
          if (switchPicked(s, i)) return `${displayName(m)}は もう えらばれている！`;
          return null;
        },
        onPick: (i) => {
          if (i < 0 || !b.canSwitchTo(i) || switchPicked(s, i)) { openCommand(s); return; }
          commit(s, { kind: 'switch', to: i });
        },
      }));
      return;
    case 3:
      if (b.canForfeit()) {
        s.mode = 'wait';
        s.game.scenes.push(new ChoiceScene(
          s.game,
          'この しょうぶに こうさん しますか？\n（はいぼく あつかい に なります）',
          ['こうさんする', 'つづける'],
          (c) => {
            if (c === 0) {
              s.mode = 'steps';
              s.play(b.forfeit());
            } else {
              openCommand(s);
            }
          },
          false,
        ));
        return;
      }
      if (!b.canRun()) {
        s.mode = 'steps';
        s.queue(s.say(b.isWild ? 'にげられない！' : 'だめだ！ トレーナーとの しょうぶから\nにげる ことは できない！'), s.call(() => openCommand(s)));
        return;
      }
      s.mode = 'steps';
      s.submit({ kind: 'run' });
  }
}

/** ダブル: もう 1 体が その 手持ちとの 入れかえを えらんでいる */
function switchPicked(s: BattleScene, i: number): boolean {
  return s.double && s.picks.some((a, sl) => sl !== s.chooser && a?.kind === 'switch' && a.to === i);
}

function useBag(s: BattleScene, p: BagPick | null): void {
  if (!p) { openCommand(s); return; }
  const it = ITEMS[p.item];
  if (!it) { openCommand(s); return; }
  // つかまえられない 戦い（伝説の 試し）: カプセルは へらさない
  if (it.pocket === 'balls' && s.b.opts.noCatch) {
    s.mode = 'steps';
    s.queue(s.say('この たたかいでは\nカプセルは つかえない！'), s.call(() => openCommand(s)));
    return;
  }
  removeItem(s.game.save, p.item, 1);
  if (it.pocket === 'balls') commit(s, { kind: 'ball', item: p.item });
  else commit(s, { kind: 'item', item: p.item, target: p.target, moveSlot: p.moveSlot });
}

export function updateMoves(s: BattleScene): void {
  const inp = s.game.input;
  const b = s.b;
  const me = s.chooserMon();
  const n = me.mon.moves.length;
  if (updateInfo(s)) return;
  const hasIntel = b.previewSpecies(1).length > 0;
  if (hasIntel && inp.pressed('start')) { openIntel(s, 'moves'); return; }
  // タッチの長押しで出した くわしい窓は、指を はなしたら閉じる
  if (s.peekTouch && !inp.pointer.down) { s.peekTouch = false; s.hud.detail = null; }
  const prev = s.moveCursor;
  if (inp.repeat('right') && s.moveCursor % 2 === 0 && s.moveCursor + 1 < n) s.moveCursor++;
  if (inp.repeat('left') && s.moveCursor % 2 === 1) s.moveCursor--;
  if (inp.repeat('down') && s.moveCursor + 2 < n) s.moveCursor += 2;
  if (inp.repeat('up') && s.moveCursor >= 2) s.moveCursor -= 2;
  if (prev !== s.moveCursor) {
    s.game.audio.sfx('cursor');
    if (s.hud.detail !== null && !s.peekTouch) s.hud.detail = s.moveCursor;
  }
  // select で くわしい窓の 開け閉め（キーボード）
  if (inp.pressed('select')) {
    s.hud.detail = s.hud.detail === null ? s.moveCursor : null;
    s.peekTouch = false;
    s.game.audio.sfx('cursor');
    return;
  }
  if (inp.pressed('b') && s.hud.detail !== null) { s.hud.detail = null; s.peekTouch = false; s.game.audio.sfx('cancel'); return; }
  let back = inp.pressed('b');
  let chosen = inp.pressed('a') ? s.moveCursor : -1;
  let wantIntel = false;
  const hits = s.game.hits;
  touchTargets(s);
  hits.add('bt:back', BACK_BTN, { tap: () => { back = true; } });
  if (hasIntel) hits.add('bt:intel', INTEL_BTN_MOVES, { tap: () => { wantIntel = true; } });
  for (let i = 0; i < n; i++) {
    hits.add(`bt:move:${i}`, moveRect(i), {
      tap: () => { chosen = i; s.moveCursor = i; },
      long: () => {
        s.moveCursor = i;
        s.hud.detail = i;
        s.peekTouch = true;
        peekLearned = true;
        s.game.audio.sfx('cursor');
      },
    });
  }
  hits.dispatch(inp);
  if (wantIntel) { openIntel(s, 'moves'); return; }
  if (back) { s.game.audio.sfx('cancel'); openCommand(s); return; }
  if (chosen >= 0) s.hud.detail = null;
  if (chosen < 0) return;
  const usable = b.usableMovesOf(me);
  const slot = me.mon.moves[chosen];
  if (!usable[chosen]) {
    s.game.audio.sfx('bump');
    s.mode = 'steps';
    s.queue(s.say(slot && slot.pp <= 0 ? 'わざの PPが のこっていない！' : 'その わざは いま だせない！'), s.call(() => { s.mode = 'moves'; }));
    return;
  }
  s.game.audio.sfx('confirm');
  if (s.double) { chooseTarget(s, me, chosen); return; }
  s.submit({ kind: 'move', slot: chosen });
}

// ---- ダブル: ねらいを えらぶ
/**
 * 相手 1 体の技（相手が 2 体）・だれでもの技は ねらいを えらぶ。まとめて あたる技は あたる 全員を 光らせて たしかめる。
 * それ以外（自分・味方・場の技、相手が 1 体だけ）は すぐ きめる。
 */
function chooseTarget(s: BattleScene, me: Combatant, slot: number): void {
  const mv = MOVES[me.mon.moves[slot]?.id ?? ''];
  if (!mv) { commit(s, { kind: 'move', slot }); return; }
  const o = s.b.targetOptions(me, mv);
  const spread = isSpread(targetOf(mv)) && o.targets.length > 1;
  if (!o.pick && !spread) { commit(s, { kind: 'move', slot }); return; }
  // 画面の 左から（キーの 左右で うごく 順）
  const targets = [...o.targets].sort((a, b) => s.center(a.side, a.slot).x - s.center(b.side, b.slot).x);
  // はじめは 正面の 相手（いなければ 左の 相手）
  let cursor = targets.findIndex((t) => t.side === 1 && t.slot === s.chooser);
  if (cursor < 0) cursor = Math.max(0, targets.findIndex((t) => t.side === 1));
  s.aim = { slot, targets, pick: o.pick, cursor };
  s.mode = 'target';
  const ally = o.targets.some((t) => t.side === 0);
  s.msg.show(o.pick ? `${mv.name}を だれに つかう？` : ally ? `${mv.name}は みかたにも あたる！` : `${mv.name}は あいて 2ひきに あたる！`, true);
}

export function updateTarget(s: BattleScene): void {
  const inp = s.game.input;
  const a = s.aim;
  if (!a) { s.mode = 'moves'; return; }
  s.msg.update();
  const n = a.targets.length;
  if (a.pick) {
    const prev = a.cursor;
    if (inp.repeat('right')) a.cursor = (a.cursor + 1) % n;
    if (inp.repeat('left')) a.cursor = (a.cursor + n - 1) % n;
    // 上は 相手、下は 味方
    for (const [key, side] of [['up', 1], ['down', 0]] as const) {
      if (!inp.repeat(key) || a.targets[a.cursor].side === side) continue;
      const j = a.targets.findIndex((t) => t.side === side);
      if (j >= 0) a.cursor = j;
    }
    if (prev !== a.cursor) s.game.audio.sfx('cursor');
  }
  let chosen = inp.pressed('a') ? a.cursor : -1;
  let back = inp.pressed('b');
  const hits = s.game.hits;
  hits.add('bt:back', BACK_BTN, { tap: () => { back = true; } });
  // すがた（手前に 描く ものほど あと）と HP の 窓を タップ
  const order = DRAW_ORDER.map((p) => a.targets.findIndex((t) => posOf(t.side, t.slot) === p)).filter((i) => i >= 0);
  for (const i of order) {
    const t = a.targets[i];
    const pick = (): void => { a.cursor = i; chosen = i; };
    hits.add(`bt:tgt:${i}`, tapRect(s, posOf(t.side, t.slot)), { tap: pick, highlight: false });
    hits.add(`bt:tgtbox:${i}`, dBox(t.side, t.slot), { tap: pick });
  }
  hits.dispatch(inp);
  if (back) { s.game.audio.sfx('cancel'); s.aim = null; s.mode = 'moves'; return; }
  if (chosen < 0) return;
  s.game.audio.sfx('confirm');
  const t = a.targets[chosen];
  commit(s, a.pick ? { kind: 'move', slot: a.slot, aim: { side: t.side, slot: t.slot } } : { kind: 'move', slot: a.slot });
}

/** すがたを タップする 的（見える 部分。味方は メッセージ欄の 上まで） */
function tapRect(s: BattleScene, p: number): Rect {
  const r = s.monRect(sideOf(p), slotOf(p));
  const pad = 6;
  return { x: r.x - pad, y: r.y - pad, w: r.w + pad * 2, h: Math.min(r.h + pad * 2, MSG_BOX.y - (r.y - pad)) };
}
