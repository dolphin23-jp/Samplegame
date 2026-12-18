/**
 * バトル施設の ゼロ苦行 育成デスク「きたえや」（ロビー常設・おだいは 無料）。
 * - どりょくち: 1 タップの ふりかた（AS/CS/HA/HC/HB/HD/0）＋ 能力ごとの ±4 / ±28 調整（Lv50 実数値プレビューつき）
 * - せいかく: 25 種類の せいかくを その場で 切りかえ
 * - とくせい: ふつうの特性・かくれた特性を ふくめ 自由に 切りかえ（双方向）
 * - わざ: レベル技・タマゴ技・覚えられる すべての わざのまきもの を 一覧から すぐ習得（タマゴ厳選なし）
 * - そのほか: こうげき0 / すばやさ0 切替、レベル 50 / 100 への 即時レベルアップ
 */
import { ABILITIES } from '../data/abilities';
import { MAX_LEVEL } from '../data/growth';
import { ITEM_LIST, ITEMS } from '../data/items';
import { canLearnTm, eggMovesOf, learnsetOf } from '../data/learnsets';
import { MOVES } from '../data/moves';
import { NATURES, NATURE_BY_ID } from '../data/natures';
import type { StatKeyHp, Stats } from '../data/schema';
import { SPECIES } from '../data/species';
import { Scroller } from '../engine/hits';
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import {
  allLegalHeldItems, allOwnedMonsters, allRankedLegalSpecies, buildLegalCustomMember,
  duplicateItemOwners, duplicateSpeciesSet, replaceCustomTeamMember, setCustomTeamMemberItem, swapCustomTeamOrder,
} from '../game/battleTeams';
import {
  calcStat, displayName, EV_MAX, EV_TOTAL, ivOf, jumpLevel, setEvs, speciesOf, STAT_KEYS, toggleIvZero,
  type Monster,
} from '../game/monster';
import { preparePlayerRoster } from '../game/ranked';
import { addItem, itemCount, removeItem } from '../game/state';
import { STAT_NAMES } from '../game/useItem';
import type { SaveData } from '../save/save';
import { drawMonIcon } from './box';
import { LearnMoveScene } from './learnMove';
import { drawBar, drawButton, drawMenuBg, drawTypeBadge, fillRound, natureEffect, wrapText, DOWN_COLOR, UP_COLOR, type Rect } from './summary';
import { drawCursor, drawWindow, UI } from './window';

export type EvPresetKey = 'AS' | 'CS' | 'HA' | 'HC' | 'HB' | 'HD' | 'ZERO';

export interface EvPreset {
  key: EvPresetKey;
  label: string;
  evs: Partial<Stats>;
}

export const EV_PRESETS: readonly EvPreset[] = [
  { key: 'AS', label: 'ASぶっぱ', evs: { hp: 4, atk: 252, spe: 252 } },
  { key: 'CS', label: 'CSぶっぱ', evs: { hp: 4, spa: 252, spe: 252 } },
  { key: 'HA', label: 'HAぶっぱ', evs: { hp: 252, atk: 252, spd: 4 } },
  { key: 'HC', label: 'HCぶっぱ', evs: { hp: 252, spa: 252, def: 4 } },
  { key: 'HB', label: 'HBぶっぱ', evs: { hp: 252, def: 252, spd: 4 } },
  { key: 'HD', label: 'HDぶっぱ', evs: { hp: 252, spd: 252, def: 4 } },
  { key: 'ZERO', label: 'すべて 0', evs: {} },
];

/** 努力値プリセットを適用する */
export function applyEvPreset(m: Monster, key: EvPresetKey): void {
  const preset = EV_PRESETS.find((p) => p.key === key);
  if (!preset) return;
  setEvs(m, preset.evs);
}

/** 1 能力の努力値を delta だけ増減する（0..252・合計 510 以内）。変化量を返す */
export function adjustEv(m: Monster, stat: StatKeyHp, delta: number): number {
  const cur = m.evs[stat] ?? 0;
  const total = STAT_KEYS.reduce((a, k) => a + (m.evs[k] ?? 0), 0);
  let target = cur + delta;
  if (delta > 0) target = Math.min(EV_MAX, cur + Math.min(delta, EV_TOTAL - total));
  else target = Math.max(0, target);
  if (target === cur) return 0;
  setEvs(m, { ...m.evs, [stat]: target });
  return target - cur;
}

/** その種族が持ちうるすべての特性（通常・かくれた特性を重複なしで返す） */
export function allAbilitiesOf(m: Monster): { id: string; hidden: boolean }[] {
  const sp = speciesOf(m);
  const out: { id: string; hidden: boolean }[] = [];
  for (const id of sp.abilities) {
    if (ABILITIES[id] && !out.some((x) => x.id === id)) out.push({ id, hidden: false });
  }
  if (sp.hidden && ABILITIES[sp.hidden] && !out.some((x) => x.id === sp.hidden)) {
    out.push({ id: sp.hidden, hidden: true });
  }
  return out;
}

/** 特性を自由に切りかえる（通常 ↔ かくれた特性の双方向に対応） */
export function setMonsterAbility(m: Monster, abilityId: string): boolean {
  const list = allAbilitiesOf(m);
  const hit = list.find((a) => a.id === abilityId);
  if (!hit) return false;
  m.ability = hit.id;
  m.hiddenAbility = hit.hidden;
  return true;
}

let cachedTmMoves: string[] | null = null;
function tmMoveIds(): string[] {
  if (!cachedTmMoves) {
    const set = new Set<string>();
    for (const it of ITEM_LIST) if (it.tmMove && MOVES[it.tmMove]) set.add(it.tmMove);
    cachedTmMoves = [...set];
  }
  return cachedTmMoves;
}

/** きたえやで すぐ覚えさせられる全技（全レベル技＋タマゴ技＋全対応TM。覚えている技は除く） */
export function allTutorMoves(m: Monster): string[] {
  if (m.egg) return [];
  const sp = speciesOf(m);
  const known = new Set(m.moves.map((x) => x.id));
  const out: string[] = [];
  const push = (id: string) => {
    if (!known.has(id) && !out.includes(id) && MOVES[id]) out.push(id);
  };
  for (const [, id] of learnsetOf(sp)) push(id);
  for (const id of eggMovesOf(sp)) push(id);
  for (const id of tmMoveIds()) if (canLearnTm(sp, id)) push(id);
  return out;
}

/** 指定レベル（50 / 100 など）まで即座にレベルアップする（下がりはしない） */
export function levelUpTo(m: Monster, targetLevel: number): number {
  const want = Math.min(MAX_LEVEL, Math.max(m.level, Math.floor(targetLevel)));
  if (want > m.level) jumpLevel(m, want - m.level);
  return m.level;
}

/** バトル施設基準（Lv50）での実数値プレビュー */
export function statsAt50(m: Monster): Stats {
  const sp = speciesOf(m);
  const out = {} as Stats;
  for (const k of STAT_KEYS) out[k] = calcStat(sp, k, 50, m.evs[k] ?? 0, m.nature, ivOf(m, k));
  return out;
}

