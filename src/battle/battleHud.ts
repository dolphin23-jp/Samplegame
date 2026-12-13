/**
 * バトル画面の タッチ向けの部品（コマンドのボタン・2×2 の わざの パネル・わざの くわしい窓・
 * あいての ようすの窓・能力ランクの札・場の ようす（てんき・かべ・しかけ・フィールド））。
 * 画面の配置（ENEMY_BOX など）は battleScene.ts のものを うけとって使い、ここでは決めない。
 * 表示する中身は BattleHud が持つ（エンジンの状態は 演出より先に進むので、入力を待っているときに写し、
 * 演出の あいだは 能力ランクの変化だけ イベントに合わせて動かす）。
 * モンスターごとの 中身（能力ランク・ようすの窓）は 表示の 番号（slot * 2 + side。シングルは 0 = みかた・1 = あいて）で もつ。
 */
import { ABILITIES } from '../data/abilities';
import type { BoostKey, MajorStatus, MoveData } from '../data/schema';
import { TYPE_COLORS, TYPE_NAMES, type TypeId } from '../data/types';
import type { BitmapFont } from '../engine/font';
import type { Rect } from '../engine/hits';
import { H, W } from '../engine/screen';
import { displayName, maxPp, type Monster, type MoveSlot } from '../game/monster';
import { CAT_COLORS, CAT_NAMES, drawBadge, fillRound, TYPE_BADGE_W } from '../ui/summary';
import { drawCursor, drawWindow, UI } from '../ui/window';
import type { Battle } from './engine/battle';
import type { BattleEvent, Combatant, Side } from './engine/state';

export const BOOST_KEYS: BoostKey[] = ['atk', 'def', 'spa', 'spd', 'spe', 'acc', 'eva'];
/** 能力ランクの札の名前（せまい所に出すので 漢字 1〜2 文字） */
export const BOOST_SHORT: Record<BoostKey, string> = { atk: '攻', def: '防', spa: '特攻', spd: '特防', spe: '速', acc: '命中', eva: '回避' };
export const BOOST_LONG: Record<BoostKey, string> = {
  atk: 'こうげき', def: 'ぼうぎょ', spa: 'とくこう', spd: 'とくぼう', spe: 'すばやさ', acc: 'めいちゅう', eva: 'かいひ',
};
const WEATHER_NAMES: Record<string, [string, string]> = {
  sun: ['はれ', '#e88838'], rain: ['あめ', '#4878d8'], sand: ['すなあらし', '#b89858'], snow: ['ゆき', '#78b8d8'],
  fog: ['きり', '#98a8b8'],
};
/** フィールド（場の地面の ちから）。エンジンに無ければ出さない */
const TERRAIN_NAMES: Record<string, [string, string]> = {
  electric: ['でんきの ば', '#d8b020'], grassy: ['くさの ば', '#48a050'], psychic: ['ふしぎの ば', '#d05890'], misty: ['きりの ば', '#c888d8'],
};
const STATUS_TEXT: Record<MajorStatus, string> = { psn: 'どく', tox: 'もうどく', brn: 'やけど', par: 'まひ', slp: 'ねむり', frz: 'こおり' };

type Stages = Record<BoostKey, number>;
const zero = (): Stages => ({ atk: 0, def: 0, spa: 0, spd: 0, spe: 0, acc: 0, eva: 0 });

export interface Chip { text: string; color: string }

/** 片側の 場の ようす */
interface SideSnap {
  reflect: number; lightScreen: number; tailwind: number; rocks: boolean; spikes: number; tspikes: number;
  /** 本編（ひびわれのち・ちずをひろげる・しるべいし・しおだまり） */
  crack?: boolean; survey?: number; guidepost?: number; tidepool?: number;
}
interface FieldSnap {
  weather: string | null;
  weatherTurns: number;
  trickRoom: number;
  terrain: { id: string; turns: number } | null;
  sides: [SideSnap, SideSnap];
}

function sideSnap(b: Battle, s: Side): SideSnap {
  const st = b.sides[s];
  return {
    reflect: st.reflect, lightScreen: st.lightScreen, tailwind: st.tailwind,
    rocks: st.hazards.rocks, spikes: st.hazards.spikes, tspikes: st.hazards.tspikes,
    crack: st.hazards.crack, survey: st.survey, guidepost: st.guidepost, tidepool: st.tidepool,
  };
}

