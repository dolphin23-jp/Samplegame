/**
 * ソコゾラの 区域で よく つかう もの（結晶の灯・しるべいし・地面の 絵・暗さ）。
 */
import type { DarkLamp, DecorObj, MapDef, Script, ScriptCtx } from '../../types';
import { prop } from '../hatenashi/common';
import { SO } from './flags';

/** 地面の 絵（あお むらさきの 結晶の 洞窟。tools/pixelize/crystal_tex.py） */
export const CRYSTAL_GROUND: MapDef['groundTex'] = { cave: 'crystalcave', rock: 'crystalrock' };

/** 洞窟の しずくと こだま（環境音） */
export const CAVE_AMB: MapDef['ambience'] = [{ id: 'cave_drips' }];

/** 結晶の灯の 色 */
export const LAMP_COLOR = '#a8f0ff';

/** 3 つの しるべいしが そろったら あらまし図 */
export function checkSurvey(s: ScriptCtx): void {
  if (s.flag(SO.st1) && s.flag(SO.st2) && s.flag(SO.st3) && !s.flag(SO.survey)) s.set(SO.survey);
}

/**
 * 結晶の灯（しらべて ともす。ともると まわりが 明るく なり、主人公の 見える 半径も ひろがる。game/darkness.ts）。
 * group は おなじ 組の 灯の フラグ（ぜんぶ ともったら done を よぶ）
 */
export function lampScript(flag: string, group: readonly string[], done?: (s: ScriptCtx) => Promise<void>): Script {
  return async (s) => {
    if (s.flag(flag)) {
      await s.say('結晶の 灯が あおく ひかっている。\nまわりが よく みえる。');
      return;
    }
    await s.say('くもった 結晶の 灯だ。\nさわると かすかに あたたかい。');
    if (!(await s.yesno('結晶を みがいて\nひかりを ともしますか？'))) return;
    s.sfx('confirm');
    await s.say('{player}が くもりを ぬぐうと、\n{sp:lead}が そっと ふれた……。');
    lampOn(s, flag);
    const lit = group.filter((f) => s.flag(f)).length;
    if (lit < group.length) {
      await s.say(`結晶の 灯が ともった！\n（この あたりの 灯 ${lit} / ${group.length}）`);
      return;
    }
    await s.say('結晶の 灯が ともった！\nこの あたりの 灯が ぜんぶ ともった。');
    if (done) await done(s);
  };
}

/** 灯の フラグを 立てる（ここで だけ 立てる。テストが さがす） */
export function lampOn(s: ScriptCtx, flag: string): void {
  s.set(flag);
}

/** 結晶の灯の 置き物 2 つ（消えている・ともっている）と 暗さの 灯り */
export function crystalLamp(flag: string, x: number, y: number, group: readonly string[], done?: (s: ScriptCtx) => Promise<void>,
  r = 84): { objs: DecorObj[]; lamp: DarkLamp } {
  const script = lampScript(flag, group, done);
  return {
    objs: [
      prop('crystal_lamp_off', x, y, { hideIf: flag, script }),
      prop('crystal_lamp_on', x, y, { showIf: flag, script }),
    ],
    lamp: { x, y, flag, r, color: LAMP_COLOR },
  };
}

/** 灯を まとめて 置く（置き物の 並び と 暗さの 灯りの 並び） */
export function lampSet(list: { flag: string; x: number; y: number }[], group: readonly string[],
  done?: (s: ScriptCtx) => Promise<void>): { objs: DecorObj[]; lamps: DarkLamp[] } {
  const made = list.map((l) => crystalLamp(l.flag, l.x, l.y, group, done));
  return { objs: made.flatMap((m) => m.objs), lamps: made.map((m) => m.lamp) };
}

/** 光を さえぎる マスか（地形の 文字だけ で きめる。光の すじの 謎は 置き物を 通り道に おかない） */
const WALL_CHARS = new Set(['X', 'o', 'T', '#', '|', ' ', 'k', 'Z']);
export function rowsWall(rows: readonly string[]): (x: number, y: number) => boolean {
  return (x, y) => {
    const row = rows[y];
    if (!row || x < 0 || x >= row.length) return true;
    return WALL_CHARS.has(row[x]);
  };
}
