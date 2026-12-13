/**
 * バトルの イベントの 再生: エンジン（engine/battle.ts）が 返した イベントの 列を、演出の ステップに して 積む。
 * くりだす・ひっこめる・たおれる・経験値・レベル・賞金・カプセルを 投げる は ここ。
 * 技・当たり・HP・状態異常・天気・フィールドの 見た目は 演出（fx/battleFx.ts）が ステップを 積む。
 */
import { playCry } from '../audio/cry';
import { displayName } from '../game/monster';
import { addMoney, markSeen } from '../game/state';
import { LearnMoveScene } from '../ui/menus';
import type { BattleScene, Disp } from './battleScene';
import { ENEMY, evPos, sideOf } from './battleLayout';
import type { BattleEvent, Side, Snap } from './engine/state';

/** イベントの 列を 再生する（入力を 待つ 画面から ステップの 再生へ。おわったら 次の 入力へ） */
export function playEvents(s: BattleScene, evs: BattleEvent[]): void {
  s.mode = 'steps';
  s.batch = s.fx.arrange(reorder(evs));
  s.hud.scan(evs, s.b, s.setup.enemy);
  for (let i = 0; i < s.batch.length; i++) queueEvent(s, s.batch[i], i);
  s.queue(s.call(() => s.next()));
}

function queueEvent(s: BattleScene, e: BattleEvent, i: number): void {
  switch (e.t) {
    case 'msg':
      s.fx.msg(e.text, i, s.batch);
      s.queue(s.say(e.text, s.fx.hold(i)));
      break;
    case 'send': {
      const p = evPos(e);
      s.queue(s.call(() => { s.hud.reset(p); s.fx.reset(p); }));
      queueSend(s, p, e.index, e.snap);
      break;
    }
    case 'recall': {
      const p = evPos(e);
      s.queue(s.call(() => s.fx.reset(p)));
      queueRecall(s, p);
      break;
    }
    // ---- 技・当たり・HP・状態異常は 演出（fx/battleFx.ts）が ステップを積む
    case 'use':
      s.fx.use(e, i, s.batch);
      break;
    case 'hit':
      s.fx.hit(e, i, s.batch);
      break;
    case 'hp':
      s.fx.hp(e, i, s.batch);
      break;
    case 'faint':
      queueFaint(s, evPos(e), i);
      break;
    case 'status':
      s.fx.status(e);
      break;
    case 'boost':
      s.queue(s.call(() => {
        const up = e.delta > 0;
        const p = evPos(e);
        s.hud.boost(p, e.stat, e.delta);
        s.game.audio.sfx(up ? 'statUp' : 'statDown');
        s.fx.boost(p, up);
      }), s.fx.wait(28, 6));
      break;
    case 'weather':
      s.queue(s.call(() => { s.weather = e.weather; s.fx.weather(e.weather); }));
      break;
    case 'terrain':
      s.fx.terrain(e, i, s.batch);
      break;
    case 'ball':
      queueBall(s, e.item, e.shakes, e.caught, e.crit);
      break;
    case 'exp':
      queueExp(s, e.index, e.from, e.to, e.levels);
      break;
    case 'level':
      queueLevel(s, e.index, e.level, e.before, e.after);
      break;
    case 'learn':
      s.queue(s.sceneStep((done) => new LearnMoveScene(s.game, s.game.save.party[e.index], e.move, () => done())));
      break;
    case 'money':
      queueMoney(s, e.amount);
      break;
    case 'end':
      // 賞金の ない しょうぶ（バトル施設）でも 負けた トレーナーの ひとことは 出す
      if (s.setup.facility && e.result === 'win') queueTrainerLose(s);
      break;
  }
}

/** 表示の 状態を エンジンの 写し（Snap）に そろえる（大きさ・位置・白さも もとに もどす） */
export function setFromSnap(d: Disp, index: number, s: Snap): void {
  d.snap = s;
  d.index = index;
  d.hp = s.hp;
  d.shownHp = s.hp;
  d.maxHp = Math.max(1, s.maxHp);
  d.status = s.status;
  d.level = s.level;
  d.exp = s.exp;
  d.shownExp = s.exp;
  d.offX = 0;
  d.offY = 0;
  d.sink = 0;
  d.scale = 1;
  d.white = 0;
}

/** 手持ちの 名前（こちらの 側は エンジンの 手持ち。タッグでは うしろに 味方トレーナーの 手持ちが つづく） */
function nameFor(s: BattleScene, side: Side, index: number): string {
  const m = s.b.sides[side].party[index];
  return m ? displayName(m) : '';
}

