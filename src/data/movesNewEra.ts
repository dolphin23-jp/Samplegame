/**
 * 新環境（30 傑）の 新しい 技 14 種。
 * - すべて extraOnly: true にして、既存種族の自動生成 learnsetOf を 一切ずらさない。
 * - 重力・からをやぶる・グラス先制・確定急所・あまのじゃく専用・スキルリンク5連撃・適応型必中など。
 * - 処理は src/battle/engine/newEra.ts。
 */
import type { MoveData } from './schema';

export const MOVES_NEW_ERA: MoveData[] = [
  { id: 'moudoku_shio', name: 'もうどくのしお', type: 'water', cat: 'spec', power: 90, acc: 100, pp: 10, status: 'psn', statusChance: 30, special: 'venom_tide', extraOnly: true, desc: 'どくの じょうたいの あいてには いりょく 1.5ばい。ときどき どくに する。' },
  { id: 'homura_odori', name: 'ほむらのおどり', type: 'fire', cat: 'spec', power: 80, acc: 100, pp: 10, boosts: { spa: 1 }, boostSelf: true, boostChance: 50, extraOnly: true, desc: 'ほのおを まとい まいながら こうげき。はんぶんの かくりつで とくこうが あがる。' },
  { id: 'kogane_ame', name: 'こがねのあめ', type: 'steel', cat: 'spec', power: 115, acc: 100, pp: 5, boosts: { spa: -1 }, boostSelf: true, extraOnly: true, desc: 'こがねの つぶてを あめのように ふらせる。じぶんの とくこうが さがる。' },
  { id: 'raihyou_yaiba', name: 'らいひょうのやいば', type: 'ice', cat: 'spec', power: 85, acc: 100, pp: 10, special: 'electric_ice', extraOnly: true, desc: 'いなずまのにわの ときは かならず あたり いりょくも 1.3ばいに なる。' },
  { id: 'yume_hadou', name: 'ゆめうつつのはどう', type: 'psychic', cat: 'spec', power: 80, acc: 100, pp: 10, flags: ['pulse'], special: 'psychic_pulse', extraOnly: true, desc: 'ゆめうつつのにわの ときは いりょくが 1.5ばいに なる はどう。' },
  { id: 'ishitsubute_gatling', name: 'いわつぶてうち', type: 'rock', cat: 'phys', power: 50, acc: 100, pp: 20, prio: 1, extraOnly: true, desc: 'するどい いわを すばやく とばす。かならず さきに こうげきできる。' },
  { id: 'omori_juuryoku', name: 'おもりのじゅうりょく', type: 'psychic', cat: 'status', power: 0, acc: 0, pp: 5, target: 'field', special: 'gravity', extraOnly: true, desc: '5ターンの あいだ じゅうりょくを つよく し わざが あたりやすく なり ういている ものも じめんに おちる。' },
  { id: 'daijishin_crash', name: 'だいじしんくだき', type: 'ground', cat: 'phys', power: 120, acc: 80, pp: 5, flags: ['contact', 'quake'], extraOnly: true, desc: 'だいちごと くだく おおわざ。あたりにくいが じゅうりょくの ときは かならず あたる。' },
  { id: 'itten_nerai', name: 'いってんねらい', type: 'water', cat: 'spec', power: 75, acc: 100, pp: 10, crit: 3, extraOnly: true, desc: 'いってんを ねらいすまして うつ。かならず きゅうしょに あたる。' },
  { id: 'gyakufuu_kairiki', name: 'ぎゃくふうのかいりき', type: 'fighting', cat: 'phys', power: 120, acc: 100, pp: 5, flags: ['contact'], boosts: { atk: -1, def: -1 }, boostSelf: true, extraOnly: true, desc: 'ありったけの ちからで たたきつける。じぶんの こうげきと ぼうぎょが さがる。' },
  { id: 'gorengeki', name: 'ごれんげき', type: 'fighting', cat: 'phys', power: 25, acc: 100, pp: 15, flags: ['contact'], hits: [2, 5], extraOnly: true, desc: 'すばやい れんぞくの うちこみで 2〜5かい こうげきする。' },
  { id: 'kara_yaburi', name: 'からをやぶる', type: 'normal', cat: 'status', power: 0, acc: 0, pp: 15, target: 'self', boosts: { def: -1, spd: -1, atk: 2, spa: 2, spe: 2 }, boostSelf: true, extraOnly: true, desc: 'からを やぶって まもりが さがる かわりに こうげき・とくこう・すばやさが ぐんと あがる。' },
  { id: 'wakaba_slash', name: 'わかばスラッシュ', type: 'grass', cat: 'phys', power: 60, acc: 100, pp: 20, flags: ['contact', 'slice'], special: 'grassy_glide', extraOnly: true, desc: 'わかばのにわの ときは かならず さきに こうげきできる。' },
  { id: 'yamiyo_mai', name: 'やみよのまい', type: 'dark', cat: 'spec', power: 90, acc: 0, pp: 10, special: 'adaptive_cat', extraOnly: true, desc: 'かならず あたる。じぶんの こうげきと とくこうの たかいほうで こうげきする。' },
];
