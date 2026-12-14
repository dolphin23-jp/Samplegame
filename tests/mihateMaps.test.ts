/**
 * 本編（ミハテ）の マップの 点検（src/world/mihate/）。体験版の tests/world.test.ts と おなじ きまりに 足して:
 * - 体験版と id が かぶらない（マップ・トレーナー）
 * - 出入口・端・入口の 名前が ミハテの マップの 中で つながる（まだ ない となりの 区域だけ のぞく）
 * - showIf・hideIf・依頼の 条件に つかう フラグは どこかで 立つ
 * - あたらしい ミハテの セーブは ニイハリの じぶんの へやから はじまる
 */
import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/data/items';
import { MOVES } from '../src/data/moves';
import { SPECIES } from '../src/data/species';
import { parseMap, staticBlocked, tileAt } from '../src/overworld/map';
import { SURF, T } from '../src/overworld/tiles';
import { newSave } from '../src/save/save';
import { BUILDINGS, DECOR, NPC_SPRITES, TRAINER_SPRITES } from '../src/world/assets';
import { CAMPAIGNS } from '../src/world';
import { CAMPAIGN_INFO } from '../src/world/campaign';
import { allEncounters } from '../src/world/encounters';
import { ALL_MAPS } from '../src/world/maps';
import { MIHATE_AREAS, MIHATE_LANDMARKS, MIHATE_MAPS, MIHATE_QUESTS, MIHATE_TRAINERS } from '../src/world/mihate';
import { AM } from '../src/world/mihate/amanofuchi/flags';
import { CL } from '../src/world/mihate/climax/flags';
import { AF } from '../src/world/mihate/ashinami/flags';
import { BF, CAIRN } from '../src/world/mihate/benigara/flags';
import { MD, QY, YO } from '../src/world/mihate/chuuban/flags';
import { dojoQuestFlag } from '../src/world/mihate/postgame2/dojo';
import { HATCHED_FLAG } from '../src/game/daycare';
import { QF } from '../src/world/mihate/irai/common';
import { Q14_GOODS } from '../src/world/mihate/irai/motoi';
import { Q34_STOPS, Q37_SPOTS } from '../src/world/mihate/irai/yotsutsuji';
import { HF } from '../src/world/mihate/hatenashi/flags';
import { IS, MIRAGE, SATETSU } from '../src/world/mihate/isago/flags';
import { PUZZLE_FLAGS } from '../src/world/mihate/isago/puzzles';
import { DREAM, LAMP, MIRROR, SO } from '../src/world/mihate/sokozora/flags';
import { STAR_ROOMS } from '../src/world/mihate/sokozora/trial';
import { NF } from '../src/world/mihate/neyuki/flags';
import { MI } from '../src/world/mihate/mishirazu/flags';
import { GARDENS } from '../src/world/mihate/mishirazu/trial';
import { NO } from '../src/world/mihate/noroshi/flags';
import { PG } from '../src/world/mihate/postgame/flags';
import { SORATSUGI_SIDE_MAPS } from '../src/world/mihate/postgame/soratsugi';
import { TE } from '../src/world/mihate/tensoku/flags';
import { TO } from '../src/world/mihate/toomi/flags';
import { TOOL_FLAGS } from '../src/world/mihate/toolDelivery';
import { MH_FLAGS } from '../src/world/mihate/story';
import { HOSHI_SPOTS, spotFlag } from '../src/world/mihate/postgame2/hoshiyomi';
import { YOHAKU_SPOTS } from '../src/world/mihate/postgame2/usuzumi';
import { ALL_TRAINERS } from '../src/world/trainers';
import type { MapDef } from '../src/world/types';

/** まだ この ブランチに ない となりの 区域（ほかの 区域の ファイルが 足す）。本編が そろったので いまは ない */
const LATER_MAPS = new Set<string>([]);

