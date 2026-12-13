/**
 * ゲームの進行を扱う小さな関数（セーブデータを直接さわる）。
 * 手持ち・ボックス・バッグ・お金・図鑑・試練の証など。
 */
import { ITEMS } from '../data/items';
import type { SaveData } from '../save/save';
import { BOX_SIZE } from '../save/save';
import { fullHeal, isFainted, type Monster } from './monster';

export const PARTY_MAX = 6;
export const MONEY_MAX = 9_999_999;
export const ITEM_MAX = 999;

// ------------------------------------------------------------ バッグ
export function itemCount(s: SaveData, id: string): number {
  return s.bag[id] ?? 0;
}

export function hasItem(s: SaveData, id: string): boolean {
  return itemCount(s, id) > 0;
}

export function addItem(s: SaveData, id: string, n = 1): void {
  if (!ITEMS[id]) throw new Error(`unknown item ${id}`);
  s.bag[id] = Math.min(ITEM_MAX, itemCount(s, id) + n);
}

/** 道具を減らす。足りなければ何もしないで false */
export function removeItem(s: SaveData, id: string, n = 1): boolean {
  const c = itemCount(s, id);
  if (c < n) return false;
  if (c === n) delete s.bag[id];
  else s.bag[id] = c - n;
  return true;
}

/** ポケットごとの道具の一覧（id と数）。だいじなものは数を出さない */
export function pocketItems(s: SaveData, pocket: string): { id: string; count: number }[] {
  return Object.entries(s.bag)
    .filter(([id, n]) => n > 0 && ITEMS[id]?.pocket === pocket)
    .map(([id, count]) => ({ id, count }))
    .sort((a, b) => order(a.id) - order(b.id));
}

const ITEM_ORDER = new Map<string, number>();
function order(id: string): number {
  if (!ITEM_ORDER.size) Object.keys(ITEMS).forEach((k, i) => ITEM_ORDER.set(k, i));
  return ITEM_ORDER.get(id) ?? 9999;
}

// ------------------------------------------------------------ お金
export function addMoney(s: SaveData, n: number): void {
  s.money = Math.max(0, Math.min(MONEY_MAX, s.money + n));
}

// ------------------------------------------------------------ 図鑑
/** さいきん はじめて見た種類（バトル画面が「前から 知っていた あいてか」を 決めるのに使う） */
const newlySeen = new Set<string>();

export function markSeen(s: SaveData, species: string): void {
  if (!s.seen.includes(species)) { s.seen.push(species); newlySeen.add(species); }
}

/** さいきん はじめて見た種類を うけとって 空にする */
export function takeNewlySeen(): Set<string> {
  const out = new Set(newlySeen);
  newlySeen.clear();
  return out;
}

export function markCaught(s: SaveData, species: string): void {
  markSeen(s, species);
  if (!s.caught.includes(species)) s.caught.push(species);
}

// ------------------------------------------------------------ 手持ち・ボックス
/** 手持ちに加える。いっぱいならボックスへ。どこに入ったかを返す（入らなければ null） */
export function giveMonster(s: SaveData, m: Monster): { where: 'party' | 'box'; box?: number } | null {
  markCaught(s, m.species);
  if (s.party.length < PARTY_MAX) {
    s.party.push(m);
    return { where: 'party' };
  }
  for (let b = 0; b < s.boxes.length; b++) {
    if (s.boxes[b].length < BOX_SIZE) {
      fullHeal(m);
      s.boxes[b].push(m);
      return { where: 'box', box: b };
    }
  }
  return null;
}

export function healParty(s: SaveData): void {
  for (const m of s.party) fullHeal(m);
}

export function aliveCount(s: SaveData): number {
  return s.party.filter((m) => !isFainted(m)).length;
}

export function firstAlive(s: SaveData): number {
  return s.party.findIndex((m) => !isFainted(m));
}

export function boxCount(s: SaveData): number {
  return s.boxes.reduce((a, b) => a + b.length, 0);
}

// ------------------------------------------------------------ 試練の証
export function hasBadge(s: SaveData, id: string): boolean {
  return s.badges.includes(id);
}

export function addBadge(s: SaveData, id: string): void {
  if (!s.badges.includes(id)) s.badges.push(id);
}

// ------------------------------------------------------------ フラグ・変数
export function flag(s: SaveData, f: string): boolean {
  return !!s.flags[f];
}

export function setFlag(s: SaveData, f: string, v = true): void {
  if (v) s.flags[f] = true;
  else delete s.flags[f];
}

export function getVar(s: SaveData, k: string): number {
  return s.vars[k] ?? 0;
}

export function setVar(s: SaveData, k: string, v: number): void {
  s.vars[k] = v;
}

/** プレイ時間（時:分） */
export function playTime(s: SaveData): string {
  const m = Math.floor(s.playSeconds / 60);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
}