/** バッグに持っている対戦用もちもの（held 付きアイテム・きのみ）の ID 一覧 */
export function ownedHeldItems(save: SaveData): string[] {
  return ITEM_LIST
    .filter((it) => !!it.held && itemCount(save, it.id) > 0)
    .map((it) => it.id);
}

/** きたえやから もちものを 即装備・付け替え・取り外し（旧もちものはバッグへ戻す） */
export function equipHeldItem(save: SaveData, m: Monster, itemId: string | null): boolean {
  if (itemId === m.item) return false;
  if (itemId !== null && itemCount(save, itemId) <= 0) return false;
  const prev = m.item;
  if (itemId !== null && !removeItem(save, itemId, 1)) return false;
  if (prev) addItem(save, prev, 1);
  m.item = itemId;
  return true;
}

// ============================================================ UI

type TabId = 'ev' | 'nature' | 'ability' | 'moves' | 'item' | 'extra';
const TABS: readonly { id: TabId; label: string }[] = [
  { id: 'ev', label: 'どりょくち' },
  { id: 'nature', label: 'せいかく' },
  { id: 'ability', label: 'とくせい' },
  { id: 'moves', label: 'わざ' },
  { id: 'item', label: 'もちもの' },
  { id: 'extra', label: 'その他' },
];

const LEFT: Rect = { x: 6, y: 6, w: 196, h: H - 12 };
const PAGE: Rect = { x: 208, y: 40, w: W - 214, h: H - 46 };
const BTN_BACK: Rect = { x: 14, y: H - 46, w: 180, h: 34 };
const ROW_H = 28;
const LABEL = '#5868a8';

function tabRect(i: number): Rect {
  const w = Math.floor((PAGE.w - (TABS.length - 1) * 4) / TABS.length);
  return { x: PAGE.x + i * (w + 4), y: 6, w, h: 30 };
}

export interface CustomTeamEditOpts {
  teamName: string;
  monsters: Monster[];
  onSave: (monsters: Monster[]) => void;
}

type CustomSubPicker = 'none' | 'species' | 'owned';

export class TrainingDeskScene extends Scene {
  private partyIdx = 0;
  private tabIdx = 0;
  private evCursor = 0;
  private natCursor = 0;
  private abCursor = 0;
  private mvCursor = 0;
  private itCursor = 0;
  private exCursor = 0;
  private subPicker: CustomSubPicker = 'none';
  private spCursor = 0;
  private ownCursor = 0;
  private natScroll = new Scroller(ROW_H);
  private mvScroll = new Scroller(ROW_H);
  private itScroll = new Scroller(ROW_H);
  private spScroll = new Scroller(ROW_H);
  private ownScroll = new Scroller(ROW_H);
  private moves: string[] = [];
  private heldIds: string[] = [];
  private legalSpecies: string[] = [];
  private ownedList: Monster[] = [];
  private note = '';
  private noteTimer = 0;
  private frame = 0;

  constructor(
    game: Game,
    private onClose?: () => void,
    private customTeam?: CustomTeamEditOpts,
  ) {
    super(game);
    const first = this.roster.findIndex((m) => !m.egg);
    this.partyIdx = first >= 0 ? first : 0;
    if (this.customTeam) {
      this.legalSpecies = allRankedLegalSpecies();
      this.ownedList = allOwnedMonsters(game.save);
    }
    this.syncMonster();
  }

  private get roster(): Monster[] {
    return this.customTeam ? this.customTeam.monsters : this.game.save.party;
  }

  private get mon(): Monster | undefined {
    return this.roster[this.partyIdx];
  }

  private get tab(): TabId {
    return TABS[this.tabIdx].id;
  }

  private flash(text: string): void {
    this.note = text;
    this.noteTimer = 110;
  }

  private syncMonster(): void {
    const m = this.mon;
    if (!m || m.egg) { this.moves = []; this.heldIds = []; return; }
    this.moves = allTutorMoves(m);
    this.heldIds = this.customTeam ? allLegalHeldItems() : ownedHeldItems(this.game.save);
    const ni = NATURES.findIndex((n) => n.id === m.nature);
    this.natCursor = ni >= 0 ? ni : 0;
    const abs = allAbilitiesOf(m);
    const ai = abs.findIndex((a) => a.id === m.ability);
    this.abCursor = ai >= 0 ? ai : 0;
    this.mvCursor = Math.min(this.mvCursor, Math.max(0, this.moves.length - 1));
    this.mvScroll.index = Math.min(this.mvScroll.index, Math.max(0, this.moves.length - 1));
    const itRows = this.itemRowCount(m);
    this.itCursor = Math.min(this.itCursor, Math.max(0, itRows - 1));
    this.itScroll.index = Math.min(this.itScroll.index, Math.max(0, itRows - 1));
  }

  private itemRowCount(m: Monster): number {
    return (m.item ? 1 : 0) + this.heldIds.length;
  }

  private close(): void {
    if (this.customTeam) {
      this.customTeam.onSave(this.customTeam.monsters);
    }
    this.game.audio.sfx('cancel');
    this.game.scenes.pop();
    this.onClose?.();
  }

  private selectParty(i: number): void {
    const m = this.roster[i];
    if (!m || m.egg) { this.game.audio.sfx('cancel'); return; }
    this.partyIdx = i;
    this.subPicker = 'none';
    this.game.audio.sfx('cursor');
    this.syncMonster();
  }

  private selectTab(i: number): void {
    if (i === this.tabIdx) return;
    this.tabIdx = (i + TABS.length) % TABS.length;
    this.subPicker = 'none';
    this.game.audio.sfx('cursor');
    this.syncMonster();
  }

  update(): void {
    this.frame++;
    if (this.noteTimer > 0) this.noteTimer--;
    const g = this.game;
    const inp = g.input;
    if (inp.pressed('b')) {
      if (this.subPicker !== 'none') {
        this.subPicker = 'none';
        g.audio.sfx('cancel');
        return;
      }
      this.close();
      return;
    }
    if (inp.pressed('select')) this.selectTab(this.tabIdx + 1);

    const hits = g.hits;
    hits.add('td:bg', { x: 0, y: 0, w: W, h: H });
    hits.add('td:back', BTN_BACK, { tap: () => this.close() });
    TABS.forEach((t, i) => {
      hits.add(`td:tab:${t.id}`, tabRect(i), { tap: () => this.selectTab(i) });
    });
    this.roster.forEach((m, i) => {
      const r: Rect = { x: LEFT.x + 8, y: LEFT.y + 34 + i * 42, w: LEFT.w - 16, h: 38 };
      hits.add(`td:mon:${i}`, r, { tap: () => { if (!m.egg) this.selectParty(i); } });
    });

    const m = this.mon;
    if (!m || m.egg) {
      hits.dispatch(inp);
      return;
    }

    if (this.tab === 'ev') this.updateEv(m);
    else if (this.tab === 'nature') this.updateNature(m);
    else if (this.tab === 'ability') this.updateAbility(m);
    else if (this.tab === 'moves') this.updateMoves(m);
    else if (this.tab === 'item') this.updateItem(m);
    else this.updateExtra(m);

    hits.dispatch(inp);
    this.natScroll.update();
    this.mvScroll.update();
    this.itScroll.update();
    this.spScroll.update();
    this.ownScroll.update();
  }

