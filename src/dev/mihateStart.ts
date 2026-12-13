/**
 * 開発用: ミハテの 旅を あぜみち（sokusen4）の 西の はしから はじめる。
 * プロローグ（ニイハリ〜モトイ）を おえた ことに した セーブを つくる（バッジ 0・最初の 1 匹・はりばこ・やぶきりナタ）。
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
}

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
  // 全滅したら あぜみちの 西の はしへ（ワダチの いこいの テントで やすむと そこに かわる）
  s.respawn = { map: 'sokusen4', x: 1, y: 46 };
  s.player = { map: opts.map ?? 'sokusen4', x: opts.x ?? 1, y: opts.y ?? 46, facing: 'right' };
  game.save = s;
  const f = new FieldScene(game);
  game.scenes.reset(f);
  return f;
}
