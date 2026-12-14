/**
 * 本編（ミハテ）の しあげ: クリアの あとの ちぐはぐ・やりのこしの 点検。
 * - ツヅリは クリアの あと モトイの いえ だけ（ノロシの やどには いない）。てがみ（Q52）を まだ うけて いなければ いえで たのむ
 * - クリア後の アマツシマの バトル施設「ミハテの ルール」の へや（ミハテ図鑑の 種族だけ・レベル 50・シングル／ダブル・きろくは べつ）
 * - うつろいの しまは クリアの あと そらとぶ 地図に のる
 * - 称号（save.title）は トレーナーカードに 出る
 * - いせきの もちこみの えらぶ 画面の 下は「いせき・もちこみ」
 */
import { describe, expect, it } from 'vitest';
import { FACILITY_MASTER, FACILITY_MASTER_MIHATE, FACILITY_SETS, FACILITY_DOUBLE_SETS, MIHATE_RULE_BANNED } from '../src/data/facility';
import { MIHATE_DEX } from '../src/data/dexMihate';
import { canLearnTm, learnsetOf } from '../src/data/learnsets';
import { SPECIES } from '../src/data/species';
import {
  challengeRules, eligibility, endChallenge, FACILITY_RULES, FACILITY_RULES_MIHATE, getFacility, masterTeam, recordOf, recordWin, roundOpponents,
  rulesFor, rulesName, seededRng, setPool, startChallenge, validateTeam,
} from '../src/game/facility';
import { createMonster } from '../src/game/monster';
import { parseMap, present, staticBlocked } from '../src/overworld/map';
import { newSave } from '../src/save/save';
import { FAC_MAPS_MIHATE, facMaps } from '../src/script/facility';
import { onFlyMap } from '../src/ui/fly';
import { BADGE_TYPES, badgeLook, badgeMotif, cardBadges, cardRows, MIHATE_BADGES } from '../src/ui/trainerCard';
import { addBadge } from '../src/game/state';
import { BADGE_HISHI } from '../src/world/mihate/ashinami/flags';
import { BADGE_WADACHI } from '../src/world/mihate/hatenashi/flags';
import { BADGE_BENI } from '../src/world/mihate/benigara/flags';
import { BADGE_HARI } from '../src/world/mihate/isago/flags';
import { BADGE_KOORI } from '../src/world/mihate/neyuki/flags';
import { BADGE_HOSHIZOKO } from '../src/world/mihate/sokozora/flags';
import { BADGE_OTOGI } from '../src/world/mihate/mishirazu/flags';
import { BADGE_ITADAKI } from '../src/world/mihate/amanofuchi/flags';
import { MAPS as TRIAL_FACILITY_MAPS } from '../src/world/maps/facility';
import { allEncounters } from '../src/world/encounters';
import { MIHATE_MAPS, MIHATE_TRAINERS } from '../src/world/mihate';
import { plannedMissing, sp } from '../src/world/mihate/planned';
import { CL } from '../src/world/mihate/climax/flags';
import { GAME_CLEAR } from '../src/world/mihate/postgame2/flags';
import { ISLE_FLY } from '../src/world/mihate/utsuroi/isle';
import { motikomiRules } from '../src/world/mihate/utsuroi/flow';
import type { DecorObj, MapDef, NpcObj, ScriptCtx } from '../src/world/types';
import { MIHATE_QUESTS as MIHATE_QUESTS_ALL } from '../src/world/mihate';
import { dojoQuestFlag } from '../src/world/mihate/postgame2/dojo';
import { COVE_MAP_FLAG } from '../src/world/mihate/sokusen1';

const byId = new Map(MIHATE_MAPS.map((m) => [m.id, m]));
const map = (id: string): MapDef => byId.get(id)!;
const npc = (m: string, id: string) => (map(m).objects ?? []).find((o) => o.kind === 'npc' && o.id === id) as NpcObj;
const mon = (species: string, item: string | null) => createMonster(species, 30, { item, rng: seededRng(species.length), shinyChance: 0 });

