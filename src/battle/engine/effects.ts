/**
 * バトルエンジンの HP・状態異常・こんらん・能力ランク・天気・フィールドを 変える 処理（イベントと ことばを 出す）。
 */
import { ITEMS } from '../../data/items';
import type { BoostKey, MajorStatus, MoveData, Terrain, Weather } from '../../data/schema';
import { isFainted, type Monster } from '../../game/monster';
import type { Battle } from './battle';
import { grounded, ignoresAbility, terrainBlocks } from './calc';
import { noConfusion } from './mihateAct3';
import { TERRAIN_NAMES, type Combatant, type Side } from './state';
import { postDamageTokoharu } from './tokoharu';

const STAT_NAMES: Record<BoostKey, string> = {
  atk: 'こうげき', def: 'ぼうぎょ', spa: 'とくこう', spd: 'とくぼう', spe: 'すばやさ', acc: 'めいちゅう', eva: 'かいひ',
};
const STATUS_TEXT: Record<MajorStatus, string> = {
  brn: 'は やけどを おった！', par: 'は まひして うごきにくく なった！', psn: 'は どくに おかされた！',
  tox: 'は もうどくに おかされた！', slp: 'は ねむって しまった！', frz: 'は こおりついて しまった！',
};
const WEATHER_START: Record<Weather, string> = {
  sun: 'ひざしが つよく なった！', rain: 'あめが ふりはじめた！', sand: 'すなあらしが ふきはじめた！', snow: 'ゆきが ふりはじめた！',
  fog: 'きりが たちこめた！',
};
export const WEATHER_END: Record<Weather, string> = {
  sun: 'ひざしが もとに もどった。', rain: 'あめが やんだ。', sand: 'すなあらしが おさまった。', snow: 'ゆきが やんだ。',
  fog: 'きりが はれた。',
};
/** 天気を 8 ターンに のばす 持ち物（道具が あれば。きり（本編）には ない） */
const WEATHER_ROCK: Partial<Record<Weather, string>> = { sun: 'heat_rock', rain: 'damp_rock', sand: 'smooth_rock', snow: 'icy_rock' };
const TERRAIN_START: Record<Terrain, string> = {
  electric: 'あしもとを でんきが かけめぐった！', grassy: 'あしもとに わかばが しげった！',
  psychic: 'あしもとが ふしぎな ちからに つつまれた！', misty: 'あしもとに あさもやが たちこめた！',
};
export const TERRAIN_END: Record<Terrain, string> = {
  electric: 'あしもとの でんきが きえた。', grassy: 'あしもとの わかばが かれた。',
  psychic: 'あしもとの ふしぎな ちからが きえた。', misty: 'あしもとの あさもやが はれた。',
};

/** イベント用の 位置（slot 0 は はぶく。シングルの イベントは 前と おなじ 形） */
export function pos(c: Combatant): { side: Side; slot?: number } {
  return c.slot ? { side: c.side, slot: c.slot } : { side: c.side };
}

export function pushHp(b: Battle, c: Combatant, hp: number): void {
  b.ev.push({ t: 'hp', ...pos(c), hp });
}

export function setHp(b: Battle, c: Combatant, hp: number): void {
  c.mon.hp = Math.max(0, Math.min(c.stats.hp, hp));
  pushHp(b, c, c.mon.hp);
}

