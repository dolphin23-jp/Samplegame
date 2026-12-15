/**
 * もちものの 追加と 店の ねだん。
 * - 天気を のばす いわ 4 つ（はれ・あめ・すなあらし・ゆき が 8 ターン）と フィールドを のばす くい。
 * - もとから ある もちもの（いやしのこけ など）は ねだんが 0 で 買えなかったので、店に ならべる ための ねだんを つける。
 * items.ts の ITEM_LIST が EXTRA_HELD を くわえ、withShopPrice を とおす。売る ときは はんがく。
 */
import type { ItemData } from './schema';

export const EXTRA_HELD: ItemData[] = [
  { id: 'kagerou_rock', name: 'かげろうのいわ', pocket: 'held', price: 2000, held: 'heat_rock', desc: 'もたせると ひざしを つよく した とき 8ターン つづく。' },
  { id: 'amaoto_rock', name: 'あまおとのいわ', pocket: 'held', price: 2000, held: 'damp_rock', desc: 'もたせると あめを ふらせた とき 8ターン つづく。' },
  { id: 'sunadokei_rock', name: 'すなどけいのいわ', pocket: 'held', price: 2000, held: 'smooth_rock', desc: 'もたせると すなあらしを おこした とき 8ターン つづく。' },
  { id: 'yukimuro_rock', name: 'ゆきむろのいわ', pocket: 'held', price: 2000, held: 'icy_rock', desc: 'もたせると ゆきを ふらせた とき 8ターン つづく。' },
  { id: 'niwa_stake', name: 'にわつなぎのくい', pocket: 'held', price: 2500, held: 'terrain_extender', desc: 'もたせると フィールドを はった とき 8ターン つづく。' },
  // フロンティア向け 対戦もちもの
  { id: 'heavy_boots', name: 'あつぞこブーツ', pocket: 'held', price: 4000, held: 'heavy_duty_boots', desc: 'もたせると ばに でた ときの しかけの こうかを うけない。' },
  { id: 'clear_amulet', name: 'クリアチャーム', pocket: 'held', price: 4000, held: 'clear_amulet', desc: 'もたせると あいての わざや とくせいで のうりょくが さがらない。' },
  { id: 'covert_cloak', name: 'おんみつマント', pocket: 'held', price: 4000, held: 'covert_cloak', desc: 'もたせると あいての わざの ついかこうかを うけない。' },
  { id: 'weakness_policy', name: 'じゃくてんほけん', pocket: 'held', price: 4000, held: 'weakness_policy', desc: 'ばつぐんの わざを うけると こうげきと とくこうが ぐーんと あがる。' },
  { id: 'loaded_dice', name: 'いかさまダイス', pocket: 'held', price: 4000, held: 'loaded_dice', desc: 'もたせると れんぞくわざが 4〜5かい あたりやすく なる。' },
  { id: 'air_balloon', name: 'ふうせん', pocket: 'held', price: 3000, held: 'air_balloon', desc: 'もたせると ういて じめんわざを うけない。 こうげきで われる。' },
  { id: 'mental_herb', name: 'メンタルハーブ', pocket: 'held', price: 2000, held: 'mental_herb', desc: 'ちょうはつや アンコールや こんらんを 1かいだけ すぐ なおす。' },
];

/** もとから ある もちものの 店の ねだん */
const HELD_PRICES: Record<string, number> = {
  moss: 4000, power_orb: 4000, one_band: 5000, one_glasses: 5000, one_scarf: 5000, endure_sash: 3000,
  super_belt: 3000, power_band: 2000, wise_glasses: 2000, spike_helmet: 3000, battle_vest: 4000, future_shard: 4000,
  crit_lens: 2000, wide_lens: 2000, long_clay: 2000, ember_orb: 1500, poison_orb: 1500, learn_egg: 8000, luck_coin: 8000,
};

/** タイプ強化の おまもり */
const CHARM_PRICE = 1500;

/** 店の ねだんを あてる（ねだんが 0 の もちものだけ） */
export function withShopPrice(it: ItemData): ItemData {
  if (it.price || it.pocket !== 'held') return it;
  const p = HELD_PRICES[it.id] ?? (it.held === 'type_boost' ? CHARM_PRICE : 0);
  return p ? { ...it, price: p } : it;
}