  private updateEv(m: Monster): void {
    const g = this.game;
    const inp = g.input;
    const prev = this.evCursor;
    if (inp.repeat('down')) this.evCursor = (this.evCursor + 1) % STAT_KEYS.length;
    if (inp.repeat('up')) this.evCursor = (this.evCursor + STAT_KEYS.length - 1) % STAT_KEYS.length;
    if (prev !== this.evCursor) g.audio.sfx('cursor');
    const stat = STAT_KEYS[this.evCursor];
    if (inp.repeat('right')) {
      if (adjustEv(m, stat, 4) !== 0) g.audio.sfx('statUp');
    }
    if (inp.repeat('left')) {
      if (adjustEv(m, stat, -4) !== 0) g.audio.sfx('statDown');
    }
    if (inp.pressed('a')) {
      if (adjustEv(m, stat, 28) !== 0) g.audio.sfx('statUp');
    }

    // プリセットボタン（上段 2 行）
    EV_PRESETS.forEach((p, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const r: Rect = { x: PAGE.x + 12 + col * 101, y: PAGE.y + 10 + row * 28, w: 96, h: 24 };
      g.hits.add(`td:evp:${p.key}`, r, {
        tap: () => {
          applyEvPreset(m, p.key);
          g.audio.sfx('sparkle');
          this.flash(`${displayName(m)}を ${p.label}に ちょうせい！`);
        },
      });
    });

    // 各能力の -28 / -4 / +4 / +28 ボタン
    const baseY = PAGE.y + 84;
    STAT_KEYS.forEach((k, i) => {
      const y = baseY + i * 32;
      const btns: [string, number, number][] = [
        ['-28', -28, PAGE.x + 250],
        ['-4', -4, PAGE.x + 292],
        ['+4', 4, PAGE.x + 332],
        ['+28', 28, PAGE.x + 372],
      ];
      for (const [tag, d, bx] of btns) {
        g.hits.add(`td:ev:${k}:${tag}`, { x: bx, y: y - 2, w: 38, h: 24 }, {
          tap: () => {
            this.evCursor = i;
            if (adjustEv(m, k, d) !== 0) g.audio.sfx(d > 0 ? 'statUp' : 'statDown');
          },
        });
      }
    });
  }

  private updateNature(m: Monster): void {
    const g = this.game;
    const inp = g.input;
    const vis = 9;
    const n = NATURES.length;
    const prev = this.natCursor;
    if (inp.repeat('down')) this.natCursor = (this.natCursor + 1) % n;
    if (inp.repeat('up')) this.natCursor = (this.natCursor + n - 1) % n;
    if (inp.repeat('right')) this.natCursor = Math.min(n - 1, this.natCursor + vis);
    if (inp.repeat('left')) this.natCursor = Math.max(0, this.natCursor - vis);
    if (prev !== this.natCursor) g.audio.sfx('cursor');
    this.natScroll.setRows(n, vis);
    if (prev !== this.natCursor) {
      if (this.natCursor < this.natScroll.index) this.natScroll.index = this.natCursor;
      if (this.natCursor >= this.natScroll.index + vis) this.natScroll.index = this.natCursor - vis + 1;
    }
    const apply = (idx: number) => {
      const nat = NATURES[idx];
      if (!nat) return;
      m.nature = nat.id;
      g.audio.sfx('sparkle');
      this.flash(`せいかくを ${nat.name}に した！`);
    };
    if (inp.pressed('a')) apply(this.natCursor);

    const top = this.natScroll.index;
    g.hits.add('td:nat:list', { x: PAGE.x + 8, y: PAGE.y + 30, w: PAGE.w - 16, h: vis * ROW_H }, {
      drag: (d) => this.natScroll.drag(d),
    });
    for (let k = 0; k < vis && top + k < n; k++) {
      const idx = top + k;
      g.hits.add(`td:nat:${k}`, { x: PAGE.x + 12, y: PAGE.y + 30 + k * ROW_H, w: PAGE.w - 24, h: ROW_H }, {
        tap: () => { this.natCursor = idx; apply(idx); },
        drag: (d) => this.natScroll.drag(d),
      });
    }
  }

  private updateAbility(m: Monster): void {
    const g = this.game;
    const inp = g.input;
    const list = allAbilitiesOf(m);
    if (!list.length) return;
    const prev = this.abCursor;
    if (inp.repeat('down')) this.abCursor = (this.abCursor + 1) % list.length;
    if (inp.repeat('up')) this.abCursor = (this.abCursor + list.length - 1) % list.length;
    if (prev !== this.abCursor) g.audio.sfx('cursor');
    const apply = (idx: number) => {
      const item = list[idx];
      if (!item) return;
      setMonsterAbility(m, item.id);
      g.audio.sfx('sparkle');
      this.flash(`とくせいを ${ABILITIES[item.id]?.name ?? item.id}に した！`);
    };
    if (inp.pressed('a')) apply(this.abCursor);
    list.forEach((_, i) => {
      g.hits.add(`td:ab:${i}`, { x: PAGE.x + 12, y: PAGE.y + 36 + i * 74, w: PAGE.w - 24, h: 68 }, {
        tap: () => { this.abCursor = i; apply(i); },
      });
    });
  }

  private updateMoves(m: Monster): void {
    const g = this.game;
    const inp = g.input;
    const n = this.moves.length;
    if (!n) return;
    const vis = 7;
    const prev = this.mvCursor;
    if (inp.repeat('down')) this.mvCursor = (this.mvCursor + 1) % n;
    if (inp.repeat('up')) this.mvCursor = (this.mvCursor + n - 1) % n;
    if (inp.repeat('right')) this.mvCursor = Math.min(n - 1, this.mvCursor + vis);
    if (inp.repeat('left')) this.mvCursor = Math.max(0, this.mvCursor - vis);
    if (prev !== this.mvCursor) g.audio.sfx('cursor');
    this.mvScroll.setRows(n, vis);
    if (prev !== this.mvCursor) {
      if (this.mvCursor < this.mvScroll.index) this.mvScroll.index = this.mvCursor;
      if (this.mvCursor >= this.mvScroll.index + vis) this.mvScroll.index = this.mvCursor - vis + 1;
    }
    const learn = (idx: number) => {
      const id = this.moves[idx];
      if (!id) return;
      g.audio.sfx('confirm');
      g.scenes.push(new LearnMoveScene(g, m, id, () => this.syncMonster()));
    };
    if (inp.pressed('a')) learn(this.mvCursor);

    const top = this.mvScroll.index;
    g.hits.add('td:mv:list', { x: PAGE.x + 8, y: PAGE.y + 28, w: PAGE.w - 16, h: vis * ROW_H }, {
      drag: (d) => this.mvScroll.drag(d),
    });
    for (let k = 0; k < vis && top + k < n; k++) {
      const idx = top + k;
      g.hits.add(`td:mv:${k}`, { x: PAGE.x + 12, y: PAGE.y + 28 + k * ROW_H, w: PAGE.w - 24, h: ROW_H }, {
        tap: () => {
          if (this.mvCursor === idx) learn(idx);
          else { this.mvCursor = idx; g.audio.sfx('cursor'); }
        },
        drag: (d) => this.mvScroll.drag(d),
      });
    }
  }

