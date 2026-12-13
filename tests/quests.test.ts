/**
 * 依頼（src/game/quests.ts）と つぎの 目あての 点検。
 * 条件・ようすの うつりかわり（受けられない → 受けられる → 受けている → おわった → ほうこく）・すすむ きっかけ・日替わり・
 * 体験版の 依頼が さいごまで できるか・体験版の 目あてが 物語の 順に すすむか。
 */
import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/data/items';
import { SPECIES_LIST } from '../src/data/species';
import { addLandmark, isVisited, recordVisit } from '../src/game/explore';
import { createMonster } from '../src/game/monster';
import {
  advanceQuests, boardQuests, checkCond, claimQuest, completeTalk, condProgress, type Cond, currentGoals, currentStep, giverQuest,
  type GoalDef, type QuestDef, type QuestEnv, questMark, questStatus, questWhere, showToQuest, startQuest, talkStepAt,
} from '../src/game/quests';
import { addItem, itemCount } from '../src/game/state';
import { newSave, type SaveData } from '../src/save/save';
import { CAMPAIGNS } from '../src/world';
import { GOALS } from '../src/world/goals';
import { ALL_MAPS } from '../src/world/maps';
import { QUESTS } from '../src/world/quests';

/** 物語の フラグを 立てる ところを さがす（ソースの 文字） */
const SOURCES = import.meta.glob(['../src/world/**/*.ts', '../src/script/**/*.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

const DAY = 20000;
function env(save: SaveData): QuestEnv {
  return { save, day: () => DAY };
}
/** 日を かえられる env */
function dayEnv(save: SaveData) {
  const box = { day: DAY };
  const e: QuestEnv = { save, day: () => box.day };
  return { e, box };
}

const flying = SPECIES_LIST.find((s) => s.types.includes('flying'))!.id;
const ground = SPECIES_LIST.find((s) => !s.types.includes('flying'))!.id;

describe('条件', () => {
  it('フラグ・証・道具・図鑑・入った マップ・名所・つづき', () => {
    const s = newSave();
    const e = env(s);
    expect(checkCond(undefined, e)).toBe(true);
    expect(checkCond({}, e)).toBe(true);
    expect(checkCond({ flag: 'x' }, e)).toBe(false);
    s.flags.x = true;
    expect(checkCond({ flag: 'x' }, e)).toBe(true);
    expect(checkCond({ notFlag: 'x' }, e)).toBe(false);
    expect(checkCond({ badges: 1 }, e)).toBe(false);
    s.badges.push('b1');
    expect(checkCond({ badges: 1, badge: 'b1' }, e)).toBe(true);
    expect(checkCond({ badge: 'b2' }, e)).toBe(false);
    expect(checkCond({ item: ['drop_m', 2] }, e)).toBe(false);
    addItem(s, 'drop_m', 2);
    expect(checkCond({ item: ['drop_m', 2] }, e)).toBe(true);
    expect(checkCond({ caught: flying }, e)).toBe(false);
    s.caught.push(flying);
    expect(checkCond({ caught: flying, dex: 1 }, e)).toBe(true);
    expect(checkCond({ dex: 2 }, e)).toBe(false);
    expect(checkCond({ visited: 'kazami' }, e)).toBe(false);
    recordVisit(s, 'kazami');
    expect(checkCond({ visited: 'kazami' }, e)).toBe(true);
    // むかしの セーブ: とべる 町の フラグも 入った ことに する
    s.flags.visited_minato = true;
    expect(isVisited(s, 'minato')).toBe(true);
    expect(checkCond({ landmark: 'big_tree' }, e)).toBe(false);
    addLandmark(s, 'big_tree');
    expect(checkCond({ landmark: 'big_tree' }, e)).toBe(true);
    expect(checkCond({ quest: 'q1' }, e)).toBe(false);
    s.quests = { q1: { state: 'done', step: 1 } };
    expect(checkCond({ quest: 'q1' }, e)).toBe(false);
    s.quests.q1.state = 'claimed';
    expect(checkCond({ quest: 'q1' }, e)).toBe(true);
  });

  it('all・any と すすみ具合', () => {
    const s = newSave();
    const e = env(s);
    const c: Cond = { all: [{ flag: 'a' }, { flag: 'b' }, { flag: 'c' }] };
    expect(condProgress(c, e)).toEqual([0, 3]);
    s.flags.a = true;
    s.flags.c = true;
    expect(checkCond(c, e)).toBe(false);
    expect(condProgress(c, e)).toEqual([2, 3]);
    expect(checkCond({ any: [{ flag: 'b' }, { flag: 'c' }] }, e)).toBe(true);
    expect(checkCond({ any: [{ flag: 'b' }, { flag: 'd' }] }, e)).toBe(false);
    s.caught.push(flying, ground);
    expect(condProgress({ dex: 8 }, e)).toEqual([2, 8]);
    expect(condProgress({ item: ['drop_m', 3] }, e)).toEqual([0, 3]);
    expect(condProgress({ flag: 'a' }, e)).toBeNull();
  });

  it('時間帯・天気は しくみが あれば 見る（無ければ なりたつ）', () => {
    const s = newSave();
    expect(checkCond({ time: ['night'] }, env(s))).toBe(true);
    expect(checkCond({ weather: ['rain'] }, env(s))).toBe(true);
    const night = { save: s, time: () => 'night' as const, weather: () => 'rain' };
    expect(checkCond({ time: ['night', 'evening'] }, night)).toBe(true);
    expect(checkCond({ time: ['morning'] }, night)).toBe(false);
    expect(checkCond({ weather: ['rain'] }, night)).toBe(true);
    expect(checkCond({ weather: ['snow'] }, night)).toBe(false);
    expect(checkCond({ weather: ['clear'] }, { save: s, weather: () => null })).toBe(true);
  });

  it('見せる 条件は えらんだ モンスターで きまる', () => {
    const s = newSave();
    const c: Cond = { show: { type: 'flying', minLevel: 10 } };
    expect(checkCond(c, env(s))).toBe(false);
    expect(checkCond(c, { save: s, shown: createMonster(flying, 12) })).toBe(true);
    expect(checkCond(c, { save: s, shown: createMonster(flying, 5) })).toBe(false);
    expect(checkCond(c, { save: s, shown: createMonster(ground, 30) })).toBe(false);
    expect(checkCond({ show: { species: ground } }, { save: s, shown: createMonster(ground, 3) })).toBe(true);
    expect(checkCond({ show: { time: 'night' } }, { save: s, shown: createMonster(ground, 3), time: () => 'day' })).toBe(false);
  });
});

// ------------------------------------------------------------ ようすの うつりかわり
const fetchQuest: QuestDef = {
  id: 'q_fetch', title: 'きのみ あつめ', kind: 'fetch', giver: { map: 'kazami', npc: 'a', name: 'A' }, summary: '',
  unlock: { flag: 'open' },
  steps: [
    { text: 'もりへ いく', done: { visited: 'sasayaki_forest' } },
    { text: 'ドロップを 3こ あつめる', done: { item: ['drop_m', 3] } },
  ],
  takes: [['drop_m', 3]],
  reward: { items: [['good_capsule', 2]], money: 500, flag: 'fetch_ok' },
};

describe('依頼の ようす', () => {
  it('受けられない → 受けられる → 受けている → おわった → ほうこく', () => {
    const s = newSave();
    const e = env(s);
    expect(questStatus(fetchQuest, e)).toBe('locked');
    expect(startQuest(fetchQuest, e)).toEqual([]);
    expect(s.quests?.q_fetch).toBeUndefined();
    s.flags.open = true;
    expect(questStatus(fetchQuest, e)).toBe('available');
    const ev = startQuest(fetchQuest, e);
    expect(ev.map((x) => x.kind)).toEqual(['start']);
    expect(questStatus(fetchQuest, e)).toBe('active');
    expect(currentStep(fetchQuest, e)?.text).toBe('もりへ いく');
    expect(questWhere(fetchQuest, e)).toBe('sasayaki_forest');
    expect(claimQuest(fetchQuest, e)).toEqual({ ok: false, reason: 'not_done' });
    // 2 回 受けても かわらない
    expect(startQuest(fetchQuest, e)).toEqual([]);

    recordVisit(s, 'sasayaki_forest');
    expect(advanceQuests([fetchQuest], e).map((x) => [x.kind, x.step])).toEqual([['step', 0]]);
    expect(s.quests!.q_fetch.step).toBe(1);
    addItem(s, 'drop_m', 3);
    expect(advanceQuests([fetchQuest], e).map((x) => x.kind)).toEqual(['step', 'done']);
    expect(questStatus(fetchQuest, e)).toBe('done');
    expect(questWhere(fetchQuest, e)).toBe('kazami');
    // もう いちど たしかめても 何も おきない
    expect(advanceQuests([fetchQuest], e)).toEqual([]);

    const money = s.money;
    const r = claimQuest(fetchQuest, e);
    expect(r.ok).toBe(true);
    expect(questStatus(fetchQuest, e)).toBe('claimed');
    expect(itemCount(s, 'drop_m')).toBe(0);
    expect(itemCount(s, 'good_capsule')).toBe(2);
    expect(s.money).toBe(money + 500);
    expect(s.flags.fetch_ok).toBe(true);
    expect(claimQuest(fetchQuest, e).ok).toBe(false);
  });

  it('わたす 道具が へっていたら ほうこく できず 受けている ようすに もどる', () => {
    const s = newSave();
    const e = env(s);
    s.flags.open = true;
    recordVisit(s, 'sasayaki_forest');
    addItem(s, 'drop_m', 3);
    expect(startQuest(fetchQuest, e).map((x) => x.kind)).toEqual(['start', 'step', 'step', 'done']);
    s.bag.drop_m = 1;
    const r = claimQuest(fetchQuest, e);
    expect(r).toMatchObject({ ok: false, reason: 'missing', missing: [['drop_m', 3]] });
    expect(questStatus(fetchQuest, e)).toBe('active');
    expect(s.quests!.q_fetch.step).toBe(1);
    addItem(s, 'drop_m', 2);
    expect(advanceQuests([fetchQuest], e).map((x) => x.kind)).toEqual(['step', 'done']);
    expect(claimQuest(fetchQuest, e).ok).toBe(true);
  });

  it('つづきの 依頼は まえの 依頼の ほうこくで ひらく', () => {
    const s = newSave();
    const e = env(s);
    const next: QuestDef = { ...fetchQuest, id: 'q_next', unlock: { quest: 'q_fetch' } };
    expect(questStatus(next, e)).toBe('locked');
    s.quests = { q_fetch: { state: 'done', step: 2 } };
    expect(questStatus(next, e)).toBe('locked');
    s.quests.q_fetch.state = 'claimed';
    expect(questStatus(next, e)).toBe('available');
  });
});

describe('すすむ きっかけ', () => {
  const multi: QuestDef = {
    id: 'q_multi', title: 'いろいろ', kind: 'chain', giver: { map: 'kazami', npc: 'a', name: 'A' }, summary: '',
    steps: [
      { text: 'フラグ', done: { flag: 'f1' } },
      { text: 'どうぐ', done: { item: ['drop_m', 1] } },
      { text: 'つかまえる', done: { caught: flying } },
      { text: 'マップ', done: { visited: 'route1' } },
      { text: 'しょうぶ', done: { flag: 'trainer_t1' } },
    ],
    reward: {},
  };
  it('それぞれの きっかけで 1 段ずつ すすむ', () => {
    const s = newSave();
    const e = env(s);
    startQuest(multi, e);
    const step = () => s.quests!.q_multi.step;
    s.flags.f1 = true; // フラグを 立てた
    advanceQuests([multi], e);
    expect(step()).toBe(1);
    addItem(s, 'drop_m', 1); // 道具を 手に いれた
    advanceQuests([multi], e);
    expect(step()).toBe(2);
    s.caught.push(flying); // つかまえた
    advanceQuests([multi], e);
    expect(step()).toBe(3);
    recordVisit(s, 'route1'); // マップに 入った
    advanceQuests([multi], e);
    expect(step()).toBe(4);
    s.flags.trainer_t1 = true; // 勝負に 勝った
    expect(advanceQuests([multi], e).map((x) => x.kind)).toEqual(['step', 'done']);
  });
  it('受けた ときに もう なりたっている 段は すぐ すすむ', () => {
    const s = newSave();
    const e = env(s);
    s.flags.f1 = true;
    addItem(s, 'drop_m', 1);
    const ev = startQuest(multi, e);
    expect(ev.map((x) => x.kind)).toEqual(['start', 'step', 'step']);
    expect(s.quests!.q_multi.step).toBe(2);
  });
  it('段は 順番に すすむ（あとの 段が 先に なりたっていても とばさない）', () => {
    const s = newSave();
    const e = env(s);
    startQuest(multi, e);
    s.caught.push(flying);
    recordVisit(s, 'route1');
    expect(advanceQuests([multi], e)).toEqual([]);
    s.flags.f1 = true;
    addItem(s, 'drop_m', 1);
    expect(advanceQuests([multi], e).map((x) => x.step)).toEqual([0, 1, 2, 3]);
  });
});

describe('日替わり', () => {
  const daily: QuestDef = {
    id: 'q_daily', title: 'まいにち', kind: 'show', repeat: 'daily', giver: { map: 'kazami', board: 'kazami', name: 'いらいばん' }, summary: '',
    steps: [{ text: 'みせる', done: { show: { minLevel: 5 } } }], reward: { money: 100 },
  };
  const weekly: QuestDef = { ...daily, id: 'q_weekly', repeat: 'weekly' };

  it('ほうこくした 日の うちは 受けられず、つぎの 日に また 受けられる', () => {
    const s = newSave();
    const { e, box } = dayEnv(s);
    expect(boardQuests([daily], e, 'kazami')).toHaveLength(1);
    startQuest(daily, e);
    expect(showToQuest(daily, e, createMonster(ground, 2))).toBeNull();
    expect(showToQuest(daily, e, createMonster(ground, 8))!.map((x) => x.kind)).toEqual(['step', 'done']);
    expect(claimQuest(daily, e).ok).toBe(true);
    expect(questStatus(daily, e)).toBe('claimed');
    expect(boardQuests([daily], e, 'kazami')).toHaveLength(0);
    box.day++;
    expect(questStatus(daily, e)).toBe('available');
    expect(boardQuests([daily], e, 'kazami')).toHaveLength(1);
    expect(startQuest(daily, e).map((x) => x.kind)).toEqual(['start']);
    expect(s.quests!.q_daily).toMatchObject({ state: 'active', step: 0, day: DAY + 1 });
  });

  it('週替わりは 7 日ごと', () => {
    const s = newSave();
    const { e, box } = dayEnv(s);
    box.day = 7 * 3000; // 週の はじめ
    startQuest(weekly, e);
    showToQuest(weekly, e, createMonster(ground, 9));
    claimQuest(weekly, e);
    box.day += 6;
    expect(questStatus(weekly, e)).toBe('claimed');
    box.day += 1;
    expect(questStatus(weekly, e)).toBe('available');
  });

  it('くりかえさない 依頼は ずっと claimed', () => {
    const s = newSave();
    const { e, box } = dayEnv(s);
    const once: QuestDef = { ...daily, id: 'q_once', repeat: undefined };
    startQuest(once, e);
    showToQuest(once, e, createMonster(ground, 9));
    claimQuest(once, e);
    box.day += 100;
    expect(questStatus(once, e)).toBe('claimed');
  });
});

// ------------------------------------------------------------ 体験版の 依頼
describe('体験版の 依頼', () => {
  const byId = (id: string) => QUESTS.find((q) => q.id === id)!;
  const npcIds = (map: string) => (ALL_MAPS.find((m) => m.id === map)?.objects ?? []).flatMap((o) => (o.kind === 'npc' && o.id ? [o.id] : []));

  it('4〜6 こ あり、地方の 表に のっている', () => {
    expect(QUESTS.length).toBeGreaterThanOrEqual(4);
    expect(QUESTS.length).toBeLessThanOrEqual(6);
    expect(CAMPAIGNS.soratsugi.quests).toBe(QUESTS);
    expect(new Set(QUESTS.map((q) => q.id)).size).toBe(QUESTS.length);
  });

  it('頼む 人・とどけ先・依頼板・道具・行く 場所が ある', () => {
    const maps = new Set(ALL_MAPS.map((m) => m.id));
    for (const q of QUESTS) {
      expect(maps.has(q.giver.map), q.id).toBe(true);
      if (q.giver.npc) expect(npcIds(q.giver.map), q.id).toContain(q.giver.npc);
      if (q.giver.board) {
        const boards = (ALL_MAPS.find((m) => m.id === q.giver.map)!.objects ?? []).filter((o) => o.kind === 'sign' && o.questBoard === q.giver.board);
        expect(boards, q.id).toHaveLength(1);
      }
      for (const [id] of [...(q.reward.items ?? []), ...(q.gives ?? []), ...(q.takes ?? [])]) expect(ITEMS[id], `${q.id} ${id}`).toBeDefined();
      for (const st of q.steps) {
        if (st.talk) {
          expect(npcIds(st.talk.map), q.id).toContain(st.talk.npc);
          if (st.talk.take) expect(ITEMS[st.talk.take[0]]).toBeDefined();
        }
        for (const m of [st.where, st.done?.visited]) if (m) expect(maps.has(m), `${q.id} ${m}`).toBe(true);
        expect(st.done || st.talk, q.id).toBeTruthy();
      }
    }
  });

  it('そらとぶ ともだち: ひこうタイプを 見せる', () => {
    const s = newSave();
    const e = env(s);
    const q = byId('q_sky_friend');
    expect(questStatus(q, e)).toBe('locked');
    s.flags.got_starter = true;
    expect(questMark(QUESTS, e, 'kazami_house1', { npc: 'kazami_girl' })).toBe('new');
    expect(giverQuest(QUESTS, e, 'kazami_house1', 'kazami_girl')).toBe(q);
    startQuest(q, e);
    expect(showToQuest(q, e, createMonster(ground, 10))).toBeNull();
    expect(showToQuest(q, e, createMonster(flying, 3))!.map((x) => x.kind)).toEqual(['step', 'done']);
    expect(questMark(QUESTS, e, 'kazami_house1', { npc: 'kazami_girl' })).toBe('report');
    expect(claimQuest(q, e).ok).toBe(true);
    expect(itemCount(s, 'good_capsule')).toBe(3);
    expect(questMark(QUESTS, e, 'kazami_house1', { npc: 'kazami_girl' })).toBeNull();
    expect(giverQuest(QUESTS, e, 'kazami_house1', 'kazami_girl')).toBeNull();
  });

  it('たこやの とどけもの: あずかって コモレビむらの まごに わたす', () => {
    const s = newSave();
    const e = env(s);
    const q = byId('q_kite');
    s.flags.got_starter = true;
    startQuest(q, e);
    expect(itemCount(s, 'parcel')).toBe(1);
    expect(questWhere(q, e)).toBe('komorebi_house1');
    expect(talkStepAt(QUESTS, e, 'komorebi_house1', 'kite_boy')).toBe(q);
    expect(talkStepAt(QUESTS, e, 'komorebi_house1', 'someone')).toBeNull();
    // にもつを なくしていたら すすまない
    s.bag.parcel = 0;
    expect(completeTalk(q, e)).toBeNull();
    addItem(s, 'parcel', 1);
    expect(completeTalk(q, e)!.map((x) => x.kind)).toEqual(['step', 'done']);
    expect(itemCount(s, 'parcel')).toBe(0);
    const money = s.money;
    expect(claimQuest(q, e).ok).toBe(true);
    expect(itemCount(s, 'drop_m')).toBe(3);
    expect(s.money).toBe(money + 1000);
  });

  it('ずかんの おてつだい: 8 しゅるい つかまえる', () => {
    const s = newSave();
    const e = env(s);
    const q = byId('q_dex_study');
    s.flags.got_dex = true;
    startQuest(q, e);
    for (const sp of SPECIES_LIST.slice(0, 7)) s.caught.push(sp.id);
    expect(advanceQuests(QUESTS, e)).toEqual([]);
    s.caught.push(SPECIES_LIST[7].id);
    expect(advanceQuests(QUESTS, e).map((x) => x.kind)).toEqual(['step', 'done']);
    expect(claimQuest(q, e).ok).toBe(true);
    expect(itemCount(s, 'good_capsule')).toBe(5);
  });

  it('やまおとこの うでだめし: 3 にんに 勝つ', () => {
    const s = newSave();
    const e = env(s);
    const q = byId('q_hikers');
    s.flags.trial2_done = true;
    startQuest(q, e);
    expect(questWhere(q, e)).toBe('route3');
    s.flags.trainer_route3_1 = true;
    s.flags.trainer_route3_3 = true;
    expect(advanceQuests(QUESTS, e)).toEqual([]);
    expect(condProgress(currentStep(q, e)!.done, e)).toEqual([2, 3]);
    s.flags.trainer_route3_5 = true;
    expect(advanceQuests(QUESTS, e).map((x) => x.kind)).toEqual(['step', 'done']);
    expect(claimQuest(q, e).ok).toBe(true);
  });

  it('依頼板: カネヤマの ようす と 日替わりの つよい モンスター', () => {
    const s = newSave();
    const { e, box } = dayEnv(s);
    expect(boardQuests(QUESTS, e, 'kazami')).toEqual([]);
    expect(questMark(QUESTS, e, 'kazami', { board: 'kazami' })).toBeNull();
    s.flags.got_starter = true;
    expect(boardQuests(QUESTS, e, 'kazami').map((q) => q.id)).toEqual(['b_kaneyama_news']);
    expect(questMark(QUESTS, e, 'kazami', { board: 'kazami' })).toBe('new');
    s.badges.push('b1');
    expect(boardQuests(QUESTS, e, 'kazami').map((q) => q.id)).toEqual(['b_kaneyama_news', 'b_daily_strong']);

    const news = byId('b_kaneyama_news');
    startQuest(news, e);
    recordVisit(s, 'kaneyama');
    expect(advanceQuests(QUESTS, e).map((x) => x.kind)).toEqual(['step', 'done']);
    expect(questMark(QUESTS, e, 'kazami', { board: 'kazami' })).toBe('report');
    expect(claimQuest(news, e).ok).toBe(true);

    const daily = byId('b_daily_strong');
    startQuest(daily, e);
    expect(showToQuest(daily, e, createMonster(ground, 14))).toBeNull();
    expect(showToQuest(daily, e, createMonster(ground, 15))).not.toBeNull();
    expect(claimQuest(daily, e).ok).toBe(true);
    expect(boardQuests(QUESTS, e, 'kazami')).toEqual([]);
    box.day++;
    expect(boardQuests(QUESTS, e, 'kazami').map((q) => q.id)).toEqual(['b_daily_strong']);
  });
});

// ------------------------------------------------------------ つぎの 目あて
describe('つぎの 目あて', () => {
  it('表の 順に 先頭の まだの もの。組は いっしょに 並べる', () => {
    const s = newSave();
    const e = env(s);
    const goals: GoalDef[] = [
      { until: { flag: 'a' }, text: 'A' },
      { until: { flag: 'b' }, text: 'B1', group: 'g' },
      { until: { flag: 'c' }, text: 'B2', group: 'g' },
      { until: { flag: 'd' }, text: 'C' },
      { when: { flag: 'd' }, until: { flag: 'e' }, text: 'D' },
    ];
    const now = () => currentGoals(goals, e).map((g) => g.text);
    expect(now()).toEqual(['A']);
    s.flags.a = true;
    expect(now()).toEqual(['B1', 'B2']);
    s.flags.c = true;
    expect(now()).toEqual(['B1']);
    s.flags.b = true;
    expect(now()).toEqual(['C']);
    s.flags.d = true;
    expect(now()).toEqual(['D']);
    s.flags.e = true;
    expect(now()).toEqual([]);
  });

  it('体験版: 物語の フラグを 順に たてると 目あてが 1 つずつ すすむ', () => {
    expect(CAMPAIGNS.soratsugi.goals).toBe(GOALS);
    const s = newSave();
    const e = env(s);
    /** その 目あてを おわらせる（until を なりたたせる） */
    const meet = (c: Cond) => {
      if (c.flag) s.flags[c.flag] = true;
      if (c.badge) s.badges.push(c.badge);
      if (c.visited) recordVisit(s, c.visited);
      for (const x of c.all ?? []) meet(x);
    };
    const seen: string[] = [];
    for (let guard = 0; guard < 100; guard++) {
      const cur = currentGoals(GOALS, e);
      if (!cur.length) break;
      expect(cur).toHaveLength(1);
      seen.push(cur[0].text);
      meet(cur[0].until);
    }
    // 表の どれも とばされず、表の 順に 出た
    expect(seen).toEqual(GOALS.map((g) => g.text));
  });

  it('体験版: 目あての フラグは どこかで たち、行き先の マップが ある', () => {
    const maps = new Set(ALL_MAPS.map((m) => m.id));
    const all = Object.entries(SOURCES).filter(([k]) => !k.endsWith('/goals.ts')).map(([, v]) => v).join('\n');
    const story = SOURCES['../src/world/story.ts'];
    expect(story).toContain('gotStarter');
    expect(all.includes("'no_such_story_flag'")).toBe(false);
    for (const g of GOALS) {
      if (g.target) expect(maps.has(g.target), g.target).toBe(true);
      const flag = g.until.flag;
      if (flag) {
        // そのまま 書いて あるか、FLAGS の 名前で 書いてある
        const key = story.match(new RegExp(`(\\w+): '${flag}'`))?.[1];
        expect(all.includes(`'${flag}'`) || (key && all.includes(`.${key}`)), flag).toBeTruthy();
      }
    }
    // さいしょは 研究所へ
    expect(currentGoals(GOALS, env(newSave()))[0].target).toBe('lab_in');
  });
});
