/**
 * ゲーム全体の点検（すべての章がそろってから通る）。
 * - 最初の 3 匹と伝説以外の「たね」の種族は、どこかの出現表・シンボル・もらえるイベントで手に入る
 * - 伝説はシンボルかイベントで会える
 * - 進化に使う道具は、どこかで手に入る（落ちている・店・もらえる）
 * イベントでもらう種族や道具は、マップのファイルに書かれた文字列から探す。
 * 章を作っている途中は WORLD_PARTIAL=1 で飛ばせる。
 * 体験版（ソラツギ）の 点検は 体験版の 150 種（SPECIES_LIST）だけ。本編（ミハテ）の 種族は
 * ミハテの 区域が ぜんぶ そろってから（MIHATE_COMPLETE）、ミハテ図鑑の 種族だけを ミハテの マップで しらべる（下の describe）。
 */
import { describe, expect, it } from 'vitest';
import { SPECIES, SPECIES_LIST } from '../src/data/species';
import { allEncounters } from '../src/world/encounters';
import { CAMPAIGNS, MIHATE_COMPLETE } from '../src/world';
import { ALL_MAPS } from '../src/world/maps';
import { STARTERS } from '../src/world/story';
import { FOSSIL_SPECIES, RUINS_ONLY } from '../src/game/utsuroi';

const files = import.meta.glob('../src/world/maps/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const source = Object.values(files).join('\n');
const literals = new Set([...source.matchAll(/['"`]([a-z0-9_]+)['"`]/g)].map((m) => m[1]));

const wild = new Set<string>();
for (const def of ALL_MAPS) {
  for (const enc of allEncounters(def)) for (const table of Object.values(enc)) for (const s of table ?? []) wild.add(s.species);
  for (const o of def.objects ?? []) if (o.kind === 'symbol') wild.add(o.species);
}
const obtainable = (id: string) => wild.has(id) || literals.has(id) || STARTERS.includes(id);

describe.skipIf(!!import.meta.env.WORLD_PARTIAL)('ゲーム全体', () => {
  it('最初の 3 匹が決まっている', () => {
    for (const id of STARTERS) expect(SPECIES_LIST.some((s) => s.id === id), `STARTERS に ${id || '(空)'}`).toBe(true);
  });

  it('たねの種族はすべて手に入る', () => {
    const missing = SPECIES_LIST.filter((s) => !s.prevo && !obtainable(s.id)).map((s) => `${s.num} ${s.id}(${s.habitat.join('/')})`);
    expect(missing, `手に入らない たね: ${missing.join(', ')}`).toEqual([]);
  });

  it('伝説に会える', () => {
    const missing = SPECIES_LIST.filter((s) => s.rarity === 'special' && !s.prevo && !obtainable(s.id)).map((s) => s.id);
    expect(missing).toEqual([]);
  });

  it('進化の道具が手に入る', () => {
    const items = new Set<string>();
    for (const s of SPECIES_LIST) for (const e of s.evo ?? []) if ('item' in e) items.add(e.item);
    const missing = [...items].filter((i) => !literals.has(i));
    expect(missing, `手に入らない 進化の道具: ${missing.join(', ')}`).toEqual([]);
  });
});

// ------------------------------------------------------------ 本編（ミハテ）
const mihate = CAMPAIGNS.mihate;
const mihateFiles = import.meta.glob('../src/world/mihate/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const mihateLiterals = new Set([...Object.values(mihateFiles).join('\n').matchAll(/['"`]([a-z0-9_]+)['"`]/g)].map((m) => m[1]));
const mihateWild = new Set<string>();
for (const def of mihate.maps) {
  for (const table of Object.values(def.encounters ?? {})) for (const s of table ?? []) mihateWild.add(s.species);
  for (const o of def.objects ?? []) if (o.kind === 'symbol') mihateWild.add(o.species);
}
// うつろいの いせき（階は id から 作る マップ）: 遺跡だけの 野生と、かせきの 復元（game/utsuroi.ts）
for (const id of [...RUINS_ONLY, ...Object.values(FOSSIL_SPECIES)]) mihateWild.add(id);
/** ミハテの 最初の 3 匹（docs/v2/MONSTERS.md §2） */
const MIHATE_STARTERS = ['mebaku', 'hikoro', 'hariko'];

// ミハテの 区域が ぜんぶ そろってから（MIHATE_COMPLETE）しらべる
describe.skipIf(!!import.meta.env.WORLD_PARTIAL || mihate.maps.length === 0 || !MIHATE_COMPLETE)('ミハテ（本編。区域が ぜんぶ そろってから）', () => {
  it('ミハテ図鑑の たねの 種族は ミハテの マップで 手に入る', () => {
    const missing = mihate.dexOrder.map((id) => SPECIES[id])
      .filter((s) => s && !s.prevo && !mihateWild.has(s.id) && !mihateLiterals.has(s.id) && !MIHATE_STARTERS.includes(s.id))
      .map((s) => s.id);
    expect(missing, `ミハテで 手に入らない たね: ${missing.join(', ')}`).toEqual([]);
  });
});