describe('ツヅリの いばしょ（クリアの まえと あと）', () => {
  it('C5 の あと クリアまでは ノロシの やど、クリアの あとは モトイの いえ だけ', () => {
    const inn = npc('noroshi_inn', 'tsuzuri_inn');
    const home = npc('motoi_suminawa', 'pg2_tsuzuri');
    expect(inn && home).toBeTruthy();
    const before = { [CL.tsuzuriDefect]: true };
    const after = { [CL.tsuzuriDefect]: true, [GAME_CLEAR]: true };
    expect(present(inn, before)).toBe(true);
    expect(present(home, before)).toBe(false);
    expect(present(inn, after)).toBe(false);
    expect(present(home, after)).toBe(true);
  });

  it('ほかの ツヅリは クリアの あとに 出ない（いつも 1 人）', () => {
    const after: Record<string, boolean> = { [CL.tsuzuriDefect]: true, [GAME_CLEAR]: true, [CL.archiveOpen]: true, [CL.kiriCalmed]: true };
    const shown = MIHATE_MAPS.flatMap((m) => (m.objects ?? []).filter((o) => (o.kind === 'npc' && (o.id ?? '').startsWith('tsuzuri') || o.kind === 'npc' && o.id === 'pg2_tsuzuri') && present(o, after)).map((o) => `${m.id}:${(o as NpcObj).id}`));
    expect(shown.length).toBeLessThanOrEqual(1);
  });
});

