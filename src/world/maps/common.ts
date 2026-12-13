/**
 * どの町にもある建物の中（いこいのいえ・よろずや・民家）のひな形と、よく使うイベント。
 * 出口のマット（m）は「下へ歩いて踏む」と外へ出る。入ってきたときはマットの上に上向きで立つ。
 */
import type { Facing } from '../../save/save';
import { restUntil } from '../../game/clock';
import { markRelief, reliefFor } from '../../game/relief';
import type { MapDef, MapObj, NpcObj, Script, ScriptCtx } from '../types';

export interface Exit { to: string; x: number; y: number }

/** 建物の前（扉の 1 つ下）に出るワープ */
function exitWarp(x: number, y: number, e: Exit, facing: Facing = 'down') {
  return { x, y, to: e.to, tx: e.x, ty: e.y, facing };
}

/** いこいのいえの係の人（回復） */
export const healScript: Script = async (s) => {
  await s.say('いこいのいえへ ようこそ！\nここでは モンスターたちを やすませて あげられます。', 'かかりの ひと');
  if (await s.yesno('モンスターたちを やすませますか？')) {
    await s.say('では おあずかり しますね。', 'かかりの ひと');
    await s.heal();
    await s.say('おまたせしました！\nみんな すっかり げんきに なりましたよ。', 'かかりの ひと');
    await reliefScript(s);
    await restScript(s);
  }
  await s.say('また いつでも どうぞ！', 'かかりの ひと');
};

/**
 * お金の きゅうさい（src/game/relief.ts）: お金か カプセルが 少ないとき、1 日 1 回 係の 人が たすけて くれる。
 * どの 町の いこいのいえでも 同じ（本編の 町も このひな形を つかう）。
 */
export async function reliefScript(s: ScriptCtx): Promise<void> {
  const day = s.clock().day;
  const r = await s.ext(({ game }) => {
    const got = reliefFor(game.save, day);
    if (got) markRelief(game.save, day);
    return got;
  });
  if (!r) return;
  await s.say('…… あら、 たびの しきんが\nこころぼそい ようですね。', 'かかりの ひと');
  if (r.money > 0) {
    await s.say('いこいのいえには たびの ひとを\nたすける おかねが あるんです。', 'かかりの ひと');
    s.money(r.money);
    await s.jingle('item');
    await s.say(`{player}は ${r.money}リン うけとった！`);
  }
  if (r.capsules > 0) {
    await s.say('カプセルも すこし\nもって いって くださいね。', 'かかりの ひと');
    await s.give('capsule', r.capsules);
  }
  await s.say('こまった ときは いつでも\nよって くださいね。 1にち 1かい ですよ。', 'かかりの ひと');
}

/**
 * いこいのいえで やすむ（ゲームの とけいの とき だけ。docs/v2/FEATURES.md §2）: あさ（6:00）まで／よる（20:00）まで／このまま。
 * はじめの カーソルと B は「このまま」（いままでと おなじ ながれ）
 */
export async function restScript(s: ScriptCtx): Promise<void> {
  const c = s.clock();
  if (c.real) return;
  const i = await s.choose('すこし やすんで いきますか？', ['あさまで やすむ', 'よるまで やすむ', 'このまま'], true, 2);
  if (i !== 0 && i !== 1) return;
  await s.fadeOut(24);
  const to = restUntil(c, i === 0 ? 'morning' : 'night');
  s.setClock(to.day, to.minute);
  await s.wait(40);
  await s.fadeIn(24);
  await s.say(i === 0 ? 'ぐっすり やすんだ。\nあさに なった！' : 'ゆっくり やすんだ。\nよるに なった！');
}

/** パソコン（ボックス） */
export const pcScript: Script = async (s) => {
  s.sfx('pc');
  await s.say('{player}は パソコンの スイッチを いれた！');
  await s.pc();
};

/** わざの おもいだし */
export const relearnScript: Script = async (s) => {
  await s.say('わしは わざの おもいだし やじゃ。\nわすれた わざを おもいださせて あげよう。 おだいは いらんよ。', 'おもいだし や');
  await s.relearn();
};

/**
 * いこいのいえの中（12×9）。exit は外の扉の 1 つ下のマス。
 * 入るときの着地点は (5, 7)。建物の to/tx/ty には { to: id, tx: 5, ty: 7 } を書く。
 */
