/**
 * バトルエンジンの ターンの おわり（天気・特性・持ち物・やどりぎ・状態異常の ダメージ・かべや 場の のこり ターン）。
 */
import { ITEMS } from '../../data/items';
import { MOVES } from '../../data/moves';
import { isFainted, speciesOf } from '../../game/monster';
import type { Battle } from './battle';
import { grounded, orderAll, orderSides, other } from './calc';
import { boost, damage, heal, setStatus, TERRAIN_END, tryStatus, WEATHER_END } from './effects';
import { checkFaints } from './faint';
import { endSideV2, endTurnV2, SAND_IMMUNE_V2 } from './mihate';
import type { Combatant, Side } from './state';
import { endTurnTokoharu, keepsSideTimersTokoharu } from './tokoharu';

export function endOfTurn(b: Battle): void {
  b.acting = null;
  // 速い順（シングルは 2 体の 順、ダブルは 場の 全員）
  const order: (Combatant | null)[] = b.isDouble ? orderAll(b) : orderSides(b).map((s) => b.sides[s].active);
  const w = b.field.weather;
  // 天気
  if (w && b.field.weatherTurns < 9999) {
    b.field.weatherTurns--;
    if (b.field.weatherTurns <= 0) {
      b.msg(WEATHER_END[w]);
      b.field.weather = null;
      b.ev.push({ t: 'weather', weather: null });
    }
  }
  const w2 = b.field.weather;
  for (const c of order) {
    if (!c || isFainted(c.mon)) continue;
    if (w2 === 'sand' && !c.types.some((t) => t === 'rock' || t === 'ground' || t === 'steel')
      && !['sand_rush', 'sand_force', 'overcoat', 'magic_guard', ...SAND_IMMUNE_V2].includes(c.ability)) {
      damage(b, c, Math.max(1, Math.floor(c.stats.hp / 16)));
      b.msg(`すなあらしが ${b.nameOf(c)}を おそう！`);
    }
    if (w2 === 'rain' && (c.ability === 'rain_dish' || c.ability === 'tide_heart') && heal(b, c, Math.floor(c.stats.hp / 16))) { b.reveal(c); b.msg(`${b.nameOf(c)}は あまつゆで かいふくした！`); }
    if (w2 === 'rain' && c.ability === 'dry_skin' && heal(b, c, Math.floor(c.stats.hp / 8))) { b.reveal(c); b.msg(`${b.nameOf(c)}は あめで うるおった！`); }
    if (w2 === 'sun' && (c.ability === 'dry_skin' || c.ability === 'solar_power')) { b.reveal(c); damage(b, c, Math.max(1, Math.floor(c.stats.hp / 8))); b.msg(`${b.nameOf(c)}は ひざしで たいりょくが へった！`); }
    if (w2 === 'snow' && c.ability === 'ice_body' && heal(b, c, Math.floor(c.stats.hp / 16))) { b.reveal(c); b.msg(`${b.nameOf(c)}は ゆきで かいふくした！`); }
    if (w2 === 'rain' && c.ability === 'hydration' && c.mon.status) { b.reveal(c); setStatus(b, c, null); b.msg(`${b.nameOf(c)}の じょうたいが なおった！`); }
    checkFaints(b, c);
    if (b.ended) return;
  }
  for (const c of order) {
    if (!c || isFainted(c.mon)) continue;
    const it = c.mon.item ? ITEMS[c.mon.item] : undefined;
    // わかばのにわ: 地面に いる モンスターは 1/16 かいふく
    if (b.field.terrain?.id === 'grassy' && grounded(c, b) && heal(b, c, Math.max(1, Math.floor(c.stats.hp / 16)))) b.msg(`${b.nameOf(c)}は わかばの めぐみで かいふくした！`);
    if (it?.held === 'leftovers' && heal(b, c, Math.max(1, Math.floor(c.stats.hp / 16)))) { b.revealItem(c); b.msg(`${b.nameOf(c)}は いやしのこけで すこし かいふくした。`); }
    // やどりぎ
    if (c.v.leechSeed) {
      const fs = b.fielded(other(c.side));
      const foe = b.isDouble ? fs.find((f) => f.slot === c.slot) ?? fs[0] ?? null : b.sides[other(c.side)].active;
      if (foe && !isFainted(foe.mon) && c.ability !== 'magic_guard') {
        const d = damage(b, c, Math.max(1, Math.floor(c.stats.hp / 8)));
        heal(b, foe, d);
        b.msg(`やどりぎが ${b.nameOf(c)}の たいりょくを うばう！`);
      }
    }
    // 状態異常のダメージ
    if (!isFainted(c.mon) && c.ability !== 'magic_guard') {
      if (c.mon.status === 'brn') { damage(b, c, Math.max(1, Math.floor(c.stats.hp / 16))); b.msg(`${b.nameOf(c)}は やけどの いたみに たえている！`); }
      if (c.mon.status === 'psn' || c.mon.status === 'tox') {
        if (c.ability === 'poison_heal') { if (heal(b, c, Math.floor(c.stats.hp / 8))) { b.reveal(c); b.msg(`${b.nameOf(c)}は どくで げんきに なった！`); } }
        else if (c.mon.status === 'psn') { damage(b, c, Math.max(1, Math.floor(c.stats.hp / 8))); b.msg(`${b.nameOf(c)}は どくで くるしんでいる！`); }
        else {
          // もうどく: n/16（n は 1 から 1 ターンごとに ふえ、15 まで）
          c.v.toxic = Math.min(15, Math.max(1, c.v.toxic));
          damage(b, c, Math.max(1, Math.floor((c.stats.hp * c.v.toxic) / 16)));
          c.v.toxic++;
          b.msg(`${b.nameOf(c)}は もうどくで くるしんでいる！`);
        }
      }
    }
    // あくび
    if (c.v.yawn > 0 && !isFainted(c.mon)) {
      c.v.yawn--;
      if (c.v.yawn === 0) tryStatus(b, c, c, 'slp', true);
    }
    if (c.v.taunt > 0) { c.v.taunt--; if (c.v.taunt === 0) b.msg(`${b.nameOf(c)}の ちょうはつの こうかが とけた。`); }
    if (c.v.encore) {
      c.v.encore.turns--;
      const slot = c.mon.moves.find((s) => s.id === c.v.encore!.move);
      if (c.v.encore.turns <= 0 || !slot || slot.pp <= 0) {
        c.v.encore = undefined;
        b.msg(`${b.nameOf(c)}の アンコールが とけた！`);
      }
    }
    if (!isFainted(c.mon)) {
      if (c.ability === 'speed_boost' && c.v.turnsOut > 0) { b.reveal(c); boost(b, c, { spe: 1 }, true); }
      if (c.ability === 'shed_skin' && c.mon.status && b.rng() < 1 / 3) { b.reveal(c); setStatus(b, c, null); b.msg(`${b.nameOf(c)}は ぬけがわって げんきに なった！`); }
      if (it?.held === 'flame_orb' && !c.mon.status) { b.revealItem(c); tryStatus(b, c, c, 'brn', true); }
      if (it?.held === 'toxic_orb' && !c.mon.status) { b.revealItem(c); tryStatus(b, c, c, 'tox', true); }
    }
    if (c.v.roost) { c.v.roost = false; c.types = [...speciesOf(c.mon).types]; }
    endTurnV2(b, c);
    endTurnTokoharu(b, c);
    c.v.protect = false;
    c.v.endure = false;
    c.v.ejectGuard = false;
    if (c.v.lastMove && !['protect', 'endure', 'spread_guard', 'fast_guard'].includes(MOVES[c.v.lastMove]?.special ?? '')) c.v.protectChain = 0;
    checkFaints(b, c);
    if (b.ended) return;
  }
  for (const s of [0, 1] as Side[]) {
    const sd = b.sides[s];
    sd.spreadGuard = false;
    sd.fastGuard = false;
    if (!keepsSideTimersTokoharu(b, s)) {
      if (sd.reflect > 0 && --sd.reflect === 0) b.msg(`${b.sideName(s)}の ぶつりの かべが きえた。`);
      if (sd.lightScreen > 0 && --sd.lightScreen === 0) b.msg(`${b.sideName(s)}の とくしゅの かべが きえた。`);
      if (sd.tailwind > 0 && --sd.tailwind === 0) b.msg(`${b.sideName(s)}の おいかぜが やんだ。`);
    }
    endSideV2(b, s);
  }
  if (b.field.trickRoom > 0 && --b.field.trickRoom === 0) b.msg('ゆがんだ くうかんが もとに もどった！');
  if (b.field.gravity && b.field.gravity > 0 && --b.field.gravity === 0) b.msg('じゅうりょくが もとに もどった！');
  const tr = b.field.terrain;
  if (tr && --tr.turns <= 0) {
    b.field.terrain = null;
    b.ev.push({ t: 'terrain', terrain: null });
    b.msg(TERRAIN_END[tr.id]);
  }
}
