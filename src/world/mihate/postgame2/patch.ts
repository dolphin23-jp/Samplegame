/**
 * ほかの 区域の マップに クリア後の 人・物・入った ときの イベントを 足す しくみ（クリア後 B。docs/v2/STORY.md §5.7）。
 * 区域の ファイルを なおさずに、mihate/index.ts が マップを まとめた あと 1 回だけ あてる（applyMapPatches）。
 *  - objects: マップの さいごに 足す（もとの 配列は かえず、あたらしい 配列に する）
 *  - wrap: 人（npc の id）の 台本を つつむ。つつむ 関数は もとの 台本（text だけの 人は それを いう 台本）を うけとる
 *  - hideIf: 人（npc の id）を この フラグで かくす（もとに hideIf が ある 人には つかえない。クリア後に 町を うつる 人）
 *  - onEnter: もとの 入った ときの イベントの あとに うごかす
 *  - cells: 地形の 文字を 1 マスずつ かえる（もぐれる ふち W を 足す など）。dives・entries は 足す（依頼の のこり。irai/）
 */
import type { DiveDef, MapDef, MapObj, NpcObj, Script } from '../../types';

export interface MapPatch {
  map: string;
  objects?: MapObj[];
  wrap?: Record<string, (orig: Script, obj: NpcObj) => Script>;
  hideIf?: Record<string, string>;
  onEnter?: Script;
  cells?: { x: number; y: number; ch: string }[];
  dives?: DiveDef[];
  entries?: MapDef['entries'];
}

/** 人の もとの 台本（script が なければ text を いう。どちらも なければ なにも しない） */
function originalScript(o: NpcObj): Script {
  if (o.script) return o.script;
  const text = o.text;
  return async (s) => { if (text) await s.say(text); };
}

/** マップの 表に パッチを あてる（同じ マップへの パッチは 書いた 順に かさねる）。知らない マップ・人は エラー */
export function applyMapPatches(maps: readonly MapDef[], patches: readonly MapPatch[]): void {
  const byId = new Map(maps.map((m) => [m.id, m]));
  for (const p of patches) {
    const def = byId.get(p.map);
    if (!def) throw new Error(`パッチの マップ ${p.map} が ない`);
    let objects = [...(def.objects ?? [])];
    for (const [id, wrap] of Object.entries(p.wrap ?? {})) {
      const i = objects.findIndex((o) => o.kind === 'npc' && o.id === id);
      if (i < 0) throw new Error(`パッチの 人 ${p.map}/${id} が ない`);
      const o = objects[i] as NpcObj;
      const script = wrap(originalScript(o), o);
      objects[i] = { ...o, script };
    }
    for (const [id, flag] of Object.entries(p.hideIf ?? {})) {
      const i = objects.findIndex((o) => o.kind === 'npc' && o.id === id);
      if (i < 0) throw new Error(`パッチの 人 ${p.map}/${id} が ない`);
      if (objects[i].hideIf) throw new Error(`パッチの 人 ${p.map}/${id} には もう hideIf が ある`);
      objects[i] = { ...objects[i], hideIf: flag };
    }
    if (p.objects?.length) objects = [...objects, ...p.objects];
    def.objects = objects;
    for (const c of p.cells ?? []) {
      const row = def.rows[c.y];
      if (row === undefined || c.x < 0 || c.x >= row.length || c.ch.length !== 1) throw new Error(`パッチの マス ${p.map} (${c.x},${c.y}) が ない`);
      def.rows = def.rows.map((r, y) => (y === c.y ? r.slice(0, c.x) + c.ch + r.slice(c.x + 1) : r));
    }
    if (p.dives?.length) def.dives = [...(def.dives ?? []), ...p.dives];
    if (p.entries) def.entries = { ...(def.entries ?? {}), ...p.entries };
    if (p.onEnter) {
      const before = def.onEnter;
      const after = p.onEnter;
      def.onEnter = before ? async (s) => { await before(s); await after(s); } : after;
    }
  }
}
