/**
 * 本編（ミハテ）の とどくか・そろって いるかの 点検（しあげ）。
 * - 依頼 60（docs/v2/STORY.md §7）: 表の どれも、登録された 依頼・しくみ・設計まちの どれかに なる。
 *   登録された 依頼は 頼む 人が いて、おわらせる みち（条件・話す 人・物語の 依頼なら 台本の 受ける／ほうこく）が ある
 * - 伝承 31（STORY §8）: どの 文も ミハテの マップの どこかで 読める
 * - はじめての タマゴ（Q31）・ひかりの おまもり・化石の よみがえり: ふつうに あそんで とどく
 * - 出入口: ほかの マップへ いけたら もどれる（スクリプトで はこぶ 片道だけ のぞく）
 * - つぎの 目あて: はじめから クリア後まで 目あてが とぎれない
 */
import { describe, expect, it } from 'vitest';
import { MIHATE_DEX } from '../src/data/dexMihate';
import { ITEMS } from '../src/data/items';
import { SPECIES } from '../src/data/species';
import { giftEgg, HATCHED_FLAG, hatchEgg, hatchStepsFor } from '../src/game/daycare';
import { recordVisit } from '../src/game/explore';
import { checkCond, currentGoals, type Cond, type QuestDef, type QuestEnv } from '../src/game/quests';
import { addItem } from '../src/game/state';
import { FOSSIL_SPECIES, EXCHANGE } from '../src/game/utsuroi';
import { newSave } from '../src/save/save';
import { CAMPAIGNS } from '../src/world';
import { MIHATE_GOALS, MIHATE_MAPS, MIHATE_QUESTS } from '../src/world/mihate';
import { Q31, Q31_EGG } from '../src/world/mihate/chuuban/daycare';
import type { MapDef } from '../src/world/types';

const byId = new Map(MIHATE_MAPS.map((m) => [m.id, m]));
const files = import.meta.glob('../src/world/mihate/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const source = Object.values(files).join('\n');
const npcOn = (map: string, npc: string) => (byId.get(map)?.objects ?? []).some((o) => o.kind === 'npc' && o.id === npc);

// ------------------------------------------------------------ 依頼
/** 登録の 依頼では なく しくみで できて いる もの */
const AS_SYSTEM: Record<string, string> = {
  Q60: 'ニジミの なぞなぞ（postgame2/riddles.ts。1 日 1 もん。依頼の きろくには のせない）',
};
/** まだ 作って いない（設計まち。STORY §7 の 表の 下に 書く） */
const DESIGN_OPEN = ['Q02', 'Q03', 'Q09', 'Q10', 'Q11', 'Q13', 'Q14', 'Q24', 'Q34', 'Q35', 'Q37', 'Q58'];
const STORY_IDS = Array.from({ length: 60 }, (_, i) => `Q${String(i + 1).padStart(2, '0')}`);
/** Q59 は 4 つ（mh_q59a〜d）に わけて ある */
const registered = (q: string) => MIHATE_QUESTS.filter((d) => new RegExp(`^mh_${q.toLowerCase()}[a-z]?$`).test(d.id));

/** 台本の questStart(…)・questClaim(…) の 依頼の id（'mh_qNN'・X.qNN・Q31 など・c.quest は dojoRun に わたす quest） */
function scriptedIds(call: 'questStart' | 'questClaim'): Set<string> {
  const out = new Set<string>();
  const resolve = (expr: string): string[] => {
    const lit = /^'([a-z0-9_]+)'$/.exec(expr);
    if (lit) return [lit[1]];
    if (expr === 'c.quest') {
      // dojoRun の 依頼: quest: 'mh_qNN' と quest: QY.qNN
      return [...source.matchAll(/quest: (?:'(mh_q\w+)'|(\w+\.\w+))[,\s}]/g)].flatMap((m) => (m[1] ? [m[1]] : resolve(m[2])));
    }
    const key = expr.includes('.') ? expr.split('.').pop()! : expr;
    return [...source.matchAll(new RegExp(`\\b${key}(?:: | = )'(mh_q\\w+)'`, 'g'))].map((m) => m[1]);
  };
  for (const m of source.matchAll(new RegExp(`${call}\\(([^)]+)\\)`, 'g'))) for (const id of resolve(m[1].trim())) out.add(id);
  return out;
}

