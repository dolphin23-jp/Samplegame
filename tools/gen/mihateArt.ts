/**
 * 本編（ミハテ）の 新しい 種族の 絵を 作る ための 種族の 一覧（tools/gen/monster_art.py が 読む JSON の もと）。
 *   node tools/dev/tsrun.mjs tools/gen/mihateArt.ts MIHATE_ART tmp/mihate_species.json
 * - 種族（speciesMihate.ts）は そのまま（進化の 系統ごとに 1 枚）
 * - 姿の 絵（data/forms.ts の FORM_SPRITES）は 種族の ふりを した 項目に する。formsOf が ある 項目は
 *   「同じ 種族の 姿ちがい」の 1 枚に なる（monster_art.py の prompt_for）。
 *   シオマチ: ふだん＋ひきしお の 1 枚。ヒツジグモ: ふだん＋ひざかり＋こさめ と すなぼこり＋ゆきもよい＋あさぎり の 2 枚
 */
import { FORM_SPRITES } from '../../src/data/forms';
import type { SpeciesData } from '../../src/data/schema';
import { SPECIES } from '../../src/data/species';
import { MIHATE_SPECIES_LIST } from '../../src/data/speciesMihate';

interface ArtEntry extends Partial<SpeciesData> {
  id: string;
  num: number;
  types: SpeciesData['types'];
  dex: SpeciesData['dex'];
  art: string;
  habitat: SpeciesData['habitat'];
  /** 姿ちがいの 1 枚: もとの 種族の id と、この 絵の 姿の 名前（英字の key。絵に 文字が 出ないように）・ちがい */
  formsOf?: string;
  formName?: string;
  formArt?: string;
  /** 体験版の 種族から 進化する 種族: 進化前の 絵の 説明（色と 特徴を 引きつぐ。monster_art.py の prompt_for） */
  prevoArt?: string;
}

function entries(): ArtEntry[] {
  const out: ArtEntry[] = [];
  // 姿の ある 種族は 姿の 絵と ならべる（1 枚に 3 つまで）
  const groups = new Map<string, string[][]>();
  for (const s of MIHATE_SPECIES_LIST) {
    const fs = FORM_SPRITES.filter((f) => f.species === s.id).map((f) => f.id);
    if (!fs.length) continue;
    const all = [s.id, ...fs];
    const g: string[][] = [];
    for (let i = 0; i < all.length; i += 3) g.push(all.slice(i, i + 3));
    groups.set(s.id, g);
  }
  const grouped = new Map<string, { prev?: string; next?: string }>();
  for (const g of groups.values()) {
    for (const ids of g) ids.forEach((id, i) => grouped.set(id, { prev: ids[i - 1], next: ids[i + 1] }));
  }
  for (const s of MIHATE_SPECIES_LIST) {
    const link = grouped.get(s.id);
    const e: ArtEntry = {
      id: s.id, num: s.num, types: s.types, dex: s.dex, art: s.art, habitat: s.habitat,
      evo: s.evo, prevo: s.prevo, regionalOf: s.regionalOf,
    };
    const pre = s.prevo ? SPECIES[s.prevo] : undefined;
    if (pre && pre.num <= 150 && !pre.regionalOf) e.prevoArt = pre.art;
    if (link) {
      e.formsOf = s.id;
      e.formName = `${s.forms?.[0]?.key ?? 'default'} form (default)`;
      e.formArt = 'the default form exactly as described';
      e.evo = link.next ? [{ to: link.next, level: 2 }] : undefined;
      e.prevo = undefined;
    }
    out.push(e);
  }
  for (const f of FORM_SPRITES) {
    const s = SPECIES[f.species];
    const link = grouped.get(f.id) ?? {};
    const form = s.forms?.find((x) => x.key === f.key);
    out.push({
      id: f.id, num: s.num, types: form?.types ?? s.types, dex: s.dex, art: s.art, habitat: s.habitat,
      formsOf: s.id, formName: `${f.key} form`, formArt: f.art,
      evo: link.next ? [{ to: link.next, level: 2 }] : undefined, prevo: link.prev,
    });
  }
  return out;
}

export const MIHATE_ART = entries();
