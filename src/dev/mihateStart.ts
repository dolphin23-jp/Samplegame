/**
 * 開発用: ミハテの 旅を 第1幕の 区域の 入口から はじめる（ふだんは あぜみち（sokusen4）の 西の はし。
 * area: 'ashinami' なら つつみみち（sokusen2）の 東の はし、area: 'isago' なら ヨツツジの にしもん の 前）。
 * プロローグ（ニイハリ〜モトイ）を おえた ことに した セーブを つくる（最初の 1 匹・はりばこ・やぶきりナタ）。
 * area: 'neyuki' なら 第1幕と 中盤を おえて ヨツツジに 着いた セーブで、ヨツツジの ひがしの もんから（証 3 こ・しるべの すず。
 *   badges を 4〜5 に すると 第2幕の ほかの 区域を おえた ことに する。tools/dev/pt/mh6.mjs）。
 * area: 'sokozora' なら おなじ セーブで だんだんざか（sokusen7）の ソコゾラへの ほらあなの まえから（tools/dev/pt/mh7.mjs）。
 * area: 'yotsutsuji' なら おなじ セーブで ヨツツジの あずかりやの まえから（タマゴの 通しプレイ。tools/dev/pt/mhegg.mjs）。
 * area: 'noroshi' なら 第2幕の 3 区域（証 6 こ）を おえた セーブで、ヨツツジの ぶんしょの まえから（ケイ 3・院長の 北の ゆるし の まえ。
 *   もぐりめん・かざうけの ほ も もっている。tools/dev/pt/mh8.mjs）。
 * area: 'amanofuchi' なら 第2幕を おえて ノロシに 着いた セーブ（証 6 こ・道具 ぜんぶ・できごと 6）で、あまのふちの 西の 入口から
 *   （ノロシの 東の 出口 from_noroshi の さき。tools/dev/pt/mh10.mjs）。
 * area: 'mishirazu' なら おなじ セーブで ミシラズの うみの ノロシの ふなつき（from_noroshi）から（tools/dev/pt/mh9.mjs）。
 * 第3幕の 区域（amanofuchi・mishirazu）は badges: 7 で もう ひとつの 区域の 証も もつ（できごと 7。ACT3_BADGES）。
 * area: 'toomi' なら 第3幕を おえた セーブ（証 8 こ・できごと 8・C10 mh_toomi_revealed まで。mh_mitsuke_choice は 1）で、
 *   ノロシの きたの みさき（トオミじまへの ワープの てまえ）から。area: 'tensoku' なら その うえ 本拠（F1〜F3）も おえて、
 *   天測の塔 1 かいの 入口から（tools/dev/pt/mh11.mjs）。
 * area: 'noroshi_climax' なら 第3幕の 区域を 1 つ（ミシラズ）おえた セーブ（証 7 こ）で、ノロシの のろし台の まえから
 *   （C5 ツヅリの 寝返りの まえ。よるに するのは 通しプレイの pt.time。tools/dev/pt/mh11c.mjs）。
 * area: 'utsuroi' なら クリアした あと（終章 F4〜F8・mh_game_clear）の セーブで、うつろいじまの ふなつきから。手持ちは レベル 70 の 6 匹
 *   （うつろいの いせき。tools/dev/pt/mh13.mjs）。
 * area: 'kiri_no_ne' なら 証 8 こ・C5〜C8（ふうじ しょこ・霧の ノロシ）を おえた セーブで、ミシラズの うみの きたの はて
 *   （きりの ね の てまえ）から。
 * area: 'postgame' なら 塔も おえて クリアした セーブで、
 *   モトイの いんちょうしつ（クガの まえ）から（クリア後 A。tools/dev/pt/mh12.mjs）。
 * opts.badges で 第1幕の ほかの 区域を おえた ことに できる（証と 道具。証の 数で 1 こ のりくら・2 こ うきぐ。
 * ../world/mihate/toolDelivery.ts と おなじ。tools/dev/pt/mh3.mjs が ベニガラで、mh4.mjs が 中盤で つかう）。
 * 開発サーバーの ときだけ main.ts が window.__devMihate() を 出す（tools/dev/pt/mh1.mjs も これを 使う）。
 * 本番の ビルドには 入らない。
 */
