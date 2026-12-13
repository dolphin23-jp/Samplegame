/**
 * 開発用の 大きな マップ（160×160 マス）。地面を かたまりごとに 焼く しくみ（overworld/ground.ts）の 重さを はかる ため。
 * 草・草むら・道・川（ふかみ・はし）・みずうみと すなはま・海・木・崖と だんさ・岩・村・人や 置き物を たくさん。
 *
 * 体験版の 世界には 入れない（ALL_MAPS・MAP_IDS の 外。点検・図鑑・とべる 町・行き来の 点検にも 出ない）。
 * 開発サーバーの ときだけ main.ts が window.__devBigMap() を 出す（tools/dev/bigmapshot.mjs も これを 使う）。
 * 形は 乱数の たねで きまるので、いつ 作っても 同じ。
 */
import type { Game } from '../engine/scene';
import type { FieldScene } from '../overworld/field';
import { addDevMap } from '../world/maps';
import type { EncSlot, MapDef, MapObj } from '../world/types';

export const BIG_MAP_ID = 'dev_bigmap';

/** たねから きまる 乱数（0〜1） */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GRASS_A: EncSlot[] = [
  { species: 'chunpi', min: 10, max: 13, weight: 40 },
  { species: 'kororin', min: 10, max: 13, weight: 30 },
  { species: 'kamakko', min: 10, max: 13, weight: 30 },
];
const GRASS_B: EncSlot[] = [
  { species: 'karasuke', min: 12, max: 15, weight: 40 },
  { species: 'komaneki', min: 12, max: 15, weight: 35 },
  { species: 'henoheno', min: 13, max: 15, weight: 25 },
];
const GRASS_C: EncSlot[] = [
  { species: 'birisuzume', min: 14, max: 17, weight: 50 },
  { species: 'yakkodako', min: 14, max: 17, weight: 50 },
];
const WATER: EncSlot[] = [
  { species: 'numapyon', min: 16, max: 22, weight: 50 },
  { species: 'sansho', min: 16, max: 22, weight: 30 },
  { species: 'mizusashi', min: 18, max: 22, weight: 20 },
];

