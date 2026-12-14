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
  // ハコベの 相棒（hakobe_partner）は ヤドモチ（docs/v2/STORY.md §9.1）。
  // 背中の 絵（hakobe_back）も まだ ないので、正面の 絵（girl）を こちらの 側にも 出す。
  {
    id: 'hakobe_tag1', cls: 'ナガメの じょしゅ', name: 'ハコベ', sprite: 'girl', ai: 2,
    party: [{ species: 'yadomochi', level: 12 }, { species: 'chunpi', level: 11 }],
    tiers: {
      0: [{ species: 'yadomochi', level: 12 }, { species: 'chunpi', level: 11 }],
      1: [{ species: 'yadomochi', level: 19 }, { species: 'tsumujidori', level: 18 }],
      2: [{ species: 'yadomochi', level: 26 }, { species: 'tsumujidori', level: 25 }],
    },
  },
  // 第2幕の タッグ（2 つめの 幹部の できごと。mh_yohaku_inc == 4。相手は 幹部と ぬりて：証 3 / 4 / 5 で エース 36 / 43 / 50）
  {
    id: 'hakobe_tag2', cls: 'ナガメの じょしゅ', name: 'ハコベ', sprite: 'mh_hakobe', ai: 2,
    party: [{ species: 'yadomochi', level: 42 }, { species: 'kazamidori', level: 41 }],
    tiers: {
      3: [{ species: 'yadomochi', level: 35 }, { species: 'kazamidori', level: 34 }],
      4: [{ species: 'yadomochi', level: 42 }, { species: 'kazamidori', level: 41 }],
      5: [{ species: 'yadomochi', level: 49 }, { species: 'kazamidori', level: 48 }],
    },
  },
  // 第2幕の タッグ（2 つめの できごと。ネユキの みずうみ: カスレと ぬりての 2 人組。段階 3 / 4 / 5）。
  // ハコベの 相棒は ここで 大きく なる（ツムジドリ → カザミドリ）。
  {
    id: 'hakobe_tag2_ne', cls: 'ナガメの じょしゅ', name: 'ハコベ', sprite: 'girl', ai: 2,
    party: [{ species: 'yadomochi', level: 38 }, { species: 'kazamidori', level: 37 }],
    tiers: {
      3: [{ species: 'yadomochi', level: 35 }, { species: 'kazamidori', level: 34 }],
      4: [{ species: 'yadomochi', level: 42 }, { species: 'kazamidori', level: 41 }],
      5: [{ species: 'yadomochi', level: 49 }, { species: 'kazamidori', level: 48 }],
    },
  },
  // 第2幕の タッグ（ソコゾラが 2 つめの できごとの とき。ほしぞこの ほら: ボカシと ぬりて。段階 3 / 4 / 5）。
  // ハコベの ツムジドリが カザミドリに しんか した（ヤドモチは しんか しない。姿の かわる 持ち物の 絵が できたら もたせる）
  {
    id: 'hakobe_tag2', cls: 'ナガメの じょしゅ', name: 'ハコベ', sprite: 'girl', ai: 2,
    party: [{ species: 'yadomochi', level: 42 }, { species: 'kazamidori', level: 41 }],
    tiers: {
      3: [{ species: 'yadomochi', level: 35 }, { species: 'kazamidori', level: 34 }],
      4: [{ species: 'yadomochi', level: 42 }, { species: 'kazamidori', level: 41 }],
      5: [{ species: 'yadomochi', level: 49 }, { species: 'kazamidori', level: 48 }],
    },
  },
  // 第3幕の タッグ（2 つめの できごと。mh_yohaku_inc == 7。ミシラズの かがみじま: ニジミと ぬりて。段階 6 / 7 で エース 57 / 62）
  {
    id: 'hakobe_tag3', cls: 'ナガメの じょしゅ', name: 'ハコベ', sprite: 'mh_hakobe', ai: 2,
    party: [{ species: 'yadomochi', level: 55 }, { species: 'kazamidori', level: 54 }],
    tiers: {
      6: [{ species: 'yadomochi', level: 55 }, { species: 'kazamidori', level: 54 }],
      7: [{ species: 'yadomochi', level: 60 }, { species: 'kazamidori', level: 59 }],
    },
  },
  // 第3幕の タッグ（2 つめの できごと。mh_yohaku_inc == 7。あまのふちの きりぶえの やぐら: カスレと ぬりて。段階 6 / 7）
  {
    id: 'hakobe_tag3_am', cls: 'ナガメの じょしゅ', name: 'ハコベ', sprite: 'girl', ai: 2,
    party: [{ species: 'yadomochi', level: 60 }, { species: 'kazamidori', level: 60 }],
    tiers: {
      6: [{ species: 'yadomochi', level: 56 }, { species: 'kazamidori', level: 56 }],
      7: [{ species: 'yadomochi', level: 61 }, { species: 'kazamidori', level: 61 }],
    },
  },
  // 第3幕の おわり（きりの ね: カスレと ニジミ。証 7 / 8。エース 66）。いちばん つよい ハコベ。
  // みなとの 霧で みつけた ミナワも つれて くる（world/mihate/climax/kirinone.ts）
  {
    id: 'hakobe_tag4', cls: 'ナガメの じょしゅ', name: 'ハコベ', sprite: 'mh_hakobe', ai: 2,
    party: [{ species: 'yadomochi', level: 66 }, { species: 'kazamidori', level: 66 }, { species: 'minawa', level: 65 }],
    tiers: {
      7: [{ species: 'yadomochi', level: 64 }, { species: 'kazamidori', level: 64 }, { species: 'minawa', level: 63 }],
      8: [{ species: 'yadomochi', level: 66 }, { species: 'kazamidori', level: 66 }, { species: 'minawa', level: 65 }],
    },
  },
  // 中盤（ヒトスジの わたし）で 組む ケイ。ケイの 1 匹めの 2 だんめ（Lv 33）と ソラウタイ。
  // _a: 主人公 くさ → ケイ ほのお、_b: ほのお → みず、_c: みず → くさ（mihate/story.ts の keiTrainerId）
  ...(['susurou', 'namibari', 'shidabaku'] as const).map((m, i): PartnerDef => ({
    id: `kei_tag_mid_${'abc'[i]}`, cls: 'みならい', name: 'ケイ', sprite: 'mh_kei', ai: 2,
    party: [{ species: m, level: 33 }, { species: 'sorautai', level: 32 }],
  })),
];

export const PARTNERS: Record<string, PartnerDef> = {};
for (const p of PARTNER_LIST) {
  if (PARTNERS[p.id]) console.warn(`タッグの 味方 id が かぶっています: ${p.id}`);
  PARTNERS[p.id] = p;
}
