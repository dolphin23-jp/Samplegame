/**
 * 通しプレイ 本編（ミハテ）序章: タイトル → ミハテの たび → てがみ → ハコベ → 最初の 1 匹 → ケイ
 * → ひがたの しるべぐい → ナガメに ほうこく → はりばこ → しおかぜみち → モトイ → にゅういんしき → 依頼の つかいかた
 * start が 無いので タイトルから はじまる（かいはつ用の サーバーなので ミハテが えらべる）。
 */
export default async function (pt) {
  pt.choose(/むずかしさ/, 'むずかしい');
  await pt.stage('title', async () => {
    await pt.sleep(1200);
    await pt.titleNewGame({ shots: true, campaign: 'mihate' });
    await pt.page.evaluate(() => { window.__game.save.settings.textSpeed = 2; window.__game.save.settings.battleSpeed = 2; });
    await pt.settle();
    await pt.expectMap('niihari_home_2f');
    await pt.shot('after_intro');
    await pt.expectFlag('mh_intro_done');
  });
  await pt.stage('letter', async () => {
    await pt.inspect(4, 2, 'つくえの てがみ');
    await pt.expectFlag('mh_letter_read');
    await pt.go('niihari_home_1f');
    await pt.talk('ito');
    await pt.go('niihari');
    await pt.walk(9, 9);
    await pt.expectFlag('mh_met_hakobe');
  });
  await pt.stage('starter', async () => {
    await pt.go('niihari_hall');
    await pt.expectFlag('mh_got_starter');
    await pt.summary();
    await pt.shot('hall_after_starter');
  });
  await pt.stage('kei1', async () => {
    await pt.go('niihari');
    await pt.expectFlag('mh_kei1_done');
    await pt.shot('after_kei1');
  });
  await pt.stage('flats', async () => {
    await pt.walk(9, 23);
    await pt.expectFlag('mh_flats_intro');
    await pt.inspect(9, 26, 'にしの しるべぐい');
    await pt.expectFlag('mh_stake_w');
    await pt.inspect(34, 25, 'ひがしの しるべぐい');
    await pt.expectFlag('mh_stake_e');
    await pt.walk(24, 31);
    await pt.expectFlag('mh_stake_missing');
    await pt.shot('after_tide');
  });
  await pt.stage('report', async () => {
    await pt.go('niihari_hall');
    await pt.expectFlag('mh_prologue_survey');
  });
  await pt.stage('compass', async () => {
    await pt.go('niihari');
    await pt.go('niihari_home_1f');
    await pt.talk('ito');
    await pt.expectFlag('mh_got_compass');
  });
  await pt.stage('departure', async () => {
    await pt.go('niihari');
    await pt.go('sokusen1');
    await pt.expectFlag('mh_left_village');
  });
  await pt.stage('sokusen1', async () => {
    // ここからは 道の トレーナーが つづくので、流れを みる ために すこし つよく する（バランスの 点検では ない）
    await pt.boost(8);
    await pt.talk('kusuri');
    await pt.expectFlag('mh_gift_sokusen1');
    await pt.inspect(20, 25, 'しろく ぬられた たてふだ');
    await pt.go('motoi');
    await pt.expectFlag('mh_saw_motoi');
    await pt.walk(17, 43);
    await pt.expectFlag('mh_arrived_motoi');
    await pt.summary();
  });
  await pt.stage('initiation', async () => {
    await pt.inspect(14, 25, 'げんてんせき');
    await pt.go('motoi_institute_1f');
    await pt.talk('fusen');
    await pt.go('motoi_institute_2f');
    await pt.expectFlag('mh_initiated');
    await pt.shot('after_initiation');
  });
  await pt.stage('quest_tutorial', async () => {
    await pt.go('motoi_institute_1f');
    await pt.talk('fusen');
    await pt.expectFlag('mh_quest_tutorial');
    await pt.go('motoi');
    await pt.go('motoi_harbor');
    await pt.talk('harbor_clerk');
    await pt.go('motoi');
    await pt.go('motoi_institute_1f');
    await pt.talk('fusen');
    const st = await pt.page.evaluate(() => window.__game.save.quests?.mh_q04?.state ?? 'none');
    pt.log(`  [quest] mh_q04 = ${st}`);
    if (st !== 'claimed') throw new Error(`mh_q04 が おわっていない（${st}）`);
    await pt.summary();
  });
}
