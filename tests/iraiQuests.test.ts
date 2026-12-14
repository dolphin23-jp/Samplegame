/**
 * 依頼の のこり（src/world/mihate/irai/。docs/v2/STORY.md §7）の 点検。
 * 本物の セーブと 依頼の しくみ（game/quests.ts）で、にせの ScriptCtx から 台本を うごかす。
 * - Q03 はりばこ: 第1幕の 霧の あと 受けて、中盤・のろしだい・ウスズミ（クリア後）で おわる
 * - Q13 ケイの わすれもの: べんとう → てがみ → おかあさん → クリア後に へや
 * - Q14 よいち: ひと晩に ひとつ・ちがう 晩に 3 つ（晩は ゆうがた〜つぎの あさ。0 時を こえても おなじ 晩）
 * - Q11 とうだいもり・Q58 クガ: とちゅうで 話すと ようすを いう
 * - Q24 むれの ぬし・Q34 きゃらばん（3 戦 → ノロシの 店）・Q37 よっつの ふしぎ・Q58 ふうじ しょこ
 * - Q29 の 3 だんめ: わたしの ふちから かわぞこへ もぐれて、なふだが ある。パッチの マス
 * - Q07 の スケッチ・Q35 の いきものちず・Q03 の はりばこの ひかり の 道具が ある。スケッチの まえに Q07 を おえた セーブにも 読みこみで わたす
 */
import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/data/items';
import {
  advanceQuests, claimQuest, completeTalk, giverQuest, questEnv, questStatus, startQuest, talkStepAt, type QuestDef,
} from '../src/game/quests';
import { addBadge, addItem, itemCount } from '../src/game/state';
import { newSave, type SaveData } from '../src/save/save';
import { tileAt, parseMap } from '../src/overworld/map';
import { T } from '../src/overworld/tiles';
import { MIHATE_MAPS, MIHATE_QUESTS, MIHATE_TRAINERS } from '../src/world/mihate';
import { HF } from '../src/world/mihate/hatenashi/flags';
import { QF, QI, Q14_DAY_VAR } from '../src/world/mihate/irai/common';
import { SHIOANA, SHIOANA_OKU } from '../src/world/mihate/irai/furusato';
import { KEI_BRIDGE, Q09_STOPS, Q14_GOODS, Q58_REMIND } from '../src/world/mihate/irai/motoi';
import type { TimeOfDay } from '../src/game/clock';
import { migrate } from '../src/save/save';
import { KAWAZOKO, WATASHI_FUCHI } from '../src/world/mihate/irai/watashi';
import { IRAI_TRAINERS, Q34_STOPS, Q37_SPOTS } from '../src/world/mihate/irai/yotsutsuji';
import { GAME_CLEAR } from '../src/world/mihate/postgame2/flags';
import { MH_FLAGS as F } from '../src/world/mihate/story';
import type { MapObj, NpcObj, Script, ScriptCtx } from '../src/world/types';

const byId = new Map(MIHATE_MAPS.map((m) => [m.id, m]));
const quest = (id: string) => MIHATE_QUESTS.find((q) => q.id === id)!;
const objOf = (m: string, pred: (o: MapObj) => boolean) => (byId.get(m)?.objects ?? []).find(pred);
const npcOf = (m: string, id: string) => objOf(m, (o) => o.kind === 'npc' && o.id === id) as NpcObj | undefined;