import type { Game } from '../engine/scene';
import type { FieldScene } from '../overworld/field';
import { createMonster } from '../game/monster';
import { newSave } from '../save/save';

/** プロローグで 立つ フラグ（docs/v2/STORY.md §11.31） */
export const MIHATE_PROLOGUE_FLAGS = [
  'mh_intro_done', 'mh_letter_read', 'mh_met_hakobe', 'mh_got_starter', 'mh_kei1_done',
  'mh_stake_w', 'mh_stake_e', 'mh_stake_missing', 'mh_prologue_survey', 'mh_got_compass',
  'mh_left_village', 'mh_arrived_motoi', 'mh_initiated', 'mh_quest_tutorial',
];

/** 最初の 1 匹（0 くさ／1 ほのお／2 みず） */
const STARTERS = ['mebaku', 'hikoro', 'hariko'];

export interface MihateStartOpts {
  starter?: number;
  /** 最初の 1 匹の レベル */
  level?: number;
  map?: string;
  x?: number;
  y?: number;
  /** 手持ちに 足す（[種族, レベル]。通しプレイ用） */
  extra?: [string, number][];
  /** はじめる 区域（入口と 全滅の もどり先。その 区域の 証は badges で もたせない） */
  area?: 'hatenashi' | 'ashinami' | 'isago' | 'neyuki' | 'sokozora' | 'yotsutsuji' | 'noroshi' | 'amanofuchi' | 'mishirazu' | 'toomi' | 'tensoku' | 'noroshi_climax' | 'kiri_no_ne' | 'postgame' | 'utsuroi';
  /**
   * はじめから もっている 証の 数（0〜3。第1幕の ほかの 区域を おえた ことに する）。
   * ワダチ → ヒシ → ベニ の 順（area の 証は とばす）。道具は 数で: 1 こ のりくら、2 こ うきぐ（届けの フラグも 立てる）。
   * 3 こ なら 院長の よびだし（mh_act1_called）まで すんだ ことに して、全滅の もどり先は モトイの いこいのいえの まえ。
   * 第2幕の 区域（area: 'isago'・'neyuki'・'sokozora'）は 3〜5: 第1幕と 中盤（ヨツツジ まで）を おえ、4・5 は ほかの 第2幕の 証も
   * （4 で いわわりづち・よじのぼりづな。もどり先は ヨツツジ）
   */
  badges?: number;
  /** ほかに 立てる フラグ */
  flags?: string[];
  /** ほかに もたせる 道具（id → 数） */
  items?: Record<string, number>;
  /** はじめの 向き（省略は right） */
  facing?: 'up' | 'down' | 'left' | 'right';
}

/** 区域の 入口（全滅の もどり先も ここ）と その 区域の 証 */
const AREA_START = {
  hatenashi: { map: 'sokusen4', x: 1, y: 46, facing: 'right', badge: 'mb_wadachi' },
  ashinami: { map: 'sokusen2', x: 38, y: 40, facing: 'left', badge: 'mb_hishi' },
  isago: { map: 'yotsutsuji', x: 3, y: 29, facing: 'left', badge: 'mb_hari' },
  neyuki: { map: 'yotsutsuji', x: 56, y: 29, facing: 'right', badge: 'mb_kooriana' },
  sokozora: { map: 'sokusen7', x: 33, y: 32, facing: 'down', badge: 'mb_hoshizoko' },
  // あずかりやの もんの まえ（区域の 証は ない）
  yotsutsuji: { map: 'yotsutsuji', x: 42, y: 39, facing: 'up', badge: '' },
  // ぶんしょの まえ（第2幕を おえた ところ。証 6 こ）
  noroshi: { map: 'yotsutsuji', x: 10, y: 15, facing: 'up', badge: '' },
  // 第3幕 東（あまのふちの 西の 入口。区域の 証は 第3幕なので 第2幕までは ぜんぶ もつ）
  amanofuchi: { map: 'amanofuchi', x: 1, y: 64, facing: 'right', badge: 'mb_itadaki' },
  // 第3幕 西: ミシラズの うみの ノロシの ふなつき
  mishirazu: { map: 'mishirazu', x: 109, y: 47, facing: 'left', badge: 'mb_otogi' },
  // 終章（第3幕を おえた ところ。証 8 こ）: ノロシの きたの みさき・天測の塔の 入口
  toomi: { map: 'noroshi', x: 29, y: 2, facing: 'up', badge: '' },
  tensoku: { map: 'tensoku_1f', x: 12, y: 21, facing: 'up', badge: '' },
  // 第3幕の おわり: のろし台の まえ（証 7。あまのふちは まだ）・ミシラズの うみの きたの はて（証 8・C8 の あと）
  noroshi_climax: { map: 'noroshi', x: 20, y: 13, facing: 'up', badge: 'mb_itadaki' },
  kiri_no_ne: { map: 'mishirazu', x: 43, y: 2, facing: 'up', badge: '' },
  // クリア後（エンディングの あと。モトイの いんちょうしつ、クガの まえ）
  postgame: { map: 'motoi_institute_2f', x: 12, y: 5, facing: 'up', badge: '' },
  // クリアした あと: うつろいじまの ふなつき
  utsuroi: { map: 'utsuroi_isle', x: 12, y: 21, facing: 'up', badge: '' },
} as const;