/** エンジンの フィールド（別の作業で足される予定。無いときは null） */
function terrainOf(b: Battle): { id: string; turns: number } | null {
  const t = (b as unknown as { terrain?: { id?: unknown; turns?: unknown } | null }).terrain;
  if (!t || typeof t.id !== 'string') return null;
  return { id: t.id, turns: typeof t.turns === 'number' ? t.turns : 0 };
}

/** 文が その特性の はたらきを 見せているか（名前の入った文・てんきを かえる特性・おもくるしい ふんいき） */
export function revealsAbility(text: string, foeName: string, abilityId: string): boolean {
  if (!text.includes(foeName)) return false;
  const name = ABILITIES[abilityId]?.name;
  if (name && text.includes(name)) return true;
  return abilityId === 'pressure' && text.includes('おもくるしい');
}

const WEATHER_ABILITIES = new Set(['drought', 'drizzle', 'sand_stream', 'snow_warning', 'atokata_nashi']);

export class BattleHud {
  /** 表示している 能力ランク（表示の 番号ごと。シングルは [みかた, あいて]） */
  stages: Stages[] = [zero(), zero(), zero(), zero()];
  field: FieldSnap = {
    weather: null, weatherTurns: 0, trickRoom: 0, terrain: null,
    sides: [
      { reflect: 0, lightScreen: 0, tailwind: 0, rocks: false, spikes: 0, tspikes: 0 },
      { reflect: 0, lightScreen: 0, tailwind: 0, rocks: false, spikes: 0, tspikes: 0 },
    ],
  };
  /** この たたかいで 特性が わかった あいて（手持ちの番号） */
  readonly revealed = new Set<number>();
  /** ようすの窓（表示の 番号）・わざの くわしい窓（わざの番号） */
  info: number | null = null;
  detail: number | null = null;

  /** エンジンの状態を写す（入力を待っているとき＝演出が追いついたとき） */
  sync(b: Battle): void {
    for (const s of [0, 1] as Side[]) {
      const sd = b.sides[s];
      sd.slots.forEach((x, slot) => {
        const c = slot === 0 ? sd.active : x;
        this.stages[slot * 2 + s] = c ? { ...c.boosts } : zero();
      });
    }
    this.field = {
      weather: b.field.weather, weatherTurns: b.field.weatherTurns, trickRoom: b.field.trickRoom, terrain: terrainOf(b),
      sides: [sideSnap(b, 0), sideSnap(b, 1)],
    };
  }

  /** 演出の とちゅうの 能力ランクの変化（p は 表示の 番号） */
  boost(p: number, stat: BoostKey, delta: number): void {
    const st = this.stages[p];
    st[stat] = Math.max(-6, Math.min(6, st[stat] + delta));
  }

  /** 入れかわった（ランクは もとに もどる） */
  reset(p: number): void {
    this.stages[p] = zero();
  }

  /** ターンの イベントから、あいての特性が 見えたかを しらべる */
  scan(evs: readonly BattleEvent[], b: Battle, enemy: readonly Monster[]): void {
    const prefix = b.isWild ? 'やせいの ' : 'あいての ';
    evs.forEach((e, i) => {
      if (e.t === 'msg') {
        enemy.forEach((m, k) => { if (revealsAbility(e.text, `${prefix}${displayName(m)}`, m.ability)) this.revealed.add(k); });
      } else if (e.t === 'send' && e.side === 1) {
        const m = enemy[e.index];
        const nx = evs[i + 1];
        if (m && WEATHER_ABILITIES.has(m.ability) && nx && nx.t === 'weather') this.revealed.add(e.index);
      }
    });
  }

  /** 能力ランクの札（0 のものは出さない。p は 表示の 番号） */
  stageChips(p: number): Chip[] {
    const st = this.stages[p];
    return BOOST_KEYS.filter((k) => st[k]).map((k) => ({
      text: `${BOOST_SHORT[k]}${st[k] > 0 ? '+' : ''}${st[k]}`, color: st[k] > 0 ? '#d85838' : '#4868c8',
    }));
  }