const byId = new Map(MIHATE_MAPS.map((m) => [m.id, m]));
const npcSprites = new Set<string>(NPC_SPRITES);
const trainerSprites = new Set<string>(TRAINER_SPRITES);
const decor = new Set<string>(DECOR);
const trainers = new Map(MIHATE_TRAINERS.map((t) => [t.id, t]));

function landable(mapId: string, x: number, y: number): string | null {
  const def = byId.get(mapId);
  if (!def) return `マップ ${mapId} が ない`;
  const m = parseMap(def);
  if (x < 0 || y < 0 || x >= m.w || y >= m.h) return `${mapId} (${x},${y}) は マップの外`;
  if (SURF.has(tileAt(m, x, y))) return null;
  if (staticBlocked(m, x, y, {})) return `${mapId} (${x},${y}) は 通れない マス（${tileAt(m, x, y)}）`;
  return null;
}

/** ミハテの ファイルの 文字（スクリプトで 立てる フラグを さがす） */
const files = import.meta.glob('../src/world/mihate/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const source = Object.values(files).join('\n');
const flagKeys = Object.entries(MH_FLAGS) as [string, string][];
/** irai/<name>.ts の 文字 */
const iraiSource = (name: string) => Object.entries(files).find(([k]) => k.endsWith(`/irai/${name}.ts`))?.[1] ?? '';
/** s.set(F.xxx) と s.set('xxx') で 立つ フラグ */
const setFlags = new Set<string>([
  ...[...source.matchAll(/\.set\(F\.([a-zA-Z0-9]+)/g)].map((m) => MH_FLAGS[m[1] as keyof typeof MH_FLAGS]),
  ...[...source.matchAll(/\.set\('([a-z0-9_]+)'/g)].map((m) => m[1]),
  // 区域の フォルダの フラグ表（hatenashi/flags.ts の HF）: s.set(HF.xxx)
  ...[...source.matchAll(/\.set\(HF\.([a-zA-Z0-9]+)/g)].map((m) => HF[m[1] as keyof typeof HF]),
  // アシナミの フラグ表（ashinami/flags.ts の AF）: s.set(AF.xxx)
  ...[...source.matchAll(/\.set\(AF\.([a-zA-Z0-9]+)/g)].map((m) => AF[m[1] as keyof typeof AF]),
  // ベニガラの フラグ表（benigara/flags.ts の BF）: s.set(BF.xxx)。つみいしは s.set(CAIRN[n])
  ...[...source.matchAll(/\.set\(BF\.([a-zA-Z0-9]+)/g)].map((m) => BF[m[1] as keyof typeof BF]),
  ...(source.includes('.set(CAIRN[') ? CAIRN : []),
  // 中盤・ヨツツジの フラグ表（chuuban/flags.ts の MD・YO）: s.set(MD.xxx)・s.set(YO.xxx)
  ...[...source.matchAll(/\.set\(MD\.([a-zA-Z0-9]+)/g)].map((m) => MD[m[1] as keyof typeof MD]),
  ...[...source.matchAll(/\.set\(YO\.([a-zA-Z0-9]+)/g)].map((m) => YO[m[1] as keyof typeof YO]),
  // イサゴの フラグ表（isago/flags.ts の IS）: s.set(IS.xxx)。しんきろう・さてつは s.set(MIRAGE[i])・s.set(SATETSU[i])、
  // おおばりの わ・とけいの はり・ひの むきは isago/puzzles.ts が 変数から 立てなおす（PUZZLE_FLAGS）
  ...[...source.matchAll(/\.set\(IS\.([a-zA-Z0-9]+)/g)].map((m) => IS[m[1] as keyof typeof IS]),
  ...(source.includes('.set(MIRAGE[') ? MIRAGE : []),
  ...(source.includes('.set(SATETSU[') ? SATETSU : []),
  ...PUZZLE_FLAGS,
  // ソコゾラの フラグ表（sokozora/flags.ts の SO）: s.set(SO.xxx)。結晶の灯は lampOn、夢は s.set(DREAM[i])、
  // かがみは s.set(flag, !s.flag(flag))、星の いしは s.set(room.flags[k], v)・s.set(room.done)
  ...[...source.matchAll(/\.set\(SO\.([a-zA-Z0-9]+)/g)].map((m) => SO[m[1] as keyof typeof SO]),
  ...(source.includes('lampOn(s, flag)') ? Object.values(LAMP).flat() : []),
  ...(source.includes('s.set(DREAM[i])') ? DREAM : []),
  ...(source.includes('s.set(flag, !s.flag(flag))') ? MIRROR : []),
  ...(source.includes('s.set(room.flags[k], v)') ? STAR_ROOMS.flatMap((r) => r.flags) : []),
  ...(source.includes('s.set(room.done)') ? STAR_ROOMS.map((r) => r.done) : []),
  ...[...source.matchAll(/\.set\(NF\.([a-zA-Z0-9]+)/g)].map((m) => NF[m[1] as keyof typeof NF]),
  // ミシラズの フラグ表（mishirazu/flags.ts の MI）: s.set(MI.xxx)。まぼろしの かがみは s.set(flag)、にわは s.set(GARDENS[i].flag)
  ...[...source.matchAll(/\.set\(MI\.([a-zA-Z0-9]+)/g)].map((m) => MI[m[1] as keyof typeof MI]),
  ...(source.includes('s.set(GARDENS[i].flag)') ? GARDENS.map((g) => g.flag) : []),
  ...(source.includes('script: fakeScript(f.flag)') ? [MI.fake1, MI.fake2] : []),
  // 第3幕の おわり（climax/flags.ts の CL）: s.set(CL.xxx)
  ...[...source.matchAll(/\.set\(CL\.([a-zA-Z0-9]+)/g)].map((m) => CL[m[1] as keyof typeof CL]),
  // あまのふちの フラグ表（amanofuchi/flags.ts の AM）: s.set(AM.xxx)
  ...[...source.matchAll(/\.set\(AM\.([a-zA-Z0-9]+)/g)].map((m) => AM[m[1] as keyof typeof AM]),
  // ノロシの フラグ表（noroshi/flags.ts の NO）と 道具の 届け（toolDelivery.ts の TOOL_FLAGS）
  ...[...source.matchAll(/\.set\(NO\.([a-zA-Z0-9]+)/g)].map((m) => NO[m[1] as keyof typeof NO]),
  ...[...source.matchAll(/\.set\(TOOL_FLAGS\.([a-zA-Z0-9]+)/g)].map((m) => TOOL_FLAGS[m[1] as keyof typeof TOOL_FLAGS]),
  // 終章（toomi/flags.ts の TO・tensoku/flags.ts の TE）: s.set(TO.xxx)・s.set(TE.xxx)
  ...[...source.matchAll(/\.set\(TO\.([a-zA-Z0-9]+)/g)].map((m) => TO[m[1] as keyof typeof TO]),
  ...[...source.matchAll(/\.set\(TE\.([a-zA-Z0-9]+)/g)].map((m) => TE[m[1] as keyof typeof TE]),
  // クリア後（postgame/flags.ts の PG）: s.set(PG.xxx)
  ...[...source.matchAll(/\.set\(PG\.([a-zA-Z0-9]+)/g)].map((m) => PG[m[1] as keyof typeof PG]),
  // クリア後 B（postgame2）: ホシヨミの 場所（hoshiyomi.ts の placeHoshi）・よはくの しるべ（usuzumi.ts）
  ...(source.includes('sv.flags[spotFlag(i)] =') ? HOSHI_SPOTS.map((_, i) => spotFlag(i)) : []),
  ...(source.includes('s.set(p.flag)') ? YOHAKU_SPOTS.map((p) => p.flag) : []),
  // 手合わせ所の 依頼（postgame2/dojo.ts の dojoRun に quest を わたす）: s.set(dojoQuestFlag(c.quest))
  ...(source.includes('s.set(dojoQuestFlag(c.quest))') ? [...source.matchAll(/quest: '(mh_q\d+)'/g)].map((m) => dojoQuestFlag(m[1])) : []),
  ...(source.includes('quest: QY.q36') ? [dojoQuestFlag(QY.q36)] : []),
  // 依頼の のこり（irai/common.ts の QF）: s.set(QF.xxx)。よいちの しなは s.set(g.flag)、きゃらばん・よっつの ふしぎは s.set(p.flag)
  ...[...source.matchAll(/\.set\(QF\.([a-zA-Z0-9]+)/g)].map((m) => QF[m[1] as keyof typeof QF]),
  ...(iraiSource('motoi').includes('s.set(g.flag)') ? Q14_GOODS.map((g) => g.flag) : []),
  ...(iraiSource('yotsutsuji').includes('s.set(p.flag)') ? [...Q34_STOPS, ...Q37_SPOTS].map((p) => p.flag) : []),
  // はじめて タマゴを かえした（game/daycare.ts の hatchEgg）
  HATCHED_FLAG,
]);
// 囲い（MapDef.pens）に 入ると 立つ フラグ
for (const m of MIHATE_MAPS) for (const p of m.pens ?? []) setFlags.add(p.flag);
// シンボル（ぬし など）を たおす・つかまえると 立つ フラグ
for (const m of MIHATE_MAPS) for (const o of m.objects ?? []) if (o.kind === 'symbol') setFlags.add(o.flag);
// 依頼の ごほうびで 立つ フラグ
for (const q of MIHATE_QUESTS) if (q.reward.flag) setFlags.add(q.reward.flag);

/** フラグが どこかで 立つか（勝負・道具・依頼・ずっと 立たない 印は べつ） */
function flagReachable(f: string): boolean {
  if (f.startsWith('trainer_') || f.startsWith('item_') || f.endsWith('_never')) return true;
  return setFlags.has(f);
}


/** 歩く 絵の PNG（data URL）。はみだしの 点検で 画素を 読む */
const CHAR_PNG = import.meta.glob('../public/sprites/field/chars/mh_*.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
/** 8 ビット RGBA・インターレース なしの PNG を ひらく（sheet.py の 出力の かたち） */
async function readPng(url: string): Promise<{ w: number; h: number; px: (x: number, y: number) => number[] }> {
  const bin = Uint8Array.from(atob(url.split(',')[1]), (c) => c.charCodeAt(0));
  const dv = new DataView(bin.buffer);
  let w = 0, h = 0;
  const idat: Uint8Array[] = [];
  for (let o = 8; o < bin.length;) {
    const len = dv.getUint32(o);
    const type = String.fromCharCode(...bin.subarray(o + 4, o + 8));
    if (type === 'IHDR') {
      w = dv.getUint32(o + 8); h = dv.getUint32(o + 12);
      if (bin[o + 16] !== 8 || bin[o + 17] !== 6 || bin[o + 20] !== 0) throw new Error('RGBA 8 ビットの PNG だけ');
    }
    if (type === 'IDAT') idat.push(bin.subarray(o + 8, o + 8 + len));
    o += 12 + len;
  }
  const raw = new Uint8Array(await new Response(new Blob(idat as BlobPart[]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  const stride = w * 4;
  const out = new Uint8Array(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i++) {
      const v = raw[y * (stride + 1) + 1 + i];
      const a = i >= 4 ? out[y * stride + i - 4] : 0;
      const b = y > 0 ? out[(y - 1) * stride + i] : 0;
      const c = i >= 4 && y > 0 ? out[(y - 1) * stride + i - 4] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      const pred = f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? b : c) : 0;
      out[y * stride + i] = (v + pred) & 255;
    }
  }
  return { w, h, px: (x, y) => Array.from(out.subarray(y * stride + x * 4, y * stride + x * 4 + 4)) };
}
describe('ミハテの マップ', () => {
  it('区域が 登録されている（序章 → モトイ が さき）', () => {
    expect(MIHATE_AREAS[0].id).toBe('prologue');
    expect(MIHATE_AREAS[1].id).toBe('motoi');
    expect(CAMPAIGNS.mihate.maps.length).toBe(MIHATE_MAPS.length);
  });

  it('id が かぶらない（ミハテの 中・体験版と）', () => {
    const ids = MIHATE_MAPS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    const pilot = new Set(ALL_MAPS.map((m) => m.id));
    for (const id of ids) expect(pilot.has(id), `体験版と おなじ id: ${id}`).toBe(false);
    const tIds = MIHATE_TRAINERS.map((t) => t.id);
    expect(new Set(tIds).size).toBe(tIds.length);
    const pilotT = new Set(ALL_TRAINERS.map((t) => t.id));
    for (const id of tIds) expect(pilotT.has(id), `体験版と おなじ トレーナー: ${id}`).toBe(false);
  });

  it('あたらしい ミハテの セーブは ニイハリの じぶんの へやから', () => {
    const s = newSave('mihate');
    expect(s.player.map).toBe('niihari_home_2f');
    expect(CAMPAIGN_INFO.mihate.start.map).toBe('niihari_home_2f');
    expect(landable(s.player.map, s.player.x, s.player.y)).toBeNull();
    expect(landable(s.respawn.map, s.respawn.x, s.respawn.y)).toBeNull();
    expect(byId.get(s.player.map)?.onEnter, 'オープニングの イベント').toBeTruthy();
  });

  for (const def of MIHATE_MAPS) {
    describe(def.id, () => {
      it('地形が 読める・曲が ある', () => {
        const widths = new Set(def.rows.map((r) => [...r].length));
        expect([...widths], `${def.id} の 行の 長さ`).toHaveLength(1);
        expect(() => parseMap(def)).not.toThrow();
        // クリア後の ソラツギ（何年も あと）は 体験版の 曲（postgame/soratsugi.ts）
        const trialSide = (SORATSUGI_SIDE_MAPS as readonly string[]).includes(def.id);
        expect(def.bgm.startsWith('mh_') || ['heal', 'shop'].includes(def.bgm) || trialSide, `${def.id}: 曲 ${def.bgm}`).toBe(true);
      });

      it('オブジェクトの 名前と 置き場所', () => {
        const m = parseMap(def);
        for (const o of def.objects ?? []) {
          const where = `${def.id} ${o.kind} (${o.x},${o.y})`;
          expect(o.x >= 0 && o.y >= 0 && o.x < m.w && o.y < m.h, `${where}: マップの外`).toBe(true);
          // 'mon:<種族>' は モンスターの 人（群れ・押して 運ぶ 子。つれあるきの 絵）
          if (o.kind === 'npc' && o.sprite.startsWith('mon:')) expect(SPECIES[o.sprite.slice(4)], `${where}: 絵 ${o.sprite}`).toBeTruthy();
          else if (o.kind === 'npc' || o.kind === 'trainer') expect(npcSprites.has(o.sprite), `${where}: 絵 ${o.sprite}`).toBe(true);
          if (o.kind === 'decor') expect(decor.has(o.sprite), `${where}: 置き物 ${o.sprite}`).toBe(true);
          if (o.kind === 'item') expect(ITEMS[o.item], `${where}: 道具 ${o.item}`).toBeTruthy();
          if (o.kind === 'trainer') expect(trainers.has(o.trainer), `${where}: トレーナー ${o.trainer}`).toBe(true);
          if (o.kind === 'building') {
            expect(BUILDINGS[o.sprite], `${where}: 建物 ${o.sprite}`).toBeTruthy();
            if (o.to) expect(landable(o.to, o.tx ?? 0, o.ty ?? 0), `${where}: 建物の 行き先`).toBeNull();
          }
          // 人・道具・看板・置き物・できごとは 壁や 木の 上に おかない（壁の 張り紙＝見えない 看板 は べつ）
          if (o.kind === 'building') continue;
          if (o.kind === 'sign' && o.style === 'none') continue;
          if (o.kind === 'item' && o.hidden) continue;
          const t = tileAt(m, o.x, o.y);
          const bad = [T.TREE, T.WALL, T.IWALL, T.VOID, T.PINE, T.PALM, T.ROCK, T.FENCE] as number[];
          if (o.kind === 'decor' && SURF.has(t)) continue; // 水の 上の ふね・うき
          expect(bad.includes(t), `${where} が 地形 ${t} の上`).toBe(false);
        }
      });

      it('出入口・端・入口が つながる', () => {
        for (const w of def.warps ?? []) {
          const where = `${def.id} warp (${w.x},${w.y}) → ${w.to}`;
          if (LATER_MAPS.has(w.to)) continue;
          if (w.entry) {
            const e = byId.get(w.to)?.entries?.[w.entry];
            expect(e, `${where}#${w.entry}`).toBeTruthy();
            if (e) expect(landable(w.to, e.x, e.y), where).toBeNull();
          } else expect(landable(w.to, w.tx, w.ty), where).toBeNull();
        }
        const opposite = { n: 's', s: 'n', e: 'w', w: 'e' } as const;
        for (const [dir, e] of Object.entries(def.edges ?? {}) as [keyof typeof opposite, { to: string; offset?: number }][]) {
          if (!e) continue;
          const to = byId.get(e.to);
          expect(to, `${def.id} edge ${dir} → ${e.to}`).toBeTruthy();
          const back = to?.edges?.[opposite[dir]];
          expect(back?.to, `${def.id} ${dir} → ${e.to} の 戻り`).toBe(def.id);
          expect((back?.offset ?? 0) + (e.offset ?? 0)).toBe(0);
          // 端の 出口の マスは 向こうでも 歩ける
          const m = parseMap(def);
          const along = dir === 'n' || dir === 's';
          for (let i = 0; i < (along ? m.w : m.h); i++) {
            const x = along ? i : dir === 'w' ? 0 : m.w - 1;
            const y = along ? (dir === 'n' ? 0 : m.h - 1) : i;
            if (staticBlocked(m, x, y, {})) continue;
            const tm = parseMap(to as MapDef);
            const tx = along ? x + (e.offset ?? 0) : dir === 'e' ? 0 : tm.w - 1;
            const ty = along ? (dir === 'n' ? tm.h - 1 : 0) : y + (e.offset ?? 0);
            expect(landable(e.to, tx, ty), `${def.id} (${x},${y}) から ${e.to}`).toBeNull();
          }
        }
        for (const [name, e] of Object.entries(def.entries ?? {})) expect(landable(def.id, e.x, e.y), `${def.id} entry ${name}`).toBeNull();
        if (def.fly) expect(landable(def.id, def.fly.x, def.fly.y), `${def.id} fly`).toBeNull();
      });

      it('出現表の 種族が いる', () => {
        for (const enc of allEncounters(def)) for (const list of Object.values(enc)) for (const e of list ?? []) {
          expect(SPECIES[e.species], `${def.id}: ${e.species}`).toBeTruthy();
          expect(e.min <= e.max && e.min >= 1).toBe(true);
        }
      });

      it('showIf・hideIf の フラグは どこかで 立つ', () => {
        for (const o of def.objects ?? []) {
          for (const f of [o.showIf, o.hideIf]) if (f) expect(flagReachable(f), `${def.id} ${o.kind} (${o.x},${o.y}): ${f}`).toBe(true);
        }
      });
    });
  }

  it('物語の フラグ（MH_FLAGS）は ほかの 区域で 立つ もの いがい みな 立つ', () => {
    const elsewhere = new Set<string>([MH_FLAGS.incHatenashi, MH_FLAGS.abumiBack]);
    for (const [k, f] of flagKeys) if (!elsewhere.has(f)) expect(setFlags.has(f), `${k}: ${f}`).toBe(true);
  });
});

describe('ミハテの トレーナー・依頼・めじるし', () => {
  for (const t of MIHATE_TRAINERS) {
    it(t.id, () => {
      expect(trainerSprites.has(t.sprite) || npcSprites.has(t.sprite), `${t.id}: 絵 ${t.sprite}`).toBe(true);
      for (const party of [t.party, ...Object.values(t.tiers ?? {})]) {
        expect(party.length).toBeGreaterThan(0);
        for (const m of party) {
          expect(SPECIES[m.species], `${t.id}: ${m.species}`).toBeTruthy();
          for (const mv of m.moves ?? []) expect(MOVES[mv]).toBeTruthy();
        }
      }
    });
  }

  it('マップの トレーナーの 歩く 絵は 戦闘の 絵と おなじ 人（2 人組は 1 人目・2 人目）', () => {
    const bad: string[] = [];
    for (const def of MIHATE_MAPS) {
      for (const o of def.objects ?? []) {
        if (o.kind !== 'trainer') continue;
        const t = trainers.get(o.trainer);
        if (!t) continue;
        const ok = [t.sprite, t.sprite2].includes(o.sprite);
        if (!ok) bad.push(`${def.id} (${o.x},${o.y}) ${o.trainer}: マップ ${o.sprite} ／ 戦闘 ${t.sprite}${t.sprite2 ? `+${t.sprite2}` : ''}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('道の トレーナーの ミハテの 肩書きは 専用の 絵（歩く 絵と 戦闘の 絵の 両方が ある）', () => {
    const want: Record<string, string[]> = {
      'みならい そくずし': ['mh_apprentice_m', 'mh_apprentice_f'], 'たびの しょうにん': ['mh_merchant'], 'よみせの あるじ': ['mh_merchant'],
      べにほり: ['mh_miner'], ほりびと: ['mh_miner'], いせきほり: ['mh_miner'], のりて: ['mh_rider'], 'のりての なかま': ['mh_rider'],
      のうふ: ['mh_farmer'], あしかり: ['mh_reedcutter'], しおひがり: ['mh_clamdigger'], ほしよみ: ['mh_starreader'],
      'ほしよみの ふたご': ['mh_starreader'],
      // 2 かいめ（しまびとの 女の 人 2 人は 体験版の 絵の まま。しるべの でしは 試練ごとに その 土地の 肩書きの 絵）
      がけのぼり: ['mh_climber'], すなわたり: ['mh_nomad'], 'すなわたりの ふたり': ['mh_nomad'], むれかい: ['mh_herder'],
      しまびと: ['mh_islander', 'lass', 'mystic'], くすりし: ['mh_apothecary'], かじや: ['mh_smith'], くさばなずき: ['mh_flowergirl'],
      いわはしり: ['mh_runner'], がくし: ['mh_musician'], かざうけ: ['mh_glider', 'mh_glider_m'], せんどう: ['mh_boatman'],
    };
    const road = ['mh_apprentice_m', 'mh_apprentice_f', 'mh_merchant', 'mh_miner', 'mh_farmer', 'mh_rider', 'mh_reedcutter',
      'mh_clamdigger', 'mh_starreader', 'mh_glider',
      'mh_climber', 'mh_nomad', 'mh_herder', 'mh_islander', 'mh_apothecary', 'mh_smith', 'mh_flowergirl', 'mh_runner',
      'mh_musician', 'mh_glider_m', 'mh_boatman'];
    for (const r of road) {
      expect(npcSprites.has(r) && trainerSprites.has(r), `${r}: 歩く 絵と 戦闘の 絵`).toBe(true);
      expect(MIHATE_TRAINERS.some((t) => t.sprite === r || t.sprite2 === r), `${r} を つかう トレーナー`).toBe(true);
    }
    for (const t of MIHATE_TRAINERS) {
      const w = want[t.cls];
      if (w) expect(w.includes(t.sprite), `${t.id}（${t.cls}）: ${t.sprite}`).toBe(true);
    }
    // 試練の 弟子（しるべの でし）: わだち は むれかい、ベニガラ は がけのぼり の 絵
    for (const t of MIHATE_TRAINERS.filter((x) => /^mh_tr_(wadachi|benigara)_/.test(x.id))) {
      expect(t.sprite, t.id).toBe(t.id.includes('wadachi') ? 'mh_herder' : 'mh_climber');
    }
    // 大人の トレーナーに 子どもの 絵、子どもに 大人の 絵を つかわない（かざうけの こ など）
    for (const t of MIHATE_TRAINERS.filter((x) => /の こ$|きょうだい$|ペア$/.test(x.cls))) {
      for (const sp of [t.sprite, t.sprite2]) if (sp) expect(['ace_m', 'ace_f'].includes(sp), `${t.id}: ${sp}`).toBe(false);
    }
  });

  it('道の トレーナーの 歩く 絵は 32 ドットの 枠から はみだして 切れて いない（各 コマの 左右 1 列は 空き。sheet.py --fit-frame）', async () => {
    const road = ['mh_apprentice_m', 'mh_apprentice_f', 'mh_merchant', 'mh_miner', 'mh_farmer', 'mh_rider', 'mh_reedcutter',
      'mh_clamdigger', 'mh_starreader', 'mh_glider', 'mh_climber', 'mh_nomad', 'mh_herder', 'mh_islander', 'mh_apothecary',
      'mh_smith', 'mh_flowergirl', 'mh_runner', 'mh_musician', 'mh_glider_m', 'mh_boatman'];
    for (const n of road) {
      const png = await readPng(CHAR_PNG[`../public/sprites/field/chars/${n}.png`]);
      expect([png.w, png.h], n).toEqual([32 * 12, 48]);
      const edge: string[] = [];
      for (let f = 0; f < 12; f++) {
        for (const x of [f * 32, f * 32 + 31]) for (let y = 0; y < 48; y++) if (png.px(x, y)[3] > 0) edge.push(`コマ${f} x${x % 32} y${y}`);
      }
      expect(edge, n).toEqual([]);
    }
  });

  it('ケイ 1 は 主人公の 1 匹に つよい 3 とおり（Lv5）', () => {
    for (const s of ['a', 'b', 'c']) {
      const t = trainers.get(`mh_kei1_${s}`);
      expect(t?.party).toHaveLength(1);
      expect(t?.party[0].level).toBe(5);
    }
  });

  it('依頼の 人・とどけ先・道具が ある', () => {
    const ids = MIHATE_QUESTS.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const q of MIHATE_QUESTS) {
      const giver = byId.get(q.giver.map);
      expect(giver, `${q.id}: ${q.giver.map}`).toBeTruthy();
      if (q.giver.npc) expect(giver?.objects?.some((o) => o.kind === 'npc' && o.id === q.giver.npc), `${q.id}: ${q.giver.npc}`).toBe(true);
      if (q.unlock?.flag) expect(flagReachable(q.unlock.flag), `${q.id}: ${q.unlock.flag}`).toBe(true);
      for (const [it] of [...(q.gives ?? []), ...(q.takes ?? []), ...(q.reward.items ?? [])]) expect(ITEMS[it], `${q.id}: ${it}`).toBeTruthy();
      for (const st of q.steps) {
        if (st.done?.flag) expect(flagReachable(st.done.flag), `${q.id}: ${st.done.flag}`).toBe(true);
        if (st.talk && !LATER_MAPS.has(st.talk.map)) {
          const m = byId.get(st.talk.map);
          expect(m?.objects?.some((o) => o.kind === 'npc' && o.id === st.talk!.npc), `${q.id}: ${st.talk.map}/${st.talk.npc}`).toBe(true);
        }
      }
    }
  });

  it('めあての 行き先・めじるし', () => {
    for (const g of CAMPAIGNS.mihate.goals) if (g.target && !LATER_MAPS.has(g.target)) expect(byId.has(g.target), g.target).toBe(true);
    expect(new Set(MIHATE_LANDMARKS).size).toBe(MIHATE_LANDMARKS.length);
    // めじるしは どれも スクリプトで かきこまれる
    for (const id of MIHATE_LANDMARKS) expect(source.includes(`'${id}'`), id).toBe(true);
  });
});
