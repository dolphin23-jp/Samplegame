/**
 * ダブルバトル深化用 新技 8 種（すべて extraOnly: true・doubles: true）。
 * 既存種族の自動生成レベル技をずらさず、まきもの・きたえや・施設/PWT 構成で広く使える。
 */
import type { MoveData } from './schema';

export const MOVES_DOUBLES: MoveData[] = [
  {
    id: 'bashogae', name: 'ばしょがえ', type: 'psychic', cat: 'status', power: 0, acc: 0, pp: 15, prio: 2,
    target: 'self', special: 'ally_switch', doubles: true, extraOnly: true,
    desc: 'ふしぎな ちからで となりの みかたと たちいちを いれかえる。',
  },
  {
    id: 'hayawaza_guard', name: 'はやわざガード', type: 'fighting', cat: 'status', power: 0, acc: 0, pp: 15, prio: 3,
    target: 'allySide', special: 'fast_guard', doubles: true, extraOnly: true,
    desc: 'そのターン じぶんと みかたへの せんせいわざを すべて ふせぐ。',
  },
  {
    id: 'kakegoe_coach', name: 'かけごえコーチ', type: 'fighting', cat: 'status', power: 0, acc: 0, pp: 10,
    target: 'ally', special: 'coaching', doubles: true, extraOnly: true,
    desc: 'かけごえで みかたを きたえ こうげきと ぼうぎょを あげる。',
  },
  {
    id: 'inochi_shizuku', name: 'いのちのしずく', type: 'water', cat: 'status', power: 0, acc: 0, pp: 10,
    target: 'allySide', special: 'life_dew', doubles: true, extraOnly: true,
    desc: 'みずの しずくを ふらせ じぶんと みかたの HPを 4ぶんの1 かいふくする。',
  },
  {
    id: 'osusowake_dama', name: 'おすそわけだま', type: 'bug', cat: 'spec', power: 90, acc: 100, pp: 15,
    target: 'any', special: 'pollen_puff', doubles: true, extraOnly: true,
    desc: 'あいてには 90の だんごを なげ みかたには HPはんぶん かいふくの おすそわけ。',
  },
  {
    id: 'sakiyuzuri', name: 'さきゆずり', type: 'normal', cat: 'status', power: 0, acc: 0, pp: 15,
    target: 'ally', special: 'after_you', doubles: true, extraOnly: true,
    desc: 'となりの みかたに じゅんばんを ゆずり つづけて すぐ うごかせる。',
  },
  {
    id: 'te_wo_toriau', name: 'てをとりあう', type: 'fairy', cat: 'status', power: 0, acc: 0, pp: 10,
    target: 'ally', special: 'psych_up_ally', doubles: true, extraOnly: true,
    desc: 'みかたの あがった のうりょくを じぶんにも うつして きょうゆうする。',
  },
  {
    id: 'renkei_attack', name: 'れんけいアタック', type: 'normal', cat: 'phys', power: 75, acc: 100, pp: 15,
    flags: ['contact'], special: 'focus_fire', doubles: true, extraOnly: true,
    desc: 'おなじ ターンに みかたが こうげきした あいてを ねらうと いりょく 1.3ばい。',
  },
];
