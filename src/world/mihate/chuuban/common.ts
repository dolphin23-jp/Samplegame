/**
 * 中盤・ヨツツジで つかう 部屋の ひな形（いこいのいえ・よろずや・いえ）。モトイの 部屋（motoi_rooms.ts）と おなじ ことば・曲。
 */
import { HEAL_ENTRY, healHouse, HOUSE_ENTRY, reliefScript, restScript, SHOP_ENTRY, shopHouse, smallHouse, type Exit } from '../../maps/common';
import type { MapDef, MapObj, Script } from '../../types';

export { HEAL_ENTRY, HOUSE_ENTRY, SHOP_ENTRY };

/** ひな形の 人の ことばを かえる */
export function reword(def: MapDef, id: string, script: Script): void {
  for (const o of def.objects ?? []) if (o.kind === 'npc' && o.id === id) o.script = script;
}

/** いこいのいえ（12×9。入る ところは HEAL_ENTRY） */
export function mhHeal(id: string, name: string, exit: Exit, extra: MapObj[] = []): MapDef {
  const def = healHouse(id, name, exit, extra);
  reword(def, 'nurse', async (s) => {
    const n = 'うけつけ';
    await s.say('いこいのいえへ ようこそ。\nモンスターを やすませますか？', n);
    if (!(await s.yesno('モンスターを やすませますか？'))) { await s.say('また いつでも どうぞ。', n); return; }
    await s.heal();
    await s.say('はい、 みんな げんきに\nなりましたよ。 いって らっしゃい！', n);
    await reliefScript(s);
    await restScript(s);
  });
  return def;
}

/** よろずや（10×8。入る ところは SHOP_ENTRY）。stock は いつも、more は 証の 数で ふえる */
export function mhShop(id: string, name: string, exit: Exit, stock: string[], more: { badges: number; items: string[] }[] = [],
  extra: MapObj[] = []): MapDef {
  const def = shopHouse(id, name, exit, stock, more, extra);
  reword(def, 'clerk', async (s) => {
    const n = 'てんいん';
    await s.say('いらっしゃいませ！\nたびの そなえは よろずやで！', n);
    const list = [...stock];
    for (const m of more) if (s.badges() >= m.badges) for (const it of m.items) if (!list.includes(it)) list.push(it);
    await s.shop(list);
    await s.say('ありがとう ございました！', n);
  });
  return def;
}

/** いえ（10×8。入る ところは HOUSE_ENTRY） */
export function mhHouse(id: string, name: string, exit: Exit, people: MapObj[], style: 'a' | 'b' = 'a'): MapDef {
  return { ...smallHouse(id, name, exit, people, style), bgm: 'mh_home' };
}