function queueSend(s: BattleScene, p: number, index: number, snap: Snap): void {
  const side = sideOf(p);
  const d = s.disp[p];
  const wildIntro = side === 1 && s.setup.kind === 'wild' && d.snap && !d.info;
  if (wildIntro) {
    s.queue(s.call(() => {
      setFromSnap(d, index, snap);
      d.name = nameFor(s, side, index);
      d.visible = true;
      d.info = true;
      markSeen(s.game.save, snap.species);
    }), s.wait(6));
    return;
  }
  // トレーナーが画面の外へ下がる → カプセルが開いて出てくる（タッグの 味方トレーナーは 自分の モンスターを 出すとき）
  const tkey = side === 1 ? 'enemy' : s.tag && s.b.ownerOf(0, index) === 1 ? 'partner' : 'player';
  if (s.showTrainer[tkey]) {
    const dir = side === 0 ? -1 : 1;
    s.queue(s.tween(16, (p) => { s.trainerOff[tkey] = dir * 320 * p; }), s.call(() => { s.showTrainer[tkey] = false; }));
  }
  s.queue(
    s.call(() => {
      setFromSnap(d, index, snap);
      d.name = nameFor(s, side, index);
      d.visible = true;
      d.info = false;
      d.scale = 0.05;
      d.white = 1;
      s.game.audio.sfx('ballOpen');
      s.burst(p, '#ffffff', 'star', 14);  // 出てくる絵の中心から
      if (side === 1) markSeen(s.game.save, snap.species);
    }),
    s.tween(12, (p) => { d.scale = 0.05 + 0.95 * p; }),
    s.tween(10, (p) => { d.white = 1 - p; }),
    s.call(() => { d.info = true; void playCry(s.game, snap.species); }),
    s.wait(18),
  );
}

function queueRecall(s: BattleScene, p: number): void {
  const d = s.disp[p];
  s.queue(
    s.call(() => { d.white = 0.8; s.game.audio.sfx('ballClick'); }),
    s.tween(12, (p) => { d.scale = 1 - 0.95 * p; }),
    s.call(() => { d.visible = false; d.info = false; d.scale = 1; d.white = 0; }),
    s.wait(8),
  );
}

function queueFaint(s: BattleScene, p: number, i: number): void {
  const d = s.disp[p];
  const lastEnemy = sideOf(p) === 1 && s.b.result === 'win' && !s.batch.slice(i + 1).some((e) => e.t === 'faint' && e.side === 1);
  s.queue(
    s.call(() => { if (d.snap) void playCry(s.game, d.snap.species, 0.72); }),
    s.wait(14),
    s.call(() => s.game.audio.sfx('faint')),
    s.fx.faint(p),
    s.call(() => { d.visible = false; d.info = false; d.sink = 0; }),
    s.wait(10),
  );
  if (lastEnemy) {
    s.queue(s.call(() => { void s.game.audio.jingle(s.setup.kind === 'trainer' ? 'trainerVictory' : 'victory', false); }));
  }
}

/** 場に 出ている その 手持ちの 味方の 表示の 番号（いなければ -1） */
function allyPos(s: BattleScene, index: number): number {
  for (const p of [0, 2]) {
    const d = s.disp[p];
    if (d.visible && d.index === index) return p;
  }
  return -1;
}

function queueExp(s: BattleScene, index: number, from: number, to: number, levels: number): void {
  s.queue(s.call(() => {
    s.expPlan = { to, remaining: levels };
    const p = allyPos(s, index);
    if (p >= 0) { const d = s.disp[p]; d.shownExp = from; d.exp = levels > 0 ? 1 : to; }
  }), () => {
    const p = allyPos(s, index);
    if (p < 0) return true;
    const d = s.disp[p];
    if (s.game.input.pressed('a') || s.game.input.tap) d.shownExp = d.exp;
    if (d.shownExp < d.exp) {
      d.shownExp = Math.min(d.exp, d.shownExp + 0.012);
      if (s.t % 4 === 0) s.game.audio.sfx('expTick');
      return false;
    }
    return true;
  });
}

function queueLevel(s: BattleScene, index: number, level: number, before: Record<string, number>, after: Record<string, number>): void {
  const keys = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
  s.queue(s.call(() => {
    s.game.audio.sfx('sparkle');
    s.game.audio.sfx('statUp');
    const p = allyPos(s, index);
    if (p >= 0) {
      const d = s.disp[p];
      d.level = level;
      const gain = after.hp - before.hp;
      d.maxHp = after.hp;
      d.hp = Math.min(after.hp, d.hp + gain);
      d.shownHp = d.hp;
      s.expPlan.remaining = Math.max(0, s.expPlan.remaining - 1);
      d.shownExp = 0;
      d.exp = s.expPlan.remaining > 0 ? 1 : s.expPlan.to;
      s.burst(p, '#f8e070', 'star', 12);
    }
    s.levelWin = { name: nameFor(s, 0, index), before: keys.map((k) => before[k]), after: keys.map((k) => after[k]), showTotals: false };
  }), () => {
    const inp = s.game.input;
    if (!(inp.pressed('a') || inp.tap)) return false;
    s.game.audio.sfx('cursor');
    if (s.levelWin && !s.levelWin.showTotals) { s.levelWin.showTotals = true; return false; }
    s.levelWin = null;
    return true;
  });
  // 経験値バーの続き（次のレベルまで、または最後の位置まで）
  s.queue(() => {
    const p = allyPos(s, index);
    if (p < 0) return true;
    const d = s.disp[p];
    if (d.shownExp < d.exp) {
      d.shownExp = Math.min(d.exp, d.shownExp + 0.012);
      if (s.t % 4 === 0) s.game.audio.sfx('expTick');
      return false;
    }
    return true;
  });
}

