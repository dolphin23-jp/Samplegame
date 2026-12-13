/**
 * 通しプレイ ミハテ ヨツツジの あずかりや と タマゴ（docs/v2/FEATURES.md §7。src/world/mihate/chuuban/daycare.ts）:
 * あずかりやの じいさん（はじめて: かわらずのおまもり）→ 2 ひき あずける → タマゴが できた ことに する
 * → まきばの おばさんから タマゴを もらう → 手持ちの 画面・けいじばん（大量発生）→ あるいて うまれる → 1 ぴき ひきとる。
 * start は 書かない（window.__devMihate({ area: 'yotsutsuji', badges: 4 }) で あずかりやの まえから）。
 */
export default async function (pt) {
  const { page, log, shot, settle, sleep, press } = pt;
  const daycare = () => page.evaluate(() => {
    const d = window.__game.save.daycare;
    return d ? { mons: d.mons.map((m) => m.species), steps: d.steps, egg: d.egg } : null;
  });
  const eggs = () => page.evaluate(() => window.__game.save.party.filter((m) => m.egg).map((m) => ({ species: m.species, steps: m.egg.steps })));

  // じいさんの メニュー: あずける 2 かい → やめる → （あとで）ひきとる → やめる
  const menu = ['あずける', 'あずける', 'やめる', 'ひきとる', 'やめる'];
  pt.choose(/なにを するかね/, () => menu.shift() ?? 'やめる');
  // あずける こを えらぶ（手持ちの 2 ばんめ。1 ぴき あずけると つぎの こが 2 ばんめに くる）
  const picks = [1, 1];
  pt.handle('PartyScene', async () => {
    const i = picks.shift();
    if (i === undefined) { await press('x', 150); return; }
    log(`  [pick] ${i}`);
    await page.evaluate((k) => window.__game.scenes.top.finish(k), i);
    await sleep(300);
  });

  // うまれる ところを 1 まい（ひびが はいった ころ）
  let hatchShots = 0;
  pt.handle('HatchScene', async () => {
    if (hatchShots === 0) { hatchShots++; await sleep(2600); await shot('hatch_crack'); }
    await press('z', 100);
  });

  await pt.stage('あずかりや: はじめて と あずける', async () => {
    await pt.devMihate({ area: 'yotsutsuji', badges: 4, level: 30, extra: [['urinbo', 20], ['urinbo', 22]] });
    await pt.time(13);
    await shot('yotsutsuji_daycare_front');
    await pt.go('yotsutsuji_daycare');
    await pt.talk('azukari');
    await pt.expectFlag('mh_yo_daycare');
    const has = await page.evaluate(() => window.__game.save.bag.kawarazu_omamori ?? 0);
    if (!has) throw new Error('かわらずのおまもりを もらっていない');
    const d = await daycare();
    log(`  [daycare] ${JSON.stringify(d)}`);
    if (d?.mons.length !== 2) throw new Error('2 ひき あずけられていない');
  });

  await pt.stage('まきばの おばさん: タマゴを もらう', async () => {
    await pt.go('yotsutsuji');
    // タマゴの 判定（256 歩ごと）は 運なので、できた ことに する
    await page.evaluate(() => { window.__game.save.daycare.egg = true; });
    await pt.talk('ranch_hand');
    const e = await eggs();
    log(`  [eggs] ${JSON.stringify(e)}`);
    if (e.length !== 1 || e[0].species !== 'urinbo') throw new Error('タマゴを もらえていない');
    if ((await daycare()).egg) throw new Error('タマゴの しらせが のこっている');
    // 手持ちの 画面（タマゴの 絵と ようす）
    await page.evaluate(async (b) => {
      const g = window.__game;
      const { PartyScene } = await import(/* @vite-ignore */ `${b}src/ui/party.ts`);
      g.scenes.push(new PartyScene(g, { mode: 'menu' }));
    }, new URL(page.url()).pathname);
    await sleep(600);
    await shot('party_with_egg');
    await press('x', 300);
    await settle();
    await pt.inspect(32, 24, 'けいじばん（大量発生）');
    await shot('news_board');
  });

  await pt.stage('タマゴが うまれる', async () => {
    await page.evaluate(() => { for (const m of window.__game.save.party) if (m.egg) m.egg.steps = 3; });
    const before = await page.evaluate(() => window.__game.save.party.length);
    await pt.walk(34, 26);
    await pt.walk(30, 26);
    await settle();
    const left = await eggs();
    if (left.length) throw new Error(`まだ タマゴ: ${JSON.stringify(left)}`);
    const st = await page.evaluate(() => {
      const s = window.__game.save;
      const m = s.party[s.party.length - 1];
      return { species: m.species, level: m.level, hatched: s.research?.urinbo?.hatched ?? 0, caught: s.caught.includes('urinbo'), len: s.party.length };
    });
    log(`  [hatched] ${JSON.stringify(st)}`);
    if (st.species !== 'urinbo' || st.level !== 1 || !st.hatched || st.len !== before) throw new Error('うまれかたが おかしい');
    await shot('hatched');
  });

  await pt.stage('あずかりや: ひきとる', async () => {
    const money0 = await page.evaluate(() => window.__game.save.money);
    await pt.go('yotsutsuji_daycare');
    await pt.talk('azukari');
    const d = await daycare();
    const money1 = await page.evaluate(() => window.__game.save.money);
    log(`  [daycare] ${JSON.stringify(d)} / ${money0} → ${money1}`);
    if (d.mons.length !== 1) throw new Error('ひきとれていない');
    if (money1 >= money0) throw new Error('りょうきんを はらっていない');
  });
}
