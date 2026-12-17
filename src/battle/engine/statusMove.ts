/**
 * バトルエンジンの 変化技（天気・フィールド・まもる・しかけ・かべ・回復・状態異常・能力変化 など）。
 */
import { ITEMS } from '../../data/items';
import type { MoveData } from '../../data/schema';
import { effectiveness } from '../../data/types';
import { isFainted } from '../../game/monster';
import { triggerPivot } from './attack';
import type { Battle } from './battle';
import { ignoresAbility, other, selfTargeted, terrainBlocks } from './calc';
import { boost, checkRoomService, confuse, damage, heal, mentalHerbCheck, pos, rememberItem, setHp, setStatus, setTerrain, setWeather, tryStatus } from './effects';
import { finish } from './faint';
import { boostsOf, keepsItem, restSleep, statusMoveV2 } from './mihate';
import { anchored, clearFog } from './mihateAct3';
import { freshBoosts, type Combatant, type Side } from './state';
import { switchTo } from './switching';
import { statusMoveTokoharu } from './tokoharu';
import { statusMoveNewEra } from './newEra';

export function statusMove(b: Battle, c: Combatant, t: Combatant, mv: MoveData): void {
  const fail = () => b.msg('しかし うまく きまらなかった！');
  const self = selfTargeted(mv);
  if (!self && mv.flags?.includes('sound') && !ignoresAbility(c, t)) {
    if (t.ability === 'soundproof') {
      b.reveal(t);
      b.msg(`${b.nameOf(t)}には きこえて いない みたいだ……`); return;
    }
    if (t.ability === 'echo_guard') {
      b.reveal(t);
      b.msg(`${b.nameOf(t)}は こだまがえしで おとを はねかえした！`);
      boost(b, t, { spa: 1 }, true);
      return;
    }
  }
  if (!self && (t.v.subHp ?? 0) > 0 && !mv.flags?.includes('sound') && c.ability !== 'infiltrator'
    && !['roar', 'haze', 'defog', 'encore', 'taunt'].includes(mv.special ?? '')) {
    fail(); return;
  }
  if (!self && mv.flags?.includes('powder') && (t.types.includes('grass') || t.ability === 'overcoat')) {
    if (!t.types.includes('grass')) b.reveal(t);
    b.msg(`${b.nameOf(t)}には きかない みたいだ……`); return;
  }
  // でんきの 変化技（まひの技）は じめんタイプに きかない
  if (!self && mv.status && mv.type === 'electric' && effectiveness('electric', t.types) === 0) {
    b.msg(`${b.nameOf(t)}には きかない みたいだ……`); return;
  }
  if (mv.weather) { setWeather(b, mv.weather, c, true); return; }
  if (mv.terrain) { setTerrain(b, mv.terrain, c, true); return; }
  if (statusMoveV2(b, c, mv, t)) return;
  if (statusMoveTokoharu(b, c, mv)) return;
  if (statusMoveNewEra(b, mv)) return;
  switch (mv.special) {
    case 'substitute': {
      const cost = Math.floor(c.stats.hp / 4);
      if ((c.v.subHp ?? 0) > 0 || cost <= 0 || c.mon.hp <= cost) return fail();
      damage(b, c, cost);
      c.v.subHp = cost;
      b.msg(`${b.nameOf(c)}は じぶんの みがわりを つくった！`);
      return;
    }
    case 'encore': {
      const last = t.v.lastMove;
      const slot = last ? t.mon.moves.find((s) => s.id === last) : undefined;
      if (!last || !slot || slot.pp <= 0 || t.v.encore || last === 'struggle' || last === mv.id) return fail();
      t.v.encore = { move: last, turns: 3 };
      b.msg(`${b.nameOf(t)}は アンコールを うけた！`);
      mentalHerbCheck(b, t);
      return;
    }
    case 'parting_shot': {
      const did = boost(b, t, { atk: -1, spa: -1 }, false, c);
      if (!did) return fail();
      triggerPivot(b, c);
      return;
    }
    case 'sticky_web': {
      const fs = other(c.side);
      const h = b.sides[fs].hazards;
      if (h.web) return fail();
      h.web = true;
      b.msg(`${b.sideName(fs)}の あしもとに ねばねばネットが はられた！`);
      return;
    }
    case 'protect':
    case 'endure': {
      const p = c.v.protectChain === 0 ? 1 : 1 / Math.pow(3, c.v.protectChain);
      if (b.rng() < p && b.queue.length > 0) {
        if (mv.special === 'protect') { c.v.protect = true; b.msg(`${b.nameOf(c)}は まもりの たいせいに はいった！`); }
        else { c.v.endure = true; b.msg(`${b.nameOf(c)}は こらえる たいせいに はいった！`); }
        c.v.protectChain++;
      } else { c.v.protectChain = 0; fail(); }
      return;
    }
    case 'spread_guard': {
      const p = c.v.protectChain === 0 ? 1 : 1 / Math.pow(3, c.v.protectChain);
      if (b.rng() < p && b.queue.length > 0) {
        b.sides[c.side].spreadGuard = true;
        b.msg(`${b.sideName(c.side)}の まえに いわの かべが そびえたった！`);
        c.v.protectChain++;
      } else { c.v.protectChain = 0; fail(); }
      return;
    }
    case 'fast_guard': {
      const p = c.v.protectChain === 0 ? 1 : 1 / Math.pow(3, c.v.protectChain);
      if (b.rng() < p && b.queue.length > 0) {
        b.sides[c.side].fastGuard = true;
        b.msg(`${b.sideName(c.side)}は はやわざガードの かまえを とった！`);
        c.v.protectChain++;
      } else { c.v.protectChain = 0; fail(); }
      return;
    }
    case 'ally_switch': {
      if (!b.isDouble) return fail();
      const sd = b.sides[c.side];
      const otherSlot = c.slot === 0 ? 1 : 0;
      const ally = sd.slots[otherSlot];
      sd.slots[otherSlot] = c;
      sd.slots[c.slot] = ally;
      c.slot = otherSlot;
      if (ally) ally.slot = otherSlot === 0 ? 1 : 0;
      sd.active = sd.slots[0];
      b.msg(`${b.nameOf(c)}は たちいちを いれかえた！`);
      return;
    }
    case 'coaching':
      if (!b.isDouble || t.side !== c.side || t === c || isFainted(t.mon)) return fail();
      boost(b, t, { atk: 1, def: 1 }, true);
      return;
    case 'life_dew': {
      let anyHeal = false;
      for (const m of b.isDouble ? b.fielded(c.side) : [c]) {
        if (heal(b, m, Math.max(1, Math.floor(m.stats.hp / 4)))) anyHeal = true;
      }
      if (!anyHeal) return fail();
      b.msg(`${b.sideName(c.side)}の たいりょくが いのちのしずくで かいふくした！`);
      return;
    }
    case 'after_you': {
      if (!b.isDouble || t.side !== c.side || t === c || isFainted(t.mon) || t.v.moved) return fail();
      const idx = b.queue.findIndex((q) => q.c === t);
      if (idx < 0) return fail();
      const [item] = b.queue.splice(idx, 1);
      b.queue.unshift(item);
      b.msg(`${b.nameOf(t)}に じゅんばんを ゆずった！`);
      return;
    }
    case 'psych_up_ally': {
      if (!b.isDouble || t.side !== c.side || t === c || isFainted(t.mon)) return fail();
      let copied = false;
      for (const k of ['atk', 'def', 'spa', 'spd', 'spe'] as const) {
        if (t.boosts[k] > c.boosts[k]) {
          const delta = t.boosts[k] - c.boosts[k];
          c.boosts[k] = t.boosts[k];
          b.ev.push({ t: 'boost', ...pos(c), stat: k, delta });
          copied = true;
        }
      }
      if (!copied) return fail();
      b.msg(`${b.nameOf(c)}は ${b.nameOf(t)}の あがった のうりょくを きょうゆうした！`);
      return;
    }
    case 'ally_cheer':
      if (!b.isDouble || t.side !== c.side || t === c || isFainted(t.mon) || t.v.moved) return fail();
      t.v.cheer = true;
      b.msg(`${b.nameOf(c)}は ${b.nameOf(t)}を おうえんしている！`);
      return;
    case 'draw_fire':
      if (!b.isDouble) return fail();
      c.v.drawFire = true;
      b.msg(`${b.nameOf(c)}は ちゅうもくの まとに なった！`);
      return;
    case 'leech_seed':
      if (t.types.includes('grass') || t.v.leechSeed) return fail();
      t.v.leechSeed = true;
      b.msg(`${b.nameOf(t)}に たねを うえつけた！`);
      return;
    case 'rest':
      if (c.mon.hp >= c.stats.hp || c.ability === 'insomnia' || terrainBlocks(b, c, 'slp')) return fail();
      c.mon.status = null;
      setStatus(b, c, 'slp');
      c.mon.sleep = restSleep(b, c, mv);
      heal(b, c, c.stats.hp);
      b.msg(`${b.nameOf(c)}は ぐっすり ねむって げんきに なった！`);
      return;
    case 'roar': {
      if (anchored(b, t)) return; // 本編: いしずえ
      if (b.isWild) {
        if (b.opts.noRun && c.side === 0) return fail();
        b.msg(c.side === 0 ? `${b.nameOf(t)}は おどろいて にげだした！` : `${b.nameOf(t)}は おいはらわれて しまった！`);
        finish(b, c.side === 0 ? 'flee' : 'run');
        return;
      }
      const cand = b.isDouble ? b.benchOf(t.side, t.slot)
        : b.sides[t.side].party.map((_m, i) => i).filter((i) => i !== t.index && !isFainted(b.sides[t.side].party[i]));
      if (!cand.length) return fail();
      switchTo(b, t.side, cand[Math.floor(b.rng() * cand.length)], true, true, t.slot);
      return;
    }
    case 'stealth_rock': {
      const fs = other(c.side);
      const h = b.sides[fs].hazards;
      if (h.rocks) return fail();
      h.rocks = true;
      b.msg(`${b.sideName(fs)}の まわりに とがった いわが ういた！`);
      return;
    }
    case 'spikes': {
      const fs = other(c.side);
      const h = b.sides[fs].hazards;
      if (h.spikes >= 3) return fail();
      h.spikes++;
      b.msg(`${b.sideName(fs)}の あしもとに とげが ちらばった！`);
      return;
    }
    case 'toxic_spikes': {
      const fs = other(c.side);
      const h = b.sides[fs].hazards;
      if (h.tspikes >= 2) return fail();
      h.tspikes++;
      b.msg(`${b.sideName(fs)}の あしもとに どくの とげが ちらばった！`);
      return;
    }
    case 'reflect':
    case 'light_screen': {
      const s = b.sides[c.side];
      const key = mv.special === 'reflect' ? 'reflect' : 'lightScreen';
      if (s[key] > 0) return fail();
      s[key] = c.mon.item && ITEMS[c.mon.item]?.held === 'light_clay' ? 8 : 5;
      b.msg(mv.special === 'reflect' ? 'ぶつりこうげきに つよい かべが できた！' : 'とくしゅこうげきに つよい かべが できた！');
      return;
    }
    case 'tailwind': {
      const s = b.sides[c.side];
      if (s.tailwind > 0) return fail();
      s.tailwind = 4;
      b.msg('うしろから つよい かぜが ふきはじめた！');
      return;
    }
    case 'trick_room':
      if (b.field.trickRoom > 0) { b.field.trickRoom = 0; b.msg('ゆがんだ くうかんが もとに もどった！'); }
      else {
        b.field.trickRoom = b.isDouble ? 5 : 6;
        b.msg('くうかんが ゆがんで おそい ものから うごくように なった！');
        for (const s of [0, 1] as Side[]) for (const x of b.fielded(s)) checkRoomService(b, x);
      }
      return;
    case 'haze':
      for (const s of [0, 1] as Side[]) for (const x of b.sides[s].slots) if (x) x.boosts = freshBoosts();
      b.msg('すべての のうりょくの へんかが もとに もどった！');
      return;
    case 'focus_energy':
      if (c.v.focusEnergy) return fail();
      c.v.focusEnergy = true;
      b.msg(`${b.nameOf(c)}は きあいを みなぎらせた！`);
      return;
    case 'belly_drum':
      if (c.mon.hp <= c.stats.hp / 2 || c.boosts.atk >= 6) return fail();
      damage(b, c, Math.floor(c.stats.hp / 2));
      c.boosts.atk = 6;
      b.ev.push({ t: 'boost', ...pos(c), stat: 'atk', delta: 6 });
      b.msg(`${b.nameOf(c)}は たいりょくを けずって こうげきを さいだいまで あげた！`);
      return;
    case 'pain_split': {
      const avg = Math.floor((c.mon.hp + t.mon.hp) / 2);
      setHp(b, c, Math.min(c.stats.hp, avg));
      setHp(b, t, Math.min(t.stats.hp, avg));
      b.msg('おたがいの たいりょくを わけあった！');
      return;
    }
    case 'heal_bell':
      for (const m of b.sides[c.side].party) { m.status = null; m.sleep = undefined; }
      for (const x of b.isDouble ? b.fielded(c.side) : [c]) b.ev.push({ t: 'status', ...pos(x), status: null });
      b.msg('なかまの じょうたいいじょうが すべて なおった！');
      return;
    case 'taunt':
      if (t.v.taunt > 0) return fail();
      t.v.taunt = 3;
      b.msg(`${b.nameOf(t)}は ちょうはつに のって しまった！`);
      mentalHerbCheck(b, t);
      return;
    case 'yawn':
      if (t.v.yawn > 0 || t.mon.status || terrainBlocks(b, t, 'slp')) return fail();
      t.v.yawn = 2;
      b.msg(`${b.nameOf(t)}の まぶたが おもく なってきた……`);
      return;
    case 'weather_heal': {
      const w = b.field.weather;
      const frac = w === 'sun' ? 2 / 3 : w ? 1 / 4 : 1 / 2;
      if (!heal(b, c, Math.max(1, Math.floor(c.stats.hp * frac)))) return fail();
      b.msg(`${b.nameOf(c)}の たいりょくが かいふくした！`);
      return;
    }
    case 'roost':
      if (!heal(b, c, Math.floor(c.stats.hp / 2))) return fail();
      if (c.types.includes('flying')) { c.v.roost = true; c.types = c.types.filter((x) => x !== 'flying'); if (!c.types.length) c.types = ['normal']; }
      b.msg(`${b.nameOf(c)}は はねを やすめて かいふくした！`);
      return;
    case 'trick': {
      if (!c.mon.item && !t.mon.item) return fail();
      if (t !== c && keepsItem(b, t)) return;
      if (b.opts.kind === 'trainer' || c.side === 1) rememberItem(b, c.side === 0 ? c.mon : t.mon);
      const a = c.mon.item; c.mon.item = t.mon.item; t.mon.item = a;
      if (c.mon.item) b.revealItem(c);
      if (t.mon.item) b.revealItem(t);
      b.msg('おたがいの もちものを いれかえた！');
      return;
    }
    case 'defog': {
      for (const s of [0, 1] as Side[]) {
        const h = b.sides[s].hazards; h.rocks = false; h.spikes = 0; h.tspikes = 0; h.crack = false; h.web = false; h.mire = false;
        b.sides[s].reflect = 0; b.sides[s].lightScreen = 0;
      }
      b.msg('きりを はらって ばを きれいに した！');
      clearFog(b); // 本編: 戦闘の 天気の きりも はらう
      boost(b, t, { eva: -1 }, false, c);
      return;
    }
  }
  // 汎用: 回復・状態異常・こんらん・能力変化
  let did = false;
  if (mv.heal) {
    if (heal(b, c, Math.max(1, Math.floor(c.stats.hp * mv.heal)))) { b.msg(`${b.nameOf(c)}の たいりょくが かいふくした！`); did = true; }
  }
  if (mv.status) did = tryStatus(b, c, t, mv.status, false) || did;
  if (mv.confuse) did = confuse(b, t) || did;
  const bs = boostsOf(b, c, mv);
  if (bs) did = boost(b, mv.boostSelf || self ? c : t, bs, !!(mv.boostSelf || self), c) || did;
  if (!did) fail();
}