  private updateItem(m: Monster): void {
    const g = this.game;
    const inp = g.input;
    const n = this.itemRowCount(m);
    if (!n) return;
    const vis = 7;
    const prev = this.itCursor;
    if (inp.repeat('down')) this.itCursor = (this.itCursor + 1) % n;
    if (inp.repeat('up')) this.itCursor = (this.itCursor + n - 1) % n;
    if (inp.repeat('right')) this.itCursor = Math.min(n - 1, this.itCursor + vis);
    if (inp.repeat('left')) this.itCursor = Math.max(0, this.itCursor - vis);
    if (prev !== this.itCursor) g.audio.sfx('cursor');
    this.itScroll.setRows(n, vis);
    if (prev !== this.itCursor) {
      if (this.itCursor < this.itScroll.index) this.itScroll.index = this.itCursor;
      if (this.itCursor >= this.itScroll.index + vis) this.itScroll.index = this.itCursor - vis + 1;
    }
    const apply = (idx: number) => {
      const hasRemove = !!m.item;
      if (hasRemove && idx === 0) {
        const oldName = ITEMS[m.item!]?.name ?? m.item!;
        const ok = this.customTeam
          ? setCustomTeamMemberItem(this.roster, this.partyIdx, null)
          : equipHeldItem(g.save, m, null);
        if (ok) {
          g.audio.sfx('confirm');
          this.syncMonster();
          this.flash(this.customTeam ? `${oldName}を はずした！` : `${oldName}を はずして バッグに しまった！`);
        }
        return;
      }
      const itemId = this.heldIds[idx - (hasRemove ? 1 : 0)];
      if (!itemId) return;
      if (this.customTeam) {
        if (setCustomTeamMemberItem(this.roster, this.partyIdx, itemId)) {
          g.audio.sfx('confirm');
          this.syncMonster();
          const dup = duplicateItemOwners(this.roster, this.partyIdx).get(itemId);
          const nm = ITEMS[itemId]?.name ?? itemId;
          this.flash(dup ? `${nm}を もたせた（※ ${dup}と じゅうふく）` : `${nm}を もたせた！`);
        }
        return;
      }
      if (equipHeldItem(g.save, m, itemId)) {
        g.audio.sfx('confirm');
        this.syncMonster();
        this.flash(`${ITEMS[itemId]?.name ?? itemId}を もたせた！`);
      }
    };
    if (inp.pressed('a')) apply(this.itCursor);
    const top = this.itScroll.index;
    g.hits.add('td:it:list', { x: PAGE.x + 8, y: PAGE.y + 28, w: PAGE.w - 16, h: vis * ROW_H }, {
      drag: (d) => this.itScroll.drag(d),
    });
    for (let k = 0; k < vis && top + k < n; k++) {
      const idx = top + k;
      g.hits.add(`td:it:${k}`, { x: PAGE.x + 12, y: PAGE.y + 28 + k * ROW_H, w: PAGE.w - 24, h: ROW_H }, {
        tap: () => {
          if (this.itCursor === idx) apply(idx);
          else { this.itCursor = idx; g.audio.sfx('cursor'); }
        },
        drag: (d) => this.itScroll.drag(d),
      });
    }
  }

  private updateCustomSpeciesPicker(): void {
    const g = this.game;
    const inp = g.input;
    const list = this.legalSpecies;
    const n = list.length;
    if (!n) return;
    const vis = 8;
    const prev = this.spCursor;
    if (inp.repeat('down')) this.spCursor = (this.spCursor + 1) % n;
    if (inp.repeat('up')) this.spCursor = (this.spCursor + n - 1) % n;
    if (inp.repeat('right')) this.spCursor = Math.min(n - 1, this.spCursor + vis);
    if (inp.repeat('left')) this.spCursor = Math.max(0, this.spCursor - vis);
    if (prev !== this.spCursor) g.audio.sfx('cursor');
    this.spScroll.setRows(n, vis);
    if (prev !== this.spCursor) {
      if (this.spCursor < this.spScroll.index) this.spScroll.index = this.spCursor;
      if (this.spCursor >= this.spScroll.index + vis) this.spScroll.index = this.spCursor - vis + 1;
    }
    const pick = (idx: number) => {
      const spId = list[idx];
      if (!spId) return;
      const usedSpecies = duplicateSpeciesSet(this.roster, this.partyIdx);
      if (usedSpecies.has(spId)) {
        g.audio.sfx('bump');
        this.flash(`${SPECIES[spId]?.name ?? spId}は すでに チームに います！`);
        return;
      }
      const usedItems = new Set<string>(duplicateItemOwners(this.roster, this.partyIdx).keys());
      const built = buildLegalCustomMember(spId, { usedItems });
      if (!built) { g.audio.sfx('bump'); return; }
      replaceCustomTeamMember(this.roster, this.partyIdx, built);
      this.subPicker = 'none';
      g.audio.sfx('sparkle');
      this.syncMonster();
      this.flash(`${displayName(built)}に いれかえた！（きほん型セット済み）`);
    };
    if (inp.pressed('a')) pick(this.spCursor);
    g.hits.add('td:sp:cancel', { x: PAGE.x + PAGE.w - 92, y: PAGE.y + 4, w: 80, h: 22 }, {
      tap: () => { this.subPicker = 'none'; g.audio.sfx('cancel'); },
    });
    const top = this.spScroll.index;
    g.hits.add('td:sp:list', { x: PAGE.x + 8, y: PAGE.y + 30, w: PAGE.w - 16, h: vis * ROW_H }, {
      drag: (d) => this.spScroll.drag(d),
    });
    for (let k = 0; k < vis && top + k < n; k++) {
      const idx = top + k;
      g.hits.add(`td:sp:${k}`, { x: PAGE.x + 12, y: PAGE.y + 30 + k * ROW_H, w: PAGE.w - 24, h: ROW_H }, {
        tap: () => {
          if (this.spCursor === idx) pick(idx);
          else { this.spCursor = idx; g.audio.sfx('cursor'); }
        },
        drag: (d) => this.spScroll.drag(d),
      });
    }
  }

