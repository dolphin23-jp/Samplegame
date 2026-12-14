/**
 * うろつく ホシヨミ（準伝説。docs/v2/STORY.md §9「クリア後に ミハテを うろつく（夜・晴れ）」、FEATURES.md §16）。
 *  - クリアの あと、はれた 夜だけ ミハテの どこか 1 か所（HOSHI_SPOTS）に おりて くる
 *  - 場所は 日と「にげた 回数」で きまる（hoshiyomiSpotIndex。その 日 はれ・ひざし・オーロラ の エリアから えらぶ。なければ どこにも いない）
 *  - 出会うと さいしょの ターンに にげる（BattleOpts.wildFlee。ねむり・こおり なら にげない）。にげると つぎの 場所へ うつる
 *  - のこりの HP と 状態は セーブに のこる（PG2V.hoshiHp・hoshiStatus・hoshiSleep）
 *  - つかまえると mh_hoshiyomi_caught。たおすと その 日は もう でない（つぎの 日は 元気で もどる）
 *  - 場所の ヒント: まちの けいじばん（news.ts）が「〇〇の ほうで みた」と うわさを のせる
 *  - 場所は どれも まわり 3×3 が あいて いる ところ（tests/postgameB.test.ts が 通れる・道を ふさがない を みる）
 */
import type { WeatherKind } from '../../../game/weather';
import type { Monster } from '../../../game/monster';
import type { MapObj, Script, ScriptCtx } from '../../types';
import { areaWeatherOn } from '../../weather';
import { dayHash, GAME_CLEAR, PG2, PG2V } from './flags';
import type { MapPatch } from './patch';

export const HOSHIYOMI = 'hoshiyomi';
export const HOSHIYOMI_LEVEL = 75;
export const HOSHIYOMI_NATURE = 'おくびょう';

export interface HoshiSpot { map: string; x: number; y: number; area: string; name: string }

/** おりて くる 場所（エリアごとに 1 か所） */
export const HOSHI_SPOTS: HoshiSpot[] = [
  { map: 'niihari', x: 24, y: 25, area: 'furusato', name: 'ニイハリ' },
  { map: 'hatenashi', x: 48, y: 46, area: 'prairie', name: 'ハテナシの はら' },
  { map: 'ashinami', x: 40, y: 29, area: 'marsh', name: 'アシナミしつげん' },
  { map: 'benigara_dani', x: 35, y: 40, area: 'canyon', name: 'ベニガラだに' },
  { map: 'hitosuji', x: 12, y: 11, area: 'hub1', name: 'ヒトスジがわ' },
  { map: 'sokusen7', x: 20, y: 32, area: 'hub2', name: 'だんだんざか' },
  { map: 'isago', x: 42, y: 47, area: 'desert', name: 'イサゴの うみ' },
  { map: 'neyuki', x: 47, y: 46, area: 'snowforest', name: 'ネユキの もり' },
  { map: 'sokusen12', x: 20, y: 36, area: 'highland', name: 'きりの とうげ' },
  { map: 'mishirazu', x: 27, y: 53, area: 'isles', name: 'ミシラズの うみ' },
];

/** はれた そら（ほしが みえる 天気） */
export const CLEAR_SKY: WeatherKind[] = ['clear', 'sun', 'aurora'];

export const spotFlag = (i: number): string => `mh_pg2_hoshi_at_${i}`;
export const spotNpc = (i: number): string => `pg2_hoshiyomi_${i}`;

/** その 日に ホシヨミが いる 場所の 番号（はれた エリアが ひとつも なければ null） */
export function hoshiyomiSpotIndex(day: number, counter: number, weatherOf: (area: string, day: number) => WeatherKind = areaWeatherOn): number | null {
  const cand = HOSHI_SPOTS.map((p, i) => [p, i] as const).filter(([p]) => CLEAR_SKY.includes(weatherOf(p.area, day))).map(([, i]) => i);
  if (!cand.length) return null;
  return cand[(dayHash(day) + Math.max(0, counter)) % cand.length];
}

interface VarsLike { flags: Record<string, boolean>; vars: Record<string, number> }

/** ホシヨミが うろついて いるか（クリア後・まだ つかまえて いない・その 日に たおして いない） */
export function hoshiyomiActive(sv: VarsLike, day: number): boolean {
  return !!sv.flags[GAME_CLEAR] && !sv.flags[PG2.hoshiyomiCaught] && (sv.vars[PG2V.hoshiRest] ?? 0) !== day + 1;
}

/** きょうの 場所（いなければ null） */
export function hoshiyomiToday(sv: VarsLike, day: number): HoshiSpot | null {
  if (!hoshiyomiActive(sv, day)) return null;
  const i = hoshiyomiSpotIndex(day, sv.vars[PG2V.hoshiCount] ?? 0);
  return i === null ? null : HOSHI_SPOTS[i];
}

/** けいじばんの うわさ（いなければ null） */
export function hoshiyomiRumor(sv: VarsLike, day: number): string | null {
  const p = hoshiyomiToday(sv, day);
  if (!p) return null;
  return sv.flags[PG2.hoshiyomiMet]
    ? `ゆうべ ${p.name}の ほうで\nホシヨミが みられた そうです`
    : `はれた よる、 ${p.name}の ほうで\nそらを かける かげを みた ひとが います`;
}