function condLeavesOk(c: Cond | undefined, where: string): void {
  if (!c) return;
  if (c.visited) expect(byId.has(c.visited), `${where}: visited ${c.visited}`).toBe(true);
  if (c.item) expect(ITEMS[c.item[0]], `${where}: item ${c.item[0]}`).toBeTruthy();
  if (c.caught) expect(SPECIES[c.caught], `${where}: caught ${c.caught}`).toBeTruthy();
  if (c.dex !== undefined) expect(c.dex, where).toBeLessThanOrEqual(MIHATE_DEX.length);
  if (c.show?.species) expect(SPECIES[c.show.species], `${where}: show ${c.show.species}`).toBeTruthy();
  if (c.quest) expect(MIHATE_QUESTS.some((q) => q.id === c.quest), `${where}: quest ${c.quest}`).toBe(true);
  for (const x of [...(c.all ?? []), ...(c.any ?? [])]) condLeavesOk(x, where);
}

describe('依頼 60（STORY §7）', () => {
  it('表の どれも 登録・しくみ・設計まち の どれか 1 つ', () => {
    for (const q of STORY_IDS) {
      const kinds = [registered(q).length > 0, q in AS_SYSTEM, DESIGN_OPEN.includes(q)].filter(Boolean).length;
      expect(kinds, `${q}: 登録 ${registered(q).map((d) => d.id)}・しくみ ${q in AS_SYSTEM}・設計まち ${DESIGN_OPEN.includes(q)}`).toBe(1);
    }
    // 表に ない 依頼は べつの 名前（あおびの よる など）
    const extra = MIHATE_QUESTS.filter((d) => !/^mh_q\d\d[a-z]?$/.test(d.id)).map((d) => d.id);
    expect(extra).toEqual(['mh_as_q_aobi']);
    // いま 登録されて いる 数（ふえたら DESIGN_OPEN から けす）
    expect(STORY_IDS.filter((q) => registered(q).length).length).toBe(60 - DESIGN_OPEN.length - Object.keys(AS_SYSTEM).length);
  });

  it('登録された 依頼は 頼む 人が いて、おわらせる みちが ある（TODO の まま の ものは ない）', () => {
    const started = scriptedIds('questStart');
    const claimed = scriptedIds('questClaim');
    const boards = new Set(MIHATE_MAPS.flatMap((m) => (m.objects ?? []).flatMap((o) => (o.kind === 'sign' && o.questBoard ? [`${m.id}:${o.questBoard}`] : []))));
    for (const q of MIHATE_QUESTS as QuestDef[]) {
      const where = `${q.id}（${q.title}）`;
      expect(JSON.stringify(q), where).not.toMatch(/TODO|FIXME/);
      expect(byId.has(q.giver.map), `${where}: 頼む 人の マップ ${q.giver.map}`).toBe(true);
      if (q.giver.npc) expect(npcOn(q.giver.map, q.giver.npc), `${where}: 頼む 人 ${q.giver.npc}`).toBe(true);
      else expect(boards.has(`${q.giver.map}:${q.giver.board}`), `${where}: 依頼板 ${q.giver.board}`).toBe(true);
      expect(q.steps.length, where).toBeGreaterThan(0);
      for (const st of q.steps) {
        expect(!!(st.done || st.talk), `${where}: 「${st.text}」に おわる 条件が ない`).toBe(true);
        if (st.talk) expect(npcOn(st.talk.map, st.talk.npc), `${where}: とどけ先 ${st.talk.map}/${st.talk.npc}`).toBe(true);
        condLeavesOk(st.done, where);
        if (st.where) expect(byId.has(st.where), `${where}: where ${st.where}`).toBe(true);
      }
      condLeavesOk(q.unlock, where);
      // 物語の 依頼は 台本で うけて、台本で ほうこく する（ほうびの ない ものは ほうこく しなくて よい）
      if (q.story) {
        expect(started.has(q.id), `${where}: questStart が ない`).toBe(true);
        const hasReward = !!(q.reward.items?.length || q.reward.money || q.reward.flag);
        if (hasReward) expect(claimed.has(q.id), `${where}: questClaim が ない`).toBe(true);
      }
    }
  });

  it('しくみで できて いる 依頼（Q60 なぞなぞ・Q12／Q36 は 手合わせ所の 5 にん ぬき）', () => {
    expect(source).toContain('RIDDLES');
    expect(registered('Q12')[0]?.giver).toMatchObject({ map: 'motoi_dojo', npc: 'dojo_master' });
    expect(registered('Q36')[0]?.giver).toMatchObject({ map: 'yotsutsuji_dojo', npc: 'dojo_master' });
  });
});

