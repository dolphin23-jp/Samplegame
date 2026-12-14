/**
 * 通しプレイ ミハテ 依頼の のこり（src/world/mihate/irai/。docs/v2/STORY.md §7）:
 * ヨツツジで よっつの ふしぎ（Q37）→ いきものの ちず を うける（Q35）→ きゃらばん（Q34。ワダチ・ヨツツジ・ノロシで 1 戦ずつ → ノロシの 店）
 * → モトイの よいちで まぼろしの しな（Q14 の 1 晩め）→ あめの すいろの うたごえ（Q10）。
 * start は 書かない（window.__devMihate({ area: 'yotsutsuji', badges: 4 }) で あずかりやの まえから）。
 */
export default async function (pt) {
  const { page, log, shot, settle, sleep } = pt;
  const quest = (id) => page.evaluate((q) => window.__game.save.quests?.[q]?.state ?? null, id);
  const expectQuest = async (id, want) => {
    const st = await quest(id);
    if (st !== want) throw new Error(`依頼 ${id} が ${want} の はずが ${st}`);
    log(`  ✓ ${id} ${want}`);
  };
  /** 店は なにも かわずに でる（かう・うる・やめる の とき やめる） */
  pt.choose(/.*/, (_t, opts) => (opts.includes('うる') ? 'やめる' : null));
  const warp = (map, x, y, facing = 'down') => pt.setState({ map, x, y, facing });

  await pt.stage('ヨツツジ: よっつの ふしぎ', async () => {
    await pt.devMihate({ area: 'yotsutsuji', badges: 4, level: 40, extra: [['numapyon', 40], ['piichiku', 40], ['kayane', 40]] });
    await pt.time(13);
    await pt.weather('clear');
    await pt.talk('qi_sagashi_yo');
    await expectQuest('mh_q37', 'active');
    for (const [x, y] of [[13, 20], [40, 5], [16, 44], [40, 55]]) await pt.inspect(x, y);
    await pt.expectFlag('mh_qi_q37_se');
    await pt.talk('qi_sagashi_yo');
    await expectQuest('mh_q37', 'claimed');
    await shot('q37_claimed');
  });

  await pt.stage('ヨツツジ: いきものの ちず を うける', async () => {
    await pt.talk('qi_hakobe_yo');
    await expectQuest('mh_q35', 'active');
  });

  await pt.stage('きゃらばんの たび', async () => {
    await pt.boost(45);
    await pt.talk('qi_abumi_yo');
    await expectQuest('mh_q34', 'active');
    await shot('q34_abumi');
    await warp('wadachi', 8, 24, 'up');
    await pt.talk('qi_caravan_wd');
    await pt.expectFlag('mh_qi_q34_s1');
    await pt.heal();
    await warp('yotsutsuji', 41, 26, 'up');
    await pt.talk('qi_caravan_yo');
    await pt.expectFlag('mh_qi_q34_s2');
    await pt.heal();
    await warp('noroshi', 11, 29, 'up');
    await pt.talk('qi_caravan_no');
    await pt.expectFlag('mh_qi_q34_s3');
    await warp('yotsutsuji', 54, 48, 'up');
    await pt.talk('qi_abumi_yo');
    await expectQuest('mh_q34', 'claimed');
    await pt.expectFlag('mh_caravan_noroshi');
    await warp('noroshi', 13, 37, 'up');
    await pt.talk('qi_caravan_shop');
    await shot('q34_caravan_shop');
  });

  await pt.stage('モトイの よいち', async () => {
    await pt.time(20);
    await warp('motoi_market', 11, 4, 'up');
    await pt.talk('yoichi');
    await expectQuest('mh_q14', 'active');
    await pt.expectFlag('mh_qi_q14_a');
    await shot('q14_yoichi');
  });

  await pt.stage('あめの すいろの うたごえ', async () => {
    await pt.time(10);
    await warp('motoi', 25, 34, 'left');
    await pt.talk('canal_kid');
    await expectQuest('mh_q10', 'active');
    await pt.weather('rain');
    await sleep(300);
    await pt.inspect(33, 33, 'あしの かげ');
    await pt.expectFlag('mh_qi_q10_found');
    await settle();
    await pt.talk('canal_kid');
    await expectQuest('mh_q10', 'claimed');
    await pt.weather(null);
  });
}