// ------------------------------------------------------------ 本物の セーブで うごく にせの ScriptCtx
interface Run { s: ScriptCtx; save: SaveData; log: string[]; battles: string[]; day: { v: number; m: number; time: TimeOfDay } }
function run(save: SaveData, o: { yes?: boolean; choose?: number; win?: boolean } = {}): Run {
  const env = questEnv(save);
  const log: string[] = [];
  const battles: string[] = [];
  // 時計（日・分・時間帯。ふだんは 1 日目の よる 20:00）
  const day: Run['day'] = { v: 0, m: 20 * 60, time: 'night' };
  const check = () => advanceQuests(MIHATE_QUESTS, env);
  const impl: Partial<Record<keyof ScriptCtx, unknown>> = {
    flag: (f: string) => !!save.flags[f],
    set: (f: string, v = true) => { if (v) save.flags[f] = true; else delete save.flags[f]; check(); },
    getVar: (k: string) => save.vars[k] ?? 0,
    setVar: (k: string, v: number) => { save.vars[k] = v; },
    clock: () => ({ day: day.v, minute: day.m, real: false }),
    time: () => day.time,
    yesno: async () => o.yes ?? true,
    choose: async () => o.choose ?? 0,
    say: async (t: string) => { log.push(t); },
    give: async (it: string, n = 1) => { addItem(save, it, n); check(); },
    has: (it: string) => itemCount(save, it) > 0,
    money: (n: number) => { save.money += n; },
    moneyNow: () => save.money,
    badges: () => save.badges.length,
    battle: async (id: string) => {
      battles.push(id);
      const w = o.win ?? true;
      if (w) { save.flags[`trainer_${id}`] = true; check(); }
      return w;
    },
    quest: (id: string) => questStatus(quest(id), env),
    questStart: async (id: string) => startQuest(quest(id), env).length > 0,
    questClaim: async (id: string) => claimQuest(quest(id), env).ok,
    questStep: (id: string) => {
      const sv = save.quests?.[id];
      return sv?.state === 'active' ? sv.step : sv ? quest(id).steps.length : -1;
    },
  };
  const s = new Proxy(impl, {
    get: (t, k: string) => (k in t ? t[k as keyof ScriptCtx] : (..._a: unknown[]) => Promise.resolve(undefined)),
  }) as unknown as ScriptCtx;
  return { s, save, log, battles, day };
}

/** 人に 話す（ゲームと おなじ 順: 話す 段 → 頼む 依頼（物語で ない もの）→ 人の 台本） */
async function talkTo(r: Run, map: string, npc: string): Promise<void> {
  const env = questEnv(r.save);
  const t = talkStepAt(MIHATE_QUESTS, env, map, npc);
  if (t) {
    const st = t.steps[r.save.quests![t.id].step];
    expect(completeTalk(t, env), `${t.id} ${map}/${npc}`).not.toBeNull();
    if (st.onDone) await st.onDone(r.s);
    return;
  }
  const g = giverQuest(MIHATE_QUESTS, env, map, npc);
  if (g) {
    const st = questStatus(g, env);
    if (st === 'available') startQuest(g, env);
    else if (st === 'done') claimQuest(g, env);
    return;
  }
  const o = npcOf(map, npc);
  expect(o?.script, `${map}/${npc}`).toBeTruthy();
  await (o!.script as Script)(r.s);
}

const runObj = async (r: Run, map: string, pred: (o: MapObj) => boolean) => {
  const o = objOf(map, pred);
  expect(o && 'script' in o && o.script, map).toBeTruthy();
  await ((o as { script: Script }).script)(r.s);
};
const state = (save: SaveData, id: string) => questStatus(quest(id), questEnv(save));

function baseSave(badges = 0): SaveData {
  const s = newSave();
  s.campaign = 'mihate';
  s.flags[F.initiated] = true;
  for (let i = 0; i < badges; i++) addBadge(s, `mb_test_${i}`);
  return s;
}

// ------------------------------------------------------------ 道具・登録
describe('依頼の のこり の 登録', () => {
  it('12 の 依頼が ある・ほうびの 道具が ある', () => {
    for (const id of Object.values(QI)) {
      const q = quest(id);
      expect(q, id).toBeTruthy();
      for (const [it] of [...(q.reward.items ?? []), ...(q.gives ?? []), ...(q.takes ?? [])]) expect(ITEMS[it], `${id}: ${it}`).toBeTruthy();
    }
    for (const it of ['nagame_sketch', 'ikimono_chizu', 'tm_water', 'suminawa_rashin', 'nushi_tategami', 'kuga_sao']) expect(ITEMS[it], it).toBeTruthy();
    expect(quest('mh_q07').reward.items?.some(([it]) => it === 'nagame_sketch')).toBe(true);
  });

  it('きゃらばんの トレーナーは 段で つよく なる', () => {
    for (const t of IRAI_TRAINERS) {
      expect(MIHATE_TRAINERS.some((d) => d.id === t.id), t.id).toBe(true);
      const lv = Object.entries(t.tiers!).map(([b, p]) => [Number(b), Math.max(...p.map((m) => m.level))]).sort((a, b) => a[0] - b[0]);
      for (let i = 1; i < lv.length; i++) expect(lv[i][1]).toBeGreaterThan(lv[i - 1][1]);
    }
  });
});