  private updateCustomOwnedPicker(): void {
    const g = this.game;
    const inp = g.input;
    const list = this.ownedList;
    const n = list.length;
    g.hits.add('td:own:cancel', { x: PAGE.x + PAGE.w - 92, y: PAGE.y + 4, w: 80, h: 22 }, {
      tap: () => { this.subPicker = 'none'; g.audio.sfx('cancel'); },
    });
    if (!n) return;
    const vis = 8;
    const prev = this.ownCursor;
    if (inp.repeat('down')) this.ownCursor = (this.ownCursor + 1) % n;
    if (inp.repeat('up')) this.ownCursor = (this.ownCursor + n - 1) % n;
    if (inp.repeat('right')) this.ownCursor = Math.min(n - 1, this.ownCursor + vis);
    if (inp.repeat('left')) this.ownCursor = Math.max(0, this.ownCursor - vis);
    if (prev !== this.ownCursor) g.audio.sfx('cursor');
    this.ownScroll.setRows(n, vis);
    if (prev !== this.ownCursor) {
      if (this.ownCursor < this.ownScroll.index) this.ownScroll.index = this.ownCursor;
      if (this.ownCursor >= this.ownScroll.index + vis) this.ownScroll.index = this.ownCursor - vis + 1;
    }
    const pick = (idx: number) => {
      const src = list[idx];
      if (!src) return;
      const usedSpecies = duplicateSpeciesSet(this.roster, this.partyIdx);
      if (usedSpecies.has(src.species)) {
        g.audio.sfx('bump');
        this.flash(`${speciesOf(src).name}は すでに チームに います！`);
        return;
      }
      replaceCustomTeamMember(this.roster, this.partyIdx, src);
      this.subPicker = 'none';
      g.audio.sfx('sparkle');
      this.syncMonster();
      this.flash(`${displayName(src)}の Lv50コピーを チームに いれた！`);
    };
    if (inp.pressed('a')) pick(this.ownCursor);
    const top = this.ownScroll.index;
    g.hits.add('td:own:list', { x: PAGE.x + 8, y: PAGE.y + 30, w: PAGE.w - 16, h: vis * ROW_H }, {
      drag: (d) => this.ownScroll.drag(d),
    });
    for (let k = 0; k < vis && top + k < n; k++) {
      const idx = top + k;
      g.hits.add(`td:own:${k}`, { x: PAGE.x + 12, y: PAGE.y + 30 + k * ROW_H, w: PAGE.w - 24, h: ROW_H }, {
        tap: () => {
          if (this.ownCursor === idx) pick(idx);
          else { this.ownCursor = idx; g.audio.sfx('cursor'); }
        },
        drag: (d) => this.ownScroll.drag(d),
      });
    }
  }

  private updateExtra(m: Monster): void {
    const g = this.game;
    const inp = g.input;
    if (this.customTeam && this.subPicker === 'species') {
      this.updateCustomSpeciesPicker();
      return;
    }
    if (this.customTeam && this.subPicker === 'owned') {
      this.updateCustomOwnedPicker();
      return;
    }
    const actions: { key: string; run: () => void }[] = this.customTeam
      ? [
        {
          key: 'swapSp',
          run: () => {
            const curIdx = this.legalSpecies.indexOf(m.species);
            this.spCursor = curIdx >= 0 ? curIdx : 0;
            this.spScroll.index = Math.max(0, this.spCursor - 2);
            this.subPicker = 'species';
            g.audio.sfx('confirm');
          },
        },
        {
          key: 'swapOwn',
          run: () => {
            this.ownedList = allOwnedMonsters(g.save);
            if (!this.ownedList.length) {
              g.audio.sfx('bump');
              this.flash('てもち・ボックスに ほぞん できる こが いません。');
              return;
            }
            this.ownCursor = 0;
            this.ownScroll.index = 0;
            this.subPicker = 'owned';
            g.audio.sfx('confirm');
          },
        },
        {
          key: 'order',
          run: () => {
            const nextIdx = (this.partyIdx + 1) % this.roster.length;
            if (swapCustomTeamOrder(this.roster, this.partyIdx, nextIdx)) {
              this.partyIdx = nextIdx;
              g.audio.sfx('sparkle');
              this.syncMonster();
              this.flash(`${displayName(m)}を ${nextIdx + 1}ばんめへ いどう！`);
            }
          },
        },
        {
          key: 'a0',
          run: () => {
            const z = toggleIvZero(m, 'atk');
            g.audio.sfx('sparkle');
            this.flash(z ? 'こうげきの こたいちを 0に した！' : 'こうげきの こたいちを 31に もどした！');
          },
        },
        {
          key: 's0',
          run: () => {
            const z = toggleIvZero(m, 'spe');
            g.audio.sfx('sparkle');
            this.flash(z ? 'すばやさの こたいちを 0に した！' : 'すばやさの こたいちを 31に もどした！');
          },
        },
      ]
      : [
        {
          key: 'a0',
          run: () => {
            const z = toggleIvZero(m, 'atk');
            g.audio.sfx('sparkle');
            this.flash(z ? 'こうげきの こたいちを 0に した！' : 'こうげきの こたいちを 31に もどした！');
          },
        },
        {
          key: 's0',
          run: () => {
            const z = toggleIvZero(m, 'spe');
            g.audio.sfx('sparkle');
            this.flash(z ? 'すばやさの こたいちを 0に した！' : 'すばやさの こたいちを 31に もどした！');
          },
        },
        {
          key: 'lv50',
          run: () => {
            if (m.level >= 50) { g.audio.sfx('cancel'); this.flash('もう レベル 50 いじょう だ！'); return; }
            levelUpTo(m, 50);
            g.audio.sfx('sparkle');
            this.syncMonster();
            this.flash(`${displayName(m)}が レベル 50に なった！`);
          },
        },
        {
          key: 'lv100',
          run: () => {
            if (m.level >= MAX_LEVEL) { g.audio.sfx('cancel'); this.flash('もう さいだい レベル だ！'); return; }
            levelUpTo(m, MAX_LEVEL);
            g.audio.sfx('sparkle');
            this.syncMonster();
            this.flash(`${displayName(m)}が レベル ${MAX_LEVEL}に なった！`);
          },
        },
      ];
    const prev = this.exCursor;
    if (this.exCursor >= actions.length) this.exCursor = 0;
    if (inp.repeat('down')) this.exCursor = (this.exCursor + 1) % actions.length;
    if (inp.repeat('up')) this.exCursor = (this.exCursor + actions.length - 1) % actions.length;
    if (prev !== this.exCursor) g.audio.sfx('cursor');
    if (inp.pressed('a')) actions[this.exCursor].run();
    const rowStep = this.customTeam ? 48 : 58;
    const rowH = this.customTeam ? 42 : 48;
    actions.forEach((act, i) => {
      g.hits.add(`td:ex:${act.key}`, { x: PAGE.x + 16, y: PAGE.y + 34 + i * rowStep, w: PAGE.w - 32, h: rowH }, {
        tap: () => { this.exCursor = i; act.run(); },
      });
    });
  }

  // ------------------------------------------------------------ 描画