  /** 片側の かべ・おいかぜ・しかけの札 */
  sideChips(side: Side): Chip[] {
    const s = this.field.sides[side];
    const out: Chip[] = [];
    if (s.reflect > 0) out.push({ text: `かがみ${s.reflect}`, color: '#b060c8' });
    if (s.lightScreen > 0) out.push({ text: `にじ${s.lightScreen}`, color: '#d0a030' });
    if (s.tailwind > 0) out.push({ text: `おいかぜ${s.tailwind}`, color: '#58a0c8' });
    if (s.rocks) out.push({ text: 'いし', color: '#a08858' });
    if (s.spikes > 0) out.push({ text: `いが×${s.spikes}`, color: '#987048' });
    if (s.tspikes > 0) out.push({ text: `どく×${s.tspikes}`, color: '#9050a8' });
    if (s.crack) out.push({ text: 'ひびわれ', color: '#b07840' });
    if (s.survey) out.push({ text: `ちず${s.survey}`, color: '#6a9a58' });
    if (s.guidepost) out.push({ text: `しるべ${s.guidepost}`, color: '#8a8a70' });
    if (s.tidepool) out.push({ text: `しおだまり${s.tidepool}`, color: '#4890c0' });
    return out;
  }

  /** 場 ぜんたいの札（てんき・フィールド・さかさまのへや） */
  fieldChips(weather: string | null): Chip[] {
    const f = this.field;
    const out: Chip[] = [];
    const w = weather ?? f.weather;
    if (w && WEATHER_NAMES[w]) {
      const [name, color] = WEATHER_NAMES[w];
      const turns = w === f.weather && f.weatherTurns > 0 && f.weatherTurns < 9999 ? ` ${f.weatherTurns}` : '';
      out.push({ text: `${name}${turns}`, color });
    }
    if (f.terrain && TERRAIN_NAMES[f.terrain.id]) {
      const [name, color] = TERRAIN_NAMES[f.terrain.id];
      out.push({ text: f.terrain.turns > 0 ? `${name} ${f.terrain.turns}` : name, color });
    }
    if (f.trickRoom > 0) out.push({ text: `さかさま ${f.trickRoom}`, color: '#8060b0' });
    return out;
  }
}

// ============================================================ 描画の部品

export const CHIP_H = 18;

export function chipWidth(font: BitmapFont, c: Chip): number {
  return font.measure(c.text) + 10;
}

