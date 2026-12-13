/**
 * セーブ v3（地方・本編の 項目）と 3 つの スロット・meta（docs/v2/FEATURES.md §1）。
 * IndexedDB の かわりに メモリの 入れ物（save/store.ts の memoryStore）で しらべる。
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createMonster } from '../src/game/monster';
import { FACILITY_RULES, startChallenge } from '../src/game/facility';
import {
  defaultSettings, deleteSlot, exportFileName, loadMeta, loadSlot, migrate, newSave, readSlots, SAVE_VERSION, setSaveStore,
  slotUsed, writeMeta, writeSave, writeSettings, type SaveData,
} from '../src/save/save';
import { indexedDbStore, memoryStore } from '../src/save/store';
import { CAMPAIGN_INFO, campaignReady, MIHATE_READY } from '../src/world/campaign';
import { CAMPAIGNS } from '../src/world';
import { getMapDef, hasMap } from '../src/world/maps';

/** 体験版（v2）の ころの ありそうな セーブ（JSON に して 読みもどした 形） */
function v2Fixture(): Record<string, unknown> {
  const s = newSave() as Partial<SaveData> & Record<string, unknown>;
  delete s.campaign;
  s.version = 2;
  s.savedAt = '2026-12-01T10:20:30.000Z';
  s.playSeconds = 4 * 3600 + 25 * 60;
  s.started = true;
  s.name = 'ミナミ';
  s.rival = 'ハヤト';
  s.player = { map: 'kazami', x: 12, y: 7, facing: 'left' };
  s.respawn = { map: 'kazami', x: 10, y: 9 };
  s.money = 12345;
  s.party = [createMonster('hibanagiri', 34, { nature: 'いじっぱり' }), createMonster('narukamo', 28)];
  s.boxes![2] = [createMonster('watahime', 12)];
  s.bag = { dex: 1, capsule: 12, drop_m: 3 };
  s.seen = ['hokuchi', 'hibanagiri', 'narukamo', 'watahime'];
  s.caught = ['hokuchi', 'hibanagiri', 'narukamo', 'watahime'];
  s.badges = ['b1', 'b2', 'b3'];
  s.flags = { intro_done: true, got_starter: true, rival1_done: true };
  s.vars = { starter: 1 };
  s.repel = 40;
  s.settings = { ...defaultSettings(), bgmVolume: 0.4, textSpeed: 2, follower: false };
  startChallenge(s as SaveData, (s.party as SaveData['party']).slice(0, 2), FACILITY_RULES.single, 42);
  return JSON.parse(JSON.stringify(s));
}

afterEach(() => setSaveStore(indexedDbStore()));

describe('セーブ v3（地方と 本編の 項目）', () => {
  it('v2 の セーブは 中身が かわらず、地方は ソラツギ', () => {
    const v2 = v2Fixture();
    const s = migrate(structuredClone(v2));
    expect(SAVE_VERSION).toBe(3);
    expect(s.version).toBe(3);
    expect(s.campaign).toBe('soratsugi');
    expect(s).toEqual({ ...v2, version: 3, campaign: 'soratsugi' });
    // 本編の 項目は 足さない（無くても うごく）
    for (const k of ['clock', 'quests', 'research', 'achievements', 'title', 'daycare', 'chain', 'visited', 'landmarks']) expect(k in s).toBe(false);
  });

  it('v1（パイロット版）も ソラツギ（進行は ひきつがない）', () => {
    const s = migrate({ version: 1, flags: { a: true }, settings: { bgmVolume: 0.3 } });
    expect(s.campaign).toBe('soratsugi');
    expect(s.player).toEqual({ map: 'home_2f', x: 4, y: 4, facing: 'down' });
  });

  it('本編の 項目は そのまま 読みもどせる', () => {
    const a = newSave();
    a.clock = { day: 3, minute: 600 };
    a.quests = { q_lost_map: { state: 'active', step: 1 }, q_daily: { state: 'claimed', step: 2, day: 12 } };
    a.research = { hokuchi: { seen: 4, caught: 1, seenNight: 2 } };
    a.achievements = { first_catch: '2026-12-13' };
    a.title = 'みならい そくりょうし';
    a.daycare = { mons: [createMonster('kororin', 20)], steps: 120, egg: false };
    a.chain = { species: 'kororin', count: 7 };
    a.visited = ['home_2f', 'satoyama'];
    a.landmarks = ['big_tree'];
    const b = migrate(JSON.parse(JSON.stringify(a)));
    expect(b).toEqual(JSON.parse(JSON.stringify(a)));
  });

  it('地方: しらない 値は ソラツギ、ミハテは その まま（場所が 無ければ ミハテの はじめの 場所）', () => {
    expect(migrate({ version: 3, campaign: 'nowhere' }).campaign).toBe('soratsugi');
    const m = migrate({ version: 3, campaign: 'mihate' });
    expect(m.campaign).toBe('mihate');
    expect(m.player).toEqual(CAMPAIGN_INFO.mihate.start);
    expect(newSave('mihate').campaign).toBe('mihate');
  });

  it('あたらしい セーブ（ソラツギ）は 今までと おなじ 場所から', () => {
    const s = newSave();
    expect(s.campaign).toBe('soratsugi');
    expect(s.player).toEqual({ map: 'home_2f', x: 4, y: 4, facing: 'down' });
    expect(s.respawn).toEqual({ map: 'satoyama', x: 10, y: 12 });
  });

  it('書き出しの ファイル名に スロットと 地方が 入る', () => {
    const name = exportFileName(newSave(), 2, new Date(2026, 11, 13, 9, 5));
    expect(name).toBe('samplegame-slot2-soratsugi-20261213-0905.json');
  });
});

