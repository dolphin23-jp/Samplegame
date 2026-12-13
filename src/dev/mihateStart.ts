/**
 * 開発用: ミハテの 旅を あぜみち（sokusen4）の 西の はしから はじめる。
 * プロローグ（ニイハリ〜モトイ）を おえた ことに した セーブを つくる（バッジ 0・最初の 1 匹・はりばこ・やぶきりナタ）。
 * opts.badges で 第1幕の ほかの 区域を おえた ことに できる（証と 道具。tools/dev/pt/mh3.mjs が ベニガラで、mh4.mjs が 中盤で つかう）。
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
  /**
   * はじめから もっている 証の 数（0〜3。第1幕の ほかの 区域を おえた ことに する）。
   * 1: わだちの あかし ＋ のりくら、2: さらに ひしの あかし ＋ うきぐ（道具の 届けの フラグも 立てる）、
   * 3: さらに べにの あかし（院長の よびだし mh_act1_called まで）
   */
  badges?: number;
  /** ほかに 立てる フラグ */
  flags?: string[];
  /** ほかに もたせる 道具（id → 数） */
  items?: Record<string, number>;
  /** はじめの 向き（省略は right） */
  facing?: 'up' | 'down' | 'left' | 'right';
}

/** 証の 数ごとの もちもの（第1幕は ワダチ → ヒシ の 順に おえた ことに する） */
const BADGE_STEPS: { badge: string; flags: string[]; items: string[] }[] = [
  {
    badge: 'mb_wadachi', items: ['norikura'],
    flags: [
      'mh_met_tabi', 'mh_wadachi_asked', 'mh_young_n', 'mh_young_sw', 'mh_inc_hatenashi', 'mh_tag1_done', 'mh_abumi_back',
      'mh_st_hatenashi_1', 'mh_st_hatenashi_2', 'mh_st_hatenashi_3', 'mh_ha_survey', 'mh_wd_arrive', 'mh_wd_reunion',
      'mh_trial_wadachi_done', 'mh_wd_delivered', 'mh_tool_norikura', 'mh_kei_cameo1',
    ],
  },
  { badge: 'mb_hishi', flags: ['mh_takayuka_asked', 'mh_inc_ashinami', 'mh_hishi_back', 'mh_tool_ukigu'], items: ['ukigu'] },
  {
    badge: 'mb_beni', items: [],
    flags: [
      'mh_benigara_asked', 'mh_st_benigara_1', 'mh_st_benigara_2', 'mh_st_benigara_3', 'mh_inc_benigara', 'mh_hani_back',
      'mh_be_hani_seen', 'mh_be_slide_open', 'mh_be_mine_heard', 'mh_be_grunts_beaten', 'mh_be_miners_saved', 'mh_be_hakobe_mine',
      'mh_be_cairn1', 'mh_be_cairn2', 'mh_be_cairn3', 'mh_be_cairn4', 'mh_be_cairn5', 'mh_be_cairns_done', 'mh_be_trial_open',
      'mh_be_survey', 'mh_trial_benigara_done', 'mh_be_delivered', 'mh_be_trial_guide', 'mh_act1_called',
    ],
  },
];

/** プロローグ あとの セーブに して、あぜみちの 西の 入口（from_motoi）から はじめる */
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
  for (const step of BADGE_STEPS.slice(0, Math.max(0, Math.min(BADGE_STEPS.length, opts.badges ?? 0)))) {
    s.badges.push(step.badge);
    for (const f of step.flags) s.flags[f] = true;
    for (const it of step.items) s.bag[it] = 1;
    // ヨハク団の できごとも 1 つ ずつ すんだ ことに する
    s.vars.mh_yohaku_inc = (s.vars.mh_yohaku_inc ?? 0) + 1;
  }
  for (const f of opts.flags ?? []) s.flags[f] = true;
  for (const [it, n] of Object.entries(opts.items ?? {})) s.bag[it] = n;
  // 全滅したら あぜみちの 西の はしへ（ワダチの いこいの テントで やすむと そこに かわる）。証 2 から モトイの いこいのいえの まえ
  s.respawn = (opts.badges ?? 0) >= 2 ? { map: 'motoi', x: 6, y: 28 } : { map: 'sokusen4', x: 1, y: 46 };
  s.player = { map: opts.map ?? 'sokusen4', x: opts.x ?? 1, y: opts.y ?? 46, facing: opts.facing ?? 'right' };
  game.save = s;
  const f = new FieldScene(game);
  game.scenes.reset(f);
  return f;
}