export function drawChip(ctx: CanvasRenderingContext2D, font: BitmapFont, c: Chip, x: number, y: number): number {
  const w = chipWidth(font, c);
  fillRound(ctx, x, y, w, CHIP_H, 'rgba(24,24,40,0.85)', 2);
  fillRound(ctx, x + 1, y + 1, w - 2, CHIP_H - 2, c.color, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(x + 3, y + 2, w - 6, 2);
  font.draw(ctx, c.text, x + 5, y, '#ffffff', 'rgba(16,16,32,0.7)');
  return w;
}

/** 札を 左から ならべる（maxX を こえたら 次の段へ）。dir = -1 なら 次の段は 上 */
export function drawChipRow(ctx: CanvasRenderingContext2D, font: BitmapFont, chips: Chip[], x: number, y: number, maxX: number,
  wrapX = x, rowDir: 1 | -1 = 1): void {
  let cx = x;
  let cy = y;
  for (const c of chips) {
    const w = chipWidth(font, c);
    if (cx + w > maxX && cx > wrapX) { cx = wrapX; cy += rowDir * (CHIP_H + 2); }
    drawChip(ctx, font, c, cx, cy);
    cx += w + 3;
  }
}

/** 札を 右から ならべる（右ぞろえ） */
export function drawChipsRight(ctx: CanvasRenderingContext2D, font: BitmapFont, chips: Chip[], right: number, y: number): void {
  let cx = right;
  for (const c of chips) {
    const w = chipWidth(font, c);
    cx -= w;
    drawChip(ctx, font, c, cx, y);
    cx -= 3;
  }
}

/** 札を 右はしを そろえて 上から下へ ならべる（bottom を こえたら 左の列へ） */
export function drawChipColumn(ctx: CanvasRenderingContext2D, font: BitmapFont, chips: Chip[], right: number, top: number, bottom: number): void {
  let x = right;
  let y = top;
  let colW = 0;
  for (const c of chips) {
    const w = chipWidth(font, c);
    if (y + CHIP_H > bottom && y > top) { x -= colW + 3; y = top; colW = 0; }
    drawChip(ctx, font, c, x - w, y);
    colW = Math.max(colW, w);
    y += CHIP_H + 2;
  }
}

/** タップできる ボタン（色つき）。on = カーソルが ある */
export function drawColorButton(ctx: CanvasRenderingContext2D, font: BitmapFont, label: string, r: Rect, color: string, on: boolean, dim = false): void {
  fillRound(ctx, r.x, r.y, r.w, r.h, on ? '#f8e070' : '#283048', 2);
  fillRound(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, dim ? '#8890a0' : color, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.fillRect(r.x + 4, r.y + 3, r.w - 8, 3);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(r.x + 4, r.y + r.h - 6, r.w - 8, 3);
  font.drawCenter(ctx, label, r.x + r.w / 2, r.y + Math.round((r.h - 18) / 2), '#ffffff', 'rgba(16,16,32,0.75)');
  if (on) drawCursor(ctx, r.x + 6, r.y + Math.round((r.h - 18) / 2), '#fff8d0');
}

/** タイプの色を すこし暗くする（白い文字が読めるように） */
function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/** 効き目の札（こうか なし・いまひとつ・ばつぐん）。ふつうなら null */
export function effectChip(eff: number): Chip | null {
  if (eff === 0) return { text: 'こうかなし', color: '#505060' };
  if (eff > 1) return { text: eff >= 4 ? 'ばつぐん!!' : 'ばつぐん', color: '#e04830' };
  if (eff < 1) return { text: 'いまひとつ', color: '#6878a0' };
  return null;
}

/** 2×2 の わざの ボタン 1 つ */
export function drawMoveButton(ctx: CanvasRenderingContext2D, font: BitmapFont, r: Rect, mv: MoveData | undefined, slot: MoveSlot | undefined,
  type: TypeId | null, on: boolean, usable: boolean, eff: Chip | null): void {
  if (!mv || !slot) {
    fillRound(ctx, r.x, r.y, r.w, r.h, 'rgba(40,48,72,0.55)', 2);
    font.drawCenter(ctx, '－', r.x + r.w / 2, r.y + 8, '#9098b0');
    return;
  }
  const base = TYPE_COLORS[type ?? mv.type] ?? '#888888';
  fillRound(ctx, r.x, r.y, r.w, r.h, on ? '#f8e070' : '#283048', 2);
  fillRound(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, usable ? shade(base, 0.78) : '#707888', 1);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(r.x + 4, r.y + 3, r.w - 8, 3);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.fillRect(r.x + 4, r.y + r.h - 6, r.w - 8, 3);
  // 左はしの タイプの色の帯
  ctx.fillStyle = usable ? base : '#9098a8';
  ctx.fillRect(r.x + 4, r.y + 5, 5, r.h - 10);
  const ty = r.y + Math.round((r.h - 18) / 2);
  const text = usable ? '#ffffff' : '#d8d8e0';
  font.draw(ctx, mv.name, r.x + 22, ty, text, 'rgba(16,16,32,0.75)');
  const max = maxPp(slot);
  const ppText = `${slot.pp}/${max}`;
  const ppColor = slot.pp === 0 ? '#ffb0a0' : slot.pp <= max / 4 ? '#ffe080' : text;
  font.drawRight(ctx, ppText, r.x + r.w - 8, ty, ppColor, 'rgba(16,16,32,0.75)');
  if (eff) {
    const w = chipWidth(font, eff);
    drawChip(ctx, font, eff, r.x + r.w - 14 - font.measure(ppText) - w, r.y + Math.round((r.h - CHIP_H) / 2));
  }
  if (on) drawCursor(ctx, r.x + 11, ty, '#fff8d0');
}

/** わざの くわしい窓（長押しの あいだ） */
export function drawMoveDetail(ctx: CanvasRenderingContext2D, font: BitmapFont, mv: MoveData, type: TypeId, slot: MoveSlot, bottom: number): void {
  const w = 420;
  const lines = font.wrap(mv.desc, w - 36).slice(0, 2);
  const h = 118 + lines.length * 22;
  const x = Math.round((W - w) / 2);
  const y = Math.max(4, bottom - h - 4);
  drawWindow(ctx, x, y, w, h);
  font.draw(ctx, mv.name, x + 18, y + 12, UI.text, UI.shadow);
  drawBadge(ctx, font, TYPE_NAMES[type] ?? '？', x + w - 18 - TYPE_BADGE_W * 2 - 4, y + 12, TYPE_BADGE_W, TYPE_COLORS[type] ?? '#888');
  drawBadge(ctx, font, CAT_NAMES[mv.cat], x + w - 18 - TYPE_BADGE_W, y + 12, TYPE_BADGE_W, CAT_COLORS[mv.cat]);
  const contact = mv.flags?.includes('contact');
  const rows: [string, string][] = [
    ['いりょく', mv.power > 0 ? String(mv.power) : '－'],
    ['めいちゅう', mv.acc > 0 ? String(mv.acc) : '－'],
    ['PP', `${slot.pp}/${maxPp(slot)}`],
    ['せっしょく', mv.cat === 'status' ? '－' : contact ? 'する' : 'しない'],
  ];
  rows.forEach(([k, v], i) => {
    const cx = x + 18 + (i % 2) * 200;
    const cy = y + 42 + Math.floor(i / 2) * 24;
    font.draw(ctx, k, cx, cy, '#5868a8', UI.shadow);
    font.drawRight(ctx, v, cx + 180, cy, UI.text, UI.shadow);
  });
  if (mv.prio) font.draw(ctx, `ゆうせんど ${mv.prio > 0 ? '+' : ''}${mv.prio}`, x + 18, y + 90, UI.accent, UI.shadow);
  lines.forEach((l, i) => font.draw(ctx, l, x + 18, y + 90 + (mv.prio ? 22 : 0) + i * 22, UI.text, UI.shadow));
}

/** モンスターの ようすの窓（タイプ・特性（わかっていれば）・状態・能力ランク） */
export function drawMonInfo(ctx: CanvasRenderingContext2D, font: BitmapFont, title: string, c: Combatant, abilityKnown: boolean,
  stages: Stages, status: MajorStatus | null, x: number, y: number): void {
  const w = 336;
  const changed = BOOST_KEYS.filter((k) => stages[k]);
  const h = 124 + Math.max(1, Math.ceil(changed.length / 2)) * 22;
  const bx = Math.max(4, Math.min(W - w - 4, x));
  const by = Math.max(4, Math.min(H - 80 - h, y));
  drawWindow(ctx, bx, by, w, h);
  font.draw(ctx, title, bx + 18, by + 12, UI.text, UI.shadow);
  font.drawRight(ctx, `Lv${c.mon.level}`, bx + w - 18, by + 12, UI.text, UI.shadow);
  let tx = bx + 18;
  for (const t of c.types) {
    drawBadge(ctx, font, TYPE_NAMES[t] ?? '？', tx, by + 36, TYPE_BADGE_W, TYPE_COLORS[t] ?? '#888');
    tx += TYPE_BADGE_W + 4;
  }
  if (status) font.drawRight(ctx, STATUS_TEXT[status], bx + w - 18, by + 37, UI.accent, UI.shadow);
  else if (c.v.confusion > 0) font.drawRight(ctx, 'こんらん', bx + w - 18, by + 37, UI.accent, UI.shadow);
  font.draw(ctx, 'とくせい', bx + 18, by + 62, '#5868a8', UI.shadow);
  font.draw(ctx, abilityKnown ? ABILITIES[c.ability]?.name ?? '？？？' : '？？？', bx + 108, by + 62, abilityKnown ? UI.text : UI.dim, UI.shadow);
  font.draw(ctx, 'のうりょくの へんか', bx + 18, by + 88, '#5868a8', UI.shadow);
  if (!changed.length) font.draw(ctx, 'なし', bx + 18, by + 110, UI.dim, UI.shadow);
  changed.forEach((k, i) => {
    const cx = bx + 18 + (i % 2) * 156;
    const cy = by + 110 + Math.floor(i / 2) * 22;
    font.draw(ctx, BOOST_LONG[k], cx, cy, UI.text, UI.shadow);
    const v = stages[k];
    font.drawRight(ctx, `${v > 0 ? '+' : ''}${v}`, cx + 136, cy, v > 0 ? '#d04828' : '#3858b8', UI.shadow);
  });
}