/** 大きな マップを 作る（n は 一辺の マス数。64 以上） */
export function makeBigMap(n = 160, seed = 20261213): MapDef {
  const r = rng(seed);
  const g: string[][] = Array.from({ length: n }, () => Array<string>(n).fill('.'));
  const inMap = (x: number, y: number) => x >= 0 && y >= 0 && x < n && y < n;
  const set = (x: number, y: number, c: string) => { if (inMap(x, y)) g[y][x] = c; };
  const at = (x: number, y: number) => (inMap(x, y) ? g[y][x] : 'T');
  /** でこぼこの ある 丸（cx, cy, 半径 rx, ry）の 中を ぬる */
  const blob = (cx: number, cy: number, rx: number, ry: number, fn: (x: number, y: number, d: number) => void) => {
    const wob = [r(), r(), r()].map((v) => v * Math.PI * 2);
    for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) {
      for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
        if (!inMap(x, y)) continue;
        const a = Math.atan2(y - cy, x - cx);
        const k = 1 + 0.18 * Math.sin(a * 3 + wob[0]) + 0.1 * Math.sin(a * 5 + wob[1]) + 0.06 * Math.sin(a * 7 + wob[2]);
        const d = Math.hypot((x - cx) / rx, (y - cy) / ry) / k;
        if (d <= 1) fn(x, y, d);
      }
    }
  };
  const S = n / 160; // 大きさに あわせて 置く 場所を のばす

  // 草の 色ちがい・花
  for (let i = 0; i < 40 * S * S; i++) blob(r() * n, r() * n, 3 + r() * 6, 3 + r() * 5, (x, y) => set(x, y, ','));
  for (let i = 0; i < 260 * S * S; i++) set(Math.floor(r() * n), Math.floor(r() * n), '*');

  // 森（北は 針葉樹）
  for (let i = 0; i < 26 * S * S; i++) {
    const cx = r() * n;
    const cy = r() * n;
    const c = cy < n * 0.3 ? 'P' : 'T';
    blob(cx, cy, 3 + r() * 7, 3 + r() * 6, (x, y) => set(x, y, c));
  }
  // 草むら
  for (let i = 0; i < 46 * S * S; i++) blob(r() * n, r() * n, 2 + r() * 5, 2 + r() * 4, (x, y) => { if (at(x, y) !== 'T' && at(x, y) !== 'P') set(x, y, '"'); });

  // 崖（東西に のびる 段。ところどころ だんさ。北に 岩場）
  const cliffY = Math.floor(n * 0.62);
  for (let x = Math.floor(n * 0.45); x < n - 3; x++) {
    const y0 = cliffY + Math.round(Math.sin(x / 9) * 2);
    const ledge = (x % 23) < 6;
    set(x, y0, ledge ? 'v' : 'X');
    if (!ledge) set(x, y0 + 1, 'X');
  }
  blob(n * 0.72, n * 0.18, 9 * S, 5 * S, (x, y, d) => set(x, y, d > 0.75 ? 'g' : 'X'));
  for (let i = 0; i < 18 * S; i++) set(Math.floor(n * 0.6 + r() * n * 0.25), Math.floor(n * 0.08 + r() * n * 0.22), 'o');

  // みずうみ（ふかみ・あさせ・すなはま）
  const lake = { x: n * 0.7, y: n * 0.38, rx: 16 * S, ry: 10 * S };
  blob(lake.x, lake.y, lake.rx + 3, lake.ry + 3, (x, y, d) => set(x, y, d > 0.86 ? 's' : d > 0.55 ? '~' : 'w'));

  // 南東の 海（すなはまと 海）
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const d = (x - n) + (y - n) + Math.sin(x / 5) * 2 + Math.sin(y / 7) * 2;
      if (d > -n * 0.28) set(x, y, d > -n * 0.18 ? 'w' : d > -n * 0.22 ? '~' : 's');
    }
  }

  // 川（北から 南へ くねる。まんなかは ふかい）
  const riverX = (y: number) => n * 0.3 + Math.sin(y / 13) * 7 * S + Math.sin(y / 5) * 1.5;
  for (let y = 0; y < n; y++) {
    const cx = riverX(y);
    for (let x = Math.floor(cx - 3); x <= cx + 3; x++) set(x, y, Math.abs(x - cx) < 1.2 ? 'w' : '~');
  }

  // 道（よこ 2 本・たて 2 本。水の 上は はし）
  const road = (x: number, y: number) => {
    const c = at(x, y);
    if (c === '~' || c === 'w') set(x, y, 'b');
    else if (c !== 'b') set(x, y, '=');
  };
  const roadsY = [Math.floor(n * 0.22), Math.floor(n * 0.5)];
  const roadsX = [Math.floor(n * 0.15), Math.floor(n * 0.55)];
  for (const ry of roadsY) for (let x = 2; x < n - 2; x++) { if (at(x, ry) === 'w' && x > n * 0.6) break; road(x, ry); road(x, ry + 1); }
  for (const rx of roadsX) for (let y = 2; y < n - 2; y++) { if (at(rx, y) === 'w' && y > n * 0.6) break; road(rx, y); road(rx + 1, y); }

  // 村（南西。しきいし の ひろば）
  const vx = Math.floor(n * 0.04);
  const vy = Math.floor(n * 0.7);
  const vw = Math.floor(n * 0.2);
  const vh = Math.floor(n * 0.22);
  for (let y = vy; y < vy + vh; y++) for (let x = vx; x < vx + vw; x++) set(x, y, (x + y) % 9 === 0 ? ',' : '.');
  for (let y = vy + 2; y < vy + vh - 2; y += 9) for (let x = vx + 1; x < vx + vw - 1; x++) set(x, y + 4, 'p');

  // 岩・まわりの 木
  for (let i = 0; i < 70 * S * S; i++) {
    const x = Math.floor(r() * n);
    const y = Math.floor(r() * n);
    if (at(x, y) === '.' || at(x, y) === ',') set(x, y, 'o');
  }
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (x < 2 || y < 2 || x >= n - 2 || y >= n - 2) {
        const c = at(x, y);
        if (c !== '~' && c !== 'w' && c !== 's') set(x, y, 'T');
      }
    }
  }

  // ───── 物 ─────
  const objects: MapObj[] = [];
  const used = new Set<number>();
  const free = (x: number, y: number, w = 1, h = 1) => {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) {
        if (!inMap(xx, yy) || used.has(yy * n + xx)) return false;
        const c = at(xx, yy);
        if (c !== '.' && c !== ',' && c !== '*' && c !== 'p') return false;
      }
    }
    return true;
  };
  const take = (x: number, y: number, w = 1, h = 1) => {
    for (let yy = y - 1; yy <= y + h; yy++) for (let xx = x - 1; xx <= x + w; xx++) used.add(yy * n + xx);
  };
  /** 空いている 場所を 乱数で さがす（見つからなければ null） */
  const spot = (x0: number, y0: number, x1: number, y1: number, w = 1, h = 1): [number, number] | null => {
    for (let k = 0; k < 60; k++) {
      const x = Math.floor(x0 + r() * (x1 - x0));
      const y = Math.floor(y0 + r() * (y1 - y0));
      if (free(x, y, w, h)) { take(x, y, w, h); return [x, y]; }
    }
    return null;
  };

  // 村の 家（入れない）
  const houses = ['house_red', 'house_blue', 'house_green', 'house_yellow', 'shop', 'cabin'];
  for (let i = 0; i < 9; i++) {
    const s = houses[i % houses.length];
    const w = s === 'cabin' ? 4 : 5;
    const at2 = spot(vx + 1, vy + 1, vx + vw - w - 1, vy + vh - 5, w, 5);
    if (at2) objects.push({ kind: 'building', x: at2[0], y: at2[1], sprite: s, locked: 'カギが かかっている。' });
  }
  // 人（あちこちを 歩く）
  const sprites = ['boy', 'girl', 'man', 'woman', 'oldman', 'oldwoman', 'hiker', 'fisher', 'bugkid', 'lass', 'worker', 'skier'];
  for (let i = 0; i < 90 * S * S; i++) {
    const p = spot(3, 3, n - 3, n - 3);
    if (!p) continue;
    objects.push({ kind: 'npc', x: p[0], y: p[1], sprite: sprites[i % sprites.length], facing: 'down',
      move: i % 4 === 3 ? 'look' : 'wander', text: `ひろい ところだね。 ここは ${p[0]}、${p[1]} の あたり だよ。` });
  }
  // 置き物
  const props = ['barrel', 'stump', 'bush', 'boulder', 'lamp', 'flowerbed', 'bench', 'crate', 'firewood', 'mailbox', 'well', 'statue'];
  for (let i = 0; i < 320 * S * S; i++) {
    const p = spot(3, 3, n - 3, n - 3);
    if (p) objects.push({ kind: 'decor', x: p[0], y: p[1], sprite: props[i % props.length], solid: true });
  }
  // 道の わきの 立て札・道具
  for (let i = 0; i < 16; i++) {
    const p = spot(3, 3, n - 3, n - 3);
    if (p) objects.push({ kind: 'sign', x: p[0], y: p[1], text: `かいはつようの ひろい マップ\n（${p[0]}、${p[1]}）` });
  }
  for (let i = 0; i < 24; i++) {
    const p = spot(3, 3, n - 3, n - 3);
    if (p) objects.push({ kind: 'item', x: p[0], y: p[1], item: i % 3 ? 'drop_s' : 'capsule', flag: `dev_bigmap_item_${i}`, hidden: i % 4 === 0 });
  }

  // はじめの 場所（道の 交わる ところ）
  const start = { x: roadsX[1], y: roadsY[1] };
  set(start.x, start.y, '=');
  const half = Math.floor(n / 2);
  return {
    id: BIG_MAP_ID, name: 'かいはつようの ひろい マップ', theme: 'field', bgm: 'route2',
    rows: g.map((row) => row.join('')),
    objects,
    encounters: { grass: GRASS_A, water: WATER },
    zones: [
      { x: half, y: 0, w: n - half, h: half, encounters: { grass: GRASS_B, water: WATER } },
      { x: 0, y: half, w: n, h: n - half, encounters: { grass: GRASS_C, water: WATER }, rate: 1 / 16 },
    ],
    entries: { start: { x: start.x, y: start.y, facing: 'down' } },
  };
}

/** 大きな マップに 入る（開発用。マップを 登録して フィールドを 作りなおす。フィールドは あとで 読む＝この ファイルは Node でも 読める） */
export async function enterBigMap(game: Game, x?: number, y?: number): Promise<FieldScene> {
  const { FieldScene } = await import('../overworld/field');
  const def = makeBigMap();
  addDevMap(def);
  const st = def.entries!.start;
  game.save.flags.intro_done = true;
  Object.assign(game.save.player, { map: def.id, x: x ?? st.x, y: y ?? st.y, facing: 'down' });
  const f = new FieldScene(game);
  game.scenes.reset(f);
  return f;
}
