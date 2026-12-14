/**
 * 通しプレイ ミハテ 第3幕の おわり（C5〜C10。src/world/mihate/climax/。STORY.md §2.5・§5.5）:
 * よるの のろし台（2 かいの ぬりて → 3 かい ボカシ 2 → ツヅリの 素顔・うらにっしの うつし・ケイが きく）
 * → ノロシで ケイ 4 → やどの ツヅリ（依頼 Q52 を うける）→ 証 8（あまのふちを おえた ことに する）→ ハコベの よびだし
 * → モトイの 院 1 かいの にしの かいだん → ふうじ しょこ（封を あける・フセンの しらせ）→ スミナワ ちずてん（Q52 を わたす）
 * → 霧の ノロシ（まちの 人が なまえを わすれる・やどで やすむ・はりの 道で さんばしへ）
 * → ミシラズの きたの はて → きりの ね（まよい霧の あさせ・ぬりて 2 人・ハコベと タッグ・きりぶえ・霧の主 ヒトヨジマ）
 * → 霧が はれた ノロシ（のろしに 火）→ きたの みさき（C10 トオミじまの どてみち）→ トオミじま。
 * start は 書かない（window.__devMihate({ area: 'noroshi_climax' }) で 証 7 の セーブを つくる）。
 */
export default async function (pt) {
  const { page, log, shot, settle, step } = pt;
  const TEAM = { extra: [['hanekoma', 70], ['piichiku', 70], ['kayane', 70], ['ichimatsu', 70]], level: 72 };
  const bag = async (id) => page.evaluate((i) => window.__game.save.bag[i] ?? 0, id);

  await pt.stage('よるの のろし台（C5 ツヅリの 寝返り）', async () => {
    await pt.devMihate({ ...TEAM, area: 'noroshi_climax' });
    await page.evaluate(() => window.__game.debug.freeze(true));
    await pt.time(22);
    await pt.weather('clear');
    await pt.boost(72);
    await shot('noroshi_night_beacon');
    await pt.go('noroshi_beacon');
    await pt.go('noroshi_beacon_2f');
    await pt.go('noroshi_beacon_3f');
    await settle();
    await pt.expectFlag('mh_tsuzuri_defect');
    if (!(await bag('ura_nisshi'))) throw new Error('うらにっしの うつし が ない');
    await shot('beacon_after_defect');
  });

  await pt.stage('ノロシで ケイ 4（C6）', async () => {
    await pt.go('noroshi_beacon_2f');
    await pt.go('noroshi_beacon');
    await pt.go('noroshi');
    await settle();
    await pt.expectFlag('mh_kei4_done');
    await pt.expectFlag('mh_archive_called', false);
    await shot('noroshi_after_kei4');
  });

  await pt.stage('やどの ツヅリ（依頼 Q52 を うける）', async () => {
    await pt.go('noroshi_inn');
    await pt.talk('tsuzuri_inn');
    if (!(await bag('tsuzuri_letter'))) throw new Error('ツヅリの てがみ を うけとって いない');
    await shot('inn_tsuzuri');
    await pt.go('noroshi');
  });

  await pt.stage('証 8 → ハコベの よびだし（C7 の まえ）', async () => {
    // あまのふちの 証を とった ことに する（第3幕の もう ひとつの 区域）
    await page.evaluate(() => {
      const s = window.__game.save;
      if (!s.badges.includes('mb_itadaki')) s.badges.push('mb_itadaki');
      for (const f of ['mh_inc_amanofuchi', 'mh_trial_itadaki_done', 'mh_am_tower_broken']) s.flags[f] = true;
      s.vars.mh_yohaku_inc = 8;
    });
    await pt.setState({ map: 'noroshi', x: 34, y: 35, facing: 'down' });
    await settle();
    await pt.expectFlag('mh_archive_called');
    await shot('noroshi_summons');
  });

  await pt.stage('モトイ: ふうじ しょこ（C7）と フセンの しらせ（C8）', async () => {
    await pt.time(14);
    await pt.setState({ map: 'motoi_institute_1f', x: 10, y: 11, facing: 'up' });
    await pt.go('motoi_archive');
    await settle();
    await pt.expectFlag('mh_archive_open');
    await pt.expectFlag('mh_noroshi_fog');
    await shot('archive_after');
    await pt.inspect(8, 2, 'ふうの はこ');
    await pt.talk('kei_reader');
    await pt.go('motoi_institute_1f');
  });

  await pt.stage('スミナワ ちずてん（Q52 を わたす）', async () => {
    await pt.setState({ map: 'motoi_suminawa', x: 6, y: 7, facing: 'up' });
    await pt.talk('kei_mama');
    if (!(await bag('suminawa_fuda'))) throw new Error('スミナワの ふだ が ない');
    await shot('suminawa_letter');
  });

  await pt.stage('霧の ノロシ（C8）', async () => {
    await pt.weather(null);
    await pt.time(21);
    await pt.setState({ map: 'noroshi', x: 34, y: 35, facing: 'down' });
    await settle();
    await pt.expectFlag('mh_cl_fog_arrive');
    await shot('noroshi_fog');
    await pt.talk('obj' + (await page.evaluate(() => {
      const f = window.__game.scenes.stack.find((s) => s.constructor.name === 'FieldScene');
      return f.map.def.objects.findIndex((o) => o.kind === 'npc' && o.sprite === 'girl');
    })));
    // やどは つかえる
    await pt.go('noroshi_inn');
    await pt.talk('innkeeper_no');
    await pt.go('noroshi');
    // のろしの 火は きえて いる（よる）
    await pt.go('noroshi_beacon');
    await pt.go('noroshi_beacon_2f');
    await pt.go('noroshi_beacon_3f');
    await shot('beacon_fire_out');
    await pt.go('noroshi_beacon_2f');
    await pt.go('noroshi_beacon');
    await pt.go('noroshi');
    // みなとの まよい霧を はりの 道で ぬけて さんばしへ
    await pt.walk(2, 30);
    await shot('harbor_pier_fog');
  });

  await pt.stage('きりの ね（C9）', async () => {
    await pt.time(10);
    await pt.setState({ map: 'mishirazu', x: 43, y: 2, facing: 'up' });
    await pt.go('kiri_no_ne');
    await settle();
    await pt.expectFlag('mh_cl_kiri_enter');
    await pt.walk(20, 36);
    await shot('kiri_fog_shoal');
    // なかの こじまの みちを とおると ぬりて 2 人が みつける
    await pt.walk(20, 17);
    await pt.expectFlag('trainer_mh_grunt_kn_a');
    await pt.expectFlag('trainer_mh_grunt_kn_b');
    await shot('kiri_islet');
    await pt.walk(20, 12);
    await step('up');
    await settle();
    await pt.expectFlag('mh_tag3_done');
    await pt.expectFlag('mh_cl_flute_broken');
    await pt.expectFlag('mh_kiri_calmed');
    if (!(await bag('kiribue_kakera'))) throw new Error('きりぶえの かけら が ない');
    await shot('kiri_calmed');
    await pt.inspect(20, 2, 'いしぶみ');
    await pt.expectFlag('mh_cl_kiri_stone');
  });

  await pt.stage('霧が はれた ノロシ → きたの みさき（C10）→ トオミじま', async () => {
    await pt.go('mishirazu');
    await pt.setState({ map: 'noroshi', x: 34, y: 35, facing: 'down' });
    await settle();
    await pt.expectFlag('mh_cl_fog_lifted');
    await shot('noroshi_relit');
    await pt.walk(29, 6);
    await step('up');
    await settle();
    await pt.expectFlag('mh_toomi_revealed');
    await shot('cape_causeway');
    await pt.go('toomi');
    await shot('toomi_reached');
    log('  [climax] C5〜C10 ok');
  });
}