describe('バトル施設「ミハテの ルール」の へや', () => {
  it('ミハテの クリア後の アマツシマに やかた（おなじ つくり・sg_ の id）が あり、出入りが つながる', () => {
    for (const id of Object.values(FAC_MAPS_MIHATE)) expect(byId.has(id), id).toBe(true);
    expect(facMaps('mihate')).toBe(FAC_MAPS_MIHATE);
    expect(facMaps('soratsugi').lobby).toBe('kazashirube_lobby');
    const islet = map('sg_kazashirube');
    const out = (islet.warps ?? []).find((w) => w.to === 'sg_amatsushima');
    expect(out).toBeTruthy();
    const back = (map('sg_amatsushima').warps ?? []).find((w) => w.to === 'sg_kazashirube');
    expect(back).toBeTruthy();
    // いく 先の マスに 立てる
    for (const [to, x, y] of [[out!.to, out!.tx, out!.ty], [back!.to, back!.tx, back!.ty]] as const) {
      expect(staticBlocked(parseMap(map(to)), x, y, {}), `${to} (${x},${y})`).toBe(false);
    }
    // ロビーに「ミハテの ルール」の うけつけ。体験版の やかたには いない
    expect(npc('sg_kazashirube_lobby', 'desk_mihate')).toBeTruthy();
    expect(TRIAL_FACILITY_MAPS.flatMap((m) => m.objects ?? []).some((o) => o.kind === 'npc' && o.id === 'desk_mihate')).toBe(false);
    // 体験版の やかたの id は もとの まま
    expect(TRIAL_FACILITY_MAPS.map((m) => m.id)).toEqual(['kazashirube', 'kazashirube_lobby', 'kazashirube_hall']);
  });

  it('ルール: レベル 50・シングル 3 匹／ダブル 4 匹・ミハテ図鑑の 種族だけ（伝説は のぞく）', () => {
    for (const f of ['single', 'double'] as const) {
      const r = rulesFor(f, 'mihate');
      expect(r).toBe(FACILITY_RULES_MIHATE[f]);
      expect(r.level).toBe(50);
      expect(r.teamSize).toBe(FACILITY_RULES[f].teamSize);
      expect(rulesName(r)).toContain('ミハテの ルール');
      expect(rulesFor(f)).toBe(FACILITY_RULES[f]);
      expect(rulesName(FACILITY_RULES[f])).toBe(f === 'single' ? 'シングル' : 'ダブル');
    }
    for (const id of MIHATE_RULE_BANNED) expect(MIHATE_DEX, id).toContain(id);
    const R = FACILITY_RULES_MIHATE.single;
    expect(eligibility(mon('raiun', null), R)).toBe('ok');
    expect(eligibility(mon('hitoyojima', null), R)).toBe('banned');
    const trialOnly = 'ponha';
    expect(MIHATE_DEX).not.toContain(trialOnly);
    expect(eligibility(mon(trialOnly, null), R)).toBe('outside');
    expect(eligibility(mon(trialOnly, null), FACILITY_RULES.single)).not.toBe('outside');
    const team = [mon('raiun', 'moss'), mon('shiokaze', 'one_scarf'), mon(trialOnly, 'power_orb')];
    expect(validateTeam(team, R).issues).toContainEqual({ index: 2, reason: 'outside' });
  });

  it('あいての くみあわせ・あるじの てもちは ミハテの 種族だけ（わざ・とくせいも ただしい）', () => {
    const allowed = new Set(MIHATE_DEX.filter((id) => !MIHATE_RULE_BANNED.includes(id)));
    for (const f of ['single', 'double'] as const) {
      const pool = setPool(FACILITY_RULES_MIHATE[f]);
      expect(pool.length, f).toBeGreaterThanOrEqual(40);
      for (const p of pool) expect(allowed.has(p.set.species), p.set.species).toBe(true);
      for (const t of [1, 2, 3, 4, 5]) expect(pool.some((p) => p.set.tier === t), `${f} ランク ${t}`).toBe(true);
      // あるじの ラウンドも ふくめて どの ラウンドも 人数・匹数が そろう
      for (let round = 0; round < 8; round++) {
        const opp = roundOpponents(4242, round, FACILITY_RULES_MIHATE[f]);
        expect(opp.length).toBe(7);
        for (const o of opp) {
          expect(o.sets.length).toBe(FACILITY_RULES_MIHATE[f].teamSize);
          for (const s of o.sets) expect(allowed.has(s.species), s.species).toBe(true);
        }
      }
      for (const kind of ['silver', 'gold'] as const) {
        const team = masterTeam(kind, f, 'mihate');
        expect(team.length).toBe(FACILITY_RULES_MIHATE[f].teamSize);
        expect(new Set(team.map((s) => s.species)).size).toBe(team.length);
        expect(new Set(team.map((s) => s.item)).size).toBe(team.length);
        for (const s of team) {
          const sp = SPECIES[s.species];
          expect(allowed.has(s.species), s.species).toBe(true);
          expect([...sp.abilities, sp.hidden].filter(Boolean), `${s.species} ${s.ability}`).toContain(s.ability);
          const learn = new Set(learnsetOf(sp).map(([, m]) => m));
          for (const m of s.moves) expect(learn.has(m) || canLearnTm(sp, m), `${s.species} ${m}`).toBe(true);
        }
      }
    }
    // あるじの てもちは 施設の くみあわせ（体験版の データ）から とった もの
    const known = [...FACILITY_SETS, ...FACILITY_DOUBLE_SETS, ...FACILITY_MASTER.silver, ...FACILITY_MASTER.gold, ...FACILITY_MASTER.double.silver, ...FACILITY_MASTER.double.gold].map((s) => `${s.species}/${s.ability}/${s.item}`);
    const masters = [FACILITY_MASTER_MIHATE.silver, FACILITY_MASTER_MIHATE.gold, FACILITY_MASTER_MIHATE.double.silver, FACILITY_MASTER_MIHATE.double.gold].flat();
    expect(masters.filter((s) => !known.includes(`${s.species}/${s.ability}/${s.item}`)).map((s) => s.species)).toEqual([]);
  });

  it('おなじ シードでも かざしるべの ルールとは べつの あいて。かざしるべの ルールの あいては もとの まま', () => {
    const open = roundOpponents(77, 1, FACILITY_RULES.single).map((o) => o.sets.map((s) => s.species).join());
    const mh = roundOpponents(77, 1, FACILITY_RULES_MIHATE.single).map((o) => o.sets.map((s) => s.species).join());
    expect(mh).not.toEqual(open);
    expect(roundOpponents(77, 1, FACILITY_RULES.single).map((o) => o.sets.map((s) => s.species).join())).toEqual(open);
  });

  it('きろくは かざしるべの ルールと べつ（BP は ひとつ）。とちゅうで やすんでも ルールが のこる', () => {
    const save = newSave('mihate');
    const team = [mon('raiun', 'moss'), mon('shiokaze', 'one_scarf'), mon('raiseki', 'spike_helmet')];
    const R = FACILITY_RULES_MIHATE.single;
    const ch = startChallenge(save, team, R, 9);
    expect(ch.ruleset).toBe('mihate');
    expect(challengeRules(ch)).toBe(R);
    recordWin(save, R);
    recordWin(save, R);
    const f = getFacility(save);
    expect(recordOf(f, 'single', 'mihate').best).toBe(2);
    expect(f.records.single.best).toBe(0);
    expect(f.points).toBeGreaterThan(0);
    // セーブを 読みなおしても ルールが のこる
    const again = JSON.parse(JSON.stringify(save));
    expect(challengeRules(getFacility(again).challenge!)).toBe(R);
    endChallenge(save);
    expect(recordOf(getFacility(save), 'single', 'mihate').last).toBe(2);
    expect(getFacility(save).records.single.last).toBe(0);
    // かざしるべの ルールの ちょうせんには ruleset が 書かれない（むかしの セーブと おなじ かたち）
    expect(startChallenge(save, team, FACILITY_RULES.single, 9).ruleset).toBeUndefined();
  });
});