describe('3 つの スロットと meta', () => {
  const saveNamed = (name: string, campaign: SaveData['campaign'] = 'soratsugi') => {
    const s = newSave(campaign);
    s.name = name;
    s.started = true;
    return s;
  };

  it('スロットごとに べつべつに 書いて 読める・けしても ほかは のこる', async () => {
    const st = memoryStore();
    setSaveStore(st);
    await writeSave(saveNamed('イチ'), 1);
    await writeSave(saveNamed('ニ'), 2);
    await writeSave(saveNamed('サン'), 3);
    expect((await loadSlot(1))!.name).toBe('イチ');
    expect((await loadSlot(2))!.name).toBe('ニ');
    expect((await loadSlot(3))!.name).toBe('サン');
    // 書いた あとで もとの データを かえても、入れ物の 中は かわらない
    const s1 = (await loadSlot(1))!;
    s1.money = 1;
    expect((await loadSlot(1))!.money).toBe(3000);
    await deleteSlot(2);
    expect(await loadSlot(2)).toBeNull();
    const infos = await readSlots();
    expect(infos.map((i) => i.save?.name ?? null)).toEqual(['イチ', null, 'サン']);
    expect(infos.every((i) => i.error === null)).toBe(true);
    expect([...st.data.keys()].sort()).toEqual(['meta', 'slot1', 'slot3']);
  });

  it('さいごに 書いた スロットを meta に おぼえる', async () => {
    setSaveStore(memoryStore());
    await writeSave(saveNamed('イチ'), 1);
    await writeSave(saveNamed('サン'), 3);
    expect((await loadMeta()).meta.lastSlot).toBe(3);
    await writeMeta({ lastSlot: 2, settings: defaultSettings() });
    expect((await loadMeta()).meta.lastSlot).toBe(2);
  });

  it('せっていは スロットに 共通（meta.settings が 正。スロットを 読むと 上書きされる）', async () => {
    setSaveStore(memoryStore());
    const a = saveNamed('イチ');
    a.settings.bgmVolume = 0.1;
    await writeSave(a, 1);
    const b = saveNamed('ニ');
    b.settings.bgmVolume = 0.7;
    b.settings.textSpeed = 3;
    await writeSave(b, 2);
    // スロット 1 も、さいごに 書いた せってい
    expect((await loadSlot(1))!.settings.bgmVolume).toBe(0.7);
    expect((await loadSlot(1))!.settings.textSpeed).toBe(3);
    // せっていだけ 書く（タイトルや メニューの せってい）: どの スロットにも きく。進行は かわらない
    await writeSettings({ ...defaultSettings(), bgmVolume: 0.25, follower: false });
    for (const slot of [1, 2] as const) {
      const s = (await loadSlot(slot))!;
      expect(s.settings.bgmVolume).toBe(0.25);
      expect(s.settings.follower).toBe(false);
    }
    expect((await loadSlot(1))!.name).toBe('イチ');
    expect((await loadMeta()).meta.lastSlot).toBe(2);
  });

  it('meta が なく むかしの slot1 が あれば、その せっていで meta を つくる（slot1 は スロット 1 の まま）', async () => {
    const legacy = v2Fixture();
    const st = memoryStore({ slot1: legacy });
    setSaveStore(st);
    const { meta, fresh } = await loadMeta();
    expect(fresh).toBe(false);
    expect(meta.lastSlot).toBe(1);
    expect(meta.settings.bgmVolume).toBe(0.4);
    expect(meta.settings.follower).toBe(false);
    expect(st.data.get('meta')).toEqual(meta);
    // slot1 は 書きかえない
    expect(st.data.get('slot1')).toEqual(legacy);
    const s = (await loadSlot(1))!;
    expect(s).toEqual({ ...legacy, version: 3, campaign: 'soratsugi' });
    expect(slotUsed(s)).toBe(true);
  });

  it('なにも ない 端末は はじめて（meta は まだ 書かない）', async () => {
    const st = memoryStore();
    setSaveStore(st);
    const { meta, fresh } = await loadMeta();
    expect(fresh).toBe(true);
    expect(meta).toEqual({ lastSlot: 1, settings: defaultSettings() });
    expect(st.data.size).toBe(0);
    expect((await readSlots()).map((i) => i.save)).toEqual([null, null, null]);
    // せっていを かえると meta が できる
    await writeSettings({ ...defaultSettings(), sfxVolume: 0.2 });
    expect((await loadMeta()).fresh).toBe(false);
    expect((await loadMeta()).meta.settings.sfxVolume).toBe(0.2);
  });

  it('むかしの 版が せっていだけ 書いた slot1（レポートなし）は からっぽ あつかい', async () => {
    const onlySettings = { ...newSave(), version: 2, settings: { ...defaultSettings(), bgmVolume: 0.5 } } as Record<string, unknown>;
    delete onlySettings.campaign;
    setSaveStore(memoryStore({ slot1: onlySettings }));
    const [s1] = await readSlots();
    expect(s1.save).not.toBeNull();
    expect(slotUsed(s1.save)).toBe(false);
    expect((await loadMeta()).meta.settings.bgmVolume).toBe(0.5);
  });

  it('読めない データの スロットは わけを つけて かえす（ほかの スロットは 読める）', async () => {
    setSaveStore(memoryStore({ slot2: { version: 99 }, slot3: saveNamed('サン') }));
    const infos = await readSlots();
    expect(infos[0]).toEqual({ slot: 1, save: null, error: null });
    expect(infos[1].save).toBeNull();
    expect(infos[1].error).toBeTruthy();
    expect(infos[2].save!.name).toBe('サン');
    await expect(loadSlot(2)).rejects.toThrow();
  });
});

