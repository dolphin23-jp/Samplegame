/**
 * マップの しかけの こたえを データから つくる（攻略ページ用）。
 *  - まよい霧・ながれずな（FogDef）: 正しい 道の 向きの 並び
 *  - かぜみち・はやせ（WindDef）: 時間帯ごとの 向き
 *  - うきいわ（UkiiwaDef）: 時間帯ごとの 流れ
 *  - 上昇気流（UpdraftDef）: ふく 時間・天気・フラグ
 *  - 光の すじ（BeamDef）: かがみの 向きの くみあわせを ぜんぶ ためして とどく もの
 *  - 潮（TideDef）: フラグで 水位の かわる 池・水門
 *  - こおりの 床: ice.ts の iceSolve で 手で きめた 入口から 出口・人の まえ までの すべりかた（iceRoute。しかけの ページ用）
 * どれも ゲームの きまり（src/game/*.ts）を そのまま つかうので、マップを なおせば こたえも かわる。
 */
import { traceBeam } from '../../src/game/beam';
import { fogRoute } from '../../src/game/fog';
import { iceSolve, slideFrom, type IceGrid } from '../../src/game/ice';
import { tideOverrides } from '../../src/game/tide';
import { UKIIWA_FLOW } from '../../src/game/ukiiwa';
import { TIME_NAME } from '../../src/game/clock';
import { WEATHER_NAME } from '../../src/game/weather';
import { parseMap, present, staticBlocked, tileAt } from '../../src/overworld/map';
import { RIDE_ONLY, SOLID, SURF, T } from '../../src/overworld/tiles';
import type { Facing } from '../../src/save/save';
import type { EnvCond } from '../../src/game/weather';
import type { MapDef } from '../../src/world/types';

const DIR: Record<string, string> = { u: 'うえ', d: 'した', l: 'ひだり', r: 'みぎ', up: 'うえ', down: 'した', left: 'ひだり', right: 'みぎ' };
const ARROW: Record<string, string> = { u: '↑', d: '↓', l: '←', r: '→', up: '↑', down: '↓', left: '←', right: '→' };
const TIME_JA: Record<string, string> = { ...TIME_NAME };
const WEATHER_JA: Record<string, string> = { ...WEATHER_NAME };

/** 'uuulll' → [['u',3],['l',3]] */
export function runs(seq: readonly string[]): [string, number][] {
  const out: [string, number][] = [];
  for (const c of seq) {
    const last = out.at(-1);
    if (last && last[0] === c) last[1]++;
    else out.push([c, 1]);
  }
  return out;
}

export function runsText(seq: readonly string[], unit = 'マス'): string {
  return runs(seq).map(([c, n]) => `${ARROW[c]}${DIR[c]}${n > 1 || unit === 'マス' ? ` ${n}${unit}` : ''}`).join(' → ');
}

function envText(w?: EnvCond): string {
  if (!w) return '';
  return [w.time?.map((t) => TIME_JA[t]).join('・'), w.weather?.map((t) => WEATHER_JA[t] ?? t).join('・')].filter(Boolean).join(' ');
}

export interface AutoPuzzle {
  map: string;
  kind: 'fog' | 'wind' | 'ukiiwa' | 'updraft' | 'beam' | 'tide' | 'ice' | 'glide' | 'dive' | 'gate';
  /** みじかい まとめ（こたえ） */
  text: string;
  /** 地図に 描く 道（マス） */
  path?: [number, number][];
  /** 地図に 描く 四角 */
  rect?: { x: number; y: number; w: number; h: number };
  /** 地図に 描く 点 */
  dots?: [number, number][];
  cond?: string;
}

function solveFogs(def: MapDef, out: AutoPuzzle[]) {
  for (const f of def.fogs ?? []) {
    const path = fogRoute(f);
    const seq = [...f.route].filter((c) => 'udlr'.includes(c));
    const cond = [envText(f.when) && `${envText(f.when)}だけ`, f.showIf && `（${f.showIf} の あと）`, f.hideIf && `（${f.hideIf} まで）`].filter(Boolean).join(' ');
    out.push({
      map: def.id, kind: 'fog', path, rect: { x: f.x, y: f.y, w: f.w, h: f.h },
      text: seq.length
        ? `${f.look === 'sand' ? 'ながれずな' : 'まよいぎり'}: いりぐち（${f.start.x},${f.start.y}）から ${runsText(seq)}${f.slack ? `（みちの まわり ${f.slack}マスまでは だいじょうぶ）` : ''}。まよったら（${f.back.x},${f.back.y}）へ もどされる。${f.needle ? 'はりばこの はりが みちの さきを さす。' : ''}`
        : `${f.look === 'sand' ? 'ながれずな' : 'まよいぎり'}: ぬける みちが ない きり（はいると （${f.back.x},${f.back.y}）へ もどされる）。ものがたりが すすむと かわる。`,
      ...(cond ? { cond } : {}),
    });
  }
}

