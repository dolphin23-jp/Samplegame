/**
 * 技の演出（src/battle/fx/）の点検。
 * - manifest.json と 素材の絵（public/sprites/fx/）と FX_FAMILIES が そろっている
 * - すべての技が レシピに なり、レシピが使う素材が（どのタイプの色・素材に 置きかわっても）manifest に ある
 * - 攻撃技のレシピには 当たり（impact）と 手ごたえ（feel）が ある
 * - 決め技（SIGNATURE）は その種族が 覚える技で、強さ 2 に なる
 */
import { describe, expect, it } from 'vitest';
import { learnsetOf } from '../src/data/learnsets';
import { MOVE_LIST, MOVES } from '../src/data/moves';
import { SPECIES } from '../src/data/species';
import { TYPES } from '../src/data/types';
import { FX_FAMILIES, type FxFamily } from '../src/battle/fx/assets';
import { FX_COLORS } from '../src/battle/fx/colors';
import { moveFx, paramsOf, recipeOf, SIGNATURE, tierOf, type FxParams } from '../src/battle/fx/moveFx';
import { BIG_CAST, CUES, RECIPES, SIG_IMPACT, SIG_INTRO, UNPARK, type FxOp, type Recipe } from '../src/battle/fx/recipes';

const raw = import.meta.glob('../public/sprites/fx/manifest.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const MANIFEST = JSON.parse(Object.values(raw)[0]) as Record<string, { frame: number; frames: number; fps: number; blend: string; anchor: string; tint: boolean }>;
const files = import.meta.glob('../public/sprites/fx/*.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
const PNG = new Map(Object.entries(files).map(([k, v]) => [k.split('/').pop()!, v]));

function pngSize(name: string): { w: number; h: number } | null {
  const url = PNG.get(name);
  if (!url) return null;
  const b = atob(url.slice(url.indexOf(',') + 1, url.indexOf(',') + 1 + 44));
  const u32 = (i: number) => ((b.charCodeAt(i) << 24) | (b.charCodeAt(i + 1) << 16) | (b.charCodeAt(i + 2) << 8) | b.charCodeAt(i + 3)) >>> 0;
  return { w: u32(16), h: u32(20) };
}

/** 命令が使う素材（'$' は params で 置きかえる） */
function famsOf(ops: readonly FxOp[], params: FxParams): FxFamily[] {
  const out: FxFamily[] = [];
  for (const op of ops) {
    if (op.op === 'sprite') out.push(op.fam.startsWith('$') ? params[op.fam as keyof FxParams] : (op.fam as FxFamily));
    else if (op.op === 'beam') out.push('beam');
  }
  return out;
}

const ALL_RECIPES = Object.entries(RECIPES) as [string, Recipe][];

describe('演出の素材', () => {
  it('FX_FAMILIES と manifest.json が そろっている', () => {
    expect([...FX_FAMILIES].sort()).toEqual(Object.keys(MANIFEST).sort());
  });

  it('素材の絵が あり、大きさが manifest どおり', () => {
    for (const f of FX_FAMILIES) {
      const d = MANIFEST[f];
      const size = pngSize(`${f}.png`);
      expect(size, f).not.toBeNull();
      expect(size, f).toEqual({ w: d.frame * d.frames, h: d.frame });
    }
  });

  it('タイプの色が 18 タイプぶん ある', () => {
    for (const t of TYPES) expect(FX_COLORS[t], t).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe('技 → レシピ', () => {
  it('すべての技が レシピに なる', () => {
    for (const mv of MOVE_LIST) expect(RECIPES, mv.id).toHaveProperty(recipeOf(mv));
  });

  it('30 ほどの 型を つかいわける', () => {
    const used = new Set(MOVE_LIST.map((mv) => recipeOf(mv)));
    expect(used.size).toBeGreaterThanOrEqual(30);
  });

  it('攻撃技の レシピには 当たりと 手ごたえが ある（連続技の 2 発目からも）', () => {
    for (const mv of MOVE_LIST) {
      if (mv.cat === 'status') continue;
      const rec: Recipe = RECIPES[recipeOf(mv)];
      expect(rec.impact, mv.id).toBeDefined();
      for (const hit of [0, 1]) {
        const ok = rec.impact!.some((o) => o.op === 'feel' && (!o.hit || (o.hit === 'first') === (hit === 0)));
        expect(ok, `${mv.id} hit ${hit}`).toBe(true);
      }
    }
  });

  it('レシピが つかう素材は どのタイプでも manifest に ある', () => {
    const extra: FxOp[] = [...SIG_INTRO, ...SIG_IMPACT, ...BIG_CAST, ...UNPARK.drop, ...UNPARK.emerge, ...Object.values(CUES).flat()];
    for (const mv of MOVE_LIST) {
      for (const t of TYPES) {
        const params = paramsOf(mv, t);
        const rec: Recipe = RECIPES[recipeOf(mv)];
        for (const f of famsOf([...rec.cast, ...(rec.impact ?? []), ...extra], params)) {
          expect(MANIFEST, `${mv.id}/${t}: ${f}`).toHaveProperty(f);
        }
      }
    }
    // ためる技の 1 ターン目なども
    for (const [id, rec] of ALL_RECIPES) {
      for (const f of famsOf([...rec.cast, ...(rec.impact ?? [])], paramsOf(MOVES.taiatari ?? MOVE_LIST[0]))) expect(MANIFEST, `${id}: ${f}`).toHaveProperty(f);
    }
  });

  it('時間の 順と 終わりが おかしくない', () => {
    for (const [id, rec] of ALL_RECIPES) {
      for (const op of [...rec.cast, ...(rec.impact ?? [])]) {
        expect(op.at, id).toBeGreaterThanOrEqual(0);
        if (op.op === 'sprite' && op.range) expect(op.range[1], `${id} ${op.fam}`).toBeLessThan(10);
      }
    }
  });
});

describe('決め技・強さ', () => {
  it('決め技は その種族が 覚える技で、強さ 2', () => {
    for (const [sp, move] of Object.entries(SIGNATURE)) {
      const s = SPECIES[sp];
      expect(s, sp).toBeDefined();
      expect(MOVES[move], move).toBeDefined();
      expect(learnsetOf(s).map(([, m]) => m), `${sp} ${move}`).toContain(move);
      expect(moveFx(MOVES[move], sp).tier).toBe(2);
    }
  });

  it('威力 100 以上は 強い技、ほかの種族の 決め技は ふつうの 強さ', () => {
    for (const mv of MOVE_LIST) {
      const t = tierOf(mv, 'ponha');
      if (mv.power >= 100) expect(t, mv.id).toBe(1);
      else if (mv.special !== 'explosion' && mv.special !== 'eruption') expect(t, mv.id).toBe(0);
    }
  });
});
