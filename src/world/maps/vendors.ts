/**
 * もちもの屋（よろずやの すみに いる 2 人めの 店員）。たたかいの もちものと わざのまきもの を うる。
 * 町ごとの 品ぞろえは ここに まとめる（よろずや の 品ぞろえ とは べつ）。shopHouse の extra に くわえて つかう。
 * 試練の あかしが ふえると 品物が ふえる。
 */
import type { NpcObj, Script } from '../types';

interface Stock { items: string[]; more?: { badges: number; items: string[] }[] }

const NAME = 'もちもの うり';

/** 町ごとの 品ぞろえ（おおまかに 旅の じゅんばん） */
export const HELD_STOCK: Record<string, Stock> = {
  // ミナト（あかし 3 こ のころ）: きのみ と てがるな もちもの
  minato: {
    items: ['bite_berry', 'full_berry', 'clear_berry', 'power_band', 'wise_glasses', 'wide_lens', 'crit_lens'],
    more: [{ badges: 4, items: ['long_clay', 'spike_helmet'] }],
  },
  // シオサイ（あめの 町）
  shiosai: {
    items: ['full_berry', 'clear_berry', 'amaoto_rock', 'charm_water', 'charm_electric', 'long_clay', 'battle_vest'],
    more: [{ badges: 5, items: ['moss', 'super_belt'] }],
  },
  // ホムラ（ひでりの 町）
  homura: {
    items: ['full_berry', 'clear_berry', 'kagerou_rock', 'sunadokei_rock', 'charm_fire', 'charm_ground', 'charm_rock',
      'endure_sash', 'super_belt', 'ember_orb', 'poison_orb'],
    more: [{ badges: 6, items: ['moss', 'power_orb', 'battle_vest'] }],
  },
  // ツキミヤ（フィールドの まきもの と こだわりの もちもの）
  tsukimiya: {
    items: ['full_berry', 'clear_berry', 'yukimuro_rock', 'niwa_stake', 'tm42', 'tm43', 'moss', 'power_orb',
      'one_band', 'one_glasses', 'one_scarf', 'future_shard', 'charm_psychic', 'charm_ghost', 'charm_fairy'],
    more: [{ badges: 7, items: ['tm41', 'tm44'] }],
  },
  // アマツシマ（ぜんぶ そろう）
  amatsushima: {
    items: ['full_berry', 'clear_berry', 'kagerou_rock', 'amaoto_rock', 'sunadokei_rock', 'yukimuro_rock', 'niwa_stake',
      'tm41', 'tm42', 'tm43', 'tm44', 'moss', 'power_orb', 'one_band', 'one_glasses', 'one_scarf', 'endure_sash',
      'super_belt', 'battle_vest', 'spike_helmet', 'future_shard', 'long_clay', 'charm_dragon', 'charm_flying', 'charm_steel'],
  },
};

/** もちもの屋の 店員（x, y は よろずや の なか） */
export function heldVendor(town: keyof typeof HELD_STOCK, x: number, y: number, facing: NpcObj['facing'] = 'down'): NpcObj {
  const st = HELD_STOCK[town];
  const script: Script = async (s) => {
    await s.say('もちものの みせ だよ。 もたせて おくと\nたたかいで やくに たつ ものばかり！', NAME);
    const n = s.badges();
    const list = [...st.items];
    for (const m of st.more ?? []) if (n >= m.badges) for (const it of m.items) if (!list.includes(it)) list.push(it);
    await s.shop(list);
    await s.say('じょうずに もたせて あげてね。', NAME);
  };
  return { kind: 'npc', x, y, sprite: 'man', facing, move: 'still', script };
}
