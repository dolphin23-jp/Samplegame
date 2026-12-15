import { beforeAll, describe, expect, it } from 'vitest';
import { collectWiki, type WikiData } from '../tools/wiki/collect';
import { hasFieldPng } from '../tools/wiki/mapgfx';

// こうりゃく ずかんの ちず（tools/wiki/mapgfx.ts・regions.ts → ui/map.js）に わたす データを しらべる。
// マップや 絵の ファイルを かえて ちずが こわれたら ここが おちる。
describe('こうりゃく ずかんの ちずの データ', () => {
  let d: WikiData;
  beforeAll(async () => {
    d = await collectWiki();
  }, 60_000);

  const sprite = (s: string) => s === 'player' || s === 'npc1' || s.startsWith('mon:') || hasFieldPng(s);

  it('どの マップも 地面の 種類と 絵が きまっている', () => {
    for (const c of d.camps) {
      for (const m of c.maps) {
        const g = m.gx;
        expect(g, m.id).toBeTruthy();
        const chars = new Set(m.rows.join(''));
        for (const ch of chars) expect(g.k[ch] ?? g.d, `${m.id} の 「${ch}」`).toBeTruthy();
        for (const kind of new Set([g.d, ...Object.values(g.k)])) {
          if (kind === 'water' || kind === 'lava' || kind === 'void' || kind === 'wall') continue; // 色と 線で えがく
          expect(kind in g.tex, `${m.id} の ${kind} の 絵`).toBe(true);
        }
        for (const f of Object.values(g.tex)) if (f) expect(hasFieldPng(f), `${m.id}: ${f}.png`).toBe(true);
      }
    }
  });

  it('たてもの・おきもの・ひとの 絵は public/sprites/field に ある', () => {
    for (const c of d.camps) {
      for (const m of c.maps) {
        for (const b of m.gx.bld) {
          if (b.s) expect(hasFieldPng(b.s), `${m.id}: ${b.s}`).toBe(true);
          expect(b.x >= 0 && b.y >= 0 && b.x + b.w <= m.w && b.y + b.h <= m.h, `${m.id}: ${b.s} の いち`).toBe(true);
        }
        for (const [x, y, f] of m.gx.dec) {
          if (f) expect(hasFieldPng(f), `${m.id}: ${f}`).toBe(true);
          expect(x >= 0 && y >= 0 && x < m.w && y < m.h, `${m.id}: (${x},${y})`).toBe(true);
        }
        for (const [x, y, s] of m.gx.chr) {
          expect(sprite(s), `${m.id}: ${s}`).toBe(true);
          expect(x >= 0 && y >= 0 && x < m.w && y < m.h, `${m.id}: ${s} (${x},${y})`).toBe(true);
        }
      }
    }
  });

  it('出口（はし・とびら・ワープ）の 行き先は おなじ ぼうけんの マップ', () => {
    for (const c of d.camps) {
      const ids = new Set(c.maps.map((m) => m.id));
      for (const m of c.maps) {
        for (const e of m.gx.edges) {
          expect(ids.has(e.to), `${m.id} → ${e.to}`).toBe(true);
          const onEdge = { n: e.y === 0, s: e.y === m.h - 1, w: e.x === 0, e: e.x === m.w - 1 }[e.d];
          expect(onEdge, `${m.id} の ${e.d} の はし (${e.x},${e.y})`).toBe(true);
          expect(e.n).toBeGreaterThan(0);
        }
        for (const b of m.gx.bld) if (b.to) expect(ids.has(b.to), `${m.id} の とびら → ${b.to}`).toBe(true);
        for (const w of m.warps) expect(ids.has(w.to), `${m.id} の ワープ → ${w.to}`).toBe(true);
      }
    }
  });

  it('やせいの はんいは マップの 中で、 でる モンスターは ずかんに いる', () => {
    for (const c of d.camps) {
      for (const m of c.maps) {
        for (const z of m.zn) {
          expect(z.x >= 0 && z.y >= 0 && z.x + z.w <= m.w && z.y + z.h <= m.h, `${m.id} の はんい`).toBe(true);
          expect(z.slots.length, m.id).toBeGreaterThan(0);
          for (const s of z.slots) expect(d.species[s.sp], `${m.id}: ${s.sp}`).toBeTruthy();
        }
        for (const s of m.bs) expect(d.species[s.sp], `${m.id}: ${s.sp}`).toBeTruthy();
      }
    }
  });

  it('全体図: どの マップも ひとつの ばしょに はいり、 つながりも ある ばしょを さす', () => {
    for (const c of d.camps) {
      const seen = new Map<string, string>();
      const places = new Set(c.layout.map((p) => p.id));
      for (const p of c.layout) {
        expect(p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1, `${c.id}:${p.id} の いち`).toBe(true);
        expect(p.members).toContain(p.id);
        for (const id of p.members) {
          expect(seen.has(id), `${c.id}:${id} が ${seen.get(id)} と ${p.id} の 両方に ある`).toBe(false);
          seen.set(id, p.id);
        }
        for (const l of p.links) expect(places.has(l), `${c.id}:${p.id} → ${l}`).toBe(true);
        for (const l of p.sea) expect(p.links).toContain(l);
      }
      for (const m of c.maps) expect(seen.has(m.id), `${c.id}:${m.id} が 全体図に ない`).toBe(true);
    }
  });

  it('ちずの 絵は ふだん ゲームの sprites/field を つかう（ひとつの ファイルに まとめるのは build.mjs だけ）', () => {
    expect(d.fieldArt).toEqual({ dir: '../sprites/field/' });
  });
});