  render(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const f = g.font;
    drawMenuBg(ctx, this.frame, this.customTeam ? '#7898c8' : '#88b8b8', this.customTeam ? '#d4e2f8' : '#cce4e4');

    // 左: 手持ち / カスタムチーム一覧
    drawWindow(ctx, LEFT.x, LEFT.y, LEFT.w, LEFT.h);
    const leftTitle = this.customTeam ? `改変: ${this.customTeam.teamName.slice(0, 8)}` : 'きたえや';
    f.draw(ctx, leftTitle, LEFT.x + 12, LEFT.y + 10, LABEL, UI.shadow);
    this.roster.forEach((m, i) => {
      const y = LEFT.y + 34 + i * 42;
      const sel = i === this.partyIdx;
      if (sel) {
        fillRound(ctx, LEFT.x + 8, y, LEFT.w - 16, 38, '#f0d070', 2);
        fillRound(ctx, LEFT.x + 10, y + 2, LEFT.w - 20, 34, '#fff6d4', 1);
      }
      drawMonIcon(ctx, m, LEFT.x + 28, y + 19, 30);
      f.draw(ctx, displayName(m), LEFT.x + 48, y + 4, m.egg ? UI.dim : UI.text, UI.shadow);
      if (!m.egg) {
        if (this.customTeam) {
          const itNm = m.item ? (ITEMS[m.item]?.name.slice(0, 6) ?? '物') : 'もちものなし';
          f.draw(ctx, itNm, LEFT.x + 48, y + 20, m.item ? '#3068a8' : UI.dim);
        } else {
          f.draw(ctx, `Lv${m.level}`, LEFT.x + 48, y + 20, UI.dim);
        }
        const tot = STAT_KEYS.reduce((a, k) => a + (m.evs[k] ?? 0), 0);
        f.drawRight(ctx, `${tot}`, LEFT.x + LEFT.w - 14, y + 20, tot >= EV_TOTAL ? '#d87820' : UI.dim);
      }
    });
    if (this.customTeam) {
      const check = preparePlayerRoster(this.roster);
      fillRound(ctx, LEFT.x + 10, BTN_BACK.y - 24, LEFT.w - 20, 20, check.ok ? '#dff5e2' : '#fde2e2', 2);
      f.drawCenter(ctx, check.ok ? '✓ ランク戦OK' : '⚠ 重複・ルール注意', LEFT.x + LEFT.w / 2, BTN_BACK.y - 21, check.ok ? '#1f7a38' : '#b83030');
    }
    drawButton(ctx, f, this.customTeam ? 'ほぞんして戻る' : 'もどる（B）', BTN_BACK, false);

    // 上タブ
    TABS.forEach((t, i) => {
      const r = tabRect(i);
      const on = i === this.tabIdx;
      fillRound(ctx, r.x, r.y, r.w, r.h + (on ? 6 : 0), UI.frameOuter, 2);
      fillRound(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4 + (on ? 6 : 0), on ? UI.fill : UI.frameInner, 1);
      f.drawCenter(ctx, t.label, r.x + r.w / 2, r.y + 6, on ? UI.text : UI.textLight, on ? UI.shadow : UI.frameOuter);
    });

    drawWindow(ctx, PAGE.x, PAGE.y, PAGE.w, PAGE.h);
    const m = this.mon;
    if (!m || m.egg) {
      f.draw(ctx, 'きたえられる モンスターが いません。', PAGE.x + 20, PAGE.y + 24, UI.dim);
      return;
    }

    if (this.tab === 'ev') this.renderEv(ctx, m);
    else if (this.tab === 'nature') this.renderNature(ctx, m);
    else if (this.tab === 'ability') this.renderAbility(ctx, m);
    else if (this.tab === 'moves') this.renderMoves(ctx, m);
    else if (this.tab === 'item') this.renderItem(ctx, m);
    else this.renderExtra(ctx, m);

    if (this.noteTimer > 0 && this.note) {
      fillRound(ctx, PAGE.x + 14, PAGE.y + PAGE.h - 32, PAGE.w - 28, 24, '#304860', 2);
      f.drawCenter(ctx, this.note, PAGE.x + PAGE.w / 2, PAGE.y + PAGE.h - 29, '#fff8d0');
    }
  }

  private renderEv(ctx: CanvasRenderingContext2D, m: Monster): void {
    const f = this.game.font;
    EV_PRESETS.forEach((p, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const r: Rect = { x: PAGE.x + 12 + col * 101, y: PAGE.y + 10 + row * 28, w: 96, h: 24 };
      drawButton(ctx, f, p.label, r, false);
    });
    const st50 = statsAt50(m);
    const nat = NATURE_BY_ID[m.nature];
    const baseY = PAGE.y + 84;
    f.draw(ctx, 'のうりょく', PAGE.x + 14, PAGE.y + 66, LABEL);
    f.draw(ctx, 'Lv50', PAGE.x + 106, PAGE.y + 66, LABEL);
    f.draw(ctx, 'EV', PAGE.x + 208, PAGE.y + 66, LABEL);
    STAT_KEYS.forEach((k, i) => {
      const y = baseY + i * 32;
      if (i === this.evCursor) {
        ctx.fillStyle = 'rgba(240,210,120,0.3)';
        ctx.fillRect(PAGE.x + 10, y - 4, PAGE.w - 20, 28);
        drawCursor(ctx, PAGE.x + 12, y + 1);
      }
      const up = nat?.up === k;
      const down = nat?.down === k;
      const col = up ? UP_COLOR : down ? DOWN_COLOR : UI.text;
      f.draw(ctx, STAT_NAMES[k], PAGE.x + 26, y, col, UI.shadow);
      f.drawRight(ctx, String(st50[k]), PAGE.x + 138, y, UI.text, UI.shadow);
      const ev = m.evs[k] ?? 0;
      drawBar(ctx, PAGE.x + 146, y + 6, 56, 7, ev / EV_MAX, ev >= EV_MAX ? '#f0a030' : '#58b0e8');
      f.drawRight(ctx, String(ev), PAGE.x + 242, y, UI.text, UI.shadow);
      const btns: [string, number][] = [['-28', 250], ['-4', 292], ['+4', 332], ['+28', 372]];
      for (const [tag, off] of btns) {
        drawButton(ctx, f, tag, { x: PAGE.x + off, y: y - 2, w: 38, h: 24 }, false);
      }
    });
    const tot = STAT_KEYS.reduce((a, k) => a + (m.evs[k] ?? 0), 0);
    f.draw(ctx, `ごうけい ${tot}/${EV_TOTAL}（のこり ${EV_TOTAL - tot}）`, PAGE.x + 16, PAGE.y + PAGE.h - 28, tot >= EV_TOTAL ? '#d87820' : LABEL);
  }

  private renderNature(ctx: CanvasRenderingContext2D, m: Monster): void {
    const f = this.game.font;
    f.draw(ctx, `いま: ${NATURE_BY_ID[m.nature]?.name ?? m.nature}`, PAGE.x + 16, PAGE.y + 8, LABEL);
    const vis = 9;
    const top = this.natScroll.index;
    for (let k = 0; k < vis && top + k < NATURES.length; k++) {
      const idx = top + k;
      const nat = NATURES[idx];
      const y = PAGE.y + 30 + k * ROW_H;
      if (idx === this.natCursor) {
        ctx.fillStyle = '#e8f0fc';
        ctx.fillRect(PAGE.x + 12, y, PAGE.w - 24, ROW_H - 2);
        drawCursor(ctx, PAGE.x + 16, y + 4);
      }
      const cur = nat.id === m.nature;
      f.draw(ctx, `${nat.name}${cur ? ' ★' : ''}`, PAGE.x + 32, y + 4, cur ? '#2868b0' : UI.text, UI.shadow);
      const eff = natureEffect(nat.id);
      if (eff) {
        f.draw(ctx, eff.up, PAGE.x + 190, y + 4, UP_COLOR, UI.shadow);
        f.draw(ctx, eff.down, PAGE.x + 290, y + 4, DOWN_COLOR, UI.shadow);
      } else {
        f.draw(ctx, 'ほせい なし', PAGE.x + 190, y + 4, UI.dim);
      }
    }
  }