/** ダメージを与えて、実際に減った量を返す（こらえる・ふんばり・たすき・うつせみを考慮） */
export function damage(b: Battle, c: Combatant, amount: number, mv?: MoveData): number {
  if (amount <= 0 || isFainted(c.mon)) return 0;
  let dmg = Math.min(amount, c.mon.hp);
  if (mv && dmg >= c.mon.hp) {
    const full = c.mon.hp === c.stats.hp;
    const sash = mv.special !== 'ignore_item' && c.mon.item && ITEMS[c.mon.item]?.held === 'focus_sash' && full;
    if (c.v.endure) { dmg = c.mon.hp - 1; pushHp(b, c, c.mon.hp - dmg); b.msg(`${b.nameOf(c)}は こらえた！`); c.mon.hp -= dmg; berryCheck(b, c); postDamageTokoharu(b, c); return dmg; }
    if (full && c.ability === 'sturdy') { b.reveal(c); dmg = c.mon.hp - 1; c.mon.hp -= dmg; pushHp(b, c, c.mon.hp); b.msg(`${b.nameOf(c)}は ふんばって もちこたえた！`); berryCheck(b, c); postDamageTokoharu(b, c); return dmg; }
    if (c.ability === 'molt_escape' && !b.tokoharuUsed.has(`molt:${c.mon.uid}`)) {
      b.tokoharuUsed.add(`molt:${c.mon.uid}`);
      b.reveal(c);
      dmg = c.mon.hp - 1; c.mon.hp -= dmg; pushHp(b, c, c.mon.hp);
      c.v.moltPending = true;
      b.msg(`${b.nameOf(c)}は うつせみで からを ぬぎすてて たえた！`);
      return dmg;
    }
    if (sash) { b.revealItem(c); dmg = c.mon.hp - 1; c.mon.hp -= dmg; pushHp(b, c, c.mon.hp); b.msg(`${b.nameOf(c)}は こらえのたすきで もちこたえた！`); c.mon.item = null; postDamageTokoharu(b, c); return dmg; }
  }
  c.mon.hp -= dmg;
  pushHp(b, c, c.mon.hp);
  berryCheck(b, c);
  postDamageTokoharu(b, c);
  return dmg;
}

export function recoil(b: Battle, c: Combatant, amount: number, force: boolean): void {
  if (isFainted(c.mon)) return;
  if (!force && (c.ability === 'rock_head' || c.ability === 'magic_guard')) return;
  damage(b, c, amount);
  b.msg(`${b.nameOf(c)}は はんどうで ダメージを うけた！`);
}

export function heal(b: Battle, c: Combatant, amount: number): boolean {
  if (isFainted(c.mon) || c.mon.hp >= c.stats.hp) return false;
  c.mon.hp = Math.min(c.stats.hp, c.mon.hp + amount);
  pushHp(b, c, c.mon.hp);
  return true;
}

function berryCheck(b: Battle, c: Combatant): void {
  const it = c.mon.item ? ITEMS[c.mon.item] : undefined;
  if (!it || isFainted(c.mon)) return;
  if ((it.held === 'berry_10' || it.held === 'berry_quarter') && c.mon.hp * 2 <= c.stats.hp) {
    const amt = it.held === 'berry_10' ? 10 : Math.floor(c.stats.hp / 4);
    b.revealItem(c);
    c.mon.item = null;
    heal(b, c, amt);
    b.msg(`${b.nameOf(c)}は ${it.name}を たべて かいふくした！`);
  }
}

export function faintUser(b: Battle, c: Combatant): void {
  if (isFainted(c.mon)) return;
  c.mon.hp = 0;
  pushHp(b, c, 0);
}

/** 状態異常にできるかを調べてかける。成功で true */
export function tryStatus(b: Battle, src: Combatant, t: Combatant, s: MajorStatus, fromAbility: boolean): boolean {
  if (isFainted(t.mon)) return false;
  if (t.mon.status) { if (src.side !== t.side && !fromAbility) b.msg(`${b.nameOf(t)}は すでに じょうたいいじょうだ。`); return false; }
  const ign = ignoresAbility(src, t);
  const ab = ign ? '' : t.ability;
  const immuneType = (s === 'brn' && t.types.includes('fire')) || (s === 'par' && t.types.includes('electric'))
    || ((s === 'psn' || s === 'tox') && (t.types.includes('poison') || t.types.includes('steel')))
    || (s === 'frz' && t.types.includes('ice'));
  const immuneAb = (s === 'slp' && ab === 'insomnia') || ((s === 'psn' || s === 'tox') && ab === 'immunity')
    || (s === 'par' && ab === 'limber') || (s === 'brn' && ab === 'water_veil') || ab === 'rune_ward' || ab === 'purifying_flame' || (s === 'frz' && ab === 'hatsunetsu');
  const immuneSun = s === 'frz' && b.field.weather === 'sun';
  if (immuneType || immuneAb || immuneSun) {
    if (immuneAb && !immuneType) b.reveal(t);
    if (!fromAbility) b.msg(`${b.nameOf(t)}には きかない みたいだ……`);
    return false;
  }
  if (terrainBlocks(b, t, s)) {
    if (!fromAbility) b.msg(`${b.nameOf(t)}は ${TERRAIN_NAMES[b.field.terrain!.id]}に まもられている！`);
    return false;
  }
  setStatus(b, t, s);
  if (s === 'slp') t.mon.sleep = 2 + Math.floor(b.rng() * 3);
  if (s === 'tox') t.v.toxic = 1;
  b.msg(`${b.nameOf(t)}${STATUS_TEXT[s]}`);
  lumCheck(b, t);
  return true;
}