// ------------------------------------------------------------ Q02 しおあな
describe('Q02 しおあなの おく', () => {
  it('しおあなに 入れて、ひきしおの ときだけ おくを しらべられる', async () => {
    const nii = byId.get('niihari')!;
    expect(nii.objects?.some((o) => o.kind === 'building' && o.to === SHIOANA)).toBe(true);
    const cave = byId.get(SHIOANA)!;
    expect(cave.tides?.layer.some((r) => r.includes('f'))).toBe(true);
    const save = baseSave();
    save.flags.mh_tool_ukigu = true;
    expect(state(save, QI.q02)).toBe('available');
    startQuest(quest(QI.q02), questEnv(save));
    const r = run(save);
    await runObj(r, SHIOANA, (o) => o.x === SHIOANA_OKU.x && o.y === SHIOANA_OKU.y);
    // どちらの 潮でも 台本は おちない。ひきしおなら 段が すすむ
    expect(['active', 'done']).toContain(state(save, QI.q02));
  });
});

// ------------------------------------------------------------ Q03 はりばこ
describe('Q03 はりばこの なぞ', () => {
  it('第1幕 → 中盤 → のろしだい → クリア後の ウスズミ', async () => {
    const save = baseSave(1);
    expect(state(save, QI.q03)).toBe('locked');
    save.flags.mh_inc_ashinami = true;
    expect(state(save, QI.q03)).toBe('available');
    const r = run(save);
    await talkTo(r, 'niihari_home_1f', 'ito');
    expect(save.quests![QI.q03].step).toBe(1);
    // 中盤の まえは すすまない
    await talkTo(r, 'niihari_home_1f', 'ito');
    expect(save.quests![QI.q03].step).toBe(1);
    save.flags[F.midpointDone] = true;
    await talkTo(r, 'niihari_home_1f', 'ito');
    expect(save.quests![QI.q03].step).toBe(2);
    await byId.get('noroshi_beacon_3f')!.onEnter!(r.s);
    expect(save.quests![QI.q03].step).toBe(3);
    // ウスズミは クリア後に ノロシに いる（パッチの 人）
    expect(npcOf('noroshi', 'pg2_usuzumi')).toBeTruthy();
    await talkTo(r, 'noroshi', 'pg2_usuzumi');
    expect(state(save, QI.q03)).toBe('claimed');
    expect(save.flags[QF.haribakoGlow]).toBe(true);
  });
});

// ------------------------------------------------------------ Q09 まいごの てがみ
describe('Q09 まいごの てがみ', () => {
  it('とどけ先を じゅんに たどって ソラツギの はかせへ', async () => {
    const save = baseSave();
    const r = run(save);
    await talkTo(r, 'motoi', 'mh_postman');
    expect(itemCount(save, 'maigo_tegami')).toBe(1);
    for (const p of Q09_STOPS) {
      expect(npcOf(p.map, p.npc), p.npc).toBeTruthy();
      await talkTo(r, p.map, p.npc);
    }
    await talkTo(r, 'sg_amatsushima_lab', 'tsukumo');
    expect(state(save, QI.q09)).toBe('claimed');
    expect(itemCount(save, 'maigo_tegami')).toBe(0);
    expect(itemCount(save, 'soratsugi_medal')).toBe(1);
  });
});

// ------------------------------------------------------------ Q13 ケイの わすれもの
describe('Q13 ケイの わすれもの', () => {
  it('おおはしの ケイ → ヨツツジの やど → おかあさん → クリア後に へや', async () => {
    const save = baseSave(1);
    const r = run(save);
    await talkTo(r, 'motoi_suminawa', 'kei_mama');
    expect(state(save, QI.q13)).toBe('active');
    expect(npcOf('motoi', KEI_BRIDGE.id)?.showIf).toBeTruthy();
    await talkTo(r, 'motoi', KEI_BRIDGE.id);
    expect(itemCount(save, 'kei_bento')).toBe(0);
    await talkTo(r, 'yotsutsuji_inn', 'innkeeper');
    expect(itemCount(save, 'kei_tegami')).toBe(1);
    await talkTo(r, 'motoi_suminawa', 'kei_mama');
    expect(save.quests![QI.q13].step).toBe(3);
    // クリアの まえは へやは あかない
    await talkTo(r, 'motoi_suminawa', 'kei_mama');
    expect(state(save, QI.q13)).toBe('active');
    save.flags[GAME_CLEAR] = true;
    await talkTo(r, 'motoi_suminawa', 'kei_mama');
    expect(state(save, QI.q13)).toBe('claimed');
    expect(itemCount(save, 'suminawa_rashin')).toBe(1);
  });
});