// ------------------------------------------------------------ 伝承
/** 伝承 31 の きめ手の ことば（空白・改行を のぞいて くらべる） */
const LORE: Record<number, string> = {
  1: 'そらは ふたつ、 みちは ひとつ', 2: 'きたの うみに しまの てんが', 3: 'すべての ちずは ここから はじまる', 4: 'きりの まもの が そらを さき',
  5: 'しおは うそを つかない', 6: 'しまが うごく。 くいで とめよ と たいちょうは いう', 7: 'きりの もん', 8: 'かぜの とおりみち。 ひとは ふまず',
  9: 'そらから いしが ふった', 10: 'べにの インクで そらを かく', 11: 'きざみぐい', 12: 'かわは うみから やまへ',
  13: 'しまの いしを うる やくそく', 14: 'ぬしが なく', 15: 'きたを さす やじるしが ふたつ', 16: 'ひかりの おびは そらの みちを さす',
  17: 'きりは きずを ふさぐ ほうたい', 18: 'ふたつの ぬしは むかいあい', 19: 'しまの ねは どれも うみの そこで', 20: 'ひを ともす',
  21: 'ぬしを いしで おった', 22: 'みつけないで、 わたしたちを', 23: 'やぶれた そらを つつむ もの', 24: 'ソラツギ',
  25: 'そらに ひびが はしった', 26: 'わたしは しょこで それを よんだ', 27: 'わたしは そらが ほしかった', 28: 'ゆるされなくて いい',
  29: 'いんの めいよの ため ふうずる', 30: 'よはくは まだ みぬ もの の ため', 31: 'ふたつの そらの あいだに みち あり。 あるく もの が いる かぎり',
};
const norm = (t: string) => t.replace(/\\n/g, '').replace(/[\s　'`+]/g, '');

describe('伝承 31（STORY §8）', () => {
  it('どの 伝承の ことばも ミハテの ソースに ある', () => {
    const texts = Object.entries(files).map(([f, t]) => [f, norm(t)] as const);
    expect(Object.keys(LORE).length).toBe(31);
    for (const [n, phrase] of Object.entries(LORE)) {
      expect(texts.some(([, t]) => t.includes(norm(phrase))), `伝承 #${n}「${phrase}」`).toBe(true);
    }
  });

  it('いりえの 古地図①（#2）・隊員の 日誌 1（#6）・雲の通い路の いしぶみ（#31）が とどく ところに ある', () => {
    // #2: しおかぜみちの がけの うえの みはらし（うきぐで おりる）
    expect(files['../src/world/mihate/sokusen1.ts']).toMatch(/s\.has\('ukigu'\)[\s\S]*きたの うみに しまの てんが/);
    // #6: 依頼 Q18 の おれいの ことば
    const q18 = MIHATE_QUESTS.find((q) => q.id === 'mh_q18')!;
    expect(q18.lines?.thanks?.join('')).toContain('しまが うごく。 くいで とめよ と たいちょうは いう');
    // #31: くもの かよいじの いしぶみ
    const road = byId.get('kumo_kayoiji')!;
    expect((road.objects ?? []).some((o) => o.kind === 'decor' && o.sprite === 'stone_tablet' && !!o.script)).toBe(true);
  });
});

// ------------------------------------------------------------ タマゴ・おまもり・化石
describe('はじめての タマゴ・ひかりの おまもり・化石', () => {
  it('Q31: あずかりやの じいさんが たのみ、タマゴを かえすと おわる。おれいの タマゴは かえる', () => {
    const q = MIHATE_QUESTS.find((d) => d.id === Q31)!;
    expect(q.story).toBe(true);
    expect(q.steps[0].done).toEqual({ flag: HATCHED_FLAG });
    const s = newSave('mihate');
    const r = giftEgg(s, Q31_EGG, { shinyChance: 0 })!;
    expect(r.where).toBe('party');
    expect(r.egg.egg?.steps).toBe(hatchStepsFor(Q31_EGG));
    expect(MIHATE_DEX).toContain(Q31_EGG);
    hatchEgg(s, r.egg, 'yotsutsuji_daycare');
    expect(s.flags[HATCHED_FLAG]).toBe(true);
    expect(s.caught).toContain(Q31_EGG);
  });

  it('ひかりの おまもりは ずかん 120（Q53）か クガ（ずかん ぜんぶ）で もらえる。2 つめは わたさない', () => {
    const q53 = MIHATE_QUESTS.find((d) => d.id === 'mh_q53')!;
    expect(q53.reward.items).toContainEqual(['hikari_omamori', 1]);
    expect(q53.steps[0].done?.dex).toBeLessThanOrEqual(MIHATE_DEX.length);
    expect(files['../src/world/mihate/motoi_rooms.ts']).toMatch(/if \(s\.has\(SHINY_CHARM\)\)/);
  });

  it('化石は うつろいの いせき（8 かい より ふかく）と かけらの こうかんで、いせきの あんないやくが よみがえらせる', () => {
    for (const [item, sp] of Object.entries(FOSSIL_SPECIES)) {
      expect(ITEMS[item], item).toBeTruthy();
      expect(SPECIES[sp], sp).toBeTruthy();
      expect(MIHATE_DEX).toContain(sp);
      expect(EXCHANGE.some((e) => e.id === item), `${item} は かけらで こうかん できる`).toBe(true);
    }
    expect(files['../src/world/mihate/utsuroi/flow.ts']).toContain('FOSSIL_SPECIES');
  });
});

// ------------------------------------------------------------ 出入口
/** スクリプト（s.warp）で はこばれる だけの 入口（もどりは ふつうの 出口） */
const SCRIPT_ENTRY: Record<string, string> = {
  isago_buried: 'イサゴの すなあらしの あとの うもれた とびら（isago/events.ts の s.warp）',
};

describe('出入口は いったら もどれる', () => {
  const links = (m: MapDef): string[] => [
    ...(m.warps ?? []).map((w) => w.to),
    ...(m.objects ?? []).flatMap((o) => (o.kind === 'building' && o.to ? [o.to] : [])),
    ...Object.values(m.edges ?? {}).flatMap((e) => (e ? [e.to] : [])),
    ...(m.dives ?? []).map((d) => d.to),
  ];
  it('ミハテの どの マップの 出入口・端・もぐる ところも、さきの マップから もどる みちが ある', () => {
    const oneWay: string[] = [];
    for (const m of MIHATE_MAPS) for (const to of new Set(links(m))) {
      const t = byId.get(to);
      expect(t, `${m.id} → ${to}`).toBeTruthy();
      if (t && !links(t).includes(m.id) && !(m.id in SCRIPT_ENTRY)) oneWay.push(`${m.id} → ${to}`);
    }
    expect(oneWay).toEqual([]);
    // SCRIPT_ENTRY の マップは ほんとうに スクリプトで はこばれる
    for (const id of Object.keys(SCRIPT_ENTRY)) expect(source, id).toContain(`s.warp('${id}'`);
  });
});

// ------------------------------------------------------------ つぎの 目あて
/** 目あての 条件を みたす（ゲームの 中で その 段を おえた ことに する） */
function satisfy(c: Cond, env: QuestEnv): void {
  const s = env.save;
  if (checkCond(c, env)) return;
  if (c.flag) s.flags[c.flag] = true;
  if (c.notFlag) delete s.flags[c.notFlag];
  if (c.badge && !s.badges.includes(c.badge)) s.badges.push(c.badge);
  if (c.badges !== undefined) while (s.badges.length < c.badges) s.badges.push(`x${s.badges.length}`);
  if (c.item) addItem(s, c.item[0], c.item[1]);
  if (c.caught && !s.caught.includes(c.caught)) s.caught.push(c.caught);
  if (c.dex !== undefined) while (s.caught.length < c.dex) s.caught.push(`d${s.caught.length}`);
  if (c.visited) recordVisit(s, c.visited);
  if (c.landmark) (s.landmarks ??= []).push(c.landmark);
  if (c.quest) (s.quests ??= {})[c.quest] = { state: 'claimed', step: 0 };
  for (const x of c.all ?? []) satisfy(x, env);
  // どれか 1 つ: フラグの ものを えらぶ（着いた ときの できごとで いっしょに 立つ ほう）
  if (c.any) satisfy(c.any.find((x) => x.flag) ?? c.any[0], env);
}

/** 目あての 外で、おなじ できごとが つづけて 立てる もの（どこで 立つかは 右の とおり） */
const AUTO: { when: Cond; flags?: string[]; badge?: string; by: string }[] = [
  { when: { badges: 3 }, flags: ['mh_act1_called'], by: 'toolDelivery.ts（3 つめの 証の あとの とどけ）' },
  { when: { badges: 5 }, flags: ['mh_kei3_called'], by: 'toolDelivery.ts（5 つめ）' },
  { when: { badges: 6 }, flags: ['mh_act2_called'], by: 'toolDelivery.ts（6 つめ）' },
  { when: { badges: 7 }, flags: ['mh_act3_beacon_called'], by: 'toolDelivery.ts（7 つめ）' },
  { when: { flag: 'mh_so_town_arrive' }, flags: ['mh_so_asked'], by: 'sokozora/town.ts の arriveScript' },
  { when: { flag: 'mh_trial_sokozora_done' }, badge: 'mb_hoshizoko', by: 'sokozora/trial.ts' },
  { when: { flag: 'mh_trial_mitsuke_done' }, badge: 'mb_otogi', by: 'mishirazu/trial.ts' },
  { when: { flag: 'mh_mi_found' }, flags: ['mh_mi_asked'], by: 'mishirazu/village.ts の arriveScript' },
  { when: { all: [{ flag: 'mh_mi_song_asa' }, { flag: 'mh_mi_song_yoru' }, { flag: 'mh_mi_song_kagami' }] }, flags: ['mh_mi_songs_done'], by: 'mishirazu/isles.ts・kagami.ts（3 つめの うたの いし）' },
  { when: { flag: 'mh_archive_open' }, flags: ['mh_noroshi_fog'], by: 'climax/archive.ts' },
  { when: { flag: 'mh_usuzumi_defeated' }, flags: ['mh_tensoku_open'], by: 'toomi/events.ts の usuzumiScript' },
  { when: { flag: 'mh_kizami_done' }, flags: ['mh_game_clear'], by: 'tensoku/events.ts の ending' },
];

/** 物語の 大きな 区切り（STORY §5。この 順に 立つ） */
const MILESTONES = [
  'mh_got_starter', 'mh_initiated', 'mh_act1_report', 'mh_midpoint_done', 'mh_hub2_arrived', 'mh_act2_report', 'mh_hub3_arrived',
  'mh_tsuzuri_defect', 'mh_archive_open', 'mh_kiri_calmed', 'mh_usuzumi_defeated', 'mh_kizami_done', 'mh_game_clear',
  'mh_kuuro_pass', 'mh_soratsugi_arrived', 'mh_pg_ouja_won', 'mh_pg_kirimori_done', 'mh_ut_first',
];

describe('つぎの 目あて（はじめから クリア後まで）', () => {
  it('AUTO の フラグは ほんとうに 台本で 立つ', () => {
    for (const a of AUTO) for (const f of a.flags ?? []) {
      const key = Object.entries({ ...files }).some(([, t]) => t.includes(`'${f}'`));
      expect(key, `${f}（${a.by}）`).toBe(true);
    }
  });

  it('目あてを ひとつずつ おえていくと、さいごまで 目あてが とぎれず、大きな 区切りを 順に とおる', () => {
    const s = newSave('mihate');
    const env: QuestEnv = { save: s };
    const order: string[] = [];
    const seen = new Set<string>();
    const shown = new Set<object>();
    let steps = 0;
    for (; steps < 400; steps++) {
      for (const f of MILESTONES) if (s.flags[f] && !seen.has(f)) { seen.add(f); order.push(f); }
      const goals = currentGoals(CAMPAIGNS.mihate.goals, env);
      if (!goals.length) break;
      for (const g of goals) shown.add(g);
      for (const g of goals) {
        expect(g.text.trim().length, JSON.stringify(g.until)).toBeGreaterThan(0);
        if (g.target) expect(byId.has(g.target), `目あての 行き先 ${g.target}`).toBe(true);
      }
      // 組の 中では「証を n こ」の まとめの 目あてより、なかみの 目あてを さきに おえる
      satisfy((goals.find((g) => g.until.badges === undefined) ?? goals[0]).until, env);
      for (let k = 0; k < 3; k++) for (const a of AUTO) if (checkCond(a.when, env)) {
        for (const f of a.flags ?? []) s.flags[f] = true;
        if (a.badge && !s.badges.includes(a.badge)) s.badges.push(a.badge);
      }
    }
    for (const f of MILESTONES) if (s.flags[f] && !seen.has(f)) { seen.add(f); order.push(f); }
    // とぎれた ところで おわって いない（さいごの 目あてまで いった）
    expect(order, `とまった ところ: ${steps} 段め`).toEqual(MILESTONES);
    expect(steps).toBeGreaterThan(90);
    // 目あての 表の ほとんどが どこかで 出る（出ない ものは 先の 目あてと いっしょに おわる 寄り道）
    const never = CAMPAIGNS.mihate.goals.filter((g) => !shown.has(g)).map((g) => g.text);
    expect(never.length, never.join(' / ')).toBeLessThanOrEqual(2);
    expect(s.badges.filter((b) => b.startsWith('mb_')).length, s.badges.join()).toBeGreaterThanOrEqual(8);
  });

  it('目あての 表は CAMPAIGNS と おなじ（区域の 目あてを ぜんぶ ふくむ）', () => {
    expect(CAMPAIGNS.mihate.goals.length).toBe(MIHATE_GOALS.length);
  });
});

// ------------------------------------------------------------ やりのこしの しるし
describe('TODO・FIXME（src/world/mihate）', () => {
  it('のこって いるのは 曲まち（あたらしい 曲が できたら さしかえる）だけ', () => {
    const hits = Object.entries(files).flatMap(([f, t]) => t.split('\n').flatMap((l, i) => (/TODO|FIXME/.test(l) ? [`${f.replace('../src/world/mihate/', '')}:${i + 1}`] : [])));
    for (const h of hits) expect(files[`../src/world/mihate/${h.split(':')[0]}`].split('\n')[Number(h.split(':')[1]) - 1], h).toMatch(/TODO\(bgm\)/);
  });
});
