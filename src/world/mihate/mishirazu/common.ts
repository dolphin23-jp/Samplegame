/**
 * ミシラズの うみ（第3幕 西）の マップで つかう きまり（曲・地域・環境音・地面・時間の 窓）。
 */
import type { EnvCond } from '../../../game/weather';
import type { MapDef, Script, ScriptCtx } from '../../types';
import { MI } from './flags';

/** 地域（天気は きり 5・くもり 2・あめ 2・はれ 2・あらし 1。コケシンが イチマツに なる 所） */
export const AREA = 'isles';
export const BGM = 'mh_fogsea';
export const BGM_NIGHT = 'mh_fogsea_night';
/** ミツケじま（`mh_mitsuke` は まだ 無い。docs/v2/MUSIC.md §2 の かわりの 曲） */
export const BGM_MITSUKE = 'mh_fogsea_night';
export const AMB: MapDef['ambience'] = [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'waves_shore', volume: 0.8 }];
/** くろい すなの しま（地面の すなを はいいろの 砂に） */
export const BLACK_SAND: MapDef['groundTex'] = { sand: 'ash' };

/** ときの しまの 窓（それぞれ 2 つの 時間帯） */
export const WINDOW = {
  /** あさの しま: あさ・ひる */
  asa: { time: ['morning', 'day'] },
  /** かがみじま: ひる・ゆうがた（あめの 日は いつでも。うみが かがみに なる） */
  kagami: { time: ['day', 'evening'] },
  kagamiRain: { weather: ['rain'] },
  /** よるの しま: ゆうがた・よる */
  yoru: { time: ['evening', 'night'] },
  /** みちあかりの みち（ノロシの のろしの ひかり）: ゆうがた・よる */
  lane: { time: ['evening', 'night'] },
  /** ときの もん（あさの もん・ゆうべの もん） */
  gateMorning: { time: ['morning'] },
  gateEvening: { time: ['evening'] },
} as const satisfies Record<string, EnvCond>;

/** cond の ときでは ない 時間帯（とじた もの・きりで かくれた しまを 出す ため） */
export function notTime(cond: EnvCond): EnvCond {
  const all = ['morning', 'day', 'evening', 'night'] as const;
  return { time: all.filter((t) => !cond.time?.includes(t)) };
}

/** マップの id */
export const MAP = {
  sea: 'mishirazu',
  floor: 'mishirazu_umizoko',
  asa: 'mishirazu_asa',
  yoru: 'mishirazu_yoru',
  kagami: 'kagami_isle',
  village: 'mitsuke',
  trial: 'trial_mitsuke',
  utsuroi: 'utsuroi_isle',
  kiri: 'kiri_no_ne',
  noroshi: 'noroshi',
} as const;

/** 3 つの しるべいしが そろったら あらまし図 */
export function checkSurvey(s: ScriptCtx): void {
  if (s.flag(MI.st1) && s.flag(MI.st2) && s.flag(MI.st3) && !s.flag(MI.survey)) s.set(MI.survey);
}

/** しるべいし（さわると そくずちょうに 場所が かきこまれる） */
export function stoneScript(flag: string, place: string): Script {
  return async (s) => {
    await s.say('しるべいしだ。 しおかぜで\nすこし しろく なって いる。');
    if (s.flag(flag)) return;
    await s.say('{player}は しるべいしに\nてを あてた。');
    s.sfx('confirm');
    await s.say(`そくずちょうに ${place}が\nかきこまれた！`);
    s.set(flag);
    checkSurvey(s);
    const n = [MI.st1, MI.st2, MI.st3].filter((f) => s.flag(f)).length;
    if (n < 3) await s.say(`ミシラズの しるべいし （${n} / 3）`);
    else await s.say('ミシラズの しるべいしが 3つ そろった！\nミシラズの あらまし図が できた。');
  };
}