// ------------------------------------------------------------ Q14 よいち
describe('Q14 よいちの まぼろしの しな', () => {
  it('ひと晩に ひとつ。ちがう 晩に 3 つ そろえると ほうび', async () => {
    const save = baseSave();
    save.money = 10000;
    const r = run(save);
    await talkTo(r, 'motoi_market', 'yoichi');
    expect(save.flags[Q14_GOODS[0].flag]).toBe(true);
    // おなじ 晩は 2 つめを うらない
    await talkTo(r, 'motoi_market', 'yoichi');
    expect(save.flags[Q14_GOODS[1].flag]).toBeFalsy();
    r.day.v = 1;
    await talkTo(r, 'motoi_market', 'yoichi');
    expect(save.flags[Q14_GOODS[1].flag]).toBe(true);
    r.day.v = 2;
    await talkTo(r, 'motoi_market', 'yoichi');
    expect(state(save, QI.q14)).toBe('done');
    await talkTo(r, 'motoi_market', 'yoichi');
    expect(state(save, QI.q14)).toBe('claimed');
    expect(itemCount(save, 'luck_coin')).toBe(1);
    expect(save.money).toBe(10000 - Q14_GOODS.reduce((a, g) => a + g.price, 0));
    expect(save.vars[Q14_DAY_VAR]).toBe(3);
  });

  it('「ひとばん」は ゆうがたから つぎの あさまで（0 時を こえても おなじ ばん）', async () => {
    const save = baseSave();
    save.money = 10000;
    const r = run(save);
    // 1 日目の 23:00 に 1 つめ
    r.day.v = 0; r.day.m = 23 * 60;
    await talkTo(r, 'motoi_market', 'yoichi');
    expect(save.flags[Q14_GOODS[0].flag]).toBe(true);
    // 日付が かわった 2 日目の 1:30 は まだ おなじ ばん → うりきれ
    r.day.v = 1; r.day.m = 90;
    r.log.length = 0;
    await talkTo(r, 'motoi_market', 'yoichi');
    expect(save.flags[Q14_GOODS[1].flag]).toBeFalsy();
    expect(r.log.some((l) => l.includes('うりきれ'))).toBe(true);
    // 2 日目の ゆうがた 17:30 は つぎの ばん → 2 つめ
    r.day.m = 17 * 60 + 30; r.day.time = 'evening';
    await talkTo(r, 'motoi_market', 'yoichi');
    expect(save.flags[Q14_GOODS[1].flag]).toBe(true);
    // その ばんの よなか（3 日目の 4:00）も おなじ ばん
    r.day.v = 2; r.day.m = 4 * 60; r.day.time = 'night';
    await talkTo(r, 'motoi_market', 'yoichi');
    expect(save.flags[Q14_GOODS[2].flag]).toBeFalsy();
    // 3 日目の よる 19:30 → 3 つめ
    r.day.m = 19 * 60 + 30;
    await talkTo(r, 'motoi_market', 'yoichi');
    expect(save.flags[Q14_GOODS[2].flag]).toBe(true);
    expect(state(save, QI.q14)).toBe('done');
  });
});

// ------------------------------------------------------------ Q11 とうだいもり
describe('Q11 よるの ひかりの さき', () => {
  it('とちゅうで とうだいもりに 話すと ようすを いう（よるは ひかりの さき、ほかは よるを まて）', async () => {
    const save = baseSave(2);
    save.flags.mh_tool_ukigu = true;
    const r = run(save);
    r.day.time = 'day';
    await talkTo(r, 'motoi', 'lighthouse_keeper');
    expect(state(save, QI.q11)).toBe('active');
    r.log.length = 0;
    await talkTo(r, 'motoi', 'lighthouse_keeper');
    expect(r.log).toEqual([quest(QI.q11).lines!.remind!]);
    r.day.time = 'night';
    r.log.length = 0;
    await talkTo(r, 'motoi', 'lighthouse_keeper');
    expect(r.log).toHaveLength(1);
    expect(r.log[0]).toContain('いま ひかりが さして おる');
    expect(state(save, QI.q11)).toBe('active');
  });
});