describe('うつろいの しま: そらとぶ', () => {
  it('クリアの あとに 地図に のり、とべる（おりる マスは 通れる）', () => {
    const isle = map('utsuroi_isle');
    expect(isle.fly).toEqual(ISLE_FLY);
    expect(isle.townMap).toBeTruthy();
    expect(isle.mapIf).toBe(GAME_CLEAR);
    expect(onFlyMap(isle, {})).toBe(false);
    expect(onFlyMap(isle, { [GAME_CLEAR]: true })).toBe(true);
    expect(staticBlocked(parseMap(isle), ISLE_FLY.x, ISLE_FLY.y, {})).toBe(false);
    // mapIf を つかうのは クリア後に ひらく 場所だけ
    for (const m of MIHATE_MAPS.filter((d) => d.mapIf)) expect(m.mapIf, m.id).toBe(GAME_CLEAR);
  });
});

describe('トレーナーカード: 称号', () => {
  it('save.title が あれば 「しょうごう」の 行が 出る', () => {
    const s = newSave('mihate');
    expect(cardRows(s).some(([k]) => k === 'しょうごう')).toBe(false);
    s.title = 'きりもりの いせきびと';
    expect(cardRows(s)).toContainEqual(['しょうごう', 'きりもりの いせきびと']);
  });
});