/** 第3幕の おわり（C5〜C8）を おえて きりの ね へ むかう ところの フラグ（climax/flags.ts の CL） */
const CLIMAX_TO_KIRI_FLAGS = [
  'mh_inc_mishirazu', 'mh_inc_amanofuchi', 'mh_trial_itadaki_done', 'mh_am_survey', 'mh_am_kasure_beaten', 'mh_am_tower_broken',
  'mh_no_outpost_talk', 'mh_tsuzuri_defect', 'mh_kei4_done', 'mh_archive_called', 'mh_archive_open', 'mh_noroshi_fog', 'mh_cl_fog_arrive',
];

/** 第3幕（C2〜C10）を おえた ところの フラグ（証 7・8 は mb_otogi・mb_itadaki） */
const ACT3_END_FLAGS = [
  'mh_inc_mishirazu', 'mh_inc_amanofuchi', 'mh_trial_itadaki_done', 'mh_am_survey', 'mh_am_kasure_beaten', 'mh_am_tower_broken',
  'mh_tsuzuri_defect', 'mh_kei4_done', 'mh_archive_open', 'mh_noroshi_fog', 'mh_tag3_done', 'mh_kiri_calmed', 'mh_toomi_revealed',
  'mh_no_outpost_talk', 'mh_no_cape_fog',
];
/** 終章の 本拠（F1〜F3）を おえた ところ */
/** 天測の塔（F4〜F8）を おえて クリアした ところ */
const CLEAR_FLAGS = [
  'mh_te_kuga_arrive', 'mh_kei5_done', 'mh_shiho_e', 'mh_shiho_s', 'mh_shiho_w', 'mh_shiho_n', 'mh_kuga_defeated', 'mh_kizami_done', 'mh_game_clear',
];
const FINALE_BASE_FLAGS = ['mh_to_arrive', 'mh_to_grunt_pass', 'mh_to_camp_talk', 'mh_to_base_enter', 'mh_kasure_last', 'mh_usuzumi_defeated', 'mh_tensoku_open', 'visited_toomi'];
/** クリアした あとの 手持ち（うつろいの いせきの もちこみ用） */
const CLEAR_PARTY: [string, number][] = [['hanekoma', 70], ['kayane', 70], ['kiriga', 70], ['tekage', 70], ['karamusha', 70]];

/** 第2幕の おわり（ケイ 3・北の 峠の 許し・もぐりめん と かざうけの ほ）と ノロシに 着いた ところの フラグ */
const ACT2_END_FLAGS = [
  'mh_kei3_called', 'mh_kei3_done', 'mh_act2_called', 'mh_act2_report', 'mh_tool_mogurimen', 'mh_tool_dive_glide',
  'mh_tag2_done', 'mh_hub3_arrived', 'visited_noroshi',
];