// ------------------------------------------------------------ Q24 むれの ぬし
describe('Q24 むれの ぬし', () => {
  it('証 2 と 試練の あと。ぬしの フラグで おわる', async () => {
    const save = baseSave(2);
    save.flags[HF.wadachiReunion] = true;
    expect(state(save, QI.q24)).toBe('locked');
    save.flags[HF.trialDone] = true;
    const r = run(save);
    await talkTo(r, 'trial_wadachi', 'abumi_tr');
    expect(state(save, QI.q24)).toBe('active');
    r.s.set(HF.nushi);
    await talkTo(r, 'trial_wadachi', 'abumi_tr');
    expect(state(save, QI.q24)).toBe('claimed');
    expect(itemCount(save, 'nushi_tategami')).toBe(1);
  });
});

// ------------------------------------------------------------ Q34 きゃらばん
describe('Q34 きゃらばんの たび', () => {
  it('3 つの まちで 1 戦ずつ → ノロシに 店', async () => {
    const save = baseSave(3);
    save.flags[F.hub2Arrived] = true;
    save.flags[HF.wadachiReunion] = true;
    const r = run(save);
    expect(npcOf('noroshi', 'qi_caravan_shop')?.showIf).toBe(QF.caravanShop);
    // うける まえは 勝負しない
    await talkTo(r, Q34_STOPS[0].map, Q34_STOPS[0].npc);
    expect(r.battles).toEqual([]);
    await talkTo(r, 'yotsutsuji', 'qi_abumi_yo');
    // じゅんばんが ちがう 人とは 勝負しない
    await talkTo(r, Q34_STOPS[2].map, Q34_STOPS[2].npc);
    expect(r.battles).toEqual([]);
    for (const p of Q34_STOPS) await talkTo(r, p.map, p.npc);
    expect(r.battles).toEqual(Q34_STOPS.map((p) => p.trainer));
    await talkTo(r, 'yotsutsuji', 'qi_abumi_yo');
    expect(state(save, QI.q34)).toBe('claimed');
    expect(save.flags[QF.caravanShop]).toBe(true);
  });

  it('まけたら すすまない', async () => {
    const save = baseSave(3);
    save.flags[F.hub2Arrived] = true;
    save.flags[HF.wadachiReunion] = true;
    startQuest(quest(QI.q34), questEnv(save));
    await talkTo(run(save, { win: false }), Q34_STOPS[0].map, Q34_STOPS[0].npc);
    expect(save.quests![QI.q34].step).toBe(0);
  });
});

// ------------------------------------------------------------ Q37 よっつの ふしぎ
describe('Q37 よっつの ふしぎ', () => {
  it('うけた あとだけ しらべると すすむ。どの 順でも よい', async () => {
    const save = baseSave(3);
    save.flags[F.hub2Arrived] = true;
    const r = run(save);
    const spot = (i: number) => runObj(r, 'yotsutsuji', (o) => o.kind === 'decor' && o.x === Q37_SPOTS[i].x && o.y === Q37_SPOTS[i].y);
    await spot(0);
    expect(save.flags[Q37_SPOTS[0].flag]).toBeFalsy();
    await talkTo(r, 'yotsutsuji', 'qi_sagashi_yo');
    for (const i of [3, 1, 0, 2]) await spot(i);
    expect(state(save, QI.q37)).toBe('done');
    for (const p of Q37_SPOTS) expect(p.riddle.length, p.riddle).toBeLessThanOrEqual(22);
  });
});

