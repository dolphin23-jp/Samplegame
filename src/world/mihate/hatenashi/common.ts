/**
 * ハテナシの 区域で よく つかう 小さな 道具（人・立て札・道具・会話）。
 */
import type { DecorObj, ItemObj, NpcObj, ScriptCtx, SignObj } from '../../types';

/** 名前つきで 何行も しゃべる */
export async function lines(s: ScriptCtx, name: string | undefined, list: string[]): Promise<void> {
  for (const l of list) await s.say(l, name);
}

/** 落ちている 道具（フラグは item_<map>_<n>） */
export function item(map: string, n: number, x: number, y: number, it: string, opts: Partial<ItemObj> = {}): ItemObj {
  return { kind: 'item', x, y, item: it, flag: `item_${map}_${n}`, ...opts };
}

/** 立て札（landmark を わたすと めじるし） */
export function sign(x: number, y: number, text: string, opts: Partial<SignObj> = {}): SignObj {
  return { kind: 'sign', x, y, text, ...opts };
}

/** 置き物（かたい） */
export function prop(sprite: string, x: number, y: number, opts: Partial<DecorObj> = {}): DecorObj {
  return { kind: 'decor', x, y, sprite, solid: true, ...opts };
}

/** 町の 人（text か script） */
export function person(x: number, y: number, sprite: string, opts: Partial<NpcObj> = {}): NpcObj {
  return { kind: 'npc', x, y, sprite, facing: 'down', move: 'look', ...opts };
}

/** 群れの 1 匹（ハネコマ・アシナミ） */
export function herdMon(x: number, y: number, species: string, level: [number, number], opts: Partial<NpcObj> = {}): NpcObj {
  return {
    kind: 'npc', x, y, sprite: `mon:${species}`, facing: (['down', 'left', 'right', 'up'] as const)[(x + y) % 4], move: 'wander', roam: 3,
    herd: { species, level }, ...opts,
  };
}

const STEP = { right: [1, 0], down: [0, 1], left: [-1, 0], up: [0, -1] } as const;
const BACK = { right: 'l', down: 'u', left: 'r', up: 'd' } as const;
const OPP = { right: 'left', down: 'up', left: 'right', up: 'down' } as const;

/**
 * 人を 主人公の となりまで 歩いて こさせる（あいている 向きを さがし、dist マス 先に 出して 歩かせる）。
 * prefer の 順に さがす。主人公は その 人の ほうを むく
 */
export async function approach(s: ScriptCtx, id: string, dist = 5,
  prefer: readonly (keyof typeof STEP)[] = ['right', 'down', 'left', 'up']): Promise<void> {
  const p = s.pos();
  const pick = await s.ext(({ field }) => {
    for (const d of prefer) {
      let k = 0;
      for (let i = 1; i <= dist; i++) {
        const x = p.x + STEP[d][0] * i;
        const y = p.y + STEP[d][1] * i;
        if (field.blocked(x, y, field.player)) break;
        k = i;
      }
      if (k >= 1) return { d, k };
    }
    return null;
  });
  if (!pick) { s.show(id, p.x, p.y + 1); return; }
  const { d, k } = pick;
  s.show(id, p.x + STEP[d][0] * k, p.y + STEP[d][1] * k);
  s.face(id, OPP[d]);
  if (k > 1) await s.move(id, BACK[d].repeat(k - 1));
  s.face(id, OPP[d]);
  s.face('player', d);
}