/** 第1幕の おわりと 中盤（ほうこくかい・しるべの すず・ヒトスジの わたし・ヨツツジ）の フラグ */
const MIDPOINT_FLAGS = [
  'mh_kei2_done', 'mh_act1_report', 'mh_tool_bell', 'mh_watashi_vanish', 'mh_vs_bokashi1', 'mh_midpoint_done', 'mh_hub2_arrived',
  'mh_md_hakobe_fog', 'mh_md_sendoff', 'mh_md_arrive', 'mh_md_crossed', 'mh_md_ferry_back', 'mh_yo_welcome',
  'mh_md_current', 'mh_md_fog_lost', 'mh_md_courier', 'mh_md_cave_seen',
  'visited_motoi', 'visited_watashi', 'visited_yotsutsuji',
];
/** 第2幕の ほかの 区域（証 4・5 こめ。はじめる 区域の 証は とばす） */
const ACT2_BADGES: { badge: string; flags: string[] }[] = [
  { badge: 'mb_hari', flags: ['mh_inc_isago'] },
  { badge: 'mb_hoshizoko', flags: ['mh_inc_sokozora'] },
  { badge: 'mb_kooriana', flags: ['mh_inc_neyuki'] },
];

/** 証ごとに 立てる フラグ（その 区域を おえた ことに する） */
const BADGE_STEPS: { badge: string; flags: string[] }[] = [
  {
    badge: 'mb_wadachi',
    flags: [
      'mh_met_tabi', 'mh_wadachi_asked', 'mh_young_n', 'mh_young_sw', 'mh_inc_hatenashi', 'mh_tag1_done', 'mh_abumi_back',
      'mh_st_hatenashi_1', 'mh_st_hatenashi_2', 'mh_st_hatenashi_3', 'mh_ha_survey', 'mh_wd_arrive', 'mh_wd_reunion',
      'mh_trial_wadachi_done', 'mh_wd_delivered',
    ],
  },
  {
    badge: 'mb_hishi',
    flags: [
      'mh_takayuka_asked', 'mh_as_arrive', 'mh_as_child', 'mh_inc_ashinami', 'mh_tag1_done', 'mh_hishi_back',
      'mh_st_ashinami_1', 'mh_st_ashinami_2', 'mh_st_ashinami_3', 'mh_as_survey', 'mh_trial_takayuka_done', 'mh_ty_delivered',
    ],
  },
  {
    badge: 'mb_beni',
    flags: [
      'mh_benigara_asked', 'mh_inc_benigara', 'mh_tag1_done', 'mh_hani_back', 'mh_st_benigara_1', 'mh_st_benigara_2',
      'mh_st_benigara_3', 'mh_be_survey', 'mh_trial_benigara_done', 'mh_be_delivered',
      'mh_be_hani_seen', 'mh_be_slide_open', 'mh_be_mine_heard', 'mh_be_grunts_beaten', 'mh_be_miners_saved', 'mh_be_hakobe_mine',
      'mh_be_cairn1', 'mh_be_cairn2', 'mh_be_cairn3', 'mh_be_cairn4', 'mh_be_cairn5', 'mh_be_cairns_done', 'mh_be_trial_open',
      'mh_be_trial_guide',
    ],
  },
];
/** 証の 数で とどく 道具（toolDelivery.ts の TOOL_FLAGS と おなじ 順） */
const TOOLS_BY_COUNT: [string, string][] = [['norikura', 'mh_tool_norikura'], ['ukigu', 'mh_tool_ukigu']];