describe('地方の 登録（world/index.ts）', () => {
  it('ソラツギ: いまの マップ・トレーナー・はじめの 場所', () => {
    const c = CAMPAIGNS.soratsugi;
    expect(c.maps.length).toBeGreaterThan(50);
    expect(c.trainers.leader_hayate).toBeTruthy();
    expect(hasMap(c.start.map)).toBe(true);
    expect(getMapDef(c.respawn.map).id).toBe(c.respawn.map);
    expect(c.start).toEqual(newSave().player);
    expect(c.dexOrder.length).toBeGreaterThan(100);
    expect(new Set(c.dexOrder).size).toBe(c.dexOrder.length);
    expect(c.flyTowns.length).toBeGreaterThan(0);
    for (const id of c.flyTowns) expect(getMapDef(id).fly, id).toBeTruthy();
    expect(campaignReady('soratsugi')).toBe(true);
  });

  it('ミハテ: はじめの 場所が ある（遊べるように なるまで タイトルでは えらべない）', () => {
    const c = CAMPAIGNS.mihate;
    expect(hasMap(c.start.map)).toBe(true);
    expect(c.maps.some((m) => m.id === c.start.map)).toBe(true);
    expect(getMapDef(c.respawn.map).id).toBe(c.respawn.map);
    expect(c.trainers.mh_kei1_a).toBeTruthy();
    expect(c.flyTowns.length).toBeGreaterThan(0);
    // テストでは ためしの えらびかた（?mihate・npm run dev）は きかない
    expect(campaignReady('mihate')).toBe(MIHATE_READY);
    const pilotMaps = new Set(CAMPAIGNS.soratsugi.maps.map((m) => m.id));
    for (const m of c.maps) expect(pilotMaps.has(m.id), m.id).toBe(false);
  });
});
