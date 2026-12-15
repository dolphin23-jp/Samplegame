/**
 * 第 3 地方（トコハル）新種族 150 種の「いまの手に入れ方」テーブル。
 * 将来の第 3 地方マップ追加までは、以下の 3 経路で 150 種すべてをミハテ編クリア後に仲間にできる:
 *  1. 既存種族からの進化（10 種: 進化の石で進化）
 *  2. うつろいの遺跡（トコハルの裂け目枠）＋ ミハテ各地の日替わり「トコハルの裂け目」大量発生（たね・単発 72 種＋その進化先 58 種 = 130 種）
 *  3. うつろいの遺跡・深層（30F〜 四季の準伝説 4 種、50F〜 幻 4 種、60F〜 看板伝説 2 種 = 10 種）
 *
 * 第 3 地方を本実装するときは、このテーブルの habitat / region 情報をもとに各エリアへ配置し直せる。
 */
import { SPECIES } from './species';
import {
  TOKOHARU_BANNED_LEGENDS,
  TOKOHARU_LEGENDS,
  TOKOHARU_SPECIES_LIST,
  TOKOHARU_STARTERS,
  TOKOHARU_SUB_LEGENDS,
} from './speciesTokoharu';

export type TokoharuMethod = 'evo_existing' | 'evo_tokoharu' | 'ruins_and_outbreak' | 'ruins_deep';

export interface TokoharuObtainInfo {
  id: string;
  method: TokoharuMethod;
  /** うつろいの遺跡で出はじめる目安の階（進化限定は 0） */
  minFloor: number;
  /** 進化前の種族 id（進化で手に入る場合） */
  from?: string;
  /** 将来の第 3 地方での主な生息域 */
  futureHabitat: readonly string[];
}

const TOK_SET = new Set(TOKOHARU_SPECIES_LIST.map((s) => s.id));
const BOX_SET = new Set(['tokoharuo', 'meguriboshi']);
const MYTH_SET = new Set(TOKOHARU_BANNED_LEGENDS.filter((id) => !BOX_SET.has(id)));
const LEGEND_SET = new Set(TOKOHARU_LEGENDS);
const STARTER_SET = new Set(TOKOHARU_STARTERS);

/** うつろいの遺跡でトコハル準伝説が出はじめる階 */
export const TOKOHARU_SUB_LEGEND_FLOOR = 30;
/** うつろいの遺跡でトコハル幻が出はじめる階 */
export const TOKOHARU_MYTHICAL_FLOOR = 50;
/** うつろいの遺跡でトコハル看板伝説が出はじめる階 */
export const TOKOHARU_BOX_LEGEND_FLOOR = 60;

/** 野生（うつろいの遺跡・トコハルの裂け目大量発生）で出るトコハルたね・単発種族（72 種） */
export const TOKOHARU_RIFT_BASE_SPECIES: readonly string[] = TOKOHARU_SPECIES_LIST
  .filter((s) => !s.prevo && !LEGEND_SET.has(s.id))
  .map((s) => s.id);

/** うつろいの遺跡のトコハル裂け目枠で出現しうる非伝説トコハル全種（進化形もレベル条件で出現） */
export const TOKOHARU_RUINS_WILD_POOL: readonly string[] = TOKOHARU_SPECIES_LIST
  .filter((s) => !LEGEND_SET.has(s.id))
  .map((s) => s.id);

/** 階数に応じたトコハル伝説・幻の出現候補 */
export function tokoharuDeepLegends(floor: number): string[] {
  const out: string[] = [];
  if (floor >= TOKOHARU_SUB_LEGEND_FLOOR) out.push(...TOKOHARU_SUB_LEGENDS);
  if (floor >= TOKOHARU_MYTHICAL_FLOOR) out.push(...MYTH_SET);
  if (floor >= TOKOHARU_BOX_LEGEND_FLOOR) out.push(...BOX_SET);
  return out;
}

/** 150 種すべての入手経路テーブル */
export const TOKOHARU_OBTAIN: Record<string, TokoharuObtainInfo> = Object.fromEntries(
  TOKOHARU_SPECIES_LIST.map((s) => {
    let method: TokoharuMethod;
    let minFloor = 1;
    let from: string | undefined;
    if (LEGEND_SET.has(s.id)) {
      method = 'ruins_deep';
      minFloor = BOX_SET.has(s.id) ? TOKOHARU_BOX_LEGEND_FLOOR
        : MYTH_SET.has(s.id) ? TOKOHARU_MYTHICAL_FLOOR
        : TOKOHARU_SUB_LEGEND_FLOOR;
    } else if (s.prevo && !TOK_SET.has(s.prevo)) {
      method = 'evo_existing';
      minFloor = 0;
      from = s.prevo;
    } else if (s.prevo && TOK_SET.has(s.prevo)) {
      method = 'evo_tokoharu';
      minFloor = 1;
      from = s.prevo;
    } else {
      method = 'ruins_and_outbreak';
      minFloor = STARTER_SET.has(s.id) ? 5 : 1;
    }
    return [s.id, { id: s.id, method, minFloor, from, futureHabitat: s.habitat }];
  }),
);

/** トコハル種族が現在ゲーム内で入手可能かを判定（テスト検証用） */
export function isTokoharuObtainable(id: string): boolean {
  const info = TOKOHARU_OBTAIN[id];
  if (!info) return false;
  if (info.method === 'ruins_and_outbreak') return TOKOHARU_RIFT_BASE_SPECIES.includes(id);
  if (info.method === 'ruins_deep') return tokoharuDeepLegends(TOKOHARU_BOX_LEGEND_FLOOR).includes(id);
  if (info.method === 'evo_existing') return !!(info.from && SPECIES[info.from]?.evo?.some((e) => e.to === id));
  if (info.method === 'evo_tokoharu') {
    let cur = info.from;
    for (let i = 0; i < 4 && cur; i++) {
      const p = TOKOHARU_OBTAIN[cur];
      if (!p) return false;
      if (p.method === 'ruins_and_outbreak') return true;
      cur = p.from;
    }
    return false;
  }
  return false;
}
