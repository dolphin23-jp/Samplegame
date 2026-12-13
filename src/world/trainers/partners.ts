/**
 * タッグバトルの 味方トレーナー（PartnerDef）。イベントで s.battle(あいて, { partner: 'hakobe_tag1' }) と よぶ。
 * 相手は ダブルの TrainerDef（2 人組を 1 つに まとめた もの。world/trainers/doubles.ts と おなじ 形）。
 * こちらの 1 枠めは プレイヤー、2 枠めは 味方トレーナー（AI）。くわしくは docs/DESIGN.md §6.4.4。
 *
 * 手持ちは 戦いの たびに 作りなおす（セーブに 入らず、経験値も もらわない）。証の 数で 段を えらぶ（tiers）。
 * レベルは その ときの 相手（docs/v2/WORLD.md §5）と おなじくらい。
 */
import type { PartnerDef } from '../types';

export const PARTNER_LIST: PartnerDef[] = [
  // 第1幕の タッグ（はじめての ヨハク団。相手は ぬりて 2 人：段階 0 / 1 / 2 で Lv 11〜13 / 18〜20 / 25〜27）。
  // ハコベの 相棒（hakobe_partner）は まだ 種族データに ないので、しおだまりの 水の 子（ウミモウ）で 代わりに する。
  // 背中の 絵（hakobe_back）も まだ ないので、正面の 絵（girl）を こちらの 側にも 出す。
  {
    id: 'hakobe_tag1', cls: 'ナガメの じょしゅ', name: 'ハコベ', sprite: 'girl', ai: 2,
    party: [{ species: 'umimou', level: 12 }, { species: 'chunpi', level: 11 }],
    tiers: {
      0: [{ species: 'umimou', level: 12 }, { species: 'chunpi', level: 11 }],
      1: [{ species: 'umimou', level: 19 }, { species: 'tsumujidori', level: 18 }],
      2: [{ species: 'umimou', level: 26 }, { species: 'tsumujidori', level: 25 }],
    },
  },
];

export const PARTNERS: Record<string, PartnerDef> = {};
for (const p of PARTNER_LIST) {
  if (PARTNERS[p.id]) console.warn(`タッグの 味方 id が かぶっています: ${p.id}`);
  PARTNERS[p.id] = p;
}