// ------------------------------------------------------------ のこりの HP・状態
const STATUSES = ['brn', 'par', 'psn', 'tox', 'slp', 'frz'] as const;
type St = (typeof STATUSES)[number];

/** のこりを モンスターに うつす（HP は 0 なら まんたん。最大 HP を こえない） */
export function restoreHoshi(mon: Monster, maxHp: number, sv: VarsLike): void {
  const hp1 = sv.vars[PG2V.hoshiHp] ?? 0;
  mon.hp = hp1 > 0 ? Math.max(1, Math.min(maxHp, hp1 - 1)) : maxHp;
  const st = sv.vars[PG2V.hoshiStatus] ?? 0;
  mon.status = st > 0 && st <= STATUSES.length ? STATUSES[st - 1] : null;
  if (mon.status === 'slp') mon.sleep = Math.max(1, sv.vars[PG2V.hoshiSleep] ?? 1);
}

/** 戦いの あとの のこりを おぼえる（たおれた ときは まんたんに もどす） */
export function saveHoshi(mon: Monster, maxHp: number, sv: VarsLike): void {
  if (mon.hp <= 0) { sv.vars[PG2V.hoshiHp] = 0; sv.vars[PG2V.hoshiStatus] = 0; sv.vars[PG2V.hoshiSleep] = 0; return; }
  sv.vars[PG2V.hoshiHp] = mon.hp >= maxHp ? 0 : mon.hp + 1;
  const st = mon.status as St | null;
  sv.vars[PG2V.hoshiStatus] = st ? STATUSES.indexOf(st) + 1 : 0;
  sv.vars[PG2V.hoshiSleep] = st === 'slp' ? Math.max(1, mon.sleep ?? 1) : 0;
}

// ------------------------------------------------------------ フィールド
/** その マップに 入った とき: きょうの 場所の フラグを たてて 見た目を なおす */
async function placeHoshi(s: ScriptCtx): Promise<void> {
  await s.ext(async ({ game, field }) => {
    const sv = game.save;
    const day = s.clock().day;
    const p = hoshiyomiToday(sv, day);
    for (let i = 0; i < HOSHI_SPOTS.length; i++) sv.flags[spotFlag(i)] = !!p && HOSHI_SPOTS[i] === p;
    const { present } = await import('../../../overworld/map');
    for (const a of field.actors) if (a.obj?.kind === 'npc' && a.obj.id?.startsWith('pg2_hoshiyomi_')) a.visible = present(a.obj, sv.flags);
  });
}

type Outcome = 'win' | 'lose' | 'run' | 'caught' | 'flee';

function encounter(i: number): Script {
  return async (s) => {
    const day = s.clock().day;
    s.sfx('sparkle');
    await s.say('ほしの ひかりを まとった いきものが\nこちらを みて いる……！');
    s.set(PG2.hoshiyomiMet);
    const r = await s.ext(async ({ game, field }): Promise<Outcome> => {
      const { startWildBattle } = await import('../../../battle/launch');
      const { maxHp } = await import('../../../game/monster');
      let foe: Monster | null = null;
      const out = await startWildBattle(game, field, HOSHIYOMI, HOSHIYOMI_LEVEL, {
        legend: true, symbol: true, wildFlee: true, bgm: 'mh_legend_battle', build: { nature: HOSHIYOMI_NATURE },
        setup: (m) => { foe = m; restoreHoshi(m, maxHp(m), game.save); },
      });
      const m = foe as Monster | null;
      if (m && out !== 'caught') saveHoshi(m, maxHp(m), game.save);
      return out;
    });
    s.hide(spotNpc(i));
    if (r === 'caught') {
      s.set(PG2.hoshiyomiCaught);
      for (let k = 0; k < HOSHI_SPOTS.length; k++) s.set(spotFlag(k), false);
      return;
    }
    if (r === 'win') {
      s.setVar(PG2V.hoshiRest, day + 1);
      await s.say('ホシヨミは ひかりに なって\nよぞらへ きえた……。');
    } else {
      // にげた・にげられた・まけた: つぎの 場所へ うつる
      s.setVar(PG2V.hoshiCount, s.getVar(PG2V.hoshiCount) + 1);
      if (r !== 'lose') await s.say('ホシヨミは よぞらの どこかへ\nとびさった……。');
    }
    await placeHoshi(s);
  };
}

function spotObjects(i: number): MapObj[] {
  return [{
    kind: 'npc', id: spotNpc(i), x: HOSHI_SPOTS[i].x, y: HOSHI_SPOTS[i].y, sprite: `mon:${HOSHIYOMI}`, facing: 'down', move: 'still',
    showIf: spotFlag(i), when: { time: ['night'], weather: CLEAR_SKY }, script: encounter(i),
  }];
}

export const HOSHIYOMI_PATCHES: MapPatch[] = HOSHI_SPOTS.map((p, i) => ({ map: p.map, objects: spotObjects(i), onEnter: placeHoshi }));
