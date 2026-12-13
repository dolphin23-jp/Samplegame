/**
 * 姿を きめる（docs/v2/MONSTERS.md §8.5。データは data/forms.ts）。
 * - くもがわり（ヒツジグモ）: フィールドの 天気の 姿。天気の ない ところ（エリアも 天気も ない マップ）では 前の 姿の まま。
 *   手持ちは フィールドの 天気が かわる たびに（fieldTime.ts）、戦闘の はじめにも きめなおす
 * - しおどき（シオマチ）: 潮の 姿（clock.ts の tideAt）。潮の ある エリア（world/weather.ts の TIDE_AREAS）で
 *   出会った とき と 戦闘の はじめに きまる。ほかの ところでは 前の 姿の まま
 * - よいまち（ヨイマチ）: 時間帯の 姿（朝・昼＝つぼみ、夕方・夜＝はなざかり）。出会った とき と 戦闘の はじめに きまる
 * - 戦闘の とちゅうでは かわらない（姿は Monster.formKey。戦闘は はじめの speciesOf の タイプを つかう）
 */
import type { TimeOfDay, Tide } from './clock';
import type { WeatherKind } from './weather';
import { maxHp, type Monster } from './monster';
import { SPECIES } from '../data/species';

/** 姿を きめる ための いまの ようす（null は わからない＝前の 姿の まま） */
export interface FormEnv {
  weather: WeatherKind | null;
  tide: Tide | null;
  /** 時間帯（よいまち。出会った とき・戦闘の はじめだけ。省略・null は 前の 姿の まま） */
  time?: TimeOfDay | null;
}

/** その ようすで なる 姿の key（ふだんの 姿は undefined。きまらなければ いまの まま） */
export function formKeyFor(m: Pick<Monster, 'species' | 'formKey'>, env: FormEnv): string | undefined {
  const s = SPECIES[m.species];
  const forms = s?.forms;
  if (!forms?.length) return m.formKey;
  let i = -1;
  if (env.weather) i = forms.findIndex((f) => f.trigger === 'fieldWeather' && !!f.weather?.includes(env.weather!));
  if (i < 0 && env.tide) i = forms.findIndex((f) => f.trigger === 'tide' && f.tide === env.tide);
  if (i < 0 && env.time) i = forms.findIndex((f) => f.trigger === 'time' && !!f.time?.includes(env.time!));
  if (i < 0) return m.formKey;
  return i === 0 ? undefined : forms[i].key;
}

/** 姿を かえる（HP は 最大 HP の かわった ぶんだけ ずらす）。かわったら true */
export function applyForm(m: Monster, env: FormEnv): boolean {
  const key = formKeyFor(m, env);
  if (key === m.formKey) return false;
  const before = maxHp(m);
  if (key) m.formKey = key;
  else delete m.formKey;
  if (m.hp > 0) m.hp = Math.max(1, Math.min(maxHp(m), m.hp + (maxHp(m) - before)));
  return true;
}

/** 手持ちの 姿を まとめて きめなおす。かわった 数 */
export function refreshForms(party: readonly Monster[], env: FormEnv): number {
  let n = 0;
  for (const m of party) if (applyForm(m, env)) n++;
  return n;
}
