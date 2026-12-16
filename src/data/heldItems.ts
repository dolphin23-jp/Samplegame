/**
 * もちものの 追加と 店の ねだん。
 * - 天気を のばす いわ 4 つ（はれ・あめ・すなあらし・ゆき が 8 ターン）と フィールドを のばす くい。
 * - もとから ある もちもの（いやしのこけ など）は ねだんが 0 で 買えなかったので、店に ならべる ための ねだんを つける。
 * items.ts の ITEM_LIST が EXTRA_HELD を くわえ、withShopPrice を とおす。売る ときは はんがく。
 */
import type { ItemData } from './schema';

export const EXTRA_HELD: ItemData[] = [
  { id: 'kagerou_rock', name: 'かげろうのいわ', pocket: 'held', price: 2000, held: 'heat_rock', desc: 'もたせると ひざしを つよく した とき 6ターン つづく。' },
  { id: 'amaoto_rock', name: 'あまおとのいわ', pocket: 'held', price: 2000, held: 'damp_rock', desc: 'もたせると あめを ふらせた とき 6ターン つづく。' },
  { id: 'sunadokei_rock', name: 'すなどけいのいわ', pocket: 'held', price: 2000, held: 'smooth_rock', desc: 'もたせると すなあらしを おこした とき 6ターン つづく。' },
  { id: 'yukimuro_rock', name: 'ゆきむろのいわ', pocket: 'held', price: 2000, held: 'icy_rock', desc: 'もたせると ゆきを ふらせた とき 6ターン つづく。' },
  { id: 'niwa_stake', name: 'にわつなぎのくい', pocket: 'held', price: 2500, held: 'terrain_extender', desc: 'もたせると フィールドを はった とき 8ターン つづく。' },
  // フロンティア向け 対戦もちもの
  { id: 'heavy_boots', name: 'あつぞこブーツ', pocket: 'held', price: 4000, held: 'heavy_duty_boots', desc: 'もたせると ばに でた ときの しかけの こうかを うけない。' },
  { id: 'clear_amulet', name: 'クリアチャーム', pocket: 'held', price: 4000, held: 'clear_amulet', desc: 'もたせると あいての わざや とくせいで のうりょくが さがらない。' },
  { id: 'covert_cloak', name: 'おんみつマント', pocket: 'held', price: 4000, held: 'covert_cloak', desc: 'あいての わざの ついかこうかを ふせぎ しかけダメージを はんぶんに する。' },
  { id: 'weakness_policy', name: 'じゃくてんほけん', pocket: 'held', price: 4000, held: 'weakness_policy', desc: 'ばつぐんの わざを すこし よわめ こうげきと とくこうが ぐーんと あがる。' },
  { id: 'loaded_dice', name: 'いかさまダイス', pocket: 'held', price: 4000, held: 'loaded_dice', desc: 'もたせると れんぞくわざが 4〜5かい あたりやすく なる。' },
  { id: 'air_balloon', name: 'ふうせん', pocket: 'held', price: 3000, held: 'air_balloon', desc: 'もたせると ういて じめんわざを うけない。 こうげきで われる。' },
  { id: 'mental_herb', name: 'メンタルハーブ', pocket: 'held', price: 2000, held: 'mental_herb', desc: 'ちょうはつや アンコールや こんらんを 1かいだけ すぐ なおす。' },
  // 戦術もちもの第2弾（サイクル・ハーブ・コンボ・半減実）
  { id: 'eject_button', name: 'にげだしボタン', pocket: 'held', price: 4000, held: 'eject_button', desc: 'こうげきを うけて たえると じぶんから ひかえと こうたいする。' },
  { id: 'eject_pack', name: 'ひきかえしパック', pocket: 'held', price: 4000, held: 'eject_pack', desc: 'のうりょくが さがると こうたいし ひかえに 1ターン まもりの かぜを わたす。' },
  { id: 'red_card', name: 'おいはらいカード', pocket: 'held', price: 4000, held: 'red_card', desc: 'こうげきを うけて たえると あいてを むりやり こうたいさせる。' },
  { id: 'white_herb', name: 'しろいハーブ', pocket: 'held', price: 3000, held: 'white_herb', desc: 'さがった のうりょくを 1かいだけ もどし HPも すこし かいふくする。' },
  { id: 'power_herb', name: 'ちからハーブ', pocket: 'held', price: 3000, held: 'power_herb', desc: 'ためる わざを 1かいだけ ためずに すぐ だせる。' },
  { id: 'throat_spray', name: 'のどスプレー', pocket: 'held', price: 3000, held: 'throat_spray', desc: 'おとの わざを 1.1ばいに し つかうと 1かいだけ とくこうが あがる。' },
  { id: 'room_service', name: 'さかさまベル', pocket: 'held', price: 3000, held: 'room_service', desc: 'さかさまのへやの とき 1かいだけ すばやさが さがる。' },
  { id: 'iron_ball', name: 'おもりだま', pocket: 'held', price: 2500, held: 'iron_ball', desc: 'すばやさが はんぶんに なり ういていても じめんわざが あたる。' },
  { id: 'metronome_item', name: 'リズムメトロ', pocket: 'held', price: 3500, held: 'metronome', desc: 'おなじ わざを つづけて だすほど いりょくが あがる。' },
  { id: 'punch_glove', name: 'なぐりのてぶくろ', pocket: 'held', price: 4000, held: 'punch_glove', desc: 'パンチわざが 1.2ばいに なり ふれずに こうげきできる。' },
  { id: 'shell_bell', name: 'かいがらのすず', pocket: 'held', price: 3500, held: 'shell_bell', desc: 'こうげきで あたえた ダメージに おうじて HPを すこし かいふくする。' },
  { id: 'resist_fire', name: 'ひよけのみ', pocket: 'held', price: 1500, held: 'resist_berry', heldType: 'fire', desc: 'ばつぐんの ほのおわざを 1かいだけ はんぶんに よわめる。' },
  { id: 'resist_water', name: 'みずよけのみ', pocket: 'held', price: 1500, held: 'resist_berry', heldType: 'water', desc: 'ばつぐんの みずわざを 1かいだけ はんぶんに よわめる。' },
  { id: 'resist_ice', name: 'しもよけのみ', pocket: 'held', price: 1500, held: 'resist_berry', heldType: 'ice', desc: 'ばつぐんの こおりわざを 1かいだけ はんぶんに よわめる。' },
  { id: 'resist_ground', name: 'つちよけのみ', pocket: 'held', price: 1500, held: 'resist_berry', heldType: 'ground', desc: 'ばつぐんの じめんわざを 1かいだけ はんぶんに よわめる。' },
  { id: 'resist_fighting', name: 'うちよけのみ', pocket: 'held', price: 1500, held: 'resist_berry', heldType: 'fighting', desc: 'ばつぐんの かくとうわざを 1かいだけ はんぶんに よわめる。' },
  { id: 'resist_fairy', name: 'まよけのみ', pocket: 'held', price: 1500, held: 'resist_berry', heldType: 'fairy', desc: 'ばつぐんの フェアリーわざを 1かいだけ はんぶんに よわめる。' },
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