function solveWinds(def: MapDef, out: AutoPuzzle[]) {
  for (const w of def.winds ?? []) {
    const by = Object.entries(w.dir).map(([t, d]) => `${TIME_JA[t]} ${ARROW[d!]}${DIR[d!]}`).join('、');
    const none = Object.keys(TIME_JA).filter((t) => !(t in w.dir)).map((t) => TIME_JA[t]);
    out.push({
      map: def.id, kind: 'wind', rect: { x: w.x, y: w.y, w: w.w, h: w.h },
      dots: (w.stops ?? []).map((s) => [s.x, s.y]),
      text: `${w.water ? 'はやせ（うきぐで はいると ながされる）' : 'かぜみち（のると はこばれる）'}: ${by}${none.length ? `。${none.join('・')}は ${w.water ? 'ながれが ない' : 'かぜが ない（ふつうに あるける）'}` : ''}${w.stops?.length ? `。はなの わ（${w.stops.length}か所）で とまる` : ''}`,
      ...(w.showIf || w.hideIf ? { cond: [w.showIf && `${w.showIf} の あと`, w.hideIf && `${w.hideIf} まで`].filter(Boolean).join('・') } : {}),
    });
  }
}

function solveUkiiwa(def: MapDef, out: AutoPuzzle[]) {
  for (const u of def.ukiiwa ?? []) {
    const flow = u.flow ?? UKIIWA_FLOW;
    const by = Object.entries(flow).map(([t, d]) => `${TIME_JA[t]}は ${d === 'east' ? 'ひがし（→）' : 'にし（←）'}へ`).join('、');
    out.push({
      map: def.id, kind: 'ukiiwa', path: [[u.x0, u.y], [u.x1, u.y]],
      text: `うきいわ（${u.x0},${u.y}）⇔（${u.x1},${u.y}）: ${by} ながれる。ながれて くる がわの のりばから ながれの むきへ あるくと のれる。それ いがいの じかんは とまっていて のれない`,
    });
  }
}

function solveUpdrafts(def: MapDef, out: AutoPuzzle[]) {
  for (const u of def.updrafts ?? []) {
    const cond = [envText(u.when), u.flag ? `フラグ ${u.flag} の あと` : ''].filter(Boolean).join('・');
    out.push({ map: def.id, kind: 'updraft', rect: { x: u.x, y: u.y, w: u.w, h: u.h }, text: `じょうしょうきりゅう: かっくうの みちすじが とおると ${u.lift}マス さきまで のびる${cond ? `（${cond}だけ ふく）` : '（いつも ふく）'}`, ...(cond ? { cond } : {}) });
  }
  for (const g of def.glides ?? []) {
    out.push({ map: def.id, kind: 'glide', path: [[g.x, g.y], [g.tx, g.ty]], text: `とびだしだい（${g.x},${g.y}）: ${DIR[g.facing]}を むいて しらべる → （${g.tx},${g.ty}）へ（かざうけの ほ）` });
  }
}

function solveBeams(def: MapDef, out: AutoPuzzle[]) {
  const beams = def.darkness?.beams ?? [];
  if (!beams.length) return;
  const m = parseMap(def);
  const wall = (x: number, y: number) => x < 0 || y < 0 || x >= m.w || y >= m.h || SOLID.has(tileAt(m, x, y));
  for (const b of beams) {
    const flags = [...new Set(b.mirrors.filter((x) => !x.fixed && x.flag).map((x) => x.flag!))];
    let best: Record<string, boolean> | null = null;
    let bestN = 99;
    for (let n = 0; n < 1 << flags.length; n++) {
      const f = Object.fromEntries(flags.map((k, i) => [k, !!(n & (1 << i))]));
      const on = flags.filter((k) => f[k]).length;
      if (on >= bestN) continue;
      if (traceBeam(b, f, wall).hit) { best = f; bestN = on; }
    }
    const mirrors = b.mirrors.filter((x) => !x.fixed && x.flag);
    const turn = best ? mirrors.filter((x) => best![x.flag!]) : [];
    const tr = best ? traceBeam(b, best, wall) : null;
    out.push({
      map: def.id, kind: 'beam', path: tr?.cells.map((c) => [c.x, c.y] as [number, number]), dots: turn.map((x) => [x.x, x.y]),
      text: best
        ? `ひかりの すじ: かがみの けっしょう ${mirrors.length}こ の うち、${turn.map((x) => `（${x.x},${x.y}）`).join('と ')} の ${turn.length}こ だけ むきを かえる（ほかは はじめの むきの まま）と、（${b.target.x},${b.target.y}）に とどく`
        : 'ひかりの すじ: こたえが みつからなかった（しらべなおし）',
    });
  }
}