function queueMoney(s: BattleScene, amount: number): void {
  queueTrainerLose(s);
  s.queue(s.call(() => addMoney(s.game.save, amount)));
}

/** 負けた トレーナーが もどってきて ひとこと */
function queueTrainerLose(s: BattleScene): void {
  const tr = s.setup.trainer;
  if (tr) {
    const sv = s.game.save;
    const lose = tr.lose.replace(/\{player\}/g, sv.name).replace(/\{rival\}/g, sv.rival);
    s.queue(
      s.call(() => { s.showTrainer.enemy = true; s.trainerOff.enemy = 320; }),
      s.tween(18, (p) => { s.trainerOff.enemy = 320 * (1 - p); }),
      s.say(lose, 90),
    );
  }
}

// ---- カプセルを投げる
function queueBall(s: BattleScene, item: string, shakes: number, caught: boolean, crit: boolean): void {
  const d = s.disp[1];
  const c = s.capsule;
  const sx = 120;
  const sy = 250;
  // 敵の絵の中心に当たり、足場に落ちる（絵の大きさで高さが変わる）
  const { x: tx, y: ty } = s.center(1);
  const groundY = ENEMY.y - 12;
  s.queue(
    s.call(() => { c.item = item; c.visible = true; c.x = sx; c.y = sy; s.game.audio.sfx('ballThrow'); }),
    s.tween(26, (p) => {
      c.x = sx + (tx - sx) * p;
      c.y = sy + (ty - sy) * p - Math.sin(p * Math.PI) * 120;
      c.rot = p * Math.PI * 4;
    }),
  );
  if (crit) {
    s.queue(s.call(() => { s.game.audio.sfx('shine'); s.burst(1, '#f8f0a0', 'star', 12, tx, ty); }), s.tween(24, (p) => { c.rot = p * Math.PI * 6; }));
  }
  s.queue(
    s.call(() => { s.game.audio.sfx('ballOpen'); d.white = 1; s.burst(1, '#ffffff', 'dot', 16, tx, ty); }),
    s.tween(12, (p) => { d.scale = 1 - 0.95 * p; d.offY = (ty - ENEMY.y) * p; }),  // カプセルの位置へ吸いこまれる
    s.call(() => { d.visible = false; d.offY = 0; }),
    s.wait(8),
    s.tween(12, (p) => { c.y = ty + (groundY - ty) * p * p; c.rot = 0; }),
    s.call(() => s.game.audio.sfx('thud')),
    s.tween(8, (p) => { c.y = groundY - Math.sin(p * Math.PI) * 10; }),
    s.wait(16),
  );
  for (let i = 0; i < shakes; i++) {
    s.queue(
      s.call(() => s.game.audio.sfx('ballShake')),
      s.tween(18, (p) => { c.rot = Math.sin(p * Math.PI * 2) * 0.45; c.x = tx + Math.sin(p * Math.PI * 2) * 3; }),
      s.wait(20),
    );
  }
  if (caught) {
    s.queue(
      s.call(() => { s.game.audio.sfx('ballClick'); s.burst(1, '#f8e070', 'star', 10, tx, groundY - 8); }),
      s.wait(24),
      s.call(() => { void s.game.audio.jingle('catch', false); }),
      s.wait(10),
    );
  } else {
    s.queue(
      s.call(() => {
        c.visible = false;
        s.game.audio.sfx('ballOpen');
        s.burst(1, '#ffffff', 'dot', 16, tx, groundY - 8);
        d.visible = true;
        d.white = 1;
        d.scale = 0.05;
      }),
      s.tween(12, (p) => { d.scale = 0.05 + 0.95 * p; }),
      s.tween(8, (p) => { d.white = 1 - p; }),
      s.call(() => { if (d.snap) void playCry(s.game, d.snap.species); }),
    );
  }
}

/**
 * 経験値やレベルのイベントは、エンジンでは「数字 → 文」の順に出る。画面では「文 → バーが動く」にしたいので、
 * [exp, msg] と [level, msg] の並びを入れかえる。
 */
function reorder(evs: BattleEvent[]): BattleEvent[] {
  const out = [...evs];
  for (let i = 0; i < out.length - 1; i++) {
    const a = out[i];
    const b = out[i + 1];
    if ((a.t === 'exp' || a.t === 'level') && b.t === 'msg') {
      out[i] = b;
      out[i + 1] = a;
      i++;
    }
  }
  return out;
}