function lumCheck(b: Battle, c: Combatant): void {
  const it = c.mon.item ? ITEMS[c.mon.item] : undefined;
  if (it?.held === 'berry_cure' && c.mon.status) {
    b.revealItem(c);
    c.mon.item = null;
    setStatus(b, c, null);
    b.msg(`${b.nameOf(c)}は ${it.name}で げんきに なった！`);
  }
}

export function setStatus(b: Battle, c: Combatant, s: MajorStatus | null): void {
  c.mon.status = s;
  if (!s) c.mon.sleep = undefined;
  b.ev.push({ t: 'status', ...pos(c), status: s });
}

export function mentalHerbCheck(b: Battle, c: Combatant): boolean {
  const it = c.mon.item ? ITEMS[c.mon.item] : undefined;
  if (it?.held !== 'mental_herb' || isFainted(c.mon)) return false;
  if (c.v.taunt <= 0 && !c.v.encore && c.v.confusion <= 0) return false;
  c.v.taunt = 0;
  c.v.encore = undefined;
  c.v.confusion = 0;
  b.revealItem(c);
  c.mon.item = null;
  b.msg(`${b.nameOf(c)}は ${it.name}で しょうきに もどった！`);
  return true;
}

export function confuse(b: Battle, t: Combatant): boolean {
  if (t.v.confusion > 0 || isFainted(t.mon)) return false;
  if (t.ability === 'own_tempo') { b.reveal(t); return false; }
  if (b.field.terrain?.id === 'misty' && grounded(t, b)) return false;
  if (noConfusion(b, t)) return false; // 本編: ぎょうじゃ・まもりのしめなわ
  t.v.confusion = 2 + Math.floor(b.rng() * 4);
  b.msg(`${b.nameOf(t)}は こんらんした！`);
  mentalHerbCheck(b, t);
  return true;
}

