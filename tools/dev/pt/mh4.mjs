/**
 * 通しプレイ ミハテ 第1幕の おわり と 中盤（src/world/mihate/chuuban/）:
 * モトイの おおはしで ケイ 2 → そくずいん 2かいで ほうこくかい（しるべの すず）→ きたの もん → かわぞいみち（ハコベの みおくり）
 * → ヒトスジの わたし（ゆうがた・むこうぎしが きりに きえる）→ ふなつきで ケイと ダブル（ボカシ・ニジミ）
 * → うきぐで かわへ・はりばこの はりで 霧を ぬける → ムカエの ふなつきの しるべいしを たてなおす
 * → だんだんざか（でんれい・ほらあな）→ ヨツツジ（いちば・てあわせじょ・あずかりや）→ きたの もんばん（院長の ゆるしまで とめる）
 * → しるべの すずで わたしへ → わたしぶねで むこうぎしへ。
 * start は 書かない（window.__devMihate で 証 3 つ（院長の よびだし まで）の セーブを つくり、モトイの おおはしの にしから）。
 */
export default async function (pt) {
  const { page, log, shot, pos, settle } = pt;
  const TEAM = { extra: [['hanekoma', 30], ['piichiku', 30], ['kayane', 30]], level: 31 };

  /** うきぐで のる（水ぎわの (x,y) を しらべる） */
  const surf = async (x, y) => {
    await pt.inspect(x, y, `うきぐ ${x},${y}`);
    const p = await pos();
    if (!p.surfing) throw new Error(`うきぐ: のれなかった (${p.x},${p.y})`);
  };
  /** しるべの すず: バッグから つかって、to の まちを えらぶ */
  const bell = async (to) => {
    const ok = await page.evaluate(async ([base, dest]) => {
      const g = window.__game;
      const field = g.scenes.stack.find((s) => s.constructor.name === 'FieldScene');
      const { BagScene } = await import(/* @vite-ignore */ `${base}src/ui/bag.ts`);
      const bag = new BagScene(g, { mode: 'field', field });
      g.scenes.push(bag);
      void bag.useKey('shirube_bell');
      for (let i = 0; i < 100 && g.scenes.top?.constructor.name !== 'FlyScene'; i++) await new Promise((r) => setTimeout(r, 30));
      const fly = g.scenes.top;
      if (fly?.constructor.name !== 'FlyScene') return 'no fly';
      const i = fly.dests.findIndex((d) => d.id === dest);
      if (i < 0) return `no dest (${fly.dests.map((d) => d.id).join(',')})`;
      fly.cursor = i;
      return 'ok';
    }, [new URL(page.url()).pathname, to]);
    if (ok !== 'ok') throw new Error(`しるべの すず: ${ok}`);
    await shot(`bell_${to}`);
    await page.evaluate(() => window.__game.scenes.top.fly());
    await settle();
    await pt.expectMap(to);
    log(`🔔 しるべわたり → ${to}`);
  };

  await pt.stage('モトイ: おおはしの ケイ', async () => {
    await pt.devMihate({ ...TEAM, badges: 3, map: 'motoi', x: 28, y: 21 });
    await pt.time(10);
    await pt.boost(31);
    const kei = await page.evaluate(() => window.__pt.actor('kei2'));
    if (!kei?.visible) throw new Error('おおはしに ケイが いない');
    await shot('motoi_kei2');
    await pt.walk(33, 21);
    await settle();
    await pt.expectFlag('mh_kei2_done');
    await shot('motoi_kei2_after');
  });

  await pt.stage('ほうこくかい', async () => {
    await pt.go('motoi_institute_1f');
    await pt.go('motoi_institute_2f');
    await settle();
    await pt.expectFlag('mh_act1_report');
    await pt.expectFlag('mh_tool_bell');
    const n = await page.evaluate(() => window.__game.save.bag.shirube_bell ?? 0);
    if (!n) throw new Error('しるべの すずが ない');
    await shot('report_after');
    await pt.go('motoi_institute_1f');
    await pt.go('motoi');
  });

  await pt.stage('きたの もん → かわぞいみち', async () => {
    await pt.go('sokusen6');
    await pt.walk(19, 59);
    await settle();
    await pt.expectFlag('mh_md_sendoff');
    await shot('sokusen6_sendoff');
    await pt.inspect(5, 32, 'すいもんの いしぶみ');
    await pt.walk(17, 31);
    await shot('sokusen6_mid');
    await pt.go('watashi');
  });

  await pt.stage('わたし: きりに きえる むこうぎし', async () => {
    await pt.walk(15, 29);
    await settle();
    await pt.expectFlag('mh_watashi_vanish');
    await shot('watashi_vanish');
    await pt.heal();
  });

  await pt.stage('ふなつきの ダブル', async () => {
    await pt.boost(35);
    await pt.walk(15, 9);
    await settle();
    await pt.expectFlag('mh_vs_bokashi1');
    await shot('watashi_after_double');
    await pt.heal();
  });

  await pt.stage('きりの かわを わたる', async () => {
    await pt.walk(15, 2);
    await pt.face('up');
    await surf(15, 1);
    await pt.go('hitosuji');
    await pt.walk(19, 42);
    await shot('hitosuji_fog_edge');
    // 霧の 中は はりの さす みち（pt の 道さがしは まよう マスを ふまない）
    await pt.walk(14, 36);
    await shot('hitosuji_fog_needle');
    await pt.walk(19, 16);
    await pt.expectFlag('mh_midpoint_done', false);
    await pt.walk(19, 11);
    await shot('hitosuji_north_bank');
  });

  await pt.stage('しるべいしを たてなおす', async () => {
    await pt.inspect(24, 6, 'しるべいし');
    await settle();
    await pt.expectFlag('mh_midpoint_done');
    await pt.expectFlag('mh_md_ferry_back');
    await shot('hitosuji_fog_cleared');
    await pt.go('sokusen7');
  });

  await pt.stage('だんだんざか', async () => {
    await pt.walk(20, 44);
    await shot('sokusen7_low');
    await pt.talk('cave_worker');
    await pt.expectFlag('mh_md_cave_seen');
    await pt.walk(19, 8);
    await settle();
    await pt.expectFlag('mh_md_courier');
    await shot('sokusen7_top');
    await pt.go('yotsutsuji');
  });

  await pt.stage('ヨツツジ', async () => {
    await pt.walk(29, 57);
    await settle();
    await pt.expectFlag('mh_hub2_arrived');
    await shot('yotsutsuji_arrive');
    await pt.walk(29, 32);
    await shot('yotsutsuji_plaza');
    await pt.go('yotsutsuji_market');
    await pt.talk('ichiba_lady');
    const q = await page.evaluate(() => window.__game.save.quests?.mh_q30?.state ?? null);
    if (q !== 'active') throw new Error(`いらい Q30 が うけられない（${q}）`);
    await shot('market_inside');
    await pt.go('yotsutsuji');
    await pt.go('yotsutsuji_house1');
    await pt.talk('yo_carpenter');
    await pt.go('yotsutsuji');
    await pt.go('yotsutsuji_dojo');
    await pt.walk(7, 9);
    await shot('dojo_inside');
    await pt.go('yotsutsuji');
    await pt.go('yotsutsuji_daycare');
    await pt.talk('azukari');
    await pt.expectFlag('mh_yo_daycare');
    await pt.go('yotsutsuji');
    await pt.go('yotsutsuji_branch');
    await pt.walk(7, 7);
    await shot('branch_inside');
    await pt.go('yotsutsuji');
  });

  await pt.stage('もんばん（きたは 院長の ゆるしまで とおれない）', async () => {
    // もんの マスへ 1 歩（もんばんが とめて 1 マス もどす。院長の ゆるし mh_act2_report の あとは きりの とうげへ。mh8）
    // （にしもんは イサゴへ ひらいた ので、 きたもんで たしかめる）
    await pt.walk(29, 2);
    await pt.step('up');
    await settle();
    await pt.expectFlag('mh_act2_report', false);
    const p = await pos();
    if (p.y !== 2) throw new Error(`もんばんに もどされていない（${JSON.stringify(p)}）`);
    await shot('yotsutsuji_north_gate');
  });

  await pt.stage('しるべわたり と わたしぶね', async () => {
    await bell('watashi');
    await shot('watashi_by_bell');
    await pt.talk('sendou');
    await pt.expectMap('hitosuji');
    await shot('ferry_to_north');
    await bell('motoi');
    await shot('motoi_by_bell');
    await pt.summary();
  });
  log('  中盤 おわり');
}
