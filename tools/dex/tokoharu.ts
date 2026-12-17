/**
 * トコハル（第 3 地方）の 種族の「いまの 手に いれかた」を ゲームの データから まとめる。
 * 図鑑（tools/dex）と 攻略ページ（tools/wiki）の 両方で つかう。
 *  - トコハルの さけめ（ミハテ各地の 日がわり 大量発生。src/world/outbreaks.ts）
 *  - うつろいの いせきの さけめ枠・深い 階の 伝説（src/game/utsuroi.ts の floorEncounters を たくさんの シードで しらべる）
 *  - 既存の 種族からの 石の 進化（src/data/tokoharuObtain.ts）
 *  - つわもの（#383〜。うつろいの いせき 40 階からの つわもの枠）も おなじ しらべかたで いっしょに まとめる
 */
import { ITEMS } from '../../src/data/items';
import { SPECIES } from '../../src/data/species';
import { TOKOHARU_DEX, TOKOHARU_STARTERS } from '../../src/data/speciesTokoharu';
import { TSUWAMONO_DEX } from '../../src/data/speciesTsuwamono';
import { TSUWAMONO2_DEX } from '../../src/data/speciesTsuwamono2';
import { NEW_ERA_DEX } from '../../src/data/speciesNewEra';
import { TOKOHARU_OBTAIN, TOKOHARU_RIFT_BASE_SPECIES } from '../../src/data/tokoharuObtain';
import { floorEncounters, RULE_NAME, UTSUROI_RULES, type UtsuroiRule } from '../../src/game/utsuroi';
import { outbreakCandidates, TOKOHARU_RIFT_SHARE } from '../../src/world/outbreaks';

/** しらべる 階と シードの かず（目安を だすため。ふえると ビルドが おそく なる） */
const MAX_FLOOR = 70;
const SEEDS = 240;

export interface RuinsSeen { rule: UtsuroiRule; ruleName: string; floor: number; min: number; max: number }
export interface TokoharuGet {
  /** ばしょ（ひょうじ用） */
  where: string;
  /** ほうほう */
  how: string;
  lv: string;
  note: string;
}
export interface TokoharuInfo {
  ids: string[];
  starters: string[];
  /** 種族 → 手に いれかた */
  get: Record<string, TokoharuGet[]>;
  /** 種族 → いせきで はじめて 出る 階（ルールごと） */
  ruins: Record<string, RuinsSeen[]>;
  rift: { share: number; minBadges: number; species: string[]; minLv: number; maps: number };
  /** つわもの（#383〜#423）の 種族 */
  tsuwamono: string[];
}

let cache: TokoharuInfo | null = null;

function scanRuins(): Record<string, RuinsSeen[]> {
  const tok = new Set([...TOKOHARU_DEX, ...TSUWAMONO_DEX, ...TSUWAMONO2_DEX, ...NEW_ERA_DEX]);
  const out: Record<string, RuinsSeen[]> = {};
  for (const rule of UTSUROI_RULES) {
    const first = new Map<string, RuinsSeen>();
    for (let floor = 1; floor <= MAX_FLOOR; floor++) {
      for (let k = 0; k < SEEDS; k++) {
        for (const s of floorEncounters(k * 7919 + 13, floor, rule)) {
          if (!tok.has(s.species) || first.has(s.species)) continue;
          first.set(s.species, { rule, ruleName: RULE_NAME[rule], floor, min: s.min, max: s.max });
        }
      }
    }
    for (const [sp, r] of first) (out[sp] ??= []).push(r);
  }
  return out;
}

export function tokoharuInfo(): TokoharuInfo {
  if (cache) return cache;
  const ruins = scanRuins();
  const cands = outbreakCandidates(8);
  const minLv = Math.max(18, Math.min(...cands.flatMap((c) => c.slots.map((r) => r.min))));
  const riftSet = new Set(TOKOHARU_RIFT_BASE_SPECIES);
  const minBadges = 8;
  const get: Record<string, TokoharuGet[]> = {};
  for (const id of TOKOHARU_DEX) {
    const o = TOKOHARU_OBTAIN[id];
    const list: TokoharuGet[] = [];
    if (riftSet.has(id)) {
      list.push({
        where: 'ミハテ各地（日がわりで 1 か所）', how: 'トコハルの さけめ', lv: `Lv${minLv}〜`,
        note: `あかし ${minBadges}こ か クリアご。その ばしょの であいの ${Math.round(TOKOHARU_RIFT_SHARE * 100)}%。きょうの ばしょは まちの けいじばん`,
      });
    }
    if (o?.method === 'evo_existing' && o.from) {
      const e = SPECIES[o.from]?.evo?.find((x) => x.to === id) as (Record<string, unknown> | undefined);
      const item = typeof e?.item === 'string' ? ITEMS[e.item]?.name ?? e.item : '';
      list.push({ where: 'しんか', how: `${SPECIES[o.from]?.name ?? o.from}に ${item || 'どうぐ'}を つかう`, lv: '', note: 'ミハテのみ' });
    } else if (o?.method === 'evo_tokoharu' && o.from) {
      list.push({ where: 'しんか', how: `${SPECIES[o.from]?.name ?? o.from}から しんか`, lv: '', note: '' });
    }
    for (const r of ruins[id] ?? []) {
      const deep = o?.method === 'ruins_deep';
      list.push({
        where: `うつろいの いせき（${r.ruleName}）`, how: deep ? 'ふかい かいの でんせつ枠' : 'さけめ枠（くさむら）',
        lv: `Lv${r.min}〜`, note: `${r.floor}かい から（クリアご）`,
      });
    }
    get[id] = list;
  }
  for (const id of TSUWAMONO_DEX) {
    get[id] = (ruins[id] ?? []).map((r) => ({
      where: `うつろいの いせき（${r.ruleName}）`, how: 'つわもの枠（くさむら）',
      lv: `Lv${r.min}〜`, note: `${r.floor}かい から（クリアご）。5しゅの うち 1しゅが でる`,
    }));
  }
  for (const id of TSUWAMONO2_DEX) {
    get[id] = (ruins[id] ?? []).map((r) => ({
      where: `うつろいの いせき（${r.ruleName}）`, how: 'つわもの枠（くさむら）',
      lv: `Lv${r.min}〜`, note: `${r.floor}かい から（クリアご）。6しゅの うち 1しゅが でる`,
    }));
  }
  for (const id of NEW_ERA_DEX) {
    get[id] = (ruins[id] ?? []).map((r) => ({
      where: `うつろいの いせき（${r.ruleName}）`, how: 'つわもの新環境枠（くさむら）',
      lv: `Lv${r.min}〜`, note: `${r.floor}かい から（クリアご）。30しゅの うち 1しゅが でる`,
    }));
  }
  cache = {
    ids: [...TOKOHARU_DEX], starters: [...TOKOHARU_STARTERS], get, ruins,
    rift: { share: TOKOHARU_RIFT_SHARE, minBadges, species: [...TOKOHARU_RIFT_BASE_SPECIES], minLv, maps: cands.length },
    tsuwamono: [...TSUWAMONO_DEX, ...TSUWAMONO2_DEX, ...NEW_ERA_DEX],
  };
  return cache;
}