/** 能力ランクを変える。変化があれば true */
export function boost(b: Battle, c: Combatant, bs: Partial<Record<BoostKey, number>>, self: boolean, src?: Combatant): boolean {
  let any = false;
  let dropped = false;
  const ignAll = !self && !!src && src.side !== c.side && ignoresAbility(src, c);
  const flipContrary = !ignAll && c.ability === 'contrary';
  for (const [k, d0] of Object.entries(bs) as [BoostKey, number][]) {
    let d = flipContrary ? -d0 : d0;
    if (!d) continue;
    if (flipContrary) b.reveal(c);
    if (d < 0 && !self && src && src.side !== c.side) {
      if (c.mon.item && ITEMS[c.mon.item]?.held === 'clear_amulet') { b.revealItem(c); b.msg(`${b.nameOf(c)}の クリアチャームが のうりょくを まもった！`); continue; }
      const ign = ignoresAbility(src, c);
      if (!ign && (c.ability === 'clear_body' || c.ability === 'rune_ward' || c.ability === 'ishizue')) { b.reveal(c); b.msg(`${b.nameOf(c)}の のうりょくは さがらなかった！`); continue; }
      if (!ign && c.ability === 'hyper_cutter' && k === 'atk') { b.reveal(c); b.msg(`${b.nameOf(c)}の こうげきは さがらなかった！`); continue; }
      if (!ign && (c.ability === 'keen_eye' || c.ability === 'tensoku') && k === 'acc') { b.reveal(c); b.msg(`${b.nameOf(c)}の めいちゅうは さがらなかった！`); continue; }
    }
    const want = d;
    const cur = c.boosts[k];
    const next = Math.max(-6, Math.min(6, cur + d));
    d = next - cur;
    if (d === 0) { b.msg(`${b.nameOf(c)}の ${STAT_NAMES[k]}は もう ${want > 0 ? 'あがらない' : 'さがらない'}！`); continue; }
    c.boosts[k] = next;
    any = true;
    if (d < 0) dropped = true;
    b.ev.push({ t: 'boost', ...pos(c), stat: k, delta: d });
    const deg = Math.abs(d) >= 3 ? 'ものすごく ' : Math.abs(d) === 2 ? 'ぐんと ' : '';
    b.msg(`${b.nameOf(c)}の ${STAT_NAMES[k]}が ${deg}${d > 0 ? 'あがった！' : 'さがった！'}`);
    if (d < 0 && src && src.side !== c.side) {
      if (c.ability === 'defiant') { b.reveal(c); boost(b, c, { atk: 2 }, true); }
      if (c.ability === 'competitive') { b.reveal(c); boost(b, c, { spa: 2 }, true); }
    }
  }
  if (dropped && !isFainted(c.mon) && c.mon.item) {
    const held = ITEMS[c.mon.item]?.held;
    if (held === 'white_herb') {
      let restored = false;
      for (const k of Object.keys(c.boosts) as BoostKey[]) {
        if (c.boosts[k] < 0) { c.boosts[k] = 0; restored = true; }
      }
      if (restored) {
        b.revealItem(c);
        c.mon.item = null;
        heal(b, c, Math.max(1, Math.floor(c.stats.hp / 8)));
        b.msg(`${b.nameOf(c)}は しろいハーブで さがった のうりょくを もどした！`);
      }
    } else if (held === 'eject_pack') {
      c.v.ejectPackPending = true;
    }
  }
  return any;
}

/** さかさまベル: さかさまのへやが 有効なら 消費して すばやさ -1 */
export function checkRoomService(b: Battle, c: Combatant | null): void {
  if (!c || isFainted(c.mon) || b.field.trickRoom <= 0) return;
  if (c.mon.item && ITEMS[c.mon.item]?.held === 'room_service') {
    b.revealItem(c);
    c.mon.item = null;
    b.msg(`${b.nameOf(c)}の さかさまベルが なった！`);
    boost(b, c, { spe: -1 }, true);
  }
}

/** 天気を変える（5 ターン。天気を のばす 持ち物なら 6 ターン）。fromMove は 技（失敗の言葉を出す） */
export function setWeather(b: Battle, w: Weather, by: Combatant | null, fromMove: boolean): void {
  if (b.field.weather === w) { if (fromMove) b.msg('しかし うまく きまらなかった！'); return; }
  const rock = !!by?.mon.item && !!WEATHER_ROCK[w] && ITEMS[by.mon.item]?.held === WEATHER_ROCK[w];
  b.field.weather = w;
  b.field.weatherTurns = rock ? 6 : 5;
  b.ev.push({ t: 'weather', weather: w });
  b.msg(WEATHER_START[w]);
}

/** フィールドを変える（5 ターン。のばす 持ち物なら 8 ターン） */
export function setTerrain(b: Battle, id: Terrain, by: Combatant | null, fromMove: boolean): void {
  if (b.field.terrain?.id === id) { if (fromMove) b.msg('しかし うまく きまらなかった！'); return; }
  const ext = !!by?.mon.item && ITEMS[by.mon.item]?.held === 'terrain_extender';
  b.field.terrain = { id, turns: ext ? 8 : 5 };
  b.ev.push({ t: 'terrain', terrain: id });
  b.msg(TERRAIN_START[id]);
}

export function rememberItem(b: Battle, m: Monster): void {
  if (!b.restoreItems.has(m.uid)) b.restoreItems.set(m.uid, m.item);
}
