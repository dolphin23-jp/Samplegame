/**
 * 開発用: ミハテの 旅を 第1幕の 区域の 入口から はじめる（ふだんは あぜみち（sokusen4）の 西の はし。
 * area: 'ashinami' なら つつみみち（sokusen2）の 東の はし）。
 * プロローグ（ニイハリ〜モトイ）を おえた ことに した セーブを つくる（最初の 1 匹・はりばこ・やぶきりナタ）。
 * badges で ほかの 区域の 証を 0〜2 こ もたせる（証の 数で 道具も: 1 こ のりくら・2 こ うきぐ。delivery.ts と おなじ）。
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
  /** はじめる 区域（入口と 全滅の もどり先） */
  area?: 'hatenashi' | 'ashinami';
  /** もって いる 証の 数（はじめる 区域の 証は のぞく。0〜2） */
  badges?: number;
}

/** 区域の 入口（全滅の もどり先も ここ）と その 区域の 証 */
const AREA_START = {
  hatenashi: { map: 'sokusen4', x: 1, y: 46, facing: 'right', badge: 'mb_wadachi' },
  ashinami: { map: 'sokusen2', x: 38, y: 40, facing: 'left', badge: 'mb_hishi' },
} as const;
/** 第1幕の 証（もたせる 順） */
const ACT1_BADGES = ['mb_wadachi', 'mb_beni', 'mb_hishi'];
/** 証の 数で とどく 道具（delivery.ts の TOOL_FLAGS と おなじ 順） */
const TOOLS_BY_COUNT: [string, string][] = [['norikura', 'mh_tool_norikura'], ['ukigu', 'mh_tool_ukigu']];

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
  const at = AREA_START[opts.area ?? 'hatenashi'];
  const n = Math.max(0, Math.min(2, opts.badges ?? 0));
  s.badges = ACT1_BADGES.filter((b) => b !== at.badge).slice(0, n);
  for (const [tool, flag] of TOOLS_BY_COUNT.slice(0, n)) { s.bag[tool] = 1; s.flags[flag] = true; }
  // 全滅したら 区域の 入口へ（いこいの いえで やすむと そこに かわる）
  s.respawn = { map: at.map, x: at.x, y: at.y };
  s.player = { map: opts.map ?? at.map, x: opts.x ?? at.x, y: opts.y ?? at.y, facing: at.facing };
  game.save = s;
  const f = new FieldScene(game);
  game.scenes.reset(f);
  return f;
}
