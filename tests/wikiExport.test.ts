import { beforeAll, describe, expect, it } from 'vitest';
import { collectWiki, type WikiData } from '../tools/wiki/collect';
import { CONTENT } from '../tools/wiki/content';
import { CAMPAIGNS } from '../src/world';
import { CHAPTER_EXTRA } from '../tools/wiki/content';

const ptScripts = Object.keys(import.meta.glob('../tools/dev/pt/*.mjs')).map((f) => f.replace(/^.*\//, '').replace(/\.mjs$/, ''));

// こうりゃく ずかん（tools/wiki/）の 手書きの 文が、ゲームの データと ずれていないか しらべる。
// ゲームの id（マップ・トレーナー・どうぐ・もくてき など）が なくなったり かわったりしたら ここが おちる。
describe('こうりゃく ずかんの データ（tools/wiki/collect.ts）', () => {
  let d: WikiData;
  beforeAll(async () => {
    d = await collectWiki();
  }, 60_000);

  it('手書きの 文が つかう id は すべて ゲームに ある', () => {
    expect(d.missing).toEqual([]);
  });

  it('つぎの もくてき すべてに かいせつが ある（体験版・ミハテ とも）', () => {
    for (const c of d.camps) {
      expect(c.goals.length).toBe(CAMPAIGNS[c.id === 'trial' ? 'soratsugi' : 'mihate'].goals.length);
      const keys = new Set<string>();
      for (const g of c.goals) {
        expect(keys.has(g.key), `${c.id}:${g.key} が かぶる`).toBe(false);
        keys.add(g.key);
        expect(CONTENT.goalNotes[`${c.id}:${g.key}`], `${c.id}:${g.key} の かいせつ`).toBeTruthy();
      }
    }
  });

  it('こうりゃくの ながれの しょうは すべての もくてきを どこかで あつかう', () => {
    for (const c of d.camps) {
      const used = new Set(CONTENT.walk[c.id].flatMap((ch) => ch.goals));
      for (const g of c.goals) expect(used.has(g.key), `${c.id}:${g.key}`).toBe(true);
    }
  });

  it('トレーナーは みんな どこで たたかうか わかる', () => {
    for (const c of d.camps) {
      const lost = c.trainers.filter((t) => !t.where.length).map((t) => t.id);
      expect(lost, c.id).toEqual([]);
    }
  });

  it('こおりの すべりかたは すべて こたえが みつかる', () => {
    for (const p of CONTENT.puzzles.filter((p) => p.ice?.length)) {
      const got = d.puzzleIce[p.id] ?? [];
      expect(got.length, p.id).toBe(p.ice!.length);
      for (const r of got) expect(r.path.length, `${p.id} ${r.label}`).toBeGreaterThan(1);
    }
  });

  it('でんしょうは すべて ばしょが わかる', () => {
    for (const l of d.lore) expect(l.map, `でんしょう ${l.n}`).toBeTruthy();
  });

  it('しせつの ルール・マスター・きたえや が でる', () => {
    expect(d.facility.modes.length).toBeGreaterThanOrEqual(3);
    for (const m of d.facility.modes) expect(m.teams.silver.length, m.id).toBeGreaterThan(0);
    expect(d.facility.evPresets.length).toBeGreaterThan(0);
    expect(d.facility.boxes.count).toBeGreaterThan(0);
  });

  it('ガイドの ページは みんな なかみが あり、 id が かぶらない', () => {
    const ids = new Set<string>();
    for (const g of CONTENT.guides) {
      expect(ids.has(g.id), g.id).toBe(false);
      ids.add(g.id);
      expect(g.sections.length, g.id).toBeGreaterThan(0);
      for (const s of g.sections) {
        const body = (s.text?.length ?? 0) + (s.rows?.length ?? 0) + (s.list?.length ?? 0) + (s.auto ? 1 : 0);
        expect(body, `${g.id}#${s.id}`).toBeGreaterThan(0);
        if (s.rows && s.head) for (const r of s.rows) expect(r.length, `${g.id}#${s.id}`).toBe(s.head.length);
      }
    }
  });

  it('ガイドの じどうの ひょうは データから つくれて いる', () => {
    const used = CONTENT.guides.flatMap((g) => g.sections).map((s) => s.auto).filter(Boolean) as string[];
    expect(used.length).toBeGreaterThan(0);
    for (const k of used) {
      const t = d.guideAuto[k];
      expect(t, k).toBeTruthy();
      expect(t.rows.length, k).toBeGreaterThan(0);
      for (const r of t.rows) expect(r.length, k).toBe(t.head.length);
    }
  });

  it('よくある しつもんは 30 いじょう', () => {
    expect(CONTENT.faq.length).toBeGreaterThanOrEqual(30);
  });

  it('ボスの たたかいかたは すべて いる トレーナー（missing で みる）を さし、 だいじな ボスを おおう', () => {
    for (const id of ['mh_leader_abumi', 'mh_leader_touge', 'mh_boss_usuzumi', 'mh_kuga_final', 'leader_hayate', 'leader_ryuzen', 'champion_sorane'])
      expect(CONTENT.bossNotes[id]?.length, id).toBeGreaterThan(0);
    expect(d.missing.filter((m) => m.startsWith('bossNote:'))).toEqual([]);
  });

  it('しょうの ついかの かいせつは ある しょうに ついて いる', () => {
    const chs = new Set(Object.entries(CONTENT.walk).flatMap(([c, list]) => list.map((ch) => `${c}:${ch.id}`)));
    for (const k of Object.keys(CHAPTER_EXTRA)) expect(chs.has(k), k).toBe(true);
    for (const ch of [...CONTENT.walk.mihate, ...CONTENT.walk.trial]) expect(ch.extra?.length, ch.id).toBeGreaterThan(0);
  });

  it('「通しプレイで 確認ずみ」の しかけは その スクリプトが ある', () => {
    const v = CONTENT.puzzles.filter((p) => p.verified);
    expect(v.length).toBeGreaterThan(20);
    for (const p of v) expect(ptScripts, `${p.id} → ${p.verified}`).toContain(p.verified);
  });

  it('あたらしい トークン（g・tp・num・char）の ラベルが でる', () => {
    expect(d.labels['g:catch']).toBeTruthy();
    expect(d.labels['tp:fire']).toBeTruthy();
    expect(d.labels['num:hoshiLevel']).toBeTruthy();
    expect(d.labels['char:kei']).toBeTruthy();
  });

  it('サウンドトラック（BGM・かんきょうおん・ジングル）が そろい、昼夜ペアも とじる', () => {
    expect(d.music.tracks.filter((t) => t.kind === 'bgm').length).toBeGreaterThanOrEqual(80);
    expect(d.music.tracks.filter((t) => t.kind === 'amb').length).toBeGreaterThanOrEqual(6);
    expect(d.music.jingles.length).toBeGreaterThanOrEqual(9);
    const ids = new Set(d.music.tracks.map((t) => t.id));
    for (const t of d.music.tracks) {
      expect(t.title, t.id).toBeTruthy();
      expect(t.loopEnd, t.id).toBeGreaterThan(0);
      if (t.pair) expect(ids.has(t.pair), `${t.id} -> ${t.pair}`).toBe(true);
    }
  });

  it('キャラクターいちらんは 重複がなく、ミハテ主要キャラに 顔絵・表情が ひもづく', () => {
    const ids = new Set<string>();
    expect(d.content.characters.length).toBeGreaterThanOrEqual(40);
    for (const ch of d.content.characters) {
      expect(ids.has(ch.id), ch.id).toBe(false);
      ids.add(ch.id);
      const m = d.charMedia[ch.id];
      expect(m, ch.id).toBeTruthy();
      expect(Boolean(m.face || m.trainer || m.char), `${ch.id} sprite`).toBe(true);
    }
    expect(d.charMedia.kei.faces.length).toBeGreaterThanOrEqual(5);
    expect(d.charMedia.bokashi.faces.length).toBeGreaterThanOrEqual(5);
    expect(d.charMedia.bokashi.spoilerFaces?.length).toBeGreaterThanOrEqual(5);
    expect(d.trainerToChar.mh_kuga_final).toBe('kuga');
    expect(d.trainerToChar.mh_kei1_b).toBe('kei');
  });

  it('ストーリーしょうさい（ミハテ・体験版）の 年表・幕・伝説が そろっている', () => {
    for (const c of ['mihate', 'trial'] as const) {
      const st = d.content.storyArchive[c];
      expect(st.themes.length, c).toBeGreaterThanOrEqual(2);
      expect(st.timeline.length, c).toBeGreaterThanOrEqual(3);
      expect(st.acts.length, c).toBeGreaterThanOrEqual(4);
      expect(st.legends.length, c).toBeGreaterThanOrEqual(3);
    }
    expect(d.content.storyArchive.mihate.loreGroups?.flatMap((g) => g.nums).length).toBe(d.lore.length);
  });

  it('ランクバトル 1,200 構築・60,000 戦の大規模実測データが Wiki に統合されている', () => {
    expect(d.rankedSim.meta.totalTeams).toBeGreaterThanOrEqual(1200);
    expect(d.rankedSim.meta.totalMatches).toBeGreaterThanOrEqual(60000);
    expect(d.rankedSim.meta.matchesPerTeam).toBeGreaterThanOrEqual(100);
    expect(d.rankedSim.tierRows.length).toBeGreaterThanOrEqual(50);
    expect(Object.keys(d.rankedSim.species).length).toBeGreaterThanOrEqual(100);
    for (const k of ['rankOverview', 'rankPsroMatrix', 'rankBuildGuides', 'rankSpeciesGuides', 'rankMeta', 'rankArchetypes', 'rankMatchups', 'rankTopBuilds', 'rankPairs', 'rankTopPairsWr', 'rankItems', 'rankAbilities', 'rankMoves', 'rankTeams', 'rankRental']) {
      expect(d.guideAuto[k]?.rows.length, k).toBeGreaterThan(0);
    }
    expect(d.guideAuto['rankPsroMatrix'].rows.length).toBe(12);
    expect(d.rankedSim.buildGuides.length).toBe(12);
    for (const b of d.rankedSim.buildGuides) {
      expect(b.members.length, b.teamId).toBe(6);
      expect(b.log?.topTrios.length, b.teamId).toBeGreaterThan(0);
    }
    const guidedSpecies = Object.values(d.rankedSim.species).filter((s) => s.guide);
    expect(guidedSpecies.length).toBe(30);
    for (const s of guidedSpecies) {
      expect(s.guide?.log?.sets.length, s.id).toBeGreaterThan(0);
      expect(s.guide?.log?.bestVs.length, s.id).toBeGreaterThan(0);
    }
  });
});