  private renderAbility(ctx: CanvasRenderingContext2D, m: Monster): void {
    const f = this.game.font;
    const list = allAbilitiesOf(m);
    f.draw(ctx, 'とくせいを タップ・A で すぐ 切りかえ（ふつう・かくれ じゆう）', PAGE.x + 14, PAGE.y + 10, LABEL);
    list.forEach((item, i) => {
      const y = PAGE.y + 36 + i * 74;
      const ab = ABILITIES[item.id];
      const active = m.ability === item.id;
      const sel = i === this.abCursor;
      fillRound(ctx, PAGE.x + 12, y, PAGE.w - 24, 68, active ? '#4890d8' : sel ? '#d8b050' : UI.frameInner, 2);
      fillRound(ctx, PAGE.x + 14, y + 2, PAGE.w - 28, 64, active ? '#eef6ff' : UI.fill, 1);
      if (sel) drawCursor(ctx, PAGE.x + 18, y + 8);
      const tag = item.hidden ? '［かくれ］' : '［ふつう］';
      f.draw(ctx, `${ab?.name ?? item.id} ${tag}${active ? ' ★' : ''}`, PAGE.x + 34, y + 8, active ? '#2058a8' : UI.text, UI.shadow);
      wrapText(f, ab?.desc ?? '', PAGE.w - 56).slice(0, 2).forEach((l, li) => {
        f.draw(ctx, l, PAGE.x + 26, y + 30 + li * 18, UI.dim);
      });
    });
  }

  private renderMoves(ctx: CanvasRenderingContext2D, m: Monster): void {
    const f = this.game.font;
    f.draw(ctx, `おぼえられる わざ（レベル・タマゴ・全TM） ${this.moves.length}こ`, PAGE.x + 14, PAGE.y + 8, LABEL);
    const vis = 7;
    const top = this.mvScroll.index;
    for (let k = 0; k < vis && top + k < this.moves.length; k++) {
      const idx = top + k;
      const id = this.moves[idx];
      const mv = MOVES[id];
      const y = PAGE.y + 28 + k * ROW_H;
      if (idx === this.mvCursor) {
        ctx.fillStyle = '#e8f0fc';
        ctx.fillRect(PAGE.x + 12, y, PAGE.w - 24, ROW_H - 2);
        drawCursor(ctx, PAGE.x + 16, y + 4);
      }
      drawTypeBadge(ctx, f, mv.type, PAGE.x + 32, y + 3, 78);
      f.draw(ctx, mv.name, PAGE.x + 116, y + 4, UI.text, UI.shadow);
      f.drawRight(ctx, mv.power ? `いりょく ${mv.power}` : 'へんか', PAGE.x + PAGE.w - 22, y + 4, UI.dim);
    }
    const selId = this.moves[this.mvCursor];
    const dy = PAGE.y + 230;
    ctx.fillStyle = UI.fillShade;
    ctx.fillRect(PAGE.x + 12, dy - 4, PAGE.w - 24, 1);
    if (selId && MOVES[selId]) {
      wrapText(f, MOVES[selId].desc, PAGE.w - 28).slice(0, 2).forEach((l, li) => {
        f.draw(ctx, l, PAGE.x + 14, dy + 2 + li * 20, UI.text, UI.shadow);
      });
      const knownNames = m.moves.map((s) => MOVES[s.id]?.name ?? s.id).join('・');
      f.draw(ctx, `いま: ${knownNames}`, PAGE.x + 14, dy + 44, UI.dim);
    }
  }

  private renderItem(ctx: CanvasRenderingContext2D, m: Monster): void {
    const f = this.game.font;
    const curName = m.item ? (ITEMS[m.item]?.name ?? m.item) : 'なし';
    const dupMap = this.customTeam ? duplicateItemOwners(this.roster, this.partyIdx) : null;
    f.draw(
      ctx,
      this.customTeam ? `いまの もちもの: ${curName}（全対戦道具から選択OK）` : `いまの もちもの: ${curName}`,
      PAGE.x + 14,
      PAGE.y + 8,
      LABEL,
    );
    const n = this.itemRowCount(m);
    if (!n) {
      f.draw(ctx, 'バッグに もちものが ありません。 BPこうかんや おみせで てにいれよう！', PAGE.x + 14, PAGE.y + 42, UI.dim);
      return;
    }
    const vis = 7;
    const top = this.itScroll.index;
    const hasRemove = !!m.item;
    for (let k = 0; k < vis && top + k < n; k++) {
      const idx = top + k;
      const y = PAGE.y + 28 + k * ROW_H;
      if (idx === this.itCursor) {
        ctx.fillStyle = '#e8f0fc';
        ctx.fillRect(PAGE.x + 12, y, PAGE.w - 24, ROW_H - 2);
        drawCursor(ctx, PAGE.x + 16, y + 4);
      }
      if (hasRemove && idx === 0) {
        f.draw(
          ctx,
          this.customTeam ? 'もちものを はずす' : 'もちものを はずす（バッグへ もどす）',
          PAGE.x + 34,
          y + 4,
          UI.accent,
          UI.shadow,
        );
      } else {
        const itemId = this.heldIds[idx - (hasRemove ? 1 : 0)];
        const it = ITEMS[itemId];
        const isCurrent = m.item === itemId;
        const dupOwner = dupMap?.get(itemId);
        f.draw(ctx, it?.name ?? itemId, PAGE.x + 34, y + 4, isCurrent ? '#2058a8' : UI.text, UI.shadow);
        if (this.customTeam) {
          if (isCurrent) f.drawRight(ctx, '★装備中', PAGE.x + PAGE.w - 22, y + 4, '#2058a8');
          else if (dupOwner) f.drawRight(ctx, `使用中:${dupOwner.slice(0, 5)}`, PAGE.x + PAGE.w - 22, y + 4, '#c04040');
        } else {
          f.drawRight(ctx, `×${itemCount(this.game.save, itemId)}`, PAGE.x + PAGE.w - 22, y + 4, UI.dim);
        }
      }
    }
    const dy = PAGE.y + 230;
    ctx.fillStyle = UI.fillShade;
    ctx.fillRect(PAGE.x + 12, dy - 4, PAGE.w - 24, 1);
    const selId = hasRemove && this.itCursor === 0 ? m.item : this.heldIds[this.itCursor - (hasRemove ? 1 : 0)];
    if (selId && ITEMS[selId]) {
      wrapText(f, ITEMS[selId].desc, PAGE.w - 28).slice(0, 2).forEach((l, li) => {
        f.draw(ctx, l, PAGE.x + 14, dy + 2 + li * 20, UI.text, UI.shadow);
      });
    }
  }