describe('トレーナーカード: 証の ならび', () => {
  it('ミハテの セーブは しるべ守の 8 つの 証を ならべる（体験版は 試練の 証 b1〜b8）', () => {
    const all = [BADGE_HISHI, BADGE_WADACHI, BADGE_BENI, BADGE_HARI, BADGE_KOORI, BADGE_HOSHIZOKO, BADGE_OTOGI, BADGE_ITADAKI];
    const s = newSave('mihate');
    expect(cardBadges(s).map((b) => b.id)).toEqual(all);
    expect(cardBadges(s).filter((b) => b.owned)).toHaveLength(0);
    addBadge(s, BADGE_WADACHI);
    addBadge(s, 'b1');
    expect(cardBadges(s).filter((b) => b.owned).map((b) => b.id)).toEqual([BADGE_WADACHI]);
    const t = newSave('soratsugi');
    addBadge(t, 'b1');
    expect(cardBadges(t).map((b) => b.id)).toEqual(['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8']);
    expect(cardBadges(t).filter((b) => b.owned).map((b) => b.id)).toEqual(['b1']);
  });

  it('ミハテの 証は 証ごとの 模様（11×11、ほかの 証とも 体験版の 模様とも ちがう）', () => {
    const seen = new Set(BADGE_TYPES.map((t) => badgeMotif(t)!.join('/')));
    for (const b of MIHATE_BADGES) {
      const m = badgeMotif(b.id);
      expect(m, b.id).toBeDefined();
      expect(m!).toHaveLength(11);
      for (const row of m!) expect(row, b.id).toMatch(/^[.#+]{11}$/);
      // 明るい 点が しっかり ある（円盤だけ には ならない）
      expect(m!.join('').split('#').length - 1, b.id).toBeGreaterThan(20);
      const key = m!.join('/');
      expect(seen.has(key), `${b.id} の 模様が かぶる`).toBe(false);
      seen.add(key);
      expect(b.name.endsWith('の あかし'), b.id).toBe(true);
    }
  });

  it('証の 絵の もと: ミハテは 証の id の 模様、体験版は タイプの 模様', () => {
    expect(badgeLook(BADGE_BENI)).toEqual({ type: 'ground', motif: BADGE_BENI });
    expect(badgeLook('b3')).toEqual({ type: 'rock', motif: 'rock' });
    expect(badgeLook('b9')).toBeNull();
    expect(badgeLook('nanika')).toBeNull();
    const s = newSave('mihate');
    expect(cardBadges(s).every((b) => b.motif === b.id)).toBe(true);
    expect(cardBadges(newSave('soratsugi')).map((b) => b.motif)).toEqual(BADGE_TYPES);
  });
});

describe('うつろいの いせき: もちこみの えらぶ 画面', () => {
  it('画面の 下の よびなは シングル では なく いせきの もちこみ', () => {
    for (const n of [3, 4, 5, 6]) {
      expect(rulesName(motikomiRules(n))).not.toBe('シングル');
      expect(rulesName(motikomiRules(n))).toContain('もちこみ');
    }
  });
});

describe('planned.ts の かわり（sp）', () => {
  const files = import.meta.glob('../src/world/mihate/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
  const calls = Object.entries(files).flatMap(([f, src]) => [...src.matchAll(/\bsp\('([a-z0-9_]+)', '([a-z0-9_]+)'\)/g)]
    .filter(() => !f.endsWith('planned.ts'))
    .map((m) => ({ f, id: m[1], standIn: m[2] })));

  it('ソースの sp(id, かわり) の id は どれも SPECIES に あり、いつも id そのものに なる（かわりは どこにも 出ない）', () => {
    expect(calls.length).toBeGreaterThan(0);
    expect(plannedMissing(calls.map((c) => c.id))).toEqual([]);
    for (const c of calls) expect(sp(c.id, c.standIn), `${c.f} ${c.id}`).toBe(c.id);
  });

  it('かわりの 種族しか ない 出現表・手持ちは ない（ミハテの マップ・トレーナーに かわりだけが のこって いない）', () => {
    const used = new Set<string>();
    // クリア後に いく ソラツギ（sg_）は 体験版の 種族が 出るので のぞく
    for (const m of MIHATE_MAPS.filter((d) => !d.id.startsWith('sg_'))) for (const enc of allEncounters(m)) for (const list of Object.values(enc)) for (const e of list ?? []) used.add(e.species);
    for (const t of MIHATE_TRAINERS) for (const p of t.party) used.add(p.species);
    // かわりに つかって いた 種族のうち、本編で ほかに 出てこない ものは もう どこにも 出ない
    const standIns = new Set(calls.map((c) => c.standIn));
    const dexed = new Set(MIHATE_DEX);
    for (const s of standIns) if (!dexed.has(s)) expect(used.has(s), `${s} は かわり だった 種族（ミハテ図鑑に ない）`).toBe(false);
  });
});

// ------------------------------------------------------------ 足した 依頼の 台本（にせの ScriptCtx）
interface Fake { s: ScriptCtx; flags: Record<string, boolean>; log: string[]; quests: Record<string, string> }
function fake(o: { flags?: Record<string, boolean>; quests?: Record<string, string>; time?: string; yes?: boolean; has?: string[] } = {}): Fake {
  const flags: Record<string, boolean> = { ...(o.flags ?? {}) };
  const quests: Record<string, string> = { ...(o.quests ?? {}) };
  const log: string[] = [];
  const impl: Partial<Record<keyof ScriptCtx, unknown>> = {
    flag: (f: string) => !!flags[f],
    set: (f: string, v = true) => { flags[f] = v; },
    say: async (t: string) => { log.push(`say:${t}`); },
    yesno: async () => o.yes ?? true,
    time: () => o.time ?? 'day',
    clock: () => ({ day: 0, minute: 0, real: false }),
    has: (it: string) => (o.has ?? []).includes(it),
    quest: (id: string) => quests[id] ?? 'locked',
    questStart: async (id: string) => { log.push(`start:${id}`); quests[id] = 'active'; return true; },
    questClaim: async (id: string) => { log.push(`claim:${id}`); quests[id] = 'claimed'; return true; },
    warp: async (m: string, x: number, y: number) => { log.push(`warp:${m}:${x}:${y}`); },
    give: async (it: string, n = 1) => { log.push(`give:${it}:${n}`); },
  };
  const s = new Proxy(impl, { get: (t, k: string) => (k in t ? t[k as keyof ScriptCtx] : (..._a: unknown[]) => Promise.resolve(undefined)) }) as unknown as ScriptCtx;
  return { s, flags, log, quests };
}

describe('Q51 ときの しま（ノロシの ていきせん）', () => {
  const sailor = () => npc('noroshi', 'ferry_sailor');
  it('ひるは のせない。よるに のると 依頼を うけて よるの しまへ。ついたら ほうこくで おれい', async () => {
    const day = fake({ quests: { mh_q51: 'available' }, time: 'day' });
    await sailor().script!(day.s);
    expect(day.log.some((l) => l.startsWith('warp:'))).toBe(false);
    const night = fake({ quests: { mh_q51: 'available' }, time: 'night' });
    await sailor().script!(night.s);
    expect(night.log).toContain('start:mh_q51');
    const warp = night.log.find((l) => l.startsWith('warp:'))!;
    const [, to, x, y] = warp.split(':');
    expect(to).toBe('mishirazu_yoru');
    expect(staticBlocked(parseMap(map(to)), Number(x), Number(y), {})).toBe(false);
    const q = MIHATE_QUESTS_ALL.find((d) => d.id === 'mh_q51')!;
    expect(q.steps[0].done).toEqual({ visited: 'mishirazu_yoru' });
    const done = fake({ quests: { mh_q51: 'done' }, time: 'day' });
    await sailor().script!(done.s);
    expect(done.log).toContain('claim:mh_q51');
  });

  it('きりの あいだは ふねを ださない', async () => {
    const f = fake({ quests: { mh_q51: 'available' }, time: 'night', flags: { [CL.noroshiFog]: true } });
    await sailor().script!(f.s);
    expect(f.log.some((l) => l.startsWith('warp:'))).toBe(false);
  });
});

describe('Q12・Q36 手合わせ所の 5 にん ぬき', () => {
  it('しはんに はなすと うけて、5 にんと でし頭に かつと ほうこく', async () => {
    for (const [m, id] of [['motoi_dojo', 'mh_q12'], ['yotsutsuji_dojo', 'mh_q36']] as const) {
      const f = fake({ quests: { [id]: 'available' } });
      const base = f.s;
      // 勝負は ぜんぶ かつ・証は 8
      const s = new Proxy(base as object, {
        get: (t, k: string) => (k === 'battle' ? async () => true : k === 'badges' ? () => 8 : k === 'getVar' ? () => 0 : (t as Record<string, unknown>)[k]),
      }) as ScriptCtx;
      await npc(m, 'dojo_master').script!(s);
      expect(f.log, m).toContain(`start:${id}`);
      expect(f.flags[dojoQuestFlag(id)], m).toBe(true);
      expect(f.log, m).toContain(`claim:${id}`);
    }
  });
});

describe('いりえの 古地図①（伝承 #2）', () => {
  it('うきぐが あれば がけの うえから こじまへ おりて よめる。なければ よめない', async () => {
    const sign = (map('sokusen1').objects ?? []).find((o) => o.kind === 'decor' && o.x === 8 && o.y === 44) as DecorObj;
    const no = fake();
    await sign.script!(no.s);
    expect(no.flags[COVE_MAP_FLAG]).toBeFalsy();
    const yes = fake({ has: ['ukigu'] });
    await sign.script!(yes.s);
    expect(yes.flags[COVE_MAP_FLAG]).toBe(true);
    expect(yes.log.join('')).toContain('しまの てんが');
  });
});