export function healHouse(id: string, name: string, exit: Exit, extra: MapObj[] = []): MapDef {
  return {
    id, name, theme: 'indoor', bgm: 'heal', indoor: true,
    rows: [
      '||||||||||||',
      '||||||||||||',
      '|tttttttttt|',
      '|ttKKKKKKtt|',
      '|tttttttttt|',
      '|tttttttttt|',
      '|tttttttttt|',
      '|ttttmttttt|',
      '||||||||||||',
    ],
    objects: [
      { kind: 'npc', id: 'nurse', x: 5, y: 2, sprite: 'nurse', facing: 'down', move: 'still', script: healScript },
      { kind: 'decor', x: 7, y: 2, sprite: 'heal_machine', solid: true },
      { kind: 'decor', x: 2, y: 2, sprite: 'plant', solid: true },
      { kind: 'decor', x: 10, y: 4, sprite: 'pc_terminal', solid: true, script: pcScript },
      { kind: 'decor', x: 1, y: 5, sprite: 'sofa', solid: true },
      { kind: 'decor', x: 1, y: 6, sprite: 'plant', solid: true },
      { kind: 'decor', x: 4, y: 5, sprite: 'rug' },
      ...extra,
    ],
    warps: [exitWarp(5, 7, exit)],
  };
}

/** 入るときの着地点 */
export const HEAL_ENTRY = { tx: 5, ty: 7 };

/** よろずや（10×8）。stock はいつも売る物、more は試練の証の数で増える物 */
export function shopHouse(id: string, name: string, exit: Exit, stock: string[], more: { badges: number; items: string[] }[] = [], extra: MapObj[] = []): MapDef {
  const script: Script = async (s) => {
    await s.say('いらっしゃいませ！ よろずやへ ようこそ。', 'みせの ひと');
    const n = s.badges();
    const list = [...stock];
    for (const m of more) if (n >= m.badges) for (const it of m.items) if (!list.includes(it)) list.push(it);
    await s.shop(list);
    await s.say('ありがとう ございました！', 'みせの ひと');
  };
  return {
    id, name, theme: 'indoor', bgm: 'shop', indoor: true,
    rows: [
      '||||||||||',
      '||||||||||',
      '|ffffffff|',
      '|KKKfffff|',
      '|ffffffff|',
      '|ffffffff|',
      '|fffmffff|',
      '||||||||||',
    ],
    objects: [
      { kind: 'npc', id: 'clerk', x: 2, y: 2, sprite: 'clerk', facing: 'down', move: 'still', script },
      { kind: 'decor', x: 5, y: 2, sprite: 'shelf_goods', solid: true },
      { kind: 'decor', x: 6, y: 2, sprite: 'shelf_goods', solid: true },
      { kind: 'decor', x: 7, y: 2, sprite: 'shelf_goods', solid: true },
      { kind: 'decor', x: 8, y: 2, sprite: 'shelf_goods', solid: true },
      { kind: 'decor', x: 8, y: 5, sprite: 'plant', solid: true },
      { kind: 'decor', x: 6, y: 4, sprite: 'shelf_goods', solid: true },
      { kind: 'decor', x: 7, y: 4, sprite: 'shelf_goods', solid: true },
      ...extra,
    ],
    warps: [exitWarp(4, 6, exit)],
  };
}

export const SHOP_ENTRY = { tx: 4, ty: 6 };

/** ふつうの民家（10×8）。people に住んでいる人を書く（座標は 1〜8, 2〜6 のあたり） */
export function smallHouse(id: string, name: string, exit: Exit, people: (NpcObj | MapObj)[], style: 'a' | 'b' = 'a'): MapDef {
  const deco: MapObj[] = style === 'a'
    ? [
      { kind: 'decor', x: 1, y: 2, sprite: 'bookshelf', solid: true },
      { kind: 'decor', x: 2, y: 2, sprite: 'bookshelf', solid: true },
      { kind: 'decor', x: 7, y: 2, sprite: 'tv', solid: true },
      { kind: 'decor', x: 4, y: 4, sprite: 'table', solid: true },
      { kind: 'decor', x: 8, y: 5, sprite: 'plant', solid: true },
      { kind: 'decor', x: 3, y: 2, sprite: 'window' },
    ]
    : [
      { kind: 'decor', x: 1, y: 2, sprite: 'stove', solid: true },
      { kind: 'decor', x: 2, y: 2, sprite: 'fridge', solid: true },
      { kind: 'decor', x: 6, y: 2, sprite: 'window' },
      { kind: 'decor', x: 5, y: 4, sprite: 'kotatsu', solid: true },
      { kind: 'decor', x: 8, y: 2, sprite: 'vase', solid: true },
      { kind: 'decor', x: 1, y: 5, sprite: 'plant', solid: true },
    ];
  return {
    id, name, theme: 'indoor', bgm: 'home', indoor: true,
    rows: [
      '||||||||||',
      '||||||||||',
      '|ffffffff|',
      '|ffffffff|',
      '|ffffffff|',
      '|ffffffff|',
      '|fffmffff|',
      '||||||||||',
    ],
    objects: [...deco, ...people],
    warps: [exitWarp(4, 6, exit)],
  };
}

export const HOUSE_ENTRY = { tx: 4, ty: 6 };