/** 第3幕の 区域の 証（もう ひとつの 区域を おえた ことに する ときに つかう。badges: 7） */
const ACT3_BADGES = [
  { badge: 'mb_otogi', flags: ['mh_inc_mishirazu', 'mh_trial_mitsuke_done', 'mh_mi_nijimi_beaten', 'mh_mi_delivered'] },
  { badge: 'mb_itadaki', flags: ['mh_inc_amanofuchi', 'mh_trial_itadaki_done'] },
];
/** プロローグ あとの セーブに して、区域の 入口（ふだんは あぜみちの 西の はし）から はじめる */
export async function enterMihate(game: Game, opts: MihateStartOpts = {}): Promise<FieldScene> {
  const { FieldScene } = await import('../overworld/field');
  const keep = game.save.settings;
  const s = newSave('mihate');
  s.settings = keep;
  s.started = true;
  s.name = game.save.name || 'ユウ';
  s.rival = 'ケイ';
  const starter = opts.starter ?? 1;
  const mon = createMonster(STARTERS[starter] ?? 'hikoro', opts.level ?? 13);
  s.party = [mon, ...(opts.extra ?? []).map(([sp, lv]) => createMonster(sp, lv))];
  s.seen = s.party.map((m) => m.species);
  s.caught = [...s.seen];
  s.vars.starter = starter;
  for (const f of MIHATE_PROLOGUE_FLAGS) s.flags[f] = true;
  Object.assign(s.bag, { sokuzucho: 1, wansho: 1, harikobako: 1, yabukiri: 1, capsule: 10, drop_s: 5 });
  s.money = 3000;
  const at = AREA_START[opts.area ?? 'hatenashi'];
  // 第2幕の 3 区域を おえた（ノロシは ヨツツジの ぶんしょの まえ、あまのふちは ノロシに 着いた あと）
  const postgame = opts.area === 'postgame';
  const cleared = opts.area === 'utsuroi';
  const finale = opts.area === 'toomi' || opts.area === 'tensoku' || postgame || cleared;
  const climax = opts.area === 'noroshi_climax' || opts.area === 'kiri_no_ne';
  const act2done = opts.area === 'noroshi' || opts.area === 'amanofuchi' || opts.area === 'mishirazu' || finale || climax;
  const act3 = opts.area === 'amanofuchi' || opts.area === 'mishirazu' || finale || climax;
  const act2 = act2done || opts.area === 'isago' || opts.area === 'neyuki' || opts.area === 'sokozora' || opts.area === 'yotsutsuji';
  const n = act2 ? 3 : Math.max(0, Math.min(3, opts.badges ?? 0));
  const steps = BADGE_STEPS.filter((b) => !opts.area || b.badge !== at.badge).slice(0, n);
  for (const step of steps) {
    s.badges.push(step.badge);
    for (const f of step.flags) s.flags[f] = true;
    // ヨハク団の できごとも 1 つ ずつ すんだ ことに する
    s.vars.mh_yohaku_inc = (s.vars.mh_yohaku_inc ?? 0) + 1;
  }
  for (const [tool, flag] of TOOLS_BY_COUNT.slice(0, n)) { s.bag[tool] = 1; s.flags[flag] = true; }
  if (n > 0) s.flags.mh_kei_cameo1 = true;
  // 証 3 こ: 院長の よびだし（toolDelivery.ts が 3 こめの あとに 立てる）
  if (steps.length >= 3) s.flags.mh_act1_called = true;
  if (act2) {
    // 第2幕: ほうこくかい・中盤を おえて ヨツツジに 着いた ところ（しるべの すず）。証 4・5 は 第2幕の ほかの 区域
    for (const f of MIDPOINT_FLAGS) s.flags[f] = true;
    s.bag.shirube_bell = 1;
    s.money = 20000;
    const more = act2done ? 3 : Math.max(0, Math.min(2, (opts.badges ?? 3) - 3));
    for (const b of ACT2_BADGES.filter((x) => x.badge !== at.badge).slice(0, more)) {
      s.badges.push(b.badge);
      for (const f of b.flags) s.flags[f] = true;
      s.vars.mh_yohaku_inc = (s.vars.mh_yohaku_inc ?? 0) + 1;
    }
    // 証 4 の 届け（いわわりづち・よじのぼりづな）は 第2幕の さいしょの 証で とどく
    if (more >= 1) { s.bag.iwawari = 1; s.bag.yojinobori = 1; s.flags.mh_tool_iwawari = true; s.flags.mh_tool_yojinobori = true; }
    if (more >= 2) s.flags.mh_kei3_called = true;
    // 証 6 の 届け（もぐりめん・かざうけの ほ と 院長の よびだし。toolDelivery.ts）
    if (more >= 3) { s.bag.mogurimen = 1; s.bag.kazauke = 1; s.flags.mh_tool_mogurimen = true; s.flags.mh_act2_called = true; }
  }
  if (act3) {
    // 第3幕: 証 6 こ（第2幕の 3 区域）・道具 ぜんぶ（もぐりめん・かざうけの ほ）・ノロシに 着いた ところ
    for (const f of ACT2_END_FLAGS) s.flags[f] = true;
    Object.assign(s.bag, { mogurimen: 1, kazauke: 1, high_capsule: 10, drop_l: 10, revive: 3 });
    s.money = 40000;
  }
  if (act3 && (finale || climax || (opts.badges ?? 6) >= 7)) {
    // 証 7: 第3幕の もう ひとつの 区域も おえた（できごと 7・証 7 の 届けも すんだ）
    for (const b of ACT3_BADGES.filter((x) => x.badge !== at.badge)) {
      s.badges.push(b.badge);
      for (const f of b.flags) s.flags[f] = true;
      s.vars.mh_yohaku_inc = (s.vars.mh_yohaku_inc ?? 0) + 1;
    }
    s.flags.mh_act3_beacon_called = true;
  }
  if (finale) {
    // 終章: 第3幕の 2 区域（証 7・8）と C5〜C10 を おえた ところ（ミツケじまは てんせんで かいた ことに する）
    for (const f of ACT3_END_FLAGS) s.flags[f] = true;
    s.vars.mh_yohaku_inc = 8;
    s.vars.mh_mitsuke_choice = 1;
    if (opts.area === 'tensoku' || postgame || cleared) for (const f of FINALE_BASE_FLAGS) s.flags[f] = true;
    if (cleared) {
      for (const f of CLEAR_FLAGS) s.flags[f] = true;
      s.party = [createMonster(STARTERS[starter] ?? 'hikoro', opts.level ?? 70), ...CLEAR_PARTY.map(([sp, lv]) => createMonster(sp, lv)), ...(opts.extra ?? []).map(([sp, lv]) => createMonster(sp, lv))].slice(0, 6);
      s.seen = s.party.map((m) => m.species);
      s.caught = [...s.seen];
    }
    Object.assign(s.bag, { drop_l: 20, revive: 10, cure_all: 10 });
    s.money = 80000;
    if (postgame) {
      for (const f of CLEAR_FLAGS) s.flags[f] = true;
      Object.assign(s.bag, { high_capsule: 20, drop_max: 10, revive_max: 5 });
      s.money = 120000;
    }
  }
  if (climax) {
    Object.assign(s.bag, { drop_l: 20, revive: 10, cure_all: 10 });
    s.money = 60000;
    s.flags.mh_no_outpost_talk = true;
  }
  if (opts.area === 'kiri_no_ne') {
    for (const f of CLIMAX_TO_KIRI_FLAGS) s.flags[f] = true;
    s.vars.mh_yohaku_inc = 8;
    s.vars.mh_mitsuke_choice = 1;
  }
  for (const f of opts.flags ?? []) s.flags[f] = true;
  for (const [it, k] of Object.entries(opts.items ?? {})) s.bag[it] = k;
  // 全滅したら 区域の 入口へ（いこいの いえ・テントで やすむと そこに かわる）。証 3 なら モトイの いこいのいえの まえ
  // 第2幕は ヨツツジ（イサゴは みなみもん の そば の いこいのいえ の まえ、ネユキは ひがしもん）
  s.respawn = postgame ? { map: 'motoi', x: 6, y: 28 } : act3 ? { map: at.map, x: at.x, y: at.y } : opts.area === 'isago' ? { map: 'yotsutsuji', x: 30, y: 46 } : act2 ? { map: at.map, x: at.x, y: at.y } : n >= 3 ? { map: 'motoi', x: 6, y: 28 } : { map: at.map, x: at.x, y: at.y };
  s.player = { map: opts.map ?? at.map, x: opts.x ?? at.x, y: opts.y ?? at.y, facing: opts.facing ?? at.facing };
  game.save = s;
  const f = new FieldScene(game);
  game.scenes.reset(f);
  return f;
}
