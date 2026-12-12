/**
 * 第1章（1ばんどうろ〜カネヤマ町）で共通に使う名前・フラグ・小さな道具。
 * マップは ch1_kazami.ts（1ばんどうろ・カザミ市・試練1）、ch1_komorebi.ts（2ばんどうろ・ささやきの森・コモレビ村・試練2）、
 * ch1_kaneyama.ts（3ばんどうろ・カネヤマ坑道・カネヤマ町・試練3）に分けて書き、ch1.ts でまとめる。
 */
import type { DecorObj, ItemObj, MapObj, Script, TriggerObj } from '../types';

/** この章だけで使うフラグ（ほかの章からは読まない） */
export const F1 = {
  /** 1ばんどうろで ソラツギのちずを もらった */
  townMap: 'got_town_map',
  /** 1ばんどうろの むすめから しずくを もらった */
  giftRoute1: 'gift_route1_drops',
  /** 試練1〜3 を こえた（証・まきものを もらったあと） */
  trial1: 'trial1_done',
  trial2: 'trial2_done',
  trial3: 'trial3_done',
  /** ささやきの森で ヨイヤミ団を おいはらった */
  forestClear: 'forest_grunts_gone',
  /** 博士の助手から がくしゅうのわを もらった */
  learnRing: 'got_learn_ring',
  /** カネヤマ坑道で シグレが 去った（ルーンのかけらを 手に入れた） */
  mineClear: 'mine_event_done',
  runeShard: 'got_rune_shard',
  /** 化石を 1つ えらんだ */
  fossilTaken: 'fossil_taken',
  /** 試練3 で つるはしを かりた */
  pickaxe: 'trial3_pickaxe',
} as const;

export const NAMES = {
  prof: 'ツクモはかせ',
  rival: '{rival}',
  assistant: 'はかせの じょしゅ',
  hayate: 'ハヤテ',
  hotaru: 'ホタル',
  tetsuji: 'テツジ',
  shigure: 'シグレ',
  grunt: 'ヨイヤミだんの したっぱ',
  keeper: 'もりばん',
} as const;

/** 落ちている道具。flag は item_<map>_<n> */
export function item(map: string, n: number, x: number, y: number, it: string, opts: { count?: number; hidden?: boolean } = {}): ItemObj {
  return { kind: 'item', x, y, item: it, flag: `item_${map}_${n}`, ...opts };
}

/** 置き物をまとめて置く（同じ絵を何か所にも） */
export function decor(sprite: string, at: [number, number][], opts: Partial<DecorObj> = {}): DecorObj[] {
  return at.map(([x, y]) => ({ kind: 'decor', x, y, sprite, solid: true, ...opts }));
}

/** 一度だけ道具をくれる人 */
export function giftScript(flag: string, first: string[], it: string, count: number, after: string, name?: string): Script {
  return async (s) => {
    if (s.flag(flag)) { await s.say(after, name); return; }
    for (const line of first) await s.say(line, name);
    await s.give(it, count);
    s.set(flag);
  };
}

/**
 * 文字の絵から、置き物（生け垣・岩など）を作る。rows の中の key の文字は地面の文字に置きかえる。
 * 例: hedge(rows, { '%': { sprite: 'bush' } }, '.') → 地形の行と、置き物の配列
 */
export function stamp(rows: string[], keys: Record<string, Partial<DecorObj> & { sprite: string }>, ground = '.'): { rows: string[]; objects: MapObj[] } {
  const objects: MapObj[] = [];
  const out = rows.map((row, y) => [...row].map((c, x) => {
    const k = keys[c];
    if (!k) return c;
    objects.push({ kind: 'decor', x, y, solid: true, ...k });
    return ground;
  }).join(''));
  return { rows: out, objects };
}

/** 風の床（踏むと風に運ばれる）。試練1 で使う */
export interface WindVent { x: number; y: number; path: string; showIf?: string; hideIf?: string }

export function windTriggers(vents: WindVent[]): TriggerObj[] {
  return vents.map((v) => ({
    kind: 'trigger', x: v.x, y: v.y, showIf: v.showIf, hideIf: v.hideIf,
    script: async (s) => {
      s.sfx('jump');
      await s.move('player', v.path, { speed: 2 });
    },
  }));
}