  private renderCustomSpeciesPicker(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    f.draw(ctx, `しゅぞくを いれかえ（${this.legalSpecies.length}しゅ・Aで決定）`, PAGE.x + 14, PAGE.y + 7, LABEL);
    drawButton(ctx, f, 'もどる', { x: PAGE.x + PAGE.w - 92, y: PAGE.y + 4, w: 80, h: 22 }, false);
    const used = duplicateSpeciesSet(this.roster, this.partyIdx);
    const vis = 8;
    const top = this.spScroll.index;
    for (let k = 0; k < vis && top + k < this.legalSpecies.length; k++) {
      const idx = top + k;
      const spId = this.legalSpecies[idx];
      const sp = SPECIES[spId];
      if (!sp) continue;
      const y = PAGE.y + 30 + k * ROW_H;
      if (idx === this.spCursor) {
        ctx.fillStyle = '#e8f0fc';
        ctx.fillRect(PAGE.x + 12, y, PAGE.w - 24, ROW_H - 2);
        drawCursor(ctx, PAGE.x + 16, y + 4);
      }
      const isDup = used.has(spId);
      const isCur = this.mon?.species === spId;
      f.draw(ctx, sp.name, PAGE.x + 34, y + 4, isDup ? UI.dim : isCur ? '#2058a8' : UI.text, UI.shadow);
      sp.types.forEach((tp, ti) => {
        drawTypeBadge(ctx, f, tp, PAGE.x + 178 + ti * 66, y + 3, 62);
      });
      const bst = sp.base.reduce((a, b) => a + b, 0);
      const rightLabel = isDup ? '重複' : isCur ? '★現在' : `計${bst}`;
      f.drawRight(ctx, rightLabel, PAGE.x + PAGE.w - 20, y + 4, isDup ? '#c04040' : isCur ? '#2058a8' : UI.dim);
    }
    const selSp = SPECIES[this.legalSpecies[this.spCursor]];
    if (selSp) {
      const dy = PAGE.y + 260;
      ctx.fillStyle = UI.fillShade;
      ctx.fillRect(PAGE.x + 12, dy - 4, PAGE.w - 24, 1);
      const [hp, atk, def, spa, spd, spe] = selSp.base;
      f.draw(ctx, `種族値 H${hp} A${atk} B${def} C${spa} D${spd} S${spe}`, PAGE.x + 14, dy + 4, UI.text, UI.shadow);
    }
  }

  private renderCustomOwnedPicker(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    f.draw(ctx, `てもち・ボックスから Lv50コピー投入（${this.ownedList.length}ひき）`, PAGE.x + 14, PAGE.y + 7, LABEL);
    drawButton(ctx, f, 'もどる', { x: PAGE.x + PAGE.w - 92, y: PAGE.y + 4, w: 80, h: 22 }, false);
    if (!this.ownedList.length) {
      f.draw(ctx, 'いれかえられる モンスターが いません。', PAGE.x + 16, PAGE.y + 42, UI.dim);
      return;
    }
    const used = duplicateSpeciesSet(this.roster, this.partyIdx);
    const vis = 8;
    const top = this.ownScroll.index;
    for (let k = 0; k < vis && top + k < this.ownedList.length; k++) {
      const idx = top + k;
      const mon = this.ownedList[idx];
      const y = PAGE.y + 30 + k * ROW_H;
      if (idx === this.ownCursor) {
        ctx.fillStyle = '#e8f0fc';
        ctx.fillRect(PAGE.x + 12, y, PAGE.w - 24, ROW_H - 2);
        drawCursor(ctx, PAGE.x + 16, y + 4);
      }
      const isDup = used.has(mon.species);
      f.draw(ctx, `${displayName(mon)} Lv${mon.level}`, PAGE.x + 34, y + 4, isDup ? UI.dim : UI.text, UI.shadow);
      const itNm = mon.item ? (ITEMS[mon.item]?.name ?? '') : '';
      f.drawRight(ctx, isDup ? '重複' : itNm || 'もちものなし', PAGE.x + PAGE.w - 20, y + 4, isDup ? '#c04040' : UI.dim);
    }
    const sel = this.ownedList[this.ownCursor];
    if (sel) {
      const dy = PAGE.y + 260;
      ctx.fillStyle = UI.fillShade;
      ctx.fillRect(PAGE.x + 12, dy - 4, PAGE.w - 24, 1);
      const mvs = sel.moves.map((s) => MOVES[s.id]?.name ?? s.id).join('・');
      f.draw(ctx, `わざ: ${mvs}`, PAGE.x + 14, dy + 4, UI.dim);
    }
  }

  private renderExtra(ctx: CanvasRenderingContext2D, m: Monster): void {
    const f = this.game.font;
    if (this.customTeam && this.subPicker === 'species') {
      this.renderCustomSpeciesPicker(ctx);
      return;
    }
    if (this.customTeam && this.subPicker === 'owned') {
      this.renderCustomOwnedPicker(ctx);
      return;
    }
    f.draw(
      ctx,
      this.customTeam
        ? 'メンバー いれかえ・じゅんばん変更・こたいち 0（A0・S0）'
        : 'こたいち 0（A0・S0）や レベルの そくせき ちょうせい',
      PAGE.x + 14,
      PAGE.y + 8,
      LABEL,
    );
    const items = this.customTeam
      ? [
        {
          title: `しゅぞくを いれかえ（現在: ${speciesOf(m).name}）`,
          desc: 'ランク戦で使用できる全モンスターから選んでこの枠を差し替えます。',
        },
        {
          title: 'てもち・ボックスの こ を コピー投入',
          desc: 'じぶんの 手持ち・ボックス個体の型を Lv50 コピーしてこの枠に入れます。',
        },
        {
          title: `ならびじゅんを つぎの枠へ いどう（いま ${this.partyIdx + 1}ばんめ）`,
          desc: 'みせあい画面での並び順を入れ替えます。',
        },
        {
          title: `こうげき こたいち: ${m.ivZero?.atk ? '0（さいしょう）' : '31（さいだい）'}`,
          desc: 'こんらんや イカサマ対策の こうげき 0 に きりかえ。',
        },
        {
          title: `すばやさ こたいち: ${m.ivZero?.spe ? '0（さいしょう）' : '31（さいだい）'}`,
          desc: 'さかさまのへや・こうこう こうたい用の すばやさ 0 に きりかえ。',
        },
      ]
      : [
        {
          title: `こうげき こたいち: ${m.ivZero?.atk ? '0（さいしょう）' : '31（さいだい）'}`,
          desc: 'こんらんや イカサマの ダメージを へらす こうげき 0 に きりかえ。',
        },
        {
          title: `すばやさ こたいち: ${m.ivZero?.spe ? '0（さいしょう）' : '31（さいだい）'}`,
          desc: 'さかさまのへや・こうこう こうたい ようの すばやさ 0 に きりかえ。',
        },
        {
          title: `レベル 50に する（いま Lv${m.level}）`,
          desc: 'しせつの きじゅん レベル 50 まで いっきに そだてる。',
        },
        {
          title: `レベル ${MAX_LEVEL}に する（いま Lv${m.level}）`,
          desc: `さいだい レベル ${MAX_LEVEL} まで いっきに そだてる。`,
        },
      ];
    const rowStep = this.customTeam ? 48 : 58;
    const rowH = this.customTeam ? 42 : 48;
    items.forEach((it, i) => {
      const y = PAGE.y + 34 + i * rowStep;
      const sel = i === this.exCursor;
      fillRound(ctx, PAGE.x + 16, y, PAGE.w - 32, rowH, sel ? '#d8b050' : UI.frameInner, 2);
      fillRound(ctx, PAGE.x + 18, y + 2, PAGE.w - 36, rowH - 4, sel ? '#fff8dc' : UI.fill, 1);
      if (sel) drawCursor(ctx, PAGE.x + 22, y + 6);
      f.draw(ctx, it.title, PAGE.x + 38, y + 4, UI.text, UI.shadow);
      f.draw(ctx, it.desc, PAGE.x + 38, y + (this.customTeam ? 22 : 26), UI.dim);
    });
  }
}
