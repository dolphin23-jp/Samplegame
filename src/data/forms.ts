/**
 * 種族の 姿（SpeciesData.forms）の データの 側（docs/v2/MONSTERS.md §8.5）。
 * - Monster.formKey が 姿の key。省略・1 つめの 姿は ふだんの 姿（種族の データ そのまま）
 * - 姿ごとに タイプ・種族値・特性・絵が かわる（ない ものは 種族の まま）
 * - 姿を きめる 処理（フィールドの 天気・潮）は game/forms.ts
 */
import type { SpeciesData, SpeciesForm } from './schema';
import { SPECIES } from './species';

/** 種族の 姿（key で さがす。ない・ふだんの 姿は undefined） */
export function formOf(s: SpeciesData, key: string | undefined): SpeciesForm | undefined {
  if (!key || !s.forms?.length) return undefined;
  const i = s.forms.findIndex((f) => f.key === key);
  return i > 0 ? s.forms[i] : undefined;
}

const merged = new Map<string, SpeciesData>();

/** 姿を あてた 種族の データ（タイプ・種族値・特性を 姿の ものに。ふだんの 姿は もとの データ） */
export function withForm(s: SpeciesData, key: string | undefined): SpeciesData {
  const f = formOf(s, key);
  if (!f) return s;
  const k = `${s.id}:${f.key}`;
  let m = merged.get(k);
  if (!m) {
    m = { ...s, types: f.types ?? s.types, base: f.base ?? s.base, ...(f.ability ? { abilities: [f.ability] } : {}) };
    merged.set(k, m);
  }
  return m;
}

/** 絵の id（姿に 絵が あれば その id。なければ 種族の id） */
export function spriteIdOf(species: string, key?: string): string {
  const s = SPECIES[species];
  return (s && formOf(s, key)?.sprite) || species;
}

/** タマゴの 絵の id（game/sprites.ts が コードで 描く。docs/v2/FEATURES.md §7） */
export const EGG_SPRITE = 'egg';

/** その モンスターの 絵の id（手持ち・ボックス・つれあるき・戦闘の 絵。タマゴは EGG_SPRITE） */
export function spriteOf(m: { species: string; formKey?: string; egg?: unknown }): string {
  if (m.egg) return EGG_SPRITE;
  return m.formKey ? spriteIdOf(m.species, m.formKey) : m.species;
}

/** 姿の 絵（種族の 絵とは べつの id の もの）。サイズと 絵を 作る ツールが つかう */
export interface FormSprite {
  /** 絵の id（public/sprites/monsters/<id>_front.png） */
  id: string;
  species: string;
  key: string;
  name: string;
  /** 絵の ちがい（英語） */
  art: string;
}

export const FORM_SPRITES: FormSprite[] = Object.values(SPECIES).flatMap((s) => (s.forms ?? [])
  .filter((f): f is SpeciesForm & { key: string; sprite: string } => !!f.key && !!f.sprite)
  .map((f) => ({ id: f.sprite, species: s.id, key: f.key, name: f.name, art: f.art ?? '' })));