function solveTides(def: MapDef, out: AutoPuzzle[]) {
  const t = def.tides;
  if (!t) return;
  const basins = (t.basins ?? []).filter((b) => b.flag);
  for (const b of basins) {
    const lv = { low: 'ひきしお（どろ）', high: 'みちしお（みず）', dry: 'ひあがる', tide: 'うみの しおの まま' } as Record<string, string>;
    out.push({ map: def.id, kind: 'tide', rect: { x: b.x, y: b.y, w: b.w, h: b.h }, text: `すいい: ふだんは ${lv[b.level ?? 'tide']}、フラグ ${b.flag} が たつと ${lv[b.flagLevel ?? 'tide']}` });
  }
}

/** こおりの 床の 道を さがす ときの 指定（手で 書く しかけの ページから） */
export interface IceSpec {
  /** たつ ところ */
  from: [number, number];
  /** つく ところ */
  to: [number, number];
  /** to の となりで よい（人・いし・道具の まえ） */
  near?: boolean;
  /** 立って いる フラグ（人が いる・いない が かわる） */
  flags?: string[];
  /** うすい こおりが こおって いる（よる・あさ） */
  frozen?: boolean;
  /** うきぐで 水を わたれる */
  surf?: boolean;
  /** ここで とまる 手は つかわない（つり穴など） */
  avoid?: [number, number][];
}

/** こおりの 床: from から to へ すべる 手（いちばん 短い もの）。ゲームの ice.ts の きまりの まま */
export function iceRoute(def: MapDef, spec: IceSpec): { dirs: Facing[]; path: [number, number][]; text: string } | null {
  const m = parseMap(def);
  const flags = Object.fromEntries((spec.flags ?? []).map((f) => [f, true]));
  const over = def.tides ? tideOverrides(def.tides, m.w, m.h, 'high', flags, !!spec.frozen) : new Map<number, number>();
  const people = new Set<number>();
  const triggers = new Set<number>();
  for (const ob of def.objects ?? []) {
    if (!present(ob, flags)) continue;
    if (ob.kind === 'npc' || ob.kind === 'trainer') people.add(ob.y * m.w + ob.x);
    if (ob.kind === 'trigger') for (let dy = 0; dy < (ob.h ?? 1); dy++) for (let dx = 0; dx < (ob.w ?? 1); dx++) triggers.add((ob.y + dy) * m.w + ob.x + dx);
  }
  const outOf = (x: number, y: number) => x < 0 || y < 0 || x >= m.w || y >= m.h;
  const tile = (x: number, y: number) => (outOf(x, y) ? T.WALL : over.get(y * m.w + x) ?? tileAt(m, x, y));
  const g: IceGrid = {
    tile,
    blocked: (x, y) => {
      if (outOf(x, y)) return true;
      const t = tile(x, y);
      return staticBlocked(m, x, y, flags, true) || people.has(y * m.w + x)
        || (SURF.has(t) ? !spec.surf : RIDE_ONLY.has(t) ? true : SOLID.has(t));
    },
    trigger: (x, y) => triggers.has(y * m.w + x),
  };
  const avoid = new Set((spec.avoid ?? []).map(([x, y]) => y * m.w + x));
  const [tx, ty] = spec.to;
  const goal = spec.near ? (x: number, y: number) => Math.abs(x - tx) + Math.abs(y - ty) === 1 : (x: number, y: number) => x === tx && y === ty;
  const dirs = iceSolve(g, { x: spec.from[0], y: spec.from[1] }, goal, m.w, (x, y) => avoid.has(y * m.w + x));
  if (!dirs) return null;
  const path: [number, number][] = [spec.from];
  let [x, y] = spec.from;
  for (const d of dirs) {
    const r = slideFrom(g, x, y, d);
    if (!r) break;
    [x, y] = [r.x, r.y];
    path.push([x, y]);
  }
  return { dirs, path, text: `（${spec.from[0]},${spec.from[1]}）から ${runsText(dirs, 'かい')} → （${x},${y}）（${dirs.length}て）` };
}

export function solvePuzzles(maps: readonly MapDef[]): AutoPuzzle[] {
  const out: AutoPuzzle[] = [];
  for (const def of maps) {
    solveFogs(def, out);
    solveWinds(def, out);
    solveUkiiwa(def, out);
    solveUpdrafts(def, out);
    solveBeams(def, out);
    solveTides(def, out);
  }
  return out;
}