// ------------------------------------------------------------ Q58 ふうじ しょこ
describe('Q58 ふうじ しょこの そのあと', () => {
  it('くうろの ゆるしぶみの あと。うつしを 2 つ とどけて ろうがくしゃへ', async () => {
    const save = baseSave(8);
    save.flags[GAME_CLEAR] = true;
    expect(state(save, QI.q58)).toBe('locked');
    save.flags.mh_kuuro_pass = true;
    const r = run(save);
    await talkTo(r, 'motoi_institute_2f', 'kuga');
    expect(itemCount(save, 'fuuji_utsushi')).toBe(2);
    // とちゅうで クガに 話すと つぎの とどけ先を いう（依頼は すすまない）
    const remind = async (i: number) => {
      r.log.length = 0;
      await talkTo(r, 'motoi_institute_2f', 'kuga');
      expect(r.log).toEqual([Q58_REMIND[i]]);
      expect(state(save, QI.q58)).toBe('active');
    };
    await remind(0);
    await talkTo(r, 'yotsutsuji_branch', 'branch_chief');
    await remind(1);
    await talkTo(r, 'noroshi_outpost', 'outpost_chief');
    await remind(2);
    await talkTo(r, 'motoi', 'rougakusha');
    expect(itemCount(save, 'fuuji_utsushi')).toBe(0);
    await talkTo(r, 'motoi_institute_2f', 'kuga');
    expect(state(save, QI.q58)).toBe('claimed');
    expect(itemCount(save, 'kuga_sao')).toBe(1);
  });
});

// ------------------------------------------------------------ Q29 の 3 だんめ・パッチの マス
describe('Q29 わたしの かわぞこ', () => {
  it('わたしの ふちは もぐれる ふかい 水。かわぞこに なふだ・うきあがる 所', () => {
    const w = byId.get('watashi')!;
    const md = parseMap(w);
    expect(tileAt(md, WATASHI_FUCHI.x, WATASHI_FUCHI.y)).toBe(T.DEEP);
    expect(w.dives?.some((d) => d.x === WATASHI_FUCHI.x && d.y === WATASHI_FUCHI.y && d.to === KAWAZOKO)).toBe(true);
    const k = byId.get(KAWAZOKO)!;
    expect(k.underwater).toBe(true);
    expect(k.objects?.some((o) => o.kind === 'item' && o.item === 'fune_nafuda')).toBe(true);
    expect(k.dives?.some((d) => d.up && d.to === 'watashi')).toBe(true);
    const q29 = quest('mh_q29');
    expect(q29.steps).toHaveLength(3);
    expect(q29.steps[2].done?.item?.[0]).toBe('fune_nafuda');
  });
});

describe('ほかの 依頼の 人', () => {
  it('Q10・Q11・Q35 の 人と 置き物', () => {
    expect(npcOf('motoi', 'canal_kid')).toBeTruthy();
    expect(npcOf('motoi', 'lighthouse_keeper')).toBeTruthy();
    expect(objOf('motoi', (o) => o.kind === 'decor' && !!o.when?.weather?.includes('rain'))).toBeTruthy();
    expect(objOf('motoi', (o) => o.kind === 'decor' && !!o.when?.time?.includes('night') && !!o.light)).toBeTruthy();
    expect(npcOf('yotsutsuji', 'qi_hakobe_yo')).toBeTruthy();
    const q35: QuestDef = quest(QI.q35);
    expect(q35.reward.items?.[0]?.[0]).toBe('ikimono_chizu');
  });
});

// ------------------------------------------------------------ Q07 の スケッチ（あとから 足した ごほうび）
describe('Q07 ナガメの スケッチ: スケッチを 足す まえに ほうこく ずみの セーブ', () => {
  const raw = (q07: 'active' | 'done' | 'claimed' | null, sketch = 0) => {
    const s = baseSave(3);
    if (q07) s.quests = { mh_q07: { state: q07, step: q07 === 'active' ? 0 : 1 } };
    if (sketch) s.bag.nagame_sketch = sketch;
    return JSON.parse(JSON.stringify(s));
  };
  it('読みこむと 1 つ わたす。何度 読んでも 1 つ', () => {
    const a = migrate(raw('claimed'));
    expect(itemCount(a, 'nagame_sketch')).toBe(1);
    const b = migrate(JSON.parse(JSON.stringify(a)));
    expect(itemCount(b, 'nagame_sketch')).toBe(1);
  });
  it('まだ ほうこく して いない・もう もって いる セーブは そのまま', () => {
    expect(itemCount(migrate(raw(null)), 'nagame_sketch')).toBe(0);
    expect(itemCount(migrate(raw('active')), 'nagame_sketch')).toBe(0);
    expect(itemCount(migrate(raw('done')), 'nagame_sketch')).toBe(0);
    expect(itemCount(migrate(raw('claimed', 1)), 'nagame_sketch')).toBe(1);
  });
  it('いまの Q07 の ほうびにも スケッチが ある', () => {
    expect(quest('mh_q07').reward.items).toContainEqual(['nagame_sketch', 1]);
  });
});
